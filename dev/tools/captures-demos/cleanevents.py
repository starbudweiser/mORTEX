#!/usr/bin/env python3
# cleanevents.py <prise.tape> : ne garde que les marques sans position (chapitres, touches) ; l'original est gardé en events.orig.jsonl
import json, sys, os, shutil
p = sys.argv[1]; f = os.path.join(p, "events.jsonl"); o = os.path.join(p, "events.orig.jsonl")
if not os.path.exists(o): shutil.copy(f, o)
keep = []
for l in open(o):
    if not l.strip(): continue
    e = json.loads(l)
    if e.get("kind") in ("chapter", "key"): keep.append(e)
open(f, "w").write("\n".join(json.dumps(e, ensure_ascii=False) for e in keep) + "\n")
print("événements gardés :", len(keep))
