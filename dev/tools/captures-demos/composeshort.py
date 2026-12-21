#!/usr/bin/env python3
# composeshort.py <projet> <langue> : short 9:16 (zooms sur l'action, mots à l'écran)
import os, json, re, sys, shutil, os
p, lang = sys.argv[1], sys.argv[2]
C = {"en":["*One click* to clean a plugin.","*⌘Z* brings the original back.","Same numbers: nothing lost."],
     "fr":["*Un clic* pour nettoyer un plugin.","*⌘Z* pour revenir en arrière.","Mêmes chiffres : rien n’est perdu."],
     "es":["*Un clic* para limpiar un plugin.","*⌘Z* devuelve el original.","Las mismas cifras: no se pierde nada."],
     "it":["*Un clic* per pulire un plugin.","*⌘Z* ripristina l’originale.","Stessi numeri: non si perde nulla."]}[lang]
s = open(p + '/index.html').read()
attr = lambda o: json.dumps(o, ensure_ascii=False).replace('&','&amp;').replace("'", '&#39;')
zooms = [{"s":0.6,"e":4.6,"x":0.5,"y":0.5,"scale":3.0,"label":""},{"s":4.9,"e":9.0,"x":0.62,"y":0.55,"scale":2.2,"label":""},{"s":9.2,"e":12.6,"x":0.5,"y":0.5,"scale":3.0,"label":""}]
host = ('<div id="demo" data-composition-id="msocle-zoom" data-composition-src="compositions/msocle/zoom/zoom.html"\n'
 '           data-start="3" data-duration="12.8" data-track-index="1" data-track-kind="graphics" data-width="1080" data-height="1920"\n'
 "           data-variable-values='" + attr({"src":"assets/demo.mp4","ratio":1.7778,"zooms":json.dumps(zooms),"click":"aucun"}) + "'></div>")
s = re.sub(r'<video id="demo".*?</video>', host, s, flags=re.S)
cues = [{"s":0.3,"e":4.4,"text":C[0]},{"s":5.0,"e":8.8,"text":C[1]},{"s":9.4,"e":12.6,"text":C[2]}]
sub = ('<div id="soustitres" data-composition-id="msocle-sous-titres" data-composition-src="compositions/msocle/sous-titres/sous-titres.html"\n'
 '           data-start="3" data-duration="12.8" data-track-index="3" data-track-kind="captions" data-width="1080" data-height="1920"\n'
 "           data-variable-values='" + attr({"cues":json.dumps(cues, ensure_ascii=False),"style":"mot","position":"haut"}) + "'></div>")
s = s.replace('</div>\n    <script>', sub + '\n    </div>\n    <script>', 1) if 'soustitres' not in s else s
s = s.replace('github.com/starbudweiser/mORTEX"', 'discord.gg/jRS4rvynx6"')
open(p + '/index.html','w').write(s)
if not os.path.exists(p + '/assets/capture.mp4'): shutil.copyfile(p + '/assets/demo.mp4', p + '/assets/capture.mp4')
print("ok")

# PATCH-TITRE : version masquée, titre centré (9:16) par une feuille de style du projet (la brique mSOCLE reste intacte)
sp=p+"/index.html"; x=open(sp).read().replace('"version":"3.3.1"'.replace("3.3.1","3.1.1"),'"version":""')
if "9x16" in x or "1080" in x and "1920" in x and "data-height=\"1920\"" in x:
    if "centrage-titre" not in x: x=x.replace("</head>",'<style id="centrage-titre">#msocle-titre-stage{justify-content:center !important;padding:0 !important}</style></head>',1)
open(sp,"w").write(x)
