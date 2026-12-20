//! Addon N-API de mORTEX (macOS) : parcours de dossier parallèle.
//!
//! Remplace le repli JavaScript de `turbowalk` (`walk.js` : readdir puis lstat de chaque entrée,
//! sous-dossiers l'un après l'autre) et le parcours de `turbowalkLinks.ts`, avec le même résultat
//! octet pour octet :
//!  - même ordre (profondeur d'abord ; entrées d'un dossier triées par nom, comme `fs.readdir`
//!    dont libuv trie avec strcmp) ;
//!  - un lot par dossier, y compris vide ;
//!  - dossier absent (ENOENT) = lot vide ; autre erreur = arrêt, les lots déjà produits restent
//!    valables et l'erreur est rendue avec eux ;
//!  - noms rendus tels que sur disque (NFC/NFD intacts) ; un nom qui n'est pas de l'UTF-8 valide
//!    est ignoré, comme le repli JS (son `lstat` échoue) ;
//!  - les liens symboliques sont listés, jamais suivis.
//!
//! Le résultat est rendu en colonnes (tableaux typés) : fabriquer 200 000 objets depuis Rust coûte
//! plus cher que de les assembler côté JavaScript depuis des colonnes.

use std::sync::OnceLock;

use napi::bindgen_prelude::*;
use napi_derive::napi;
use rayon::prelude::*;

/// Profondeur jusqu'à laquelle les sous-dossiers sont parcourus en parallèle ; en dessous, un
/// thread descend seul (pas de coût de découpage sur les petits dossiers).
const PARALLEL_DEPTH: u32 = 3;
const MAX_THREADS: usize = 8;

#[napi(object)]
pub struct WalkOptions {
    /// Descendre dans les sous-dossiers (défaut : oui).
    pub recurse: Option<bool>,
    /// Ignorer les noms qui commencent par un point (défaut : non).
    pub skip_hidden: Option<bool>,
    /// Remplir `nlinks` et `inos` (défaut : non).
    pub details: Option<bool>,
}

/// Colonnes parallèles : l'entrée `i` est décrite par `path_lens[i]` octets de `paths` (à la suite
/// de celles d'avant), `sizes[i]`, `mtimes[i]` (millisecondes), `flags[i]` (1 = dossier,
/// 2 = lien symbolique) et, avec `details`, `nlinks[i]` et `inos[i]`. `batches` donne le nombre
/// d'entrées de chaque dossier, dans l'ordre de parcours.
#[napi(object)]
pub struct WalkOutput {
    pub paths: Buffer,
    pub path_lens: Uint32Array,
    pub sizes: Float64Array,
    pub mtimes: Float64Array,
    pub flags: Uint8Array,
    pub nlinks: Uint32Array,
    pub inos: BigUint64Array,
    pub batches: Uint32Array,
    pub error_code: Option<String>,
    pub error_errno: Option<i32>,
    pub error_path: Option<String>,
}

#[derive(Default)]
pub struct Acc {
    paths: Vec<u8>,
    path_lens: Vec<u32>,
    sizes: Vec<f64>,
    mtimes: Vec<f64>,
    flags: Vec<u8>,
    nlinks: Vec<u32>,
    inos: Vec<u64>,
    batches: Vec<u32>,
}

impl Acc {
    fn append(&mut self, mut other: Acc) {
        self.paths.append(&mut other.paths);
        self.path_lens.append(&mut other.path_lens);
        self.sizes.append(&mut other.sizes);
        self.mtimes.append(&mut other.mtimes);
        self.flags.append(&mut other.flags);
        self.nlinks.append(&mut other.nlinks);
        self.inos.append(&mut other.inos);
        self.batches.append(&mut other.batches);
    }
}

pub struct WalkError {
    errno: i32,
    path: String,
}

#[derive(Clone, Copy)]
struct Config {
    recurse: bool,
    skip_hidden: bool,
    details: bool,
}

fn pool() -> &'static rayon::ThreadPool {
    static POOL: OnceLock<rayon::ThreadPool> = OnceLock::new();
    POOL.get_or_init(|| {
        let n = std::env::var("MORTEX_WALK_THREADS")
            .ok()
            .and_then(|v| v.parse::<usize>().ok())
            .filter(|n| *n > 0)
            .unwrap_or_else(|| {
                std::thread::available_parallelism()
                    .map(|n| n.get())
                    .unwrap_or(4)
                    .min(MAX_THREADS)
            });
        rayon::ThreadPoolBuilder::new()
            .num_threads(n)
            .thread_name(|i| format!("mortex-walk-{i}"))
            .build()
            .expect("pool de parcours")
    })
}

