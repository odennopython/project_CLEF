#!/usr/bin/env python3
# sd_jingle.py（音の担当 SD、docs/170 §28）：勝ち・負けの短い曲（ループしない）。WHICH=win|lose。芯はメインテーマ（theme_b）の動機（勝ち＝a を長調、負け＝b を短調）
#   python3 -I tools/sd_jingle.py <VSCO 2 CE（vsco-used）> <VSCO 2 CE（vsco-keys）> <VCSL> <出力の置き場>
#   鳴らし方は sd_boss3.py と同じ（docs/184 の決まり 1〜3：短い音は標本の頭の膨らみを切る・頭の遅れを上限なしで前へ・標本の大きさを鳴らしたい強さの段で揃える）
#   出す物：<出力>/<WHICH>2.mp3・.mid・_report.json（直す前と後の頭の遅れ・音ごとの大きさの差）、_<WHICH>2.wav（入れる時用、docs には入れない）
import os, sys, json, subprocess, wave, re
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
HERE = os.path.dirname(os.path.abspath(__file__)); VU, VK, VC, OUT = (os.path.abspath(a) for a in sys.argv[1:5]); ONLY = sys.argv[5:]; os.makedirs(OUT, exist_ok=True)
os.environ['RULES'] = '1'
src = open(os.path.join(HERE, 'sd_score.py'), encoding='utf8').read(); n2 = {'__name__': 's', '__file__': os.path.join(HERE, 'sd_score.py')}
sys.argv = ['sd_score.py', VU, OUT]; exec(compile(src[:src.index('\nT = lambda')], 'sd_score', 'exec'), n2)
midi, Inst, SR = n2['midi'], n2['Inst'], n2['SR']
J = lambda *p: os.path.join(*p)
INST = {'vspic': Inst(J(VK, 'Strings/Violin Section/Spic/*.wav')), 'vaspic': Inst(J(VK, 'Strings/Viola Section/spic/*.wav')), 'cspic': Inst(J(VK, 'Strings/Cello Section/spic/*.wav')),
        'cbspic': Inst(J(VK, 'Strings/Solo Contrabass/Spic/*.wav')), 'cbpizz': Inst(J(VK, 'Strings/Solo Contrabass/Pizz/*.wav')), 'cbsus': Inst(J(VK, 'Strings/Solo Contrabass/SusVib/*.wav')),
        'vtrem': Inst(J(VK, 'Strings/Violin Section/Trem/*.wav')), 'ctrem': Inst(J(VK, 'Strings/Cello Section/trem/*.wav')),
        'horn': Inst(J(VK, 'Brass/F Horn/sus/*.wav')), 'hornst': Inst(J(VK, 'Brass/F Horn/stac/*.wav')), 'tpt': Inst(J(VK, 'Brass/Trumpet/sus/*.wav')), 'tptst': Inst(J(VK, 'Brass/Trumpet/stac/*.wav')),
        'tbn': Inst(J(VK, 'Brass/Tenor Trombone/sus/*.wav')), 'tbnst': Inst(J(VK, 'Brass/Tenor Trombone/stac/*.wav')), 'tuba': Inst(J(VK, 'Brass/Tuba/sus/*.wav')),
        'violin': Inst(J(VU, 'Strings/Violin Section/susVib/*.wav')), 'cello': Inst(J(VU, 'Strings/Cello Section/susvib/*.wav')), 'viola': Inst(J(VU, 'Strings/Viola Section/susvib/*.wav')),
        'harp': Inst(J(VU, 'Strings/Harp/*.wav')), 'glock': Inst(J(VK, 'Percussion/Glock/*.wav')), 'oboe': Inst(J(VK, 'Woodwinds/Oboe/Stacc/*.wav')),
        'timp': Inst(J(VK, 'Percussion/Timpani/Timpani1_Hit_*.wav'), fixed=True), 'snare': Inst(J(VC, 'Membranophones/Struck Membranophones/Snare Drum, Modern 1/Snare2_HitSN_*.wav'), fixed=True), 'sroll': Inst(J(VC, 'Membranophones/Struck Membranophones/Snare Drum, Modern 1/Snare2_rollSN*.wav'), fixed=True), 'kick': Inst(J(VK, 'VSCO 1 Percussion/drums/bass/bdrum3_f*.wav'), fixed=True), 'hat': Inst(J(VC, 'Idiophones/Struck Idiophones/Hi-Hat Cymbal/HiHat_HitC_*.wav'), fixed=True), 'crash': Inst(J(VK, 'Percussion/cymbal-crash1_mf*.wav'), fixed=True), 'piano': Inst(J(VC, 'Chordophones/Zithers/Grand Piano, Kawai/Sustains/*.wav')), 'flute': Inst(J(VK, 'Woodwinds/Flute/susvib/*.wav')), 'fluteb': Inst(J(VU, 'Woodwinds/Flute/stac/*.wav')), 'clar': Inst(J(VK, 'Woodwinds/Clarinet/susLong/*.wav')), 'picc': Inst(J(VK, 'Woodwinds/Piccolo/Sus/*.wav')), 'organ': Inst(J(VK, 'Keys/Organ/Loud/Rode_Man3Open_*.wav')), 'organped': Inst(J(VK, 'Keys/Organ/Loud/Rode_Pedal_*.wav')), 'timproll': Inst(J(VK, 'Percussion/Timpani/Rolls/Timpani1_Roll_*.wav'), fixed=True)}
