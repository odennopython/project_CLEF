#!/usr/bin/env python3
# sd_boss4.py（音の担当 SD、docs/170 §29）：ボス戦の案 1（boss1r_184）を「もう少しスタイリッシュに」（オーナー 2026-12-17）。旋律・形・調・184 は案 1 のまま、鳴らし方と刻みだけを替えた 3 本。STYLE=A|B|C（0＝元の案 1）、INTRO4=1 で前置き 4 小節
#   python3 -I tools/sd_boss4.py <VSCO 2 CE（vsco-used）> <VSCO 2 CE（vsco-keys）> <VCSL> <出力の置き場>
#   A 切れ：旋律を短く切る・金管の短い打ちを裏拍に・弦の 16 分の刻み（持続の標本の頭だけを短く。跳ねる奏法の標本は使わない）・低音はオクターブの跳ね・持続音を減らす
#   B 粋：太鼓の手数を整理（ハイハットの強弱と開き・スネアのゴースト）・低音は経過音で動く線・7th／9th／sus を要所だけ・頂点の前に 1 拍の空白　C 疾さ：A と B の中庸。鳴らし方は決まり 1〜3（sd_boss3.py と同じ）
#   出す物：<出力>/boss1<STYLE>[_i4]_184.mp3・.mid・_report.json、_*_loop.wav・_*_intro.wav（入れる時用、docs には入れない）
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

# ── ボス戦の 2 案（研究の後の作、docs/184 §4 の決まりで作る。docs/170 §27）──
# 旋律は全部自作。芯はメインテーマ（theme_b）の動機 a＝「1 → 下の 5 → 1 → 3 → 5」の上り、b＝「4 3 2 1」の順次の下り。参考の曲の旋律・和音の流れ・特徴的な音型は使わない。
# 案 1：B minor（主調 D の相対の短調）・まっすぐの 8 分。案 2：D minor（同主短調）・16 分の 3-3-2 で動機の頭を食う
CAND = '1'   # 案 1 だけ
STYLE = os.environ.get('STYLE', 'C'); I4 = os.environ.get('INTRO4') == '1'
CH.update({'F#m': ['F#', 'A', 'C#'], 'Am': ['A', 'C', 'E'], 'Gm': ['G', 'Bb', 'D'], 'Eb': ['Eb', 'G', 'Bb'], 'C': ['C', 'E', 'G']})
BPM = int(os.environ.get('BPM', '184')); BEAT = 60 / BPM; BAR = 4 * BEAT   # 決まり 12：戦闘の中央 184
RNG = np.random.default_rng(300 + int(CAND))
EV = {}
INTRO = 4 if I4 else 9   # 決まり 13：戦闘の前置きは 9〜10 小節が目安（本家の 11 曲中 9 曲が 10 小節、最短 9）
SEC = [('In', 4, -1.5), ('A1', 8, 0.0), ('A2', 8, 0.0), ('B', 8, float(os.environ.get('BDB', '-4'))), ('C', 8, float(os.environ.get('CDB', '2.5'))), ('R', 4, -1.5)]   # 決まり 9：B は A より 3dB 以上下げ、C（頂点）は 2dB 以上上げる
LOOP_BARS = sum(s[1] for s in SEC)
SECSTART = {}; _b = 0
for nm_, ln_, db_ in SEC: SECSTART[nm_] = _b; _b += ln_
def SECG(t):
    b = t / BAR
    if b < INTRO: return 1.0
    k = (b - INTRO) % LOOP_BARS
    for nm_, ln_, db_ in SEC:
        if k < SECSTART[nm_] + ln_: return 10 ** (db_ / 20)
    return 1.0
# 決まり 20：標本の録音の範囲（鳴る高さ）＋3 半音の外へ引き延ばさない。外れたら止める（ヴァイオリンの上だけは笛へ移す）
RANGE = {'tpt': (53 - 3, 84 + 3), 'horn': (33 - 3, 77 + 3), 'violin': (55 - 3, 86 + 3), 'viola': (47 - 3, 86 + 3), 'clar': (50 - 3, 90 + 3), 'tbn': (34 - 3, 63 + 3), 'flute': (60 - 3, 96 + 3),
         'cbleg': (30 - 3, 59 + 3), 'celleg': (35 - 3, 77 + 3), 'vtrem': (55 - 3, 98), 'ctrem': (36 - 3, 79), 'tptst': (53 - 3, 84 + 3), 'hornst': (33 - 3, 77 + 3), 'tbnst': (34 - 3, 63 + 3)}
LIM = [None]   # この時刻（秒）より後の音は置かない（「もう一周の頭」を作る時）
BRK = []   # 頂点の前の 1 拍の空白（B・C）：(始め, 終わり) 秒。この間に始まる音は置かず、またぐ音はその手前で切る
def add(inst, t, n, d, vel=2, amp=1.0, hum=True):
    if LIM[0] is not None and t >= LIM[0] - 1e-6: return False
    for w0, w1 in BRK:
        if w0 - 1e-6 <= t < w1 - 1e-6: return False
        if t < w0 and t + d > w0 and inst not in ('crash', 'timproll'): d = max(0.02, w0 - t - 0.01)
    mm = None if n is None else (m(n) if isinstance(n, str) else n)
    amp *= SECG(t)
    if inst == 'violin' and mm is not None and mm > RANGE['violin'][1]: inst = 'flute'; amp *= 0.8
    if mm is not None and inst in RANGE: assert RANGE[inst][0] <= mm <= RANGE[inst][1], (inst, mm, t / BAR)
    if hum: amp *= float(10 ** (RNG.normal(0, 1.2) / 20)); t += float(RNG.normal(0, 0.004)) if inst not in ('kick', 'snare', 'hat') else float(RNG.normal(0, 0.002))
    EV.setdefault(inst, []).append((max(0.0, t), None if mm is None else mm - OFF.get(inst, 12), d, vel, amp)); return True
