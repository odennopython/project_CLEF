"""録音素材（VSCO 2 CE / VCSL、どちらも CC0）を読み、頭出し・音程測定・目録作りをする。
使い方: python samples.py   → <作業場>/bank/*.npy と bank.json
録音は巨大なので repo には入れない。取得先は docs/16-sound.md。"""
import os, re, json, glob, sys, subprocess, numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly
W = os.environ.get('SND_WORK', '/tmp/claude-0/s/678062605581/scratchpad/sound'); BANK = W + '/bank'; SR = 48000
V = glob.glob(W + '/vsco/VSCO*')[0]
NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def midi(n, base=2): m = re.match(r'([A-G])([#b]?)(-?\d)', n); return NOTE[m[1]] + (m[2] == '#') - (m[2] == 'b') + 12 * (int(m[3]) + base)
PITCHED = {  # 名前: (場所, 種類)  s=持続 p=減衰 t=刻み
  'vc': ('Strings/Cello Section/susvib', 's'), 'vc_sp': ('Strings/Cello Section/spic', 'p'), 'vc_pz': ('Strings/Cello Section/pizzT', 'p'), 'vc_tr': ('Strings/Cello Section/trem', 's'),
  'va': ('Strings/Viola Section/susvib', 's'), 'va_sp': ('Strings/Viola Section/spic', 'p'), 'va_pz': ('Strings/Viola Section/pizz', 'p'), 'va_tr': ('Strings/Viola Section/trem', 's'),
  'vn': ('Strings/Violin Section/susVib', 's'), 'vn_sp': ('Strings/Violin Section/Spic', 'p'), 'vn_pz': ('Strings/Violin Section/Pizz', 'p'), 'vn_tr': ('Strings/Violin Section/Trem', 's'),
  'cb': ('Strings/Solo Contrabass/SusVib', 's'), 'cb_nv': ('Strings/Solo Contrabass/SusNV', 's'), 'cb_sp': ('Strings/Solo Contrabass/Spic', 'p'), 'cb_pz': ('Strings/Solo Contrabass/Pizz', 'p'), 'cb_tr': ('Strings/Solo Contrabass/Trem', 's'),
  'sv': ('Strings/Solo Violin/Arco Vib', 's'), 'sv_tr': ('Strings/Solo Violin/Trem', 's'), 'harp': ('Strings/Harp', 'p'),
  'hn': ('Brass/F Horn/sus', 's'), 'hn_st': ('Brass/F Horn/stac', 'p'), 'hn_mu': ('Brass/F Horn/mute', 's'), 'tb': ('Brass/Tenor Trombone/sus', 's'), 'tb_st': ('Brass/Tenor Trombone/stac', 'p'), 'tb2': ('Brass/OldTrombone/Sustain', 's'), 'tb2_st': ('Brass/OldTrombone/Short', 'p'),
  'tu': ('Brass/Tuba/sus', 's'), 'tu_st': ('Brass/Tuba/stac', 'p'), 'tp': ('Brass/Trumpet/sus', 's'), 'tp_mu': ('Brass/Trumpet/straightM-sus', 's'),
  'fl': ('Woodwinds/Flute/susvib', 's'), 'fl_nv': ('Woodwinds/Flute/susNV', 's'), 'ob': ('Woodwinds/Oboe/Vib', 's'), 'cl': ('Woodwinds/Clarinet/susLong', 's'), 'bn': ('Woodwinds/Bassoon/vib', 's'), 'bn_nv': ('Woodwinds/Bassoon/sus', 's'),
  'glock': ('Percussion/Glock', 'p'), 'mar': ('Percussion/Marimba', 'p'), 'org': ('Keys/Organ/Loud', 's', 'Man3Open'), 'orgq': ('Keys/Organ/Quiet', 's', 'Man3Quiet'), 'orgP': ('Keys/Organ/Loud', 's', 'Pedal'), 'orgp': ('Keys/Organ/Quiet', 's', 'PedalQuiet'), 'timp': ('Percussion/Timpani', 'p') }