for _k, _i in INST.items():   # 名の後ろに _ が無い物（鉄琴 glock_medium_C7.wav）も音名を読む
    if _i.fixed is None: _i.map = [(mi if mi is not None else (lambda mm: midi(mm.group(1)) if mm else None)(re.search(r'_([A-G]#?\d)\.wav$', os.path.basename(f))), v, f) for mi, v, f in _i.map]
for _k in ('organ', 'organped'):   # オルガンは番号の名（Rode_Man3Open_01＝MIDI 36。測った高さ：01→36.1、10→45.0、31→66.0、61→96.0）
    INST[_k].map = [(35 + int(re.search(r'_(\d+)\.wav$', f).group(1)), 1, f) for _m, _v, f in INST[_k].map]
OFF = {'organ': 0, 'organped': 0, 'harp': 0, 'timp': 0, 'timproll': 0}   # ほかは 12（名が 1 オクターブ低い）。鉄琴は測っていないので名のまま
TIER = {'flute': 0, 'fluteb': 0, 'clar': 1, 'picc': 0, 'tpt2': 0, 'sroll': 1, 'crash': 1, 'piano': 1, 'fm': 0, 'snare': 1, 'kick': 2, 'hat': 0, 'timpR': 2, 'timpL': 2, 'cbleg': 2, 'celleg': 1, 'organ': 1, 'organped': 2, 'violin': 0, 'vtrem': 0, 'vspic': 0, 'tpt': 0, 'tptst': 0, 'glock': 0, 'oboe': 0, 'harp': 1, 'horn': 1, 'hornst': 1, 'vaspic': 1, 'viola': 1, 'cspic': 1, 'cello': 1, 'ctrem': 1,
        'tbn': 2, 'tbnst': 2, 'tuba': 2, 'cbspic': 2, 'cbpizz': 2, 'cbsus': 2, 'timp': 2, 'timproll': 2}
