# sheets135.py：docs/135 の設計画。
#   python3 sheets135.py   → ../135_lineup_color.svg・../135_lineup_sil.svg・../135_silhouette.json（と PNG）
# 影絵の差は、遊ぶ距離の大きさ（175cm＝105px）で全員を同じ縮尺に焼き、足元の中央で揃えた 2 人の 1 − IoU で測る。
import os
import sys
import json
import subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from svg import Canvas, View
from factions import ROSTER, FACTION, draw_figure, metric_svg, OUT, INK, MUTE, GRID, BG, SIL

ROOT = os.path.abspath(os.path.join(OUT, '..', '..'))   # prototype/slice2
WORK = os.environ.get('EA_WORK', os.path.join(OUT, 'src', '_work'))
RANKS = {'下': '下っ端', '手': '手練れ', '頭': '頭'}
FAC_ORDER = ['jo', 'neko', 'wata', 'tobi', 'miya', 'kage']


def T(cv, x, y, s, size=14, fill=INK, anchor='start', weight='normal'):
    cv.add(f'<text x="{x:.1f}" y="{y:.1f}" font-family="IPAGothic, IPAPGothic, sans-serif" font-size="{size}" fill="{fill}" text-anchor="{anchor}" font-weight="{weight}">{s}</text>')


def burn(paths):
    subprocess.run(['node', os.path.join(ROOT, 'tools', 'ea_sheet.js')] + paths, check=True, cwd=ROOT)


