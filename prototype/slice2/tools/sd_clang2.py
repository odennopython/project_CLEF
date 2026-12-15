# sd_clang2.py（音の担当 SD、docs/170 §13.4）：刀と刀の弾き合いの「きーーーん！！ バチバチ」を、録音だけで 3 層に組む（?clang=4〜6）。
#   python3 -I tools/sd_clang2.py <VSCO 2 CE の Percussion の置き場> [<出力の画の置き場>]
#   オーナー（2026-12-15）：案 1〜3 は「音は劣化しています。刀と刀が弾き合う、きーーーん！！！！バチバチみたいな表現ができていません」。鳴りを切って短くしたのが劣化に聞こえた。
#   コードで音は作らない（docs/01 2026-12-09）。層は全部、録った音の加工（切る・速さ・帯域・音量の線・重ね・左右）：
#     (a) 当たり 0〜60ms：今の打ち合いの頭 80ms ＋ 金床（Anvil_Hit1 v3）の頭 ＋ ブレーキドラム（BrakeDrum1_Hammer v3）の頭。硬く大きく鋭く
#     (b) 長い鳴り 1.0〜1.6 秒：トライアングル（Triangle3-Hit）・金床の鳴り・吊りシンバルのベル（susCymb1-hit-bell fff）を 1.5kHz より上で重ね、
#         それぞれ +6〜9 セントずらした写しを重ねて近い 2 音のうなり（2〜4Hz）を作る。棒の整数倍の倍音でなく、録った金属の非整数の倍音。指数の線で長さを決める
#     (c) バチバチ 0.03〜0.3 秒：金属の欠けの音（kakera_te、CC0）と、シンバルのスティック打ち（susCymb1-hitstick）の 6kHz より上の 15〜30ms の粒を、
#         時刻・高さ・左右をばらして散らす（火花が左右に飛ぶ）
#   案：c4 鳴り 1.6 秒・バチバチ少し（8 粒）／c5 鳴り 1.2 秒・バチバチ中（16 粒）／c6 鳴り 1.0 秒・バチバチ多め（28 粒）。一拍（perfect）は鳴り ×1.25・粒 ×1.5
#   大きさ：今の音の M（400ms）の最大より小さくしない。ステレオ 44.1kHz、160kbps の MP3
import os, sys, json, glob, subprocess
import numpy as np
from fractions import Fraction
from scipy.signal import butter, sosfiltfilt, resample_poly
HERE = os.path.dirname(os.path.abspath(__file__)); PERC = os.path.abspath(sys.argv[1]); SHOTS = os.path.abspath(sys.argv[2]) if len(sys.argv) > 2 else None
SFX = os.path.join(HERE, '..', 'assets', 'audio', 'sfx'); SR = 44100
def load(p, ch=2):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True)
    x = np.frombuffer(r.stdout, dtype=np.float32).astype(np.float64).reshape(-1, ch); return x
def onset_cut(x, rel=0.05): a = np.abs(x).max(1); i = int(np.argmax(a > a.max() * rel)); return x[max(0, i - 16):]
def band(x, lo=None, hi=None):
    if lo: x = sosfiltfilt(butter(2, lo / (SR / 2), 'highpass', output='sos'), x, axis=0)
    if hi: x = sosfiltfilt(butter(2, min(hi, SR / 2 - 200) / (SR / 2), 'lowpass', output='sos'), x, axis=0)
    return x
def cents(x, c): r = Fraction(2 ** (-c / 1200)).limit_denominator(4000); return resample_poly(x, r.numerator, r.denominator, axis=0)
def env(n, keep, L, fi=0.002, shape=1.0):   # 頭 keep 秒は平ら、その後は L 秒で −30dB に落ちる線（shape>1＝はじめ緩く後で速く＝長く強く鳴る）
    t = np.arange(n) / SR; g = np.where(t < keep, 1.0, 10 ** (-1.5 * (np.clip(t - keep, 0, None) / max(1e-3, L - keep)) ** shape)); k = int(fi * SR); g[:k] *= np.linspace(0, 1, k); return g[:, None]
def put(dst, src, at, gain=1.0, pan=None):
    i = int(at * SR); n = min(len(src), len(dst) - i)
    if n <= 0: return
    y = src[:n] * gain
    if pan is not None: L, R = np.cos((pan + 1) * np.pi / 4) * np.sqrt(2), np.sin((pan + 1) * np.pi / 4) * np.sqrt(2); y = np.stack([y.mean(1) * L, y.mean(1) * R], 1)
    dst[i:i + n] += y
