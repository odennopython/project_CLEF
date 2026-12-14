#!/usr/bin/env python3
# sd_mixstat.py（音の担当 SD、docs/170）：sd_mixrec.js の録りを ffmpeg の ebur128 で測る。
#   python3 tools/sd_mixstat.py <録りの置き場> <名> [<名> …]
#   出す物：バスごとの I（LUFS）・真のピーク・LRA、sfx・amb・verb は sfxBus の倍を掛けた値（出口の前の同じ点）、
#   とどめ（finisher）の前後 3 秒の床（amb）の短い大きさ（M、400ms）の差＝「倒すたびに走りの音が消える」の量。
import json, os, re, subprocess, sys, math

def ebur(path, gain_db=0.0):
    af = ('volume=%.3fdB,' % gain_db if gain_db else '') + 'ebur128=peak=true:framelog=verbose'
    r = subprocess.run(['ffmpeg', '-nostats', '-hide_banner', '-v', 'verbose', '-i', path, '-af', af, '-f', 'null', '-'], capture_output=True, text=True)
    e = r.stderr
    def last(pat):
        m = re.findall(pat, e)
        return float(m[-1]) if m else None
    I = last(r'I:\s+(-?[\d.]+) LUFS'); LRA = last(r'LRA:\s+(-?[\d.]+) LU'); TP = last(r'Peak:\s+(-?[\d.]+|-inf) dBFS')
    M = [(float(t), float(m)) for t, m in re.findall(r't:\s*([\d.]+)\s+TARGET.*?M:\s*(-?[\d.]+|-inf)', e) if m != '-inf'] if False else []
    ms = []
    for line in e.splitlines():
        m = re.search(r't:\s*([\d.]+).*?M:\s*(-?[\d.]+|-inf)', line)
        if m: ms.append((float(m.group(1)), float(m.group(2)) if m.group(2) != '-inf' else -120.0))
    return {'I': I, 'LRA': LRA, 'TP': TP, 'M': ms}

def main():
    d, names = sys.argv[1], sys.argv[2:]
    out = {}
    for n in names:
        js = json.load(open(os.path.join(d, n + '.json')))
        k = 20 * math.log10(max(1e-6, js.get('sfxBus', 1)))
        row = {}
        for bus in ['out', 'music', 'sfx', 'amb', 'verb']:
            p = os.path.join(d, n + '_' + bus + '.wav')
            if not os.path.exists(p): continue
            r = ebur(p, k if bus in ('sfx', 'amb', 'verb') else 0.0)
            row[bus] = {x: r[x] for x in ('I', 'LRA', 'TP')}
            if bus == 'amb': ambM = r['M']
            if bus == 'out': outM = r['M']
        # とどめの前後：A.log の時刻（ctx の秒）を録りの秒へ。録りの始め＝ctxT（終わり）−録りの長さ
        dur = len(outM) / 10.0 if outM else 0
        c0 = js['ctxT'] - dur
        fins = [t - c0 for t, nm, f in js['sfxLog'] if nm == 'finisher']
        def mean(ms, a, b):
            v = [10 ** (m / 10) for t, m in ms if a <= t < b and m > -100]
            return 10 * math.log10(sum(v) / len(v)) if v else None
        dips = []
        for t in fins:
            pre, post = mean(ambM, t - 3, t - 0.5), mean(ambM, t + 0.3, t + 2.5)
            if pre is not None and post is not None: dips.append(round(post - pre, 1))
        row['fin'] = {'n': len(fins), 'ambDropDb': dips}
        cnt = js.get('counts', {})
        row['counts'] = {k2: cnt[k2] for k2 in ('parry', 'perfect', 'hit', 'hurt', 'finisher', 'tell', 'glint', 'clear', 'don', 'thunk', 'hop_chi') if k2 in cnt}
        row['tracks'] = sorted(set(s['track'] for s in js['st'] if s.get('track')))
        row['firstBeds'] = next((s['t'] for s in js['st'] if s.get('beds')), None)
        out[n] = row
        print(n, json.dumps(row, ensure_ascii=False))
    json.dump(out, open(os.path.join(d, 'stat_' + '_'.join(names)[:60] + '.json'), 'w'), ensure_ascii=False, indent=1)

main()
