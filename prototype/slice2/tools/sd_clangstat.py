# sd_clangstat.py（音の担当 SD、docs/170 §13.5）：sd_clangrec.js の録りを測る。刀の当たりが曲を潰していないか・続けての弾きで鳴りが重ならないか。
#   python3 tools/sd_clangstat.py <録りの置き場> <名> [<名> …]
#   各出来事（弾き・完璧）の後を 2 つに分けて測る：頭（0〜0.3 秒）・尾（0.3〜1.5 秒、次の出来事まで）。
#   sfx は sfxBus の倍を掛けた値（曲と同じ「出口の前」の点）。曲は musicBus（引き＝ダッキングの後）。dB は RMS（左右の平均の力）。
import json, os, sys, numpy as np
D = sys.argv[1]
def db(x): return 10 * np.log10(np.mean(x ** 2) + 1e-12)
out = {}
for n in sys.argv[2:]:
    j = json.load(open(os.path.join(D, n + '.json'))); sr = j['sr']; t0 = j['t0']
    a = {k: np.fromfile(os.path.join(D, '%s_%s.f32' % (n, k)), dtype='<f4').reshape(-1, 2).astype(np.float64) for k in ('out', 'music', 'sfx')}
    a['sfx'] *= j['sfxBus']
    ev = sorted({round(x['t'] - t0, 3) for x in j['log'] if x['name'] in ('parry', 'perfect') and x['t'] >= t0 - 0.05})
    seg = lambda k, s, e: a[k][max(0, int(s * sr)):max(int(s * sr) + 1, int(e * sr))]
    rows = []
    for i, e in enumerate(ev):
        nx = ev[i + 1] if i + 1 < len(ev) else e + 1.5
        h = (e, min(e + 0.3, nx)); t = (e + 0.3, min(e + 1.5, nx))
        r = {'t': e, 'head_sfx': db(seg('sfx', *h)), 'head_music': db(seg('music', *h)), 'head_out': db(seg('out', *h))}
        if t[1] - t[0] > 0.2: r.update({'tail_sfx': db(seg('sfx', *t)), 'tail_music': db(seg('music', *t)), 'tail_out': db(seg('out', *t))})
        rows.append(r)
    pre = db(seg('music', max(0, ev[0] - 3), ev[0] - 0.05)) if ev[0] > 0.5 else None
    o = {'events': len(ev), 'out_peak_dBFS': round(20 * np.log10(np.abs(a['out']).max()), 2),
         'out_over_-3dBFS_ms': round(1000 * np.sum(np.abs(a['out']).max(1) > 10 ** (-3 / 20)) / sr, 1),
         'lim_red_min_dB': min(r[1] for r in j['red']), 'lim_red_samples': len(j['red']), 'choked': j.get('choked', 0),
         'head_sfx_minus_music': round(float(np.median([r['head_sfx'] - r['head_music'] for r in rows])), 1),
         'tail_sfx_minus_music': round(float(np.median([r['tail_sfx'] - r['tail_music'] for r in rows if 'tail_sfx' in r])), 1) if any('tail_sfx' in r for r in rows) else None,
         'music_head_median': round(float(np.median([r['head_music'] for r in rows])), 1),
         'chain_floor': None}
    # 続けての弾き（8〜10.6 秒の 6 回）：打ちと打ちの間の谷の大きさ（打ちの頭からの差）。鳴りが重なって溜まると谷が浅くなる
    ch = [e for e in ev if 7.9 < e < 10.8]
    if len(ch) >= 3:
        pk = [max(db(seg('sfx', e + k * 0.01, e + k * 0.01 + 0.03)) for k in range(25)) for e in ch[:-1]]; vl = [db(seg('sfx', nx - 0.08, nx)) for nx in ch[1:]]
        o['chain_floor'] = round(float(np.median(np.array(vl) - np.array(pk))), 1); o['chain_last_tail_sfx_minus_music'] = round(db(seg('sfx', ch[-1] + 0.3, ch[-1] + 1.2)) - db(seg('music', ch[-1] + 0.3, ch[-1] + 1.2)), 1)
    o['rows'] = [{k: round(v, 1) for k, v in r.items()} for r in rows]
    out[n] = o
    print(n, {k: v for k, v in o.items() if k != 'rows'})
json.dump(out, open(os.path.join(D, 'stat_' + '_'.join(sys.argv[2:]) + '.json'), 'w'), ensure_ascii=False, indent=1)
