# 形を小さく詰める：点を 16bit に丸め、隣との差を、位ごとに並べて gzip。ほどくのは js/tenkuu/kami_hodoku.js
#  python3 tsume.py … assets/kami の w/ と yo/ のうち、まだ詰めていない .bin を全部詰める
import numpy as np, gzip, json, os, sys
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../shisan/assets/kami/')
def tsumeru(b, v, i, yo):
    P = np.frombuffer(b, np.float32, v * 3).reshape(-1, 3); U = np.frombuffer(b, np.float32, v * 2, v * 12).reshape(-1, 2); n = 16 if yo else 8; C = np.frombuffer(b, np.uint8, v * n, v * 20).reshape(-1, 4) if 0 else np.concatenate([np.frombuffer(b, np.uint8, v * 4, v * (20 + 4 * k)).reshape(-1, 4) for k in range(n // 4)], 1); I = np.frombuffer(b, np.uint16, i, v * (20 + n)).astype(np.int64)
    _, f = np.unique(I, return_index=True); used = np.unique(I); o = used[np.argsort(f)]; T = np.full(v, -1); T[o] = np.arange(len(o)); I = T[I]; P, U, C = P[o], U[o], C[o]; v2 = len(o)   # 使う順に並べ替える
    sp = float(np.abs(P).max()) / 32000; su = max(1e-6, float(np.abs(U).max()) / 32000); p = np.round(P / sp).astype(np.int64); u = np.round(U / su).astype(np.int64); df = lambda a: np.diff(a, axis=0, prepend=np.zeros((1,) + a.shape[1:], np.int64))
    zz = lambda a: ((a << 1) ^ (a >> 63)) & 0xFFFF   # 差は 16bit で一周させる
    w16 = lambda a: ((a + 32768) & 0xFFFF) - 32768; S = np.concatenate([df(p), df(u)], 1); S = zz(w16(S)).T.ravel(); J = zz(w16(df(I[:, None])[:, 0])); c8 = (df(C.astype(np.int64)) & 255).astype(np.uint8).T.ravel()
    return gzip.compress(np.array([sp, su], np.float32).tobytes() + np.array([v2, i, 1 if yo else 0], np.uint32).tobytes() + (S & 255).astype(np.uint8).tobytes() + (S >> 8).astype(np.uint8).tobytes() + c8.tobytes() + (J & 255).astype(np.uint8).tobytes() + (J >> 8).astype(np.uint8).tobytes(), 9, mtime=0), v2
def hodoku(z):  # e.py が使う。元の並びへ戻す
    b = gzip.decompress(z); sp, su = np.frombuffer(b, np.float32, 2); v, i, yo = np.frombuffer(b, np.uint32, 3, 8); v, i, n = int(v), int(i), 16 if yo else 8; o = 20; m = v * 5; S = np.frombuffer(b, np.uint8, m, o).astype(np.int64) | np.frombuffer(b, np.uint8, m, o + m).astype(np.int64) << 8; o += 2 * m; uz = lambda a: (a >> 1) ^ -(a & 1); w16 = lambda a: ((a + 32768) & 0xFFFF) - 32768
    S = w16(np.cumsum(uz(S).reshape(5, v), 1)); c = np.cumsum(np.frombuffer(b, np.uint8, v * n, o).reshape(n, v), 1, dtype=np.uint64).astype(np.uint8).T; o += v * n; J = np.frombuffer(b, np.uint8, i, o).astype(np.int64) | np.frombuffer(b, np.uint8, i, o + i).astype(np.int64) << 8; I = (np.cumsum(uz(J)) & 0xFFFF).astype(np.uint16)
    return (S[:3].T * sp).astype(np.float32).tobytes() + (S[3:].T * su).astype(np.float32).tobytes() + b''.join(c[:, k:k + 4].tobytes() for k in range(0, n, 4)) + I.tobytes()
yomu = lambda f: (lambda b: hodoku(b) if b[:2] == b'\x1f\x8b' else b)(open(f, 'rb').read())
if __name__ == '__main__':
    a = z = 0
    for d in ('w', 'yo'):
        for f in sorted(os.listdir(D + d)):
            if not f.endswith('.bin'): continue
            b = open(D + d + '/' + f, 'rb').read()
            if b[:2] == b'\x1f\x8b': z += len(b); continue
            jf = D + d + '/' + f[:-4] + '.json'; j = json.load(open(jf)); q, v2 = tsumeru(b, j['v'], j['i'], d == 'yo'); r = hodoku(q); assert len(r) == v2 * (36 if d == 'yo' else 28) + j['i'] * 2, f
            j['v'] = v2; open(D + d + '/' + f, 'wb').write(q); json.dump(j, open(jf, 'w')); a += len(b); z += len(q)
    print(f'詰めた {a / 1e6:.2f} → 全部で {z / 1e6:.2f} MB')
