#!/usr/bin/env python3
# sd_score.py（音の担当 SD、docs/179 §8 の道 C'・docs/170 §9）：主題の楽譜を書き、CC0 の録音の楽器（VSCO 2 CE）で鳴らして、層ごとに書き出す。
#   使い方：python3 -I tools/sd_score.py <VSCO 2 CE の置き場> <出力の置き場>
#   鳴らし方：録音の標本（楽器の 1 音の録音）を、楽譜の音符の時刻に置く。標本は一番近い高さ・強さの物を選び、足りない高さは再生の速さを変えて合わせる（±3 半音まで）。
#     音符の長さで切り、終わりを 0.12〜0.6 秒で抜く。音を作る発振器は使わない（docs/01 2026-12-09「音はコードで合成して作らない」）。残響は録った路地の応答（ir_alley、CC0）を薄く。
#   曲：E の陽音階（E F# A B C#。半音の無い明るい和の 5 音）、128BPM、4/4、32 小節＝60.0 秒ちょうど（ループ）。
#   層（風の強さで下から足していく、docs/179 §3.2）：1 床（チェロとヴィオラの持続）／2 打ち物（大太鼓・ティンパニ・ログドラム）／3 笛（フルート）／4 弦（ピチカートの刻み）／5 主旋律（ハープ＋ヴァイオリン）
#   出す物：<出力>/theme_L1〜L5.wav（層ごと、ステレオ 44.1kHz）、theme_mix.wav（5 層）、theme.mid（楽譜）、theme_notes.json（音符の表）
import os, re, sys, json, glob, subprocess, math
from fractions import Fraction
import numpy as np
from scipy.signal import resample_poly, fftconvolve

V, OUT = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
os.makedirs(OUT, exist_ok=True)
SR, BPM, BARS = 44100, 128, 32
BEAT = 60.0 / BPM; BAR = 4 * BEAT; TOTAL = BARS * BAR   # 60.0 秒
NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def midi(n):   # 'E4' 'F#3' → MIDI の番号
    m = re.match(r'([A-G])(#?)(-?\d)', n); return 12 * (int(m.group(3)) + 1) + NOTE[m.group(1)] + (1 if m.group(2) else 0)

def load(p):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True)
    x = np.frombuffer(r.stdout, dtype=np.float32).reshape(-1, 2).astype(np.float64)
    a = np.abs(x).max(1); th = a.max() * 0.02; i0 = int(np.argmax(a > th)); return x[max(0, i0 - 64):]   # 頭の無音を除く（音符の時刻に合わせる）

class Inst:
    # 標本の組：ファイル名の高さ（A4・F#3）と強さ（v1・v2…）を読む。fixed＝高さの無い打ち物（名前で選ぶ）
    def __init__(self, pattern, fixed=None):
        self.files = sorted(glob.glob(os.path.join(V, pattern))); self.cache = {}; self.fixed = fixed; self.rr = 0
        self.map = []
        for f in self.files:
            b = os.path.basename(f); m = re.search(r'_([A-G]#?\d)_', b); v = re.search(r'_v(\d)', b)
            self.map.append((midi(m.group(1)) if m else None, int(v.group(1)) if v else 1, f))
        if not self.files: raise RuntimeError('no samples ' + pattern)
    def get(self, f):
        if f not in self.cache: self.cache[f] = load(f)
        return self.cache[f]
    def pick(self, note, vel):
        if self.fixed is not None or note is None:
            c = [m for m in self.map if m[1] == vel] or self.map; self.rr += 1; return c[self.rr % len(c)][2], 0
        # 高さの近さを先に（1 半音＝3）、強さの近さを後に（1 段＝1）。強さを先にすると、その強さの標本が少ない楽器で遠い高さを引いて大きく速さを変えてしまう（フルートの長い音で +9 半音になっていた）
        c = [m for m in self.map if m[0] is not None]; best = min(c, key=lambda m: (3 * abs(m[0] - note) + abs(m[1] - vel), m[0] > note))
        same = [m for m in c if m[0] == best[0] and m[1] == best[1]]; self.rr += 1; pick = same[self.rr % len(same)]
        return pick[2], note - pick[0]