PAN = {'flute': 0.3, 'fluteb': 0.3, 'clar': 0.15, 'picc': 0.35, 'tpt2': 0.25, 'sroll': 0.05, 'crash': -0.3, 'piano': 0.2, 'fm': -0.25, 'snare': 0.05, 'kick': 0.0, 'hat': 0.35, 'timpR': 0.6, 'timpL': -0.6, 'cbleg': 0.0, 'celleg': -0.15, 'organ': 0.0, 'organped': 0.0, 'vspic': -0.45, 'vaspic': 0.4, 'cspic': -0.25, 'cbspic': 0.05, 'cbpizz': 0.05, 'cbsus': 0.0, 'vtrem': -0.35, 'ctrem': -0.2, 'horn': 0.25, 'hornst': 0.25, 'tpt': 0.1, 'tptst': 0.1, 'tbn': -0.15,
       'tbnst': -0.15, 'tuba': 0.0, 'violin': -0.2, 'cello': -0.2, 'viola': 0.3, 'harp': 0.35, 'glock': 0.3, 'oboe': 0.25, 'timp': 0.0, 'timproll': 0.0}
RELS = {'flute': .25, 'fluteb': .1, 'clar': .25, 'picc': .2, 'tpt2': .25, 'sroll': .2, 'crash': 1.6, 'piano': .3, 'fm': .2, 'snare': .15, 'kick': .25, 'hat': .04, 'timpR': .5, 'timpL': .5, 'cbleg': .06, 'celleg': .06, 'organ': .35, 'organped': .4, 'horn': .3, 'tpt': .25, 'tbn': .3, 'tuba': .35, 'violin': .25, 'cello': .3, 'viola': .3, 'cbsus': .35, 'vtrem': .3, 'ctrem': .3, 'harp': .8, 'glock': 1.2, 'timp': .8, 'timproll': .3}
CH = {'D': ['D', 'F#', 'A'], 'Em': ['E', 'G', 'B'], 'E': ['E', 'G#', 'B'], 'C#m': ['C#', 'E', 'G#'], 'G#m': ['G#', 'B', 'D#'], 'B': ['B', 'D#', 'F#'], 'Dm': ['D', 'F', 'A'], 'Bb': ['Bb', 'D', 'F'], 'C': ['C', 'E', 'G'], 'A': ['A', 'C#', 'E'], 'Gm': ['G', 'Bb', 'D'], 'Bm': ['B', 'D', 'F#'], 'G': ['G', 'B', 'D'], 'F#': ['F#', 'A#', 'C#'],
      'Em': ['E', 'G', 'B'], 'Fm': ['F', 'Ab', 'C'], 'Db': ['Db', 'F', 'Ab'], 'Eb': ['Eb', 'G', 'Bb'], 'Bbm': ['Bb', 'Db', 'F'], 'Asus': ['A', 'D', 'E']}
FLAT = {'Bb': 'A#', 'Db': 'C#', 'Eb': 'D#', 'Ab': 'G#', 'Gb': 'F#'}
def m(n):   # 'Bb4'・'C#5' → MIDI
    mm = re.match(r'([A-G]b?#?)(-?\d)', n); p = FLAT.get(mm.group(1), mm.group(1)); return midi(p + mm.group(2))
def nn(name, octv): return m(name + str(octv))
# ── 3 案（旋律は自作。拍の長さ, 音）──
REL_DB = {'sroll': -9, 'crash': -9, 'piano': -9, 'fm': -5, 'snare': -4, 'kick': -5, 'hat': -16, 'timpR': -7, 'timpL': -7, 'cbleg': -3, 'celleg': -5, 'organ': -9, 'organped': -8, 'cspic': -6, 'cbspic': -6, 'cbpizz': -7, 'cbsus': -8, 'vtrem': -10, 'ctrem': -12, 'horn': 0, 'hornst': -8, 'tpt': -3, 'tptst': -9, 'tbn': -2, 'tbnst': -8, 'tuba': -6, 'violin': -2,
          'cello': -12, 'viola': -8, 'harp': -9, 'glock': -12, 'oboe': -8, 'vspic': -9, 'vaspic': -10, 'timp': -7, 'timproll': -10}
ir = n2['load'](os.path.join(HERE, '..', 'assets', 'audio', 'ir', 'ir_alley.mp3')); ir = ir / np.sqrt((ir ** 2).sum(0)).max()
def tolufs(p):
    e = subprocess.run(['ffmpeg', '-nostats', '-i', p, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', e)[-1]), float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', e)[-1])
