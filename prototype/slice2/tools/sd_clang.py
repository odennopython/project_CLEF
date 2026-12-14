# sd_clang.py（音の担当 SD、docs/170 §13）：刀と刀の当たり（弾き・一拍・受け）の案を 3 つ作る。合成はしない：今の録音の加工と、刀の刃を擦り合わせた録音（freesound 767323、CC0）だけ。
#   python3 -I tools/sd_clang.py <素材の置き場>   （置き場の fs/767323.mp3・fs/767323.json。audio_build.py と同じ形）
#   オーナーの指摘（2026-12-14）：「刀と刀のキンが、斬り合いでなく金属の棒同士がチーンと鳴っているよう」。測ると、今の弾きは当たりの後に 4〜6.6kHz の澄んだ山（周りより 38〜49dB 高い）が
#   −20dB まで 0.21〜0.47 秒鳴り続け、0.15 秒より後に力の 3〜28% がある（docs/170 §13.1）。
#   案（?clang=1〜3 で鳴らす。既定は変えない）：
#     c1 鳴りを切る   ：今の録音の頭 60ms（当たり）はそのまま、その後を 40ms の時定数で落とし、3kHz より上の鳴りを 12dB 下げる
#     c2 擦れを足す   ：c1 ＋ 刃が滑る擦れ（767323 の 0.25 秒、800Hz〜9kHz）を当たりの 8ms 後から −6dB で重ねる
#     c3 粗い当たり   ：今の録音の頭 40ms ＋ 擦れ 0.35 秒（主）＋ 鈍い中身（core、250Hz〜1kHz）。速さを 0.94 倍（少し低く濁る）
import os, sys, json
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); RAW = os.path.abspath(sys.argv[1])
sys.argv = [sys.argv[0], RAW, '__none__']; sys.path.insert(0, HERE)
import audio_build as AB
SR = AB.SR; SFX = os.path.join(AB.OUT, 'sfx')
BASES = ['parry_a', 'parry_b', 'parry_c', 'perfect', 'ukeru']

def load_asset(n): return AB.ff_load(os.path.join(SFX, n + '.mp3'))
def env_cut(x, keep=0.06, tau=0.04):
    i0 = AB.onset(x, 0.1); n = len(x); t = (np.arange(n) - i0) / SR; g = np.where(t < keep, 1.0, np.exp(-(t - keep) / tau)); return x * g
def ring_down(x, keep=0.06, db=-12):   # 当たりの後だけ、3kHz より上を db 下げる
    i0 = AB.onset(x, 0.1); k = i0 + int(keep * SR); hi = x - AB.filt(x, lp=3000); y = x.copy(); y[k:] -= hi[k:] * (1 - 10 ** (db / 20)); return y
def sustained(x, L, win=0.03):
    w = int(win * SR); h = w // 2; r = np.array([np.sqrt((x[i:i + w] ** 2).mean()) for i in range(0, len(x) - w, h)]); k = int(L / (h / SR)); best, bi = -1, 0
    for i in range(int(3 * SR / h), len(r) - k):   # 頭 3 秒は静か（測った M）
        seg = r[i:i + k]; sc = seg.mean() * (seg.min() / (seg.max() + 1e-12)) ** 0.5
        if sc > best: best, bi = sc, i
    return bi * h
G = AB.filt(AB.src('fs:767323'), hp=800, lp=9000); GI = sustained(G, 0.35)
def grind(L, start_jitter=0):
    i = GI + start_jitter; y = G[i:i + int(L * SR)].copy(); return AB.fade(y, 0.004, L * 0.6)
def place(base, layer, at, db):
    n = max(len(base), int(at * SR) + len(layer)); y = np.zeros(n); y[:len(base)] += base; i = int(at * SR); y[i:i + len(layer)] += layer * 10 ** (db / 20); return y
def norm(y): y = y * 10 ** ((AB.RMS_T - 20 * np.log10(AB.rms_max(y) + 1e-12)) / 20); return AB.limit(y, -1.0)

MAN = []
def out(name, y, how, srcs):
    AB.enc(AB.fade(AB.tail_trim(norm(y)), 0.0005, 0.03), os.path.join(SFX, name + '.mp3'), '96k'); MAN.append((name, how, srcs))

lic = json.load(open(os.path.join(AB.OUT, 'licenses.json')))
SRC_OF = {f['file']: f['sources'] for f in lic['files']}
core = AB.filt(load_asset('core'), hp=250, lp=1000)
for j, b in enumerate(BASES):
    x = load_asset(b); i0 = AB.onset(x, 0.1); x = x[i0:]; bs = SRC_OF['sfx/' + b + '.mp3']
    c1 = ring_down(env_cut(x)); out('c1_' + b, c1, '%s の頭 60ms をそのまま、その後を 40ms の時定数で落とし、当たりの後の 3kHz より上を −12dB（鳴りを切る）' % b, bs)
    c2 = place(c1, grind(0.25, j * 400), 0.008, -6); out('c2_' + b, c2, 'c1_%s ＋ 刃が滑る擦れ（767323 の 0.25 秒、800Hz〜9kHz）を 8ms 後から −6dB' % b, bs + ['fs:767323'])
    head = x[:int(0.04 * SR)] * np.linspace(1, 0.2, int(0.04 * SR)); c3 = place(head, grind(0.35, j * 400), 0.004, -2); c3 = place(c3, core, 0.0, -8)
    c3 = AB.resamp(c3, 0.94) if hasattr(AB, 'resamp') else c3
    out('c3_' + b, c3, '%s の頭 40ms ＋ 擦れ（767323 の 0.35 秒、−2dB、主）＋ 鈍い中身（core、250Hz〜1kHz、−8dB）、0.94 倍の速さ' % b, bs + ['fs:767323'])

# licenses.json に行を足す（同じ file の行は差し替える）
names = {'sfx/' + n + '.mp3' for n, h, s in MAN}
files = [f for f in lic['files'] if f['file'] not in names]
for n, how, srcs in MAN:
    ss = []
    for s in srcs:
        if isinstance(s, dict): ss.append(s)
        else: m = dict(AB.meta_of(s), key=s); m['note'] = 'freesound の試聴用 MP3（約 128kbps、元の WAV より質が落ちる版）から作った'; ss.append(m)
    files.append({'file': 'sfx/' + n + '.mp3', 'kind': 'sfx', 'bytes': os.path.getsize(os.path.join(SFX, n + '.mp3')), 'processing': how + '。?clang=%s の案（docs/170 §13）' % n[1], 'sources': ss, 'attribution_required': any(x.get('attribution_required') for x in ss)})
lic['files'] = files
seen = {(i['author'], i['title'], i['url']) for i in lic['items']}
for f in files:
    for s in f['sources']:
        k = (s['author'], s['title'], s['url'])
        if k not in seen: seen.add(k); lic['items'].append({'title': s['title'], 'author': s['author'], 'license': s['license'], 'url': s['url'], 'source': s['source']})
json.dump(lic, open(os.path.join(AB.OUT, 'licenses.json'), 'w'), ensure_ascii=False, indent=1)
md = open(os.path.join(AB.OUT, 'CREDITS.md')).read().rstrip('\n')
line = '- WEAPSwrd_Sword Blades Grinding_HvD_OwSFX by Hano_van_Dalen — Hano_van_Dalen（freesound）<https://freesound.org/s/767323/>'
if line not in md: md += '\n' + line
open(os.path.join(AB.OUT, 'CREDITS.md'), 'w').write(md + '\n')
print('ok', [n for n, h, s in MAN], 'grind from %.2fs' % (GI / SR))
