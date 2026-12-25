/**
 * mORTEX : rapport de problème. Un dossier zippé à joindre à une demande d'aide : ordre de
 * chargement, liste des mods, journaux SKSE (y compris ceux égarés dans My Games/Skyrim.INI),
 * derniers crashs, état de la bouteille, et les INI si on les veut. Les chemins personnels sont
 * masqués dans chaque fichier texte. Le zip est écrit dans Téléchargements ; mORTEX ne l'envoie
 * nulle part.
 */
import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { homedir, tmpdir, userInfo } from "node:os";
import * as path from "node:path";

import { pluginPath } from "@/extensions/gamebryo_plugin_management/util/gameSupport";
import { discoveryByGame } from "@/extensions/gamemode_management/selectors";
import { iniFiles } from "@/extensions/ini_prep/gameSupport";
import { readCrashes } from "@/extensions/mortex_crashes/crashStore";
import type { IExtensionApi } from "@/types/IExtensionContext";
import type { IState } from "@/types/IState";
import { checkBottleHealth } from "@/util/macos/bottleHealth";
import { bottleForPath } from "@/util/macos/bottles";
import { activeGameId, activeProfile } from "@/util/selectors";

import { readSkseRuntime } from "../skse";
import { modLabel } from "../useHomeData";

export type ReportPart = "loadOrder" | "mods" | "skseLogs" | "crashes" | "bottle" | "ini";

export interface IReportPart {
  id: ReportPart;
  /** fichiers à copier tels quels (masqués s'ils sont du texte) */
  files: Array<{ from: string; to: string }>;
  /** fichiers produits par mORTEX */
  generated: Array<{ to: string; text: () => Promise<string> }>;
  bytes: number;
  /** pour la description : nombre de plugins, de mods, de journaux, journaux égarés… */
  info: Record<string, number>;
  defaultOn: boolean;
}

// ---- masquage

export interface IMasker {
  mask: (text: string) => string;
  count: () => number;
}

/**
 * remplace le dossier personnel, les noms de volumes, le nom d'utilisateur du Mac partout, et
 * ceux des bouteilles seulement dans les chemins `users/<nom>/` (« crossover » est aussi un mot)
 */
