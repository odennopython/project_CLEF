#!/usr/bin/env python3
# sd_forge.py（音の担当 SD、docs/170 §14）：十連の 3D 鍛冶場の音の候補（?forgesnd=1 で試す。既定にはしない）。
#   python3 -I tools/sd_forge.py <VSCO 2 CE の Percussion の置き場> <OpenGameArt から取った素材の置き場> [<聞き比べの出力の置き場>]
#   素材の置き場には fire-1_0.ogg（Fire Crackling、antumdeluge、CC0）と steam/s1〜s5.wav（Steam release sounds、bart、CC0 の zip の中身）を置く。
#   オーナー（2026-12-15）「作り込みで高級感を。おおーー楽しみ〜ーと思わせたい」。音はコードで合成しない（docs/01 2026-12-09）。録った音の切る・速さ・帯域・音量の線・重ね・左右だけ。
#   刀の当たり（c4：澄んだ長い鳴り、1.5kHz より上）と分けるため、鎚は「鈍く重い鍛造の打撃」＝金床の頭を低くして 3.5kHz より上を落とし、鳴りは 0.3 秒で切る。重さは大太鼓・ティンパニで足す。
#   作る物（assets/audio/sfx/）：
#     forge_charge   溜め 1.3 秒：ふいごの息（素振りの風の録音を 0.55 倍の速さ＝低く長くして 2 回）＋炉の火の唸り（火の録音を低域だけ）＋低いうなり（銅鑼を 0.5 倍の速さで、膨らませる）
#     forge_hammer_1・_2・_3  槌の当たり（段で重く）：金床の頭（−4・−6・−8 半音）＋ブレーキドラムの鎚＋大太鼓（強さ v3・v5・v7）
#     forge_hammer_last       最後の一打：_3 ＋ティンパニ＋金床をもう一段低く、尾 0.8 秒
#     forge_sparks   はぜ 0.3 秒：火の録音のはぜる粒だけを切り出して、左右に散らす
#     forge_quench   焼き入れ 1.8 秒：熱した鉄を水に入れる録音（quench の頭）＋蒸気の噴き上がり（steam、0.15 秒後から膨らんで晴れる）
#     forge_shinki   神器刀の刃の光 2.4 秒：鉄琴（グロッケン）の高い C7・G6 と、ビブラフォンの鳴り（1 オクターブ上）を、6 セントずらした写しで重ねる
import os, sys, json, glob, subprocess
import numpy as np
from fractions import Fraction
from scipy.signal import butter, sosfiltfilt, resample_poly
HERE = os.path.dirname(os.path.abspath(__file__)); PERC, OGA = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2]); SHOTS = os.path.abspath(sys.argv[3]) if len(sys.argv) > 3 else None
SFX = os.path.join(HERE, '..', 'assets', 'audio', 'sfx'); SR = 44100
def load(p):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, dtype=np.float32).astype(np.float64).reshape(-1, 2)
def onset(x, rel=0.05): a = np.abs(x).max(1); i = int(np.argmax(a > a.max() * rel)); return x[max(0, i - 16):]
def band(x, lo=None, hi=None, o=2):
    if lo: x = sosfiltfilt(butter(o, lo / (SR / 2), 'highpass', output='sos'), x, axis=0)
    if hi: x = sosfiltfilt(butter(o, min(hi, SR / 2 - 200) / (SR / 2), 'lowpass', output='sos'), x, axis=0)
    return x
def speed(x, k): r = Fraction(1 / k).limit_denominator(400); return resample_poly(x, r.numerator, r.denominator, axis=0)   # k<1＝遅く低く
def semi(x, s): return speed(x, 2 ** (s / 12))
def cents(x, c): return speed(x, 2 ** (c / 1200))
def fade(n, a, d, sus=None):   # 頭 a 秒で立ち上がり、最後の d 秒で抜く
    g = np.ones(n); ka, kd = int(a * SR), int(d * SR)
    if ka: g[:ka] = np.linspace(0, 1, ka) ** 2
    if kd: g[n - kd:] *= np.linspace(1, 0, kd) ** 2
    return g[:, None]