def shift(x, semis):
    if abs(semis) < 1e-6: return x
    r = Fraction(2 ** (-semis / 12)).limit_denominator(200)   # 高くする＝短くする
    return resample_poly(x, r.numerator, r.denominator, axis=0)

# ── docs/179 §9.3 の決まり 6〜10（RULES=1 の時だけ。docs/170 §10.4）──
RULES = os.environ.get('RULES') == '1'
from scipy.signal import butter, sosfilt
SUSTAIN = {'cello', 'viola', 'violin', 'flute'}   # 長い音（強弱の線を描く楽器）
TIER = {'violin': 0, 'harp': 0, 'vpizz': 0, 'cpizz': 0, 'flute': 1, 'fstac': 1, 'viola': 1, 'cello': 1, 'bdrum': 2, 'logh': 2, 'logl': 2, 'timp': 2}   # 奥行き：0 前・1 中・2 奥
LAG = {}
def lag_of(f, x):   # 決まり 7：音の頭の遅れ＝10ms の RMS が、頭 0.6 秒の山の半分に届くまでの秒（頭の無音は load で除いてある）
    if f not in LAG:
        m = np.abs(x[:int(0.6 * SR)]).mean(1); w = int(0.01 * SR); e = np.sqrt(np.convolve(m ** 2, np.ones(w) / w, mode='same'))
        LAG[f] = min(0.15, int(np.argmax(e >= 0.5 * e.max())) / SR)
    return LAG[f]
LOWP = butter(2, 2500 / (SR / 2), 'lowpass', output='sos')
def phrase_level(t):   # 句（8 小節）の中の膨らみ：頭 0.8 → 5〜6 小節目で 1.0 → 終わり 0.85（CC11 の大きな線）
    pos = (t % (8 * BAR)) / (8 * BAR); return 0.8 + 0.2 * math.sin(math.pi * min(1.0, pos / 0.75)) if pos < 0.75 else 1.0 - 0.15 * (pos - 0.75) / 0.25
STAT = {'lag': {}, 'repeat_fixed': 0}
def render(events, inst, gain=1.0, pan=0.0, rel=0.25, name=''):
    buf = np.zeros((int((TOTAL + 8) * SR), 2)); ar = 0.0; rng = np.random.default_rng(abs(hash(name)) % 1000); last = None
    for (t, note, dur, vel, amp) in events:
        f, s = inst.pick(note, vel)
        if RULES:
            if f == last: s += rng.uniform(-0.03, 0.03); STAT['repeat_fixed'] += 1   # 決まり 9：同じ標本が続く時は数セント替える（替えの録音がある楽器は pick が交互に選ぶ）
            last = f
        x = shift(inst.get(f), s)
        if RULES:
            lg = lag_of(f, inst.get(f)); STAT['lag'].setdefault(name, []).append(lg)
            ar = 0.9 * ar + rng.normal(0, 0.0045)   # 決まり 8：句の中でゆっくり揺れるずらし（AR(1)）
            t = max(0.0, t - lg + ar)
            pl = phrase_level(t); amp = amp * (0.85 + 0.3 * (pl - 0.8) / 0.2)
            if name in SUSTAIN:   # 決まり 6：CC11（音量の線）＝立ち上がって膨らみ、終わりは少し弱めて切る。CC1（強弱）＝弱い所は高い音を少し落とす
                n0 = min(len(x), int((dur + rel) * SR)); u = np.linspace(0, 1, n0)
                cc11 = np.interp(u, [0, 0.35, 0.8, 1], [0.7, 1.0, 0.92, 0.8]); cc1 = 0.6 + 0.4 * pl
                lo = sosfilt(LOWP, x[:n0], axis=0); x = (x[:n0] * cc1 + lo * (1 - cc1)) * cc11[:, None]
        n = min(len(x), int((dur + rel) * SR)); y = x[:n].copy()
        k = int(rel * SR); k = min(k, n)
        if dur + rel < len(x) / SR: y[n - k:] *= np.linspace(1, 0, k)[:, None] ** 2   # 音符の終わりで抜く
        y[:64] *= np.linspace(0, 1, 64)[:, None]
        i = int(t * SR); buf[i:i + n] += y * amp
    L, R = math.cos((pan + 1) * math.pi / 4), math.sin((pan + 1) * math.pi / 4)
    buf[:, 0] *= L * math.sqrt(2) * gain; buf[:, 1] *= R * math.sqrt(2) * gain
    return buf