L_ = glob.glob(W + '/vcsl/VCSL*')[0]; A_ = 'L:Aerophones/Edge-blown Aerophones/'; I_ = 'L:Idiophones/Struck Idiophones/'; M_ = 'L:Membranophones/Struck Membranophones/'; Z_ = 'L:Chordophones/Zithers/'
PITCHED.update({'recb': (A_ + 'Baroque Bass Recorder/SusVib', 's'), 'rect': (A_ + 'Baroque Tenor Recorder/SusVib', 's'), 'reca': (A_ + 'Baroque Alto Recorder/SusVib', 's'), 'ocar': (A_ + 'Ocarina, Typical/Sustains/SusVib', 's'), 'harp2': ('L:Chordophones/Composite Chordophones/Concert Harp', 'p'),
  'psal': (Z_ + 'Psaltery, Bowed and Plucked/LongBow', 's'), 'psal_pz': (Z_ + 'Psaltery, Bowed and Plucked/Pluck', 'p'), 'zith': (Z_ + 'Dan Tranh/Normal', 'p'), 'zith_v': (Z_ + 'Dan Tranh/Vibrato', 'p'), 'zith_tr': (Z_ + 'Dan Tranh/Tremolo', 's'), 'pno': (Z_ + 'Grand Piano, Kawai/Sustains', 'p'),
  'chime': (I_ + 'Hand Chimes', 'p'), 'balaf': (I_ + 'Balafon/Soft Mallet', 'p'), 'balafh': (I_ + 'Balafon/Hard Mallet', 'p'), 'tub': (I_ + 'Tubular Bells 1', 'p'), 'tub2': (I_ + 'Tubular Bells 2', 'p'), 'vib': (I_ + 'Vibraphone/Soft Mallets', 'p'), 'vibow': (I_ + 'Vibraphone/Bowed', 's'), 'glk': (I_ + 'Glockenspiel', 'p'), 'kal': ('L:Idiophones/Plucked Idiophones/Kalimba, Tanzania', 'p'), 'glass_s': ('L:Idiophones/Friction Idiophones/Wine Glasses/Sustains/Slow', 's')})
P1 = 'VSCO 1 Percussion/'
PERC = { 'taiko': [P1 + 'drums/other/ethnic/giant/mallet/*hit*', P1 + 'drums/other/ethnic/giant/sticks/*hit*'], 'taiko_h': [P1 + 'drums/other/ethnic/giant/hand/*hit*'], 'taiko_rim': [P1 + 'drums/other/ethnic/giant/*rimshot*'],
  'bd': ['Percussion/BDrumNewhit*'], 'bdrub': ['Percussion/bassdrum_rub*'], 'gong': ['Percussion/gongHit*', P1 + 'varMetal/Gong/gong_hit*'], 'gongscr': ['Percussion/gongscrape*'], 'cym_bow': ['Percussion/susCymb1-bow*'], 'cym_scr': ['Percussion/susCymb1-scrape*', P1 + 'varMetal/Cymbals/susp/susp_FX_scrape*'], 'cym_cresc': ['Percussion/susCymb1-cresc*'], 'cym': ['Percussion/susCymb1-hit_*'], 'crash': ['Percussion/cymbal-crash1*'],
  'anvil': ['Percussion/Anvil*'], 'brake': ['Percussion/BrakeDrum*'], 'tom': [P1 + 'drums/tenor/tenor_lower/tenor_*'], 'tomh': [P1 + 'drums/tenor/tenor_higher/tenorH_*'], 'logd': ['Percussion/LogDrumLo*'], 'logh': ['Percussion/LogDrumHi*'], 'frame': ['Miscellania Raw/Misc 2/rtomtom_frame*'],
  'belltree': ['Percussion/BellTree*'], 'tri': ['Percussion/Triangle6-Hit_*'], 'nepal': ['Miscellania Raw/Misc 2/NepaleseBells/*'], 'alien': ['Percussion/alien*', 'Miscellania Raw/Misc 1/alien*'], 'vring': ['Miscellania Raw/Misc 1/vibraring*', 'Percussion/vibraring*'], 'mhit': ['Miscellania Raw/Misc 1/metal_hit*'], 'chain': ['Miscellania Raw/Misc 1/chain*'], 'cymgong': ['Miscellania Raw/Misc 1/cymb*'], 'timpsn': ['Miscellania Raw/Misc 1/timp*'], 'brick': ['Miscellania Raw/Misc 1/brick*'], 'bubbles': ['Miscellania Raw/Misc 1/bubbles*'], 'glass': ['Miscellania Raw/Misc 1/glass_break*'], 'snare_roll': ['Percussion/Snare2-roll*'], 'timp_roll': ['Percussion/Timpani/Rolls/*'], 'blower': ['Keys/Organ/Rode_Blower*'], 'susroll': [P1 + 'varMetal/Cymbals/susp/*roll*'], 'tamb': ['Percussion/Tamb1-Hit*'], 'shaker': [P1 + "varWood/Camo's Shaker/*"] }
