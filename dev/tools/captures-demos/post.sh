#!/bin/zsh
# post.sh <prise.tape> <sortie.mp4> : écarte le pointeur réel et les marques positionnées, exporte la capture simple, en H.264 60 i/s constant pour HyperFrames
T="$1"; OUT="$2"; W=/private/tmp/claude-501/s/595786552149/scratchpad/demo/scripts
CLI="/Users/stephan/Applications/Applications Personnelles/mTAPES.app/Contents/MacOS/mtapes-cli"
python3 $W/cleanptr.py "$T" && python3 $W/cleanevents.py "$T" || exit 1
"$CLI" export "$T" --dest plain > /dev/null || exit 1
ffmpeg -v error -y -i "$T/exports/capture.mp4" -an -vf "delogo=x=2:y=2:w=90:h=46,fps=60,format=yuv420p" -c:v libx264 -preset slow -crf 14 -g 60 -movflags +faststart "$OUT" && echo "$OUT" && ffprobe -v error -show_entries stream=width,height,r_frame_rate,nb_frames,duration -of default=nw=1 "$OUT"
