# sheets.py：設計画を組んで assets/design/*.svg に書き出す。PNG は render.sh（Chrome）で焼く。
#   python3 sheets.py && bash render.sh
import os
import sys
import math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from svg import Canvas, View, sym
from palette import c, P as PAL
import nagi
import face
import chars
import options

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
INK, MUTE, GRID = '#18112e', '#6e6a85', '#d9d2c4'
BG = '#f4efe6'


def T(cv, x, y, s, size=14, fill=INK, anchor='start', weight='normal'):
    cv.add(f'<text x="{x:.1f}" y="{y:.1f}" font-family="IPAGothic, IPAPGothic, sans-serif" font-size="{size}" fill="{fill}" text-anchor="{anchor}" font-weight="{weight}">{s}</text>')


def header(cv, title, sub):
    T(cv, 40, 52, title, 30, INK, weight='bold')
    T(cv, 40, 80, sub, 14, MUTE)
    cv.add(f'<rect x="40" y="92" width="{cv.w - 80}" height="2" fill="{INK}"/>')


def hline(cv, x0, x1, y, col=GRID, w=1, dash=None):
    da = f'stroke-dasharray="{dash}"' if dash else ''
    cv.add(f'<line x1="{x0}" y1="{y:.1f}" x2="{x1}" y2="{y:.1f}" stroke="{col}" stroke-width="{w}" {da}/>')


def vline(cv, x, y0, y1, col=GRID, w=1, dash=None):
    da = f'stroke-dasharray="{dash}"' if dash else ''
    cv.add(f'<line x1="{x:.1f}" y1="{y0}" x2="{x:.1f}" y2="{y1}" stroke="{col}" stroke-width="{w}" {da}/>')


def dim_v(cv, x, ya, yb, label, side=1):
    """縦の寸法線（画素）"""
    cv.add(f'<line x1="{x}" y1="{ya:.1f}" x2="{x}" y2="{yb:.1f}" stroke="{INK}" stroke-width="1"/>')
    for y in (ya, yb):
        cv.add(f'<line x1="{x - 5}" y1="{y:.1f}" x2="{x + 5}" y2="{y:.1f}" stroke="{INK}" stroke-width="1"/>')
    T(cv, x + 8 * side, (ya + yb) / 2 + 4, label, 12, INK, 'start' if side > 0 else 'end')


def dim_h(cv, xa, xb, y, label):
    cv.add(f'<line x1="{xa:.1f}" y1="{y}" x2="{xb:.1f}" y2="{y}" stroke="{INK}" stroke-width="1"/>')
    for x in (xa, xb):
        cv.add(f'<line x1="{x:.1f}" y1="{y - 5}" x2="{x:.1f}" y2="{y + 5}" stroke="{INK}" stroke-width="1"/>')
    T(cv, (xa + xb) / 2, y - 6, label, 12, INK, 'middle')


def clip_begin(cv, cid, x, y, w, h):
    cv.add(f'<clipPath id="{cid}"><rect x="{x}" y="{y}" width="{w}" height="{h}"/></clipPath><g clip-path="url(#{cid})">')