def wrap(buf):   # ループ：60 秒より後の尾を頭へ重ねる（継ぎ目で音が切れない）
    n = int(TOTAL * SR); y = buf[:n].copy(); tail = buf[n:]; y[:len(tail)] += tail[:n]; return y

T = lambda bar, beat=0.0: bar * BAR + beat * BEAT
EVENTS = {}   # 層 → [(秒, MIDI, 長さ秒, 強さ, 倍)]
def add(layer, inst_name, t, n, d, vel=2, amp=1.0):
    EVENTS.setdefault((layer, inst_name), []).append((t, midi(n) if isinstance(n, str) else n, d, vel, amp))

# ── 和声：2 小節ずつではなく 1 小節ずつ、8 小節の句を 4 回（凝らない：E・A・F#m・B の 4 つだけ）──
PH = ['E', 'A', 'E', 'B', 'A', 'F#m', 'A', 'E']
ROOT = {'E': ('E2', 'B2'), 'A': ('A2', 'E3'), 'F#m': ('F#2', 'C#3'), 'B': ('B1', 'F#2')}
TONES = {'E': ['E', 'B', 'E'], 'A': ['A', 'E', 'A'], 'F#m': ['F#', 'C#', 'F#'], 'B': ['B', 'F#', 'B']}
# ── 主旋律（8 小節の句、拍で書く）：短く覚えやすく。動機（1 小節目）＝ B C# B A F# を、高さを変えて 3 回 ──
MEL = [  # (小節, 拍, 音, 長さ拍)
    (0, 0, 'B4', 1), (0, 1, 'C#5', .5), (0, 1.5, 'B4', .5), (0, 2, 'A4', 1), (0, 3, 'F#4', 1),
    (1, 0, 'E4', 1.5), (1, 1.5, 'F#4', .5), (1, 2, 'A4', 2),
    (2, 0, 'B4', 1), (2, 1, 'C#5', .5), (2, 1.5, 'E5', .5), (2, 2, 'C#5', 1), (2, 3, 'B4', 1),
    (3, 0, 'A4', 1.5), (3, 1.5, 'F#4', .5), (3, 2, 'B4', 2),
    (4, 0, 'E5', 2), (4, 2, 'C#5', 1), (4, 3, 'B4', 1),
    (5, 0, 'A4', 1), (5, 1, 'B4', .5), (5, 1.5, 'A4', .5), (5, 2, 'F#4', 2),
    (6, 0, 'A4', 1), (6, 1, 'F#4', .5), (6, 1.5, 'E4', .5), (6, 2, 'F#4', 1), (6, 3, 'A4', 1),
    (7, 0, 'E4', 4),
]
def up(n, k): return n + 12 * k
for ph in range(4):
    b0 = ph * 8
    for i, c in enumerate(PH):
        b = b0 + i; r, f = ROOT[c]
        # 1 床：チェロの根音とヴィオラの 5 度を 1 小節ずつ（句の 4 回目だけ 1 オクターブ上のヴィオラを足す）
        add(1, 'cello', T(b), r, BAR, 1, 0.9); add(1, 'viola', T(b), f, BAR, 1, 0.6)
        # 2 打ち物：大太鼓（ドン）を 1・4 拍の裏、ログドラム（カラ）を刻み。4 小節ごとにティンパニの「ドコ」で句を送る
        add(2, 'bdrum', T(b, 0), None, 1, 5, 1.0); add(2, 'bdrum', T(b, 1.5), None, 1, 3, 0.55); add(2, 'bdrum', T(b, 2.5), None, 1, 4, 0.7)
        for k, a in ((1, .5), (3, .55), (3.5, .4)): add(2, 'logh', T(b, k), None, .3, 2, a)
        add(2, 'logl', T(b, 2), None, .3, 2, .5)
        if i % 4 == 3: add(2, 'timp', T(b, 3), None, 1, 3, .8); add(2, 'timp', T(b, 3.5), None, 1, 3, .9)
        # 4 弦：ヴァイオリンのピチカートで 8 分の刻み（根・5 度・オクターブ）、チェロのピチカートで拍の頭
        tn = TONES[c]
        for k in range(8):
            nn = midi(tn[[0, 1, 2, 1][k % 4]] + ('3' if k % 4 != 2 else '4')) if True else None
            add(4, 'vpizz', T(b, k * .5), nn, .4, 1 if k % 2 else 2, 0.8 if k % 2 else 1.0)
        add(4, 'cpizz', T(b, 0), r, .8, 2, 1.0); add(4, 'cpizz', T(b, 2), r, .8, 1, .7)
    # 5 主旋律：ハープ（はじく頭）とヴァイオリン（伸び）。3 回目の句は 1 オクターブ上のハープだけ（軽く）、4 回目は元へ
    for (bb, beat, n, d) in MEL:
        t = T(b0 + bb, beat); m = midi(n)
        if ph == 2: add(5, 'harp', t, up(m, 1), d * BEAT, 2, 0.9); add(5, 'violin', t, m, d * BEAT, 1, 0.55)
        else: add(5, 'harp', t, m, d * BEAT, 2, 1.0); add(5, 'violin', t, m, d * BEAT, 2 if ph == 3 else 1, 0.8)
    # 3 笛：句の後半で長い音（主旋律の休みに応える）、句の終わりに短い「ひゃら」（篠笛の装飾の代わり）
    for (bb, n, d) in ((1, 'B5', 2), (3, 'A5', 2), (5, 'C#6', 2), (7, 'B5', 3)):
        add(3, 'flute', T(b0 + bb, 2), n, d * BEAT, 1, 0.8)
    for j, n in enumerate(['E5', 'F#5', 'A5', 'B5']): add(3, 'fstac', T(b0 + 7, 1 + j * .25), n, .2, 2, .7)

