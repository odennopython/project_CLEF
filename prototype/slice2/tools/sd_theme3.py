#!/usr/bin/env python3
# sd_theme3.py（音の担当 SD、docs/170 §18）：メインテーマ 3 案の編成替え（オーナー 2026-12-16「ギターみたいなのいらないね、楽器もポケモンの原曲をリスペクトして」）。
#   旋律・和音・形は sd_theme2.py と同じ。はじく音・短く撥ねる刻み（ピチカート・ハープ・スピッカート）を全部外し、オルガン・持続とトレモロの弦・金管・ティンパニで鳴らす。
#   python3 -I tools/sd_theme3.py <VSCO 2 CE（vsco-used）> <VSCO 2 CE（vsco-keys）> <出力の置き場> [案の番号 …]
#   オーナー：『ダイヤモンド・パール』の決戦の曲から「パクるというよりもインスピレーションをもらう感じ」。
#   守る事（docs/01 2026-12-15）：元曲の旋律・音型・リフ・和音と音色の組み合わせを写さない。採譜しない。元曲の音源を使わない。借りるのは曲の性格だけ
#     （速さの感じ・切迫感・重い低音と高い音の対比・盛り上げの運び）。旋律はここに書いた自作。
#   形（3 案とも 24 小節、題の画面と戦いの両方に使える骨格）：0〜7 溜め（低い刻みと高い持続だけ＝題の画面のループにも）→ 8〜15 主題 → 16〜23 主題を高く・厚く（終わりは主音で閉じる）
#   素材：VSCO 2 CE（CC0）の録音の 1 音を楽譜の時刻に置く。発振器は使わない。音の高さの名の補正（docs/170 §16.2）：ハープだけ 0、ほかは −12 半音
#   出す物：<出力>/theme3_<案>.mp3（I −17 LUFS）・theme3_<案>.mid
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
        'timp': Inst(J(VK, 'Percussion/Timpani/Timpani1_Hit_*.wav'), fixed=True), 'organ': Inst(J(VK, 'Keys/Organ/Loud/Rode_Man3Open_*.wav')), 'organped': Inst(J(VK, 'Keys/Organ/Loud/Rode_Pedal_*.wav')), 'timproll': Inst(J(VK, 'Percussion/Timpani/Rolls/Timpani1_Roll_*.wav'), fixed=True)}
for _k, _i in INST.items():   # 名の後ろに _ が無い物（鉄琴 glock_medium_C7.wav）も音名を読む
    if _i.fixed is None: _i.map = [(mi if mi is not None else (lambda mm: midi(mm.group(1)) if mm else None)(re.search(r'_([A-G]#?\d)\.wav$', os.path.basename(f))), v, f) for mi, v, f in _i.map]
for _k in ('organ', 'organped'):   # オルガンは番号の名（Rode_Man3Open_01＝MIDI 36。測った高さ：01→36.1、10→45.0、31→66.0、61→96.0）
    INST[_k].map = [(35 + int(re.search(r'_(\d+)\.wav$', f).group(1)), 1, f) for _m, _v, f in INST[_k].map]
OFF = {'organ': 0, 'organped': 0, 'harp': 0, 'glock': 0, 'timp': 0, 'timproll': 0}   # ほかは 12（名が 1 オクターブ低い）。鉄琴は測っていないので名のまま
TIER = {'organ': 1, 'organped': 2, 'violin': 0, 'vtrem': 0, 'vspic': 0, 'tpt': 0, 'tptst': 0, 'glock': 0, 'oboe': 0, 'harp': 1, 'horn': 1, 'hornst': 1, 'vaspic': 1, 'viola': 1, 'cspic': 1, 'cello': 1, 'ctrem': 1,
        'tbn': 2, 'tbnst': 2, 'tuba': 2, 'cbspic': 2, 'cbpizz': 2, 'cbsus': 2, 'timp': 2, 'timproll': 2}