def mmax(x):   # M（400ms）の最大の代わり：400ms の窓の RMS の最大（dBFS）
    w = int(0.4 * SR); m = (x ** 2).mean(1); c = np.convolve(m, np.ones(w) / w, 'valid'); return 10 * np.log10(c.max() + 1e-12)
def limit(x, ceil=0.89, la=0.002, rel=0.06):   # 先読み 2ms のピークリミッタ（当たりの山だけを抑える。全体の音量は変えない）
    a = np.abs(x).max(1); need = np.minimum(1.0, ceil / np.maximum(a, 1e-9)); k = int(la * SR)
    from scipy.ndimage import minimum_filter1d
    g = minimum_filter1d(need, size=2 * k + 1); r = np.exp(-1 / (rel * SR)); out = np.empty_like(g); cur = 1.0
    for i in range(len(g)): cur = g[i] if g[i] < cur else g[i] + (cur - g[i]) * r; out[i] = cur
    return x * out[:, None]
def pk(pat): return sorted(glob.glob(os.path.join(PERC, pat)))
ANVIL = onset_cut(load(pk('Anvil_Hit1_v3_Sum.wav')[0])); BRAKE = onset_cut(load(pk('BrakeDrum1_Hammer_v3_Sum.wav')[0]))
TRI = onset_cut(load(pk('Triangle3-Hit_v2_rr1_Sum.wav')[0])); BELL = onset_cut(load(pk('susCymb1-hit-bell_fff.wav')[0]))
STICK = band(onset_cut(load(pk('susCymb1-hitstick_fff_rr1.wav')[0])), lo=6000)
CHIPS = [onset_cut(load(os.path.join(SFX, 'kakera_te_%s.mp3' % k))) for k in 'abc']
def ring(L, pitch_c, rng):
    n = int((L + 0.3) * SR); out = np.zeros((n, 2))
    for src, g, lo in ((TRI, 0.9, 1500), (ANVIL[int(0.03 * SR):], 0.7, 2500), (BELL, 0.6, 1500)):
        s = band(cents(src, pitch_c), lo=lo)[:n]; d = cents(s, rng.uniform(6, 9))[:n]   # 近い 2 音（6〜9 セント）＝うなり
        s = np.pad(s, ((0, n - len(s)), (0, 0))); d = np.pad(d, ((0, n - len(d)), (0, 0)))
        out += (s * g + d * g * 0.8 * np.array([[0.7, 1.0]]))   # 写しを右寄りに＝うなりが左右で少し違う
    w = int(0.4 * SR); m = np.sqrt(np.convolve((out ** 2).mean(1), np.ones(w) / w, 'same')); m = np.maximum(m, m.max() * 10 ** (-50 / 20))
    return out / m[:, None]   # 録音の減衰を 400ms の窓で均す（うなりの揺れは残る）。長さの線は ringline で掛ける
def ringline(n, L, d8):   # 鳴りの大きさの線（山からの dB）：0.3 秒で −10、0.8 秒で d8、そこから L 秒かけて −50 へ
    t = np.arange(n) / SR; x = [0, 0.03, 0.3, 0.8, 0.8 + L, 99]; y = [-60, -7, -10, d8, -50, -90]
    g = 10 ** (np.interp(t, x, y) / 20); k = int(0.002 * SR); g[:k] *= np.linspace(0, 1, k); return g[:, None]
def decay(x, at):   # 20ms の窓の RMS で、山から at 秒後に何 dB 落ちたか
    m = x.mean(1); w = int(0.02 * SR); e = np.sqrt(np.convolve(m ** 2, np.ones(w) / w, 'same')) + 1e-9; ip = int(np.argmax(e))
    return 20 * np.log10(e[min(len(e) - 1, ip + int(at * SR))] / e.max())
