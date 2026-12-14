#!/usr/bin/env python3
# sd_cands.py（音の担当 SD、docs/179 §9.3 の決まり 1〜9、docs/170 §10）：主題の候補（4 小節）を 10 本、ピアノ 1 つで鳴らす。オーナーが 1〜2 本を選ぶ。
#   python3 -I tools/sd_cands.py <VSCO 2 CE の Upright Piano の置き場> <出力の置き場>
#   決まりの当て方：
#     2 和音を塊にしない＝左手は分散（根・5 度・10 度・5 度など）、隣の和音とは近い音でつなぐ
#     3 4 分音符だけにしない＝符点・8 分・16 分・掛留を混ぜる（検査で拍の型の種類と 4 分音符の割合を数える）
#     4 旋律の幅＝主旋律は 1 オクターブ半（18 半音）を目安。4 小節の候補なので 12 半音以上を合格の線にし、数を報告する
#     6 強弱の線＝句の山（一番高い音）へ向けて膨らませ、終わりで引く（ベロシティを線で。ピアノなので CC1・CC11 の代わりに打鍵の強さ）
#     8 ずらし＝AR(1)（係数 0.9、1 音ごと）でゆっくり揺れる ±12ms。でたらめなずれにしない
#     9 同じ標本を続けない＝ピアノは替えの録音が 1 つなので、読み始めを 0〜4ms・音程を ±3 セントで替える
#   出す物：<出力>/cand_XX.mp3（4 小節を 2 回、120BPM で 16 秒）、cand_XX.mid、cands_check.json（music21・muspy の検査の数）
import os, re, sys, json, glob, subprocess, math
from fractions import Fraction
import numpy as np
from scipy.signal import resample_poly

P, OUT = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2]); os.makedirs(OUT, exist_ok=True)
SR, BPM = 44100, 120; BEAT = 60 / BPM
NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def midi(n): m = re.match(r'([A-G])(#|b)?(-?\d)', n); return 12 * (int(m.group(3)) + 1) + NOTE[m.group(1)] + {'#': 1, 'b': -1, None: 0}[m.group(2)]