export function makeMasker(home: string, macUsers: string[], pathUsers: string[] = []): IMasker {
  let replaced = 0;
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const rules: Array<[RegExp, (m: string, g1?: string) => string]> = [
    [new RegExp(esc(home), "g"), () => "[maison]"],
    // aussi en écriture Windows (Z:\\Volumes\\Nom), barres doublées comprises
    [
      /([\\/]+)Volumes[\\/]+[^\\/\n\r"]+/g,
      (_m, sep) => `${sep ?? "/"}Volumes${sep ?? "/"}[disque]`,
    ],
  ];
  for (const u of [...macUsers, ...pathUsers].filter((x) => x.length >= 2)) {
    rules.push([
      new RegExp(`([\\\\/]+users[\\\\/]+)${esc(u)}(?=[\\\\/])`, "gi"),
      (_m, g1) => `${g1 ?? ""}[utilisateur]`,
    ]);
  }
  for (const u of macUsers.filter((x) => x.length >= 2)) {
    rules.push([new RegExp(`\\b${esc(u)}\\b`, "g"), () => "[utilisateur]"]);
  }
  return {
    mask: (text) => {
      let out = text;
      for (const [re, by] of rules) {
        out = out.replace(re, (m: string, g1?: unknown) => {
          replaced++;
          return by(m, typeof g1 === "string" ? g1 : undefined);
        });
      }
      return out;
    },
    count: () => replaced,
  };
}

// ---- collecte

const size = (p: string) =>
  stat(p).then(
    (s) => s.size,
    () => 0,
  );

async function logsIn(dir: string): Promise<string[]> {
  const names = await readdir(dir).catch(() => [] as string[]);
  return names.filter((n) => /\.log$/i.test(n)).map((n) => path.join(dir, n));
}

export async function collectParts(api: IExtensionApi): Promise<IReportPart[]> {
  const state: IState = api.getState();
  const gameId = activeGameId(state);
  const profile = activeProfile(state);
  const discovery = gameId !== undefined ? discoveryByGame(state, gameId) : undefined;
  if (gameId === undefined || discovery?.path === undefined) return [];
  const gamePath = discovery.path;
  const parts: IReportPart[] = [];

  // ordre de chargement
  let pluginDir: string | undefined;
  try {
    pluginDir = pluginPath(gameId);
  } catch {
    pluginDir = undefined;
  }
  if (pluginDir !== undefined) {
    const files = ["plugins.txt", "Plugins.txt", "loadorder.txt"]
      .map((n) => path.join(pluginDir!, n))
      .filter((f, i, all) => all.findIndex((x) => x.toLowerCase() === f.toLowerCase()) === i);
    const present: Array<{ from: string; to: string }> = [];
    let bytes = 0;
    for (const f of files) {
      const s = await size(f);
      if (s > 0) {
        present.push({ from: f, to: `ordre-de-chargement/${path.basename(f)}` });
        bytes += s;
      }
    }
    const text = await readFile(present[0]?.from ?? "", "latin1").catch(() => "");
    parts.push({
      id: "loadOrder",
      files: present,
      generated: [],
      bytes,
      info: { plugins: text.split(/\r?\n/).filter((l) => /^\*/.test(l.trim())).length },
      defaultOn: true,
    });
  }

  // liste des mods
  const mods = state.persistent.mods[gameId] ?? {};
  const enabled = Object.keys(mods).filter((id) => profile?.modState?.[id]?.enabled === true);
  const modsText = async () =>
    [
      `# ${enabled.length} mods actifs sur ${Object.keys(mods).length}`,
      "",
      ...Object.values(mods)
        .sort((a, b) => modLabel(a).localeCompare(modLabel(b)))
        .map((m) => {
          const a = m.attributes ?? {};
          const on = profile?.modState?.[m.id]?.enabled === true ? "x" : " ";
          return `[${on}] ${modLabel(m)} | version ${a.version ?? "?"} | Nexus ${a.modId ?? "-"} | ${m.type || "défaut"}`;
        }),
    ].join("\n");
  parts.push({
    id: "mods",
    files: [],
    generated: [{ to: "mods.txt", text: modsText }],
    bytes: (await modsText()).length,
    info: { mods: enabled.length },
    defaultOn: true,
  });

  // journaux SKSE : le bon dossier, et celui des versions 1.6.117x (My Games/Skyrim.INI/SKSE)
  let inis: string[];
  try {
    inis = iniFiles(gameId, discovery);
  } catch {
    inis = [];
  }
  const gameDocs = inis[0] !== undefined ? path.dirname(inis[0]) : undefined;
  if (gameDocs !== undefined) {
    const myGames = path.dirname(gameDocs);
    const good = (await logsIn(path.join(gameDocs, "SKSE"))).filter(
      (f) => !/^crash/i.test(path.basename(f)),
    );
    const stray = await logsIn(path.join(myGames, "Skyrim.INI", "SKSE"));
    const files = [
      ...good.map((f) => ({ from: f, to: `journaux-skse/${path.basename(f)}` })),
      ...stray.map((f) => ({ from: f, to: `journaux-skse/egares-Skyrim.INI/${path.basename(f)}` })),
    ];
    let bytes = 0;
    for (const f of files) bytes += await size(f.from);
    parts.push({
      id: "skseLogs",
      files,
      generated: [],
      bytes,
      info: { logs: files.length, stray: stray.length },
      defaultOn: true,
    });

    // derniers crashs : journaux de Crash Logger et analyse de sKYCRASH
    const crashLogs = (await logsIn(path.join(gameDocs, "SKSE")))
      .filter((f) => /^crash/i.test(path.basename(f)))
      .map((f) => ({ f, t: 0 }));
    for (const c of crashLogs) c.t = (await stat(c.f).catch(() => undefined))?.mtimeMs ?? 0;
    const last = crashLogs.sort((a, b) => b.t - a.t).slice(0, 3);
    const crashText = async () => {
      const snap = await readCrashes().catch(() => undefined);
      return JSON.stringify(
        (snap?.events ?? []).slice(0, 3).map(({ event, suspects }) => ({
          heure: event.crash_time,
          journal: event.log_name,
          verdict: event.verdict,
          jeu: event.game_runtime,
          skse: event.skse_runtime,
          suspects: suspects.slice(0, 5).map((s) => ({
            fichier: s.suspect.name,
            mods: s.candidates.map((c) =>
              mods[c.modId] !== undefined ? modLabel(mods[c.modId]) : c.modId,
            ),
          })),
        })),
        null,
        2,
      );
    };
    let crashBytes = 0;
    for (const c of last) crashBytes += await size(c.f);
    parts.push({
      id: "crashes",
      files: last.map((c) => ({ from: c.f, to: `crashs/${path.basename(c.f)}` })),
      generated: [{ to: "crashs/analyse-skycrash.json", text: crashText }],
      bytes: crashBytes,
      info: { logs: last.length },
      defaultOn: true,
    });

    // réglages du jeu
    const iniFilesPresent: Array<{ from: string; to: string }> = [];
    let iniBytes = 0;
    for (const f of inis) {
      const s = await size(f);
      if (s > 0) {
        iniFilesPresent.push({ from: f, to: `reglages/${path.basename(f)}` });
        iniBytes += s;
      }
    }
    parts.push({
      id: "ini",
      files: iniFilesPresent,
      generated: [],
      bytes: iniBytes,
      info: { files: iniFilesPresent.length },
      defaultOn: false,
    });
  }

  // état de la bouteille, versions du jeu et de SKSE
  const bottleText = async () => {
    const bottle = bottleForPath(gamePath);
    const rt = await readSkseRuntime(gamePath).catch(() => undefined);
    const checks = bottle !== undefined ? await checkBottleHealth(bottle, gamePath) : [];
    return JSON.stringify(
      {
        jeu: gameId,
        versionDuJeu: rt?.gameVersion?.slice(0, 3).join("."),
        skse: rt?.skse?.slice(0, 3).join("."),
        addressLibrary: rt?.addressLibrary,
        bouteille: bottle !== undefined ? { type: bottle.kind, nom: bottle.name } : undefined,
        verifications: checks.map((c) => ({ id: c.id, etat: c.status, valeur: c.value })),
      },
      null,
      2,
    );
  };
  parts.push({
    id: "bottle",
    files: [],
    generated: [{ to: "bouteille.json", text: bottleText }],
    bytes: 4096,
    info: {},
    defaultOn: true,
  });
  return parts;
}

// ---- création

const TEXT = /\.(txt|log|json|ini)$/i;

export interface IReportResult {
  zip: string;
  files: number;
  masked: number;
  bytes: number;
  sample?: string;
}

export async function createReport(
  api: IExtensionApi,
  parts: IReportPart[],
  chosen: Set<ReportPart>,
): Promise<IReportResult> {
  const pathUsers = ["crossover"];
  const bottle = (() => {
    const state: IState = api.getState();
    const gameId = activeGameId(state);
    const gp = gameId !== undefined ? discoveryByGame(state, gameId)?.path : undefined;
    return gp !== undefined ? bottleForPath(gp) : undefined;
  })();
  if (bottle !== undefined) {
    const winUser = /drive_c\/users\/([^/]+)/.exec(bottle.path)?.[1];
    if (winUser !== undefined) pathUsers.push(winUser);
  }
  const masker = makeMasker(homedir(), [userInfo().username], [...new Set(pathUsers)]);
  const dir = await mkdtemp(path.join(tmpdir(), "mortex-rapport-"));
  const root = path.join(dir, "mORTEX-rapport");
  let files = 0;
  let sample: string | undefined;
  try {
    for (const part of parts.filter((p) => chosen.has(p.id))) {
      for (const f of part.files) {
        const dst = path.join(root, f.to);
        await mkdir(path.dirname(dst), { recursive: true });
        const data = await readFile(f.from).catch(() => undefined);
        if (data === undefined) continue;
        if (TEXT.test(f.to)) {
          const text = data.toString("utf8");
          const masked = masker.mask(text);
          if (sample === undefined && masked !== text) sample = masker.mask(f.from);
          await writeFile(dst, masked);
        } else {
          await writeFile(dst, data);
        }
        files++;
      }
      for (const g of part.generated) {
        const dst = path.join(root, g.to);
        await mkdir(path.dirname(dst), { recursive: true });
        await writeFile(dst, masker.mask(await g.text()));
        files++;
      }
    }
    await writeFile(
      path.join(root, "LISEZ-MOI.txt"),
      "Rapport préparé par mORTEX. Les chemins personnels sont masqués : [maison], [utilisateur], [disque].\n",
    );
    const stamp = new Date().toISOString().slice(0, 16).replace("T", "-").replace(":", "h");
    const downloads = path.join(homedir(), "Downloads");
    await mkdir(downloads, { recursive: true });
    const zip = path.join(downloads, `mORTEX-rapport-${stamp}.zip`);
    await new Promise<void>((resolve, reject) =>
      execFile("/usr/bin/ditto", ["-c", "-k", "--keepParent", root, zip], (err) =>
        err ? reject(err) : resolve(),
      ),
    );
    return { zip, files, masked: masker.count(), bytes: await size(zip), sample };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