def sparks(cnt, span, rng):
    n = int((span + 0.1) * SR); out = np.zeros((n, 2))
    for i in range(cnt):
        t = 0.03 + span * (rng.random() ** 1.6)   # 頭に多く、後ろへまばら
        if rng.random() < 0.6: src = CHIPS[rng.integers(3)]; g = rng.uniform(0.35, 0.8); src = resample_poly(src, 2, 3, axis=0) if rng.random() < 0.5 else src   # 欠けを 1.5 倍の高さにも
        else: o = int(rng.uniform(0.0, 0.4) * SR); L = int(rng.uniform(0.015, 0.03) * SR); src = STICK[o:o + L] * np.hanning(L)[:, None]; g = rng.uniform(0.8, 1.6)
        put(out, src[:int(0.06 * SR)], t, g * (1 - 0.6 * t / (span + 0.03)), pan=float(rng.uniform(-0.95, 0.95)))
    return out
def attack(base):
    x = onset_cut(load(os.path.join(SFX, base + '.mp3')))[:int(0.08 * SR)] * env(int(0.08 * SR), 0.02, 0.08)[:int(0.08 * SR)]
    n = int(0.12 * SR); out = np.zeros((n, 2)); put(out, x, 0, 1.0); put(out, ANVIL[:int(0.06 * SR)] * env(int(0.06 * SR), 0.01, 0.06), 0.002, 0.9); put(out, band(BRAKE[:int(0.05 * SR)], lo=400) * env(int(0.05 * SR), 0.008, 0.05), 0.001, 0.6)
    return out
V = {4: (1.6, 8, -19), 5: (1.2, 16, -20), 6: (1.0, 28, -21)}   # 0.8 秒の後に消えるまでの秒・火花の数・0.8 秒の時の山からの dB
BASES = {'parry_a': 0, 'parry_b': 70, 'parry_c': -60, 'perfect': 120}
MAN = []; REPORT = {}
for v, (L, cnt, d8) in V.items():
    for b, pc in BASES.items():
        rng = np.random.default_rng(v * 100 + len(b) + pc % 7); big = b == 'perfect'
        LL = L * (1.25 if big else 1.0); cc = int(cnt * (1.5 if big else 1.0))
        n = int((LL + 1.1) * SR); y = np.zeros((n, 2))
        put(y, attack(b), 0.0, 1.0); put(y, sparks(cc, 0.27, rng), 0.0, 0.5)
        ref = load(os.path.join(SFX, b + '.mp3')); g = 10 ** ((mmax(ref) + 1.0 - mmax(y)) / 20); y *= g   # 当たりと火花：今の音より 1dB 大きく（当たりの頭は下げない）
        y = limit(y)
        for _ in range(6):
            if mmax(y) >= mmax(ref) + 0.5: break
            y = limit(y * 10 ** ((mmax(ref) + 1.0 - mmax(y)) / 20))
        hit = y; w = int(0.02 * SR); pk20 = np.sqrt(np.convolve((hit ** 2).mean(1), np.ones(w) / w, 'same')).max()
        rr = ring(LL + 0.8, pc, rng); rr = np.pad(rr, ((0, max(0, n - len(rr))), (0, 0)))[:n] * ringline(n, LL, d8) * pk20; rg = 1.0
        for _ in range(8):   # 鳴りの大きさを合わせる：0.3 秒で山から −10dB（当たりの山は抑えるだけで下げない）
            y = np.zeros((n, 2)); y += hit; put(y, rr, 0.004, rg); y = limit(y)
            e3 = decay(y, 0.3)
            if abs(e3 + 10) < 0.5: break
            rg *= 10 ** ((-10 - e3) / 20)
        name = 'c%d_%s' % (v, b); path = os.path.join(SFX, name + '.mp3')
        d = (np.clip(y, -1, 1) * 32767).astype('<i2').tobytes(); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '160k', path], input=d, check=True)
        REPORT[name] = {'sec': round(len(y) / SR, 2), 'ring_s': LL, 'sparks': cc, 'M_now': round(mmax(ref), 1), 'M_new': round(mmax(y), 1), 'd03': round(decay(y, 0.3), 1), 'd08': round(decay(y, 0.8), 1), 'd13': round(decay(y, 1.3), 1), 'now03': round(decay(ref, 0.3), 1), 'now08': round(decay(ref, 0.8), 1)}
        MAN.append((name, b, LL, cc))
print(json.dumps(REPORT, ensure_ascii=False))

