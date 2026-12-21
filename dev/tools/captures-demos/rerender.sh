#!/bin/zsh
# rerender.sh <langue> <prise> : refait l'export (post), recopie la capture dans les projets et re-rend principale, short et GIF
L=$1; N=$2; W=/private/tmp/claude-501/s/595786552149/scratchpad/demo; MS="/Volumes/OWC 6To/TAF/DEV/APPLICATIONS/mSOCLE/cli/msocle.mjs"
cd $W
T=$(ls -dt "/Users/stephan/Movies/mTAPES/mortex-demo-$L-$N "*.tape | head -1)
./scripts/post.sh "$T" "$W/out/main-$L-capture.mp4" > /dev/null || exit 1
cp out/main-$L-capture.mp4 hf/main-$L/assets/demo.mp4; cp out/main-$L-capture.mp4 hf/main-$L/assets/capture.mp4
ffmpeg -v error -y -ss 15.6 -t 12.8 -i out/main-$L-capture.mp4 -an -c:v libx264 -preset slow -crf 14 -g 60 -pix_fmt yuv420p out/short-$L-clip.mp4
cp out/short-$L-clip.mp4 hf/short-$L/assets/demo.mp4; cp out/short-$L-clip.mp4 hf/short-$L/assets/capture.mp4
calcul-lourd node "$MS" render hf/main-$L --output mortex-3.1.1-demo-$L-16x9.mp4 > hf/render-main-$L.log 2>&1
calcul-lourd node "$MS" render hf/short-$L --output mortex-3.1.1-short-$L-9x16.mp4 > hf/render-short-$L.log 2>&1
M=hf/main-$L/renders/mortex-3.1.1-demo-$L-16x9.mp4
ffmpeg -v error -y -ss 17.2 -t 14.3 -i $M -vf "fps=12,scale=960:-1:flags=lanczos,palettegen=max_colors=128:stats_mode=diff" out/pal-$L.png
ffmpeg -v error -y -ss 17.2 -t 14.3 -i $M -i out/pal-$L.png -lavfi "fps=12,scale=960:-1:flags=lanczos[x];[x][1:v]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle" out/final/mortex-3.1.1-clean-undo-$L.gif
echo "RERENDU $L"
