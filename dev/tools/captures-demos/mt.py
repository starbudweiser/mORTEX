#!/usr/bin/env python3
# Client MCP minimal pour mtapes-cli : python3 mt.py <outil> '<json des arguments>'
import json, subprocess, sys
CLI = "/Users/stephan/Applications/Applications Personnelles/mTAPES.app/Contents/MacOS/mtapes-cli"
tool = sys.argv[1] if len(sys.argv) > 1 else "tools/list"
args = json.loads(sys.argv[2]) if len(sys.argv) > 2 else {}
p = subprocess.Popen([CLI, "mcp"], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
def send(o): p.stdin.write(json.dumps(o) + "\n"); p.stdin.flush()
def recv():
    while True:
        l = p.stdout.readline()
        if not l: return None
        try: return json.loads(l)
        except Exception: continue
send({"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"claude-code","version":"1"}}})
recv(); send({"jsonrpc":"2.0","method":"notifications/initialized"})
if tool == "tools/list":
    send({"jsonrpc":"2.0","id":2,"method":"tools/list"})
else:
    send({"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":tool,"arguments":args}})
r = recv()
print(json.dumps(r, indent=1, ensure_ascii=False))
p.stdin.close(); p.terminate()