INST = {
    'cello': Inst('Strings/Cello Section/susvib/*.wav'), 'viola': Inst('Strings/Viola Section/susvib/*.wav'),
    'bdrum': Inst('Percussion/BDrumNewhit_*.wav', fixed=True), 'logh': Inst('Percussion/LogDrumHi_*.wav', fixed=True), 'logl': Inst('Percussion/LogDrumLo_*.wav', fixed=True),
    'timp': Inst('Percussion/Timpani/Timpani1_Hit_*.wav', fixed=True),
    'flute': Inst('Woodwinds/Flute/susNV/*.wav'), 'fstac': Inst('Woodwinds/Flute/stac/*.wav'),
    'vpizz': Inst('Strings/Violin Section/Pizz/*.wav'), 'cpizz': Inst('Strings/Cello Section/pizzT/*.wav'),
    'harp': Inst('Strings/Harp/*.wav'), 'violin': Inst('Strings/Violin Section/susVib/*.wav'),
}
PAN = {'cello': -0.2, 'viola': 0.25, 'bdrum': 0.0, 'logh': 0.35, 'logl': -0.3, 'timp': -0.1, 'flute': 0.3, 'fstac': 0.3, 'vpizz': -0.35, 'cpizz': -0.15, 'harp': 0.1, 'violin': -0.1}
REL = {'cello': .5, 'viola': .5, 'flute': .25, 'violin': .3, 'harp': .6, 'bdrum': .8, 'timp': .8}
IRP = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'audio', 'ir', 'ir_alley.mp3')
ir = load(IRP); ir = ir / np.sqrt((ir ** 2).sum(0)).max()
WET = {1: .18, 2: .12, 3: .3, 4: .15, 5: .25}