def T(bar, beat=0.0): return bar * BAR + beat * BEAT
LEAD = []   # 旋律（数える用）：(秒, 長さ拍, MIDI, 区間)
GATE = {'A': (0.55, 0.7, 0.85), 'C': (0.75, 0.85, 1.0)}.get(STYLE, (0.9, 1.0, 1.0))   # 旋律の音の長さの割合（1 拍未満・2 拍未満・それ以上）。A は短く切って隙間を作る
def line(b0, seq, inst, octv=0, amp=1.0, vel=3, rec=None, gate=True):
    t = 0.0
    for d, p in seq:
        if p != 'r':
            g = (GATE[0] if d < 1 else GATE[1] if d < 2 else GATE[2]) if gate else (0.9 if d < 1 else 1.0)
            ok = add(inst, T(b0) + t * BEAT, m(p) + 12 * octv, d * BEAT * g, vel, amp)
            if ok and rec and (LIM[0] is None): LEAD.append((T(b0) + t * BEAT, d, m(p), rec))
        t += d
def chk(x, bars): assert abs(sum(d for d, p in x) - 4 * bars) < 1e-9, (sum(d for d, p in x), bars)
if CAND == '1':
    KEY, II, VV = 'Bm', 'C', 'F#'
    HAR = {'In': ['Bm', 'Bm', 'C', 'Bm'], 'A1': ['Bm', 'Bm', 'G', 'A', 'Bm', 'Bm', 'Em', 'C'], 'A2': ['Bm', 'Bm', 'G', 'A', 'Em', 'A', 'Bm', 'Bm'],
           'B': ['Em', 'Em', 'G', 'G', 'C', 'C', 'F#m', 'F#m'], 'C': ['Bm', 'Bm', 'G', 'A', 'Bm', 'Bm', 'Em', 'Em'], 'R': ['G', 'C', 'F#', 'F#']}
    MEL = {
     'A1': [(1, 'B4'), (.5, 'F#4'), (.5, 'B4'), (1, 'D5'), (1, 'F#5'),  (4, 'F#5'),  (.5, 'G5'), (.5, 'F#5'), (.5, 'E5'), (.5, 'F#5'), (1, 'G5'), (1, 'B5'),  (2, 'A5'), (1, 'E5'), (1, 'C#5'),
            (1, 'B4'), (.5, 'F#4'), (.5, 'B4'), (1, 'D5'), (1, 'G5'),  (3, 'F#5'), (.5, 'E5'), (.5, 'D5'),  (.5, 'E5'), (.5, 'F#5'), (.5, 'G5'), (.5, 'A5'), (1, 'B5'), (1, 'G5'),  (1.5, 'E5'), (.5, 'D5'), (1, 'C5'), (1, 'B4')],
     'A2': [(1, 'B4'), (.5, 'F#4'), (.5, 'B4'), (1, 'D5'), (1, 'F#5'),  (1, 'B5'), (1, 'A5'), (2, 'F#5'),  (1.5, 'G5'), (.5, 'F#5'), (1, 'G5'), (1, 'B5'),  (4, 'A5'),
            (.5, 'G5'), (.5, 'F#5'), (.5, 'E5'), (.5, 'D5'), (.5, 'E5'), (.5, 'G5'), (1, 'B5'),  (1.5, 'A5'), (.5, 'G5'), (1, 'E5'), (1, 'C#5'),  (2, 'D5'), (2, 'C#5'),  (3, 'B4'), (1, 'r')],
     'B':  [(1, 'G5'), (.5, 'E5'), (.5, 'B4'), (2, 'E5'),  (4, 'B4'),  (1, 'D5'), (.5, 'B4'), (.5, 'G4'), (1, 'B4'), (1, 'D5'),  (2, 'G5'), (1, 'F#5'), (1, 'D5'),
            (1.5, 'E5'), (.5, 'D5'), (1, 'C5'), (1, 'G4'),  (4, 'E5'),  (1, 'C#5'), (.5, 'A4'), (.5, 'C#5'), (1, 'F#5'), (1, 'A5'),  (.5, 'A5'), (.5, 'G5'), (.5, 'F#5'), (.5, 'E5'), (.5, 'F#5'), (.5, 'G5'), (.5, 'A5'), (.5, 'B5')],
     'C':  [(1, 'D5'), (.5, 'F#5'), (.5, 'B5'), (1, 'D6'), (1, 'C#6'),  (3, 'B5'), (.5, 'A5'), (.5, 'B5'),  (1.5, 'D6'), (.5, 'C#6'), (1, 'B5'), (1, 'G5'),  (2, 'A5'), (1, 'E5'), (1, 'C#5'),
            (1, 'B4'), (.5, 'F#4'), (.5, 'B4'), (1, 'D5'), (1, 'F#5'),  (.5, 'B5'), (.5, 'A5'), (.5, 'G5'), (.5, 'F#5'), (1, 'E5'), (1, 'F#5'),  (1.5, 'G5'), (.5, 'F#5'), (1, 'E5'), (1, 'B4'),  (4, 'E5')],
     'R':  [(1, 'B4'), (.5, 'G4'), (.5, 'B4'), (2, 'D5'),  (1, 'E5'), (1, 'C5'), (2, 'G4'),  (2, 'A#4'), (1, 'C#5'), (1, 'F#5'),  (3, 'C#5'), (1, 'r')]}
    ACC = (0, 2); SYNC = False
    MOT = [(2, 'B3'), (1, 'F#3'), (1, 'B3'), (2, 'D4'), (2, 'F#4')]   # 前置き：動機 a を倍の長さで低い金管