def wavw(p, y):
    w = wave.open(p, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes()); w.close()

# ── 勝ち・負けの短い曲（ループしない。docs/170 §28）。芯はメインテーマ（theme_b）の動機。旋律は自作 ──
WHICH = os.environ.get('WHICH', 'win')
CH.update({'F#m': ['F#', 'A', 'C#'], 'Am': ['A', 'C', 'E'], 'Gm': ['G', 'Bb', 'D'], 'Eb': ['Eb', 'G', 'Bb'], 'C': ['C', 'E', 'G']})
BPM = 152 if WHICH == 'win' else 92; BEAT = 60 / BPM; BAR = 4 * BEAT
RNG = np.random.default_rng(500 + (WHICH == 'lose'))
EV = {}
RANGE = {'tpt': (50, 87), 'horn': (30, 80), 'violin': (52, 89), 'viola': (44, 89), 'clar': (47, 93), 'tbn': (31, 66), 'cbleg': (27, 62), 'celleg': (32, 80), 'tpt2': (50, 87)}
def SECG(t): return 1.0
def add(inst, t, n, d, vel=2, amp=1.0, hum=True):
    mm = None if n is None else (m(n) if isinstance(n, str) else n)
    if mm is not None and inst in RANGE: assert RANGE[inst][0] <= mm <= RANGE[inst][1], (inst, mm, t / BAR)   # 決まり 20
    if hum: amp *= float(10 ** (RNG.normal(0, 1.2) / 20)); t += float(RNG.normal(0, 0.004)) if inst not in ('kick', 'snare', 'hat') else float(RNG.normal(0, 0.002))
    EV.setdefault(inst, []).append((max(0.0, t), None if mm is None else mm - OFF.get(inst, 12), d, vel, amp))
def T(bar, beat=0.0): return bar * BAR + beat * BEAT
def line(b0, seq, inst, octv=0, amp=1.0, vel=3):
    t = 0.0
    for d, p in seq:
        if p != 'r': add(inst, T(b0) + t * BEAT, m(p) + 12 * octv, d * BEAT * (0.9 if d < 1 else 1.0), vel, amp)
        t += d
INST['tpt2'] = INST['tpt']; INST['timpR'] = INST['timpL'] = INST['timp']; INST['cbleg'] = INST['cbsus']; INST['celleg'] = INST['cello']
def low(b, ch, beats=4, q=1.0, pulse=False):
    r = nn(ch[0], 1); r = r + 12 if r < 28 else r
    if pulse:
        for k in range(8): add('cbleg', T(b, k * .5), r + (0, 12)[k % 2], BEAT * .5, 3, q * (1.0 if k % 2 == 0 else 0.8)); add('celleg', T(b, k * .5), r + 12 + (0, 7)[k % 2], BEAT * .5, 3 if k % 2 == 0 else 2, q * 0.6)
    else: add('cbleg', T(b), r, beats * BEAT, 3, 0.9 * q); add('celleg', T(b), r + 12, beats * BEAT, 3, 0.6 * q)
