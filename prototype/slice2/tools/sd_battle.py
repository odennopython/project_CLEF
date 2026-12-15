#!/usr/bin/env python3
# sd_battle.py（音の担当 SD、docs/170 §16.3）：主題 A の旋律と和声を芯に、遊びの中（戦い）の曲を速いアレンジで作る。太鼓は入れない（オーナー「主題 後 太鼓はなしで」）。
#   python3 -I tools/sd_battle.py <VSCO 2 CE（vsco-used）> <VSCO 2 CE（vsco-keys：spic・コントラバス・金管・オーボエ）> <出力の置き場> <BPM> [<BPM> …]
#   推進力：弦のスピッカートの 16 分（ヴァイオリン・ヴィオラ）、チェロとコントラバスのスピッカートのオスティナート（3-3-2）、コントラバスのピチカート、金管の短い突き（トランペット・ホルン・トロンボーン）。
#   形（48 小節のループ。継ぎ目は小節の頭、尾は頭へ重ねる）：
#     0〜7  静：オスティナートだけで始め、5 小節目からヴィオラの 16 分、ホルンの持続
#     8〜15 主題：ホルン（長い音）とヴァイオリン（1 オクターブ上）で主題 A、16 分とオスティナート、4・8 小節目の終わりに金管の突き
#     16〜23 強：ヴァイオリン＋笛で主題を高く、ホルンが和音の 3 度で対旋律、金管の突きを毎小節（1 拍と 2 拍半）
#     24〜31 橋：Em D A E を 2 回、主題の 5〜6 小節目の型をオーボエとヴァイオリンで受け渡す。16 分はヴィオラだけ（軽く）
#     32〜39 全部：主題をヴァイオリン・ホルン・トランペット（短い音）で。トロンボーンが根を 2 分で
#     40〜47 戻り：主題の終わりの 4 小節をホルンで、16 分を減らしてオスティナートへ（頭の静へつながる。静と戻りのオスティナートは半分の強さ）
#   音の高さ：VSCO 2 CE の音の高さの名は 1 オクターブ低い（docs/170 §16.2）。書いた高さで鳴らすため、名に −12 半音して選ぶ。
#   出す物：<出力>/battle_A_<BPM>_loop.mp3（48 小節の 1 周）、battle_A_<BPM>.mp3（聞き比べ用：8〜31 小節、約 30 秒、I −17 LUFS、測った I から倍を決めて山を抑える）、battle_A_<BPM>.mid、battle_A_<BPM>_stems/（静・刻み・旋律・突きの 4 本）
import os, sys, json, subprocess, wave
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
HERE = os.path.dirname(os.path.abspath(__file__)); VU, VK, OUT = (os.path.abspath(a) for a in sys.argv[1:4]); BPMS = [int(x) for x in sys.argv[4:]]; os.makedirs(OUT, exist_ok=True)
os.environ['RULES'] = '1'
src = open(os.path.join(HERE, 'sd_score.py'), encoding='utf8').read(); n2 = {'__name__': 's', '__file__': os.path.join(HERE, 'sd_score.py')}
sys.argv = ['sd_score.py', VU, OUT]; exec(compile(src[:src.index('\nT = lambda')], 'sd_score', 'exec'), n2)
midi, Inst, SR = n2['midi'], n2['Inst'], n2['SR']
src = open(os.path.join(HERE, 'sd_cands2.py'), encoding='utf8').read(); A_ = src[src.index(" ('A', '合わせた主題"):src.index(" ('06x'")]
CHS = ['E', 'A', 'E', 'B', 'Em', 'D', 'A', 'E']
MEL = eval(A_[A_.index('  [(.75'):].rstrip().rstrip(',').rstrip(')').strip())   # 主題 A の旋律（拍, 音）。sd_cands2.py の X の A と同じ
assert abs(sum(d for d, p in MEL) - 32) < 1e-9
CHT = {'E': ['E', 'G#', 'B'], 'A': ['A', 'C#', 'E'], 'B': ['B', 'D#', 'F#'], 'Em': ['E', 'G', 'B'], 'D': ['D', 'F#', 'A']}
ROOT = {'E': 'E', 'A': 'A', 'B': 'B', 'Em': 'E', 'D': 'D'}
def nn(name, octv): return midi(name + str(octv))
J = lambda *p: os.path.join(*p)
INST = {   # 名に −12 半音して選ぶ（OCT）。打楽器は無い
    'vspic': Inst(J(VK, 'Strings/Violin Section/Spic/*.wav')), 'vaspic': Inst(J(VK, 'Strings/Viola Section/spic/*.wav')), 'cspic': Inst(J(VK, 'Strings/Cello Section/spic/*.wav')),
    'cbspic': Inst(J(VK, 'Strings/Solo Contrabass/Spic/*.wav')), 'cbpizz': Inst(J(VK, 'Strings/Solo Contrabass/Pizz/*.wav')), 'cbsus': Inst(J(VK, 'Strings/Solo Contrabass/SusVib/*.wav')),
    'horn': Inst(J(VK, 'Brass/F Horn/sus/*.wav')), 'hornst': Inst(J(VK, 'Brass/F Horn/stac/*.wav')), 'tpt': Inst(J(VK, 'Brass/Trumpet/stac/*.wav')), 'tbn': Inst(J(VK, 'Brass/Tenor Trombone/stac/*.wav')),
    'oboe': Inst(J(VK, 'Woodwinds/Oboe/Stacc/*.wav')), 'violin': Inst(J(VU, 'Strings/Violin Section/susVib/*.wav')), 'viola': Inst(J(VU, 'Strings/Viola Section/susvib/*.wav')),
    'cello': Inst(J(VU, 'Strings/Cello Section/susvib/*.wav')), 'flute': Inst(J(VU, 'Woodwinds/Flute/susNV/*.wav')), 'vpizz': Inst(J(VU, 'Strings/Violin Section/Pizz/*.wav'))}
