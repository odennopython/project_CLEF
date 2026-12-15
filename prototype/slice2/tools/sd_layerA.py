#!/usr/bin/env python3
# sd_layerA.py（音の担当 SD、docs/170 §11.4）：主題 A（168BPM、オーナー 2026-12-15 に決定）に楽器を重ねる。「重ねる前」＝narrow_A_168（ピアノだけ）と同じピアノの上に足す。
#   python3 -I tools/sd_layerA.py <Upright Piano の置き場> <VSCO 2 CE（弦・木管・打楽器）の置き場> <出力の置き場>
#   素材：VSCO 2 CE（CC0）の録音の 1 音を楽譜の時刻に置くだけ。発振器は使わない（docs/01 2026-12-09）。残響は録った路地の応答（ir_alley、CC0）。
#   形：8 小節×2 回。1 回目＝ピアノ＋床（チェロ・ヴィオラ）＋大太鼓の頭だけ。2 回目＝全部（打ち物の刻み、ピチカートの 8 分、主旋律の長い音を
#       ヴァイオリンで重ねる、笛が長い音で応える）。終わりは主音 E の和音にティンパニ。
#   大きさ：仕上げは narrow_A_168 と同じ（ffmpeg loudnorm I=−18、真のピーク −1.5）。前と後を同じ大きさで比べる。
import os, sys, json, subprocess
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
HERE = os.path.dirname(os.path.abspath(__file__)); PIANO, VS, OUT = (os.path.abspath(a) for a in sys.argv[1:4]); os.makedirs(OUT, exist_ok=True)
LOOP = os.environ.get('LOOP') == '1'   # 遊びのループ用（タイトル・ホーム）：終わりの和音を付けず、16 小節ちょうどに切って尾を頭へ重ねる（docs/170 §16）
NODRUM = os.environ.get('DRUMS') == '0'   # オーナー 2026-12-15「主題 後 太鼓はなしで」：打楽器を全部抜き、厚みの段差と終わりの重みを弦と笛の書き方で補う（docs/170 §11.5）
os.environ['TEMPO'] = '168'; os.environ['ONLY'] = 'A'; os.environ['RULES'] = '1'
# ピアノ（前と同じ鳴らし方）：sd_cands2.py の定義を借りる
src = open(os.path.join(HERE, 'sd_cands2.py'), encoding='utf8').read(); n1 = {'__name__': 'c2', '__file__': os.path.join(HERE, 'sd_cands2.py')}
sys.argv = ['sd_cands2.py', PIANO, OUT]; exec(compile(src[:src.index('\ndef bars_of')], 'sd_cands2', 'exec'), n1)
X = [c for c in n1['X'] if c[0] == 'A'][0]; BPM = n1['BPM']; BEAT = 60 / BPM; BAR = 4 * BEAT
piano, pev = n1['render']((X[0] + '_168',) + tuple(X[1:])); SR = n1['SR']
# 録音の楽器：sd_score.py の定義（Inst・render・決まり 6〜10）を借りる
src = open(os.path.join(HERE, 'sd_score.py'), encoding='utf8').read(); n2 = {'__name__': 's', '__file__': os.path.join(HERE, 'sd_score.py')}
sys.argv = ['sd_score.py', VS, OUT]; exec(compile(src[:src.index('\nT = lambda')], 'sd_score', 'exec'), n2)
n2.update(BPM=BPM, BEAT=BEAT, BAR=BAR, TOTAL=16 * BAR + 2 * BEAT)
midi = n2['midi']; Inst = n2['Inst']
CHS = X[3]; MEL = X[4]   # 和音 8 つ・旋律（拍, 音）
ROOT = {'E': ('E2', 'B2'), 'A': ('A2', 'E3'), 'B': ('B1', 'F#2'), 'Em': ('E2', 'B2'), 'D': ('D2', 'A2')}
TONES = {'E': ['E', 'B', 'E'], 'A': ['A', 'E', 'A'], 'B': ['B', 'F#', 'B'], 'Em': ['E', 'B', 'E'], 'D': ['D', 'A', 'D']}
EV = {}
def add(inst, t, n, d, vel=2, amp=1.0):
    if NODRUM and inst in ('bdrum', 'logh', 'logl', 'timp'): return
    EV.setdefault(inst, []).append((t, midi(n) if isinstance(n, str) else n, d, vel, amp))
