"""build_koka.py の音を koka.mp3・naga.mp3 に詰め、いまの index.json に足す。python koka_pack.py 出す先のaudio 元のindex.json [組…]"""
import sys, os, re, glob, json, numpy as np
from clips import SR
from pack import enc, FR
W = os.environ['SND_WORK'] + '/sfx'; out, src, only = sys.argv[1], sys.argv[2], sys.argv[3:] or ['koka', 'naga']; J = json.load(open(src)); os.makedirs(out, exist_ok=True)
for pk in only:
    J['clips'] = {k: v for k, v in J['clips'].items() if v['p'] != pk}; buf = [np.zeros(FR * 4, np.float32)]; f = 4; sec = 0; L = {}
    for q in sorted(glob.glob(f'{W}/{pk}/*.npy')): m = re.match(r'(.+)_(\d+)$', os.path.basename(q)[:-4]); L.setdefault(m[1], []).append((int(m[2]), q))
    for n, qs in L.items():
        V = []
        for _, q in sorted(qs): x = np.load(q); nf = -(-len(x) // FR); buf.append(np.pad(x, (0, (nf + 4) * FR - len(x)))); V.append([f, nf, round(len(x) / SR, 3)]); f += nf + 4; sec += len(x) / SR
        J['clips'][f'{pk}/{n}'] = dict(p=pk, v=V)
    b = enc(np.concatenate(buf), f'{out}/{pk}.mp3', 96, 1); J['packs'][pk] = dict(fb=288, bytes=b, sec=round(sec, 1)); print(pk, round(sec, 1), '秒', b, 'バイト', len(L), '種')
json.dump(J, open(out + '/index.json', 'w'), separators=(',', ':'), ensure_ascii=False)