def decay(n, keep, db30):   # keep 秒は平ら、その後 db30 秒で −30dB
    t = np.arange(n) / SR; return np.where(t < keep, 1.0, 10 ** (-1.5 * (t - keep) / db30))[:, None]
def put(dst, src, at, g=1.0, pan=None):
    i = int(at * SR); n = min(len(src), len(dst) - i)
    if n <= 0: return
    y = src[:n] * g
    if pan is not None: L, R = np.cos((pan + 1) * np.pi / 4) * np.sqrt(2), np.sin((pan + 1) * np.pi / 4) * np.sqrt(2); m = y.mean(1); y = np.stack([m * L, m * R], 1)
    dst[i:i + n] += y
def mmax(x): w = int(0.4 * SR); m = (x ** 2).mean(1); c = np.convolve(m, np.ones(w) / w, 'valid') if len(m) > w else [m.mean()]; return 10 * np.log10(max(c) + 1e-12)
def limit(x, ceil=0.89):
    from scipy.ndimage import minimum_filter1d
    a = np.abs(x).max(1); need = np.minimum(1.0, ceil / np.maximum(a, 1e-9)); g = minimum_filter1d(need, size=2 * int(0.002 * SR) + 1); r = np.exp(-1 / (0.06 * SR)); out = np.empty_like(g); cur = 1.0
    for i in range(len(g)): cur = g[i] if g[i] < cur else g[i] + (cur - g[i]) * r; out[i] = cur
    return x * out[:, None]
def pk(pat): return sorted(glob.glob(os.path.join(PERC, pat)))[0]
ANVIL = onset(load(pk('Anvil_Hit1_v3_Sum.wav'))); ANVIL2 = onset(load(pk('Anvil_Hit1_v2_Sum.wav'))); BRAKE = onset(load(pk('BrakeDrum1_Hammer_v2_Sum.wav')))
BD = {v: onset(load(pk('BDrumNewhit_v%d_rr1_Sum.wav' % v))) for v in (3, 5, 7)}; TIMP = onset(load(pk('Timpani/Timpani1_Hit_*v4*.wav') if glob.glob(os.path.join(PERC, 'Timpani/Timpani1_Hit_*v4*.wav')) else sorted(glob.glob(os.path.join(PERC, 'Timpani/*.wav')))[-1]))
GONG = onset(load(pk('gongHit_mf.wav'))); GL7 = onset(load(pk('Glock/glock_medium_C7.wav'))); GL6 = onset(load(pk('Glock/glock_medium_G6.wav'))); VIB = onset(load(pk('vibraring_v1_rr1.wav')))
FIRE = load(os.path.join(OGA, 'fire-1_0.ogg')); STEAM = [load(os.path.join(OGA, 'steam', 's%d.wav' % k)) for k in (2, 3)]
WHOOSH = onset(load(os.path.join(SFX, 'whoosh.mp3'))); QUENCH = onset(load(os.path.join(SFX, 'quench.mp3')))
rng = np.random.default_rng(15)
OUTS = {}
# 溜め
n = int(1.3 * SR); y = np.zeros((n, 2))
w = band(speed(WHOOSH, 0.55), lo=120, hi=1400); w = w * fade(len(w), 0.18, 0.25)
put(y, w, 0.0, 0.9, pan=-0.25); put(y, w, 0.62, 1.0, pan=0.2)   # ふいごを 2 回押す
roar = band(FIRE, hi=700); roar = np.tile(roar, (2, 1))[:n] * fade(n, 0.3, 0.2); put(y, roar, 0, 0.9)
hum = band(speed(GONG, 0.5), hi=320)[:n]; hum = np.pad(hum, ((0, n - len(hum)), (0, 0))) * np.linspace(0.25, 1.0, n)[:, None] * fade(n, 0.25, 0.08); put(y, hum, 0, 1.4)   # 低いうなりが膨らむ
OUTS['forge_charge'] = y
# 槌
def hammer(k):
    s = [-4, -6, -8][k]; n = int(0.55 * SR); y = np.zeros((n, 2))
    a = band(semi(ANVIL[:int(0.4 * SR)], s), hi=3500, o=4); a = a * decay(len(a), 0.02, 0.3)
    put(y, a, 0, 1.0); put(y, band(semi(BRAKE[:int(0.25 * SR)], s - 3), lo=150, hi=2200) * decay(len(semi(BRAKE[:int(0.25 * SR)], s - 3)), 0.01, 0.15), 0.001, 0.8)
    b = BD[[3, 5, 7][k]][:n]; put(y, b * decay(len(b), 0.05, 0.45), 0.0, [0.3, 0.4, 0.5][k])
    return y
