#!/usr/bin/env python3
# sd_theme7.py（音の担当 SD、docs/170 §22）：メインテーマらしい曲調で新しく 3 案（オーナー 2026-12-16「方向性はok 電子音ぽさが結構強いね。…ポケモンの各メインテーマからインスピレーションをもらってかつ電子音ぽすぎないように」）。
#   python3 -I tools/sd_theme7.py <VSCO 2 CE（vsco-used）> <VSCO 2 CE（vsco-keys）> <VCSL> <出力の置き場> [案 …]
#   型（OK をもらった物）：ドラムが刻み、低音が 8 分で動き、主旋律が前に出る。電子音を抑える：FM シンセと 16kHz・10bit の重ねは外した。ハイハットを下げ、スネアとシンバルを太く。
#   曲調：長調。短いファンファーレの入り（ゆっくりの呼びかけ）→ 行進のような本体。旋律は全部ここで新しく自作。参考の各メインテーマの旋律・和音の流れは写さない
#     （シリーズの特徴とされる I–♭VII–I の行き来は、写しにならないよう芯には使わない。docs/170 §22.1）。
#   主旋律は金管（トランペット・ホルン）と弦（ヴァイオリン）の受け渡し。ギターの音・合成・有料の素材は使わない。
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
        'timp': Inst(J(VK, 'Percussion/Timpani/Timpani1_Hit_*.wav'), fixed=True), 'snare': Inst(J(VC, 'Membranophones/Struck Membranophones/Snare Drum, Modern 1/Snare2_HitSN_*.wav'), fixed=True), 'sroll': Inst(J(VC, 'Membranophones/Struck Membranophones/Snare Drum, Modern 1/Snare2_rollSN*.wav'), fixed=True), 'kick': Inst(J(VK, 'VSCO 1 Percussion/drums/bass/bdrum3_f*.wav'), fixed=True), 'hat': Inst(J(VC, 'Idiophones/Struck Idiophones/Hi-Hat Cymbal/HiHat_HitC_*.wav'), fixed=True), 'crash': Inst(J(VK, 'Percussion/cymbal-crash1_mf*.wav'), fixed=True), 'piano': Inst(J(VC, 'Chordophones/Zithers/Grand Piano, Kawai/Sustains/*.wav')), 'fm': Inst(J(VC, 'Electrophones/TX81Z/FM Piano/*.wav')), 'organ': Inst(J(VK, 'Keys/Organ/Loud/Rode_Man3Open_*.wav')), 'organped': Inst(J(VK, 'Keys/Organ/Loud/Rode_Pedal_*.wav')), 'timproll': Inst(J(VK, 'Percussion/Timpani/Rolls/Timpani1_Roll_*.wav'), fixed=True)}
for _k, _i in INST.items():   # 名の後ろに _ が無い物（鉄琴 glock_medium_C7.wav）も音名を読む
    if _i.fixed is None: _i.map = [(mi if mi is not None else (lambda mm: midi(mm.group(1)) if mm else None)(re.search(r'_([A-G]#?\d)\.wav$', os.path.basename(f))), v, f) for mi, v, f in _i.map]
for _k in ('organ', 'organped'):   # オルガンは番号の名（Rode_Man3Open_01＝MIDI 36。測った高さ：01→36.1、10→45.0、31→66.0、61→96.0）
    INST[_k].map = [(35 + int(re.search(r'_(\d+)\.wav$', f).group(1)), 1, f) for _m, _v, f in INST[_k].map]
OFF = {'fm': 0, 'organ': 0, 'organped': 0, 'harp': 0, 'glock': 0, 'timp': 0, 'timproll': 0}   # ほかは 12（名が 1 オクターブ低い）。鉄琴は測っていないので名のまま
TIER = {'sroll': 1, 'crash': 1, 'piano': 1, 'fm': 0, 'snare': 1, 'kick': 2, 'hat': 0, 'timpR': 2, 'timpL': 2, 'cbleg': 2, 'celleg': 1, 'organ': 1, 'organped': 2, 'violin': 0, 'vtrem': 0, 'vspic': 0, 'tpt': 0, 'tptst': 0, 'glock': 0, 'oboe': 0, 'harp': 1, 'horn': 1, 'hornst': 1, 'vaspic': 1, 'viola': 1, 'cspic': 1, 'cello': 1, 'ctrem': 1,
        'tbn': 2, 'tbnst': 2, 'tuba': 2, 'cbspic': 2, 'cbpizz': 2, 'cbsus': 2, 'timp': 2, 'timproll': 2}
