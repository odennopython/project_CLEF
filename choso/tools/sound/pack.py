"""効果音を1組1本の mp3 に詰める。48kHz・固定レート・前後に頼らない枠（reservoir 0）なので、96kbps なら1枠=288バイト丁度。
枠番号で切り出して decodeAudioData に渡せる。→ game/assets/audio/<組>.mp3 と index.json"""
import os, sys, glob, json, re, subprocess, numpy as np
from clips import SR
S = os.environ.get('SND_WORK', '/tmp/claude-0/s/678062605581/scratchpad/sound'); G = os.path.dirname(os.path.abspath(__file__)) + '/../../game/assets/audio'; FR = 1152
def enc(x, out, kbps, ch):
    x = np.asarray(x, np.float32); r = subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', str(ch), '-i', '-', '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', '-reservoir', '0', '-write_xing', '0', '-id3v2_version', '0', '-compression_level', '2', '-f', 'mp3', out], input=x.tobytes()); assert r.returncode == 0
    n = os.path.getsize(out); assert n % (kbps * 3) == 0, (out, n); return n
PACKS = dict(body=['step', 'foley', 'breath'], arms=['swing', 'impact', 'guard'], world=['world', 'water', 'amb'], place=['work'])
APART = {'amb/ice': 'l_shimo', 'amb/frog': 'l_ashi', 'amb/boom': 'l_deep', 'world/steam': 'l_deep', 'amb/tide_rise': 'l_tide', 'amb/tide_fall': 'l_tide', 'amb/moan': 'place', 'amb/reed': 'place'}  # 土地ごとに後から読む物（初めの1分を軽くする）
for _k, _p in APART.items(): PACKS.setdefault(_p, []); PACKS[_p] += [_k.split('/')[0]] if _k.split('/')[0] not in PACKS[_p] else []
def main(only=None):
    os.makedirs(G, exist_ok=True); J = json.load(open(G + '/index.json')) if os.path.exists(G + '/index.json') else dict(packs={}, clips={})
    P = {**PACKS, **{'v_' + d.split('/v_')[1]: ['v_' + d.split('/v_')[1]] for d in glob.glob(S + '/sfx/v_*')}}
    for pk, groups in P.items():
        if only and pk not in only: continue
        J['clips'] = {k: v for k, v in J['clips'].items() if v['p'] != pk}; buf = [np.zeros(FR * 4, np.float32)]; f = 4; sec = 0
        for g in groups:
            L = {}
            for q in sorted(glob.glob(f'{S}/sfx/{g}/*.npy')): m = re.match(r'(.+)_(\d+)$', os.path.basename(q)[:-4]); L.setdefault(m[1], []).append((int(m[2]), q))
            for n, qs in L.items():
                if APART.get(f'{g}/{n}', 'world' if g in ('world', 'water', 'amb') else pk) != pk: continue
                V = []
                for _, q in sorted(qs): x = np.load(q); nf = -(-len(x) // FR); buf.append(np.pad(x, (0, (nf + 4) * FR - len(x)))); V.append([f, nf, round(len(x) / SR, 3)]); f += nf + 4; sec += len(x) / SR
                J['clips'][f'{g}/{n}'] = dict(p=pk, v=V)
        b = enc(np.concatenate(buf), f'{G}/{pk}.mp3', 96, 1); J['packs'][pk] = dict(fb=288, bytes=b, sec=round(sec, 1)); print(pk, round(sec, 1), 's', b, 'bytes')
    c = np.zeros(FR * 24, np.float32); c[FR * 10] = .9; c[FR * 10 + 1] = -.9; enc(c, G + '/cal.mp3', 96, 1); json.dump(J, open(G + '/index.json', 'w'), separators=(',', ':'), ensure_ascii=False)
if __name__ == '__main__': main(sys.argv[1:])
