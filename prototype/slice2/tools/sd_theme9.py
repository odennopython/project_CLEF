#!/usr/bin/env python3
# sd_theme9.py（音の担当 SD、docs/184 §5・docs/170 §25）：メインテーマ「旅立ちの風」（theme8_altB＝今の既定 theme_b）を、研究の設計の決まり 1〜5・9・16・18 で直した版。旋律・和声・形・乱数の種は theme8_altB のまま
#   python3 -I tools/sd_theme9.py <VSCO 2 CE（vsco-used）> <VSCO 2 CE（vsco-keys）> <VCSL> <出力の置き場>
#   直した所：(1・2) 弦・木管・金管の短い音は標本の頭の膨らみを切って鳴らし、長い音は頭の遅れを上限なしで前へ出す (3) 標本ごとの大きさを揃える (4・5) 刻みの役をヴィオラ 1 つに（ピアノの和音を外す）
#   (9) 区間の大きさ（B を下げ A' を上げる）、旋律の金管にも句の強弱の線 (16) 戻りの末尾のスネアの詰めを外す (18) 低音を上げる
#   出す物：<出力>/theme9.mp3・theme9.mid・_theme9_loop.wav・_theme9_intro.wav・theme9_report.json（直す前と後の「頭の遅れ・音ごとの大きさの差」）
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

# ── 旋律（自作）。核の 2 小節の動機：a＝「D A D F# A」（1 → 5 下 → 1 → 3 → 5 の上り）、b＝「G F# E D」（4 から順に下る）──
A1 = [(1, 'D5'), (.5, 'A4'), (.5, 'D5'), (1, 'F#5'), (1, 'A5'),  (1.5, 'G5'), (.5, 'F#5'), (1, 'E5'), (1, 'D5'),        # a b
      (1, 'D5'), (.5, 'A4'), (.5, 'D5'), (1, 'F#5'), (1, 'B5'),  (3, 'A5'), (.5, 'F#5'), (.5, 'G5'),                     # a'（6 度へ伸ばす）
      (1, 'A5'), (.5, 'F#5'), (.5, 'D5'), (1, 'B4'), (1, 'D5'),  (1.5, 'G5'), (.5, 'F#5'), (1, 'E5'), (1, 'B4'),         # a の反行（下り）b
      (1, 'E5'), (.5, 'F#5'), (.5, 'G5'), (1, 'B5'), (1, 'A5'),  (3, 'E5'), (1, 'A4')]                                    # 上りの順次 → 半終止
A2 = [(1, 'D5'), (.5, 'A4'), (.5, 'D5'), (1, 'F#5'), (1, 'A5'),  (1.5, 'G5'), (.5, 'F#5'), (1, 'E5'), (1, 'D5'),
      (1, 'F#5'), (.5, 'G5'), (.5, 'A5'), (1, 'B5'), (1, 'A5'),  (2, 'F#5'), (1, 'D5'), (1, 'F#5'),                     # 後半は答え（違う旋律）
      (1.5, 'G5'), (.5, 'A5'), (1, 'B5'), (1, 'G5'),  (1, 'E5'), (.5, 'F#5'), (.5, 'G5'), (1, 'A5'), (1, 'C#5'),
      (3, 'D5'), (1, 'r'),  (4, 'r')]                                                                                     # 主音で閉じ、1 小節はホルンの合いの手
B1 = [(1, 'B4'), (.5, 'F#4'), (.5, 'B4'), (1, 'D5'), (1, 'F#5'),  (1.5, 'E5'), (.5, 'D5'), (1, 'C#5'), (1, 'B4'),      # 動機 a・b を短調で
      (1, 'G4'), (.5, 'B4'), (.5, 'E5'), (1, 'G5'), (1, 'F#5'),  (3, 'F#5'), (1, 'A#4'),
      (1, 'B4'), (.5, 'F#4'), (.5, 'B4'), (1, 'D5'), (1, 'G5'),  (1.5, 'F#5'), (.5, 'E5'), (1, 'D5'), (1, 'B4'),
      (1, 'E5'), (1, 'G5'), (1, 'B5'), (1, 'A5'),  (2, 'F#5'), (1, 'A5'), (1, 'B5')]                                     # 最後は E major への上り
