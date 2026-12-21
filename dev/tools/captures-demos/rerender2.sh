#!/bin/zsh
# rerender2.sh <langue> <prise> <suffixe> : démo principale retimée + short + GIF (prises déjà filmées)
L=$1; N=$2; V=$3; W=/private/tmp/claude-501/s/595786552149/scratchpad/demo; MS="/Volumes/OWC 6To/TAF/DEV/APPLICATIONS/mSOCLE/cli/msocle.mjs"
cd $W
python3 scripts/retime.py $L || exit 1
SUB=$(python3 -c "import json;print(json.load(open('$W/scripts/texts.json'))['$L']['sub'])")
node "$MS" new "$W/hf/main-$L$V" --app mORTEX --format 16x9 --famille standard --video "$W/out/main-$L-retimed.mp4" --lang $L --version 3.1.1 --subtitle "$SUB" > /dev/null || exit 1
python3 scripts/compose.py hf/main-$L$V $L || exit 1
calcul-lourd node "$MS" render hf/main-$L$V --output mortex-3.1.1-demo-$L-16x9.mp4 > hf/render-main-$L.log 2>&1 || exit 1
node "$MS" new hf/short-$L$V --app mORTEX --video "$W/out/short-$L-clip.mp4" --format 9x16 --famille standard --lang $L --version 3.1.1 --subtitle "$SUB" --transition aucune > /dev/null || exit 1
python3 scripts/composeshort.py hf/short-$L$V $L
calcul-lourd node "$MS" render hf/short-$L$V --output mortex-3.1.1-short-$L-9x16.mp4 > hf/render-short-$L.log 2>&1 || exit 1
M=hf/main-$L$V/renders/mortex-3.1.1-demo-$L-16x9.mp4
ffmpeg -v error -y -ss 16.4 -t 13.2 -i $M -vf "fps=12,scale=960:-1:flags=lanczos,palettegen=max_colors=128:stats_mode=diff" out/pal-$L.png
ffmpeg -v error -y -ss 16.4 -t 13.2 -i $M -i out/pal-$L.png -lavfi "fps=12,scale=960:-1:flags=lanczos[x];[x][1:v]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle" out/final/mortex-3.1.1-clean-undo-$L.gif
echo "FINI $L"
