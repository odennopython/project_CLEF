#!/usr/bin/env python3
# sd_boss.py（音の担当 SD、docs/170 §24.2）：ボス戦の曲の 2 案。メインテーマ「旅立ちの風」の動機を短調・緊張の形にした。CAND=1|2、BPM（既定 184）
#   CAND=1 python3 -I tools/sd_boss.py <VSCO 2 CE（vsco-used）> <VSCO 2 CE（vsco-keys）> <VCSL> <出力の置き場>   CAND=1 は B minor の「影の行進」、CAND=2 は D minor・3-3-2 の「刃の拍」
#   形：前置き（初回だけ、2 小節の金管の打ち）＋ループ 48 小節：入り 4 → A 8 → A' 8 → B 8 → C（息継ぎ、半分の拍）8 → A'' 8 → 戻り 4
#   旋律は全部自作。参考の曲の旋律・和音の流れ・特徴的な音型は使わない（I–♭VII の行き来も使わない）。ギターの音・合成・有料の素材は使わない。
#   出す物：<出力>/boss<CAND>_<BPM>.mp3（前置き＋ループ 1 周＋継ぎ目を聞くための頭 8 小節）、.mid、_boss*_intro.wav・_boss*_loop.wav（入れる時用、docs には入れない）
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

# ── ボス戦の 2 案（旋律は自作。メインテーマの動機 a＝「D A D F# A」、b＝「G F# E D」を短調・緊張の形へ変えた。docs/170 §24.2）──
CAND = os.environ.get('CAND', '1')
CH.update({'F#m': ['F#', 'A', 'C#'], 'Am': ['A', 'C', 'E'], 'Gm': ['G', 'Bb', 'D']})
BPM = int(os.environ.get('BPM', '184')); BEAT = 60 / BPM; BAR = 4 * BEAT
RNG = np.random.default_rng(24 + int(CAND))
EV = {}
def add(inst, t, n, d, vel=2, amp=1.0, hum=True):
    mm = None if n is None else (m(n) if isinstance(n, str) else n)
    if hum: amp *= float(10 ** (RNG.normal(0, 1.2) / 20)); t += float(RNG.normal(0, 0.004)) if inst not in ('kick', 'snare', 'hat') else float(RNG.normal(0, 0.002))
    EV.setdefault(inst, []).append((max(0.0, t), None if mm is None else mm - OFF.get(inst, 12), d, vel, amp))
