#!/usr/bin/env python3
# sd_attack.py（音の担当 SD、docs/184 §3）：標本の立ち上がりと、短い音で切った時に届く大きさを数える
#   python3 tools/sd_attack.py '<標本の glob>' <音の長さ秒>
#   出す物：-3dB に届くまでの秒、半分（50%）に届くまでの秒（sd_score の lag_of と同じ測り方。補正の上限 0.15 秒を超える数）、音の長さで切った時の平均の大きさ（その標本の山に比べた dB）
import glob, sys, subprocess, numpy as np
SR = 44100
def load(p):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    x = np.frombuffer(r, np.float32); nz = np.argmax(np.abs(x) > 0.01 * np.abs(x).max()); return x[nz:]
g, dur = sys.argv[1], float(sys.argv[2]); A, L, R = [], [], []
for f in sorted(glob.glob(g)):
    x = load(f); w = int(.01 * SR); e = np.sqrt(np.convolve(x ** 2, np.ones(w) / w, 'same')); pk = e[:SR].max(); m = e[:int(.6 * SR)]
    lag = np.argmax(m >= 0.5 * m.max()) / SR; L.append(lag); A.append(np.argmax(e >= 0.7 * pk) / SR)
    seg = e[int(min(lag, .15) * SR):int((min(lag, .15) + dur) * SR)]; R.append(20 * np.log10(np.sqrt((seg ** 2).mean()) / pk))
L = np.array(L)
print('files %d  -3dB まで median %.3fs  50%% まで median %.3fs（0.15 秒超 %d）  %.3f 秒で切った平均 median %.1f dB・最悪 %.1f dB' % (len(L), np.median(A), np.median(L), (L > .15).sum(), dur, np.median(R), min(R)))
