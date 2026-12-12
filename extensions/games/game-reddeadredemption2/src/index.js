const fs = require("fs");
const path = require("path");

const GAME_ID = "reddeadredemption2";
const STEAM_ID = "1174180";

// Script Hook plugins and ASI loaders live in the game root next to RDR2.exe.
const ROOT_EXTENSIONS = new Set([".asi", ".dll"]);

function isDirectory(entry) {
  return entry.endsWith(path.sep);
}

// The shallowest folder that directly holds an .asi or .dll is the game root inside the
// archive, so wrapper folders such as "RampageNUI_1.0.1491.50/" or "bin/" are stripped. On a
// depth tie a folder with an .asi wins, so LML's "ModLoader/" beats its "ModManager/" app folder.
function findRootPrefix(files) {
  let best;
  for (const file of files) {
    const ext = path.extname(file).toLowerCase();
    if (isDirectory(file) || !ROOT_EXTENSIONS.has(ext)) {
      continue;
    }
    const dir = path.dirname(file);
    const candidate = { prefix: dir === "." ? "" : dir + path.sep, hasAsi: ext === ".asi" };
    candidate.depth = candidate.prefix.split(path.sep).length;
    if (
      best === undefined ||
      candidate.depth < best.depth ||
      (candidate.depth === best.depth && candidate.hasAsi && !best.hasAsi)
    ) {
      best = candidate;
    }
  }
  return best?.prefix;
}

// Script mods often ship their LML asset folder (one holding install.xml) beside the .asi
// instead of inside an "lml/" folder, e.g. Companion System's "companion_system/".
function lmlFolders(relativeFiles) {
  return relativeFiles
    .filter((file) => path.basename(file).toLowerCase() === "install.xml")
    .map((file) => path.dirname(file))
    .filter((dir) => dir !== "." && !dir.split(path.sep).some((p) => p.toLowerCase() === "lml"))
    .map((dir) => dir + path.sep);
}

function testRootMod(files, gameId) {
  const supported = gameId === GAME_ID && findRootPrefix(files) !== undefined;
  return Promise.resolve({ supported, requiredFiles: [] });
}

function installRootMod(files) {
  const prefix = findRootPrefix(files) ?? "";
  const relative = files
    .filter((file) => !isDirectory(file) && file.startsWith(prefix))
    .map((file) => file.slice(prefix.length));
  const lmlDirs = lmlFolders(relative);
  const instructions = relative.map((rel) => {
    const lmlDir = lmlDirs.find((dir) => rel.startsWith(dir));
    const destination =
      lmlDir === undefined
        ? rel
        : path.join("lml", path.basename(lmlDir), rel.slice(lmlDir.length));
    return { type: "copy", source: prefix + rel, destination };
  });
  return Promise.resolve({ instructions });
}

function findLmlLayout(files) {
  const entries = files.filter((file) => !isDirectory(file));
  const lmlFile = entries.find((file) =>
    file
      .split(path.sep)
      .slice(0, -1)
      .some((part) => part.toLowerCase() === "lml"),
  );
  if (lmlFile !== undefined) {
    const parts = lmlFile.split(path.sep);
    const index = parts.findIndex((part) => part.toLowerCase() === "lml");
    return { prefix: parts.slice(0, index + 1).join(path.sep) + path.sep, destination: "lml" };
  }
  const manifest = entries.find((file) => path.basename(file).toLowerCase() === "install.xml");
  if (manifest !== undefined) {
    const dir = path.dirname(manifest);
    return {
      prefix: dir === "." ? "" : dir + path.sep,
      destination: path.join("lml", dir === "." ? "Mod" : path.basename(dir)),
    };
  }
  return undefined;
}

function testLmlMod(files, gameId) {
  return Promise.resolve({
    supported: gameId === GAME_ID && findLmlLayout(files) !== undefined,
    requiredFiles: [],
  });
}

function installLmlMod(files) {
  const layout = findLmlLayout(files);
  const instructions = files
    .filter((file) => !isDirectory(file) && file.startsWith(layout.prefix))
    .map((file) => ({
      type: "copy",
      source: file,
      destination: path.join(layout.destination, file.slice(layout.prefix.length)),
    }));
  return Promise.resolve({ instructions });
}

// 7-Zip unpacks a bare .asi or .dll download into its PE sections (.text, .rdata, ...), so the
// original file is written back as-is instead of using the extracted entries.
function isBarePlugin(archivePath) {
  return archivePath !== undefined && ROOT_EXTENSIONS.has(path.extname(archivePath).toLowerCase());
}

function testBarePlugin(_files, gameId, archivePath) {
  return Promise.resolve({
    supported: gameId === GAME_ID && isBarePlugin(archivePath),
    requiredFiles: [],
  });
}

async function installBarePlugin(
  _files,
  _destinationPath,
  _gameId,
  _progress,
  _choices,
  _unattended,
  archivePath,
) {
  const data = await fs.promises.readFile(archivePath);
  return {
    instructions: [{ type: "generatefile", data, destination: path.basename(archivePath) }],
  };
}

function hasFomod(files) {
  return files.some((file) => file.toLowerCase().split(path.sep).includes("fomod"));
}

// Catches every remaining non-FOMOD RDR2 archive: the native FOMOD tester that would otherwise
// run next crashes the renderer on macOS for these file lists.
function testLooseMod(files, gameId) {
  return Promise.resolve({ supported: gameId === GAME_ID && !hasFomod(files), requiredFiles: [] });
}

function installLooseMod(files) {
  const instructions = files
    .filter((file) => !isDirectory(file))
    .map((file) => ({ type: "copy", source: file, destination: file }));
  return Promise.resolve({ instructions });
}

function main(context) {
  // Runs before the FOMOD installers (priority 10 and up), so their native test never sees
  // these archives.
  context.registerInstaller("rdr2-bare-plugin", 5, testBarePlugin, installBarePlugin);
  context.registerInstaller("rdr2-root-mod", 7, testRootMod, installRootMod);
  context.registerInstaller("rdr2-lml-mod", 8, testLmlMod, installLmlMod);
  context.registerInstaller("rdr2-loose-mod", 9, testLooseMod, installLooseMod);
  context.registerGame({
    id: GAME_ID,
    name: "Red Dead Redemption 2",
    shortName: "RDR2",
    mergeMods: true,

    queryArgs: {
      wine: [{ id: STEAM_ID }, { name: "Red Dead Redemption 2" }],
      steam: [{ name: "Red Dead Redemption 2", prefer: 0 }],
    },

    supportedTools: [],
    queryModPath: () => ".",
    logo: "gameart.jpg",
    executable: () => "RDR2.exe",
    requiredFiles: ["RDR2.exe"],

    environment: {
      SteamAPPId: STEAM_ID,
    },

    details: {
      steamAppId: Number(STEAM_ID),
      nexusPageId: GAME_ID,
    },
  });

  return true;
}

module.exports = {
  default: main,
};
