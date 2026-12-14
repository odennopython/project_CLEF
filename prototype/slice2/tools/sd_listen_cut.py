#!/usr/bin/env python3
# sd_listen_cut.py（音の担当 SD、docs/170 §6）：sd_mixrec.js の出口の録り（*_out.wav）から、聞き比べの頁（tools/listen.html）の mp3 を切り出す。
#   python3 tools/sd_listen_cut.py <録りの置き場> <出力の置き場>
#   大きさは揃えない（前と後の大きさの違いも聞いて比べる物なので、録ったままの大きさ）。128kbps・ステレオ。
import json, os, subprocess, sys
D, O = sys.argv[1], sys.argv[2]
os.makedirs(O, exist_ok=True)
def cut(src, t0, dur, out):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', '%.2f' % max(0, t0), '-t', '%.2f' % dur, '-i', os.path.join(D, src + '_out.wav'),
                    '-af', 'afade=t=in:d=0.05,afade=t=out:st=%.2f:d=0.4' % (dur - 0.4), '-c:a', 'libmp3lame', '-b:a', '128k', os.path.join(O, out)], check=True)
def fin(n):   # 最初のとどめ（finisher の記録＝刃の抜け）の、録りの中の秒
    d = json.load(open(os.path.join(D, n + '.json')))
    dur = int(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=duration_ts', '-of', 'csv=p=0', os.path.join(D, n + '_out.wav')], capture_output=True, text=True).stdout.split()[0]) / d['sr']
    c0 = d['ctxT'] - dur; t = [x[0] - c0 for x in d['sfxLog'] if x[1] == 'finisher']
    return t[0] if t else None
PAIRS = {'s1': ('s1_m1b', 's1_m2', 0, 60), 's5': ('s5_m1', 's5_m2', 0, 60), 's6': ('s6_m1', 's6_m2', 0, 60), 'home': ('shome_m1', 'shome_m2', 2, 40)}
for k, (a, b, t0, dur) in PAIRS.items():
    cut(a, t0, dur, k + '_mix1.mp3'); cut(b, t0, dur, k + '_mix2.mp3')
for w, n in (('mix1', 's1_m1b'), ('mix2', 's1_m2')):
    f = fin(n); print(n, 'finisher at', f)
    if f: cut(n, f - 5, 9, 'kill_' + w + '.mp3')
print('ok', sorted(os.listdir(O)))
