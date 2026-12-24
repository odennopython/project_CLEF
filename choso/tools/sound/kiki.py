"""人に聴いてもらう切り出し。輪の途中から取り、頭と尻だけ薄く。python kiki.py 出す先"""
import sys, subprocess, numpy as np
from orch import W, SR
L = [('1_chichi_kouhan', 'mura_chichi_p2', 0., 58.32), ('2_haha_kouhan', 'mura_haha_p2', 4 * 13 * 60 / 216, 57.78), ('3_oldrek_kouhan_A_koe', 'kiki_oldrek_koe', 64 * 60 / 88, 54.55), ('3_oldrek_kouhan_B_gakki', 'boss_oldrek_p2', 64 * 60 / 88, 54.55)]
for o, i, a, d in L:
    x = np.load(f'{W}/mus/{i}.npy').astype(np.float32); k = np.arange(int(a * SR), int((a + d) * SR)) % len(x); y = x[k].copy(); n = int(1.8 * SR); y[:2400] *= np.linspace(0, 1, 2400)[:, None]; y[-n:] *= np.linspace(1, 0, n)[:, None] ** 1.5
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '192k', f'{sys.argv[1]}/{o}.mp3'], input=y.tobytes(), check=True); print(o, round(d, 1), '秒')
