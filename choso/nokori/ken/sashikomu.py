# 焼いてある一振り（taba_*.json）を player.{json,bin} の後ろへ足す：python sashikomu.py <choso> <taba.json>
import sys, os, json, base64
P = os.path.join(sys.argv[1], 'game/assets/anim/player'); T = json.load(open(sys.argv[2])); j = json.load(open(P + '.json')); B = open(P + '.bin', 'rb').read(); blob = b''; cl = {}
for n, c in j['clips'].items():
    if n in T: continue
    cl[n] = {**c, 'o': len(blob)}; blob += B[c['o']:c['o'] + c['n'] * 174]
for n, c in T.items(): d = base64.b64decode(c.pop('d')); assert len(d) == c['n'] * 174; cl[n] = {**c, 'o': len(blob)}; blob += d
for e, d in (('.bin', blob), ('.json', json.dumps({'bones': j['bones'], 'clips': cl}, separators=(',', ':')).encode())): open(P + e + '.tmp8', 'wb').write(d); os.replace(P + e + '.tmp8', P + e)
print('足した', *T, len(blob) // 1024, 'KB')