# licenses.json と CREDITS.md
P = os.path.join(HERE, '..', 'assets', 'audio'); lic = json.load(open(os.path.join(P, 'licenses.json')))
SRC_OF = {f['file']: f['sources'] for f in lic['files']}
vsco = {'source': 'VSCO 2 CE', 'title': 'VS Chamber Orchestra: Community Edition — Percussion（Anvil_Hit1・BrakeDrum1_Hammer・Triangle3-Hit・susCymb1-hit-bell・susCymb1-hitstick）', 'author': 'Versilian Studios（Sam Gossner, Simon Dalzell）',
        'url': 'https://github.com/sgossner/VSCO-2-CE', 'license': 'CC0 1.0', 'license_url': 'https://github.com/sgossner/VSCO-2-CE/blob/master/LICENSE', 'attribution_required': False, 'retrieved': '2026-12-15', 'note': '作り手は名を出すことをお願いしている（法の義務ではない）'}
names = {'sfx/%s.mp3' % m[0] for m in MAN}; files = [f for f in lic['files'] if f['file'] not in names]
for name, b, LL, cc in MAN:
    ss = list(SRC_OF['sfx/' + b + '.mp3']) + [vsco] + list(SRC_OF['sfx/kakera_te_a.mp3'])
    files.append({'file': 'sfx/%s.mp3' % name, 'kind': 'sfx', 'bytes': os.path.getsize(os.path.join(SFX, name + '.mp3')),
                  'processing': '?clang=%s（docs/170 §13.4）：当たり＝%s の頭 80ms＋金床とブレーキドラムの頭／長い鳴り（0.3 秒で −10dB、0.8 秒の後 %.2f 秒で消える）＝トライアングル・金床・シンバルのベルを 1.5kHz より上で重ね、6〜9 セントずらした写しでうなり／バチバチ %d 粒＝金属の欠けとシンバルのスティックの 6kHz より上を左右に散らす。ステレオ 160kbps' % (name[1], b, LL, cc),
                  'sources': ss, 'attribution_required': any(s.get('attribution_required') for s in ss)})
lic['files'] = files
seen = {(i['author'], i['title'], i['url']) for i in lic['items']}
if (vsco['author'], vsco['title'], vsco['url']) not in seen: lic['items'].append({k: vsco[k] for k in ('title', 'author', 'license', 'url', 'source')})
json.dump(lic, open(os.path.join(P, 'licenses.json'), 'w'), ensure_ascii=False, indent=1)
md = open(os.path.join(P, 'CREDITS.md')).read().rstrip('\n'); line = '- VS Chamber Orchestra: Community Edition（打楽器：金床・ブレーキドラム・トライアングル・吊りシンバル）— Versilian Studios（Sam Gossner, Simon Dalzell）（VSCO 2 CE）<https://github.com/sgossner/VSCO-2-CE>'
if line not in md: md += '\n' + line
open(os.path.join(P, 'CREDITS.md'), 'w').write(md + '\n')

# 波形とスペクトログラムの画（今の音と案 4〜6、弾き a と一拍）
if SHOTS:
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt; matplotlib.rcParams['font.family'] = 'IPAGothic'
    os.makedirs(SHOTS, exist_ok=True)
    for b in ('parry_a', 'perfect'):
        fig, ax = plt.subplots(4, 2, figsize=(12, 11))
        for r, (lab, f) in enumerate((('今の音', b), ('案 4（?clang=4）', 'c4_' + b), ('案 5（?clang=5）', 'c5_' + b), ('案 6（?clang=6）', 'c6_' + b))):
            x = load(os.path.join(SFX, f + '.mp3')).mean(1)[:int(3.0 * SR)]; t = np.arange(len(x)) / SR
            ax[r, 0].plot(t, x, lw=0.4, color='#1f3a5f'); ax[r, 0].set_xlim(0, 3.0); ax[r, 0].set_ylim(-1, 1); ax[r, 0].set_title('%s  %s  波形' % (lab, f), fontsize=9)
            ax[r, 1].specgram(x, NFFT=1024, Fs=SR, noverlap=768, cmap='magma', vmin=-120); ax[r, 1].set_xlim(0, 3.0); ax[r, 1].set_ylim(0, 16000); ax[r, 1].set_title('%s  スペクトログラム（0〜16kHz）' % lab, fontsize=9)
        for a in ax.flat: a.tick_params(labelsize=7)
        ax[3, 0].set_xlabel('秒'); ax[3, 1].set_xlabel('秒'); fig.tight_layout(); fig.savefig(os.path.join(SHOTS, 'clang2_%s.png' % b), dpi=90); plt.close(fig)
    print('shots ok')