for k in range(3): OUTS['forge_hammer_%d' % (k + 1)] = hammer(k)
n = int(1.1 * SR); y = np.zeros((n, 2)); put(y, hammer(2), 0, 1.0)
a = band(semi(ANVIL2[:int(0.5 * SR)], -11), hi=2000, o=4); put(y, a * decay(len(a), 0.02, 0.5), 0.003, 0.8)
t = TIMP[:n]; put(y, t * decay(len(t), 0.1, 0.8), 0.0, 1.1)
OUTS['forge_hammer_last'] = y
# はぜ：火の録音から、はぜる粒（短い山）を探して切り出す
m = np.abs(band(FIRE, lo=2500)).max(1); w20 = int(0.004 * SR); e = np.convolve(m, np.ones(w20) / w20, 'same'); thr = np.percentile(e, 99.3)
idx = []; i = 0
while i < len(e):
    if e[i] > thr: j = i + int(np.argmax(e[i:i + int(0.01 * SR)])); idx.append(j); i = j + int(0.03 * SR)
    else: i += 1
grains = [band(FIRE[max(0, j - int(0.002 * SR)):j + int(0.025 * SR)], lo=1800) * np.hanning(int(0.027 * SR))[:, None] for j in idx if j + int(0.025 * SR) < len(FIRE)]
n = int(0.36 * SR); y = np.zeros((n, 2))
for q in range(18):
    tt = 0.3 * rng.random() ** 1.5; g = grains[rng.integers(len(grains))]; put(y, semi(g, rng.uniform(-2, 5)), tt, rng.uniform(0.6, 1.2) * (1 - 0.6 * tt / 0.3), pan=float(rng.uniform(-0.9, 0.9)))
OUTS['forge_sparks'] = y
# 焼き入れ
n = int(1.8 * SR); y = np.zeros((n, 2)); q = QUENCH[:int(0.9 * SR)]; put(y, q * decay(len(q), 0.25, 0.6), 0, 1.0)
for k, s in enumerate(STEAM):
    s = band(s, lo=500)[:int(1.6 * SR)]; L = len(s); env = np.interp(np.arange(L) / SR, [0, 0.12, 0.4, 1.0, 1.6], [0, 0.4, 1.0, 0.5, 0])[:, None]
    put(y, s * env, 0.15 + 0.05 * k, 0.75, pan=[-0.4, 0.45][k])
OUTS['forge_quench'] = y
# 神器刀の光
n = int(2.4 * SR); y = np.zeros((n, 2))
for src, g, p in ((GL7, 0.9, 0.15), (GL6, 0.55, -0.2), (semi(VIB, 12), 0.25, 0.0)):
    s = src[:n]; put(y, s * decay(len(s), 0.05, 2.0), 0.0, g, pan=p); d = cents(s, 6)[:n]; put(y, d * decay(len(d), 0.05, 2.0), 0.0, g * 0.7, pan=-p)
y *= fade(n, 0.0, 0.3); OUTS['forge_shinki'] = y
# 大きさ：鎚は今の鍛冶の鎚（blocked）の M＋2dB、ほかは決めた M（dB）。山は先読みで抑える
REFM = mmax(load(os.path.join(SFX, 'blocked.mp3'))) + 4.5   # 今の鍛冶の鎚は blocked（1.1〜1.7 倍）＋太鼓（don）の重ね。聞き比べの I が揃うように +4.5dB
TGT = {'forge_charge': REFM - 4, 'forge_hammer_1': REFM, 'forge_hammer_2': REFM + 1.5, 'forge_hammer_3': REFM + 3, 'forge_hammer_last': REFM + 4.5, 'forge_sparks': REFM - 6, 'forge_quench': REFM + 1, 'forge_shinki': REFM - 2}
REP = {}
for name, y in OUTS.items():
    for _ in range(5): y = limit(y * 10 ** ((TGT[name] - mmax(y)) / 20))
    p = os.path.join(SFX, name + '.mp3'); d = (np.clip(y, -1, 1) * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '160k', p], input=d, check=True)
    X = np.abs(np.fft.rfft(y.mean(1))) ** 2; f = np.fft.rfftfreq(len(y), 1 / SR); cen = float((X * f).sum() / X.sum())
    REP[name] = {'sec': round(len(y) / SR, 2), 'M': round(mmax(y), 1), 'centroid_hz': round(cen), 'over_1500_pct': round(100 * float(X[f > 1500].sum() / X.sum()), 1)}