def T(bar, beat=0.0): return bar * BAR + beat * BEAT
def line(b0, seq, inst, octv=0, amp=1.0, vel=3, bars=None, only_long=False):
    t = 0.0
    for d, p in seq:
        bar = int(t // 4 + 1e-9)
        if p != 'r' and (bars is None or bars[0] <= bar < bars[1]) and not (only_long and d < 1):
            add(inst, T(b0) + t * BEAT, m(p) + 12 * octv, d * BEAT * (0.9 if d < 1 else 1.0), vel, amp)
        t += d
INST['tpt2'] = INST['tpt']; INST['timpR'] = INST['timpL'] = INST['timp']; INST['cbleg'] = INST['cbsus']; INST['celleg'] = INST['cello']
def chk(x, bars): assert abs(sum(d for d, p in x) - 4 * bars) < 1e-9, (sum(d for d, p in x), bars)
if CAND == '1':
    # 案 1「影の行進」（B minor＝主調 D の相対の短調）：a を短調にして、終わりの音を 6 度（G）へ上げてから 5 度（F#）へ落とす（ため息の形）。b「G F# E D」は形のまま短調の和音の上へ
    KEY = 'Bm'
    IN4 = ['Bm', 'Bm', 'G', 'F#']
    MA = [(1, 'B4'), (.5, 'F#4'), (.5, 'B4'), (1, 'D5'), (1, 'G5'),  (2, 'F#5'), (.5, 'E5'), (.5, 'F#5'), (1, 'D5'),
          (1, 'B4'), (.5, 'F#4'), (.5, 'B4'), (1, 'D5'), (1, 'B5'),  (3, 'A5'), (.5, 'G5'), (.5, 'E5'),
          (1, 'F#5'), (.5, 'D5'), (.5, 'B4'), (1, 'F#4'), (1, 'B4'),  (1.5, 'D5'), (.5, 'C#5'), (1, 'D5'), (1, 'F#5'),
          (1.5, 'G5'), (.5, 'F#5'), (1, 'E5'), (1, 'D5'),  (2, 'C#5'), (1, 'A#4'), (1, 'F#4')]
    MAP = [(1, 'B4'), (.5, 'F#4'), (.5, 'B4'), (1, 'D5'), (1, 'G5'),  (1.5, 'G5'), (.5, 'F#5'), (1, 'D5'), (1, 'B4'),
           (1, 'E5'), (.5, 'B4'), (.5, 'E5'), (1, 'G5'), (1, 'C6'),  (1, 'B5'), (2, 'A#5'), (1, 'F#5'),
           (1, 'D6'), (.5, 'C#6'), (.5, 'B5'), (1, 'F#5'), (1, 'D5'),  (1.5, 'G5'), (.5, 'A5'), (1, 'B5'), (1, 'D6'),
           (1.5, 'E6'), (.5, 'D6'), (1, 'C6'), (1, 'G5'),  (2, 'F#5'), (1, 'F5'), (1, 'C#5')]
    MB = [(1.5, 'G5'), (.5, 'F#5'), (1, 'E5'), (1, 'D5'),  (1.5, 'A5'), (.5, 'G5'), (1, 'F#5'), (1, 'E5'),
          (1.5, 'C#6'), (.5, 'B5'), (1, 'A5'), (1, 'F#5'),  (3, 'F#5'), (1, 'r'),
          (1, 'B4'), (.5, 'F#4'), (.5, 'B4'), (1, 'D5'), (1, 'G5'),  (1, 'C#5'), (.5, 'A4'), (.5, 'C#5'), (1, 'E5'), (1, 'A5'),
          (1, 'A#4'), (.5, 'F#4'), (.5, 'A#4'), (1, 'C#5'), (1, 'F#5'),  (2, 'A#5'), (1, 'C#6'), (1, 'r')]
    MC = [(2, 'E4'), (2, 'B3'),  (2, 'E4'), (2, 'G4'),  (4, 'F#4'),  (2, 'D4'), (2, 'B3'),  (2, 'G4'), (2, 'D4'),  (2, 'B4'), (2, 'A4'),  (4, 'A#4'),  (2, 'C#5'), (2, 'F#4')]
    MT = [(1, 'B4'), (.5, 'F#4'), (.5, 'B4'), (2, 'D5'),  (1, 'E5'), (1, 'G5'), (2, 'B5'),  (2, 'A#5'), (2, 'C#6'),  (3, 'F#5'), (1, 'r')]
    CHA = ['Bm', 'Bm', 'G', 'A', 'Bm', 'Bm', 'Em', 'F#']; CHAP = ['Bm', 'G', 'Em', 'F#', 'Bm', 'G', 'C', 'F#']
    CHB = ['G', 'A', 'F#m', 'Bm', 'G', 'A', 'F#', 'F#']; CHC = ['Em', 'Em', 'Bm', 'Bm', 'G', 'G', 'F#', 'F#']; CHT = ['G', 'Em', 'F#', 'F#']
    SYNC = False
else:
    # 案 2「刃の拍」（D minor＝主調 D の同主短調）：a を同主短調にして 3-3-2 の拍に乗せ（付点 4 分・付点 4 分・4 分）、頂の 5 度（A）を短 6 度（B♭）へ寄せる。b は終わりを導音（C#）にして属和音へ
    KEY = 'Dm'
    IN4 = ['Dm', 'Dm', 'Bb', 'A']
    MA = [(1.5, 'D5'), (1.5, 'A4'), (1, 'D5'),  (1.5, 'F5'), (1.5, 'A5'), (1, 'Bb5'),  (2, 'A5'), (1, 'G5'), (1, 'F5'),  (1.5, 'G5'), (.5, 'F5'), (1, 'E5'), (1, 'C#5'),
          (1.5, 'D5'), (1.5, 'A4'), (1, 'D5'),  (1.5, 'F5'), (1.5, 'A5'), (1, 'D6'),  (1.5, 'C6'), (.5, 'Bb5'), (1, 'A5'), (1, 'G5'),  (2, 'A5'), (1, 'E5'), (1, 'C#5')]
    MAP = MA
    MB = [(1.5, 'F5'), (1.5, 'D5'), (1, 'Bb4'),  (1.5, 'G5'), (1.5, 'E5'), (1, 'C5'),  (1.5, 'A5'), (1.5, 'E5'), (1, 'C5'),  (3, 'D5'), (1, 'r'),
          (1, 'D5'), (.5, 'F5'), (.5, 'Bb5'), (2, 'D6'),  (1, 'C6'), (.5, 'Bb5'), (.5, 'A5'), (2, 'G5'),  (1.5, 'G#5'), (1.5, 'B5'), (1, 'D6'),  (2, 'C#6'), (1, 'E5'), (1, 'A5')]
    MC = [(2, 'D4'), (2, 'A3'),  (2, 'D4'), (2, 'F4'),  (4, 'F4'),  (2, 'D4'), (2, 'Bb3'),  (2, 'G4'), (2, 'D4'),  (2, 'Bb4'), (2, 'A4'),  (2, 'C#5'), (2, 'E4'),  (4, 'A4')]
    MT = [(1.5, 'D5'), (1.5, 'A4'), (1, 'D5'),  (1.5, 'G5'), (1.5, 'Bb5'), (1, 'A5'),  (2, 'E5'), (2, 'C#5'),  (3, 'A4'), (1, 'r')]
    CHA = ['Dm', 'Dm', 'Bb', 'A', 'Dm', 'Dm', 'Gm', 'A']; CHAP = CHA
    CHB = ['Bb', 'C', 'Am', 'Dm', 'Bb', 'C', 'E', 'A']; CHC = ['Dm', 'Dm', 'Bb', 'Bb', 'Gm', 'Gm', 'A', 'A']; CHT = ['Bb', 'Gm', 'A', 'A']
    SYNC = True
for x, b in ((MA, 8), (MAP, 8), (MB, 8), (MC, 8), (MT, 4)): chk(x, b)
ACC = (0, 1.5, 3) if SYNC else (0, 2)   # 強い拍（案 2 は 3-3-2）
def drums(b, q=1.0, kind='full'):
    if kind == 'full':
        for k in range(8): add('hat', T(b, k * .5), None, BEAT * .3, 1, (0.42 if k % 2 == 0 else 0.26) * q)
        for k in ACC: add('kick', T(b, k), None, 1, 2, 0.9 * q)
        for k in (1, 3): add('snare', T(b, k), None, 1, 3, 0.85 * q)
        if not SYNC: add('kick', T(b, 3.5), None, 1, 1, 0.5 * q)
        if b % 2 == 1: add('snare', T(b, 3.75), None, 1, 1, 0.32 * q); add('snare', T(b, 2.75 if SYNC else 1.75), None, 1, 1, 0.28 * q)
    elif kind == 'half':
        add('kick', T(b), None, 1, 2, 0.7 * q); add('snare', T(b, 2), None, 1, 2, 0.55 * q)
        for k in range(4): add('hat', T(b, k), None, BEAT * .3, 1, 0.25 * q)
def fill(b, beat0=2, q=1.0):
    n = int((4 - beat0) * 4)
    for k in range(n): add('snare', T(b, beat0 + k * .25), None, 1, 2, (0.3 + 0.55 * k / max(1, n - 1)) * q)
def bass(b, ch, q=1.0):   # 低音：案 1 は 8 分のオクターブ、案 2 は 3-3-2 の頭を強く
    r = ch[0]
    for k in range(8):
        hi = 12 if (k % 2 == 1) else 0; acc = (k * .5) in ACC
        add('cbleg', T(b, k * .5), nn(r, 1) + (0 if SYNC else hi), BEAT * .5, 3, q * (1.0 if acc else 0.7))
        add('celleg', T(b, k * .5), nn(r, 2) + hi, BEAT * .5, 3 if acc else 2, q * (0.7 if acc else 0.5))
    for k in ACC: add('piano', T(b, k), nn(r, 2), BEAT * .9, 3, 0.55 * q); add('piano', T(b, k), nn(r, 3), BEAT * .9, 3, 0.45 * q)
def trem(b, ch, q=1.0):   # 弦の刻み（トレモロ）で和音を敷く：緊張の床
    add('vtrem', T(b), nn(ch[1], 5), BAR, 2, 0.45 * q); add('vtrem', T(b), nn(ch[2], 4) + (12 if ch[2] in ('C', 'C#', 'D', 'Db') else 0), BAR, 2, 0.4 * q)
    add('ctrem', T(b), nn(ch[0], 3), BAR, 2, 0.4 * q)
def stabs(b, ch, q=1.0):   # 金管の短い突き
    pos = ((1.5, 3) if SYNC else (1.5, 2.5))
    for k in pos:
        add('tptst', T(b, k), nn(ch[1], 5), .3 * BEAT, 3, 0.55 * q); add('hornst', T(b, k), nn(ch[2], 4), .3 * BEAT, 3, 0.6 * q); add('tbnst', T(b, k), nn(ch[0], 3), .3 * BEAT, 3, 0.6 * q)
def hit(b, ch, q=1.0, beats=2):
    for inst, x, o in (('tpt', 1, 5), ('tpt2', 2, 4), ('horn', 0, 4), ('tbn', 0, 3), ('tuba', 0, 2)): add(inst, T(b), nn(ch[x], o), beats * BEAT, 3, 0.8 * q)
# ── 前置き（初回だけ、2 小節）：金管の和音の打ち（主和音、もう一度）＋ティンパニのロール → ループの頭へ ──
I = CH[KEY]; V = CH['F#' if KEY == 'Bm' else 'A']
hit(0, I, 1.0, 1.5); add('crash', T(0), None, 2, 3, 1.0); add('timpR', T(0), None, 1, 3, 1.0)
add('timproll', T(0, 2), None, BAR * 0.5, 3, 0.8)
hit(1, V, 0.9, 1); add('timpL', T(1), None, 1, 3, 0.9); fill(1, 1, 1.0)
for k in (2, 2.5, 3, 3.5): add('timpR' if k % 1 == 0 else 'timpL', T(1, k), None, 1, 3, 0.6 + 0.1 * k)
INTRO = 2
L0 = INTRO
# ── ループ（48 小節）：入り 4 → A 8 → A' 8 → B 8 → C（息継ぎ、半分の拍）8 → A'' 8（全部）→ 戻り 4 ──
for i, c in enumerate(IN4):   # 入り：低音とティンパニから、3 小節目で刻み、4 小節目で詰める
    b = L0 + i; ch = CH[c]; bass(b, ch, 0.75 + 0.07 * i); drums(b, 0.65 + 0.08 * i)
    if i >= 2: trem(b, ch, 0.8); stabs(b, ch, 0.7)
    add('timpR', T(b), None, 1, 3, 0.7)
    if i == 3: fill(b, 2, 0.9)
LA = L0 + 4
for i, c in enumerate(CHA):
    b = LA + i; ch = CH[c]; bass(b, ch); drums(b); trem(b, ch, 0.8)
    if i % 2 == 1: stabs(b, ch, 0.8)
    if i == 0: add('crash', T(b), None, 2, 3, 0.9)
    if i == 7: fill(b, 2, 0.9)
if SYNC: line(LA, MA, 'tbn', 0, 0.9); line(LA, MA, 'horn', 0, 0.8); line(LA, MA, 'cello', 0, 0.5)   # 案 2：低い金管が歌う（暗い）
else: line(LA, MA, 'horn', 0, 1.0); line(LA, MA, 'tpt', 0, 0.55, only_long=True); line(LA, MA, 'violin', 0, 0.45)   # 案 1：ホルン＋ヴァイオリン
LAP = LA + 8
for i, c in enumerate(CHAP):
    b = LAP + i; ch = CH[c]; bass(b, ch, 1.05); drums(b, 1.05); trem(b, ch, 0.9); stabs(b, ch, 0.9)
    if i % 4 == 0: add('crash', T(b), None, 2, 2, 0.75)
    if i == 7: fill(b, 2, 1.0)
if SYNC: line(LAP, MAP, 'violin', 1, 1.0); line(LAP, MAP, 'violin', 0, 0.6); line(LAP, MAP, 'tpt', 0, 0.7, only_long=True); line(LAP, MAP, 'tbn', -1, 0.5, only_long=True)
else: line(LAP, MAP, 'tpt', 0, 1.0); line(LAP, MAP, 'violin', 1, 0.8); line(LAP, MAP, 'horn', -1, 0.6, only_long=True)
LB = LAP + 8
for i, c in enumerate(CHB):   # B：動機 b の上がり続け（列）、受け渡し
    b = LB + i; ch = CH[c]; bass(b, ch, 0.95); drums(b, 0.95); trem(b, ch, 0.85)
    if i in (3, 7): stabs(b, ch, 0.9)
    if i == 7: fill(b, 0, 1.0); add('timpR', T(b, 3), None, 1, 3, 0.9); add('timpL', T(b, 3.5), None, 1, 3, 1.0)
line(LB, MB, 'violin', 1, 0.9, bars=(0, 4)); line(LB, MB, 'violin', 0, 0.6, bars=(0, 4)); line(LB, MB, 'oboe' if False else 'clar', 0, 0.5, bars=(0, 4))
line(LB, MB, 'horn', 0, 1.0, bars=(4, 8)); line(LB, MB, 'tpt', 0, 0.7, bars=(4, 8)); line(LB, MB, 'tbn', -1, 0.5, bars=(4, 8), only_long=True)
LC = LB + 8
for i, c in enumerate(CHC):   # C：息継ぎ（半分の拍）。低い金管が動機 a を倍の長さで、弦のトレモロ、ティンパニ
    b = LC + i; ch = CH[c]; drums(b, 0.75, 'half'); trem(b, ch, 0.9 + 0.03 * i)
    add('cbleg', T(b), nn(ch[0], 1), BAR, 3, 0.7); add('celleg', T(b), nn(ch[0], 2), BAR, 2, 0.5)
    for k in (0, 1.5, 3) if SYNC else (0, 2): add('timpR' if k == 0 else 'timpL', T(b, k), None, 1, 2, 0.5 + 0.04 * i)
    if i == 7: fill(b, 0, 0.9); add('timproll', T(b, 2), None, 2 * BEAT, 3, 0.7)
line(LC, MC, 'horn', 0, 0.95); line(LC, MC, 'tbn', -1, 0.75)
LD = LC + 8
for i, c in enumerate(CHAP):   # A''：全部
    b = LD + i; ch = CH[c]; bass(b, ch, 1.1); drums(b, 1.1); trem(b, ch, 1.0); stabs(b, ch, 1.0)
    if i % 2 == 0: add('crash', T(b), None, 2, 3 if i == 0 else 2, 0.95 if i in (0, 4) else 0.6)
    if i == 7: fill(b, 2, 1.0)
line(LD, MAP, 'tpt', 0, 1.0); line(LD, MAP, 'violin', 1, 0.9); line(LD, MAP, 'horn', -1, 0.75); line(LD, MAP, 'tbn', -1, 0.5, only_long=True)
add('timpR', T(LD), None, 1, 3, 1.0); add('timpL', T(LD, .5), None, 1, 3, 0.8)
LT = LD + 8
for i, c in enumerate(CHT):   # 戻り：属和音でループの頭へ
    b = LT + i; ch = CH[c]; bass(b, ch, 0.85 - 0.03 * i); drums(b, 0.85 - 0.03 * i); trem(b, ch, 0.8)
    if i == 3: fill(b, 2, 0.8)
line(LT, MT, 'horn', 0, 0.95); line(LT, MT, 'violin', 0, 0.4)
LOOP_BARS = 48; LEND = L0 + LOOP_BARS
for i, c in enumerate(IN4 + CHA[:4]):   # 確かめ用の「もう一周の頭」
    b = LEND + i; ch = CH[c]
    if i < 4: bass(b, ch, 0.75 + 0.07 * i); drums(b, 0.65 + 0.08 * i); add('timpR', T(b), None, 1, 3, 0.7)
    else: bass(b, ch); drums(b); trem(b, ch, 0.8)
    if 2 <= i < 4: trem(b, ch, 0.8); stabs(b, ch, 0.7)
    if i == 3: fill(b, 2, 0.9)
line(LEND + 4, MA, 'tbn' if SYNC else 'horn', 0, 0.9, bars=(0, 4))
REL_DB.update({'tpt': 0, 'tpt2': -5, 'horn': -3, 'tbn': -4, 'tuba': -8, 'hornst': -9, 'tptst': -10, 'tbnst': -9, 'violin': -3, 'cello': -9, 'piano': -14, 'clar': -8, 'vtrem': -13, 'ctrem': -14,
               'cbleg': -5, 'celleg': -8, 'snare': -5, 'kick': -5, 'hat': -17, 'crash': -10, 'timpR': -7, 'timpL': -7, 'timproll': -10})
HP = {'piano': 60, 'violin': 120, 'vtrem': 150, 'horn': 90, 'tbn': 60}
TOTAL_BARS = LEND + 8
n = int((TOTAL_BARS * BAR + 4) * SR); mix = np.zeros((n, 2)); sends = np.zeros((n, 2)); ref = None
n2.update(BPM=BPM, BEAT=BEAT, BAR=BAR, TOTAL=TOTAL_BARS * BAR + 6)
for name in ['tpt'] + [k for k in EV if k != 'tpt']:
    y = n2['render'](EV[name], INST[name], pan=PAN.get(name, 0), rel=RELS.get(name, .12), name=name)[:n]
    tier = TIER.get(name, 1); er = [(), ((0.011, 0.32), (0.019, 0.22)), ((0.023, 0.4), (0.037, 0.3))][tier]; lp = [None, 10000, 7000][tier]
    if lp: y = sosfilt(butter(2, lp / (SR / 2), 'lowpass', output='sos'), y, axis=0)
    if name in HP: y = sosfilt(butter(2, HP[name] / (SR / 2), 'highpass', output='sos'), y, axis=0)
    for d, a in er: k = int(d * SR); y[k:] += y[:-k] * a
    rm = np.sqrt(np.mean(y[np.abs(y).max(1) > 1e-4] ** 2) + 1e-12)
    if ref is None: ref = rm
    y = y * (ref * 10 ** (REL_DB.get(name, -10) / 20) / rm); mm = min(n, len(y)); mix[:mm] += y[:mm]
    pre = int([0, 0.012, 0.025][tier] * SR); sends[pre:mm] += y[:mm - pre] * [0.10, 0.20, 0.32][tier]
mix += np.stack([fftconvolve(sends[:, ch], ir[:, ch % ir.shape[1]])[:n] for ch in range(2)], 1) * 0.35   # 残響は 1 つ（同じ路地の応答、奥行き 3 段の送り）
tag = 'boss%s_%d' % (CAND, BPM)
a0, a1, a2 = int(round(INTRO * BAR * SR)), int(round(LEND * BAR * SR)), int(round(TOTAL_BARS * BAR * SR))
full = mix[:a2 + int(1.5 * SR)].copy(); k = int(2.0 * SR); full[-k:] *= np.linspace(1, 0, k)[:, None] ** 2
# ループ部：頭の 3 秒は「もう一周の頭」（＝前の周の尾が乗っている所）から取り、3 秒の所で 1 周目へ 60ms で重ねて渡す。末尾 → 頭は元の続きそのままなので途切れない
h = int(3 * SR); xf = int(0.06 * SR); loop = mix[a0:a1].copy(); head = mix[a1:a1 + h + xf].copy()
loop[:h] = head[:h]; w = np.linspace(0, 1, xf)[:, None]; loop[h:h + xf] = head[h:h + xf] * (1 - w) + mix[a0 + h:a0 + h + xf] * w
intro = mix[:a0 + h + xf].copy()   # 前置きは、1 周目の頭 3.06 秒までを含める（遊びでは、前置きの後にループのファイルの 3.06 秒の所から続ける＝ MUSIC の introSkip）
print('introSkip', round((h + xf) / SR, 4))
def enc(y, dst, tgt=-16.0, fmt='mp3', gain=None):   # gain＝(g, dB) を渡すと、その倍で書く（前置きをループと同じ倍にする）
    tmp = os.path.join(OUT, '_t.wav'); g = gain[0] if gain else 0.6 / np.abs(y).max(); wavw(tmp, y * g); I0, _ = tolufs(tmp); db = gain[1] if gain else tgt - I0
    enc.last = (g, db)
    args = ['-af', 'volume=%.2fdB,alimiter=limit=0.82:attack=1:release=60:level=false:latency=1' % db, '-ar', str(SR)] + (['-c:a', 'libmp3lame', '-b:a', '192k'] if fmt == 'mp3' else [])
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp] + args + [dst], check=True); os.remove(tmp)
enc(full, os.path.join(OUT, tag + '.mp3'))
enc(loop, os.path.join(OUT, '_%s_loop.wav' % tag), fmt='wav'); enc(intro, os.path.join(OUT, '_%s_intro.wav' % tag), fmt='wav', gain=enc.last)   # 入れる時用（docs には入れない）
import mido
mf = mido.MidiFile(ticks_per_beat=480)
for nm, ev in EV.items():
    tr = mido.MidiTrack(); mf.tracks.append(tr); tr.append(mido.MetaMessage('track_name', name=nm)); tr.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(BPM)))
    ms = sorted([(t, 'note_on', (mm + OFF.get(nm, 12)) if mm is not None else 36, int(min(127, 30 + 25 * v * a))) for t, mm, d, v, a in ev] + [(t + d, 'note_off', (mm + OFF.get(nm, 12)) if mm is not None else 36, 0) for t, mm, d, v, a in ev], key=lambda x: (x[0], x[1] == 'note_on')); last = 0
    for t, kk, mm, v in ms: tick = int(round(t / BEAT * 480)); tr.append(mido.Message(kk, note=mm, velocity=v, time=tick - last)); last = tick
mf.save(os.path.join(OUT, tag + '.mid'))
rep = {'full': tolufs(os.path.join(OUT, tag + '.mp3')), 'full_sec': round(len(full) / SR, 1), 'intro_sec': round(INTRO * BAR, 2), 'loop_sec': round(LOOP_BARS * BAR, 2), 'loop_bars': LOOP_BARS, 'notes': {k: len(v) for k, v in EV.items()}}
print(tag, json.dumps(rep, ensure_ascii=False))
json.dump(rep, open(os.path.join(OUT, tag + '_report.json'), 'w'), ensure_ascii=False, indent=1)