# ───────────────────────────── 1. 凪の三面図 ─────────────────────────────
def sheet_turnaround():
    k = 4.6
    cv = Canvas(1900, 1060, BG)
    header(cv, '凪（ナギ）三面図　16 歳・158cm・6.5 頭身', '単位 cm・足元が原点。横の細線は 10cm ごと、破線は 1 頭（24.3cm）ごと。正面・横・背の寸法は docs/94 §4.3 の表と同じ値')
    oy = 1000
    xs = (330, 800, 1270)
    for y in range(0, 171, 10):
        hline(cv, 120, 1520, oy - y * k, GRID, 1)
        T(cv, 112, oy - y * k + 4, str(y), 11, MUTE, 'end')
    for i in range(8):
        y = 158 - i * nagi.HU
        if y < 0:
            break
        hline(cv, 120, 1520, oy - y * k, '#b7a9d6', 1, '6,5')
        T(cv, 1528, oy - y * k + 4, f'{i}' if i else '頭頂', 11, '#7a68b0')
    hline(cv, 120, 1520, oy, INK, 1.5)
    nagi.front(View(cv, xs[0], oy, k))
    nagi.side(View(cv, xs[1], oy, k))
    nagi.back(View(cv, xs[2], oy, k, mirror=True))
    for x, s in zip(xs, ('正面', '横（凪の左）', '背')):
        T(cv, x, 128, s, 16, INK, 'middle', 'bold')
    # 寸法
    px = lambda y: oy - y * k
    dim_v(cv, 150, px(158), px(0), '身長 158', 1)
    dim_h(cv, xs[0] - 17.9 * k, xs[0] + 17.9 * k, px(158) - 38, '肩の縫い目 35.8')
    dim_v(cv, xs[0] + 34 * k, px(126.6), px(100.2), '上着の丈 26.4（肩→裾）', 1)
    dim_v(cv, xs[0] + 34 * k, px(99), px(21.6), '袴パンツ 77.4（腰→裾）', 1)
    dim_v(cv, xs[2] - 40 * k, px(131), px(64), '長い尾 95（布の長さ）', -1)
    T(cv, xs[1] + 30 * k, px(150), '目の高さ 145.25', 12, INK)
    T(cv, xs[1] + 30 * k, px(146), '頭の骨 ≒145（Rig.s 用）', 12, '#7a68b0')
    hline(cv, xs[1] - 18 * k, xs[1] + 28 * k, px(145.25), '#7a68b0', 1, '3,3')
    # 右の欄：数の表
    rows = [('身長', '158'), ('頭の高さ（頭頂→顎）', '24.3'), ('肩の縫い目の幅', '35.8'), ('上着の最大幅（108cm）', '37.8'),
            ('股下', '71'), ('袴パンツ裾の幅（片脚）', '15.7'), ('靴の長さ', '25.2'), ('刀：鞘の長さ', '63（刃 60 刃引き）'),
            ('柄', '23（柄頭は右の頭の横）'), ('背の角度', '28°（右肩→左の腰）'), ('マフラー', '幅 9（二つ折り）・尾 95／70'),
            ('風鈴', '径 6.5・短冊 7.5'), ('ポニーテール', '結び 152.4〜154.6 → 先 111（風下へ）')]
    x0, y0 = 1590, 160
    T(cv, x0, y0, '寸法の要点（cm）', 16, INK, weight='bold')
    for i, (a, b) in enumerate(rows):
        y = y0 + 30 + i * 33
        T(cv, x0, y, a, 13, MUTE)
        T(cv, x0, y + 15, b, 14, INK, weight='bold')
    T(cv, x0, 640, '明暗の三段', 16, INK, weight='bold')
    for i, (nm, lab) in enumerate((('n_jacket', '暗：上着（髪はさらに暗い #2a2d4a）'), ('n_hakama', '中：袴パンツ'), ('n_white', '明：師の袖・T・靴下'), ('n_scarf', '差し色：黄（凪だけ）'))):
        y = 660 + i * 40
        cv.add(f'<rect x="{x0}" y="{y}" width="34" height="28" fill="{c(nm)}" stroke="{INK}" stroke-width="0.6"/>')
        T(cv, x0 + 44, y + 19, lab + '　' + c(nm), 13, INK)
    cv.save(os.path.join(OUT, '94_nagi_turnaround.svg'))


