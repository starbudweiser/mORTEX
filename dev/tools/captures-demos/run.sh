#!/bin/zsh
# run.sh <prise> <langue> : bouteille neuve, profil neuf, lancement silencieux, préparation (setup.mjs)
W=/private/tmp/claude-501/s/595786552149/scratchpad/demo
N=$W/takes/$1; L=${2:-en}
[ -e "$N" ] && { echo "$N existe déjà : choisir un autre nom de prise"; exit 1; }
pkill -f "mORTEX.app/Contents/MacOS/mORTEX --user-data=" ; sleep 2
$W/scripts/mkbottle.sh "$N" || exit 1
unset ELECTRON_RUN_AS_NODE
open -g -j -n --stdout "$N/out.log" --stderr "$N/err.log" "$HOME/Applications/Skyrim Tools/mORTEX.app" --args --user-data="$N/prof" --remote-debugging-port=9444 --force-device-scale-factor=1.3333333
for i in $(seq 1 40); do sleep 2; curl -s -m2 http://127.0.0.1:9444/json/list | grep -q index.html && break; done
sleep 4
cd $W/scripts && node setup.mjs $L
