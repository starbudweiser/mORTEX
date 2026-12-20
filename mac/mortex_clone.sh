#!/bin/bash
# mORTEX : compile mortex-clone (mac/rust/mortex-clone), l'exécutable Rust qui clone un dossier avec
# clonefile(2) pour les instantanés Time Machine, et le dépose dans mac/native/out/.
# package.sh le copie dans mORTEX.app/Contents/Resources ; sans lui, l'appli retombe sur `cp -cRp`.
# Usage : mac/mortex_clone.sh   Journal : logs/mortex_clone.log
# Prérequis : rust (rustup). Aucune dépendance à télécharger.
set -euo pipefail
APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
export PATH="$HOME/.cargo/bin:$PATH"
OUT="$APP_DIR/mac/native/out"
mkdir -p "$APP_DIR/logs" "$OUT"
(cd "$APP_DIR/mac/rust/mortex-clone" && cargo build --release --locked --target aarch64-apple-darwin) \
  > "$APP_DIR/logs/mortex_clone.log" 2>&1 \
  || { tail -20 "$APP_DIR/logs/mortex_clone.log"; exit 1; }
cp "$APP_DIR/mac/rust/mortex-clone/target/aarch64-apple-darwin/release/mortex-clone" "$OUT/mortex-clone"
chmod 755 "$OUT/mortex-clone"
echo "mortex-clone : $OUT/mortex-clone"
