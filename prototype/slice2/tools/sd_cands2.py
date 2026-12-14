#!/usr/bin/env python3
# sd_cands2.py（音の担当 SD、docs/170 §11）：オーナーが「06・07・11 が良い感じ」と選んだ主題の候補を絞る。同じピアノ（VSCO 2 CE、CC0）・同じ鳴らし方（sd_cands.py）で、
#   (a) 3 本の良い所を合わせた 1 本の主題（8 小節）と、(b) 06・07・11 をそれぞれ 1 段（4 小節）伸ばした物（8 小節）を作る。8 小節を 2 回、120BPM で約 34 秒。
#   python3 -I tools/sd_cands2.py <Upright Piano の置き場> <出力の置き場>
#   検査（music21・muspy）は sd_cands.py と同じ物に、8 小節の構造の数（1・3 小節目の拍の型の一致、4 小節目の和音、終わりの音）を足す。
import os, sys, json, re, subprocess
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'sd_cands.py'), encoding='utf8').read()
ns = {'__name__': 'sd_cands_lib'}; sys_argv = sys.argv[:]
exec(compile(src[:src.index('\nres = []')], 'sd_cands', 'exec'), ns)   # 候補・標本・鳴らし方・検査の定義だけを借りる（書き出しはしない）
midi, note_audio, SR, BEAT, BPM, CH, ARP, wav, m21, muspy, mido = (ns[k] for k in ('midi', 'note_audio', 'SR', 'BEAT', 'BPM', 'CH', 'ARP', 'wav', 'm21', 'muspy', 'mido'))
OUT = os.path.abspath(sys_argv[2]); os.makedirs(OUT, exist_ok=True)
# テンポ違い（docs/170 §11.3）：環境変数 TEMPO＝BPM、ONLY＝作る案の名（例 A）。ファイル名は narrow_<案>_<BPM>
TEMPO = int(os.environ.get('TEMPO') or 0); ONLY = os.environ.get('ONLY')
if TEMPO: BPM = TEMPO; BEAT = 60 / BPM; ns['BEAT'] = BEAT; ns['BPM'] = BPM
CH.update({'G': ['G2', 'D3', 'B3']})
YO = ['E', 'F#', 'A', 'B', 'C#']; YO_D = ['E', 'F#', 'G', 'A', 'B', 'D']; MIX = ['E', 'F#', 'G', 'A', 'B', 'C#', 'D']
BASE = {c[0]: c for c in ns['C']}
X = [
 ('A', '合わせた主題：06 の付点の頭・11 の「シ ド# シ ラ ファ#」・07 の G と D の答え', MIX, ['E', 'A', 'E', 'B', 'Em', 'D', 'A', 'E'],
  [(.75,'B4'),(.75,'C#5'),(.5,'B4'),(1,'A4'),(1,'F#4'), (1.5,'E4'),(.5,'F#4'),(2,'A4'),
   (.75,'B4'),(.75,'C#5'),(.5,'E5'),(1,'F#5'),(1,'E5'), (1.5,'C#5'),(.5,'A4'),(2,'B4'),
   (.5,'B4'),(.5,'D5'),(1,'E5'),(.5,'G5'),(.5,'F#5'),(1,'E5'), (1,'D5'),(1,'B4'),(2,'A4'),
   (.75,'B4'),(.75,'C#5'),(.5,'B4'),(1,'A4'),(1,'F#4'), (1.5,'E4'),(.5,'B3'),(2,'E4')]),
 ('06x', '06「風を切る」を伸ばした物：後半は同じ付点の型で高く、主音で閉じる', YO, BASE['06'][3] + ['A', 'E', 'B', 'E'],
  BASE['06'][4] + [(.75,'E5'),(.75,'F#5'),(.5,'E5'),(1,'C#5'),(1,'B4'), (.75,'A4'),(.75,'B4'),(.5,'C#5'),(2,'B4'), (.75,'C#5'),(.75,'B4'),(.5,'A4'),(1,'F#4'),(1,'A4'), (2,'E4'),(1,'B3'),(1,'E4')]),
 ('07x', '07「辻の問いと答え」を伸ばした物：答えを高い所で繰り返し、主音で閉じる', YO_D, BASE['07'][3] + ['Em', 'D', 'Em', 'Em'],
  BASE['07'][4] + [(.5,'B4'),(.5,'D5'),(1,'E5'),(.5,'G5'),(.5,'F#5'),(1,'E5'), (1,'D5'),(1,'B4'),(2,'A4'), (.5,'G4'),(.5,'A4'),(1,'B4'),(.5,'D5'),(.5,'B4'),(1,'A4'), (1.5,'G4'),(.5,'F#4'),(2,'E4')]),
 ('11x', '11「前の試作の動機」を伸ばした物：同じ型を 4 度上で言い直し、主音で閉じる', YO, BASE['11'][3] + ['A', 'A', 'B', 'E'],
  BASE['11'][4] + [(1,'E5'),(.5,'F#5'),(.5,'E5'),(1,'C#5'),(1,'B4'), (1.5,'A4'),(.5,'B4'),(2,'C#5'), (1,'B4'),(.5,'A4'),(.5,'F#4'),(1,'E4'),(1,'F#4'), (1.5,'E4'),(.5,'B3'),(2,'E4')]),
]