PERC.update({'didg': ['L:Aerophones/Lip Aerophones/Didgeridoo/*'], 'odrum': ['L:Membranophones/Other Membranophones/Ocean Drum/*'], 'frameL': [M_ + 'Frame Drum/HDrumL_Hit_*'], 'frameLh': [M_ + 'Frame Drum/HDrumL_Hand*'], 'frameS': [M_ + 'Frame Drum/HDrumS_Hit_*'], 'frameM': [M_ + 'Frame Drum/HDrum?_HitMuted*'], 'tomL': [M_ + 'Tom 2/Mallet/*'], 'tomLs': [M_ + 'Tom 2/Stick/*'], 'tomH': [M_ + 'Tom 1/Mallet/*'], 'dar': [M_ + 'Darbuka/*'], 'rope': [M_ + 'Snare Drum, Rope Tension/Low/*_ns_*'], 'ropes': [M_ + 'Snare Drum, Rope Tension/Low/*_sn_*'], 'bdroll': [M_ + 'Bass Drum 2/*roll*'], 'bdcresc': [M_ + 'Bass Drum 2/*cresc*'], 'bd2': [M_ + 'Bass Drum 2/bassdrum_hit*'],
  'zgliss': [Z_ + 'Dan Tranh/Gliss/*'], 'zfx': [Z_ + 'Dan Tranh/FX/*'], 'flexa': [I_ + 'Flexatone/*'], 'nbell': [I_ + 'Hand Bells, Nepalese/*'], 'anv': [I_ + 'Anvil/*'], 'brakeb': [I_ + 'Brake Drum/*Bowed*'], 'brakeh': [I_ + 'Brake Drum/*Hammer*'], 'brakes': [I_ + 'Brake Drum/*Susp*'], 'slit': [I_ + 'Slit Drum/*'], 'cymb2': [I_ + 'Suspended Cymbal 2/*bowed*'], 'cymc2': [I_ + 'Suspended Cymbal 2/*cresc*'], 'cymr2': [I_ + 'Suspended Cymbal 2/*roll*'], 'timpL': [M_ + 'Timpani 2/Hit/*_v5_*']})
