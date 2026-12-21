#!/bin/zsh
# pipeline.sh <langue> <prise> : prépare la prise, filme, exporte, habille (principale + short) et rend, puis fabrique le GIF
L=$1; N=$2; W=/private/tmp/claude-501/s/595786552149/scratchpad/demo; MS="/Volumes/OWC 6To/TAF/DEV/APPLICATIONS/mSOCLE/cli/msocle.mjs"
cd $W
if [ "$3" != "reuse" ]; then
./scripts/run.sh $N $L > $N.setup.log 2>&1 || { echo "setup KO"; exit 1; }
(cd scripts && node scenario.mjs $L $N > ../$N.scenario.log 2>&1) || { echo "scénario KO"; exit 1; }
fi
T=$(ls -dt "/Users/stephan/Movies/mTAPES/mortex-demo-$L-$N "*.tape | head -1)
./scripts/post.sh "$T" "$W/out/main-$L-capture.mp4" > /dev/null || { echo "post KO"; exit 1; }
SUB=$(python3 -c "import json;print(json.load(open('$W/scripts/texts.json'))['$L']['sub'])")
node "$MS" from-tape "$T" "$W/hf/main-$L$V" --format 16x9 --famille standard --video "$W/out/main-$L-capture.mp4" --lang $L --version 3.1.1 --subtitle "$SUB" > /dev/null
python3 scripts/compose.py hf/main-$L$V $L
calcul-lourd node "$MS" render hf/main-$L$V --output mortex-3.1.1-demo-$L-16x9.mp4 > hf/render-main-$L.log 2>&1
ffmpeg -v error -y -ss 15.9 -t 12.8 -i out/main-$L-capture.mp4 -an -c:v libx264 -preset slow -crf 14 -g 60 -pix_fmt yuv420p out/short-$L-clip.mp4
node "$MS" new hf/short-$L$V --app mORTEX --video "$W/out/short-$L-clip.mp4" --format 9x16 --famille standard --lang $L --version 3.1.1 --subtitle "$SUB" --transition aucune > /dev/null
python3 scripts/composeshort.py hf/short-$L$V $L
calcul-lourd node "$MS" render hf/short-$L$V --output mortex-3.1.1-short-$L-9x16.mp4 > hf/render-short-$L.log 2>&1
M=hf/main-$L$V/renders/mortex-3.1.1-demo-$L-16x9.mp4
ffmpeg -v error -y -ss 17.2 -t 14.3 -i $M -vf "fps=12,scale=960:-1:flags=lanczos,palettegen=max_colors=128:stats_mode=diff" out/pal-$L.png
ffmpeg -v error -y -ss 17.2 -t 14.3 -i $M -i out/pal-$L.png -lavfi "fps=12,scale=960:-1:flags=lanczos[x];[x][1:v]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle" out/final/mortex-3.1.1-clean-undo-$L.gif
echo "FINI $L"