PAN = {'organ': 0.0, 'organped': 0.0, 'vspic': -0.45, 'vaspic': 0.4, 'cspic': -0.25, 'cbspic': 0.05, 'cbpizz': 0.05, 'cbsus': 0.0, 'vtrem': -0.35, 'ctrem': -0.2, 'horn': 0.25, 'hornst': 0.25, 'tpt': 0.1, 'tptst': 0.1, 'tbn': -0.15,
       'tbnst': -0.15, 'tuba': 0.0, 'violin': -0.2, 'cello': -0.2, 'viola': 0.3, 'harp': 0.35, 'glock': 0.3, 'oboe': 0.25, 'timp': 0.0, 'timproll': 0.0}
RELS = {'organ': .35, 'organped': .4, 'horn': .3, 'tpt': .25, 'tbn': .3, 'tuba': .35, 'violin': .25, 'cello': .3, 'viola': .3, 'cbsus': .35, 'vtrem': .3, 'ctrem': .3, 'harp': .8, 'glock': 1.2, 'timp': .8, 'timproll': .3}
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
C3 = dict(id='3', name='影の柱', key='F minor', bpm=152, chords=['Fm', 'Db', 'Eb', 'C', 'Fm', 'Db', 'Bbm', 'C'], end=['Fm', 'Db', 'Eb', 'C', 'Fm', 'Db', 'C', 'Fm'],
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
def base(c, add, T, BEAT, BAR, b, sec, ch, r, q=1.0):   # 3 案に共通の下地：オルガン（手鍵盤の和音・足鍵盤の根）、コントラバスの持続、チェロのトレモロ
    add('organped', T(b), nn(r, 2), BAR, 1, 0.8 * q); add('cbsus', T(b), nn(r, 1), BAR, 2, 0.6 * q)
    for i, x in enumerate(ch): add('organ', T(b), nn(x, 4) if i else nn(x, 3) + 12, BAR, 1, 0.55 * q)
    if sec >= 1: add('ctrem', T(b), nn(ch[1], 3), BAR, 2, 0.5)
def arr1(c):   # 刻の坂：前の低い刻み（チェロ・コントラバスのスピッカート 3-3-2）を外し、3-3-2 はティンパニと短い金管の突きで。高いヴァイオリンのトレモロの持続は残す
    EV, BEAT, BAR, add, T, mel = score(c)
    for b in range(24):
        ch = CH[(c['chords'] if b < 16 else c['end'])[b % 8]]; r = ch[0]; sec = b // 8; q = 0.6 if sec == 0 else 1.0
        base(c, add, T, BEAT, BAR, b, sec, ch, r, q)
        for k in (0, 1.5, 3): add('timp', T(b, k), None, 1, 3 if k == 0 else 2, (1.0 if k == 0 else 0.7) * q)
        add('vtrem', T(b), nn(ch[2], 5) if sec < 2 else nn(ch[0], 6), BAR, 1 if sec == 0 else 2, 0.5 if sec == 0 else 0.7)
        if sec == 0 and b % 2 == 1: add('horn', T(b, 2), nn(ch[0], 4), 2 * BEAT, 1, 0.5)
        if sec >= 1: add('tbn', T(b), nn(r, 2), 4 * BEAT, 2, 0.6)
        if sec == 2:
            for k in (1.5, 3): add('hornst', T(b, k), nn(ch[1], 4), .25, 3, 0.7); add('tptst', T(b, k), nn(ch[0], 5), .25, 3, 0.6)
        if b % 8 == 7: add('timproll', T(b, 2), None, 2 * BEAT, 3, 0.8)
    mel(8, 'horn', 0, 1.0, long_only=True); mel(8, 'viola', 0, 0.6)
    E = 24 * BAR
    for inst, n, a in (('cbsus', 'D1', 0.9), ('organped', 'D2', 0.9), ('organ', 'D4', 0.7), ('organ', 'F4', 0.6), ('organ', 'A4', 0.6), ('tbn', 'A2', 0.7), ('horn', 'F4', 0.7), ('tpt', 'D5', 0.7), ('violin', 'A5', 0.7), ('vtrem', 'D6', 0.6)): add(inst, E, n, 3 * BEAT, 3, a)
    add('timp', E, None, 2, 4, 1.0)
    mel(16, 'violin', 1, 1.0, last=True); mel(16, 'tpt', 0, 0.75, last=True, long_only=True)
    return EV
def arr2(c):   # 裂ける空：前のヴァイオリン・ヴィオラのスピッカートの 16 分とコントラバスのピチカートを外し、16 分はヴァイオリンのトレモロ、拍の押しはティンパニと金管の裏拍の突きで
    EV, BEAT, BAR, add, T, mel = score(c)
    for b in range(24):
        ch = CH[(c['chords'] if b < 16 else c['end'])[b % 8]]; r = ch[0]; sec = b // 8
        base(c, add, T, BEAT, BAR, b, sec, ch, r, 0.7 if sec == 0 else 1.0)
        if sec >= 1 or b >= 4: add('vtrem', T(b), nn(ch[2], 5), BAR, 2, 0.6 if sec == 0 else 0.8)
        if sec >= 1: add('vtrem', T(b), nn(ch[0], 5), BAR, 2, 0.6)
        for k in (0, 2): add('timp', T(b, k), None, 1, 3 if k == 0 else 2, 0.9 if k == 0 else 0.7)
        if sec >= 1:
            for k in (1.5, 3.5): add('tbnst', T(b, k), nn(r, 2), .2, 3, 0.8); add('hornst', T(b, k), nn(ch[1], 3) + 12, .2, 3, 0.6)
        if sec == 2:
            add('tuba', T(b), nn(r, 1), 2 * BEAT, 2, 0.7)
            for k in (0, 2.5): add('tptst', T(b, k), nn(ch[0], 5) if ch[0] not in ('A', 'B') else nn(ch[0], 4), .2, 3, 0.8)
            add('horn', T(b), nn(ch[1], 4), 4 * BEAT, 2, 0.6)
        if sec == 0 and b % 4 == 3: add('hornst', T(b, 3), nn(ch[0], 4), .2, 3, 0.8); add('hornst', T(b, 3.5), nn(ch[0], 4), .2, 3, 0.9)
        if b % 8 == 7: add('timproll', T(b, 2), None, 2 * BEAT, 3, 0.8)
    mel(8, 'tpt', 0, 0.9); mel(8, 'horn', -1, 0.7, long_only=True)
    E = 24 * BAR
    for inst, n, a in (('tuba', 'B0', 0.9), ('organped', 'B1', 0.9), ('organ', 'B3', 0.7), ('organ', 'D4', 0.6), ('organ', 'F#4', 0.6), ('horn', 'F#4', 0.8), ('tpt', 'B4', 0.8), ('violin', 'D6', 0.7), ('violin', 'B5', 0.7)): add(inst, E, n, 3 * BEAT, 3, a)
    add('timp', E, None, 2, 4, 1.0)
    mel(16, 'violin', 1, 1.0, last=True); mel(16, 'violin', 0, 0.6, last=True); mel(16, 'tpt', 0, 0.7, last=True, long_only=True)
    return EV
def arr3(c):   # 影の柱：前のハープの 8 分の回りを外し、高い所はヴァイオリンのトレモロと鉄琴の長い音、低い所はオルガンの足鍵盤とチューバ。ティンパニは残す
    EV, BEAT, BAR, add, T, mel = score(c)
    for b in range(24):
        ch = CH[(c['chords'] if b < 16 else c['end'])[b % 8]]; r = ch[0]; sec = b // 8
        base(c, add, T, BEAT, BAR, b, sec, ch, r, 0.8 if sec == 0 else 1.0)
        add('tuba', T(b), nn(r, 1), 4 * BEAT, 2, 0.8)
        add('vtrem', T(b), nn(ch[2], 5) + (12 if sec == 2 else 0), BAR, 1 if sec == 0 else 2, 0.5 if sec == 0 else 0.7)
        if b % 4 == 3: add('timproll', T(b, 2), None, 2 * BEAT, 3, 0.8)
        if sec >= 1 and b % 2 == 0: add('timp', T(b), None, 1, 3 if sec == 2 else 2, 0.9)
        if sec == 2: add('glock', T(b), nn(ch[0], 6), 1, 2, 0.5)
    mel(8, 'tbn', -1, 1.0); mel(8, 'horn', -1, 0.5, long_only=True)
    mel(16, 'horn', 0, 1.0, last=True); mel(16, 'violin', 1, 0.8, last=True, long_only=True); mel(16, 'violin', 0, 0.6, last=True)
    E = 24 * BAR
    add('timp', E, None, 2, 4, 1.0); add('tuba', E, nn('F', 1), 3 * BEAT, 3, 0.9); add('organped', E, 'F2', 3 * BEAT, 3, 0.9)
    for x in ('F4', 'Ab4', 'C5'): add('organ', E, x, 3 * BEAT, 2, 0.6)
    return EV
REL_DB = {'organ': -9, 'organped': -8, 'cspic': -6, 'cbspic': -6, 'cbpizz': -7, 'cbsus': -8, 'vtrem': -10, 'ctrem': -12, 'horn': 0, 'hornst': -8, 'tpt': -3, 'tptst': -9, 'tbn': -2, 'tbnst': -8, 'tuba': -6, 'violin': -2,
          'cello': -12, 'viola': -8, 'harp': -9, 'glock': -12, 'oboe': -8, 'vspic': -9, 'vaspic': -10, 'timp': -7, 'timproll': -10}
ir = n2['load'](os.path.join(HERE, '..', 'assets', 'audio', 'ir', 'ir_alley.mp3')); ir = ir / np.sqrt((ir ** 2).sum(0)).max()
def tolufs(p):
    e = subprocess.run(['ffmpeg', '-nostats', '-i', p, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', e)[-1]), float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', e)[-1])
def wavw(p, y):
    w = wave.open(p, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes()); w.close()
REP = {}
for c, arr, lead in ((C1, arr1, 'horn'), (C2, arr2, 'tpt'), (C3, arr3, 'tbn')):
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
    k = int(0.6 * SR); mix[-k:] *= np.linspace(1, 0, k)[:, None] ** 2; mix *= 0.6 / np.abs(mix).max()
    tmp = os.path.join(OUT, '_t.wav'); wavw(tmp, mix); I0, _ = tolufs(tmp); dst = os.path.join(OUT, 'theme3_%s.mp3' % c['id'])
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-af', 'volume=%.2fdB,alimiter=limit=0.8:attack=1:release=50:level=false' % (-17 - I0), '-ar', str(SR), '-c:a', 'libmp3lame', '-b:a', '192k', dst], check=True); os.remove(tmp)
    import mido
    mf = mido.MidiFile(ticks_per_beat=480)
    for nm, ev in EV.items():
        tr = mido.MidiTrack(); mf.tracks.append(tr); tr.append(mido.MetaMessage('track_name', name=nm)); tr.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(c['bpm'])))
        ms = sorted([(t, 'note_on', (mm if mm is not None else 36) + OFF.get(nm, 12) if mm is not None else 36, int(min(127, 30 + 25 * v * a))) for t, mm, d, v, a in ev] + [(t + d, 'note_off', (mm + OFF.get(nm, 12)) if mm is not None else 36, 0) for t, mm, d, v, a in ev], key=lambda x: (x[0], x[1] == 'note_on')); last = 0
        for t, kk, mm, v in ms: tick = int(round(t / BEAT * 480)); tr.append(mido.Message(kk, note=mm, velocity=v, time=tick - last)); last = tick
    mf.save(os.path.join(OUT, 'theme3_%s.mid' % c['id']))
    REP[c['id']] = {'name': c['name'], 'key': c['key'], 'bpm': c['bpm'], 'sec': round(len(mix) / SR, 1), 'lufs': tolufs(dst), 'inst': sorted(EV), 'notes': sum(len(v) for v in EV.values())}
    print(c['id'], json.dumps(REP[c['id']], ensure_ascii=False), flush=True)
json.dump(REP, open(os.path.join(OUT, 'theme3_report%s.json' % ('_' + '_'.join(ONLY) if ONLY else '')), 'w'), ensure_ascii=False, indent=1)
