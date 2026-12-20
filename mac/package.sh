#!/bin/bash
# mORTEX : construit mORTEX.app (arm64, non signé par electron-builder), le signe avec
# le certificat local stable (_tools/sign_app.sh) et le dépose dans mORTEX.app (racine) puis dans ~/Applications/Skyrim Tools.
# Usage : mac/package.sh   (SKIP_BUILD=1 pour sauter build/lint/typecheck)
# Prérequis : mac/rebuild.sh déjà lancé une fois.
set -euo pipefail
APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
source "$APP_DIR/mac/env.sh"
cd "$APP_DIR"
export NODE_ENV=production
[ "${SKIP_BUILD:-0}" = 1 ] || pnpm run build
cd src/main
pnpm nx run @vortex/main:publish
cd dist
# 7zz et FOMOD natif (étape 3) : absents des paquets amont pour darwin
"$APP_DIR/mac/install_7zz.sh" "$PWD/node_modules/7z-bin"
"$APP_DIR/mac/fomod_native.sh" "$PWD/node_modules/@nexusmods/fomod-installer-native"
# Allègement : source maps, outils de build, télémétrie Mixpanel inerte, langues Chromium inutiles (voir le script)
node "$APP_DIR/mac/slim_dist.mjs" "$PWD"
# electron-builder appelé directement : « pnpm exec » relancerait pnpm install dans dist.
"$APP_DIR/src/main/node_modules/.bin/electron-builder" \
  --config ./electron-builder.config.json --mac dir --arm64 --publish never \
  -c.productName=mORTEX -c.appId=fr.stephan.mortex \
  -c.mac.icon="$APP_DIR/mac/assets/mORTEX.icns" -c.mac.category=public.app-category.utilities \
  -c.mac.identity=null -c.directories.output="$APP_DIR/dist"
OUT="$APP_DIR/dist/mac-arm64/mORTEX.app"
rm -rf "$APP_DIR/mORTEX.app" && cp -R "$OUT" "$APP_DIR/mORTEX.app"
# Binaires d'autres plateformes hérités de Vortex, jamais chargés sur un Mac Apple Silicon :
# installeur Windows (NSIS), modules précompilés Windows/Linux/Android/Intel, extensions DuckDB
# Windows/Linux, 7-Zip Linux, tranche Intel de libduckdb. Les outils Windows de Baldur's Gate 3
# restent : sans eux, l'extension du jeu propose de les retélécharger.
RES="$APP_DIR/mORTEX.app/Contents/Resources"
UNPACKED="$RES/app.asar.unpacked"
# mortex-clone (Rust) : clone les dossiers des instantanés Time Machine avec clonefile(2). Absent, l'appli
# retombe sur cp -cRp, donc un échec de compilation arrête le paquet plutôt que de livrer la version lente.
"$APP_DIR/mac/mortex_clone.sh"
cp "$APP_DIR/mac/native/out/mortex-clone" "$RES/mortex-clone"
# mortex-native (Rust) : parcours de dossier parallèle pour turbowalk (patches/turbowalk@3.2.0.patch). Absent,
# turbowalk retombe sur son parcours JavaScript ; même règle que mortex-clone, un échec arrête le paquet.
"$APP_DIR/mac/mortex_native.sh"
cp "$APP_DIR/mac/native/out/mortex-native.node" "$RES/mortex-native.node"
# Ligne de commande « mortex » et serveur MCP (« mortex mcp ») : un script sans dépendance, lancé par le
# moteur Node de l'appli. Voir mac/cli/mortex.mjs.
mkdir -p "$RES/cli"
cp "$APP_DIR/mac/cli/mortex" "$APP_DIR/mac/cli/mortex.mjs" "$RES/cli/"
chmod 755 "$RES/cli/mortex" "$RES/cli/mortex.mjs"
rm -rf "$RES/nsis" "$UNPACKED/node_modules/7z-bin/linux"
find "$UNPACKED/node_modules" -type d -path '*/prebuilds/*' -prune ! -name darwin-arm64 -exec rm -rf {} +
find "$UNPACKED/duckdb-extensions" -mindepth 2 -maxdepth 2 -type d ! -name osx_arm64 -exec rm -rf {} +
# Langues de Chromium (~50 Mo) : mORTEX n'est traduit qu'en fr, en, es, it ; les autres retombent sur l'anglais.
# (« electronLanguages » d'electron-builder ne touche pas le framework, d'où ce nettoyage.)
find "$APP_DIR/mORTEX.app/Contents/Frameworks/Electron Framework.framework/Versions/A/Resources" -maxdepth 1 -name '*.lproj' \
  ! -name 'fr.lproj' ! -name 'fr_*.lproj' ! -name 'en.lproj' ! -name 'en_*.lproj' \
  ! -name 'es.lproj' ! -name 'es_*.lproj' ! -name 'it.lproj' ! -name 'it_*.lproj' -exec rm -rf {} +
LIBDUCKDB="$UNPACKED/node_modules/@duckdb/node-bindings-darwin-arm64/libduckdb.dylib"
if lipo -info "$LIBDUCKDB" | grep -q x86_64; then
  lipo -thin arm64 "$LIBDUCKDB" -output "$LIBDUCKDB.arm64" && mv "$LIBDUCKDB.arm64" "$LIBDUCKDB"
