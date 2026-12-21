#!/bin/zsh
W=/private/tmp/claude-501/s/595786552149/scratchpad/demo; MS="/Volumes/OWC 6To/TAF/DEV/APPLICATIONS/mSOCLE/cli/msocle.mjs"; cd $W
for L in en fr es it; do
SUB=$(python3 -c "import json;print(json.load(open('$W/scripts/texts.json'))['$L']['sub'])")
node "$MS" new hf/short-${L}6 --app mORTEX --video "$W/out/short-$L-clip.mp4" --format 9x16 --famille standard --lang $L --version 3.1.1 --subtitle "$SUB" --transition aucune > /dev/null
python3 scripts/composeshort.py hf/short-${L}6 $L
calcul-lourd node "$MS" render hf/short-${L}6 --output mortex-3.1.1-short-$L-9x16.mp4 > hf/render-short6-$L.log 2>&1
done
echo ok > shorts.done
