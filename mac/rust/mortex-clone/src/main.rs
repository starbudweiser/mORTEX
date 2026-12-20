//! mortex-clone : clone le contenu d'un dossier avec `clonefile(2)` (APFS).
//!
//! Usage : mortex-clone [--skip-suffix SUFFIXE]... SOURCE DESTINATION
//!
//! Chaque entrée de SOURCE (fichier, dossier, lien) est clonée telle quelle dans DESTINATION, par
//! `clonefile(2)` : un dossier est cloné en un seul appel, sans rien copier, contrairement à
//! `cp -c` qui clone fichier par fichier. Les entrées sont traitées en parallèle.
//!
//! - DESTINATION est créée au besoin ; une entrée qui existe déjà dans DESTINATION est une erreur
//!   (l'appelant retombe alors sur `cp -cRp`, qui fusionne).
//! - Une entrée qui disparaît de SOURCE pendant l'opération est ignorée (un mod qui finit de
//!   s'installer), comme le faisait l'ancien code.
//! - `--skip-suffix` laisse de côté les entrées dont le nom se termine par SUFFIXE.
//!
//! Sortie : 0 si tout est cloné ; 1 pour un mauvais appel ; 2 si au moins une entrée a échoué
//! (une ligne par entrée sur la sortie d'erreur). Volume non APFS ou autre volume : code 2.

use std::ffi::{CString, OsStr, OsString};
use std::os::raw::{c_char, c_int};
use std::os::unix::ffi::{OsStrExt, OsStringExt};
use std::path::{Path, PathBuf};
use std::process::ExitCode;
use std::sync::Mutex;
use std::{fs, io, thread};

/// Ne suit pas un lien symbolique en tête d'entrée : on clone le lien lui-même.
const CLONE_NOFOLLOW: u32 = 0x0001;
const MAX_THREADS: usize = 8;

extern "C" {
    fn clonefile(src: *const c_char, dst: *const c_char, flags: u32) -> c_int;
}

fn c_path(path: &Path) -> io::Result<CString> {
    CString::new(path.as_os_str().as_bytes())
        .map_err(|_| io::Error::new(io::ErrorKind::InvalidInput, "nom avec un octet nul"))
}

fn clone_entry(src: &Path, dst: &Path) -> io::Result<()> {
    let (from, to) = (c_path(src)?, c_path(dst)?);
    // SAFETY : deux chaînes C valides et terminées par un octet nul, vivantes pendant l'appel.
    let status = unsafe { clonefile(from.as_ptr(), to.as_ptr(), CLONE_NOFOLLOW) };
    if status == 0 {
        Ok(())
    } else {
        Err(io::Error::last_os_error())
    }
}

struct Args {
    skip_suffixes: Vec<OsString>,
    source: PathBuf,
    destination: PathBuf,
}

fn parse_args() -> Option<Args> {
    let mut skip_suffixes = Vec::new();
    let mut positional = Vec::new();
    let mut args = std::env::args_os().skip(1);
    while let Some(arg) = args.next() {
        if arg == "--skip-suffix" {
            skip_suffixes.push(args.next()?);
        } else {
            positional.push(arg);
        }
    }
    let mut positional = positional.into_iter();
    let (source, destination) = (positional.next()?, positional.next()?);
    if positional.next().is_some() {
        return None;
    }
    Some(Args { skip_suffixes, source: source.into(), destination: destination.into() })
}

fn has_suffix(name: &OsStr, suffixes: &[OsString]) -> bool {
    let bytes = name.as_bytes();
    suffixes.iter().any(|suffix| bytes.ends_with(suffix.as_bytes()))
}

fn main() -> ExitCode {
    let Some(args) = parse_args() else {
        eprintln!("usage : mortex-clone [--skip-suffix SUFFIXE]... SOURCE DESTINATION");
        return ExitCode::from(1);
    };

    let entries: Vec<OsString> = match fs::read_dir(&args.source) {
        Ok(read) => read
            .filter_map(Result::ok)
            .map(|entry| entry.file_name())
            .filter(|name| !has_suffix(name, &args.skip_suffixes))
            .collect(),
        // dossier absent : rien à cloner, comme `readdir(...).catch(() => [])` avant
        Err(err) if err.kind() == io::ErrorKind::NotFound => Vec::new(),
        Err(err) => {
            eprintln!("{}: {err}", args.source.display());
            return ExitCode::from(2);
        }
    };

    if let Err(err) = fs::create_dir_all(&args.destination) {
        eprintln!("{}: {err}", args.destination.display());
        return ExitCode::from(2);
    }
    if entries.is_empty() {
        return ExitCode::SUCCESS;
    }

    let queue = Mutex::new(entries);
    let failures: Mutex<Vec<String>> = Mutex::new(Vec::new());
    let workers = thread::available_parallelism().map_or(4, |n| n.get()).min(MAX_THREADS);
    thread::scope(|scope| {
        for _ in 0..workers {
            scope.spawn(|| loop {
                let Some(name) = queue.lock().unwrap().pop() else { break };
                let (from, to) = (args.source.join(&name), args.destination.join(&name));
                match clone_entry(&from, &to) {
                    Ok(()) => {}
                    // l'entrée a disparu entre la lecture du dossier et le clonage
                    Err(err) if err.kind() == io::ErrorKind::NotFound && !from.exists() => {}
                    Err(err) => failures
                        .lock()
                        .unwrap()
                        .push(format!("{}: {err}", OsString::from_vec(name.into_vec()).to_string_lossy())),
                }
            });
        }
    });

    let failures = failures.into_inner().unwrap();
    if failures.is_empty() {
        ExitCode::SUCCESS
    } else {
        for line in &failures {
            eprintln!("{line}");
        }
        ExitCode::from(2)
    }
}