if WHICH == 'win':
    # D major、152BPM。動機 a（1 → 下の 5 → 1 → 3 → 5）をトランペットで鳴らし、ii で列にして、頂点 C#6 → 主音 D6 で閉じる
    HAR = ['D', 'G', 'Em', 'A', 'D']
    MEL = [(1, 'D5'), (.5, 'A4'), (.5, 'D5'), (1, 'F#5'), (1, 'A5'),  (2, 'B5'), (1, 'A5'), (1, 'G5'),  (1, 'E5'), (.5, 'B4'), (.5, 'E5'), (1, 'G5'), (1, 'B5'),  (1.5, 'C#6'), (.5, 'B5'), (1, 'A5'), (1, 'E5'),  (6, 'D6')]
    line(0, MEL, 'tpt', 0, 1.0); line(0, MEL, 'violin', 0, 0.6)
    for b, c in enumerate(HAR):
        ch = CH[c]; L = 6 if b == 4 else 4
        add('horn', T(b), nn(ch[1], 4), L * BEAT, 3, 0.6); add('horn', T(b), nn(ch[2], 4) - (12 if nn(ch[2], 4) > 72 else 0), L * BEAT, 3, 0.55); add('tbn', T(b), nn(ch[0], 3) - (12 if nn(ch[0], 3) > 62 else 0), L * BEAT, 3, 0.6)
        add('vtrem', T(b), nn(ch[1], 5) - (12 if nn(ch[1], 5) > 79 else 0), L * BEAT, 2, 0.35)
        low(b, ch, L, 1.0, pulse=b < 4)
        if b < 4:
            for k in range(8): add('hat', T(b, k * .5), None, BEAT * .3, 1, 0.3 if k % 2 == 0 else 0.2)
            for k in (0, 2): add('kick', T(b, k), None, 1, 2, 0.8)
            for k in (1, 3): add('snare', T(b, k), None, 1, 2, 0.6)
    add('crash', T(0), None, 2, 3, 0.9); add('timpR', T(0), None, 1, 3, 0.9)
    for k in range(8): add('snare', T(3, 2 + k * .25), None, 1, 2, 0.3 + 0.06 * k)
    add('crash', T(4), None, 2, 3, 1.0); add('timpR', T(4), None, 1, 3, 1.0); add('timproll', T(4, .5), None, 4 * BEAT, 3, 0.6); add('kick', T(4), None, 1, 3, 0.9)
    BARS = 5.5
else:
    # D minor、92BPM。動機 b（4 3 2 1 の下り）を静かに。2 度目は ♭II（E♭）の上で ♭2 を通り、主音 D で閉じる
    HAR = ['Gm', 'A', 'Eb', 'A', 'Dm']
    MEL = [(1.5, 'G5'), (.5, 'F5'), (1, 'E5'), (1, 'D5'),  (2, 'C#5'), (1, 'E5'), (1, 'A4'),  (1.5, 'G5'), (.5, 'F5'), (1, 'Eb5'), (1, 'D5'),  (3, 'C#5'), (1, 'r'),  (5, 'D5')]
    line(0, MEL, 'violin', 0, 1.0); line(0, MEL, 'clar', -1, 0.5)
    for b, c in enumerate(HAR):
        ch = CH[c]; L = 5 if b == 4 else 4
        add('viola', T(b), nn(ch[1], 4) - (12 if nn(ch[1], 4) > 69 else 0), L * BEAT, 2, 0.5); add('horn', T(b), nn(ch[2], 3) + (12 if nn(ch[2], 3) < 50 else 0), L * BEAT, 2, 0.45)
        low(b, ch, L, 0.8)
    add('timpR', T(0), None, 1, 2, 0.6); add('timproll', T(4), None, 3 * BEAT, 2, 0.4)
    BARS = 5.25
REL_DB.update({'tpt': 0, 'horn': -6, 'tbn': -7, 'violin': -2, 'viola': -9, 'clar': -7, 'vtrem': -15, 'cbleg': 0, 'celleg': -6, 'snare': -8, 'kick': -5, 'hat': -18, 'crash': -11, 'timpR': -8, 'timpL': -8, 'timproll': -11})
HP = {'viola': 150, 'violin': 120, 'horn': 90, 'tbn': 60}
TOTAL_BARS = BARS

