#!/usr/bin/env python3
# cleanptr.py <prise.tape> : écarte le pointeur réel de la trajectoire enregistrée (hors de toute fenêtre), l'original est gardé en pointer.orig.bin
import struct, sys, shutil, os
p = sys.argv[1]; f = os.path.join(p, "pointer.bin"); o = os.path.join(p, "pointer.orig.bin")
if not os.path.exists(o): shutil.copy(f, o)
d = open(o, "rb").read()
head, body = d[:8], d[8:]
n = len(body) // 24
out = bytearray(head)
for i in range(n):
    t, x, y = struct.unpack("<ddd", body[i*24:(i+1)*24])
    out += struct.pack("<ddd", t, -9000.0, -9000.0)
out += body[n*24:]
open(f, "wb").write(out)
print("pointeur écarté :", n, "positions")