/// Dernière erreur système (errno) du thread courant.
fn last_errno() -> i32 {
    std::io::Error::last_os_error().raw_os_error().unwrap_or(0)
}

/// Parcourt `dir` : pousse son lot dans `acc`, puis descend dans ses sous-dossiers.
///
/// Lecture par `opendir`/`readdir`/`fstatat` plutôt que `std::fs` : une allocation par fichier
/// (nom, entrée de dossier, chemin) fait plafonner les threads sous Electron, dont l'allocateur
/// est partagé ; ici il n'y en a qu'une par dossier.
fn walk_dir(dir: &[u8], cfg: Config, depth: u32, acc: &mut Acc) -> std::result::Result<(), WalkError> {
    let fail = |errno: i32| WalkError {
        errno,
        path: String::from_utf8_lossy(dir).into_owned(),
    };
    if dir.is_empty() {
        acc.batches.push(0); // `readdir("")` : ENOENT, donc lot vide comme le repli JS
        return Ok(());
    }
    let mut cdir = Vec::with_capacity(dir.len() + 1);
    cdir.extend_from_slice(dir);
    cdir.push(0);
    let handle = unsafe { libc::opendir(cdir.as_ptr().cast()) };
    if handle.is_null() {
        let errno = last_errno();
        if errno == libc::ENOENT {
            acc.batches.push(0); // dossier absent = lot vide, comme le repli JS
            return Ok(());
        }
        return Err(fail(errno));
    }

    // noms à la suite les uns des autres, terminés par un zéro ; (début, longueur) pour trier
    let mut arena: Vec<u8> = Vec::new();
    let mut index: Vec<(u32, u32)> = Vec::new();
    loop {
        unsafe { *libc::__error() = 0 };
        let entry = unsafe { libc::readdir(handle) };
        if entry.is_null() {
            let errno = last_errno();
            if errno != 0 {
                unsafe { libc::closedir(handle) };
                return Err(fail(errno));
            }
            break;
        }
        let (name, len) = unsafe {
            let e = &*entry;
            let len = e.d_namlen as usize;
            (std::slice::from_raw_parts(e.d_name.as_ptr().cast::<u8>(), len), len)
        };
        if name == b"." || name == b".." {
            continue;
        }
        index.push((arena.len() as u32, len as u32));
        arena.extend_from_slice(name);
        arena.push(0);
    }
    // libuv (fs.readdir) trie les noms avec strcmp : même ordre ici
    index.sort_unstable_by(|a, b| {
        arena[a.0 as usize..(a.0 + a.1) as usize].cmp(&arena[b.0 as usize..(b.0 + b.1) as usize])
    });

    let fd = unsafe { libc::dirfd(handle) };
    let separator = !(dir == b"." || dir.ends_with(b"/"));
    let prefix_less = dir == b".";
    let mut sub_dirs: Vec<Vec<u8>> = Vec::new();
    let mut count: u32 = 0;
    for &(start, len) in &index {
        let name = &arena[start as usize..(start + len) as usize];
        if std::str::from_utf8(name).is_err() {
            continue; // pas de l'UTF-8 : le repli JS ne peut pas le lstat
        }
        if cfg.skip_hidden && name.first() == Some(&b'.') {
            continue;
        }
        // fstatat relatif au dossier, sans suivre les liens : le noyau ne résout pas tout le chemin
        let mut st: libc::stat = unsafe { std::mem::zeroed() };
        let name_ptr = arena[start as usize..].as_ptr().cast();
        if unsafe { libc::fstatat(fd, name_ptr, &mut st, libc::AT_SYMLINK_NOFOLLOW) } != 0 {
            continue; // lstat refusé : entrée ignorée, comme le repli JS
        }
        let kind = st.st_mode & libc::S_IFMT;
        let is_dir = kind == libc::S_IFDIR;
        let is_link = kind == libc::S_IFLNK;

        let path_start = acc.paths.len();
        if !prefix_less {
            acc.paths.extend_from_slice(dir);
            if separator {
                acc.paths.push(b'/');
            }
        }
        acc.paths.extend_from_slice(name);
        acc.path_lens.push((acc.paths.len() - path_start) as u32);
        acc.sizes.push(st.st_size as f64);
        acc.mtimes.push(st.st_mtime as f64 * 1000.0 + st.st_mtime_nsec as f64 / 1_000_000.0);
        acc.flags.push(u8::from(is_dir) | (u8::from(is_link) << 1));
        if cfg.details {
            acc.nlinks.push(st.st_nlink as u32);
            acc.inos.push(st.st_ino);
        }
        count += 1;
        if is_dir {
            sub_dirs.push(acc.paths[path_start..].to_vec());
        }
    }
    unsafe { libc::closedir(handle) }; // referme le descripteur avant de descendre
    acc.batches.push(count);

    if !cfg.recurse {
        return Ok(());
    }
    if depth < PARALLEL_DEPTH && sub_dirs.len() > 1 {
        // les sous-dossiers se parcourent en parallèle ; leurs résultats se recollent dans l'ordre
        // d'origine, et la première erreur (dans cet ordre) arrête tout, comme en séquence
        let parts: Vec<(Acc, std::result::Result<(), WalkError>)> = sub_dirs
            .par_iter()
            .map(|sub| {
                let mut local = Acc::default();
                let result = walk_dir(sub, cfg, depth + 1, &mut local);
                (local, result)
            })
            .collect();
        for (local, result) in parts {
            acc.append(local);
            result?;
        }
    } else {
        for sub in &sub_dirs {
            walk_dir(sub, cfg, depth + 1, acc)?;
        }
    }
    Ok(())
}