def render(c, reps=2):
    cid, title, scale, chords, mel = c; nb = len(chords); bl = nb * 4
    rng = np.random.default_rng(abs(hash(cid)) % 997); total = reps * bl * BEAT; buf = np.zeros((int((total + 3) * SR), 2)); ar = 0.0; ev = []
    tmax = max(midi(p) for d, p in mel if p != 'r'); t = 0; peak = 0
    for d, p in mel:
        if p != 'r' and midi(p) == tmax and not peak: peak = t
        t += d
    for rep in range(reps):
        t = 0
        for d, p in mel:
            if p != 'r':
                ar = 0.9 * ar + rng.normal(0, 0.0055)   # 決まり 8：AR(1) のずらし
                dist = abs(t - peak) / bl; vel = float(np.clip(0.55 + 0.3 * (1 - dist * 1.6) + 0.06 * rep - (0.12 if t >= bl - 2 else 0), 0.3, 0.95))   # 決まり 6：句の山へ膨らみ終わりで引く
                st = rep * bl * BEAT + t * BEAT + ar; y = note_audio(midi(p), vel, d * BEAT, rng); i = max(0, int(st * SR)); buf[i:i + len(y)] += y; ev.append((st, midi(p), d * BEAT, vel, 'mel'))
            t += d
        for b, ch in enumerate(chords):
            for (bt, k, o) in ARP:   # 決まり 2：分散
                m = midi(CH[ch][k]) + 12 * o; st = rep * bl * BEAT + (b * 4 + bt) * BEAT + 0.6 * ar
                vel = 0.38 + (0.06 if bt == 0 else 0); y = note_audio(m, vel, BEAT, rng); i = max(0, int(st * SR)); buf[i:i + len(y)] += y * 0.55; ev.append((st, m, BEAT, vel, 'lh'))
    buf = buf[:int((total + 2) * SR)]; buf *= 0.6 / np.abs(buf).max(); return buf, ev

def bars_of(mel):
    out, acc = [[]], 0
    for d, p in mel:
        out[-1].append((d, p)); acc += d
        if abs(acc - 4) < 1e-9: out.append([]); acc = 0
    return [b for b in out if b]