PAN = {'sroll': 0.05, 'crash': -0.3, 'piano': 0.2, 'fm': -0.25, 'snare': 0.05, 'kick': 0.0, 'hat': 0.35, 'timpR': 0.6, 'timpL': -0.6, 'cbleg': 0.0, 'celleg': -0.15, 'organ': 0.0, 'organped': 0.0, 'vspic': -0.45, 'vaspic': 0.4, 'cspic': -0.25, 'cbspic': 0.05, 'cbpizz': 0.05, 'cbsus': 0.0, 'vtrem': -0.35, 'ctrem': -0.2, 'horn': 0.25, 'hornst': 0.25, 'tpt': 0.1, 'tptst': 0.1, 'tbn': -0.15,
       'tbnst': -0.15, 'tuba': 0.0, 'violin': -0.2, 'cello': -0.2, 'viola': 0.3, 'harp': 0.35, 'glock': 0.3, 'oboe': 0.25, 'timp': 0.0, 'timproll': 0.0}
RELS = {'sroll': .2, 'crash': 1.6, 'piano': .3, 'fm': .2, 'snare': .15, 'kick': .25, 'hat': .04, 'timpR': .5, 'timpL': .5, 'cbleg': .06, 'celleg': .06, 'organ': .35, 'organped': .4, 'horn': .3, 'tpt': .25, 'tbn': .3, 'tuba': .35, 'violin': .25, 'cello': .3, 'viola': .3, 'cbsus': .35, 'vtrem': .3, 'ctrem': .3, 'harp': .8, 'glock': 1.2, 'timp': .8, 'timproll': .3}
CH = {'D': ['D', 'F#', 'A'], 'Em': ['E', 'G', 'B'], 'E': ['E', 'G#', 'B'], 'C#m': ['C#', 'E', 'G#'], 'G#m': ['G#', 'B', 'D#'], 'B': ['B', 'D#', 'F#'], 'Dm': ['D', 'F', 'A'], 'Bb': ['Bb', 'D', 'F'], 'C': ['C', 'E', 'G'], 'A': ['A', 'C#', 'E'], 'Gm': ['G', 'Bb', 'D'], 'Bm': ['B', 'D', 'F#'], 'G': ['G', 'B', 'D'], 'F#': ['F#', 'A#', 'C#'],
      'Em': ['E', 'G', 'B'], 'Fm': ['F', 'Ab', 'C'], 'Db': ['Db', 'F', 'Ab'], 'Eb': ['Eb', 'G', 'Bb'], 'Bbm': ['Bb', 'Db', 'F'], 'Asus': ['A', 'D', 'E']}
FLAT = {'Bb': 'A#', 'Db': 'C#', 'Eb': 'D#', 'Ab': 'G#', 'Gb': 'F#'}
def m(n):   # 'Bb4'・'C#5' → MIDI
    mm = re.match(r'([A-G]b?#?)(-?\d)', n); p = FLAT.get(mm.group(1), mm.group(1)); return midi(p + mm.group(2))
def nn(name, octv): return m(name + str(octv))
# ── 3 案（旋律は自作。拍の長さ, 音）──
C1 = dict(id='1', name='旅立ちの風', key='D major', bpm=152, chords=['D', 'G', 'Bm', 'A', 'D', 'G', 'Em', 'A'], end=['D', 'G', 'Bm', 'A', 'D', 'G', 'A', 'D'],
  mel=[(1, 'D5'), (.5, 'A4'), (.5, 'D5'), (1, 'F#5'), (1, 'A5'), (1.5, 'G5'), (.5, 'F#5'), (1, 'E5'), (1, 'D5'), (1, 'B4'), (.5, 'C#5'), (.5, 'D5'), (1, 'E5'), (1, 'F#5'), (3, 'E5'), (1, 'A4'),
       (1, 'D5'), (.5, 'A4'), (.5, 'D5'), (1, 'F#5'), (1, 'B5'), (1.5, 'A5'), (.5, 'G5'), (1, 'F#5'), (1, 'G5'), (1, 'E5'), (.5, 'F#5'), (.5, 'G5'), (1, 'A5'), (1, 'C#5'), (4, 'D5')],
  fin=[(1, 'C#5'), (1, 'E5'), (2, 'D5')], call=['D', 'A', 'D'])