import zlib
SR_ = SR; phrase_level = n2['phrase_level']; shift = n2['shift']; lag_of = n2['lag_of']; LOWP = n2['LOWP']
SUST2 = set(n2['SUSTAIN']) | {'tpt', 'tpt2', 'horn', 'tbn', 'clar', 'picc', 'celleg', 'cbleg'}   # 決まり 9：旋律の金管にも句の強弱の線
TRIM = {'violin', 'viola', 'celleg', 'cbleg', 'flute', 'clar', 'picc', 'horn', 'tpt', 'tpt2', 'tbn', 'vtrem', 'ctrem'}
_TI = {}
WIN = {}   # 大きさを揃える窓＝その楽器の音の長さの中央（0.15〜0.6 秒）
def tinfo(inst, f, name=''):   # 標本の頭：山（頭 1.5 秒）の 35% に届く所の 12ms 前を切り口に。50% に届く時刻（頭から／切り口から）、切り口から窓の長さの大きさ
    key = (f, name)
    if key not in _TI:
        x = inst.get(f); mo = np.abs(x).mean(1); w = int(.01 * SR); e = np.sqrt(np.convolve(mo ** 2, np.ones(w) / w, 'same'))
        pk = e[:int(1.5 * SR)].max(); i35 = int(np.argmax(e >= 0.35 * pk)); i50 = int(np.argmax(e >= 0.5 * pk)); st = max(0, i35 - int(0.012 * SR))
        wl = WIN.get(name, 0.4); _TI[key] = dict(st=st, l50=i50 / SR, l50t=(i50 - st) / SR, pk=pk, lev=float(np.sqrt((e[st:st + int(wl * SR)] ** 2).mean()) + 1e-9), env=e)
    return _TI[key]
REF = {}
def ref_of(name, inst, f, vel=None):   # 揃える段は、鳴らしたい強さ（vel）で決める。標本に無い段へ落ちた音（ホルンの高い音は v1 だけ）も同じ大きさにする   # 揃える先＝その楽器の同じ強さの段（v1・v2・v3）の標本の大きさの中央。段の差は 1 段 3dB に揃える（録音のままだと 15〜20dB 違い、強拍と弱拍で大きさが跳ねていた）
    if name not in REF:
        WIN[name] = float(np.clip(np.median([d for _t, _n, d, _v, _a in EV[name]]), 0.15, 0.6)); byv = {}
        for _m, v, ff in inst.map: byv.setdefault(v, []).append(tinfo(inst, ff, name)['lev'])
        vmax = max(byv); REF[name] = {v: float(np.median(L)) for v, L in byv.items()}; REF[name]['vmax'] = vmax; REF[name]['top'] = REF[name][vmax]
        REF[name]['vof'] = {ff: v for _m, v, ff in inst.map}
    R_ = REF[name]; v = R_['vof'][f] if vel is None else min(vel, R_['vmax'])
    return R_['top'] * 10 ** (-3 * (R_['vmax'] - v) / 20), R_.get(v)