T = lambda bar, beat=0.0: bar * BAR + beat * BEAT
for rep in range(2):
    full = rep == 1
    for i, c in enumerate(CHS):
        b = rep * 8 + i; r, f = ROOT[c]
        add('cello', T(b), r, BAR, 1, 0.75 if not full else 0.9); add('viola', T(b), f, BAR, 1, 0.45 if not full else 0.6)   # 床
        add('bdrum', T(b, 0), None, 1, 4 if not full else 5, 0.8 if not full else 1.0)   # 大太鼓の頭
        if full:   # 打ち物の刻み（168BPM なので sd_score より間を空ける）
            add('bdrum', T(b, 2.5), None, 1, 3, 0.55)
            for k, a in ((1, .45), (3, .5), (3.5, .35)): add('logh', T(b, k), None, .3, 2, a)
            add('logl', T(b, 2), None, .3, 2, .45)
            tn = TONES[c]   # ピチカートの 8 分（根・5 度・オクターブ・5 度）とチェロのピチカートの拍の頭
            for k in range(8): add('vpizz', T(b, k * .5), midi(tn[[0, 1, 2, 1][k % 4]] + ('3' if k % 4 != 2 else '4')), .3, 1 if k % 2 else 2, 0.7 if k % 2 else 0.9)
            add('cpizz', T(b, 0), r, .6, 2, 0.9)
        if NODRUM and not full and i >= 4:   # 太鼓なし：1 回目の後半からピチカートを 4 分で薄く入れ、2 回目の 8 分へ段を付けずにつなぐ
            tn = TONES[c]
            for k in range(4): add('vpizz', T(b, k), midi(tn[[0, 1, 0, 1][k]] + '3'), .3, 1, 0.45 + 0.05 * (i - 4))
        if NODRUM and full: add('cpizz', T(b, 2), r, .6, 1, 0.7)   # 太鼓なし：2 回目は 3 拍目にもチェロのピチカート（拍の押し）
        if NODRUM and i % 4 == 3: add('cpizz', T(b, 3), r, .4, 2, 0.8); add('cpizz', T(b, 3.5), f, .4, 2, 0.9)   # 4 小節ごとの句の送り（前はティンパニの「ドコ」）を、チェロのピチカートの 2 音で
        if i % 4 == 3: add('timp', T(b, 3), None, 1, 3, .7 if not full else .85); add('timp', T(b, 3.5), None, 1, 3, .8 if not full else .95)   # 4 小節ごとの「ドコ」
    if full:
        t = 0.0   # 主旋律の長い音（1 拍以上）をヴァイオリンで重ねる
        for d, p in MEL:
            if p != 'r' and d >= 1: add('violin', rep * 8 * BAR + t * BEAT, p, d * BEAT, 1, 0.6)
            t += d
        for bb, n, d in ((1, 'C#6', 2), (3, 'F#5', 2), (5, 'A5', 2), (7, 'B5', 2)): add('flute', T(8 + bb, 2), n, d * BEAT, 1, 0.75)   # 旋律の伸ばしの所に笛が応える
        for j, n in enumerate(['E5', 'F#5', 'A5', 'B5']): add('fstac', T(8 + 6, 3 + j * .25), n, .2, 2, .6)   # 終わりの句の前の駆け上がり
if NODRUM and not LOOP:   # 終わりの重み：太鼓の代わりに、弦を広げて長く（チェロ E2・E3、ヴィオラ B2・B3、ヴァイオリン E5・B4、笛 B5）とピチカートの頭
    for inst, n, a in (('cello', 'E2', 1.0), ('cello', 'E3', 0.6), ('viola', 'B2', 0.7), ('viola', 'B3', 0.5), ('violin', 'E5', 0.7), ('violin', 'B4', 0.5), ('flute', 'B5', 0.6)): add(inst, T(16), n, 3 * BEAT, 2, a)
    add('cpizz', T(16), 'E2', .8, 3, 1.0); add('vpizz', T(16), 'E4', .4, 2, 0.8)
if not LOOP: add('timp', T(16), None, 2, 4, 1.0); add('cello', T(16), 'E2', 2 * BEAT, 2, 1.0); add('viola', T(16), 'B2', 2 * BEAT, 2, 0.7); add('bdrum', T(16), None, 1, 5, 0.9)   # 終わりの主音
INST = {'cello': Inst('Strings/Cello Section/susvib/*.wav'), 'viola': Inst('Strings/Viola Section/susvib/*.wav'), 'bdrum': Inst('Percussion/BDrumNewhit_*.wav', fixed=True),
        'logh': Inst('Percussion/LogDrumHi_*.wav', fixed=True), 'logl': Inst('Percussion/LogDrumLo_*.wav', fixed=True), 'timp': Inst('Percussion/Timpani/Timpani1_Hit_*.wav', fixed=True),
        'flute': Inst('Woodwinds/Flute/susNV/*.wav'), 'fstac': Inst('Woodwinds/Flute/stac/*.wav'), 'vpizz': Inst('Strings/Violin Section/Pizz/*.wav'),
        'cpizz': Inst('Strings/Cello Section/pizzT/*.wav'), 'violin': Inst('Strings/Violin Section/susVib/*.wav')}