STEM = {'cspic': 'still', 'cbspic': 'still', 'cbpizz': 'still', 'cbsus': 'still', 'cello': 'still', 'viola': 'still', 'vspic': 'drive', 'vaspic': 'drive', 'vpizz': 'drive',
        'horn': 'melody', 'violin': 'melody', 'flute': 'melody', 'oboe': 'melody', 'hornst': 'hits', 'tpt': 'hits', 'tbn': 'hits'}
REL_DB = {'cspic': -6, 'cbspic': -5, 'cbpizz': -8, 'cbsus': -10, 'cello': -12, 'viola': -14, 'vspic': -9, 'vaspic': -10, 'vpizz': -13, 'horn': -3, 'violin': -4, 'flute': -8, 'oboe': -7, 'hornst': -9, 'tpt': -8, 'tbn': -8}
PAN = {'cspic': -0.25, 'cbspic': 0.0, 'cbpizz': 0.05, 'cbsus': 0.0, 'cello': -0.2, 'viola': 0.25, 'vspic': -0.45, 'vaspic': 0.4, 'vpizz': -0.3, 'horn': 0.2, 'violin': -0.15, 'flute': 0.3, 'oboe': 0.25, 'hornst': 0.25, 'tpt': 0.1, 'tbn': -0.1}
TIER = {'violin': 0, 'flute': 0, 'oboe': 0, 'vspic': 0, 'vaspic': 1, 'vpizz': 1, 'horn': 1, 'hornst': 1, 'tpt': 1, 'cspic': 1, 'cello': 1, 'viola': 1, 'tbn': 2, 'cbspic': 2, 'cbpizz': 2, 'cbsus': 2}
RELS = {'horn': .25, 'violin': .2, 'flute': .2, 'cello': .3, 'viola': .3, 'cbsus': .3}
ir = n2['load'](os.path.join(HERE, '..', 'assets', 'audio', 'ir', 'ir_alley.mp3')); ir = ir / np.sqrt((ir ** 2).sum(0)).max()
def score(BEAT):
    BAR = 4 * BEAT; EV = {}
    def add(inst, t, n, d, vel=2, amp=1.0): EV.setdefault(inst, []).append((t, (midi(n) if isinstance(n, str) else n) - 12, d, vel, amp))   # −12：§16.2
    T = lambda bar, beat=0.0: bar * BAR + beat * BEAT
    def mel(b0, inst, octv=0, amp=1.0, long_only=False, short_only=False, vel=2):
        t = 0.0
        for d, p in MEL:
            if p != 'r' and not (long_only and d < 1) and not (short_only and d >= 1): add(inst, T(b0) + t * BEAT, midi(p) + 12 * octv, d * BEAT * (0.92 if d < 1 else 1.0), vel, amp)
            t += d
    for b in range(48):
        c = CHS[b % 8]; sec = b // 8; ch = CHT[c]; r = ROOT[c]
        if sec == 3: c = ['Em', 'D', 'A', 'E'][b % 4]; ch = CHT[c]; r = ROOT[c]
        # オスティナート：チェロ（8 分、根・5 度・オクターブ）とコントラバス（3-3-2 の頭）
        q = 0.5 if sec in (0, 5) else 1.0   # 静と戻りは弱く（頭の静へ同じ大きさでつながる）
        for k in range(8): add('cspic', T(b, k * .5), nn(r, 3) + [0, 0, 7, 0, 12, 0, 7, 0][k], .2, 2 if k % 2 else 3, q * (1.0 if k in (0, 3, 6) else 0.6))
        for k in (0, 1.5, 3): add('cbspic', T(b, k), nn(r, 2), .25, 3 if k == 0 else 2, q * (1.0 if k == 0 else 0.75))
        if sec in (1, 2, 4): add('cbpizz', T(b), nn(r, 2), .6, 3, 0.9)
        # 16 分（ヴァイオリンとヴィオラのスピッカート）
        on_vla = (sec == 0 and b >= 4) or sec in (1, 2, 3, 4) or (sec == 5 and b % 8 < 4)
        on_vln = sec in (1, 2, 4)
        for k in range(16):
            acc = [1.0, 0.55, 0.7, 0.55][k % 4]
            if on_vla: add('vaspic', T(b, k * .25), nn(ch[[2, 1, 2, 0][k % 4]], 4), .12, 2 if k % 4 == 0 else 1, acc * (0.7 if sec in (0, 5) else 1.0))
            if on_vln: add('vspic', T(b, k * .25), nn(ch[[0, 2, 1, 2][k % 4]], 5), .12, 2 if k % 4 == 0 else 1, acc)
        # 持続（床）：ホルンとチェロ・コントラバス
        if sec in (0, 3, 5): add('horn', T(b), nn(ch[0], 3), 4 * BEAT, 1, 0.55); add('horn', T(b), nn(ch[2], 3), 4 * BEAT, 1, 0.45)
        if sec in (2, 4): add('cbsus', T(b), nn(r, 2), 4 * BEAT, 2, 0.6); add('cello', T(b), nn(r, 3), 4 * BEAT, 2, 0.5)
        if sec == 2: add('viola', T(b), nn(ch[1], 4), 4 * BEAT, 1, 0.5)
        # 金管の突き
        stab = lambda t, a: (add('tpt', t, nn(ch[0], 5) if ch[0] not in ('A', 'B') else nn(ch[0], 4), .2, 3, a), add('hornst', t, nn(ch[1], 4), .2, 3, a * 0.9), add('tbn', t, nn(r, 3), .2, 3, a))
        if sec == 1 and b % 4 == 3: stab(T(b, 3.5), 0.9)
        if sec in (2, 4): stab(T(b, 0), 1.1 if sec == 2 else 1.0); stab(T(b, 2.5), 0.85)
        if sec == 4: add('tbn', T(b), nn(r, 2), 2 * BEAT, 3, 0.8); add('tbn', T(b, 2), nn(r, 2), 2 * BEAT, 2, 0.6)
    # 旋律
    mel(8, 'horn', 0, 1.0, long_only=True); mel(8, 'violin', 1, 0.7)
    mel(16, 'violin', 1, 1.0, vel=2); mel(16, 'flute', 1, 0.6, long_only=True)
    for b in range(16, 24):   # ホルンの対旋律（和音の 3 度、2 分）
        ch = CHT[CHS[b % 8]]; add('horn', T(b), nn(ch[1], 4), 2 * BEAT, 2, 0.6); add('horn', T(b, 2), nn(ch[2], 3) + 12, 2 * BEAT, 2, 0.5)
    frag = [(.5, 'B4'), (.5, 'D5'), (1, 'E5'), (.5, 'G5'), (.5, 'F#5'), (1, 'E5'), (1, 'D5'), (1, 'B4'), (2, 'A4')]   # 主題の 5〜6 小節目の型
    for j, b0 in enumerate((24, 26, 28, 30)):
        t = 0.0; inst = 'oboe' if j % 2 == 0 else 'violin'; sh = [0, 0, 2, -3][j]
        for d, p in frag: add(inst, T(b0) + t * BEAT, midi(p) + sh + (12 if inst == 'violin' else 0), d * BEAT * 0.9, 2, 0.9); t += d
    mel(32, 'violin', 1, 1.0, vel=2); mel(32, 'horn', 0, 0.9, long_only=True); mel(32, 'tpt', 0, 0.55, short_only=True)
    t = 0.0
    for d, p in MEL:   # 戻り：主題の終わりの 4 小節をホルンで
        if t >= 16 and p != 'r': add('horn', T(40) + (t - 16) * BEAT, p, d * BEAT, 1, 0.8)
        t += d
    return EV, BAR