else:
    KEY, II, VV = 'Dm', 'Eb', 'A'
    HAR = {'In': ['Dm', 'Dm', 'Eb', 'Dm'], 'A1': ['Dm', 'Dm', 'Bb', 'C', 'Dm', 'Dm', 'Gm', 'Eb'], 'A2': ['Dm', 'Dm', 'Bb', 'C', 'Gm', 'Am', 'Dm', 'Dm'],
           'B': ['Gm', 'Gm', 'Bb', 'Bb', 'Eb', 'Eb', 'C', 'C'], 'C': ['Dm', 'Dm', 'Bb', 'C', 'Dm', 'Dm', 'Gm', 'Gm'], 'R': ['Bb', 'Eb', 'A', 'A']}
    MEL = {
     'A1': [(.75, 'D5'), (.75, 'A4'), (.5, 'D5'), (1, 'F5'), (1, 'A5'),  (4, 'A5'),  (.75, 'F5'), (.75, 'D5'), (.5, 'F5'), (1, 'Bb5'), (1, 'A5'),  (2, 'G5'), (2, 'E5'),
            (.75, 'D5'), (.75, 'A4'), (.5, 'D5'), (1, 'F5'), (1, 'Bb5'),  (.5, 'A5'), (.5, 'G5'), (.5, 'F5'), (.5, 'E5'), (1, 'F5'), (1, 'D5'),  (1.5, 'G5'), (1.5, 'F5'), (1, 'D5'),  (1.5, 'G5'), (.5, 'F5'), (1, 'Eb5'), (1, 'D5')],
     'A2': [(.75, 'D5'), (.75, 'A4'), (.5, 'D5'), (1, 'F5'), (1, 'A5'),  (1, 'A5'), (.5, 'G5'), (.5, 'F5'), (2, 'E5'),  (.75, 'F5'), (.75, 'D5'), (.5, 'F5'), (1, 'Bb5'), (1, 'C6'),  (4, 'G5'),
            (.75, 'G5'), (.75, 'D5'), (.5, 'G5'), (1, 'Bb5'), (1, 'A5'),  (.5, 'E5'), (.5, 'F5'), (.5, 'G5'), (.5, 'A5'), (.5, 'G5'), (.5, 'F5'), (1, 'E5'),  (1.5, 'F5'), (.5, 'E5'), (1, 'D5'), (1, 'A4'),  (3, 'D5'), (1, 'r')],
     'B':  [(2, 'D5'), (1, 'Bb4'), (1, 'G4'),  (4, 'D5'),  (1, 'F5'), (1, 'D5'), (1, 'Bb4'), (1, 'D5'),  (3, 'F5'), (1, 'Eb5'),
            (.75, 'Eb5'), (.75, 'Bb4'), (.5, 'Eb5'), (1, 'G5'), (1, 'Bb5'),  (4, 'G5'),  (.75, 'E5'), (.75, 'C5'), (.5, 'E5'), (1, 'G5'), (1, 'C6'),  (.5, 'Bb5'), (.5, 'A5'), (.5, 'G5'), (.5, 'F5'), (.5, 'E5'), (.5, 'F5'), (.5, 'G5'), (.5, 'A5')],
     'C':  [(.75, 'A5'), (.75, 'F5'), (.5, 'A5'), (1, 'D6'), (1, 'C6'),  (3, 'D6'), (.5, 'C6'), (.5, 'A5'),  (.75, 'Bb5'), (.75, 'F5'), (.5, 'Bb5'), (1, 'D6'), (1, 'C6'),  (2, 'C6'), (1, 'G5'), (1, 'E5'),
            (.75, 'D5'), (.75, 'A4'), (.5, 'D5'), (1, 'F5'), (1, 'A5'),  (.5, 'G5'), (.5, 'F5'), (.5, 'E5'), (.5, 'D5'), (1, 'E5'), (1, 'F5'),  (1.5, 'Bb5'), (.5, 'A5'), (1, 'G5'), (1, 'D5'),  (4, 'G5')],
     'R':  [(.75, 'D5'), (.75, 'Bb4'), (.5, 'D5'), (2, 'F5'),  (1, 'G5'), (1, 'Eb5'), (2, 'Bb4'),  (2, 'C#5'), (1, 'E5'), (1, 'G5'),  (3, 'E5'), (1, 'r')]}
    ACC = (0, 1.5, 3); SYNC = True
    MOT = [(1.5, 'D3'), (1.5, 'A2'), (1, 'D3'), (2, 'F3'), (2, 'A3')]
