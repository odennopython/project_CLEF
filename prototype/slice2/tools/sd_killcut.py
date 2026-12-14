#!/usr/bin/env python3
# sd_killcut.py（音の担当 SD、docs/170 §12）：sd_mixrec.js の録りから、とどめの前後 8 秒を最初の 3 回切り出して 1 本にし、曲のバスの落ちを測る。
#   python3 tools/sd_killcut.py <録りの置き場> <名> <出力 mp3>
import json, os, re, subprocess, sys
import numpy as np
D, n, outp = sys.argv[1:4]
d = json.load(open(os.path.join(D, n + '.json')))
def M(bus):
    e = subprocess.run(['ffmpeg', '-nostats', '-v', 'verbose', '-i', os.path.join(D, n + '_' + bus + '.wav'), '-af', 'ebur128=framelog=verbose', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return [(float(a), float(b) if b != '-inf' else -99) for a, b in re.findall(r't:\s*([\d.]+).*?M:\s*(-?[\d.]+|-inf)', e)]
mu = M('music'); dur = mu[-1][0]; c0 = d['ctxT'] - dur
fins = sorted(set(round(t - c0, 2) for t, nm, _ in d['sfxLog'] if nm == 'finisher'))[:3]
res = []
for f in fins:   # 記録の finisher は刃の抜け（入力の約 0.5〜1 秒後）。曲の落ちは入力から戻りまでなので、前 2.5 秒〜後 2 秒で見る
    base = [v for a, v in mu if f - 6 < a < f - 3]; b = sum(base) / len(base) if base else None
    w = [v for a, v in mu if f - 2.5 < a < f + 2]; mn = min(w) if w else None
    below = sum(1 for a, v in mu if f - 2.5 < a < f + 2 and b is not None and v < b - 10) * 0.1
    res.append({'t': f, 'music_base': round(b, 1) if b else None, 'music_min': mn, 'drop_db': round(mn - b, 1) if b and mn else None, 'sec_below_10db': round(below, 1)})
parts = []
for i, f in enumerate(fins):
    tmp = outp + '.%d.wav' % i
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', '%.2f' % max(0, f - 5), '-t', '8', '-i', os.path.join(D, n + '_out.wav'), '-af', 'afade=t=in:d=0.05,afade=t=out:st=7.6:d=0.4', tmp], check=True); parts.append(tmp)
lst = outp + '.txt'; open(lst, 'w').write(''.join("file '%s'\n" % p for p in parts))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-c:a', 'libmp3lame', '-b:a', '128k', outp], check=True)
for p in parts + [lst]: os.remove(p)
print(json.dumps({'name': n, 'kills': len(fins), 'res': res}, ensure_ascii=False))
