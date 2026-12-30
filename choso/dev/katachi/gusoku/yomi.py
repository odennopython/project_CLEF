# 具足と体の資産を読む・書く（形式3の具足、形式2の体）。骨の置き方（dousa.cjs の _hone.json）で動かす
import json, os, zlib, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); YO = os.environ.get('YO') or os.path.join(H, '../../shisan/assets/yoroi/'); CH = os.path.join(H, '../../shisan/assets/chars/')
SOROI = 'sabi moraiki kujira kamome rofu ami hasu tsurigane rousoku torikago haguruma9 kabutogani warabocchi konoe shimogitsune nanazao todai noubi taruhi enrai hikishio mumei ryuurin kaerazu'.split()
BN = 'hips spine chest neck head clavL armL foreL handL thighL shinL footL toeL clavR armR foreR handR thighR shinR footR toeR'.split(); BI = {n: i for i, n in enumerate(BN)}
def yoroi(n, d=YO):
    j = json.load(open(d + n + '.json')); b = open(d + n + '.bin', 'rb').read(); b = zlib.decompress(b, -15) if j.get('z') else b; v = j['v']; o = [0]
    def at(t, k): a = np.frombuffer(b, t, v * k, o[0]).reshape(v, k).copy(); o[0] += a.nbytes; return a
    q = at(np.uint16, 4); r = dict(q=q, p=np.array(j['lo']) + q[:, :3] / 65535 * np.array(j['sz']), uv=at(np.float16, 2), nao=at(np.int8, 4), am=at(np.uint8, 4), si=at(np.uint8, 4), sw=at(np.uint8, 4)); r['i'] = np.frombuffer(b, np.uint16, j['i'], o[0]).reshape(-1, 3).astype(np.int32); r['j'] = j; return r
def kaku(n, r, d=YO):  # 重み・索引を替えて書き戻す（点の数を変えたら j['v'] も）
    j = r['j']; j['v'] = len(r['q']); j['i'] = int(r['i'].size); b = b''.join(r[k].astype(t).tobytes() for k, t in (('q', np.uint16), ('uv', np.float16), ('nao', np.int8), ('am', np.uint8), ('si', np.uint8), ('sw', np.uint8))) + r['i'].astype(np.uint16).tobytes()
    c = zlib.compressobj(9, zlib.DEFLATED, -15); open(d + n + '.bin', 'wb').write(c.compress(b) + c.flush() if j.get('z') else b); json.dump(j, open(d + n + '.json', 'w'), separators=(',', ':'))
def karada(n, d=CH):  # player は公開の写し（PS）に在る
    if not os.path.exists(d + n + '.json'): d = os.environ.get('PS', '/home/user/odennopython/project_soul') + '/assets/chars/'
    j = json.load(open(d + n + '.json')); b = open(d + n + '.bin', 'rb').read(); v = j['verts']; assert j.get('fmt') == 2; q = np.frombuffer(b, np.uint16, v * 4).reshape(v, 4); o = v * 8 + v * 4; nn = np.frombuffer(b, np.int8, v * 4, o).reshape(v, 4); o += v * 4; si = np.frombuffer(b, np.uint8, v * 4, o).reshape(v, 4); o += v * 4; sw = np.frombuffer(b, np.uint8, v * 4, o).reshape(v, 4); o += v * 4
    return dict(p=np.array(j['lo']) + q[:, :3] / 65535 * np.array(j['sz']), nao=nn, si=si, sw=sw, i=np.frombuffer(b, np.uint16, j['index'], o).reshape(-1, 3).astype(np.int32), j=j)
def tsunagi(p, i, e=2e-4):  # つながった塊の番号（同じ所の点は溶かして数える）
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    u, w = np.unique(np.round(p / e).astype(np.int64), axis=0, return_inverse=True); w = w.ravel(); f = w[i]; n = len(u); c = connected_components(coo_matrix((np.ones(len(f) * 2), (np.r_[f[:, 0], f[:, 1]], np.r_[f[:, 1], f[:, 2]])), (n, n)), directed=False)[1]; return c[w]
J0 = json.load(open(CH + 'shujin.json'))['joints']
for _k in range(8):  # 揺れの骨（js/yure.js の SUJI・HOKA と同じ）
    _a = _k * np.pi / 4; _s, _c = np.sin(_a), np.cos(_a); J0[f'yure{21 + _k * 2}'] = [_s * .165, .965, _c * .135]; J0[f'yure{22 + _k * 2}'] = [_s * .225, .715, _c * .190]
J0.update(yure37=[.205, 1.47, -.005], yure38=[-.205, 1.47, -.005], yure39=[0, 1.46, -.15], yure40=[0, 1.32, .19])
def ugokasu(r, M, bn=BN, J=J0):  # M：骨の数×16（列が先）。戻り：動いた点と向き
    A = np.array(M).reshape(-1, 4, 4).transpose(0, 2, 1); A = A.copy()
    for k, n in enumerate(bn[:len(A)]): A[k, :3, 3] -= A[k, :3, :3] @ np.array(J[n])
    w = r['sw'] / np.maximum(1, r['sw'].sum(1, keepdims=True).astype(float)); B = (A[r['si']] * w[..., None, None]).sum(1); n = np.einsum('nij,nj->ni', B[:, :3, :3], r['nao'][:, :3] / 127.); return np.einsum('nij,nj->ni', B[:, :3, :3], r['p']) + B[:, :3, 3], n / np.maximum(1e-6, np.linalg.norm(n, axis=1, keepdims=True))
