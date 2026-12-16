#!/usr/bin/env python3
# sd_theme5.py（音の担当 SD、docs/170 §20）：メインテーマ 3 案を、通常の戦闘曲の型に寄せて作り直す（オーナー 2026-12-16「通常戦闘での使用楽器ちゃんと調べた？…ラスボスくさいけどまじめにやって」）。
#   python3 -I tools/sd_theme5.py <VSCO 2 CE（vsco-used）> <VSCO 2 CE（vsco-keys）> <出力の置き場> [案 …]   環境変数 DRUMS=1 でドラム入り（既定は無し）
#   旋律・和音は sd_theme2.py と同じ（自作）。案 3 は 152 → 176BPM に速めた。変えたのは編成と鳴らし方と速さだけ。
#   型（統括が拾った手がかり、docs/170 §20.1）：主旋律はトランペット（金管）、弦は旋律の受け渡しと 8 分の刻み、低音は 2 つの音を 8 分で行き来する
#     （チェロとコントラバスの持続の標本を 8 分の長さで切ったレガート。はじかない）、ティンパニは右 → 左へ振って打つ、イントロは「ため → 開放」。
#   オルガン・鐘・長い持続は使わない。はじく音・撥ねる刻み（ピチカート・ハープ・スピッカート）も使わない。
#   DS の質感：合成はしない（docs/01 2026-12-09）。録音の加工として、金管と弦の写しを 16kHz・10bit に落として薄く重ねる（ざらつき）。
#   ドラム（DRUMS=1）：スネア（VSCO 2 CE Snare2）、キック（VSCO 1 の大太鼓 bdrum）、ハイハットの代わりに吊りシンバルのスティック打ちを短く止めた物（CC0 にハイハットが無い）。
import os, sys, json, subprocess, wave, re
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
HERE = os.path.dirname(os.path.abspath(__file__)); VU, VK, OUT = (os.path.abspath(a) for a in sys.argv[1:4]); ONLY = sys.argv[4:]; os.makedirs(OUT, exist_ok=True)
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
        'timp': Inst(J(VK, 'Percussion/Timpani/Timpani1_Hit_*.wav'), fixed=True), 'snare': Inst(J(VK, 'Percussion/Snare2-HitSN_*.wav'), fixed=True), 'kick': Inst(J(VK, 'VSCO 1 Percussion/drums/bass/bdrum3_f*.wav'), fixed=True), 'hat': Inst(J(VK, 'Percussion/susCymb1-hitstick_pp*.wav'), fixed=True), 'organ': Inst(J(VK, 'Keys/Organ/Loud/Rode_Man3Open_*.wav')), 'organped': Inst(J(VK, 'Keys/Organ/Loud/Rode_Pedal_*.wav')), 'timproll': Inst(J(VK, 'Percussion/Timpani/Rolls/Timpani1_Roll_*.wav'), fixed=True)}
for _k, _i in INST.items():   # 名の後ろに _ が無い物（鉄琴 glock_medium_C7.wav）も音名を読む
    if _i.fixed is None: _i.map = [(mi if mi is not None else (lambda mm: midi(mm.group(1)) if mm else None)(re.search(r'_([A-G]#?\d)\.wav$', os.path.basename(f))), v, f) for mi, v, f in _i.map]
for _k in ('organ', 'organped'):   # オルガンは番号の名（Rode_Man3Open_01＝MIDI 36。測った高さ：01→36.1、10→45.0、31→66.0、61→96.0）
    INST[_k].map = [(35 + int(re.search(r'_(\d+)\.wav$', f).group(1)), 1, f) for _m, _v, f in INST[_k].map]
