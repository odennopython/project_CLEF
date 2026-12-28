"""消した録音のうち、要る楽器だけを取り直す（VSCO 2 CE／VCSL、どちらも CC0）。python torinaosu.py 楽器…"""
import sys, re, os, json, tempfile, urllib.request, urllib.parse, numpy as np
from concurrent.futures import ThreadPoolExecutor
os.makedirs('/tmp/claude-0/s/678062605581/scratchpad/kyoku/nise/vsco/VSCO', exist_ok=True); os.makedirs('nise/vcsl/VCSL', exist_ok=True)
B = '/tmp/claude-0/s/678062605581/scratchpad/ongaku/work/'; os.environ['SND_WORK'] = '/tmp/claude-0/s/678062605581/scratchpad/kyoku/nise'
import samples as S
J = json.load(open(B + 'bank.json')); U = {'V': 'https://raw.githubusercontent.com/sgossner/VSCO-2-CE/master/', 'L': 'https://raw.githubusercontent.com/sgossner/VCSL/master/'}
def dirs(k):
    if k in S.PITCHED: d = S.PITCHED[k][0]; return [('L', d[2:]) if d[:2] == 'L:' else ('V', d)]
    return [(('L', os.path.dirname(p[2:])) if p[:2] == 'L:' else ('V', os.path.dirname(p))) for p in S.PERC[k]]
def one(a):
    k, r = a; p = B + 'bank/' + r['f']
    if os.path.exists(p): return 0
    b = r['f'][len(k) + 2:-4]; b2 = re.sub(r'(^|_)([A-G])s(-?\d)', r'\1\2#\3', b); e = ''
    for q in dict.fromkeys([b2, b, b2.replace('_', ' '), b]):
        for rp, d in dirs(k):
            for ext in ('.wav',):
                u = U[rp] + urllib.parse.quote(d + '/' + q + ext)
                try: x = urllib.request.urlopen(u, timeout=40).read()
                except Exception as ex: e = f'{ex} {u}'; continue
                with tempfile.NamedTemporaryFile(suffix='.wav', dir='.') as f:
                    f.write(x); f.flush(); y = S.load(f.name)
                i, at = S.onset(y, .02 if k in S.PITCHED else .03); y = y[i:][:int(S.SR * (7 if J[k]['ty'] == 's' else 5 if J[k]['ty'] == 'p' else 9))]; np.save(p, y.astype(np.float16)); return len(y) * 4
    return e
for k in sys.argv[1:]:
    with ThreadPoolExecutor(8) as P: R = list(P.map(one, [(k, r) for r in J[k]['s']]))
    print(k, sum(isinstance(r, int) and r > 0 for r in R), '本', round(sum(r for r in R if isinstance(r, int)) / 1e6), 'MB', [r for r in R if isinstance(r, str)][:2], flush=True)
