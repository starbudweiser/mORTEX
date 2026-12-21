#!/bin/zsh
# mkbottle.sh <dossier de prise> : fausse bouteille CrossOver + faux Skyrim SE neufs (aucune donnée réelle) et bottles.json du profil
set -e
W=/private/tmp/claude-501/s/595786552149/scratchpad/demo
N="$1"; mkdir -p "$N/prof"
B="$N/fake/bottles/Skyrim SE"; G="$B/drive_c/Games/Skyrim Special Edition"; DOC="$B/drive_c/users/crossover/Documents/My Games/Skyrim Special Edition"
mkdir -p "$G/Data/SKSE/Plugins" "$B/drive_c/users/crossover/AppData/Local/Skyrim Special Edition" "$DOC/SKSE" "$DOC/Saves" "$B/drive_c/windows/system32"
cp "$W/pristine/SkyrimSE.exe" "$W/pristine/skse64_loader.exe" "$G/"
touch "$G/.vortex-live-test" "$G/Skyrim.ccc" "$G/Data/SKSE/Plugins/versionlib-1-6-1170-0.bin" "$B/system.reg" "$B/user.reg"
cp "$W/pristine/Skyrim.esm" "$G/Data/Skyrim.esm"
printf '[Bottle]\n"Description" = "Skyrim SE"\n"Template" = "win10_64"\n\n[EnvironmentVariables]\n"CX_GRAPHICS_BACKEND" = "dxmt"\n' > "$B/cxbottle.conf"
printf '[General]\nsLanguage=ENGLISH\n\n[Display]\nbFull Screen=1\n' > "$DOC/Skyrim.ini"
printf '[Display]\niSize W=1920\niSize H=1080\nbFull Screen=1\nfShadowDistance=8000.0000\n\n[Controls]\nbGamepadEnable=1\n' > "$DOC/SkyrimPrefs.ini"
printf '[General]\nbPlayerMapMarkersVisible=1\n' > "$DOC/SkyrimCustom.ini"
# plugin posé à la main dans Data (hors mod) : celui qu'on nettoie
cat > "$N/prof/bottles.json" <<J
{
  "userDir": "$B/drive_c/users/crossover",
  "roots": ["$N/fake/bottles"],
  "activeBottle": "$B",
  "exclusive": true
}
J
echo "bouteille prête : $N"