# ── 候補（旋律は (長さ拍, 音) の並び、'r'＝休み。和音は 1 小節ずつ。scale は検査用の音の組）──
YO = ['E', 'F#', 'A', 'B', 'C#']; IN = ['E', 'F', 'A', 'B', 'C']; YO_D = ['E', 'F#', 'G', 'A', 'B', 'D']   # 陽音階・都節（陰）・陽に短 3 度を混ぜた物
C = [
 ('01', '風の動機（陽、上って下りる）', YO, ['E', 'A', 'F#m', 'B'],
  [(.5,'E4'),(.5,'F#4'),(1,'A4'),(.75,'B4'),(.25,'C#5'),(1,'B4'), (1.5,'E5'),(.5,'C#5'),(1,'B4'),(1,'A4'), (.5,'F#4'),(.5,'A4'),(1,'B4'),(.5,'A4'),(.5,'F#4'),(1,'E4'), (3,'B3'),(1,'r')]),
 ('02', '跳ね上がる呼び声（陽、6 度の跳躍）', YO, ['E', 'C#m', 'A', 'B'],
  [(.5,'B3'),(1.5,'F#4'),(.5,'E4'),(.5,'F#4'),(1,'A4'), (.75,'C#5'),(.25,'B4'),(.5,'A4'),(.5,'B4'),(2,'E5'), (.5,'F#5'),(.5,'E5'),(.5,'C#5'),(.5,'B4'),(1,'A4'),(1,'F#4'), (2.5,'E4'),(.5,'B3'),(1,'E4')]),
 ('03', '祭りの刻み（陽、16 分の装飾と掛留）', YO, ['E', 'E', 'A', 'B'],
  [(.25,'E4'),(.25,'F#4'),(.5,'A4'),(.5,'B4'),(.5,'A4'),(1,'B4'),(1,'r'), (.25,'B4'),(.25,'C#5'),(.5,'E5'),(.5,'C#5'),(.5,'B4'),(2,'A4'), (.5,'C#5'),(.5,'B4'),(.5,'A4'),(.5,'F#4'),(1.5,'A4'),(.5,'B4'), (4,'E4')]),
 ('04', '遠い山の手（都節、静かで陰）', IN, ['Am', 'F', 'Am', 'E'],
  [(1.5,'B4'),(.5,'C5'),(1,'B4'),(1,'A4'), (1,'F4'),(.5,'E4'),(.5,'F4'),(2,'A4'), (.5,'E5'),(.5,'C5'),(1.5,'B4'),(.5,'A4'),(1,'F4'), (3,'E4'),(1,'r')]),
 ('05', '月の屋根（都節から陽へ明ける）', IN + ['F#', 'C#'], ['Am', 'F', 'A', 'E'],
  [(1,'E4'),(.5,'F4'),(.5,'A4'),(1.5,'B4'),(.5,'C5'), (2,'B4'),(1,'A4'),(1,'F4'), (.5,'A4'),(.5,'B4'),(1,'C#5'),(1.5,'E5'),(.5,'F#5'), (4,'E5')]),
 ('06', '風を切る（陽、シンコペーション）', YO, ['E', 'A', 'E', 'B'],
  [(.75,'E5'),(.75,'C#5'),(.5,'B4'),(1,'A4'),(1,'B4'), (.75,'F#4'),(.75,'A4'),(.5,'B4'),(2,'E4'), (.75,'A4'),(.75,'B4'),(.5,'C#5'),(1,'E5'),(1,'F#5'), (2,'E5'),(.5,'B4'),(.5,'C#5'),(1,'B4')]),
 ('07', '辻の問いと答え（陽に G を混ぜる、2 小節ずつ）', YO_D, ['Em', 'D', 'Em', 'B'],
  [(.5,'E4'),(.5,'G4'),(1,'A4'),(.5,'B4'),(.5,'A4'),(1,'G4'), (1,'E4'),(1,'D4'),(2,'E4'), (.5,'B4'),(.5,'D5'),(1,'E5'),(.5,'D5'),(.5,'B4'),(1,'A4'), (1.5,'G4'),(.5,'F#4'),(2,'B3')]),
 ('08', '長い息（陽、ゆったりした 2 分と 8 分の対比）', YO, ['A', 'E', 'F#m', 'B'],
  [(2,'C#5'),(.5,'B4'),(.5,'A4'),(1,'F#4'), (2,'E4'),(1,'r'),(1,'B4'), (1.5,'A4'),(.5,'B4'),(1,'C#5'),(1,'E5'), (3,'F#5'),(1,'B4')]),
 ('09', '下降の嘆き（都節、半音の下り E→F→E）', IN, ['Am', 'Dm', 'Am', 'E'],
  [(.5,'A4'),(.5,'B4'),(1,'C5'),(1,'B4'),(1,'A4'), (1.5,'F4'),(.5,'E4'),(2,'F4'), (.5,'C5'),(.5,'E5'),(1,'F5'),(.5,'E5'),(.5,'C5'),(1,'B4'), (2,'A4'),(.5,'F4'),(1.5,'E4')]),
 ('11', '前の試作の動機（シ ド# シ ラ ファ#、陽）', YO, ['E', 'A', 'E', 'B'],
  [(1,'B4'),(.5,'C#5'),(.5,'B4'),(1,'A4'),(1,'F#4'), (1.5,'E4'),(.5,'F#4'),(2,'A4'), (1,'B4'),(.5,'C#5'),(.5,'E5'),(1,'C#5'),(1,'B4'), (1.5,'A4'),(.5,'F#4'),(2,'B4')]),
 ('10', '駆ける三連の気配（陽、付点の連続）', YO, ['E', 'B', 'C#m', 'A'],
  [(.75,'B4'),(.25,'C#5'),(.75,'B4'),(.25,'A4'),(1,'F#4'),(1,'A4'), (.75,'B4'),(.25,'E5'),(1,'C#5'),(2,'B4'), (.75,'A4'),(.25,'B4'),(.75,'C#5'),(.25,'E5'),(1,'F#5'),(1,'E5'), (1.5,'C#5'),(.5,'B4'),(2,'A4')]),
]
CH = {'E': ['E2', 'B2', 'G#3'], 'A': ['A2', 'E3', 'C#4'], 'F#m': ['F#2', 'C#3', 'A3'], 'B': ['B1', 'F#2', 'D#3'], 'C#m': ['C#2', 'G#2', 'E3'],
      'Am': ['A2', 'E3', 'C4'], 'F': ['F2', 'C3', 'A3'], 'Em': ['E2', 'B2', 'G3'], 'D': ['D2', 'A2', 'F#3'], 'Dm': ['D2', 'A2', 'F3']}
