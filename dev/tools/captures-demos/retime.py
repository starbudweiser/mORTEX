#!/usr/bin/env python3
# retime.py <langue> : coupe les temps morts de la capture, allonge la fin (comparatif Time Machine >= 4 s),
# écrit out/main-<l>-retimed.mp4 et out/plan-<l>.json (durée, sous-titres, zooms recalés)
import json, subprocess, sys
L = sys.argv[1]
W = '/private/tmp/claude-501/s/595786552149/scratchpad/demo'
P = {"en": (40.6, 42.55, 44.6), "fr": (40.9, 42.85, 44.8), "es": (40.9, 42.9, 44.9), "it": (40.75, 42.65, 44.8)}[L]
close, nav, cmpa = P
CUTS = [(3.0,3.4),(9.7,10.1),(24.8,25.9),(29.1,30.0),(34.8,35.8),(37.2,38.5)]
DUP = (close+0.4, close+0.9)          # image fixe répétée : 0,5 s de plus sur le plan "agent"
CMP_READ = 4.2
src = f'{W}/out/main-{L}-capture.mp4'
ln = float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',src]).decode())
def m(t):
    r = t
    for a,b in CUTS:
        if t >= b: r -= (b-a)
        elif t > a: r -= (t-a)
    if t >= DUP[1]: r += DUP[1]-DUP[0]
    return round(r, 3)
# segments à garder (temps de la capture)
pts = [0.0]
segs = []
cur = 0.0
for a,b in CUTS:
    segs.append((cur,a)); cur = b
segs.append((cur, ln))
out = []
for a,b in segs:
    if a < DUP[1] <= b and a <= DUP[0]:
        out += [(a,DUP[1]), DUP, (DUP[1], b)]
    else:
        out.append((a,b))
D = round(m(cmpa) + CMP_READ, 2)
F = round(D - m(ln), 3)
assert F >= 0, F
fc = ''.join(f'[0:v]trim=start={a}:end={b},setpts=PTS-STARTPTS[v{i}];' for i,(a,b) in enumerate(out))
fc += ''.join(f'[v{i}]' for i in range(len(out))) + f'concat=n={len(out)}:v=1:a=0,fps=60,tpad=stop_mode=clone:stop_duration={F}[o]'
subprocess.check_call(['ffmpeg','-v','error','-y','-i',src,'-filter_complex',fc,'-map','[o]','-an','-c:v','libx264','-preset','slow','-crf','14','-g','60','-pix_fmt','yuv420p',f'{W}/out/main-{L}-retimed.mp4'])
T = json.load(open(f'{W}/scripts/texts.json'))[L]
c = {k:v for k,v in T['cuesnew'].items()} if 'cuesnew' in T else None
txt = T['cues']   # 13 cues: indices 0..7 fixes, 8-9 haut, 10 agent (ancien), 11 TM, 12 compare
agent_txt = T['agent']
cues = []
for i,(a,b,t) in enumerate(txt):
    if i in (10,): continue
    if i == 11: a2,b2 = m(nav)+0.05, m(cmpa)+0.1
    elif i == 12: a2,b2 = m(cmpa)+0.2, D-0.1
    else: a2,b2 = m(a), m(b)
    cues.append((round(a2,2), round(b2,2), t, 'haut' if i in (8,9) else 'bas'))
cues.append((round(m(close)+0.1,2), round(m(nav)-0.05,2), agent_txt, 'bas'))
cues.sort()
zs = [(8.0,9.7,.9,.3,1.5),(16.6,20.1,.5,.5,1.5),(25.9,28.5,.5,.5,1.5),(30.6,34.0,.5,.7,1.3)]
zooms = [{"s":m(a),"e":m(b),"x":x,"y":y,"scale":s,"label":""} for a,b,x,y,s in zs]
zooms.append({"s":round(m(cmpa)+0.1,2),"e":round(D-0.1,2),"x":.8,"y":.55,"scale":1.4,"label":""})
plan = {"D":D,"cues":cues,"zooms":zooms,"closeNew":m(close),"navNew":m(nav),"cmpNew":m(cmpa),"map":{"t_8":m(8.0)}}
json.dump(plan, open(f'{W}/out/plan-{L}.json','w'), ensure_ascii=False, indent=1)
print(L, 'D', D, 'total', 3+D+4, 'F', F, 'agent', cues[-1] if False else [x for x in cues if x[2]==agent_txt])