for k_, v_ in MEL.items(): chk(v_, dict((s[0], s[1]) for s in SEC)[k_])
for k_, v_ in HAR.items(): assert len(v_) == dict((s[0], s[1]) for s in SEC)[k_]
# 役（決まり 4）：旋律（区間で楽器を替え、同じ役の重ねはオクターブだけ）・動く中声部（ヴィオラ）・低音（コントラバス＋チェロ）・和音の床（ヴァイオリンのトレモロ、金管の短い突き）
LEADI = {'A1': [('tpt', 0, 1.0), ('horn', -1, 0.6)], 'A2': [('violin', 0, 1.0), ('horn', -1, 0.55)], 'B': [('clar', 0, 0.9), ('violin', 0, 0.4)],
         'C': [('tpt', 0, 1.0), ('violin', 0, 0.8), ('horn', -1, 0.7)], 'R': [('horn', 0, 1.0)]}
def busy_of(sec):   # 区間の各小節の旋律の音の数
    cnt = [0] * dict((s[0], s[1]) for s in SEC)[sec]; t = 0.0
    for d, p in MEL[sec]:
        if p != 'r': cnt[int(t // 4 + 1e-9)] += 1
        t += d
    return cnt
HATAMP = (0.45, 0.14, 0.3, 0.16, 0.42, 0.14, 0.3, 0.2)   # B・C：ハイハットの強弱（1 拍目と 3 拍目を立て、裏は弱く）
def drums(b, q=1.0, kind='full'):
    if kind == 'full' and STYLE in ('B', 'C'):
        for k in range(8):
            if k == 7 and b % 2 == 1: add('hato', T(b, 3.5), None, BEAT * .45, 1, 0.5 * q)   # 2 小節に 1 度、4 拍目の裏で開く（次の頭の閉じで止まる）
            else: add('hat', T(b, k * .5), None, BEAT * .3, 1, HATAMP[k] * q)
        add('kick', T(b, 0), None, 1, 2, 0.9 * q); add('kick', T(b, 2.5 if STYLE == 'B' else 2), None, 1, 2, 0.8 * q)
        if STYLE == 'C': add('kick', T(b, 2.5), None, 1, 1, 0.45 * q)
        for k in (1, 3): add('snare', T(b, k), None, 1, 3, 0.85 * q)
        for k in ((1.75, 2.25) if b % 2 == 0 else (0.75, 2.25, 3.75)): add('snareg', T(b, k), None, 1, 3, 0.35 * q)   # ゴースト（弱い段の標本だけ）
    elif kind == 'full':
        for k in range(8): add('hat', T(b, k * .5), None, BEAT * .3, 1, (0.42 if k % 2 == 0 else 0.26) * q)
        for k in ACC: add('kick', T(b, k), None, 1, 2, 0.9 * q)
        if not SYNC: add('kick', T(b, 2.5), None, 1, 1, 0.45 * q)
        for k in (1, 3): add('snare', T(b, k), None, 1, 3, 0.85 * q)
    else:   # 落とす区間：倍の長さの拍
        add('kick', T(b), None, 1, 2, 0.75 * q); add('snare', T(b, 2), None, 1, 2, 0.6 * q)
        for k in range(4): add('hat', T(b, k), None, BEAT * .3, 1, 0.28 * q)
# 決まり 6：低音は止まらない発動機（1 小節 8 音、オクターブと 5 度の跳躍）。案 2 は 3-3-2 の頭を強く
BPAT = (0, 12, 0, 12, 7, 12, 0, 12) if not SYNC else (0, 12, 7, 0, 12, 7, 12, 0)
def bass(b, ch, q=1.0, nxt=None, kind=None):
    r = ch[0]; base = nn(r, 1)
    if base < 28: base += 12
    kind = kind or {'A': 'oct', 'B': 'walk'}.get(STYLE, 'eng')
    if kind == 'oct':   # オクターブの跳ね（短く切る）
        for k in range(8):
            acc = (k * .5) in ACC; up = 12 * (k % 2)
            add('cbleg', T(b, k * .5), base + up, BEAT * .5 * (0.55 if STYLE == 'A' else 0.7), 3, q * (1.0 if acc else 0.85))
            add('celleg', T(b, k * .5), base + 12, BEAT * .5 * (0.55 if STYLE == 'A' else 0.7), 3 if acc else 2, q * (0.65 if acc else 0.5))
        return
    if kind == 'walk':   # 動く線：根音・オクターブ・5 度・3 度、最後の 8 分で次の和音の根音へ半音で寄る（経過音）
        third = (m(ch[1] + '4') - m(r + '4')) % 12
        tgt = base if nxt is None else nn(nxt[0], 1) + (12 if nn(nxt[0], 1) < 28 else 0)
        while tgt - base > 6: tgt -= 12
        while base - tgt > 6: tgt += 12
        appr = tgt + (1 if tgt <= base else -1) if tgt != base else base + 7
        pat = (base, base + 12, base + 7, base + 12, base, base + third, base + 7, appr)
        for k in range(8):
            acc = (k * .5) in ACC; p = pat[k]
            while p < 28: p += 12
            add('cbleg', T(b, k * .5), p, BEAT * .5 * 0.9, 3, q * (1.0 if acc else 0.8))
            add('celleg', T(b, k * .5), p + 12 if p + 12 <= 56 else p, BEAT * .5 * 0.9, 3 if acc else 2, q * (0.65 if acc else 0.5))
        return
    for k in range(8):
        acc = (k * .5) in ACC
        add('cbleg', T(b, k * .5), base + BPAT[k], BEAT * .5, 3, q * (1.0 if acc else 0.8))
        add('celleg', T(b, k * .5), base + 12 + min(BPAT[k], 7), BEAT * .5, 3 if acc else 2, q * (0.7 if acc else 0.55))
def floor_(b, ch, q=1.0, ext=None):   # 和音の床：ヴァイオリンのトレモロ 2 音（中音域）。ext＝要所の 7th・9th・sus の 2 音
    x1, x2 = ext if ext else (ch[1], ch[2])
    add('vtrem', T(b), nn(x1, 4) if nn(x1, 4) >= 62 else nn(x1, 5), BAR, 2, 0.45 * q); add('vtrem', T(b), nn(x2, 4) if nn(x2, 4) >= 62 else nn(x2, 5), BAR, 2, 0.4 * q)
EXT = {('A1', 3): ('C#', 'G'), ('A1', 7): ('E', 'B'), ('A2', 3): ('D', 'E'), ('B', 3): ('B', 'F#'), ('B', 7): ('A', 'E'), ('C', 3): ('C#', 'B'), ('R', 1): ('E', 'B'), ('R', 3): ('A#', 'E')}   # A7・Cmaj7・Asus4・Gmaj7・F#m7・Aadd9・Cmaj7・F#7（旋律とぶつからない所だけ）
def offstabs(b, ch, q=1.0, ext=None):   # 裏拍の金管の短い打ち（2 拍目と 4 拍目の裏。偶数の小節は 3 拍目の裏も）
    x1, x2 = ext if ext else (ch[1], ch[2])
    for k in ((1.5, 3.5) if b % 2 else (1.5, 2.5, 3.5)):
        add('tptst', T(b, k), nn(x1, 5) if nn(x1, 5) <= 79 else nn(x1, 4), .3 * BEAT, 3, 0.55 * q); add('hornst', T(b, k), nn(x2, 4), .3 * BEAT, 3, 0.6 * q)
def strings16(b, ch, q=1.0):   # 弦の 16 分の刻み（ヴィオラ、持続の標本の頭だけを短く。決まり 1 の頭の切り）
    lo = [nn(x, 4) if nn(x, 4) <= 69 else nn(x, 3) for x in (ch[2], ch[1])]
    for k in range(16): add('viola', T(b, k * .25), lo[k % 2] if k % 4 != 3 else lo[0], BEAT * .25 * 0.6, 2, (0.6 if k % 4 == 0 else 0.42) * q)
def stabs(b, ch, q=1.0):   # 金管の短い突き（床の代わりに置く。中音域の数を増やさない）
    for k in ((1.5, 3) if SYNC else (1.5, 2.5)):
        add('tptst', T(b, k), nn(ch[1], 5) if nn(ch[1], 5) <= 79 else nn(ch[1], 4), .3 * BEAT, 3, 0.55 * q); add('hornst', T(b, k), nn(ch[2], 4), .3 * BEAT, 3, 0.6 * q)
def counter(b, ch, busy, q=1.0):   # 決まり 7：旋律が伸ばす小節（3 音以下）ではヴィオラが 4 分で動き、旋律が忙しい小節では 1 音を伸ばす
    if busy <= 3:
        for j, x in enumerate((ch[0], ch[1], ch[2], ch[1])): add('viola', T(b, j), nn(x, 4) if nn(x, 4) <= 69 else nn(x, 3), BEAT * .95, 2, (0.6 if j == 0 else 0.5) * q)
    else: add('viola', T(b), nn(ch[0], 4) if nn(ch[0], 4) <= 69 else nn(ch[0], 3), BAR, 2, 0.4 * q)
def hit(t, ch, beats, q=1.0):
    for inst, x, o in (('tpt', 1, 5), ('horn', 2, 4), ('horn', 0, 4), ('tbn', 0, 3)):
        p = nn(ch[x], o)
        while inst == 'tpt' and p > 79: p -= 12
        while inst == 'tbn' and p > 62: p -= 12
        add(inst, t, p, beats * BEAT, 3, 0.8 * q)
INST['hato'] = Inst(J(VC, 'Idiophones/Struck Idiophones/Hi-Hat Cymbal/HiHat_HitO_*.wav'), fixed=True); INST['snareg'] = Inst(J(VC, 'Membranophones/Struck Membranophones/Snare Drum, Modern 1/Snare2_HitSN_v3_*.wav'), fixed=True)
PAN.update({'hato': 0.35, 'snareg': 0.05}); TIER.update({'hato': 0, 'snareg': 1}); RELS.update({'hato': .15})
INST['tpt2'] = INST['tpt']; INST['timpR'] = INST['timpL'] = INST['timp']; INST['cbleg'] = INST['cbsus']; INST['celleg'] = INST['cello']
# ── 前置き（初回だけ、9 小節）：打ち 2 → 動機 a を倍の長さで低い金管 2 → 発動機が入る 4 → 詰め 1 ──
I_, II_, V_ = CH[KEY], CH[II], CH[VV]
if not I4:
    hit(T(0), I_, 1.5); add('crash', T(0), None, 2, 3, 1.0); add('timpR', T(0), None, 1, 3, 1.0); add('timproll', T(0, 2), None, 2 * BEAT, 3, 0.7)
    hit(T(1), II_, 1); hit(T(1, 1.5), II_, 1, 0.9); hit(T(1, 3), I_, 1, 1.0); add('timpL', T(1, 3), None, 1, 3, 0.9)
    line(2, MOT, 'tbn', 0, 0.9, gate=False); line(2, MOT, 'horn', 0, 0.7, gate=False); add('timproll', T(2), None, 2 * BAR, 3, 0.6)
    for b in (2, 3): floor_(b, I_, 0.7)
    for i in range(4):
        b = 4 + i; c = [KEY, KEY, II, KEY][i]; ch = CH[c]; bass(b, ch, 0.7 + 0.05 * i); drums(b, 0.6 + 0.07 * i); floor_(b, ch, 0.8)
        if i in (1, 3): line(b, MOT[:3], 'horn', 1, 0.55, gate=False)
    b = 8; bass(b, V_, 0.9); floor_(b, V_, 0.9); add('timpR', T(b), None, 1, 3, 0.9)
    for k in range(8): add('snare', T(b, 2 + k * .25), None, 1, 2, 0.35 + 0.07 * k)
    for k in (0, 1, 2, 3): add('kick', T(b, k), None, 1, 2, 0.8)
    hit(T(8, 3), V_, 1, 0.8)
else:   # 前置き 4 小節（聞き比べ用）：打ち（i・♭II・i）1 → 発動機と低い金管の動機 a 2 → V の詰め 1
    hit(T(0), I_, 1.5); add('crash', T(0), None, 2, 3, 1.0); add('timpR', T(0), None, 1, 3, 1.0); hit(T(0, 2), II_, 1, 0.9); hit(T(0, 3), I_, 1, 1.0); add('timpL', T(0, 3), None, 1, 3, 0.9)
    line(1, MOT, 'tbn', 0, 0.9, gate=False); line(1, MOT, 'horn', 0, 0.7, gate=False)
    for i in range(2): b = 1 + i; bass(b, I_, 0.8 + 0.1 * i, nxt=I_ if i == 0 else V_); drums(b, 0.7 + 0.1 * i); floor_(b, I_, 0.8)
    b = 3; bass(b, V_, 0.9, nxt=I_); floor_(b, V_, 0.9); add('timpR', T(b), None, 1, 3, 0.9)
    for k in range(8): add('snare', T(b, 2 + k * .25), None, 1, 2, 0.35 + 0.07 * k)
    for k in (0, 1, 2, 3): add('kick', T(b, k), None, 1, 2, 0.8)
    hit(T(3, 3), V_, 1, 0.8)
L0 = INTRO
ORDER = [(sec, c) for sec, ln, _ in SEC for c in HAR[sec]]
if STYLE == 'A':   # 持続音を減らす：A1・A2 の旋律のホルンの重ねを外す
    LEADI['A1'] = [('tpt', 0, 1.0)]; LEADI['A2'] = [('violin', 0, 1.0)]
def bkind(sec):
    if STYLE == 'C': return 'oct' if sec in ('In', 'A1', 'C') else 'walk'
    return None
def tex(sec):   # 区間ごとの中の層：'floor'（トレモロ＋ヴィオラ）・'off'（裏拍の打ち＋ヴィオラ）・'off16'（裏拍の打ち＋16 分の刻み）・'orig'（元の案 1）
    if STYLE == 'A': return {'A1': 'off16', 'A2': 'off16', 'C': 'off16', 'R': 'off'}.get(sec, 'floor')
    if STYLE == 'B': return 'floorx'
    if STYLE == 'C': return {'A2': 'off', 'C': 'off16'}.get(sec, 'floorx')
    return 'orig'
def loop(L0):
    k_ = 0
    for sec, ln, _db in SEC:
        s0 = L0 + SECSTART[sec]; busy = busy_of(sec) if sec in MEL else [0] * ln
        for i, c in enumerate(HAR[sec]):
            b = s0 + i; ch = CH[c]; nxt = CH[ORDER[(k_ + 1) % len(ORDER)][1]]; k_ += 1; ext = EXT.get((sec, i)) if STYLE in ('B', 'C') else None
            if sec == 'In':
                bass(b, ch, 0.8 + 0.05 * i, nxt=nxt, kind=bkind(sec)); drums(b, 0.75 + 0.06 * i); floor_(b, ch, 0.8); counter(b, ch, 0, 0.8)
                if i == 0: add('crash', T(b), None, 2, 2, 0.6); add('timpR', T(b), None, 1, 3, 0.8)
                continue
            bass(b, ch, 0.95 if sec == 'B' else 1.0 if sec != 'C' else 1.05, nxt=nxt, kind=bkind(sec)); drums(b, 1.0 if sec != 'B' else 0.85, 'half' if sec == 'B' else 'full')
            tx = tex(sec)
            if tx == 'orig':
                if sec == 'C' and i % 2 == 1 or sec == 'A2' and i in (3, 7): stabs(b, ch)
                else: floor_(b, ch, 0.85 if sec != 'B' else 0.75)
                counter(b, ch, busy[i])
            elif tx in ('off', 'off16'):
                offstabs(b, ch, 1.0, ext)
                if tx == 'off16': strings16(b, ch)
                else: counter(b, ch, busy[i])
            else:
                floor_(b, ch, 0.85 if sec != 'B' else 0.75, ext if tx == 'floorx' else None); counter(b, ch, busy[i])
            if i == 0 and sec in ('A1', 'C'): add('crash', T(b), None, 2, 3, 0.9); add('timpR', T(b), None, 1, 3, 0.9)
        for inst, o, a in LEADI.get(sec, []): line(s0, MEL[sec], inst, o, a, rec=sec if inst == LEADI[sec][0][0] else None)
    # 区間の中の詰め（毎周同じでも、ループの末尾ではない所だけ。決まり 16）：A1 の終わりに 2 拍の 16 分、B の終わりにティンパニとスネアの盛り上げ
    b = L0 + SECSTART['A2'] - 1
    for k in range(8): add('snare', T(b, 2 + k * .25), None, 1, 2, 0.3 + 0.05 * k)
    b = L0 + SECSTART['C'] - 1
    for k in range(16): add('snare', T(b, k * .25), None, 1, 2, 0.2 + 0.035 * k)
    add('timpR', T(b, 2), None, 1, 3, 0.8); add('timpL', T(b, 3), None, 1, 3, 0.9)
    # 戻り（R）は詰めを置かない。属和音とホルンの呼びでループの頭へ
LEND = L0 + LOOP_BARS
if STYLE in ('B', 'C'): BRK += [(T(x + SECSTART['C']) - BEAT, T(x + SECSTART['C'])) for x in (L0, LEND)]   # 頂点の前の 1 拍の空白
loop(L0)
LIM[0] = T(LEND + 8); loop(LEND); LIM[0] = None   # 確かめ用の「もう一周の頭」（8 小節）
REL_DB.update({'tpt': 0, 'tpt2': -5, 'horn': -4, 'tbn': -5, 'hornst': -10, 'tptst': -11, 'violin': -2, 'viola': -12, 'clar': -5, 'flute': -6,
               'hato': -21, 'snareg': -19, 'vtrem': -14, 'cbleg': float(os.environ.get('CBDB', '0.5')), 'celleg': -7, 'snare': -5, 'kick': -3, 'hat': -17, 'crash': -10, 'timpR': -8, 'timpL': -8, 'timproll': -11})
HP = {'piano': 180, 'viola': 150, 'violin': 120, 'horn': 90, 'tbn': 60}   # 帯域の整理：伴奏の低い所を切り、金管が埋もれないように
TOTAL_BARS = LEND + 8   # 前置き＋ループ＋もう一周の頭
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
SWAP = {}   # 替えた音の数
def render2(events, inst, gain=1.0, pan=0.0, rel=0.25, name=''):
    buf = np.zeros((int((n2['TOTAL'] + 8) * SR), 2)); ar = 0.0; rng = np.random.default_rng(zlib.crc32(name.encode()) % 1000); last = None
    trim = name in TRIM and inst.fixed is None
    for (t, note, dur, vel, amp) in events:
        f, sm = inst.pick(note, vel)
        if trim and dur < 2 * BEAT and tinfo(inst, f, name)['l50t'] > max(0.03, 0.5 * dur):   # 決まり 1：短い音の長さの半分で立ち上がらない標本（チェロの G1 は 0.18 秒）は、近い高さの別の標本に替える
            alt = sorted([mm_ for mm_ in inst.map if mm_[0] is not None and mm_[2] != f], key=lambda mm_: (3 * abs(mm_[0] - note) + abs(mm_[1] - vel)))
            for mm_ in alt:
                if tinfo(inst, mm_[2], name)['l50t'] <= max(0.03, 0.5 * dur) and abs(mm_[0] - note) <= 4: f, sm = mm_[2], note - mm_[0]; SWAP[name] = SWAP.get(name, 0) + 1; break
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
tag = os.environ.get('TAG', 'boss1%s%s_%d' % (STYLE, '_i4' if I4 else '', BPM))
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
rep = {'meas': meas, 'secdb': [list(x) for x in SEC], 'full': tolufs(os.path.join(OUT, tag + '.mp3')), 'full_sec': round(len(full) / SR, 1), 'intro_sec': round(INTRO * BAR, 2), 'loop_sec': round(LOOP_BARS * BAR, 2), 'loop_bars': LOOP_BARS, 'notes': {k: len(v) for k, v in EV.items()}}
print(tag, json.dumps(rep, ensure_ascii=False))
# ── 決まりの確かめ（数える）──
def _cv(v): v = np.array(v, float); return round(float(v.std() / v.mean()), 2) if v.mean() > 0 else None
chk_ = {}
L0s = T(L0); LOOPs = LOOP_BARS * BAR
lead = [(t, d, p, s) for t, d, p, s in LEAD if L0s <= t < L0s + LOOPs]
per_bar = [0] * LOOP_BARS
for t, d, p, s in lead: per_bar[int((t - L0s) / BAR + 1e-6)] += 1
lb = [c for i, c in enumerate(per_bar) if i >= SECSTART['A1']]
chk_['7_lead_notes_per_bar'] = dict(cv=_cv(lb), bars=per_bar)
top = max(p for t, d, p, s in lead); tb = sorted({int((t - L0s) / BAR + 1e-6) for t, d, p, s in lead if p == top})
chk_['8_peak'] = dict(midi=top, bars=tb, span=tb[-1] - tb[0] + 1, first_pos=round(tb[0] / LOOP_BARS, 2))
# 2 小節の単位がそのまま繰り返す割合（旋律、16 分の格子）
grid = {}
for t, d, p, s in lead:
    i = int(round((t - L0s) / BEAT * 4)); grid[i] = (p, int(round(d * 4)))
units = [tuple(sorted((k - u * 32, v) for k, v in grid.items() if u * 32 <= k < (u + 1) * 32)) for u in range(LOOP_BARS // 2)]
rep_bars = sum(2 for i, u in enumerate(units) if u and any(u == units[j] for j in range(len(units)) if j != i))
chk_['15_repeat_2bar'] = round(rep_bars / LOOP_BARS, 3)
# 和声の割合
allc = [c for sec, ln, _ in SEC for c in HAR[sec]]
chk_['11_harmony'] = dict(i=round(allc.count(KEY) / len(allc), 3), bII=round(allc.count(II) / len(allc), 3), V_major=round(allc.count(VV) / len(allc), 3))
# 旋律の和音の音・全音階の音の割合（拍の重みなし、音の数で）
SCALE = {'Bm': {11, 1, 2, 4, 6, 7, 9}, 'Dm': {2, 4, 5, 7, 9, 10, 0}}[KEY]
ct = dg = 0
for t, d, p, s in lead:
    k = int((t - L0s) / BAR + 1e-6); sec = [x for x, ln, _ in SEC if SECSTART[x] <= k < SECSTART[x] + ln][0]; c = HAR[sec][k - SECSTART[sec]]
    pcs = {m(n_ + '4') % 12 for n_ in CH[c]}; ct += (p % 12) in pcs; dg += (p % 12) in SCALE
chk_['10_lead_chord_tone'] = round(ct / len(lead), 2); chk_['10_lead_diatonic'] = round(dg / len(lead), 2)
# 中音域（G3〜E5＝55〜76）で同時に鳴る音（旋律の楽器を除く）。16 分の格子、終わりは含まない
LEADN = {i for sec in LEADI for i, o, a in LEADI[sec]}
g16 = BEAT / 4; nslot = LOOP_BARS * 16; cnt = np.zeros(nslot, int)
for nm_, ev in EV.items():
    if nm_ in LEADN: continue
    for t, mm, d, v, a in ev:
        if mm is None: continue
        p = mm + OFF.get(nm_, 12)
        if not (55 <= p <= 76): continue
        i0 = int(round((t - L0s) / g16)); i1 = int(round((t + d - L0s) / g16))
        i0 = max(0, i0); i1 = min(nslot, i1)
        if i1 > i0: cnt[i0:i1] += 1
chk_['5_mid_voices'] = dict(max=int(cnt.max()), over5=round(float((cnt > 5).mean()), 3))
# 低音：1 小節の音の数と揺れ、5 半音以上の跳躍の割合
bev = sorted((t, mm) for t, mm, d, v, a in EV['cbleg'] if L0s <= t < L0s + LOOPs)
bb = [0] * LOOP_BARS
for t, mm in bev: bb[int((t - L0s) / BAR + 1e-6)] += 1
lp_ = [abs(bev[i + 1][1] - bev[i][1]) for i in range(len(bev) - 1)]
chk_['6_bass'] = dict(per_bar_med=float(np.median(bb)), cv=_cv(bb), leap5=round(float(np.mean([x >= 5 for x in lp_ if x > 0])), 2))
# 区間の大きさ（書き出しの信号で、ループ 1 周目）と帯域
def _db(y): return round(float(10 * np.log10(np.mean(y ** 2) + 1e-12)), 1)
secl = {}
for sec, ln, _ in SEC:
    s0 = int(T(L0 + SECSTART[sec]) * SR); s1 = int(T(L0 + SECSTART[sec] + ln) * SR); secl[sec] = _db(mix[s0:s1])
ref_a = (secl['A1'] + secl['A2']) / 2
chk_['9_section_db_vs_A'] = {k: round(v - ref_a, 1) for k, v in secl.items()}
seg = mix[int(L0s * SR):int((L0s + LOOPs) * SR)].mean(1); P = np.abs(np.fft.rfft(seg)) ** 2; fr = np.fft.rfftfreq(len(seg), 1 / SR); tot = P[(fr >= 20) & (fr < 16000)].sum()
chk_['18_band'] = dict(below120=round(float(P[(fr >= 20) & (fr < 120)].sum() / tot), 3), mid500_2k=round(float(P[(fr >= 500) & (fr < 2000)].sum() / tot), 3))
chk_['12_bpm'] = BPM; chk_['13_intro_bars'] = INTRO; chk_['14_loop'] = dict(bars=LOOP_BARS, sec=round(LOOPs, 1))
chk_['1_swapped_samples'] = SWAP
rep['rules'] = chk_
print(json.dumps(chk_, ensure_ascii=False))
json.dump(rep, open(os.path.join(OUT, tag + '_report.json'), 'w'), ensure_ascii=False, indent=1)
