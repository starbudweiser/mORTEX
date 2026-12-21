#!/bin/zsh
# shot.sh <fichier.png> : capture silencieuse de la fenêtre mORTEX de test (pixels réels de la fenêtre)
WID=$(python3 /private/tmp/claude-501/s/269014058197/scratchpad/demo/scripts/mt.py tapes_list_targets '{"kind":"window"}' | python3 -c "
import json,sys
d=json.load(sys.stdin); t=json.loads(d['result']['content'][0]['text'])
print([w['window_id'] for w in t if w['app']=='mORTEX'][0])")
screencapture -l $WID -x -o "$1" && echo "$1 (fenêtre $WID)"
