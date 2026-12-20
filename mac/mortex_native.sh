#!/bin/bash
# mORTEX : compile mortex-native (mac/rust/mortex-native), l'addon N-API Rust qui parcourt un dossier
# en parallèle à la place du repli JavaScript de turbowalk (patches/turbowalk@3.2.0.patch), et le
# dépose dans mac/native/out/mortex-native.node. package.sh le copie dans mORTEX.app/Contents/Resources ;
# sans lui, turbowalk retombe tout seul sur son ancien parcours.
# Usage : mac/mortex_native.sh   Journal : logs/mortex_native.log
# Prérequis : rust (rustup) ; la première compilation télécharge les crates (napi, rayon, libc).
set -euo pipefail
APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
export PATH="$HOME/.cargo/bin:$PATH"
OUT="$APP_DIR/mac/native/out"
mkdir -p "$APP_DIR/logs" "$OUT"
(cd "$APP_DIR/mac/rust/mortex-native" && cargo build --release --locked --target aarch64-apple-darwin) \
  > "$APP_DIR/logs/mortex_native.log" 2>&1 \
  || { tail -20 "$APP_DIR/logs/mortex_native.log"; exit 1; }
cp "$APP_DIR/mac/rust/mortex-native/target/aarch64-apple-darwin/release/libmortex_native.dylib" "$OUT/mortex-native.node"
chmod 755 "$OUT/mortex-native.node"
# le nom d'installation ne doit pas pointer vers le dossier de compilation ; la signature ad hoc
# de rustc saute avec install_name_tool, on la refait (la vraie signature vient de sign_app.sh)
install_name_tool -id @rpath/mortex-native.node "$OUT/mortex-native.node"
codesign --force --sign - "$OUT/mortex-native.node" > /dev/null 2>&1
echo "mortex-native : $OUT/mortex-native.node"
