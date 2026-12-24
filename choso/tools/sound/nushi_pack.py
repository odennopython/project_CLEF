"""nushi.py の曲を mp3 と台帳（music.json）へ。輪の曲は前後に1秒ずつ重ねて書く。python nushi_pack.py 出す先のaudio 元のmusic.json 曲名…"""
import sys, os, json, numpy as np
from orch import W, SR
from pack import enc, FR
KB = {k: (96, 2) for k in ['boss_oldrek_p2'] + [f'{w}_{p}' for w in ('boss_salt', 'boss_ashi_yaso', 'boss_oto_mizukagami', 'boss_kuro_kagura', 'boss_sake_uro', 'boss_shimo_shigure', 'mura_chichi', 'mura_haha') for p in ('p1', 'p2')]} | {k: (80, 2) for k in ('boss_oto_mizukagami_x', 'boss_sake_uro_x', 'boss_shimo_shigure_x')}  # 左右の動きが芯の三つの層は両耳分。 余韻は80kbps。三割の層は片耳分（48kbps）で足りる
B88, B83, B216 = 60 / 88, .72, 60 / 216
TOCHI = {'nushi_' + k: b * 60 / t for k, (t, b) in dict(shima=(96, 3), shio=(118, 4), ashi=(112, 5), oto=(88, 4), kuro=(252, 8), sake=(108, 6), shimo=(144, 4)).items()}  # 代わりの主の曲（nushi_tochi.py の TC と同じ値）
KB |= {k + '_p1': (96, 2) for k in TOCHI} | {'shima_field': (96, 2), 'boss_oldrek_p1': (128, 2)}
SIX = {'boss_salt': 3 * 60 / 132, 'boss_ashi_yaso': 5 * 60 / 104, 'boss_oto_mizukagami': 4 * 60 / 108, 'boss_kuro_kagura': 7 * 60 / 240, 'boss_sake_uro': 4 * 60 / 112, 'boss_shimo_shigure': 4 * 60 / 152}
BAR = {'boss_oldrek': 4 * B88, 'mura_chichi': 3 * B83, 'mura_haha': 13 * B216, **SIX, **TOCHI}
META = {f'{w}_{k}': dict(bar=b) for w, b in BAR.items() for k in ('p1', 'p2', 'x')}; META['boss_oldrek_p2'].update(cyc=32 * B88, to=[0, 0, 0, 1, 0, 0])
META['mura_chichi_p2'].update(yoyu=[16, 20, 15])  # 父の後半の七つ目（18〜20小節目）は曲が引く。その手前か中で殻が割れたら、六つ目の頭から入り、一まとまり歌ってから引く
HAZUSU = [('shio_field', 'b')]  # 鳴らさない層は台帳から外す（譜面は tracks.py に残る）
def main(out, src, ids):
    M = json.load(open(src)); os.makedirs(out + '/m', exist_ok=True); tot = 0
    for i in ids:
        x = np.load(f'{W}/mus/{i}.npy').astype(np.float32); m = json.load(open(f'{W}/mus/{i}.json')); kb, ch = KB.get(i, (48, 1) if i.endswith('_x') else (80, 2)); e = np.abs(x).max(1); k = len(x) if m['loop'] else min(len(x), int(np.nonzero(e > .0012)[0][-1]) + SR // 4); x = x[:k].copy(); x[-SR // 2:] *= 1 if m['loop'] else np.linspace(1, 0, SR // 2)[:, None] ** 2; pre = FR * 42 if m['loop'] else FR * 4; z = np.zeros((pre, 2), np.float32); y = np.concatenate([x[-pre:], x, x[:pre]] if m['loop'] else [z, x, z]); y = y.mean(1) if ch == 1 else y
        n = enc(y, f'{out}/m/{i}_a.mp3', kb, ch); tot += n; M['tracks'][i] = dict(sec=round(len(x) / SR, 4), loop=m['loop'], layers=dict(a=dict(f=f'm/{i}_a.mp3', fb=kb * 3, bytes=n)), pre=round(pre / SR, 4)); print(i, kb, 'kbps', n)
    for k, l in HAZUSU:
        if k in M['tracks']: M['tracks'][k]['layers'].pop(l, None)
    for k, v in META.items():
        if k in M['tracks']: M['tracks'][k].update({a: round(b, 6) if isinstance(b, float) else b for a, b in v.items()})
    json.dump(M, open(out + '/music.json', 'w'), separators=(',', ':'), ensure_ascii=False); print('合計', tot)
main(sys.argv[1], sys.argv[2], sys.argv[3:])
