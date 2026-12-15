# 刀の当たりの聞き比べの続き音（docs/170 §13.4）。弾き a・b・c → 完璧 → 受け の順に、各音を鳴り切らせてから次へ。
# 今の音と案 4〜6 を同じ並べ方・同じ間で、ステレオ 192kbps に書き出す（案 4〜6 の受けは今の音のまま）。
import os, subprocess, sys, numpy as np
SR = 44100; SFX = os.path.join(os.path.dirname(__file__), '..', 'assets', 'audio', 'sfx'); OUT = sys.argv[1]
def load(p):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, dtype=np.float32).reshape(-1, 2).astype(np.float64)
for tag, pf in [('now', ''), ('c4', 'c4_'), ('c5', 'c5_'), ('c6', 'c6_')]:
    parts = []
    for n in ['parry_a', 'parry_b', 'parry_c', 'perfect', 'ukeru']:
        f = os.path.join(SFX, (pf if n != 'ukeru' else '') + n + '.mp3'); x = load(f)
        gap = 0.6 if n == 'perfect' else 0.35   # 完璧の後は一拍おいて受け
        parts += [x, np.zeros((int(max(0.0, 1.0 - len(x) / SR) * SR + gap * SR), 2))]
    y = np.concatenate([np.zeros((int(0.3 * SR), 2))] + parts)
    p = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f64le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '192k',
                        os.path.join(OUT, 'clang2_' + tag + '.mp3')], input=y.astype('<f8').tobytes(), check=True)
    print(tag, round(len(y) / SR, 1), 's')