pub struct WalkTask {
    base: String,
    cfg: Config,
}

impl Task for WalkTask {
    type Output = (Acc, Option<WalkError>);
    type JsValue = WalkOutput;

    fn compute(&mut self) -> Result<Self::Output> {
        let base = self.base.clone();
        let cfg = self.cfg;
        // un panic ne doit jamais abattre l'appli : il devient une erreur que le JS gère en
        // retombant sur l'ancien parcours
        std::panic::catch_unwind(|| {
            let mut acc = Acc::default();
            let result = pool().install(|| walk_dir(base.as_bytes(), cfg, 0, &mut acc));
            (acc, result.err())
        })
        .map_err(|_| Error::from_reason("panic dans le parcours natif"))
    }

    fn resolve(&mut self, _env: Env, (acc, error): Self::Output) -> Result<Self::JsValue> {
        Ok(WalkOutput {
            paths: Buffer::from(acc.paths),
            path_lens: Uint32Array::new(acc.path_lens),
            sizes: Float64Array::new(acc.sizes),
            mtimes: Float64Array::new(acc.mtimes),
            flags: Uint8Array::new(acc.flags),
            nlinks: Uint32Array::new(acc.nlinks),
            inos: BigUint64Array::new(acc.inos),
            batches: Uint32Array::new(acc.batches),
            error_code: error.as_ref().map(|e| errno_name(e.errno).to_string()),
            error_errno: error.as_ref().map(|e| e.errno),
            error_path: error.map(|e| e.path),
        })
    }
}

fn errno_name(errno: i32) -> &'static str {
    match errno {
        1 => "EPERM",
        2 => "ENOENT",
        5 => "EIO",
        9 => "EBADF",
        12 => "ENOMEM",
        13 => "EACCES",
        20 => "ENOTDIR",
        21 => "EISDIR",
        23 => "ENFILE",
        24 => "EMFILE",
        62 => "ELOOP",
        63 => "ENAMETOOLONG",
        _ => "UNKNOWN",
    }
}

/// Parcourt `base` et rend le résultat en colonnes (voir `WalkOutput`). `base` doit être déjà
/// normalisé (`path.normalize`) : les chemins rendus en sont préfixés tels quels.
#[napi]
pub fn walk(base: String, options: Option<WalkOptions>) -> AsyncTask<WalkTask> {
    let cfg = Config {
        recurse: options.as_ref().and_then(|o| o.recurse).unwrap_or(true),
        skip_hidden: options.as_ref().and_then(|o| o.skip_hidden).unwrap_or(false),
        details: options.as_ref().and_then(|o| o.details).unwrap_or(false),
    };
    AsyncTask::new(WalkTask { base, cfg })
}

/// Version de l'addon, pour les journaux et les tests.
#[napi]
pub fn version() -> String {
    env!("CARGO_PKG_VERSION").to_string()
}