VEL = {'ppp': .1, 'pp': .2, 'p': .3, 'mp': .45, 'mf': .6, 'f': .78, 'ff': .9, 'fff': 1.}
def load(f):
    try: sr, x = wavfile.read(f)
    except Exception:
        r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True).stdout; return np.frombuffer(r, np.float32).reshape(-1, 2).copy()
    x = x.astype(np.float32) / (np.iinfo(x.dtype).max if x.dtype.kind == 'i' else 1); x = x[:, None].repeat(2, 1) if x.ndim == 1 else x[:, :2]
    g = np.gcd(SR, sr); return resample_poly(x, SR // g, sr // g, axis=0).astype(np.float32) if sr != SR else x
def onset(x, thr=.02):  # 立ち上がりの直前まで切る。att=最大音量の6割に届くまでの秒（遅い弓の先回りに使う）
    e = np.abs(x).max(1); k = SR // 200; n = len(e) // k; e = e[:n * k].reshape(n, k).max(1); pk = np.percentile(e, 98) + 1e-9; i = max(0, int(np.argmax(e > thr * pk)) - 1); j = int(np.argmax(e[i:] > .6 * pk)); return i * k, j * k / SR
def pitch(x, f0, span=70):  # f0 付近（±span セント）で倍音の和が最大になる高さ
    m = x.mean(1); a = int(.35 * SR); s = m[a:a + int(1.6 * SR)]; s = s if len(s) > SR // 3 else m[:SR]; n = 1 << 18; X = np.abs(np.fft.rfft(s * np.hanning(len(s)), n)); X /= X.max() + 1e-9
    c = np.arange(-span, span + 1, 2); best = [sum(X[np.clip(np.round(f0 * h * 2 ** (c / 1200) * n / SR).astype(int), 0, n // 2)] ** .5 / h ** .5 for h in range(1, 9))][0]; i = int(np.argmax(best)); return c[i], float(best[i])
def main():
    os.makedirs(BANK, exist_ok=True); idx = json.load(open(W + '/bank.json')) if os.path.exists(W + '/bank.json') else {}
    only = sys.argv[1:]
    for k, (d, ty, *fl) in PITCHED.items():
        if k in idx or (only and k not in only): continue
        d = f'{L_}/{d[2:]}' if d[:2] == 'L:' else f'{V}/{d}'; fs = sorted(glob.glob(glob.escape(d) + '/*.wav')); rows = []; X = []
        for f in fs:
            b = os.path.basename(f); m = re.search(r'(?:_|^)([A-G][#b]?-?\d)(?=[_.])', b)
            if k.startswith('org'): n0 = None
            elif k == 'timp':  # 音名が無いので、主音を 60〜190Hz で探す
                x = load(f); i, _ = onset(x); m1 = x[i + SR // 10:i + SR].mean(1); Y = np.abs(np.fft.rfft(m1 * np.hanning(len(m1)), 1 << 18)); fr = np.arange(len(Y)) * SR / (1 << 18); Y[(fr < 60) | (fr > 190)] = 0; n0 = int(round(69 + 12 * np.log2(fr[int(np.argmax(Y))] / 440)))
            elif m: n0 = midi(m[1])
            else: continue
            x = load(f); i, at = onset(x); x = x[i:]; v = re.search(r'_vl?(\d)', b); vv = int(v[1]) if v else {'p': 1, 'mp': 2, 'mf': 2, 'f': 3, 'ff': 4, 'loud': 3, 'soft': 1}.get((re.search(r'_(p|mf|mp|ff|f|loud|soft)[_\d.]', b) or [0, 'mf'])[1], 2)
            X.append((b, x, n0, vv, at))
        if k.startswith('org'):  # オルガンは番号＝半音。最低音を測って合わせる
            X = [r for r in X if '_' + fl[0] + '_' in r[0]]; nums = [int(re.search(fl[0] + r'_(\d+)', b)[1]) for b, *_ in X]; lo = min(nums); cand = []
            for base in range(24, 61): cand.append((sum(pitch(X[j][1], 440 * 2 ** ((base + nums[j] - lo - 69) / 12), 40)[1] for j in range(0, len(X), 6)), base))
            base = max(cand)[1]; X = [(b, x, base + n - lo, vv, at) for (b, x, _, vv, at), n in zip(X, nums)]; off = 0
        elif k == 'timp': off = 0
        else:  # 音名の流儀（中央のドが C3 か C4 か）を音で決める
            sc = {o: np.mean([pitch(x, 440 * 2 ** ((n0 + o - 69) / 12), 40)[1] for _, x, n0, *_ in X[::max(1, len(X) // 8)]]) for o in (-24, -12, 0, 12, 24)}; off = max(sc, key=sc.get)
            if sc[-12] > .82 * sc[off] and off == 0 and False: off = -12
        for b, x, n0, vv, at in X:
            n = n0 + off; c, q = pitch(x, 440 * 2 ** ((n - 69) / 12)); x = x[:int(SR * (11 if ty == 's' else 5))]; r = float(np.sqrt((x[:SR * 3] ** 2).mean())); fn = f'{k}__{b[:-4].replace("#", "s").replace(" ", "_")}.npy'; np.save(f'{BANK}/{fn}', x.astype(np.float32)); rows.append(dict(f=fn, n=n, c=int(c), v=vv, at=round(at, 3), rms=r, pk=float(np.abs(x).max()), d=round(len(x) / SR, 2)))
        idx[k] = dict(ty=ty, s=rows); print(k, len(rows), 'oct', off, 'range', min(r['n'] for r in rows), max(r['n'] for r in rows), 'vel', sorted({r['v'] for r in rows}), 'cents', np.percentile([r['c'] for r in rows], [5, 50, 95]), 'att', round(np.median([r['at'] for r in rows]), 2), flush=True)
    for k, ps in PERC.items():
        if k in idx or (only and k not in only): continue
        rows = []
        for p in ps:
            for f in sorted(glob.glob((L_ + '/' + p[2:] if p[:2] == 'L:' else V + '/' + p) + '.wav')):
                x = load(f); i, at = onset(x, .03); x = x[i:][:SR * 14]; b = os.path.basename(f); r = float(np.sqrt((x[:SR // 2] ** 2).mean())); fn = f'{k}__{b[:-4].replace("#", "s").replace(" ", "_")}.npy'; np.save(f'{BANK}/{fn}', x.astype(np.float32)); rows.append(dict(f=fn, rms=r, pk=float(np.abs(x).max()), at=round(at, 3), d=round(len(x) / SR, 2)))
        rows.sort(key=lambda r: r['pk']); idx[k] = dict(ty='x', s=rows); print(k, len(rows), flush=True)
    json.dump(idx, open(W + '/bank.json', 'w'))
if __name__ == '__main__': main()
