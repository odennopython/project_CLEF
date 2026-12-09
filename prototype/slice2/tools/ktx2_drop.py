# ktx2_drop.py：KTX2（UASTC＋Zstandard など、段ごとに別に圧縮された物）から、ミップの上の n 段を外して書き直す（docs/121 A-15）。
#   絵は作り直さない：残る段は元のファイルの段そのまま（画質は、元の絵を遠目で見た時に使われていた段と同じ）。大きさは縦横 1/2^n。
#   使い方：python3 -I tools/ktx2_drop.py <入力.ktx2> <出力.ktx2> <n>
#   段ごとの圧縮（supercompressionScheme 0＝無し・2＝Zstandard）だけを扱う。BasisLZ（1）は全体の辞書を持つので扱わない。
import sys, struct
src, dst, n = sys.argv[1], sys.argv[2], int(sys.argv[3])
b = open(src, 'rb').read()
assert b[:12] == b'\xabKTX 20\xbb\r\n\x1a\n', 'KTX2 ではない'
vk, ts, w, h, d, lc, fc, lv, sc = struct.unpack_from('<9I', b, 12)
dfdO, dfdL, kvdO, kvdL = struct.unpack_from('<4I', b, 48)
sgdO, sgdL = struct.unpack_from('<2Q', b, 64)
assert sc in (0, 2), '段ごとの圧縮ではない（%d）' % sc
assert sgdL == 0, '全体の辞書がある'
assert lv > n >= 1, '段の数が足りない'
L = [struct.unpack_from('<3Q', b, 80 + 24 * i) for i in range(lv)]   # (byteOffset, byteLength, uncompressedByteLength)、段 0＝最も大きい
keep = L[n:]
nlv = lv - n
head = 80 + 24 * nlv
dfd = b[dfdO:dfdO + dfdL]; kvd = b[kvdO:kvdO + kvdL]
out = bytearray(head)
ndfdO = len(out); out += dfd
nkvdO = len(out) if kvdL else 0; out += kvd
while len(out) % 16: out.append(0)
# 段の中身は小さい物から順に置く（元のファイルと同じ並び）
pos = {}
for i in reversed(range(nlv)):
    o, l, u = keep[i]
    while len(out) % 16: out.append(0)
    pos[i] = (len(out), l, u); out += b[o:o + l]
struct.pack_into('<12s9I', out, 0, b[:12], vk, ts, max(1, w >> n), max(1, h >> n) if h else 0, d, lc, fc, nlv, sc)
struct.pack_into('<4I', out, 48, ndfdO, dfdL, nkvdO, kvdL)
struct.pack_into('<2Q', out, 64, 0, 0)
for i in range(nlv): struct.pack_into('<3Q', out, 80 + 24 * i, *pos[i])
open(dst, 'wb').write(out)
print('%s：%dx%d %d 段 %d B → %dx%d %d 段 %d B' % (src, w, h, lv, len(b), max(1, w >> n), max(1, h >> n), nlv, len(out)))