OFF = {'organ': 0, 'organped': 0, 'harp': 0, 'glock': 0, 'timp': 0, 'timproll': 0}   # ほかは 12（名が 1 オクターブ低い）。鉄琴は測っていないので名のまま
TIER = {'snare': 1, 'kick': 2, 'hat': 0, 'timpR': 2, 'timpL': 2, 'cbleg': 2, 'celleg': 1, 'organ': 1, 'organped': 2, 'violin': 0, 'vtrem': 0, 'vspic': 0, 'tpt': 0, 'tptst': 0, 'glock': 0, 'oboe': 0, 'harp': 1, 'horn': 1, 'hornst': 1, 'vaspic': 1, 'viola': 1, 'cspic': 1, 'cello': 1, 'ctrem': 1,
        'tbn': 2, 'tbnst': 2, 'tuba': 2, 'cbspic': 2, 'cbpizz': 2, 'cbsus': 2, 'timp': 2, 'timproll': 2}
PAN = {'snare': 0.05, 'kick': 0.0, 'hat': 0.35, 'timpR': 0.6, 'timpL': -0.6, 'cbleg': 0.0, 'celleg': -0.15, 'organ': 0.0, 'organped': 0.0, 'vspic': -0.45, 'vaspic': 0.4, 'cspic': -0.25, 'cbspic': 0.05, 'cbpizz': 0.05, 'cbsus': 0.0, 'vtrem': -0.35, 'ctrem': -0.2, 'horn': 0.25, 'hornst': 0.25, 'tpt': 0.1, 'tptst': 0.1, 'tbn': -0.15,
       'tbnst': -0.15, 'tuba': 0.0, 'violin': -0.2, 'cello': -0.2, 'viola': 0.3, 'harp': 0.35, 'glock': 0.3, 'oboe': 0.25, 'timp': 0.0, 'timproll': 0.0}
RELS = {'snare': .15, 'kick': .25, 'hat': .04, 'timpR': .5, 'timpL': .5, 'cbleg': .06, 'celleg': .06, 'organ': .35, 'organped': .4, 'horn': .3, 'tpt': .25, 'tbn': .3, 'tuba': .35, 'violin': .25, 'cello': .3, 'viola': .3, 'cbsus': .35, 'vtrem': .3, 'ctrem': .3, 'harp': .8, 'glock': 1.2, 'timp': .8, 'timproll': .3}
CH = {'Dm': ['D', 'F', 'A'], 'Bb': ['Bb', 'D', 'F'], 'C': ['C', 'E', 'G'], 'A': ['A', 'C#', 'E'], 'Gm': ['G', 'Bb', 'D'], 'Bm': ['B', 'D', 'F#'], 'G': ['G', 'B', 'D'], 'F#': ['F#', 'A#', 'C#'],
      'Em': ['E', 'G', 'B'], 'Fm': ['F', 'Ab', 'C'], 'Db': ['Db', 'F', 'Ab'], 'Eb': ['Eb', 'G', 'Bb'], 'Bbm': ['Bb', 'Db', 'F'], 'Asus': ['A', 'D', 'E']}
FLAT = {'Bb': 'A#', 'Db': 'C#', 'Eb': 'D#', 'Ab': 'G#', 'Gb': 'F#'}
def m(n):   # 'Bb4'・'C#5' → MIDI
    mm = re.match(r'([A-G]b?#?)(-?\d)', n); p = FLAT.get(mm.group(1), mm.group(1)); return midi(p + mm.group(2))
def nn(name, octv): return m(name + str(octv))
# ── 3 案（旋律は自作。拍の長さ, 音）──
C1 = dict(id='1', name='刻の坂', key='D minor', bpm=168, chords=['Dm', 'Bb', 'C', 'A', 'Dm', 'Bb', 'Gm', 'A'], end=['Dm', 'Bb', 'C', 'A', 'Gm', 'Bb', 'A', 'Dm'],
  mel=[(1.5, 'A4'), (.5, 'D5'), (1, 'E5'), (1, 'F5'), (.5, 'E5'), (.5, 'D5'), (1, 'C5'), (2, 'D5'), (.75, 'C5'), (.75, 'D5'), (.5, 'E5'), (1, 'G5'), (1, 'F5'), (3, 'E5'), (1, 'C#5'),
       (.5, 'D5'), (.5, 'F5'), (1, 'A5'), (.5, 'G5'), (.5, 'F5'), (1, 'E5'), (1.5, 'D5'), (.5, 'Bb4'), (2, 'D5'), (1, 'G4'), (1, 'Bb4'), (1, 'D5'), (1, 'G5'), (1, 'F5'), (1, 'E5'), (2, 'C#5')],
  fin=[(1, 'E5'), (1, 'C#5'), (2, 'D5')])