# 群れの大きさ（ピアノの RMS に対する dB。ピアノが主、床と打ち物は下）
REL_DB = {'cello': -11, 'viola': -14, 'bdrum': -9, 'logh': -16, 'logl': -16, 'timp': -11, 'vpizz': -16, 'cpizz': -15, 'violin': -12, 'flute': -14, 'fstac': -17}
PAN = {'cello': -0.2, 'viola': 0.25, 'bdrum': 0.0, 'logh': 0.35, 'logl': -0.3, 'timp': -0.1, 'flute': 0.3, 'fstac': 0.3, 'vpizz': -0.35, 'cpizz': -0.15, 'violin': -0.1}   # sd_score と同じ
RELS = {'cello': .5, 'viola': .5, 'flute': .25, 'violin': .3, 'bdrum': .8, 'timp': .8}; TIER = n2['TIER']
ir = n2['load'](os.path.join(HERE, '..', 'assets', 'audio', 'ir', 'ir_alley.mp3')); ir = ir / np.sqrt((ir ** 2).sum(0)).max()
n = len(piano) + int(3 * SR); mix = np.zeros((n, 2)); mix[:len(piano)] += piano; sends = np.zeros((n, 2))
rms = lambda x: np.sqrt(np.mean(x[np.abs(x).max(1) > 1e-4] ** 2) + 1e-12)
pr = rms(piano); stat = {}
for name, ev in EV.items():
    y = n2['render'](ev, INST[name], pan=PAN.get(name, 0), rel=RELS.get(name, .15), name=name)
    tier = TIER[name]; er = [(), ((0.011, 0.32), (0.019, 0.22)), ((0.023, 0.4), (0.037, 0.3))][tier]; lp = [None, 10000, 7000][tier]   # 奥行き 3 段（sd_score の決まり 10）
    if lp: y = sosfilt(butter(2, lp / (SR / 2), 'lowpass', output='sos'), y, axis=0)
    for d, a in er: k = int(d * SR); y[k:] += y[:-k] * a
    g = pr * 10 ** (REL_DB[name] / 20) / rms(y); y = y[:n] * g; m = min(n, len(y)); mix[:m] += y[:m]
    pre = int([0, 0.012, 0.025][tier] * SR); sends[pre:m] += y[:m - pre] * [0.10, 0.20, 0.32][tier]; stat[name] = len(ev)
wet = np.stack([fftconvolve(sends[:, c], ir[:, c % ir.shape[1]])[:n] for c in range(2)], 1); mix += wet
if LOOP:   # 16 小節ちょうど。尾（残響・伸び）は頭へ重ねる（継ぎ目で切れない）。書き出しは WAV（AAC にするのは呼んだ側）
    nL = int(round(16 * BAR * SR)); y = mix[:nL].copy(); tl = mix[nL:]; y[:min(len(tl), nL)] += tl[:nL]; y *= 0.6 / np.abs(y).max()
    import wave; w = wave.open(os.path.join(OUT, 'theme_a_loop.wav'), 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes()); w.close()
    print(json.dumps({'loop_sec': round(nL / SR, 4), 'bars': 16, 'bpm': BPM})); sys.exit(0)
mix = mix[:int((16 * BAR + (3.2 if NODRUM else 2.6)) * SR)]; k = int(0.4 * SR); mix[-k:] *= np.linspace(1, 0, k)[:, None]
mix *= 0.6 / np.abs(mix).max()
name = 'narrow_A_168_nodrum' if NODRUM else 'narrow_A_168_layered'; n1['wav'](os.path.join(OUT, name + '.mp3'), mix)
import mido
mf = mido.MidiFile(ticks_per_beat=480)
for nm, ev in [('piano', [(st, m, d, v) for st, m, d, v, w in pev])] + [(k, [(t, (m if m is not None else 36), d, 0.3 + 0.15 * vel * a) for t, m, d, vel, a in v]) for k, v in EV.items()]:
    tr = mido.MidiTrack(); mf.tracks.append(tr); tr.append(mido.MetaMessage('track_name', name=nm)); tr.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(BPM)))
    msgs = sorted([(max(0, t), 'note_on', m, int(min(127, 30 + 90 * v))) for t, m, d, v in ev] + [(max(0, t) + d, 'note_off', m, 0) for t, m, d, v in ev], key=lambda x: (x[0], x[1] == 'note_on')); last = 0
    for t, kk, m, v in msgs: tick = int(round(t / BEAT * 480)); tr.append(mido.Message(kk, note=m, velocity=v, time=tick - last)); last = tick
mf.save(os.path.join(OUT, name + '.mid'))
print(json.dumps({'bpm': BPM, 'sec': round(len(mix) / SR, 1), 'notes': stat}))
