# sd_skstat.py（音の担当 SD、docs/170 §15）：sd_skrec.js の録りから、板の音の大きさを曲・刀の当たりと比べる。
#   python3 tools/sd_skstat.py <録りの置き場> <名> [<名> …]
#   転がり（sk＝転がりのループ＋継ぎ目）：走っている間（R.roll.v>0.3・宙に浮いていない）の 400ms の窓ごとに、sk − 曲（dB、中央値と 90%）。速さ 10m/秒以上の窓は別に。
#   一瞬の音（move の群れ：着地・跳び・曲がり・擦れ）：出来事の後 0.3 秒の 50ms 窓の山（dB）。刀の当たり（combat の弾き・完璧）の山と比べる。
#   sk・move・combat には sfxBus の倍を掛ける（曲と同じ「出口の前」の点にそろえる）。
import json, os, sys, wave, numpy as np
D = sys.argv[1]
def rd(n, k):
    w = wave.open(os.path.join(D, '%s_%s.wav' % (n, k))); x = np.frombuffer(w.readframes(w.getnframes()), dtype='<i2').reshape(-1, 2).astype(np.float64) / 32768; return x, w.getframerate()
db = lambda p: 10 * np.log10(p + 1e-12)
res = {}
for n in sys.argv[2:]:
    j = json.load(open(os.path.join(D, n + '.json'))); g = j['sfxBus']
    a = {}; sr = None
    for k in ('music', 'sk', 'move', 'combat'): a[k], sr = rd(n, k)
    for k in ('sk', 'move', 'combat'): a[k] = a[k] * g
    N = min(len(v) for v in a.values()); t0c = j.get('ctx0', j['ctxT'] - N / sr); o_drop = round((j['ctxT'] - t0c) - N / sr, 2)   # 録りの抜け（秒）：多いと時刻がずれる
    pw = {k: (v[:N] ** 2).mean(1) for k, v in a.items()}
    W = int(0.4 * sr); st = j['st']; rows = []
    for s in st:
        i = int(s['t'] * sr)
        if i + W > N or not s.get('roll') or s['roll'] < 0.3 or s.get('air') or s.get('ph') != 'duel': continue
        rows.append((s['roll'], db(pw['sk'][i:i + W].mean()), db(pw['music'][i:i + W].mean())))
    r = np.array(rows) if rows else np.zeros((0, 3))
    o = {'run_windows': len(r), 'cap_drop_s': o_drop}
    if len(r):
        d = r[:, 1] - r[:, 2]; fast = r[:, 0] >= 10
        o.update({'sk_minus_music_med': round(float(np.median(d)), 1), 'sk_minus_music_p90': round(float(np.percentile(d, 90)), 1), 'sk_med_dB': round(float(np.median(r[:, 1])), 1), 'music_med_dB': round(float(np.median(r[:, 2])), 1),
                  'fast_windows': int(fast.sum()), 'sk_minus_music_fast_med': round(float(np.median(d[fast])), 1) if fast.any() else None, 'speed_med': round(float(np.median(r[:, 0])), 1), 'speed_max': round(float(r[:, 0].max()), 1)})
    W5 = int(0.05 * sr)
    def peak(k, t):
        i = int((t - t0c) * sr)
        if i < 0 or i + int(0.3 * sr) > N: return None
        return max(db(pw[k][i + q * W5 // 2:i + q * W5 // 2 + W5].mean()) for q in range(12))
    ev = {}
    for t, name, f in j['sfxLog']:
        k = 'combat' if name in ('parry', 'perfect', 'stamp') else 'move' if name in ('land', 'ollie', 'skid', 'dodge') else 'sk' if name == 'thunk' else None
        if not k: continue
        p = peak(k, t); mu = None
        i = int((t - t0c) * sr)
        if p is None: continue
        mu = db(pw['music'][max(0, i - W):i + W].mean())
        ev.setdefault(name, []).append((p, p - mu))
    o['events'] = {k: {'n': len(v), 'peak_med_dB': round(float(np.median([x[0] for x in v])), 1), 'peak_minus_music_med': round(float(np.median([x[1] for x in v])), 1)} for k, v in ev.items()}
    res[n] = o; print(n, json.dumps(o, ensure_ascii=False))
json.dump(res, open(os.path.join(D, 'skstat_' + '_'.join(sys.argv[2:]) + '.json'), 'w'), ensure_ascii=False, indent=1)