AP = [(1, 'E5'), (.5, 'B4'), (.5, 'E5'), (1, 'G#5'), (1, 'B5'),  (1.5, 'A5'), (.5, 'G#5'), (1, 'F#5'), (1, 'E5'),      # A'：1 音上（E major）
      (1, 'G#5'), (.5, 'A5'), (.5, 'B5'), (1, 'C#6'), (1, 'E6'),  (2, 'E6'), (1, 'C#6'), (1, 'B5'),                      # 頂点（E6）
      (1.5, 'A5'), (.5, 'B5'), (1, 'C#6'), (1, 'A5'),  (1, 'F#5'), (.5, 'G#5'), (.5, 'A5'), (1, 'B5'), (1, 'D#6'),
      (2, 'E6'), (1, 'B5'), (1, 'G#5'),  (4, 'E5')]
TU = [(1, 'D5'), (.5, 'A4'), (.5, 'D5'), (2, 'F#5'),  (1, 'E5'), (1, 'C#5'), (2, 'A4'),  (1, 'B4'), (.5, 'F#4'), (.5, 'B4'), (2, 'D5'),  (3, 'C#5'), (1, 'r')]
for x in (A1, A2, B1, AP): assert abs(sum(d for d, p in x) - 32) < 1e-9
assert abs(sum(d for d, p in TU) - 16) < 1e-9
CHD = {'A1': ['D', 'G', 'D', 'A', 'Bm', 'G', 'Em', 'A'], 'A2': ['D', 'G', 'D', 'Bm', 'G', 'A', 'D', 'D'], 'B1': ['Bm', 'G', 'Em', 'F#', 'Bm', 'G', 'Em', 'B'],
       'AP': ['E', 'A', 'E', 'C#m', 'A', 'B', 'E', 'E'], 'TU': ['G', 'A', 'Bm', 'A'], 'GR': ['D', 'D', 'G', 'A']}
CH.update({'F#m': ['F#', 'A', 'C#']})
ALT = True   # theme8_altB を元にする（B 部をホルンが歌い、ドラムは止めずに軽く）
BPM = 152; BEAT = 60 / BPM; BAR = 4 * BEAT
RNG = np.random.default_rng(16)
EV = {}
SECDB = os.environ.get('SECDB', '-1.5,0,-3.5,2.5,-1.5')   # 行進・A・B・A'・戻り（dB）。決まり 9：B は A より 3dB 以上下、A' は 2dB 以上上（書き出しの区間の大きさで確かめる）
_sd = [float(x) for x in SECDB.split(',')]
def SECG(t):
    b = t / BAR
    if b < 4: return 1.0                     # 前置き
    k = (b - 4) % 40                         # ループの中の小節（もう一周の頭も同じ）
    db = _sd[0] if k < 4 else _sd[1] if k < 20 else _sd[2] if k < 28 else _sd[3] if k < 36 else _sd[4]
    return 10 ** (db / 20)
VTOP = 86 + 3   # ヴァイオリン群の標本の一番高い録音（名 D5＝鳴る高さ D6＝86）＋3 半音
def add(inst, t, n, d, vel=2, amp=1.0, hum=True):
    mm = None if n is None else (m(n) if isinstance(n, str) else n)
    amp *= SECG(t)
    if inst == 'violin' and mm is not None and mm > VTOP: inst = 'flute'; amp *= 0.8   # 決まり 20：録音の範囲を 3 半音より上へ引き上げない（旋律の上のオクターブの重ねの高い所は笛へ）
    if hum: amp *= float(10 ** (RNG.normal(0, 1.2) / 20)); t += float(RNG.normal(0, 0.004)) if inst not in ('kick', 'snare', 'hat') else float(RNG.normal(0, 0.002))   # 人の揺らぎ（±1.2dB・±4ms。拍は崩さない）
    EV.setdefault(inst, []).append((max(0.0, t), None if mm is None else mm - OFF.get(inst, 12), d, vel, amp))