def tolufs(p):
    e = subprocess.run(['ffmpeg', '-nostats', '-i', p, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    import re; return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', e)[-1]), float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', e)[-1])
def enc(src, dst, tgt=-17.0):   # 測った I から倍を決めて、山だけ抑えて MP3 に（loudnorm の linear は山の余裕が無いと効かない）
    I0, _ = tolufs(src); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-af', 'volume=%.2fdB,alimiter=limit=0.8:attack=1:release=50:level=false' % (tgt - I0), '-ar', str(SR), '-c:a', 'libmp3lame', '-b:a', '192k', dst], check=True)
def wavw(p, y):
    w = wave.open(p, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes()); w.close()
REP = {}
for BPM in BPMS:
    BEAT = 60 / BPM; EV, BAR = score(BEAT); n2.update(BPM=BPM, BEAT=BEAT, BAR=BAR, TOTAL=48 * BAR + 4)
    nL = int(round(48 * BAR * SR)); n = nL + int(6 * SR); stems = {k: np.zeros((n, 2)) for k in ('still', 'drive', 'melody', 'hits')}; sends = np.zeros((n, 2))
    ref = None
    for name in ['horn'] + [k for k in EV if k != 'horn']:
        y = n2['render'](EV[name], INST[name], pan=PAN.get(name, 0), rel=RELS.get(name, .12), name=name)[:n]
        tier = TIER[name]; er = [(), ((0.011, 0.32), (0.019, 0.22)), ((0.023, 0.4), (0.037, 0.3))][tier]; lp = [None, 10000, 7000][tier]
        if lp: y = sosfilt(butter(2, lp / (SR / 2), 'lowpass', output='sos'), y, axis=0)
        for d, a in er: k = int(d * SR); y[k:] += y[:-k] * a
        rm = np.sqrt(np.mean(y[np.abs(y).max(1) > 1e-4] ** 2) + 1e-12)
        if ref is None: ref = rm
        y = y * (ref * 10 ** (REL_DB[name] / 20) / rm) * (10 ** (3 / 20) if name == 'horn' else 1); m = min(n, len(y)); stems[STEM[name]][:m] += y[:m]
        pre = int([0, 0.012, 0.025][tier] * SR); sends[pre:m] += y[:m - pre] * [0.10, 0.20, 0.32][tier]
    wet = np.stack([fftconvolve(sends[:, c], ir[:, c % ir.shape[1]])[:n] for c in range(2)], 1); stems['still'] += wet * 0.5; stems['drive'] += wet * 0.2; stems['melody'] += wet * 0.3
    def loopit(x): y = x[:nL].copy(); tl = x[nL:]; y[:len(tl)] += tl; return y
    L = {k: loopit(v) for k, v in stems.items()}; mix = sum(L.values()); g = 0.6 / np.abs(mix).max(); mix *= g
    sd = os.path.join(OUT, 'battle_A_%d_stems' % BPM); os.makedirs(sd, exist_ok=True)
    for k, v in L.items(): wavw(os.path.join(sd, k + '.wav'), v * g)
    if os.environ.get('SHIP') == '1': wavw(os.path.join(OUT, 'battle_A_%d_loop.wav' % BPM), mix)   # 入れる時（sd_battle_ship.sh）：48 小節ちょうどのループの WAV
    tmp = os.path.join(OUT, '_m.wav'); wavw(tmp, mix)
    enc(tmp, os.path.join(OUT, 'battle_A_%d_loop.mp3' % BPM))
    a, b = int(round(8 * BAR * SR)), int(round(32 * BAR * SR)); pv = mix[a:b].copy(); k = int(0.25 * SR); pv[:k] *= np.linspace(0, 1, k)[:, None]; k = int(0.8 * SR); pv[-k:] *= np.linspace(1, 0, k)[:, None] ** 2
    wavw(tmp, pv); enc(tmp, os.path.join(OUT, 'battle_A_%d.mp3' % BPM)); os.remove(tmp)
    import mido
    mf = mido.MidiFile(ticks_per_beat=480)
    for nm, ev in EV.items():
        tr = mido.MidiTrack(); mf.tracks.append(tr); tr.append(mido.MetaMessage('track_name', name=nm)); tr.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(BPM)))
        ms = sorted([(t, 'note_on', m + 12, int(min(127, 30 + 25 * v * a))) for t, m, d, v, a in ev] + [(t + d, 'note_off', m + 12, 0) for t, m, d, v, a in ev], key=lambda x: (x[0], x[1] == 'note_on')); last = 0
        for t, kk, m, v in ms: tick = int(round(t / BEAT * 480)); tr.append(mido.Message(kk, note=m, velocity=v, time=tick - last)); last = tick
    mf.save(os.path.join(OUT, 'battle_A_%d.mid' % BPM))
    REP[BPM] = {'loop_sec': round(nL / SR, 2), 'preview_sec': round((b - a) / SR, 1), 'loop': tolufs(os.path.join(OUT, 'battle_A_%d_loop.mp3' % BPM)), 'preview': tolufs(os.path.join(OUT, 'battle_A_%d.mp3' % BPM)), 'notes': {k: len(v) for k, v in EV.items()}}
    print(BPM, json.dumps(REP[BPM], ensure_ascii=False), flush=True)
json.dump(REP, open(os.path.join(OUT, 'battle_report.json'), 'w'), ensure_ascii=False, indent=1)