MEAS = {'violin', 'viola', 'celleg', 'cbleg', 'horn', 'tpt'}   # 直す前と後を数える楽器
STAT2 = {}
def render2(events, inst, gain=1.0, pan=0.0, rel=0.25, name=''):
    buf = np.zeros((int((n2['TOTAL'] + 8) * SR), 2)); ar = 0.0; rng = np.random.default_rng(zlib.crc32(name.encode()) % 1000); last = None
    trim = name in TRIM and inst.fixed is None
    for (t, note, dur, vel, amp) in events:
        f, sm = inst.pick(note, vel)
        if f == last: sm += rng.uniform(-0.03, 0.03)
        last = f; x0 = inst.get(f); r = 2 ** (-sm / 12)
        if trim:
            tgt, _lr = ref_of(name, inst, f, vel); ti = tinfo(inst, f, name); g = float(tgt / ti['lev']); amp *= g
            if dur < 2 * BEAT:   # 決まり 1：短い音は頭の膨らみを切る（8ms でつなぐ）
                x0 = x0[ti['st']:].copy(); kf = int(.008 * SR); x0[:kf] *= np.linspace(0, 1, kf)[:, None]; lg = ti['l50t'] * r
            else: lg = ti['l50'] * r   # 決まり 2：長い音は頭の遅れを上限なしで前へ
            if name in MEAS:   # 数える（鳴らす信号そのもので）：前＝今の鳴らし方（頭から鳴らし、上限 0.15 秒の補正、揃えなし）、後＝この版
                def _env(z):
                    w = int(.01 * SR); return np.sqrt(np.convolve(np.abs(z).mean(1) ** 2, np.ones(w) / w, 'same'))
                n_ = int(dur * SR)
                xb = shift(inst.get(f), sm); eb = _env(xb[:int(1.6 * SR)]); lgb = min(0.15, lag_of(f, inst.get(f)))
                xa = shift(x0, sm); ea = _env(xa[:int(1.6 * SR)])
                th = 0.5 * ti['pk']; db_ = np.argmax(eb >= th) / SR - lgb; da_ = np.argmax(ea >= th) / SR - lg   # 半分＝その標本の山（頭 1.5 秒）の半分（tinfo と同じ定め）
                lb = 20 * np.log10(np.sqrt((eb[int(lgb * SR):int(lgb * SR) + n_] ** 2).mean()) + 1e-9); la = 20 * np.log10(np.sqrt((ea[int(lg * SR):int(lg * SR) + n_] ** 2).mean()) * g + 1e-9)
                STAT2.setdefault(name, []).append((db_, da_, lb, la))
        else:
            lg = lag_of(f, x0)
        x = shift(x0, sm)
        ar = 0.9 * ar + rng.normal(0, 0.0045); t = max(0.0, t - lg + ar)
        pl = phrase_level(t); amp = amp * (0.85 + 0.3 * (pl - 0.8) / 0.2)
        if name in SUST2:
            n0 = min(len(x), int((dur + rel) * SR)); u = np.linspace(0, 1, n0)
            cc11 = np.interp(u, [0, 0.35, 0.8, 1], [0.85 if trim and dur < 2 * BEAT else 0.7, 1.0, 0.92, 0.8]); cc1 = 0.6 + 0.4 * pl
            lo = sosfilt(LOWP, x[:n0], axis=0); x = (x[:n0] * cc1 + lo * (1 - cc1)) * cc11[:, None]
        nn_ = min(len(x), int((dur + rel) * SR)); y = x[:nn_].copy(); k = min(int(rel * SR), nn_)
        if dur + rel < len(x) / SR: y[nn_ - k:] *= np.linspace(1, 0, k)[:, None] ** 2
        y[:64] *= np.linspace(0, 1, 64)[:, None]
        i = int(t * SR); buf[i:i + nn_] += y * amp
    Lg, Rg = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    buf[:, 0] *= Lg * np.sqrt(2) * gain; buf[:, 1] *= Rg * np.sqrt(2) * gain
    return buf
n = int((TOTAL_BARS * BAR + 4) * SR); mix = np.zeros((n, 2)); sends = np.zeros((n, 2)); ref = None
n2.update(BPM=BPM, BEAT=BEAT, BAR=BAR, TOTAL=TOTAL_BARS * BAR + 6)
for name in [k for k in ('tpt', 'violin') if k in EV][:1] + [k for k in EV if k != [k for k in ('tpt', 'violin') if k in EV][0]]:
    y = render2(EV[name], INST[name], pan=PAN.get(name, 0), rel=RELS.get(name, .12), name=name)[:n]
    tier = TIER.get(name, 1); er = [(), ((0.011, 0.32), (0.019, 0.22)), ((0.023, 0.4), (0.037, 0.3))][tier]; lp = [None, 10000, 7000][tier]
    if lp: y = sosfilt(butter(2, lp / (SR / 2), 'lowpass', output='sos'), y, axis=0)
    if name in HP: y = sosfilt(butter(2, HP[name] / (SR / 2), 'highpass', output='sos'), y, axis=0)
    for d, a in er: k = int(d * SR); y[k:] += y[:-k] * a
    rm = np.sqrt(np.mean(y[np.abs(y).max(1) > 1e-4] ** 2) + 1e-12)
    if ref is None: ref = rm
    y = y * (ref * 10 ** (REL_DB.get(name, -10) / 20) / rm); mm = min(n, len(y)); mix[:mm] += y[:mm]
    pre = int([0, 0.012, 0.025][tier] * SR); sends[pre:mm] += y[:mm - pre] * [0.10, 0.20, 0.32][tier]