REP['_ref_blocked_M'] = round(REFM, 1)
for c in ('c4_parry_a', 'parry_a'):
    x = load(os.path.join(SFX, c + '.mp3')); X = np.abs(np.fft.rfft(x.mean(1))) ** 2; f = np.fft.rfftfreq(len(x), 1 / SR); REP['_' + c] = {'centroid_hz': round(float((X * f).sum() / X.sum())), 'over_1500_pct': round(100 * float(X[f > 1500].sum() / X.sum()), 1)}
print(json.dumps(REP, ensure_ascii=False))
# licenses.json と CREDITS.md
P = os.path.join(HERE, '..', 'assets', 'audio'); lic = json.load(open(os.path.join(P, 'licenses.json'))); SRC_OF = {f['file']: f['sources'] for f in lic['files']}
vsco = [s for s in SRC_OF['sfx/c4_parry_a.mp3'] if s.get('source') == 'VSCO 2 CE'][0]
vsco = dict(vsco, title='VS Chamber Orchestra: Community Edition — Percussion（Anvil_Hit1・BrakeDrum1_Hammer・BDrumNewhit・Timpani・gongHit・Glock・vibraring）')
fire = {'source': 'OpenGameArt', 'title': 'Fire Crackling', 'author': 'antumdeluge', 'url': 'https://opengameart.org/content/fire-crackling', 'license': 'CC0 1.0', 'attribution_required': False, 'retrieved': '2026-12-15'}
steam = {'source': 'OpenGameArt', 'title': 'Steam release sounds', 'author': 'bart', 'url': 'https://opengameart.org/content/steam-release-sounds', 'license': 'CC0 1.0', 'attribution_required': False, 'retrieved': '2026-12-15', 'note': '作者は名を出すことを喜ぶとある（義務ではない）'}
SRCS = {'forge_charge': SRC_OF['sfx/whoosh.mp3'] + [fire, vsco], 'forge_sparks': [fire], 'forge_quench': SRC_OF['sfx/quench.mp3'] + [steam], 'forge_shinki': [vsco]}
PROC = {'forge_charge': '溜め：ふいごの息（whoosh を 0.55 倍の速さ、120Hz〜1.4kHz、2 回）＋炉の唸り（火の録音の 700Hz より下）＋低いうなり（銅鑼を 0.5 倍の速さ、320Hz より下、膨らむ）',
        'forge_hammer_1': '槌（軽）：金床の頭を −4 半音、3.5kHz より上を落とし 0.3 秒で −30dB ＋ブレーキドラムの鎚 ＋大太鼓 v3', 'forge_hammer_2': '槌（中）：金床 −6 半音 ＋ブレーキドラム ＋大太鼓 v5',
        'forge_hammer_3': '槌（重）：金床 −8 半音 ＋ブレーキドラム ＋大太鼓 v7', 'forge_hammer_last': '最後の一打：槌（重）＋金床 −11 半音（2kHz より下）＋ティンパニ',
        'forge_sparks': 'はぜ：火の録音のはぜる粒（1.8kHz より上、27ms）を 18 粒、0.3 秒に左右へ散らす', 'forge_quench': '焼き入れ：quench の頭 ＋蒸気の噴き上がり（500Hz より上、0.15 秒後から膨らんで晴れる、2 本を左右へ）',
        'forge_shinki': '神器刀の光：鉄琴 C7・G6 とビブラフォンの鳴り（1 オクターブ上）、6 セントずらした写しを反対の左右に'}