C2 = dict(id='2', name='裂ける空', key='B minor', bpm=184, chords=['Bm', 'G', 'A', 'F#', 'Bm', 'G', 'Em', 'F#'], end=['Bm', 'G', 'A', 'F#', 'Bm', 'G', 'F#', 'Bm'],
  mel=[(.5, 'B4'), (.5, 'B4'), (.5, 'D5'), (1, 'F#5'), (.5, 'E5'), (1, 'D5'), (.5, 'D5'), (.5, 'E5'), (1, 'B4'), (.5, 'r'), (.5, 'G4'), (1, 'A4'), (.75, 'C#5'), (.75, 'D5'), (.5, 'E5'), (1.5, 'A5'), (.5, 'G5'),
       (3, 'F#5'), (1, 'A#4'), (.5, 'B4'), (.5, 'D5'), (.5, 'F#5'), (1, 'B5'), (.5, 'A5'), (1, 'G5'), (.5, 'F#5'), (.5, 'E5'), (1, 'D5'), (2, 'B4'), (1, 'E5'), (.75, 'G5'), (.75, 'F#5'), (.5, 'E5'), (1, 'D5'),
       (1, 'C#5'), (1, 'E5'), (2, 'F#5')],
  fin=[(1, 'C#5'), (1, 'A#4'), (2, 'B4')])
C3 = dict(id='3', name='影の柱', key='F minor', bpm=176, chords=['Fm', 'Db', 'Eb', 'C', 'Fm', 'Db', 'Bbm', 'C'], end=['Fm', 'Db', 'Eb', 'C', 'Fm', 'Db', 'C', 'Fm'],
  mel=[(2, 'C5'), (1, 'Ab4'), (1, 'F4'), (1.5, 'Db5'), (.5, 'C5'), (1, 'Bb4'), (1, 'Ab4'), (1, 'G4'), (1, 'Bb4'), (2, 'Eb5'), (3, 'E4'), (1, 'G4'),
       (1, 'F4'), (1, 'Ab4'), (1, 'C5'), (1, 'F5'), (1.5, 'Eb5'), (.5, 'Db5'), (1, 'C5'), (1, 'Bb4'), (2, 'Db5'), (1, 'F5'), (1, 'Bb4'), (2, 'C5'), (1, 'E5'), (1, 'G5')],
  fin=[(1, 'C5'), (1, 'E4'), (2, 'F4')])
for c in (C1, C2, C3): assert abs(sum(d for d, p in c['mel']) - 32) < 1e-9 and abs(sum(d for d, p in c['fin']) - 4) < 1e-9, c['id']
def score(c):
    BEAT = 60 / c['bpm']; BAR = 4 * BEAT; EV = {}
    def add(inst, t, n, d, vel=2, amp=1.0):
        mm = None if n is None else (m(n) if isinstance(n, str) else n); EV.setdefault(inst, []).append((t, None if mm is None else mm - OFF.get(inst, 12), d, vel, amp))
    T = lambda bar, beat=0.0: bar * BAR + beat * BEAT
    def mel(b0, inst, octv=0, amp=1.0, last=False, long_only=False, short_only=False, vel=2, cut=0.92):
        seq = c['mel'][:] if not last else (lambda s: s[:-sum(1 for _ in [0])] if False else s)(c['mel'][:])
        if last:   # 最後の 1 小節を閉じの小節に替える
            acc, keep = 0, []
            for d, p in seq:
                if acc >= 28 - 1e-9: break
                keep.append((d, p)); acc += d
            seq = keep + c['fin']
        t = 0.0
        for d, p in seq:
            if p != 'r' and not (long_only and d < 1) and not (short_only and d >= 1): add(inst, T(b0) + t * BEAT, m(p) + 12 * octv, d * BEAT * (cut if d < 1 else 1.0), vel, amp)
            t += d
    return EV, BEAT, BAR, add, T, mel
