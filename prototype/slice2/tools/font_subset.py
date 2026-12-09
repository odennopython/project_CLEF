#!/usr/bin/env python3
# font_subset.py（docs/91 §3.2）：画面に出す字だけを書体から抜き出して woff2 にする（自前配信。Google Fonts へ行かない）。
#   明朝＝Shippori Mincho Medium（見出し・項目）、ゴシック＝Zen Kaku Gothic New Medium（小さな欧文の見出し・数字）。どちらも SIL OFL 1.1（assets/fonts/OFL-*.txt）。
#   字の集め方：js/ の全部の .js（meta.js・swords.js・forge.js・dojo.js など、後から足されるファイルも含む。docs/112 §3.9）と index.html の中の、和文（かな・漢字・約物）と ASCII。
#     字を足したら実行し直す（足りない字は端末の書体に落ち、1 つの言葉の中で字の太さと形が変わる）。明朝とゴシックは同じ字を収録する（説明の文・数える数字はゴシック＝docs/112 §3.6）。
#   OFL：書体名を変えずに配る時は「改変版」に当たるが、Shippori Mincho・Zen Kaku Gothic New の OFL には Reserved Font Name の指定が無い（OFL.txt の冒頭）。
#   使い方：FONT_SRC=/path/to/ttf python3 tools/font_subset.py
import os, sys
from fontTools import subset

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
SRC = os.environ.get('FONT_SRC') or sys.exit('FONT_SRC を指定（元の TTF の置き場）')
import re, glob
FILES = sorted(glob.glob(os.path.join(ROOT, 'js', '*.js')))
text = ''
for f in FILES:
    src = open(f, encoding='utf-8').read()
    src = re.sub(r'/\*.*?\*/', '', src, flags=re.S); src = re.sub(r'(?m)(^|[^:\\])//.*$', r'\1', src)   # 注釈は画面に出ないので除く
    text += src   # 文字列の中だけを拾うと、入れ子の文字列（`…${x ? `…` : ''}…`）で字を落とす（「最高」の「最」が漏れ、縦組で字が重なった。docs/98）→ 注釈を除いた本文の和文を全部拾う
html = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read(); html = re.sub(r'<!--.*?-->', '', html, flags=re.S); html = re.sub(r'<(script|style)\b.*?</\1>', '', html, flags=re.S)
text += html + '風切縦に持って、続きへ'   # index.html の起動の一枚目の字・題名（輪郭なので本来は不要）と案内
cjk = sorted({c for c in text if ord(c) >= 0x3000 and not (0xFF00 <= ord(c) <= 0xFF0F)} | set('　、。・「」（）〜ー'))
ascii_ = ''.join(chr(c) for c in range(0x20, 0x7F))
chars = ''.join(cjk) + ascii_ + '·–—’“”×→＋−％'
FEAT = ['kern', 'palt', 'vpal', 'vert', 'vrt2', 'vkrn', 'liga', 'locl']
def run(src, out, txt):
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = FEAT; o.name_IDs = ['*']; o.name_languages = ['*']; o.notdef_outline = True; o.hinting = False
    f = subset.load_font(os.path.join(SRC, src), o); s = subset.Subsetter(o); s.populate(text=txt); s.subset(f); subset.save_font(f, os.path.join(ROOT, 'assets/fonts', out), o)
    print(out, os.path.getsize(os.path.join(ROOT, 'assets/fonts', out)), 'bytes', len(txt), 'chars')
run('ShipporiMincho-Medium.ttf', 'kz-mincho.woff2', chars)
run('zk_ZenKakuGothicNew-Medium.ttf', 'kz-gothic.woff2', chars)
print(len(FILES), 'files,', len(cjk), 'cjk')