def T(bar, beat=0.0): return bar * BAR + beat * BEAT
def line(b0, seq, inst, octv=0, amp=1.0, vel=3, bars=None, only_long=False):
    t = 0.0
    for d, p in seq:
        bar = int(t // 4 + 1e-9)
        if p != 'r' and (bars is None or bars[0] <= bar < bars[1]) and not (only_long and d < 1):
            add(inst, T(b0) + t * BEAT, m(p) + 12 * octv, d * BEAT * (0.9 if d < 1 else 1.0), vel, amp)
        t += d
def drums(b, kind, q=1.0):
    if kind == 'march':
        for k in range(8): add('hat', T(b, k * .5), None, BEAT * .3, 1, (0.45 if k % 2 == 0 else 0.28) * q)
        for k in (0, 2): add('kick', T(b, k), None, 1, 2, 0.9 * q)
        for k in (1, 3): add('snare', T(b, k), None, 1, 3, 0.9 * q)
        if b % 2 == 1: add('snare', T(b, 3.75), None, 1, 1, 0.35 * q); add('snare', T(b, 1.75), None, 1, 1, 0.3 * q)
    elif kind == 'half':
        add('kick', T(b), None, 1, 2, 0.7 * q); add('snare', T(b, 2), None, 1, 2, 0.6 * q)
        for k in range(4): add('hat', T(b, k), None, BEAT * .3, 1, 0.3 * q)
def bass(b, ch, q=1.0, pat=(0, 12, 0, 12, 7, 12, 0, 12)):
    r = ch[0]
    for k in range(8): add('cbleg', T(b, k * .5), nn(r, 1) + pat[k], BEAT * .5, 3, q * (1.0 if k % 2 == 0 else 0.82))
    for k in range(8): add('celleg', T(b, k * .5), nn(r, 2) + pat[k], BEAT * .5, 3 if k % 2 == 0 else 2, q * (0.7 if k % 2 == 0 else 0.55))
def comp(b, ch, q=1.0):   # 刻み：ヴィオラとヴァイオリン 2 の 8 分（短い弓）＋ピアノの 4 分（弱く）
    for k in range(8): add('viola', T(b, k * .5), nn(ch[[1, 2, 1, 2][k % 4]], 4), BEAT * .4, 2, (0.45 if k % 2 == 0 else 0.3) * q)
    # ピアノの 4 分の和音は外した（決まり 4・5：同じ音域で刻みの役が 2 つ重なっていた。docs/184 §3.3）
def answer(b, ch, q=1.0):   # ホルンの合いの手（中声部、3 拍目から 3 音）
    for j, k in enumerate((2, 2.5, 3)): add('hornst' if j < 2 else 'horn', T(b, k), nn(ch[[0, 1, 2][j]], 4), .3 * BEAT if j < 2 else BEAT, 3, 0.6 * q)
def chord_hit(t, ch, amp=1.0):
    for i, (inst, o) in enumerate((('tpt', 5), ('tpt2', 5), ('horn', 4), ('tbn', 3))):
        x = ch[[0, 2, 1, 0][i]]; add(inst, t, nn(x, o) - (12 if inst.startswith('tpt') and x in ('A', 'B') else 0) + (12 if inst == 'tpt' and i == 0 and x in ('A', 'B') else 0), 2 * BEAT, 3, amp * 0.8)
INST['tpt2'] = INST['tpt']; INST['timpR'] = INST['timpL'] = INST['timp']; INST['cbleg'] = INST['cbsus']; INST['celleg'] = INST['cello']
# ── イントロ（初回だけ、4 小節）：4 声のファンファーレ（トランペット 2・ホルン・トロンボーン）。動機 a を引き伸ばして、主和音へ ──
FAN = [(1.5, 'D5'), (.5, 'A4'), (1, 'D5'), (1, 'F#5'),  (4, 'A5'),  (1.5, 'G5'), (.5, 'F#5'), (1, 'E5'), (1, 'G5'),  (3, 'A5'), (1, 'r')]
line(0, FAN, 'tpt', 0, 1.0); line(0, [(d, p if p == 'r' else (lambda q: q)(p)) for d, p in FAN], 'tpt2', 0, 0.0)
harm = {0: 'D', 1: 'D', 2: 'G', 3: 'A'}
for b, c in harm.items():
    ch = CH[c]; add('tpt2', T(b), nn(ch[2], 4) + (12 if ch[2] not in ('A', 'B') else 0), 4 * BEAT if b != 3 else 3 * BEAT, 3, 0.7); add('horn', T(b), nn(ch[1], 4), 4 * BEAT if b != 3 else 3 * BEAT, 3, 0.75); add('tbn', T(b), nn(ch[0], 3), 4 * BEAT if b != 3 else 3 * BEAT, 3, 0.75)
    add('cbleg', T(b), nn(ch[0], 1), 4 * BEAT, 3, 0.7); add('celleg', T(b), nn(ch[0], 2), 4 * BEAT, 3, 0.6)
add('crash', T(0), None, 2, 3, 1.0); add('timproll', T(0), None, BAR, 3, 0.7); add('glock', T(1), nn('A', 6), 1, 2, 0.5); add('glock', T(1, .5), nn('D', 7), 1, 2, 0.45)
for k in range(16): add('sroll' if False else 'snare', T(2, k * .25), None, 1, 1, 0.22 + 0.025 * k)
for k in range(12): add('snare', T(3, k * .25), None, 1, 2, 0.5 + 0.04 * k)
add('timpR', T(3, 3), None, 1, 3, 0.9); add('timpL', T(3, 3.5), None, 1, 3, 1.0)
INTRO = 4
# ── ループ部（40 小節）：行進 4 → A 16（前楽節＋後楽節）→ B 8（相対の短調へ落とす）→ A' 8（1 音上の E major、全員、頂点）→ 戻り 4（D へ）──
L0 = INTRO
for i, c in enumerate(CHD['GR']):   # 行進：低音から、2 小節目で刻み、4 小節目にスネアの打ち込みとホルンの呼び
    b = L0 + i; ch = CH[c]; bass(b, ch, 0.8 + 0.05 * i); drums(b, 'march', 0.7 + 0.08 * i)
    if i >= 1: comp(b, ch, 0.7)
    if i == 3:
        for k in range(8): add('snare', T(b, 2 + k * .25), None, 1, 2, 0.35 + 0.07 * k)
        answer(b, ch, 0.9)
LA = L0 + 4
for i in range(16):
    b = LA + i; c = (CHD['A1'] + CHD['A2'])[i]; ch = CH[c]
    bass(b, ch); drums(b, 'march'); comp(b, ch)
    if i % 4 == 0: add('crash', T(b), None, 2, 2, 0.65 if i % 8 else 0.85)
    if i in (3, 7, 11, 15): answer(b, ch)
    if i == 15:
        for k in range(8): add('snare', T(b, 2 + k * .25), None, 1, 2, 0.35 + 0.07 * k)
line(LA, A1, 'tpt', 0, 1.0); line(LA, A1, 'horn', -1, 0.5, only_long=True); line(LA, A1, 'flute', 1, 0.35, bars=(4, 8))   # 前楽節：トランペット（後半に笛が 1 オクターブ上で重なる）
line(LA + 8, A2, 'violin', 1, 1.0); line(LA + 8, A2, 'violin', 0, 0.6); line(LA + 8, A2, 'clar', 0, 0.4)                # 後楽節：ヴァイオリン（受け渡し）＋クラリネット
for i, c in enumerate(CHD['A2']):   # 後楽節の対旋律：ホルンの長い音（3 度・5 度を行き来）
    ch = CH[c]; add('horn', T(LA + 8 + i), nn(ch[1], 4), 2 * BEAT, 2, 0.45); add('horn', T(LA + 8 + i, 2), nn(ch[2], 4) - (12 if ch[2] in ('A', 'B') else 0), 2 * BEAT, 2, 0.4)
add('glock', T(LA + 14), nn('D', 6), 1, 2, 0.35)
LB = LA + 16
for i, c in enumerate(CHD['B1']):   # B：相対の短調（Bm）へ落とす
    b = LB + i; ch = CH[c]
    if ALT: drums(b, 'march', 0.6); bass(b, ch, 0.8)
    else: drums(b, 'half', 0.8); bass(b, ch, 0.65, pat=(0, 0, 12, 0, 0, 0, 12, 0))
    add('violin', T(b), nn(ch[2], 4) + 12, BAR, 1, 0.35); add('viola', T(b), nn(ch[1], 4), BAR, 1, 0.3)
    if i == 7:
        for k in range(16): add('snare', T(b, k * .25), None, 1, 1 + (k > 8), 0.2 + 0.04 * k)
        add('timpR', T(b, 3), None, 1, 3, 0.8); add('timpL', T(b, 3.5), None, 1, 3, 0.9)
if ALT: line(LB, B1, 'horn', 0, 1.0); line(LB, B1, 'tbn', -1, 0.5, only_long=True)
else: line(LB, B1, 'flute', 0, 0.9); line(LB, B1, 'clar', -1, 0.7)
LP = LB + 8
for i, c in enumerate(CHD['AP']):   # A'：E major、全員。トランペットは 1 オクターブ下、ヴァイオリンとピッコロが頂点
    b = LP + i; ch = CH[c]; bass(b, ch, 1.05); drums(b, 'march', 1.05); comp(b, ch, 1.05)
    if i % 2 == 0: add('crash', T(b), None, 2, 3 if i == 0 else 2, 0.95 if i in (0, 4) else 0.6)
    for k in (2.5, 3.5): add('hornst', T(b, k), nn(ch[1], 4), .25, 3, 0.55)
    if i in (2, 3): add('glock', T(b), nn(ch[0], 6), 1, 2, 0.4)
line(LP, AP, 'violin', 1, 1.0); line(LP, AP, 'violin', 0, 0.7); line(LP, AP, 'tpt', -1 + 1, 0.85, bars=(0, 2)); line(LP, AP, 'tpt', -1, 0.85, bars=(2, 8)); line(LP, AP, 'picc', 1, 0.3, bars=(2, 7)); line(LP, AP, 'horn', -1, 0.6, only_long=True)
add('timpR', T(LP), None, 1, 3, 1.0); add('timpL', T(LP, .5), None, 1, 3, 0.8)
LT = LP + 8
for i, c in enumerate(CHD['TU']):   # 戻り（D へ）：ホルンが動機 a を呼び、4 小節目の A（属和音）からループの頭（D）へ
    b = LT + i; ch = CH[c]; bass(b, ch, 0.8 - 0.03 * i); drums(b, 'march', 0.8 - 0.03 * i); comp(b, ch, 0.7)
    # 末尾のスネアの詰めは外した（決まり 16：毎周同じ所で鳴るフィル。戻りは属和音とホルンの呼びで作る）
line(LT, TU, 'horn', 0, 0.9); line(LT, TU, 'clar', 0, 0.4)
LOOP_BARS = 40; LEND = L0 + LOOP_BARS
# 確かめ用の「もう一周の頭」（継ぎ目を聞くため、出力の full にだけ）：行進 4 ＋ A の 4 小節
for i, c in enumerate(CHD['GR'] + CHD['A1'][:4]):
    b = LEND + i; ch = CH[c]; bass(b, ch, 0.8 + 0.05 * min(i, 3)); drums(b, 'march', 0.7 + 0.08 * min(i, 3)); comp(b, ch, 0.7 if i else 0.0)
line(LEND + 4, A1, 'tpt', 0, 1.0, bars=(0, 4))
REL_DB.update({'tpt': 0, 'tpt2': -5, 'horn': -4, 'tbn': -6, 'hornst': -9, 'violin': -2, 'viola': float(os.environ.get('VADB', '-13.5')), 'cello': -9, 'piano': -13, 'flute': -6, 'clar': -8, 'picc': -9, 'glock': -14,
               'cbleg': float(os.environ.get('CBDB', '0.5')), 'celleg': -7, 'snare': -5, 'kick': -4, 'hat': -17, 'crash': -10, 'timpR': -8, 'timpL': -8, 'timproll': -10})
HP = {'piano': 180, 'viola': 150, 'violin': 120, 'horn': 90, 'tbn': 60}   # 帯域の整理：伴奏の低い所を切り、金管が埋もれないように
TOTAL_BARS = LEND + 8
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
def ref_of(name, inst, f):   # 揃える先＝その楽器の同じ強さの段（v1・v2・v3）の標本の大きさの中央。段の差は 1 段 3dB に揃える（録音のままだと 15〜20dB 違い、強拍と弱拍で大きさが跳ねていた）
    if name not in REF:
        WIN[name] = float(np.clip(np.median([d for _t, _n, d, _v, _a in EV[name]]), 0.15, 0.6)); byv = {}
        for _m, v, ff in inst.map: byv.setdefault(v, []).append(tinfo(inst, ff, name)['lev'])
        vmax = max(byv); REF[name] = {v: float(np.median(L)) for v, L in byv.items()}; REF[name]['vmax'] = vmax; REF[name]['top'] = REF[name][vmax]
        REF[name]['vof'] = {ff: v for _m, v, ff in inst.map}
    R_ = REF[name]; v = R_['vof'][f]
    return R_['top'] * 10 ** (-3 * (R_['vmax'] - v) / 20), R_[v]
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
            tgt, _lr = ref_of(name, inst, f); ti = tinfo(inst, f, name); g = float(tgt / ti['lev']); amp *= g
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
for name in ['tpt'] + [k for k in EV if k != 'tpt']:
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
tag = os.environ.get('TAG', 'theme9')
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
def _q(v): v = np.array(v); return dict(med=round(float(np.median(v)), 3), p90=round(float(np.percentile(v, 90)), 3), max=round(float(v.max()), 3))
meas = {}
for nm_, rows in STAT2.items():
    a = np.array(rows); meas[nm_] = dict(notes=len(rows), delay_before=_q(np.abs(a[:, 0])), delay_after=_q(np.abs(a[:, 1])),
        level_spread_before=dict(sd=round(float(a[:, 2].std()), 1), p10_90=round(float(np.percentile(a[:, 2], 90) - np.percentile(a[:, 2], 10)), 1), range=round(float(a[:, 2].max() - a[:, 2].min()), 1)), level_spread_after=dict(sd=round(float(a[:, 3].std()), 1), p10_90=round(float(np.percentile(a[:, 3], 90) - np.percentile(a[:, 3], 10)), 1), range=round(float(a[:, 3].max() - a[:, 3].min()), 1)))
rep = {'meas': meas, 'secdb': SECDB, 'full': tolufs(os.path.join(OUT, tag + '.mp3')), 'full_sec': round(len(full) / SR, 1), 'intro_sec': round(INTRO * BAR, 2), 'loop_sec': round(LOOP_BARS * BAR, 2), 'loop_bars': LOOP_BARS, 'notes': {k: len(v) for k, v in EV.items()}}
print(tag, json.dumps(rep, ensure_ascii=False))
json.dump(rep, open(os.path.join(OUT, tag + '_report.json'), 'w'), ensure_ascii=False, indent=1)