# ───────────────────────────── 2. 顔 ─────────────────────────────
def sheet_face():
    cv = Canvas(1900, 1180, BG)
    header(cv, '凪の顔　採用案と比べた 4 案・表情', '顔は 1 頭 24.3cm の中で、目の幅 3.3（顔幅の 23%）、目の高さは頭頂から 12.75。鼻は陰の楔ひとつ、口は一本の線')
    k = 21
    v = View(cv, 400, 120 + 161 * k, k)
    # 頭の目安線
    for y, lab in ((158, '頭頂 158'), (nagi.EYE_Y, '目 145.25'), (148.3, '眉'), (140.7, '鼻先'), (137.9, '口'), (133.7, '顎 133.7')):
        hline(cv, 80, 720, v.p(0, y)[1], '#b7a9d6', 1, '4,4')
        T(cv, 76, v.p(0, y)[1] + 4, lab, 11, '#7a68b0', 'end')
    face.nagi_face(v)
    T(cv, 400, 880, '採用（案 C）：中くらいのアーモンドの目、瞳の下 1/3 に「水平線」の細い光', 14, INK, 'middle', 'bold')
    # 4 案
    opts = [('案A 大きな丸い目', face.opt_A, face.brow_A, '退ける：今の見本の顔と同じ「量産の顔」。幼い'),
            ('案B 切れ長', face.opt_B, face.brow_B, '退ける：遠目に目が消える。冷たく敵に見える'),
            ('案C 採用', face.opt_C, None, '採る：150px でも白目と瞳が残る。水平線が凪の印'),
            ('案D 下がり目・太眉', face.opt_D, face.brow_D, '退ける：弱く見え、刀を振る絵に合わない')]
    kk = 8.2
    for i, (lab, fn, br, why) in enumerate(opts):
        x = 880 + i * 250
        v2 = View(cv, x, 140 + 162 * kk, kk)
        face.nagi_face(v2, eyes=fn, brows=br)
        T(cv, x, 140 + 36 * kk + 14, lab, 14, INK if i != 2 else '#c0392b', 'middle', 'bold')
        a, b = why.split('：', 1)
        T(cv, x, 140 + 36 * kk + 34, a + '：' + b[:12], 12, MUTE, 'middle')
        T(cv, x, 140 + 36 * kk + 50, b[12:], 12, MUTE, 'middle')
    # 4 案を 150px（遊びの画面の大きさ）で
    T(cv, 760, 545, '遊びの画面の大きさ（体 150px ＝ 顔 23px）で同じ 4 案。左＝実寸、右＝2.3 倍', 13, MUTE)
    for i, (lab, fn, br, why) in enumerate(opts):
        x = 880 + i * 250
        v3 = View(cv, x - 40, 560 + 160 * 0.95, 0.95)
        face.nagi_face(v3, eyes=fn, brows=br)
        v4 = View(cv, x + 30, 560 + 160 * 2.2, 2.2)
        face.nagi_face(v4, eyes=fn, brows=br)
    # 表情
    T(cv, 760, 690, '表情 4 つ（顔の形は変えず、まぶた・眉・口だけ）', 16, INK, weight='bold')
    for i, (lab, kw) in enumerate(face.EXPR.items()):
        x = 880 + i * 250
        v5 = View(cv, x, 700 + 162 * kk, kk)
        face.nagi_face(v5, **kw)
        T(cv, x, 700 + 36 * kk + 14, lab, 14, INK, 'middle', 'bold')
    T(cv, 760, 1090, '虹彩：上 #263052 → 中 #3e5683 → 下 #7da2c4、瞳孔 #151a30、水平線 #e8f1f7（太さ 0.13cm）、丸い光は一つだけ', 13, INK)
    T(cv, 760, 1114, 'まつ毛は上の線を太く（0.34cm）目尻で外へ一度だけ払う。下まぶたは目尻の 1/3 だけ。鼻の穴・唇の色は描かない', 13, INK)
    T(cv, 760, 1138, '眉は前髪の上に透かす（不透明度 0.9）。目の下の血色 #eaa59a を 16% で薄く。頬の赤い楕円は照れの表情だけ', 13, INK)
    cv.save(os.path.join(OUT, '94_nagi_face.svg'))


