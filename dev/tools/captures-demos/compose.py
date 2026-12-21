#!/usr/bin/env python3
# compose.py <projet> <langue> : remplace la vidéo plein cadre par la brique zoom, les chapitres par les sous-titres
import os, json, re, sys, html
p, lang = sys.argv[1], sys.argv[2]
T = json.load(open('/private/tmp/claude-501/s/595786552149/scratchpad/demo/scripts/texts.json'))[lang]
s = open(p + '/index.html').read()
attr = lambda o: json.dumps(o, ensure_ascii=False).replace('&','&amp;').replace("'", '&#39;')
PL = json.load(open('/private/tmp/claude-501/s/595786552149/scratchpad/demo/out/plan-%s.json' % lang))
D = PL['D']
zooms = PL["zooms"]
zoomhost = ('<div id="demo" data-composition-id="msocle-zoom" data-composition-src="compositions/msocle/zoom/zoom.html"\n'
 '           data-start="3" data-duration="' + str(D) + '" data-track-index="1" data-track-kind="graphics" data-width="1920" data-height="1080"\n'
 "           data-variable-values='" + attr({"src":"assets/demo.mp4","ratio":1.7778,"zooms":json.dumps(zooms),"click":"aucun"}) + "'></div>")
s = re.sub(r'<video id="demo".*?</video>', zoomhost, s, flags=re.S)
def host(i, cues, pos, track):
    return ('<div id="' + i + '" data-composition-id="msocle-sous-titres" data-composition-src="compositions/msocle/sous-titres/sous-titres.html"\n'
     '           data-start="3" data-duration="' + str(D) + '" data-track-index="' + str(track) + '" data-track-kind="captions" data-width="1920" data-height="1080"\n'
     "           data-variable-values='" + attr({"cues":json.dumps(cues, ensure_ascii=False),"style":"ligne","position":pos}) + "'></div>")
allc = [{"s":a,"e":b,"text":t,"pos":pp} for a,b,t,pp in PL["cues"]]
top = [c for c in allc if c["pos"]=="haut"]
bot = [c for c in allc if c["pos"]!="haut"]
for c in allc: del c["pos"]
sub = host("soustitres", bot, "bas", 3) + "\n      " + host("soustitres-haut", top, "haut", 4)
if 'id="chapitres"' in s:
    s = re.sub(r'<div id="chapitres".*?</div>', sub, s, flags=re.S)
else:
    s = s.replace('<div id="transition-1"', sub + '\n      <div id="transition-1"', 1)
s = s.replace('github.com/starbudweiser/mORTEX"', 'github.com/starbudweiser/mORTEX  ·  discord.gg/jRS4rvynx6"')
tot = 3 + D + 4
s = re.sub(r'(data-composition-id="main" data-start="0" data-duration=")[\d.]+', lambda m: m.group(1) + f"{tot:.3f}", s)
s = re.sub(r'(id="fin"[^>]*?\n\s*data-start=")[\d.]+', lambda m: m.group(1) + f"{3 + D:.3f}", s)
s = re.sub(r'(id="transition-2"[^>]*?\n\s*data-start=")[\d.]+', lambda m: m.group(1) + f"{3 + D - 0.3:.3f}", s)
open(p + '/index.html','w').write(s)
print("ok")
import shutil,os;p=sys.argv[1];shutil.copyfile(p+"/assets/demo.mp4",p+"/assets/capture.mp4") if not os.path.exists(p+"/assets/capture.mp4") else None

# PATCH-TITRE : version masquée, titre centré (9:16) par une feuille de style du projet (la brique mSOCLE reste intacte)
sp=p+"/index.html"; x=open(sp).read().replace('"version":"3.3.1"'.replace("3.3.1","3.1.1"),'"version":""')
if "9x16" in x or "1080" in x and "1920" in x and "data-height=\"1920\"" in x:
    if "centrage-titre" not in x: x=x.replace("</head>",'<style id="centrage-titre">#msocle-titre-stage{justify-content:center !important;padding:0 !important}</style></head>',1)
open(sp,"w").write(x)