mix += np.stack([fftconvolve(sends[:, ch], ir[:, ch % ir.shape[1]])[:n] for ch in range(2)], 1) * 0.35   # 残響は 1 つ（同じ路地の応答、奥行き 3 段の送り）
tag = os.environ.get('TAG', WHICH + '2')
full = mix[:int((TOTAL_BARS * BAR + 1.8) * SR)].copy(); k = int(1.2 * SR); full[-k:] *= np.linspace(1, 0, k)[:, None] ** 2
def enc(y, dst, tgt=-16.0, fmt='mp3'):
    tmp = os.path.join(OUT, '_t_%s.wav' % WHICH); g = 0.6 / np.abs(y).max(); wavw(tmp, y * g); I0, _ = tolufs(tmp); db = tgt - I0
    args = ['-af', 'volume=%.2fdB,alimiter=limit=0.82:attack=1:release=60:level=false:latency=1' % db, '-ar', str(SR)] + (['-c:a', 'libmp3lame', '-b:a', '192k'] if fmt == 'mp3' else [])
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp] + args + [dst], check=True); os.remove(tmp)
enc(full, os.path.join(OUT, tag + '.mp3')); enc(full, os.path.join(OUT, '_%s.wav' % tag), fmt='wav')

import mido
mf = mido.MidiFile(ticks_per_beat=480)
for nm, ev in EV.items():
    tr = mido.MidiTrack(); mf.tracks.append(tr); tr.append(mido.MetaMessage('track_name', name=nm)); tr.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(BPM)))
    ms = sorted([(t, 'note_on', (mm + OFF.get(nm, 12)) if mm is not None else 36, int(min(127, 30 + 25 * v * a))) for t, mm, d, v, a in ev] + [(t + d, 'note_off', (mm + OFF.get(nm, 12)) if mm is not None else 36, 0) for t, mm, d, v, a in ev], key=lambda x: (x[0], x[1] == 'note_on')); last = 0
    for t, kk, mm, v in ms: tick = int(round(t / BEAT * 480)); tr.append(mido.Message(kk, note=mm, velocity=v, time=tick - last)); last = tick
mf.save(os.path.join(OUT, tag + '.mid'))
def _q(v): v = np.array(v); return dict(med=round(float(np.median(v)), 3), p90=round(float(np.percentile(v, 90)), 3), max=round(float(v.max()), 3))
meas = {}
for nm_, rows in STAT2.items():
    a = np.array(rows); meas[nm_] = dict(notes=len(rows), delay_before=_q(np.abs(a[:, 0])), delay_after=_q(np.abs(a[:, 1])),
        level_spread_before=dict(sd=round(float(a[:, 2].std()), 1), p10_90=round(float(np.percentile(a[:, 2], 90) - np.percentile(a[:, 2], 10)), 1), range=round(float(a[:, 2].max() - a[:, 2].min()), 1)), level_spread_after=dict(sd=round(float(a[:, 3].std()), 1), p10_90=round(float(np.percentile(a[:, 3], 90) - np.percentile(a[:, 3], 10)), 1), range=round(float(a[:, 3].max() - a[:, 3].min()), 1)))
rep = {'meas': meas, 'full': tolufs(os.path.join(OUT, tag + '.mp3')), 'full_sec': round(len(full) / SR, 1), 'bpm': BPM, 'notes': {k: len(v) for k, v in EV.items()}}
print(tag, json.dumps(rep, ensure_ascii=False))
json.dump(rep, open(os.path.join(OUT, tag + '_report.json'), 'w'), ensure_ascii=False, indent=1)