C2 = dict(id='2', name='空へ', key='G major', bpm=144, chords=['G', 'Em', 'C', 'D', 'G', 'Em', 'C', 'D'], end=['G', 'Em', 'C', 'D', 'G', 'Em', 'D', 'G'],
  mel=[(1.5, 'B4'), (.5, 'D5'), (2, 'G5'), (1, 'F#5'), (1, 'E5'), (1, 'D5'), (1, 'B4'), (1.5, 'C5'), (.5, 'E5'), (1, 'G5'), (1, 'A5'), (2, 'F#5'), (1, 'D5'), (1, 'A4'),
       (1.5, 'B4'), (.5, 'D5'), (1, 'G5'), (1, 'B5'), (1, 'A5'), (.5, 'G5'), (.5, 'F#5'), (2, 'E5'), (1, 'C5'), (1, 'E5'), (1, 'A5'), (1, 'G5'), (2, 'F#5'), (1, 'A5'), (1, 'D5')],
  fin=[(1, 'A4'), (1, 'F#4'), (2, 'G4')], call=['G', 'D', 'G'])
C3 = dict(id='3', name='はじまりの丘', key='E major', bpm=160, chords=['E', 'C#m', 'A', 'B', 'E', 'G#m', 'A', 'B'], end=['E', 'C#m', 'A', 'B', 'E', 'G#m', 'B', 'E'],
  mel=[(.75, 'B4'), (.25, 'B4'), (.5, 'E5'), (.5, 'G#5'), (1, 'B5'), (1, 'G#5'), (1, 'A5'), (.5, 'G#5'), (.5, 'F#5'), (2, 'C#5'), (.75, 'A4'), (.25, 'A4'), (.5, 'C#5'), (.5, 'E5'), (1, 'A5'), (1, 'F#5'),
       (3, 'F#5'), (1, 'D#5'), (.75, 'B4'), (.25, 'B4'), (.5, 'E5'), (.5, 'G#5'), (1, 'B5'), (1, 'E6'), (1, 'D#6'), (.5, 'C#6'), (.5, 'B5'), (2, 'G#5'), (1, 'A5'), (1, 'C#6'), (1, 'B5'), (1, 'A5'),
       (2, 'G#5'), (1, 'F#5'), (1, 'D#5')],
  fin=[(1, 'F#5'), (1, 'D#5'), (2, 'E5')], call=['E', 'B', 'E'])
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
INST['timpR'] = INST['timpL'] = INST['timp']; INST['cbleg'] = INST['cbsus']; INST['celleg'] = INST['cello']
def mainth(c):
    EV, BEAT, BAR, add, T, mel = score(c)
    I = CH[c['chords'][0]]; cr, cf = c['call'][0], c['call'][1]
    # 0〜3 小節：ファンファーレの入り（金管の呼びかけ。ゆっくりの長い音、ティンパニの転がし、スネアの転がし、シンバル）
    add('crash', T(0), None, 2, 2, 0.9); add('timproll', T(0), None, 2 * BAR, 3, 0.8)
    for inst, o, a in (('tpt', 5, 1.0), ('horn', 4, 0.8), ('tbn', 3, 0.7)):
        add(inst, T(0), nn(cr, o), 1.5 * BEAT, 3, a); add(inst, T(0, 1.5), nn(cf, o - (1 if cf in ('A', 'B') else 0)) if inst != 'tpt' else nn(cf, o - (1 if cf in ('A', 'B') else 0)), .5 * BEAT, 3, a); add(inst, T(0, 2), nn(c['call'][2], o + (1 if inst == 'tpt' else 0) - (1 if c['call'][2] in ('A', 'B') and inst == 'tpt' else 0)), 2 * BEAT, 3, a)
    for j, x in enumerate(I): add('horn', T(1), nn(x, 4), 4 * BEAT, 3, 0.6); add('tpt', T(1), nn(x, 5) if x not in ('A', 'B') else nn(x, 4), 4 * BEAT, 2, 0.45)
    add('celleg', T(1), nn(I[0], 2), 4 * BEAT, 3, 0.8); add('cbleg', T(1), nn(I[0], 1), 4 * BEAT, 3, 0.8)
    for k in range(16): add('snare', T(2, k * .25), None, 1, 1, 0.25 + 0.03 * k)
    for k in range(8): add('snare', T(3, k * .25), None, 1, 2, 0.55 + 0.05 * k)
    for x in CH[c['chords'][3]]: add('horn', T(3), nn(x, 4), 3 * BEAT, 3, 0.55)
    add('timpR', T(3, 3), None, 1, 3, 0.9); add('timpL', T(3, 3.5), None, 1, 3, 1.0)
    for b in range(4, 24):
        chs = (c['chords'] if b < 16 else c['end']); ch = CH[chs[b % 8]]; r = ch[0]; sec = b // 8
        groove = b < 8; q = 0.8 if groove else 1.0
        # ドラム（行進のような刻み）：ハイハット 8 分は弱く、キック 1・3 拍、スネア 2・4 拍＋裏の装飾、句の頭にシンバル
        for k in range(8): add('hat', T(b, k * .5), None, BEAT * .3, 1, (0.5 if k % 2 == 0 else 0.3) * q)
        for k in (0, 2): add('kick', T(b, k), None, 1, 2, 0.9 * q)
        for k in (1, 3): add('snare', T(b, k), None, 1, 3, 0.9 * q)
        if b % 2 == 1: add('snare', T(b, 3.75), None, 1, 1, 0.4)
        if b % 4 == 0: add('crash', T(b), None, 2, 2, 0.75 if b % 8 else 0.95)
        if b % 8 == 7:
            for k in range(8): add('snare', T(b, 2 + k * .25), None, 1, 2, 0.4 + 0.07 * k)
        # 低音：根とオクターブ（ときどき 5 度）を 8 分で
        lo = [0, 12, 0, 12, 7, 12, 0, 12]
        for k in range(8): add('cbleg', T(b, k * .5), nn(r, 1) + lo[k], BEAT * .5, 3, q * (1.0 if k % 2 == 0 else 0.85))
        for k in range(8): add('celleg', T(b, k * .5), nn(r, 2) + lo[k], BEAT * .5, 3 if k % 2 == 0 else 2, q * (0.75 if k % 2 == 0 else 0.6))
        # ピアノ：和音を 4 分で（行進の足取り）、弱め
        for k in range(4):
            for x in ch: add('piano', T(b, k), nn(x, 4), BEAT * .45, 2, 0.45 if k % 2 == 0 else 0.35)
        # 弦の背景（全音符）と、金管の突き（2 拍半と 4 拍の裏）
        add('viola', T(b), nn(ch[1], 4), BAR, 1, 0.35); add('violin', T(b), nn(ch[2], 4) + 12, BAR, 1, 0.28)
        for k in (2.5, 3.5): add('hornst', T(b, k), nn(ch[1], 4), .25, 3, 0.6 * q)
        if b % 4 == 0 and not groove: add('timpR', T(b), None, 1, 3, 0.7); add('timpL', T(b, .5), None, 1, 2, 0.55)
    # 主旋律：金管と弦の受け渡し（8〜11 トランペット＋ホルン、12〜15 ヴァイオリン、16〜19 トランペット＋ホルン、20〜23 ヴァイオリン＋トランペット）
    def part(b0, bf, bt, inst, octv, amp, last=False):
        seq = c['mel']
        if last:
            keep, s0 = [], 0
            for d, p in c['mel']:
                if s0 >= 28 - 1e-9: break
                keep.append((d, p)); s0 += d
            seq = keep + c['fin']
        t = 0.0
        for d, p in seq:
            if bf <= int(t // 4 + 1e-9) < bt and p != 'r': add(inst, T(b0) + t * BEAT, m(p) + 12 * octv, d * BEAT * (0.9 if d < 1 else 1.0), 3, amp)
            t += d
    for i in (0, 1):
        b0 = 8 + 8 * i; last = i == 1
        part(b0, 0, 4, 'tpt', 0, 1.0, last); part(b0, 0, 4, 'horn', -1, 0.6, last)
        part(b0, 4, 8, 'violin', 1, 1.0, last); part(b0, 4, 8, 'violin', 0, 0.6, last)
        if i == 1: part(b0, 4, 8, 'tpt', 0, 0.55, last)
    E = 24 * BAR; ch = CH[c['end'][7]]
    for x in ch: add('horn', E, nn(x, 4), 3 * BEAT, 3, 0.7); add('piano', E, nn(x, 4), 3 * BEAT, 3, 0.6)
    add('tpt', E, nn(ch[0], 5) if ch[0] not in ('A', 'B') else nn(ch[0], 4), 3 * BEAT, 3, 0.9); add('violin', E, nn(ch[2], 5), 3 * BEAT, 3, 0.7)
    add('celleg', E, nn(ch[0], 2), 3 * BEAT, 3, 0.9); add('cbleg', E, nn(ch[0], 1), 3 * BEAT, 3, 0.9)
    add('timpR', E, None, 2, 4, 0.9); add('timpL', E + .5 * BEAT, None, 2, 3, 0.7); add('kick', E, None, 1, 3, 1.0); add('snare', E, None, 1, 3, 0.9); add('crash', E, None, 2, 3, 1.0)
    return EV
def arr1(c): return mainth(c)
def arr2(c): return mainth(c)
def arr3(c): return mainth(c)
REL_DB = {'sroll': -9, 'crash': -9, 'piano': -9, 'fm': -5, 'snare': -4, 'kick': -5, 'hat': -16, 'timpR': -7, 'timpL': -7, 'cbleg': -3, 'celleg': -5, 'organ': -9, 'organped': -8, 'cspic': -6, 'cbspic': -6, 'cbpizz': -7, 'cbsus': -8, 'vtrem': -10, 'ctrem': -12, 'horn': 0, 'hornst': -8, 'tpt': -3, 'tptst': -9, 'tbn': -2, 'tbnst': -8, 'tuba': -6, 'violin': -2,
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
    k = int(0.6 * SR); mix[-k:] *= np.linspace(1, 0, k)[:, None] ** 2; mix *= 0.6 / np.abs(mix).max()
    tmp = os.path.join(OUT, '_t.wav'); wavw(tmp, mix); I0, _ = tolufs(tmp); dst = os.path.join(OUT, 'theme7_%s.mp3' % c['id'])
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-af', 'volume=%.2fdB,alimiter=limit=0.8:attack=1:release=50:level=false' % (-17 - I0), '-ar', str(SR), '-c:a', 'libmp3lame', '-b:a', '192k', dst], check=True); os.remove(tmp)
    import mido
    mf = mido.MidiFile(ticks_per_beat=480)
    for nm, ev in EV.items():
        tr = mido.MidiTrack(); mf.tracks.append(tr); tr.append(mido.MetaMessage('track_name', name=nm)); tr.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(c['bpm'])))
        ms = sorted([(t, 'note_on', (mm if mm is not None else 36) + OFF.get(nm, 12) if mm is not None else 36, int(min(127, 30 + 25 * v * a))) for t, mm, d, v, a in ev] + [(t + d, 'note_off', (mm + OFF.get(nm, 12)) if mm is not None else 36, 0) for t, mm, d, v, a in ev], key=lambda x: (x[0], x[1] == 'note_on')); last = 0
        for t, kk, mm, v in ms: tick = int(round(t / BEAT * 480)); tr.append(mido.Message(kk, note=mm, velocity=v, time=tick - last)); last = tick
    mf.save(os.path.join(OUT, 'theme7_%s.mid' % c['id']))
    REP[c['id']] = {'name': c['name'], 'key': c['key'], 'bpm': c['bpm'], 'sec': round(len(mix) / SR, 1), 'lufs': tolufs(dst), 'inst': sorted(EV), 'notes': sum(len(v) for v in EV.values())}
    print(c['id'], json.dumps(REP[c['id']], ensure_ascii=False), flush=True)
json.dump(REP, open(os.path.join(OUT, 'theme7_report%s.json' % ('_' + '_'.join(ONLY) if ONLY else '')), 'w'), ensure_ascii=False, indent=1)
