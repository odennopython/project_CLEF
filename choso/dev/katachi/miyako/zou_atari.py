# 彫り直した像が当たりと食い違う所を数える：python3 zou_atari.py <組んだ形> ashi [画]　①登る道の上で、見える面が当たりより高い／低い m ②地面ぎわで、当たりの外へ出た石（すり抜け）と、石の無い当たり（見えない壁）
import sys; from zou_mae import *
def yomu9(id):
    b = zlib.decompress(open(DST + '../zou_mae.bin', 'rb').read(), -15); m = struct.unpack_from('<I', b)[0]; q = json.loads(b[4:4 + m])[id]; P, _, I = hodoku9(b[4 + m + q['at']:][:q['len']], q['n'], q['i']); a = MUKI[id]; return np.stack([P[:, 0] * cos(a) - P[:, 2] * sin(a), P[:, 1], P[:, 0] * sin(a) + P[:, 2] * cos(a)], 1), I, q['sw']
D, id = sys.argv[1:3]; h = atari(D, id); P, I, sw = yomu9(id); K = nuno(id, sw); P2 = np.concatenate([P, K[0]]); I2 = np.concatenate([I, K[1] + len(P)]); tr = BVHTree.FromPolygons(P2.tolist(), I2.tolist())
import re; m = np.array(json.loads(re.search(r'"?' + id + r'"?:(\[[^\]]*\])', open(os.path.dirname(os.path.abspath(__file__)) + '/../../js/tenkuu/zou_michi.js').read()).group(1))).reshape(-1, 2); a = MUKI[id]; m = np.stack([m[:, 0] * cos(a) - m[:, 1] * sin(a), m[:, 0] * sin(a) + m[:, 1] * cos(a)], 1); o = []
for x, z in m:
    L = [];
    for dx, dz in ((0, 0), (.7, 0), (-.7, 0), (0, .7), (0, -.7)): r = tr.ray_cast((x + dx, 90, z + dz), (0, -1, 0))[0]; H = float(h(np.array([x + dx]), np.array([z + dz]))[0]); L.append((r.y if r else 0) - H)
    o.append('(%.0f,%.0f) 当 %.1f 見 %+.1f [%+.1f..%+.1f]' % (x, z, h(np.array([x]), np.array([z]))[0], L[0], min(L), max(L)))
print('\n'.join(o))
c = V(-4.5, 0, -3.); o = []
for y in (4.5, 8.):   # 人の高さ：外から真ん中へ。石が当たりより外（＋：すり抜ける）か、内（−：見えない壁）か
    for k in range(36):
        t = k * PI / 18; d = V(sin(t), 0, cos(t)); r = tr.ray_cast((c + d * 40 + V(0, y, 0)).tolist(), (-d).tolist())[0]; R = np.arange(38, 0, -.15); hh = h(c[0] + d[0] * R, c[2] + d[2] * R); q = R[np.argmax(hh > y)] if (hh > y).any() else 0; o.append('%d°%+.1f' % (k * 10, (np.hypot(r.x - c[0], r.z - c[2]) if r else 0) - q))
    print('高さ', y, ' '.join(o)); o = []