# 分散の型（拍、和音の何番目、オクターブ上げ）：根→5 度→10 度（3 度の上）→5 度。塊で鳴らさない
ARP = [(0, 0, 0), (1, 1, 0), (1.5, 2, 0), (2, 0, 1), (3, 1, 0)]

# ── ピアノの標本（MappingChart：番号 → 鍵の MIDI）──
mp = {}
for line in open(os.path.join(P, 'MappingChart.txt')):
    m = re.match(r'(\d{3})=(\d+)', line.strip())
    if m: mp[m.group(1)] = int(m.group(2))
SMP = []
for f in glob.glob(os.path.join(P, 'Player_dyn*_rr1_*.wav')):
    m = re.search(r'dyn(\d)_rr1_(\d{3})', f); SMP.append((mp[m.group(2)], int(m.group(1)), f))
CACHE = {}
def load(f):
    if f not in CACHE:
        r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True)
        x = np.frombuffer(r.stdout, dtype=np.float32).reshape(-1, 2).astype(np.float64); a = np.abs(x).max(1); i0 = int(np.argmax(a > a.max() * 0.02)); CACHE[f] = x[max(0, i0 - 32):]
    return CACHE[f]
LAST = {}
def note_audio(m, vel, dur, rng):
    dyn = 1 if vel < 0.45 else 2 if vel < 0.75 else 3
    s = min(SMP, key=lambda x: (3 * abs(x[0] - m) + abs(x[1] - dyn)))
    x = load(s[2]); cents = rng.uniform(-3, 3); off = int(rng.uniform(0, 0.004) * SR)
    if LAST.get(s[2]) is not None and abs(LAST[s[2]] - off) < 40: off = (off + 120) % int(0.004 * SR + 1)   # 直前と同じ読み始めを避ける
    LAST[s[2]] = off
    semis = m - s[0] + cents / 100; r = Fraction(2 ** (-semis / 12)).limit_denominator(400)
    y = resample_poly(x[off:off + int((dur + 1.5) * SR * 1.2)], r.numerator, r.denominator, axis=0)
    n = min(len(y), int((dur + 0.35) * SR)); y = y[:n].copy(); k = min(n, int(0.35 * SR)); y[n - k:] *= np.linspace(1, 0, k)[:, None] ** 2   # 鍵を離す（響きは 0.35 秒）
    return y * (0.35 + 0.65 * vel)

def render(cand, reps=2):
    cid, title, scale, chords, mel = cand
    bars = 4; rng = np.random.default_rng(int(cid)); total = reps * bars * 4 * BEAT
    buf = np.zeros((int((total + 3) * SR), 2)); ar = 0.0; events = []
    # 旋律：強弱は句の山（一番高い音）へ膨らませ、終わりで引く。2 回目は少し強く
    tmax = max(midi(p) for d, p in mel if p != 'r'); peak_t = 0; t = 0
    for d, p in mel:
        if p != 'r' and midi(p) == tmax and peak_t == 0: peak_t = t
        t += d
    for rep in range(reps):
        t = 0
        for d, p in mel:
            if p != 'r':
                ar = 0.9 * ar + rng.normal(0, 0.0055)   # AR(1)：ゆっくり揺れる（±12ms ほど）
                dist = abs(t - peak_t) / 16; vel = float(np.clip(0.55 + 0.3 * (1 - dist * 1.6) + 0.06 * rep - (0.12 if t >= 14 else 0), 0.3, 0.95))
                st = rep * 16 * BEAT + t * BEAT + ar; y = note_audio(midi(p), vel, d * BEAT, rng); i = max(0, int(st * SR)); buf[i:i + len(y)] += y * 1.0; events.append((st, midi(p), d * BEAT, vel, 'mel'))
            t += d
        for b, c in enumerate(chords):
            for (bt, k, o) in ARP:
                m = midi(CH[c][k]) + 12 * o; st = rep * 16 * BEAT + (b * 4 + bt) * BEAT + 0.6 * ar
                vel = 0.38 + (0.06 if bt == 0 else 0); y = note_audio(m, vel, 1.0 * BEAT, rng); i = max(0, int(st * SR)); buf[i:i + len(y)] += y * 0.55; events.append((st, m, BEAT, vel, 'lh'))
    buf = buf[:int((total + 2) * SR)]; pk = np.abs(buf).max(); buf *= 0.6 / pk
    return buf, events

def wav(p, x): d = (np.clip(x, -1, 1) * 32767).astype('<i2').tobytes(); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'loudnorm=I=-18:TP=-1.5:LRA=11', '-c:a', 'libmp3lame', '-b:a', '128k', p], input=d, check=True)