layers = {}
SENDS = {}
for (L, name), ev in sorted(EVENTS.items()):
    y = render(ev, INST[name], pan=PAN.get(name, 0), rel=REL.get(name, .15), name=name)
    if RULES:   # 決まり 10：奥行き 3 段。初期反射（2 つの遅れた写し）の遅れと量と、高い音の落とし方で分け、残響の尾は 1 つ（同じ応答・同じ量の送りの式）
        tier = TIER[name]; er = [(), ((0.011, 0.32), (0.019, 0.22)), ((0.023, 0.4), (0.037, 0.3))][tier]; lp = [None, 10000, 7000][tier]
        if lp: y = sosfilt(butter(2, lp / (SR / 2), 'lowpass', output='sos'), y, axis=0)
        for d, a in er: k = int(d * SR); y[k:] += y[:-k] * a
        pre = int([0, 0.012, 0.025][tier] * SR); snd = np.zeros_like(y); snd[pre:] = y[:-pre or None] * [0.10, 0.20, 0.32][tier]
        SENDS[L] = SENDS.get(L, 0) + snd
    layers[L] = layers.get(L, 0) + y
def lufs(x):
    p = os.path.join(OUT, '_m.wav'); wav(p, x)
    e = subprocess.run(['ffmpeg', '-nostats', '-i', p, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    os.remove(p); return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', e)[-1])
def wav(p, x):
    x = np.clip(x, -1, 1); d = (x * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', p], input=d, check=True)
# 層の大きさ（I）の目安：床 −26、打ち物 −24、笛 −27、弦 −25、主旋律 −22 LUFS（重ねて約 −18。主旋律が一番上、床は下）
TGT = {1: -26, 2: -24, 3: -27, 4: -25, 5: -22}
out = {}
for L in sorted(layers):
    y = layers[L]; src = SENDS[L] / 0.2 if RULES else y; wet = np.stack([fftconvolve(src[:, c], ir[:, c % ir.shape[1]])[:len(y)] for c in range(2)], 1)
    y = wrap(y + wet * (0.2 if RULES else WET[L])); g = 10 ** ((TGT[L] - lufs(y)) / 20); y *= g; out[L] = y
    wav(os.path.join(OUT, 'theme_L%d.wav' % L), y)
mix = sum(out.values()); pk = np.abs(mix).max()
if pk > 0.89: mix *= 0.89 / pk   # 真のピークの余裕（約 −1dB）
wav(os.path.join(OUT, 'theme_mix.wav'), mix)
# 楽譜（MIDI）と音符の表
import mido
mf = mido.MidiFile(ticks_per_beat=480); tempo = mido.bpm2tempo(BPM)
for (L, name), ev in sorted(EVENTS.items()):
    tr = mido.MidiTrack(); mf.tracks.append(tr); tr.append(mido.MetaMessage('track_name', name='L%d %s' % (L, name))); tr.append(mido.MetaMessage('set_tempo', tempo=tempo))
    msgs = []
    for (t, n, d, vel, amp) in ev:
        nn = n if n is not None else 36; v = int(min(127, 40 + 25 * vel * amp))
        msgs += [(t, 'note_on', nn, v), (t + d, 'note_off', nn, 0)]
    msgs.sort(key=lambda m: (m[0], m[1] == 'note_on')); last = 0
    for (t, k, nn, v) in msgs:
        tick = int(round(t / BEAT * 480)); tr.append(mido.Message(k, note=nn, velocity=v, time=tick - last)); last = tick
mf.save(os.path.join(OUT, 'theme.mid'))
json.dump({'bpm': BPM, 'bars': BARS, 'sec': TOTAL, 'scale': 'E yo (E F# A B C#)', 'layers': {str(L): sorted({n for (l, n) in EVENTS if l == L}) for L in out},
           'notes': {('L%d_%s' % k): len(v) for k, v in EVENTS.items()}, 'lufs_target': TGT}, open(os.path.join(OUT, 'theme_notes.json'), 'w'), ensure_ascii=False, indent=1)
print('ok', {L: round(lufs(out[L]), 1) for L in out}, 'mix', round(lufs(mix), 1))
if RULES: print('lag_ms', {k: [round(1000 * min(v)), round(1000 * float(np.median(v))), round(1000 * max(v))] for k, v in STAT['lag'].items()}, 'repeat_fixed', STAT['repeat_fixed'])