DRUMS = os.environ.get('DRUMS') == '1'
INST['timpR'] = INST['timpL'] = INST['timp']; INST['cbleg'] = INST['cbsus']; INST['celleg'] = INST['cello']
def battle(c, hi_brass, lo_brass):   # 3 案に共通の通常の戦闘曲の型。hi_brass＝主旋律の金管、lo_brass＝突きの金管
    EV, BEAT, BAR, add, T, mel = score(c)
    for b in range(24):
        ch = CH[(c['chords'] if b < 16 else c['end'])[b % 8]]; r = ch[0]; sec = b // 8
        intro = b < 8; q = 0.45 + 0.07 * b if intro else 1.0   # ため：8 小節で膨らむ
        # 低音：2 つの音（根とオクターブ、または根と 5 度）を 8 分で行き来する。持続の標本を 8 分で切ったレガート
        lo = [0, 12, 0, 12, 0, 12, 7, 12] if sec != 2 else [0, 12, 0, 12, 7, 12, 0, 12]
        if not (intro and b < 2):
            for k in range(8): add('cbleg', T(b, k * .5), nn(r, 1) + lo[k], BEAT * .5, 3 if k % 2 == 0 else 2, q * (1.0 if k % 2 == 0 else 0.8))
        for k in range(8): add('celleg', T(b, k * .5), nn(r, 2) + lo[k], BEAT * .5, 3 if k % 2 == 0 else 2, q * (0.9 if k % 2 == 0 else 0.7))
        # 弦の 8 分の刻み（短い弓）：ため の後半から
        if b >= 4:
            for k in range(8): add('violin', T(b, k * .5), nn(ch[[0, 2, 1, 2][k % 4]], 4) + 12, BEAT * .4, 3 if k % 2 == 0 else 2, (0.5 if k % 2 == 0 else 0.32) * q)
            for k in range(8): add('viola', T(b, k * .5), nn(ch[[2, 1, 2, 0][k % 4]], 4), BEAT * .4, 2, (0.4 if k % 2 == 0 else 0.25) * q)
        # ティンパニ：右 → 左へ振って打つ（句の頭と、ため の終わりの打ち込み）
        if b % 4 == 0 and not intro: add('timpR', T(b), None, 1, 3, 0.9); add('timpL', T(b, .5), None, 1, 2, 0.7)
        if b in (3, 7, 15, 23): 
            for j, k in enumerate((2, 2.5, 3, 3.5)): add('timpR' if j % 2 == 0 else 'timpL', T(b, k), None, 1, 3, 0.6 + 0.1 * j)
        # 金管の突き：ため では 4 小節ごと、開放の後は小節の頭と 2 拍半
        if intro and b % 4 == 3: add(lo_brass, T(b, 3.5), nn(ch[0], 4), .25, 3, 0.8)
        if not intro:
            for k in (0, 2.5): add(lo_brass, T(b, k), nn(ch[1], 4), .25, 3, 0.65)
        if sec == 2: add('tptst', T(b, 3.5), nn(ch[2], 5) if ch[2] not in ('A', 'B') else nn(ch[2], 4), .2, 3, 0.55)
        # ドラム（DRUMS=1）：キック 1・3 拍、スネア 2・4 拍、ハイハット代わりの 8 分（ため の後半から）
        if DRUMS:
            if not intro or b >= 4:
                for k in (0, 2): add('kick', T(b, k), None, 1, 2, 0.9 * q)
                if not intro:
                    for k in (1, 3): add('snare', T(b, k), None, 1, 2, 0.8)
                for k in range(8): add('hat', T(b, k * .5), None, BEAT * .25, 1, (0.6 if k % 2 == 0 else 0.4) * q)
            if b == 7:
                for k in range(8): add('snare', T(b, 2 + k * .25), None, 1, 1, 0.3 + 0.08 * k)   # 開放の前の打ち込み
    # 旋律：金管と弦で受け渡す（8〜11 トランペット、12〜15 ヴァイオリン、16〜19 金管 2 本、20〜23 ヴァイオリン＋トランペット）
    def part(b0, bar_from, bar_to, inst, octv, amp, last=False):
        acc = 0.0; t = 0.0; seq = c['mel'] if not last else None
        if last:
            keep, s0 = [], 0
            for d, p in c['mel']:
                if s0 >= 28 - 1e-9: break
                keep.append((d, p)); s0 += d
            seq = keep + c['fin']
        for d, p in seq:
            bar = int(t // 4 + 1e-9)
            if bar_from <= bar < bar_to and p != 'r': add(inst, T(b0) + t * BEAT, m(p) + 12 * octv, d * BEAT * (0.9 if d < 1 else 1.0), 3, amp)
            t += d
    for i in (0, 1):
        b0 = 8 + 8 * i; last = i == 1
        part(b0, 0, 4, hi_brass, 0, 1.0, last); part(b0, 0, 4, 'tptst' if hi_brass == 'tpt' else 'hornst', 0, 0.35, last)
        part(b0, 4, 8, 'violin', 1, 1.0, last); part(b0, 4, 8, 'violin', 0, 0.55, last)
        if i == 1: part(b0, 0, 4, 'horn', -1, 0.6, last); part(b0, 4, 8, 'tpt', 0, 0.6, last)
    E = 24 * BAR
    ch = CH[c['end'][7]]
    for inst, n, a in (('celleg', nn(ch[0], 2), 0.9), ('cbleg', nn(ch[0], 1), 0.9), ('horn', nn(ch[1], 4), 0.7), ('tpt', nn(ch[0], 5), 0.8), ('violin', nn(ch[2], 5), 0.7)): add(inst, E, n, 2 * BEAT, 3, a)
    add('timpR', E, None, 2, 4, 1.0); add('timpL', E + .5 * BEAT, None, 2, 3, 0.8)
    if DRUMS: add('kick', E, None, 1, 3, 1.0); add('snare', E, None, 1, 3, 0.8)
    return EV
def arr1(c): return battle(c, 'tpt', 'hornst')
def arr2(c): return battle(c, 'tpt', 'tbnst')
def arr3(c): return battle(c, 'tpt', 'hornst')
REL_DB = {'snare': -9, 'kick': -8, 'hat': -16, 'timpR': -7, 'timpL': -7, 'cbleg': -6, 'celleg': -7, 'organ': -9, 'organped': -8, 'cspic': -6, 'cbspic': -6, 'cbpizz': -7, 'cbsus': -8, 'vtrem': -10, 'ctrem': -12, 'horn': 0, 'hornst': -8, 'tpt': -3, 'tptst': -9, 'tbn': -2, 'tbnst': -8, 'tuba': -6, 'violin': -2,
          'cello': -12, 'viola': -8, 'harp': -9, 'glock': -12, 'oboe': -8, 'vspic': -9, 'vaspic': -10, 'timp': -7, 'timproll': -10}
ir = n2['load'](os.path.join(HERE, '..', 'assets', 'audio', 'ir', 'ir_alley.mp3')); ir = ir / np.sqrt((ir ** 2).sum(0)).max()
def tolufs(p):
    e = subprocess.run(['ffmpeg', '-nostats', '-i', p, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', e)[-1]), float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', e)[-1])
def wavw(p, y):
    w = wave.open(p, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes()); w.close()
REP = {}
for c, arr, lead in ((C1, arr1, 'tpt'), (C2, arr2, 'tpt'), (C3, arr3, 'tpt')):
    if ONLY and c['id'] not in ONLY: continue
    BEAT = 60 / c['bpm']; BAR = 4 * BEAT; n2.update(BPM=c['bpm'], BEAT=BEAT, BAR=BAR, TOTAL=24 * BAR + 6); EV = arr(c)
    n = int((24 * BAR + 4) * SR); mix = np.zeros((n, 2)); sends = np.zeros((n, 2)); ref = None
    for name in [lead] + [k for k in EV if k != lead]:
        y = n2['render'](EV[name], INST[name], pan=PAN.get(name, 0), rel=RELS.get(name, .12), name=name)[:n]
        tier = TIER[name]; er = [(), ((0.011, 0.32), (0.019, 0.22)), ((0.023, 0.4), (0.037, 0.3))][tier]; lp = [None, 10000, 7000][tier]
        if lp: y = sosfilt(butter(2, lp / (SR / 2), 'lowpass', output='sos'), y, axis=0)
        for d, a in er: k = int(d * SR); y[k:] += y[:-k] * a
        rm = np.sqrt(np.mean(y[np.abs(y).max(1) > 1e-4] ** 2) + 1e-12)
        if ref is None: ref = rm
        y = y * (ref * 10 ** (REL_DB[name] / 20) / rm); mm = min(n, len(y)); mix[:mm] += y[:mm]
        pre = int([0, 0.012, 0.025][tier] * SR); sends[pre:mm] += y[:mm - pre] * [0.10, 0.20, 0.32][tier]
    mix += np.stack([fftconvolve(sends[:, ch], ir[:, ch % ir.shape[1]])[:n] for ch in range(2)], 1) * 0.35
    from scipy.signal import resample_poly
    gr = resample_poly(mix, 160, 441, axis=0); gr = np.round(gr / (np.abs(gr).max() + 1e-9) * 511) / 511 * np.abs(gr).max(); gr = resample_poly(gr, 441, 160, axis=0)[:len(mix)]   # DS の質感：16kHz・10bit に落とした写し
    mix[:len(gr)] += gr * 10 ** (-9 / 20)
    k = int(0.6 * SR); mix[-k:] *= np.linspace(1, 0, k)[:, None] ** 2; mix *= 0.6 / np.abs(mix).max()
    tmp = os.path.join(OUT, '_t.wav'); wavw(tmp, mix); I0, _ = tolufs(tmp); dst = os.path.join(OUT, 'theme5_%s_%s.mp3' % (c['id'], 'drum' if DRUMS else 'nodrum'))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-af', 'volume=%.2fdB,alimiter=limit=0.8:attack=1:release=50:level=false' % (-17 - I0), '-ar', str(SR), '-c:a', 'libmp3lame', '-b:a', '192k', dst], check=True); os.remove(tmp)
    import mido
    mf = mido.MidiFile(ticks_per_beat=480)
    for nm, ev in EV.items():
        tr = mido.MidiTrack(); mf.tracks.append(tr); tr.append(mido.MetaMessage('track_name', name=nm)); tr.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(c['bpm'])))
        ms = sorted([(t, 'note_on', (mm if mm is not None else 36) + OFF.get(nm, 12) if mm is not None else 36, int(min(127, 30 + 25 * v * a))) for t, mm, d, v, a in ev] + [(t + d, 'note_off', (mm + OFF.get(nm, 12)) if mm is not None else 36, 0) for t, mm, d, v, a in ev], key=lambda x: (x[0], x[1] == 'note_on')); last = 0
        for t, kk, mm, v in ms: tick = int(round(t / BEAT * 480)); tr.append(mido.Message(kk, note=mm, velocity=v, time=tick - last)); last = tick
    mf.save(os.path.join(OUT, 'theme5_%s_%s.mid' % (c['id'], 'drum' if DRUMS else 'nodrum')))
    REP[c['id']] = {'name': c['name'], 'key': c['key'], 'bpm': c['bpm'], 'sec': round(len(mix) / SR, 1), 'lufs': tolufs(dst), 'inst': sorted(EV), 'notes': sum(len(v) for v in EV.values())}
    print(c['id'], json.dumps(REP[c['id']], ensure_ascii=False), flush=True)
json.dump(REP, open(os.path.join(OUT, 'theme5_report_%s%s.json' % ('drum' if DRUMS else 'nodrum', ('_' + '_'.join(ONLY) if ONLY else ''))), 'w'), ensure_ascii=False, indent=1)