# ── 検査（music21・muspy）──
import music21 as m21, muspy, mido
def check(cand):
    cid, title, scale, chords, mel = cand
    s = m21.stream.Stream(); dur = []
    for d, p in mel:
        n = m21.note.Rest(quarterLength=d) if p == 'r' else m21.note.Note(p.replace('b', '-'), quarterLength=d); s.append(n); dur.append(d)
    notes = [n for n in s.notes]; ps = [n.pitch.midi for n in notes]
    iv = [abs(b - a) for a, b in zip(ps, ps[1:])]
    sc = {midi(x + '4') % 12 for x in scale}; inscale = sum(1 for p in ps if p % 12 in sc) / len(ps)
    bars_ok = abs(sum(dur) - 16) < 1e-6
    key = s.analyze('key')
    # muspy：同じ旋律を Music にして指標
    mu = muspy.Music(resolution=4, tempos=[muspy.Tempo(time=0, qpm=BPM)]); tr = muspy.Track(); t = 0
    for d, p in mel:
        if p != 'r': tr.notes.append(muspy.Note(time=int(t * 4), pitch=midi(p), duration=int(d * 4), velocity=80))
        t += d
    mu.tracks.append(tr)
    return {'id': cid, 'title': title, 'bars_ok': bars_ok, 'notes': len(ps), 'range_semitones': max(ps) - min(ps),
            'rhythm_types': len(set(dur)), 'quarter_ratio': round(sum(1 for d in dur if d == 1) / len(dur), 2), 'durations': sorted(set(dur)),
            'max_leap': max(iv), 'step_ratio': round(sum(1 for i in iv if i <= 2) / len(iv), 2), 'in_scale': round(inscale, 2), 'key_m21': str(key), 'key_corr': round(key.correlationCoefficient, 2),
            'muspy_pitch_range': muspy.pitch_range(mu), 'muspy_n_pitch_classes': muspy.n_pitch_classes_used(mu), 'muspy_empty_beat_rate': round(muspy.empty_beat_rate(mu), 2),
            'muspy_scale_consistency': round(muspy.scale_consistency(mu), 2), 'muspy_pitch_entropy': round(muspy.pitch_entropy(mu), 2),
            'rule3_not_all_quarters': sum(1 for d in dur if d == 1) / len(dur) < 0.5 and len(set(dur)) >= 3, 'rule4_range_ok_4bars': max(ps) - min(ps) >= 12,
            'lh_block_chords': 0}

res = []
for c in C:
    ck = check(c); assert ck['bars_ok'], c[0]
    y, ev = render(c); wav(os.path.join(OUT, 'cand_%s.mp3' % c[0]), y)
    mf = mido.MidiFile(ticks_per_beat=480); tr = mido.MidiTrack(); mf.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(BPM))); tr.append(mido.MetaMessage('track_name', name='cand %s' % c[0]))
    msgs = sorted([(max(0, st), 'note_on', m, int(30 + 90 * v)) for st, m, d, v, w in ev] + [(max(0, st) + d, 'note_off', m, 0) for st, m, d, v, w in ev], key=lambda x: (x[0], x[1] == 'note_on')); last = 0
    for st, k, m, v in msgs: tick = int(round(st / BEAT * 480)); tr.append(mido.Message(k, note=m, velocity=v, time=tick - last)); last = tick
    mf.save(os.path.join(OUT, 'cand_%s.mid' % c[0]))
    # 左手が塊になっていないか（同じ時刻に 2 音以上の左手）
    lh = [round(st, 3) for st, m, d, v, w in ev if w == 'lh']; ck['lh_block_chords'] = len(lh) - len(set(lh))
    ck['sec'] = round(len(y) / SR, 1); res.append(ck)
json.dump(res, open(os.path.join(OUT, 'cands_check.json'), 'w'), ensure_ascii=False, indent=1)
for r in res: print(r['id'], r['title'], 'range', r['range_semitones'], 'types', r['rhythm_types'], 'q%', r['quarter_ratio'], 'leap', r['max_leap'], 'step', r['step_ratio'], 'scale', r['in_scale'], r['key_m21'], 'muspy_sc', r['muspy_scale_consistency'], 'rule3', r['rule3_not_all_quarters'], 'rule4', r['rule4_range_ok_4bars'], 'lh_blocks', r['lh_block_chords'])