fi
# Schéma nxm:// (« Mod Manager Download » de Nexus) : déclaré dans l'Info.plist
PL="$APP_DIR/mORTEX.app/Contents/Info.plist"
# Version minimale de macOS : celle qui est testée et annoncée partout (README, Nexus, site)
/usr/libexec/PlistBuddy -c "Set :LSMinimumSystemVersion 14.0" "$PL" 2>/dev/null || /usr/libexec/PlistBuddy -c "Add :LSMinimumSystemVersion string 14.0" "$PL"
/usr/libexec/PlistBuddy -c "Delete :CFBundleURLTypes" "$PL" 2>/dev/null || true
/usr/libexec/PlistBuddy -c "Add :CFBundleURLTypes array" \
  -c "Add :CFBundleURLTypes:0 dict" \
  -c "Add :CFBundleURLTypes:0:CFBundleURLName string fr.stephan.mortex.nxm" \
  -c "Add :CFBundleURLTypes:0:CFBundleURLSchemes array" \
  -c "Add :CFBundleURLTypes:0:CFBundleURLSchemes:0 string nxm" "$PL"
# Schéma mortex:// : actions des Raccourcis (extension App Intents ci-dessous)
/usr/libexec/PlistBuddy -c "Add :CFBundleURLTypes:1 dict" \
  -c "Add :CFBundleURLTypes:1:CFBundleURLName string fr.stephan.mortex.actions" \
  -c "Add :CFBundleURLTypes:1:CFBundleURLSchemes array" \
  -c "Add :CFBundleURLTypes:1:CFBundleURLSchemes:0 string mortex" "$PL"
# Extensions natives (Swift) : Raccourcis/Siri/Spotlight, dans Contents/Extensions (ExtensionKit)
EXT_DIR="$APP_DIR/mORTEX.app/Contents/Extensions"
mkdir -p "$EXT_DIR"
"$APP_DIR/mac/swift/build_intents.sh" "$EXT_DIR"
# Quick Look (aperçu des .dds et .esp/.esm/.esl) : extension NSExtension, dans Contents/PlugIns
PLUGIN_DIR="$APP_DIR/mORTEX.app/Contents/PlugIns"
mkdir -p "$PLUGIN_DIR"
"$APP_DIR/mac/swift/build_quicklook.sh" "$PLUGIN_DIR"
# type des plugins Bethesda, au cas où aucune autre appli ne le déclare
/usr/libexec/PlistBuddy -c "Delete :UTImportedTypeDeclarations" "$PL" 2>/dev/null || true
/usr/libexec/PlistBuddy -c "Add :UTImportedTypeDeclarations array" \
  -c "Add :UTImportedTypeDeclarations:0 dict" \
  -c "Add :UTImportedTypeDeclarations:0:UTTypeIdentifier string com.nexusmods.bethesda-plugin" \
  -c "Add :UTImportedTypeDeclarations:0:UTTypeDescription string Bethesda plugin" \
  -c "Add :UTImportedTypeDeclarations:0:UTTypeConformsTo array" \
  -c "Add :UTImportedTypeDeclarations:0:UTTypeConformsTo:0 string public.data" \
  -c "Add :UTImportedTypeDeclarations:0:UTTypeTagSpecification dict" \
  -c "Add :UTImportedTypeDeclarations:0:UTTypeTagSpecification:public.filename-extension array" \
  -c "Add :UTImportedTypeDeclarations:0:UTTypeTagSpecification:public.filename-extension:0 string esp" \
  -c "Add :UTImportedTypeDeclarations:0:UTTypeTagSpecification:public.filename-extension:1 string esm" \
  -c "Add :UTImportedTypeDeclarations:0:UTTypeTagSpecification:public.filename-extension:2 string esl" "$PL"
/Volumes/SKYRIM/TOOLS/MAC/_tools/sign_app.sh "$APP_DIR/mORTEX.app"
# sign_app.sh signe en profondeur avec l'identifiant de l'appli : chaque extension reprend le sien
# et ses droits (bac à sable obligatoire), puis l'appli est rescellée sans --deep.
# TOUT passe par sign_app.sh, donc par la même identité (Developer ID par défaut) : mêler le certificat local
# au Developer ID (programme principal d'un côté, modules internes de l'autre) donnait deux Team ID dans la
# même appli, et macOS redemandait l'accès aux volumes amovibles à chaque lancement (fenêtres en rafale).
for APPEX in "$EXT_DIR"/*.appex "$PLUGIN_DIR"/*.appex; do
  NAME="$(basename "$APPEX" .appex)"
  SIGN_NO_DEEP=1 SIGN_ENTITLEMENTS="$APP_DIR/mac/swift/$NAME/Entitlements.plist" \
    /Volumes/SKYRIM/TOOLS/MAC/_tools/sign_app.sh "$APPEX"
done
SIGN_NO_DEEP=1 /Volumes/SKYRIM/TOOLS/MAC/_tools/sign_app.sh "$APP_DIR/mORTEX.app"
codesign --verify --deep --strict "$APP_DIR/mORTEX.app"
# Lancé seul : installe dans ~/Applications/Skyrim Tools (build_all.sh, qui pose NO_OPEN, s'en charge lui-même).
if [ -z "${NO_OPEN:-}" ]; then
  DEST="${SKYRIM_APPS_DIR:-$HOME/Applications/Skyrim Tools}"
  mkdir -p "$DEST" && rm -rf "$DEST/mORTEX.app" && mv "$APP_DIR/mORTEX.app" "$DEST/mORTEX.app"
  echo "OK : $DEST/mORTEX.app"
fi
