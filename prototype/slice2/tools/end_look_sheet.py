# 飆の見た目の門の並べ（docs/150 §19）。end_look.js（本編・今の飆）と end_concept.js（案の仮の画）の画を、字を付けて並べる。
#   python3 tools/end_look_sheet.py <本編と今の飆のフォルダ> <案のフォルダ> <出力のフォルダ>
import sys, os
from PIL import Image, ImageDraw, ImageFont
LOOK, CON, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(OUT, exist_ok=True)
F = '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc'
f16, f20, f26 = (ImageFont.truetype(F, n) for n in (16, 20, 26))
def tile(p, w):
    im = Image.open(p).convert('RGB'); h = round(im.height * w / im.width); return im.resize((w, h), Image.LANCZOS)
def sheet(rows, out, title, w=195):
    # rows：[(行の名, [(画の道, 下の字), …]), …]
    pad, cap, head = 8, 44, 48
    th = round(844 * w / 390); cols = max(len(r[1]) for r in rows); lw = 120
    S = Image.new('RGB', (lw + cols * (w + pad) + pad, head + len(rows) * (th + cap + pad)), (24, 24, 26)); d = ImageDraw.Draw(S)
    d.text((pad, 10), title, font=f26, fill=(240, 240, 240))
    for ri, (name, items) in enumerate(rows):
        y = head + ri * (th + cap + pad)
        for li, line in enumerate(name.split('\n')): d.text((pad, y + 6 + li * 26), line, font=f20, fill=(235, 220, 190))
        for ci, (p, c) in enumerate(items):
            x = lw + ci * (w + pad)
            if p and os.path.exists(p): S.paste(tile(p, w), (x, y))
            else: d.rectangle([x, y, x + w, y + th], outline=(90, 90, 90)); d.text((x + 8, y + th / 2), '（無し）', font=f16, fill=(150, 150, 150))
            for li, line in enumerate(c.split('\n')[:2]): d.text((x + 2, y + th + 3 + li * 20), line, font=f16, fill=(220, 220, 220))
    S.save(out, quality=84); print(out, S.size)
ST = [('1', 'S1 凪の坂'), ('6', 'S6 影追いの石段'), ('2', 'S2 西日の通り'), ('3', 'S3 河川敷と鉄橋'), ('7', 'S7 甍の道'), ('4', 'S4 灯の消える街'), ('5', 'S5 防波堤と灯台')]
main = [(os.path.join(LOOK, f's{n}.png'), t) for n, t in ST]
PN = ['P2 アーケード', 'P3 石段', 'P4 川沿い', 'P5 浜', 'P1 S1の町', 'P2 アーケード', 'P3 石段', 'P4 川沿い', 'P5 浜', 'P2 アーケード']
now = [(os.path.join(LOOK, f't{k}.png'), PN[k - 1]) for k in range(1, 11)]
CAP = {
  'A': ['眼の真上・白い昼\n壁は遠い', '眼の縁から金の夕\n欠片が光る', '壁の際・嵐の暗さ\n横殴りの雨と欠片', '明けの桃色\n上りの欠片の道'],
  'B': ['潮は遠い・船の墓場\n夕の靄', '沈んだ村と鳥居\n潮が見える', '潮の壁が迫る\nテトラの野', '岩礁と海藻・逆光\n濡れた砂の照り'],
  'C': ['藍の帆・真昼\n芒の丘', '柿渋の帆\n下りの板の道', '青緑の帆・霞\n吊りの所', '墨の縞の帆\n風車の野'],
}
NAME = {'A': '案 A\n眼の中の\n浮き街', 'B': '案 B\n退き潮の\n底', 'C': '案 C\n芒の野の\n帆場'}
for c in 'ABC':
    sheet([(NAME[c], [(os.path.join(CON, f'{c}{v}.png'), CAP[c][v]) for v in range(4)])], os.path.join(OUT, f'look_{c}.jpg'), f'飆の見た目 {NAME[c].replace(chr(10), " ")}（仮の画：箱と板だけ。色・光・天気・地形の形を見る）', w=260)
sheet([('本編\n7 ステージ', main), ('今の飆\n区間 1〜10', now)], os.path.join(OUT, 'look_gate_now.jpg'), '門の並べ：本編 7 ステージと、今の飆の世界（部品 P1〜P5＝S1・S2・S6・S3・S5 の借り物）の区間 10', w=150)
sheet([('本編\n7 ステージ', main)] + [(NAME[c], [(os.path.join(CON, f'{c}{v}.png'), CAP[c][v].split(chr(10))[0]) for v in range(4)]) for c in 'ABC'], os.path.join(OUT, 'look_gate_mock.jpg'), '門の並べの形（本編 7 と、案ごとの辻 4 つの仮の画）', w=150)
# 案 A の仕上げに近い一枚（tools/eye_mock.js、第 4 引数＝そのフォルダ）を本編 7 と並べる
if len(sys.argv) > 4:
    EYE = sys.argv[4]
    eye = [(os.path.join(EYE, f'eye_{l}.png'), t) for l, t in [('noon', 'A 白い昼'), ('dusk', 'A 金の夕'), ('storm', 'A 壁際の嵐')]]
    sheet([('本編\n7 ステージ', main), ('案 A\n仕上げの試し', eye + [(os.path.join(LOOK, 't1.png'), '（比べ）今の飆 P2')])], os.path.join(OUT, 'look_eye_gate.jpg'), '案 A「眼の中の浮き街」の仕上げの試し（人物・HUD・後処理は本物、世界は試しの部品）と本編 7', w=150)
    sheet([('案 A', eye)], os.path.join(OUT, 'look_eye.jpg'), '案 A「眼の中の浮き街」の仕上げの試し（同じ組の同じ時、光と欠片の並びだけ替えた 3 枚）', w=390)
