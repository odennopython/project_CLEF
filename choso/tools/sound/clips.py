"""CC0 の効果音素材を読む・切り分ける・測る。python clips.py フォルダ... で一覧（長さ・重心・低域比・雑音の床・粒の数）"""
import os, sys, glob, subprocess, numpy as np
from scipy.signal import butter, sosfilt, resample_poly
from scipy.ndimage import maximum_filter1d
SR = 48000; W = os.environ.get('SND_WORK', '/tmp/claude-0/s/678062605581/scratchpad/sound'); O = W + '/oga'
_m = {}
def rd(f, mono=True):
    f = f if f.startswith('/') else O + '/' + f; k = (f, mono)
    if k not in _m:
        x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '1' if mono else '2', '-ar', str(SR), '-'], capture_output=True).stdout, np.float32).copy(); _m[k] = x if mono else x.reshape(-1, 2)
    return _m[k]
def find(slug, pat='*'):
    from provenance import allowed
    assert allowed(slug), f'出典が確かめられていない素材: {slug}（tools/sound/provenance.py）'
    return sorted(f for e in ('wav', 'ogg', 'flac', 'mp3') for f in glob.glob(f'{O}/{slug}/**/{pat}.{e}', recursive=True) if '/._' not in f and '__MACOSX' not in f)
def env(x, w=.004): k = int(SR * w); n = len(x) // k; return np.abs(x[:n * k]).reshape(n, k).max(1), k
def events(x, gap=.11, thr=.12, pre=.004, floor=.02, maxlen=2.5):
    """音量の立ち上がりで切り分ける。[(開始,終わり,頂点)] 標本単位"""
    e, k = env(x); pk = e.max() + 1e-9; m = maximum_filter1d(e, int(gap / .004)); on = []; i = 0
    while i < len(e):
        if e[i] > thr * pk and (i == 0 or e[max(0, i - 2):i].max() < e[i] * .7 if i else True):
            j = i
            while j < len(e) and (e[j:j + int(gap / .004)].max() if j < len(e) else 0) > floor * pk and (j - i) * .004 < maxlen: j += 1
            on.append((max(0, i * k - int(pre * SR)), min(len(x), j * k), float(e[i:j].max() if j > i else 0))); i = max(j, i + 1)
        else: i += 1
    return on
def strikes(x, gap=.28, dur=.42, k=3.):
    """歩きの長い録音から一歩ずつ取り出す。周りの静けさに対して k 倍以上の山。大きさの揃った物から返す"""
    from scipy.signal import find_peaks
    from scipy.ndimage import uniform_filter1d, minimum_filter1d
    e, h = env(x, .005); e = uniform_filter1d(e, 5); base = uniform_filter1d(minimum_filter1d(e, 120), 120) + 1e-6; q, _ = find_peaks(e, distance=int(gap / .005), prominence=np.median(e) * .8); q = [i for i in q if e[i] > k * base[i]]; m = np.median(e[q]) if len(q) else 1; q = sorted(q, key=lambda i: abs(np.log(e[i] / m))); o = []
    for i in q:
        a = i
        while a > 0 and e[a] > base[a] * 1.5 + .15 * e[i] and i - a < 24: a -= 1
        o.append(x[a * h:a * h + int(dur * SR)])
    return [y for y in o if len(y) > .3 * SR]
def desc(x):
    e, k = env(x, .01); x_ = x[:SR * 20]; X = np.abs(np.fft.rfft(x_)) ** 2; f = np.fft.rfftfreq(len(x_), 1 / SR); t = X.sum() + 1e-12; c = np.cumsum(X); d = 20 * np.log10(np.percentile(e, 5) / (e.max() + 1e-9) + 1e-6)
    return dict(s=round(len(x) / SR, 2), pk=round(float(np.abs(x).max()), 2), cen=int((X * f).sum() / t), lo=round(float(X[f < 200].sum() / t), 2), hi=round(float(X[f > 4000].sum() / t), 3), bw=int(f[min(len(f) - 1, np.searchsorted(c, .999 * t))]), floor=round(d), n=len(events(x)))
if __name__ == '__main__':
    for s in sys.argv[1:]:
        print('==', s)
        for f in find(*s.split('::')): x = rd(f); d = desc(x) if len(x) > 2000 else {}; print(' ', f.split('/')[-1][:44].ljust(44), *[f'{k}={v}' for k, v in d.items()])
