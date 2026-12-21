#!/bin/zsh
W=/private/tmp/claude-501/s/595786552149/scratchpad/demo; MS="/Volumes/OWC 6To/TAF/DEV/APPLICATIONS/mSOCLE/cli/msocle.mjs"; cd $W
for L in fr en es it; do
calcul-lourd node "$MS" render hf/short-${L}9 --output mortex-3.1.1-short-$L-9x16.mp4 > hf/render-short9-$L.log 2>&1; echo "short $L $?"
[ $L = fr ] || { calcul-lourd node "$MS" render hf/main-${L}8 --output mortex-3.1.1-demo-$L-16x9.mp4 > hf/render-main8-$L.log 2>&1; echo "main $L $?"; }
done
echo TOUT FINI
