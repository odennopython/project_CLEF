#!/usr/bin/env python3
# brand_build.py（docs/91 §3）：題名『風切 KAZEKIRI』の字組みを、書体から輪郭（SVG のパス）に起こす。書体の読み込みを待たずに起動の一枚目へ出すため。
#   入力：Shippori Mincho（SemiBold＝題名・アイコン）と Zen Kaku Gothic New（Medium＝KAZEKIRI）。どちらも SIL OFL 1.1。元の TTF はリポジトリに置かない（8MB）。
#     FONT_SRC＝元の TTF の置き場（google/fonts の ofl/shipporimincho・ofl/zenkakugothicnew から取る）
#   出力：assets/brand/logo.svg（縦組みの題名）・icon.svg（ホーム画面のアイコン 1024²、角は OS が丸める）・icon-mono.svg（単色）、
#         index.html の <!--logo--> … <!--/logo--> の間（起動の一枚目の題名）
#   使い方：FONT_SRC=/path/to/ttf python3 tools/brand_build.py
import os, re, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
SRC = os.environ.get('FONT_SRC') or sys.exit('FONT_SRC を指定（元の TTF の置き場）')
MIN = TTFont(os.path.join(SRC, 'ShipporiMincho-SemiBold.ttf'))
GOT = TTFont(os.path.join(SRC, 'zk_ZenKakuGothicNew-Medium.ttf'))

def glyph_path(font, ch, x, y, scale, vertical=False):
    """1 字の輪郭。(x, y)＝字の箱の左上（SVG 座標、下向き）。横組みは送り幅、縦組みは字の箱 1em。返り値 (d, 送り)"""
    cmap = font.getBestCmap(); gs = font.getGlyphSet(); name = cmap[ord(ch)]
    upm = font['head'].unitsPerEm; asc = font['hhea'].ascent if not vertical else upm * 0.88   # 縦組みの字の箱：上端＝ascender 相当（明朝は 0.88em で字面の中心が箱の中心に来る）
    pen = SVGPathPen(gs); tp = TransformPen(pen, (scale, 0, 0, -scale, x, y + asc * scale)); gs[name].draw(tp)
    bp = BoundsPen(gs); gs[name].draw(TransformPen(bp, (scale, 0, 0, -scale, x, y + asc * scale))); BB.append(bp.bounds)
    adv = font['vmtx'][name][0] if vertical and 'vmtx' in font else font['hmtx'][name][0]
    return pen.getCommands(), adv * scale
BB = []
def bbox_all(lst):
    return min(b[0] for b in lst), min(b[1] for b in lst), max(b[2] for b in lst), max(b[3] for b in lst)

def fmt(d):
    return re.sub(r'(-?\d+\.\d{2})\d+', r'\1', d)

# ── 題名の字組み（縦）：風・切を 1em 送り＋字間 0.14em。KAZEKIRI は左に、字の中心線から 0.62em 離して横倒し（上から下へ読む）、字間 0.42em ──
E = 100.0                                    # 1em＝100（viewBox の単位）
d1, a1 = glyph_path(MIN, '風', 0, 0, E / 1000, True)
d2, a2 = glyph_path(MIN, '切', 0, E * 1.14, E / 1000, True)
kan = fmt(d1 + d2)
kx0, ky0, kx1, ky1 = bbox_all(BB[:2])
# KAZEKIRI：0.15em の大きさ、横倒し。字の上端から始めて、題名の高さの 9 割へ字間を割り付ける
LAT = 'KAZEKIRI'; ls = E * 0.15 / 1000
parts = []; adv = 0; advs = []
for ch in LAT:
    d, a = glyph_path(GOT, ch, 0, 0, ls); parts.append(d); advs.append(a); adv += a
span = (ky1 - ky0) * 0.86; gap = (span - adv) / (len(LAT) - 1)
lat = ''; pos = 0
lx = kx0 - E * 0.30                          # 題名の左端から 0.30em 左に、字の並びの基準線
for d, a in zip(parts, advs):
    # 横倒し（時計回り 90°）：(x, y) → (lx − y', ky0 + pos + x')。gothic の字の箱の高さ（ascent）を基準線から右へ倒す
    pen_d = d
    lat += f'<path transform="translate({lx:.2f} {ky0 + pos:.2f}) rotate(90)" d="{fmt(pen_d)}"/>'
    pos += a + gap
pad = E * 0.06
vx0, vy0 = lx - E * 0.25 - pad, ky0 - pad
vw, vh = kx1 + pad - vx0, ky1 + pad - vy0
LOGO_INNER = f'<path class="lg-k" d="{kan}"/><g class="lg-l">{lat}</g>'
logo_svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vx0:.1f} {vy0:.1f} {vw:.1f} {vh:.1f}" fill="#fff8ee">{LOGO_INNER}</svg>\n'
open(os.path.join(ROOT, 'assets/brand/logo.svg'), 'w').write(logo_svg)

# ── 起動の一枚目（index.html）に入れる版：class と aria だけ違う ──
inline = f'<svg class="logo" viewBox="{vx0:.1f} {vy0:.1f} {vw:.1f} {vh:.1f}" role="img" aria-label="風切 KAZEKIRI">{LOGO_INNER}</svg>'
ip = os.path.join(ROOT, 'index.html'); html = open(ip).read()
if '<!--logo-->' in html:
    html = re.sub(r'<!--logo-->.*?<!--/logo-->', lambda m: '<!--logo-->' + inline + '<!--/logo-->', html, flags=re.S); open(ip, 'w').write(html)

# ── アイコン 1024²：夏の昼の空（上は深い空色、地平は白んだ水色）、右上がりの細い一太刀、中央に縦組みの「風切」（生成り）。角丸は OS が付ける＝四角のまま ──
S = 1024; k = 4.1                              # 題名の 1em＝410px
cx = S / 2; gh = (ky1 - ky0) * k; gw = (kx1 - kx0) * k
tx = cx - (kx0 + kx1) / 2 * k; ty = S / 2 - (ky0 + ky1) / 2 * k + 6
icon = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {S} {S}">
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d4fae"/><stop offset=".55" stop-color="#4f8fde"/><stop offset=".86" stop-color="#a9d2f3"/><stop offset="1" stop-color="#e8f1f4"/></linearGradient>
<radialGradient id="sun" cx=".78" cy=".2" r=".62"><stop offset="0" stop-color="#fff6e4" stop-opacity=".55"/><stop offset="1" stop-color="#fff6e4" stop-opacity="0"/></radialGradient>
<linearGradient id="cut" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#fff8ee" stop-opacity="0"/><stop offset=".45" stop-color="#fff8ee" stop-opacity=".9"/><stop offset="1" stop-color="#fff8ee" stop-opacity="0"/></linearGradient>
</defs>
<rect width="{S}" height="{S}" fill="url(#sky)"/><rect width="{S}" height="{S}" fill="url(#sun)"/>
<path d="M120 842 L 916 210" stroke="url(#cut)" stroke-width="5" stroke-linecap="round"/>
<g transform="translate({tx:.1f} {ty:.1f}) scale({k})" fill="#fff8ee"><path d="{kan}"/></g>
</svg>
'''
open(os.path.join(ROOT, 'assets/brand/icon.svg'), 'w').write(icon)
mono = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {S} {S}"><g transform="translate({tx:.1f} {ty:.1f}) scale({k})" fill="#000"><path d="{kan}"/></g></svg>
'''
open(os.path.join(ROOT, 'assets/brand/icon-mono.svg'), 'w').write(mono)
print('logo viewBox', round(vw, 1), round(vh, 1), 'bytes', len(inline), 'icon', len(icon))