# ───────────────────────────── 3. シルエット案 ─────────────────────────────
def sheet_silhouette():
    cv = Canvas(1900, 1120, BG)
    header(cv, '凪のシルエット 4 案（背面＝遊びの画面の向き）', '上：色（設計の大きさ）／中：影絵 150px（遊びの画面の凪の大きさ）／下：影絵 40px（引きの画・遠くの敵との同時表示）')
    k = 3.0
    for i, (lab, fn) in enumerate(options.OPTS):
        x = 260 + i * 440
        T(cv, x, 130, lab, 16, '#c0392b' if '採用' in lab else INK, 'middle', 'bold')
        v = View(cv, x, 150 + 170 * k, k, mirror=True)
        fn(v)
        options.board_end(v, nagi.M('color'))
        vs = View(cv, x - 60, 760 + 160 * 0.95, 0.95, mirror=True)
        fn(vs, '#18112e')
        options.board_end(vs, nagi.M('#18112e'))
        vt = View(cv, x + 70, 760 + 160 * 0.95, 0.95, mirror=True)
        fn(vt, 'color')
        options.board_end(vt, nagi.M('color'))
        for j, s in enumerate((0.25,)):
            vu = View(cv, x + 150, 760 + 160 * 0.95, s, mirror=True)
            fn(vu, '#18112e')
            vw = View(cv, x + 180, 760 + 160 * 0.95, s, mirror=True)
            fn(vw, 'color')
    notes = [
        '案1：背の箱は 40px で「荷物を背負った人」にしか読めない。二本の尾が左右対称で、風の向きが読めない。刀が腰の横一文字で体と重なる。',
        '案2：一本の尾は風を読むには十分だが、刀が腰の内に隠れ、背から見て「剣士」と分からない。抜く動作（背→前）の絵も弱い。',
        '案3：背の対角線（刀 28°）と、同じ向きへ流れる長短の尾が「斜めの線二本」で揃い、40px でも黄の流れと白い右袖が残る。柄が頭の横に出て、頭の形が左右非対称になる＝背中からでも凪と分かる。',
        '案4：袂は 150px で一番目立つが、腕の動き（受け・斬り）を隠し、刀の読みとぶつかる。マフラー（風の信号）が負ける。和装の衣装に寄り「狙いすぎ」。',
    ]
    for i, s in enumerate(notes):
        T(cv, 60, 1000 + i * 26, s, 13, INK if i == 2 else MUTE)
    cv.save(os.path.join(OUT, '94_silhouette_options.svg'))


# ───────────────────────────── 4. 並び（全員）─────────────────────────────
def draw_char(v, fn, mode='color'):
    (nagi.front if fn is None else fn)(v, mode)


def sheet_lineup():
    cv = Canvas(2160, 1500, BG)
    header(cv, '人物の並び　凪・ボス 5 体・雑魚 3 型', '上：色（正面、同じ縮尺 1cm＝2.3px）／中：顔（同じ縮尺 1cm＝7px）／下：影絵 110px（遊びの画面の敵の大きさ）と 40px')
    k = 2.3
    oy = 900
    hline(cv, 40, 2120, oy, INK, 1)
    for y in range(0, 351, 50):
        hline(cv, 40, 2120, oy - y * k, GRID, 1)
        T(cv, 36, oy - y * k + 4, str(y), 10, MUTE, 'end')
    for i, (name, fn, h) in enumerate(chars.ALL):
        x = 140 + i * 235
        draw_char(View(cv, x, oy, k), fn)
        T(cv, x, oy + 26, name, 16, INK, 'middle', 'bold')
        T(cv, x, oy + 44, f'{h}cm', 12, MUTE, 'middle')
    # 顔の帯
    T(cv, 40, 990, '顔（頭頂から 34cm を切り出し）', 13, MUTE)
    kf = 7.0
    for i, (name, fn, h) in enumerate(chars.ALL):
        x = 140 + i * 235
        top = h if name != '椋' else h + 6
        clip_begin(cv, f'hc{i}', x - 105, 1000, 210, 220)
        draw_char(View(cv, x, 1000 + 12 + top * kf, kf), fn)
        cv.add('</g>')
        cv.add(f'<rect x="{x - 105}" y="1000" width="210" height="220" fill="none" stroke="{GRID}"/>')
    # 影絵
    T(cv, 40, 1240, '影絵 110px（左）・色（中）・40px（右）', 13, MUTE)
    for i, (name, fn, h) in enumerate(chars.ALL):
        x = 140 + i * 235
        s = 110 / 175
        draw_char(View(cv, x - 40, 1480, s), fn, '#18112e')
        draw_char(View(cv, x + 50, 1480, s), fn, 'color')
        draw_char(View(cv, x + 95, 1480, 40 / 175), fn, '#18112e')
    cv.save(os.path.join(OUT, '94_lineup.svg'))