names = {'sfx/%s.mp3' % k for k in OUTS}; files = [f for f in lic['files'] if f['file'] not in names]
for k in OUTS:
    ss = SRCS.get(k, [vsco]); files.append({'file': 'sfx/%s.mp3' % k, 'kind': 'sfx', 'bytes': os.path.getsize(os.path.join(SFX, k + '.mp3')), 'processing': '?forgesnd=1（docs/170 §14）：' + PROC[k] + '。ステレオ 160kbps', 'sources': ss, 'attribution_required': any(s.get('attribution_required') for s in ss)})
lic['files'] = files; seen = {(i['author'], i['title'], i['url']) for i in lic['items']}
for s in (fire, steam):
    if (s['author'], s['title'], s['url']) not in seen: lic['items'].append({k: s[k] for k in ('title', 'author', 'license', 'url', 'source')})
json.dump(lic, open(os.path.join(P, 'licenses.json'), 'w'), ensure_ascii=False, indent=1)
md = open(os.path.join(P, 'CREDITS.md')).read().rstrip('\n')
for line in ('- Fire Crackling — antumdeluge（OpenGameArt、CC0）<https://opengameart.org/content/fire-crackling>', '- Steam release sounds — bart（OpenGameArt、CC0）<https://opengameart.org/content/steam-release-sounds>'):
    if line not in md: md += '\n' + line
open(os.path.join(P, 'CREDITS.md'), 'w').write(md + '\n')
# 聞き比べ（2 本とも I −17 LUFS に揃える。loudnorm の linear＝全体の音量だけを変える）：段ごとの 1 拍（溜め → 打つ → 0.1 秒の間 → 焼き入れ → 現れる）。今の音（forge.js の今の組み合わせ）と、新しい音
if SHOTS:
    os.makedirs(SHOTS, exist_ok=True)
    L = {k: load(os.path.join(SFX, k + '.mp3')) for k in ('blocked', 'don', 'quench', 'whoosh', 'koiguchi', 'glint', 'boss_bell', 'clear', 'parry_a')}
    N = {k: load(os.path.join(SFX, k + '.mp3')) for k in OUTS}
    def seq(new, nstrike, jingi):
        y = np.zeros((int(6.5 * SR), 2)); t = 0.2
        if new: put(y, N['forge_charge'], t, 1.0); t += 1.1
        else: t += 0.5
        for i in range(nstrike):
            last = i == nstrike - 1
            if last: t += 0.35
            if new: put(y, N['forge_hammer_last' if last else 'forge_hammer_%d' % min(3, i + 1)], t); put(y, N['forge_sparks'], t + 0.01, 0.9 if last else 0.6)
            else: put(y, speed(L['blocked'], 0.62 + 0.05 * (i + 1) + (0.04 if last else 0)), t, 1.1); put(y, speed(L['don'], 0.7), t, 0.6 + (0.5 if last else 0))
            t += 0.42
        t += 0.25
        if new: t += 0.1; put(y, N['forge_quench'], t)   # 0.1 秒の無音の間（鎚の尾は鳴り終わっている）
        else: put(y, L['quench'], t); put(y, speed(L['whoosh'], 0.7), t, 0.8)
        t += 1.3; put(y, L['koiguchi'], t, 1.2 * 0.5)
        if jingi: put(y, N['forge_shinki'], t + 0.1) if new else (put(y, L['boss_bell'], t, 0.9 * 0.5), put(y, L['clear'], t, 1.1 * 0.5))
        return y[:int((t + 2.6) * SR)]
    for new in (0, 1):
        y = np.concatenate([seq(new, 2, False), np.zeros((int(0.6 * SR), 2)), seq(new, 4, True)]); y *= 0.89 / max(0.89, np.abs(y).max())
        d = (np.clip(y, -1, 1) * 32767).astype('<i2').tobytes(); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'loudnorm=I=-17:TP=-1.5:LRA=20:linear=true', '-ar', str(SR), '-c:a', 'libmp3lame', '-b:a', '192k', os.path.join(SHOTS, 'forge_%s.mp3' % ('new' if new else 'now'))], input=d, check=True)
    print('seq ok')