def check(c):
    cid, title, scale, chords, mel = c; nb = len(chords); dur = [d for d, p in mel]
    assert abs(sum(dur) - nb * 4) < 1e-9, cid
    s = m21.stream.Stream()
    for d, p in mel: s.append(m21.note.Rest(quarterLength=d) if p == 'r' else m21.note.Note(p.replace('b', '-'), quarterLength=d))
    ps = [n.pitch.midi for n in s.notes]; iv = [abs(b - a) for a, b in zip(ps, ps[1:])]; B = bars_of(mel); rh = [tuple(d for d, p in b) for b in B]
    sc = {midi(x + '4') % 12 for x in scale}
    mu = muspy.Music(resolution=4, tempos=[muspy.Tempo(time=0, qpm=BPM)]); tr = muspy.Track(); t = 0
    for d, p in mel:
        if p != 'r': tr.notes.append(muspy.Note(time=int(t * 4), pitch=midi(p), duration=int(d * 4), velocity=80))
        t += d
    mu.tracks.append(tr); key = s.analyze('key')
    return {'id': cid, 'title': title, 'bars': nb, 'notes': len(ps), 'range_semitones': max(ps) - min(ps), 'rhythm_types': len(set(dur)), 'quarter_ratio': round(sum(1 for d in dur if d == 1) / len(dur), 2),
            'max_leap': max(iv), 'step_ratio': round(sum(1 for i in iv if i <= 2) / len(iv), 2), 'in_scale': round(sum(1 for p in ps if p % 12 in sc) / len(ps), 2), 'key_m21': str(key),
            'bar1_eq_bar3_rhythm': rh[0] == rh[2], 'bar4_chord': chords[3], 'last_note': [p for d, p in mel if p != 'r'][-1], 'ends_on_tonic': [p for d, p in mel if p != 'r'][-1][0] == 'E',
            'muspy_scale_consistency': round(muspy.scale_consistency(mu), 2), 'muspy_pitch_entropy': round(muspy.pitch_entropy(mu), 2), 'muspy_n_pitch_classes': muspy.n_pitch_classes_used(mu),
            'rule3_not_all_quarters': sum(1 for d in dur if d == 1) / len(dur) < 0.5 and len(set(dur)) >= 3, 'rule4_range_18': max(ps) - min(ps) >= 18}

res = []
for c in X:
    if ONLY and c[0] != ONLY: continue
    if TEMPO: c = (c[0] + '_%d' % TEMPO,) + tuple(c[1:])
    ck = check(c); y, ev = render(c); wav(os.path.join(OUT, 'narrow_%s.mp3' % c[0]), y); ck['sec'] = round(len(y) / SR, 1)
    lh = [round(st, 3) for st, m, d, v, w in ev if w == 'lh']; ck['lh_block_chords'] = len(lh) - len(set(lh))
    mf = mido.MidiFile(ticks_per_beat=480); tr = mido.MidiTrack(); mf.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(BPM))); tr.append(mido.MetaMessage('track_name', name='narrow ' + c[0]))
    msgs = sorted([(max(0, st), 'note_on', m, int(30 + 90 * v)) for st, m, d, v, w in ev] + [(max(0, st) + d, 'note_off', m, 0) for st, m, d, v, w in ev], key=lambda x: (x[0], x[1] == 'note_on')); last = 0
    for st, k, m, v in msgs: tick = int(round(st / BEAT * 480)); tr.append(mido.Message(k, note=m, velocity=v, time=tick - last)); last = tick
    mf.save(os.path.join(OUT, 'narrow_%s.mid' % c[0])); res.append(ck)
json.dump(res, open(os.path.join(OUT, 'narrow_check%s.json' % ('_%s_%d' % (ONLY, TEMPO) if TEMPO else '')), 'w'), ensure_ascii=False, indent=1)
for r in res: print(r['id'], r['sec'], 's range', r['range_semitones'], 'types', r['rhythm_types'], 'q', r['quarter_ratio'], 'leap', r['max_leap'], 'step', r['step_ratio'], 'scale', r['in_scale'], r['key_m21'], 'b1=b3', r['bar1_eq_bar3_rhythm'], 'b4', r['bar4_chord'], 'end', r['last_note'], 'r3', r['rule3_not_all_quarters'], 'r4', r['rule4_range_18'], 'lh', r['lh_block_chords'])