def masks(norm):
    os.makedirs(WORK, exist_ok=True)
    sv = os.path.join(WORK, '135_metric%s.svg' % ('_n' if norm else ''))
    g = metric_svg(sv, norm=norm)
    burn([sv])
    from PIL import Image, ImageFilter
    import numpy as np
    im = Image.open(sv.replace('.svg', '.png')).convert('L')
    im = im.filter(ImageFilter.MinFilter(3))           # 黒を 1px 太らせる（細い得物も形に数える）
    a = np.array(im) < 128
    M = []
    for i in range(g['n']):
        x0 = (i % g['cols']) * g['cw']; y0 = (i // g['cols']) * g['ch']
        M.append(a[y0:y0 + g['ch'], x0:x0 + g['cw']])
    n = g['n']; D = np.zeros((n, n))
    for i in range(n):
        for j in range(n):
            u = np.logical_or(M[i], M[j]).sum(); it = np.logical_and(M[i], M[j]).sum()
            D[i, j] = 1 - it / max(u, 1)
    return M, D, g


def measure():
    import numpy as np
    M, D, g = masks(False)
    _, Dn, _ = masks(True)
    n = g['n']
    res = []
    for i, t in enumerate(ROSTER):
        d = D[i].copy(); d[i] = 9; j = int(d.argmin())
        dn = Dn[i].copy(); dn[i] = 9; jn = int(dn.argmin())
        same = [D[i, k] for k in range(n) if k != i and ROSTER[k]['fac'] == t['fac']]
        res.append(dict(key=t['key'], fac=t['fac'], name=t['name'], near=ROSTER[j]['key'], near_name=FACTION[ROSTER[j]['fac']]['name'] + '・' + ROSTER[j]['name'], d=round(float(d[j]), 3), d_same=round(float(min(same)), 3),
                        dn=round(float(dn[jn]), 3), near_n=ROSTER[jn]['key'], near_n_name=FACTION[ROSTER[jn]['fac']]['name'] + '・' + ROSTER[jn]['name'], area=int(M[i].sum())))
    ext = {}
    for i, t in enumerate(ROSTER):
        cols_ = np.where(M[i].any(axis=0))[0]
        ext[t['key']] = ((cols_.min() - g['cw'] / 2) / 0.6, (cols_.max() - g['cw'] / 2) / 0.6)
    return res, D, ext


def lineup(path, sil, res=None, ext=None, W=1600):
    """勢力ごとの区画を 2 列 × 3 段。同じ縮尺 k（1cm＝k px）"""
    k = 1.05
    top0, bh, gap = 104, 446, 12
    cv = Canvas(W, top0 + bh * 3 + 8)
    if sil:
        title = '雑魚の勢力と型　影絵の版（6 勢力・37 型）'
        sub = '黒く塗り潰した正面の姿（同じ縮尺）。名の下：影絵の差（いちばん近い他の型との 1−IoU。左＝同じ縮尺 175cm＝105px、右＝背丈を揃えた形だけの差）と、同じ縮尺での相手。0.20 未満は赤'
    else:
        title = '雑魚の勢力と型　色の版（6 勢力・37 型）'
        sub = '下っ端・手練れ・頭の順。同じ縮尺。色＝勢力の印、形＝型の印。37 型のうち 16 型で顔を頭巾・布・面・深い笠で覆う（見本の顔の使い回しを減らす）'
    T(cv, 36, 46, title, 27, INK, weight='bold')
    T(cv, 36, 72, sub, 13, MUTE)
    cv.add(f'<rect x="36" y="86" width="{W - 72}" height="2" fill="{INK}"/>')
    R = {r['key']: r for r in (res or [])}
    bw = (W - 72 - gap) / 2
    for fi, fk in enumerate(FAC_ORDER):
        F = FACTION[fk]
        bx = 36 + (fi % 2) * (bw + gap); by = top0 + (fi // 2) * bh
        cv.add(f'<rect x="{bx:.0f}" y="{by + 6:.0f}" width="{bw:.0f}" height="{bh - 12}" fill="none" stroke="{GRID}" stroke-width="1"/>')
        cv.add(f'<rect x="{bx:.0f}" y="{by + 6:.0f}" width="10" height="56" fill="{SIL if sil else F["key"]}"/>')
        T(cv, bx + 20, by + 32, F['name'], 22, INK, weight='bold')
        T(cv, bx + 20 + 26 * len(F['name']) + 4, by + 32, F['sub'], 12, MUTE)
        T(cv, bx + 20, by + 52, SHAPE[fk] + '　' + MOVE[fk], 11.5, INK)
        T(cv, bx + 20, by + 68, TERR[fk], 11.5, MUTE)
        yf = by + bh - 46
        for hcm in (150, 180):
            yy = yf - hcm * k
            cv.add(f'<line x1="{bx + 6:.0f}" y1="{yy:.1f}" x2="{bx + bw - 6:.0f}" y2="{yy:.1f}" stroke="{GRID}" stroke-width="0.8" stroke-dasharray="3,4"/>')
            T(cv, bx + bw - 8, yy - 3, f'{hcm}cm', 9, MUTE, 'end')
        cv.add(f'<line x1="{bx + 6:.0f}" y1="{yf:.1f}" x2="{bx + bw - 6:.0f}" y2="{yf:.1f}" stroke="#b9b1a2" stroke-width="1"/>')
        mem = [t for t in ROSTER if t['fac'] == fk]
        ws = [max(56, (ext[t['key']][1] - ext[t['key']][0]) * k + 10) if ext else bw / 7 for t in mem]
        spare = max(0, bw - 20 - sum(ws)) / len(mem)
        x = bx + 10
        for t, w in zip(mem, ws):
            cx = x + (w + spare) / 2 - ((ext[t['key']][0] + ext[t['key']][1]) / 2 * k if ext else 0)
            draw_figure(View(cv, cx, yf, k), t, sil=sil)
            lx = x + (w + spare) / 2
            T(cv, lx, yf + 16, t['name'], 12.5, INK, 'middle', 'bold')
            if sil and t['key'] in R:
                r = R[t['key']]
                col = '#b0302a' if r['d'] < 0.2 else INK
                coln = '#b0302a' if r['dn'] < 0.2 else INK
                T(cv, lx - 3, yf + 30, f'{r["d"]:.2f}', 10.5, col, 'end', 'bold')
                T(cv, lx + 3, yf + 30, f'{r["dn"]:.2f}', 10.5, coln, 'start', 'bold')
                T(cv, lx, yf + 42, r['near_name'], 8.5, MUTE, 'middle')
            else:
                T(cv, lx, yf + 30, f'{RANKS[t["rank"]]}・{t["H"]}', 10, MUTE, 'middle')
            x += w + spare
    cv.save(path)


SHAPE = {'jo': '形：四角（腰丈の法被）＋縦の一本', 'neko': '形：小さく低い三角（頭巾の角）', 'wata': '形：横へ流れる翼（燕尾・笠・長い竿）',
         'tobi': '形：逆三角＋膨らんだ脚（ニッカ）', 'miya': '形：縦に高い頭＋四角く広い裾', 'kage': '形：縦の柱（長い外套・揺れない）'}
MOVE = {'jo': '動き：正直な拍・かばう', 'neko': '動き：半拍のずれ・跳ぶ・降りる', 'wata': '動き：交代・擦れ違い・遠間',
        'tobi': '動き：重い・遅らせ・引き寄せ', 'miya': '動き：上から・対・長い間合い', 'kage': '動き：並走・無音・鏡'}
TERR = {'jo': '縄張り：S1 主、S2・S3', 'neko': '縄張り：S2 主、S1・S3・S4', 'wata': '縄張り：S3 主、S2・S5',
        'tobi': '縄張り：S4 主、S3・新ステージ', 'miya': '縄張り：新ステージ主、S5（阿吽）', 'kage': '縄張り：S5 主、新ステージ後半'}


def play_strip(path, res, W=1600):
    """遊ぶ大きさ（105px）と引き（40px）で、勢力を混ぜて並べた影絵。名札なしの面と、答えの面"""
    import random
    rnd = random.Random(135)
    order = list(range(len(ROSTER))); rnd.shuffle(order)
    k1, k2 = 0.6, 40 / 175
    cv = Canvas(W, 560)
    T(cv, 36, 44, '遊ぶ大きさの影絵（勢力を混ぜた並び）', 24, INK, weight='bold')
    T(cv, 36, 68, '上：175cm＝105px（遊ぶ距離の敵）。下：175cm＝40px（引きの画）。番号は下の答えの表。並びは乱数（種 135）', 13, MUTE)
    cv.add(f'<rect x="36" y="80" width="{W - 72}" height="2" fill="{INK}"/>')
    per = 19; cw = (W - 72) / per
    for row in range(2):
        yf = 250 + row * 175
        for c in range(per):
            idx = row * per + c
            if idx >= len(order):
                break
            t = ROSTER[order[idx]]
            x = 36 + cw * (c + 0.5)
            draw_figure(View(cv, x, yf, k1), t, sil=True)
            T(cv, x, yf + 16, str(idx + 1), 11, MUTE, 'middle')
    yf = 540
    cw2 = (W - 72) / len(order)
    for idx, o in enumerate(order):
        draw_figure(View(cv, 36 + cw2 * (idx + 0.5), yf, k2), ROSTER[o], sil=True)
    cv.save(path)
    return [ROSTER[o]['key'] for o in order]


def main():
    res, D, ext = measure()
    lineup(os.path.join(OUT, '135_lineup_color.svg'), False, None, ext)
    lineup(os.path.join(OUT, '135_lineup_sil.svg'), True, res, ext)
    order = play_strip(os.path.join(OUT, '135_play_sil.svg'), res)
    ds = sorted(r['d'] for r in res)
    dns = sorted(r['dn'] for r in res)
    summ = dict(n=len(res), min=ds[0], min_norm=dns[0], median_norm=dns[len(dns) // 2], under_020_norm=sum(1 for d in dns if d < 0.2), median=ds[len(ds) // 2], under_020=sum(1 for d in ds if d < 0.2), under_025=sum(1 for d in ds if d < 0.25), types=res, play_order=order,
                method='d：全員を 1cm＝0.6px（175cm＝105px）で黒く焼き、1px 太らせ、足元の中央で揃えた 2 人の 1−IoU。d＝いちばん近い他の型との差、d_same＝同じ勢力の中でいちばん近い型との差。dn：背丈を揃えて（各自 105px）測った形だけの差')
    with open(os.path.join(OUT, '135_silhouette.json'), 'w') as f:
        json.dump(summ, f, ensure_ascii=False, indent=1)
    burn([os.path.join(OUT, n) for n in ('135_lineup_color.svg', '135_lineup_sil.svg', '135_play_sil.svg')])
    print('n', summ['n'], 'min', summ['min'], 'median', summ['median'], '<0.20', summ['under_020'], '<0.25', summ['under_025'])
    print('norm min', summ['min_norm'], 'median', summ['median_norm'], '<0.20', summ['under_020_norm'])
    for r in sorted(res, key=lambda r: r['dn'])[:14]:
        print(f"{r['dn']:.3f} {r['key']:16s} ~ {r['near_n']}")


if __name__ == '__main__':
    main()