# ───────────────────────────── 5. 色 ─────────────────────────────
LIGHTS = [('1 夏の昼', '#fffaf0', '#b9c4e6'), ('2 夕の商店街', '#ffdcab', '#a596c8'), ('3 黄昏の河原', '#f6b09a', '#7d73b0'),
          ('4 雨夜', '#9aa6d8', '#4c4c86'), ('5 嵐→夜明け', '#ffd2c2', '#8c92c4')]


def mul(a, b):
    a = int(a[1:], 16); b = int(b[1:], 16)
    r = [((a >> s) & 255) * ((b >> s) & 255) // 255 for s in (16, 8, 0)]
    return '#%02x%02x%02x' % tuple(r)


GROUPS = [
    ('凪', ['n_hair', 'n_skin', 'n_iris', 'n_jacket', 'n_white', 'n_tee', 'n_hakama', 'n_strap', 'n_scarf', 'n_sock', 'n_shoe', 'n_sole', 'n_saya', 'n_tsuka', 'n_tsuba', 'n_steel', 'n_tag', 'n_grip']),
    ('番太', ['b_happi', 'b_eri', 'b_under', 'b_pants', 'b_hair', 'b_skin']),
    ('招き', ['m_haori', 'm_knit', 'm_pants', 'm_tekko', 'm_mask', 'm_ear', 'm_hair', 'm_iris', 'm_skin']),
    ('椋', ['k_coat', 'k_speck', 'k_pants', 'k_hat', 'k_orange', 'k_hair', 'k_skin']),
    ('纏持ち', ['o_hanten', 'o_refl', 'o_nikka', 'o_tabi', 'o_tenugui', 'o_skin', 'o_hair']),
    ('無風', ['f_jacket', 'f_white', 'f_hair', 'f_pants', 'f_skin', 'f_iris', 'f_brass']),
    ('雑魚', ['t_happi', 't_pants', 't_skin', 'c_anorak', 'c_gaiter', 'c_tights', 'g_coat', 'g_cloth', 'g_skin']),
]


def sheet_palette():
    cv = Canvas(1900, 1500, BG)
    header(cv, '色の表　基調・陰1・陰2（くぼみ）・線', 'sRGB。陰は「基調を暗くする」のでなく色相を寄せた値（肌→赤み、布→藍紫、黄→橙）。線は基調×0.45 を藍へ。黒（#000）は使わない（docs/68）')
    y = 120
    for g, names in GROUPS:
        T(cv, 40, y + 20, g, 16, INK, weight='bold')
        for j, n in enumerate(names):
            col = j % 6; row = j // 6
            x = 140 + col * 290
            yy = y + row * 56
            vals = PAL[n]
            for q, hx in enumerate(vals[:4]):
                cv.add(f'<rect x="{x + q * 30}" y="{yy}" width="30" height="30" fill="{hx}" stroke="{INK}" stroke-width="0.4"/>')
            T(cv, x, yy + 44, n, 11, MUTE)
            T(cv, x + 126, yy + 13, vals[0], 12, INK)
            if len(vals) > 1:
                T(cv, x + 126, yy + 28, ' / '.join(vals[1:4]), 9, MUTE)
        y += ((len(names) - 1) // 6 + 1) * 56 + 22
    # 舞台の光での見え（近似）
    y += 10
    T(cv, 40, y + 16, '五つの舞台の光での凪の主な色（近似：基調×光、陰1×陰の光。実機の色は docs/88 の質感の作業で確かめる）', 15, INK, weight='bold')
    keys = ['n_hair', 'n_skin', 'n_jacket', 'n_white', 'n_hakama', 'n_scarf', 'n_shoe']
    y += 34
    for i, (lab, lit, sh) in enumerate(LIGHTS):
        x = 40 + i * 368
        T(cv, x, y + 12, lab, 13, INK, weight='bold')
        cv.add(f'<rect x="{x + 120}" y="{y}" width="16" height="16" fill="{lit}" stroke="{INK}" stroke-width="0.4"/><rect x="{x + 140}" y="{y}" width="16" height="16" fill="{sh}" stroke="{INK}" stroke-width="0.4"/>')
        for j, n in enumerate(keys):
            cv.add(f'<rect x="{x + j * 48}" y="{y + 24}" width="46" height="40" fill="{mul(c(n), lit)}"/>')
            cv.add(f'<rect x="{x + j * 48}" y="{y + 64}" width="46" height="22" fill="{mul(c(n, 1), sh)}"/>')
    T(cv, 40, y + 120, '読み：昼は袖（#eee8dc）が白飛びの手前で止まる。雨夜は上着と髪が藍に沈み、黄も緑がかった黄土へ落ちるので、雨夜だけ黄の発光の縁（docs/88 の縁の光）で救う。黄昏は肌と黄が近づくので黄の陰は橙ではなく茶へ寄せる（#b86a22）。', 13, MUTE)
    T(cv, 40, y + 144, '番太の法被 #a63a35 は肌 #d9b095 から色相で 21° 離し、明るさ（HSL の L）も 0.29 下げた（docs/89 R-6：夏の昼に「裸」に見える問題）。', 13, MUTE)
    cv.save(os.path.join(OUT, '94_palette.svg'))


# ───────────────────────────── 6. 小道具 ─────────────────────────────
def sheet_props():
    cv = Canvas(1900, 1100, BG)
    header(cv, '凪の小道具　刀の拵え・紋・風鈴・板', '刀：刃 60cm（刃引き）・柄 23cm・鞘 63cm。板：8.0 × 31.75 インチ（20.3 × 80.6cm）、車輪 53mm')
    # 刀（横に寝かせる）：saya() は 28° の向きで描くので、回して水平にする
    k = 9.0
    v = View(cv, 0, 0, k)
    kx, ky = v.p(*nagi.KASHIRA)
    cv.add(f'<g transform="translate({120 - kx:.1f},{250 - ky:.1f}) rotate({-62} {kx:.1f} {ky:.1f})">')
    nagi.saya(v, nagi.M('color'))
    cv.add('</g>')
    notes = ['柄：白鮫（生成り #ede6d6）に藍の菱巻き（#2e3a6b）、柄頭は水牛の角（#e6dcc8）',
             '鍔：鉄の丸鍔（#3b3a45）。飾りは入れない',
             '鞘：藍の石目塗り（#2b3352 に #46507a の粒）、鯉口とこじりに角',
             '栗形に生成りの下げ緒を通し、斜め掛けの藍の帯（幅 3cm）へ',
             'こじりに風鈴（舌が無い）。勝ったボスの色紐は柄に結び足す']
    for i, s in enumerate(notes):
        T(cv, 120, 330 + i * 22, s, 13, INK if i == 0 else MUTE)
    # 紋
    vc = View(cv, 1300, 300, 1)
    nagi.crest(vc, 0, 0, 80, INK, 9)
    T(cv, 1300, 420, '紋：丸＋水平線（凪）＋それを切る一本の斜線（風切り）', 14, INK, 'middle', 'bold')
    T(cv, 1300, 442, '背の紋（上着の背・腰板）、木の札、瞳の水平線、風鈴の線、板の裏で繰り返す', 12, MUTE, 'middle')
    # 風鈴
    vf = View(cv, 1680, 360, 18)
    nagi.furin(vf, nagi.M('color'), 0, 14)
    T(cv, 1680, 545, '風鈴（径 6.5）・短冊 2.3×7.5', 13, INK, 'middle', 'bold')
    # 板：上（藍のグリップ）と裏（生成り）
    kb = 8.0
    for j, (lab, top) in enumerate((('板の上：藍のグリップ #2a2c40、生成りの細い線一本', True), ('板の裏：生成り #ede4d2、水平線と、それを切る斜線（紋の拡大）', False))):
        y0 = 560 + j * 250
        L, W = 80.6, 20.3
        x0 = 120
        P = []
        for t in range(0, 181, 15):
            a = math.radians(t + 90)
            P.append((x0 + (W / 2) * kb + (W / 2) * kb * math.cos(a), y0 + (W / 2) * kb - (W / 2) * kb * math.sin(a)))
        for t in range(0, 181, 15):
            a = math.radians(t - 90)
            P.append((x0 + (L - W / 2) * kb + (W / 2) * kb * math.cos(a), y0 + (W / 2) * kb - (W / 2) * kb * math.sin(a)))
        d = 'M' + ' L'.join(f'{x:.1f},{y:.1f}' for x, y in P) + 'Z'
        cv.add(f'<path d="{d}" fill="{c("n_grip") if top else c("n_deck")}" stroke="{INK}" stroke-width="1.5"/>')
        cy = y0 + W / 2 * kb
        if top:
            cv.add(f'<line x1="{x0 + 12 * kb}" y1="{cy}" x2="{x0 + (L - 12) * kb}" y2="{cy}" stroke="{c("n_deck")}" stroke-width="2"/>')
            for bx in (17.5, 63.1):
                for dy in (-2.5, 2.5):
                    for dx in (-2.0, 2.0):
                        cv.add(f'<circle cx="{x0 + (bx + dx) * kb}" cy="{cy + dy * kb}" r="2.6" fill="#4a4c60"/>')
        else:
            cv.add(f'<line x1="{x0 + 4 * kb}" y1="{cy + 1 * kb}" x2="{x0 + (L - 4) * kb}" y2="{cy + 1 * kb}" stroke="{c("n_jacket")}" stroke-width="{0.8 * kb}"/>')
            cv.add(f'<line x1="{x0 + 30 * kb}" y1="{cy + 9 * kb}" x2="{x0 + 52 * kb}" y2="{cy - 9 * kb}" stroke="{c("beni")}" stroke-width="{1.2 * kb}"/>')
            for bx in (17.5, 63.1):
                cv.add(f'<rect x="{x0 + (bx - 4) * kb}" y="{cy - 3.5 * kb}" width="{8 * kb}" height="{7 * kb}" fill="{c("n_truck")}" stroke="{INK}"/>')
                for dy in (-7.8, 7.8):
                    cv.add(f'<rect x="{x0 + (bx - 2.6) * kb}" y="{cy + dy * kb - 1.6 * kb}" width="{5.3 * kb}" height="{3.2 * kb}" rx="4" fill="{c("n_wheel")}" stroke="{INK}"/>')
        T(cv, x0, y0 - 12, lab, 14, INK, weight='bold')
    T(cv, 120, 1060, '板の裏の斜線だけ紅（#ec5b45、UI の「斬る」の色）。ほかの色は凪の服と同じ。ロゴ・文字は入れない（作中のブランドを作らない）', 13, MUTE)
    # 板を横から
    vb = View(cv, 1240, 900, 6.0)
    side_board(vb)
    T(cv, 1480, 960, '横から：ノーズとテールの反り 2.2cm、厚み 1.2、トラック高 5.4、車輪 5.3', 13, INK, 'middle')
    cv.save(os.path.join(OUT, '94_props.svg'))


def side_board(v):
    L = 80.6
    deck = [(0, 8.0), (6, 7.0), (L - 6, 7.0), (L, 8.0), (L, 9.2), (L - 6, 8.2), (6, 8.2), (0, 9.2)]
    v.blob([(0, 9.8), (3, 8.6), (8, 8.0), (L - 8, 8.0), (L - 3, 8.6), (L, 9.8), (L, 11.0), (L - 3, 9.8), (8, 9.2), (3, 9.8), (0, 11.0)], c('n_deck'), INK, 0.15, t=0.3)
    v.line([(3, 10.3), (8, 9.5), (L - 8, 9.5), (L - 3, 10.3)], c('n_grip'), 0.35)
    for bx in (17.5, 63.1):
        v.poly([(bx - 4, 8.0), (bx + 4, 8.0), (bx + 2.2, 5.2), (bx - 2.2, 5.2)], c('n_truck'), INK, 0.12)
        v.ellipse(bx, 2.65, 2.65, 2.65, c('n_wheel'), INK, 0.12)


if __name__ == '__main__':
    sheet_turnaround()
    sheet_face()
    sheet_silhouette()
    sheet_lineup()
    sheet_palette()
    sheet_props()
    print('ok')
