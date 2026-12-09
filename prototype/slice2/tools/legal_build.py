#!/usr/bin/env python3
# legal_build.py（docs/114 §9）：クレジットの画面が「許諾の全文」として見せる文を、1 つの JSON（assets/legal/licenses.json）にまとめる。
#   画面は target=_blank で txt を開かず、この JSON を読んでアプリの中の一枚に出す（WKWebView は新しい窓を開けないことがある）。
#   JSON にする理由：アプリの写し（app/scripts/copy-web.mjs）は .txt を写さない。sw.js の一覧（tools/swlist.js）は assets の .json を拾う。
#   元の文：書体＝assets/fonts/OFL-*.txt、three・three-vrm＝vendor/*/LICENSE、ほか＝assets/legal/src/*.txt（出所は下の表と docs/114 §9.6）。
#   使い方：python3 tools/legal_build.py　（元の文を変えたら実行し、node tools/swlist.js も実行する）
import os, json
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
SRC = {
    'ofl-shippori': 'assets/fonts/OFL-ShipporiMincho.txt',
    'ofl-zenkaku': 'assets/fonts/OFL-ZenKakuGothicNew.txt',
    'three': 'vendor/three@0.187.0/LICENSE',                       # npm three@0.187.0 LICENSE
    'three-vrm': 'vendor/three-vrm@3.6.1/LICENSE',                 # npm @pixiv/three-vrm@3.6.1 LICENSE
    'basis': 'assets/legal/src/basis_universal-LICENSE.txt',       # github.com/BinomialLLC/basis_universal の LICENSE（Apache License 2.0。2026-12-09 に取得）
    'zstddec': 'assets/legal/src/zstddec-LICENSE.txt',             # npm zstddec@0.3.4 LICENSE（MIT と、Zstandard の BSD）
    'ktx-parse': 'assets/legal/src/ktx-parse-LICENSE.txt',         # npm ktx-parse@2.0.0 LICENSE（MIT）
    'capacitor': 'assets/legal/src/capacitor-LICENSE.txt',         # npm @capacitor/core@8.6.3 LICENSE（MIT。@capacitor/ios も同じ文）
    'capacitor-preferences': 'assets/legal/src/capacitor-preferences-LICENSE.txt',   # npm @capacitor/preferences@8.0.1 LICENSE（MIT）
    'mit': 'assets/legal/src/MIT.txt',                             # MIT License の定型の文（著作権の行なし。包みに LICENSE が入っていない部品に使う）
}
out = {k: open(os.path.join(ROOT, f), encoding='utf-8').read().replace('\r\n', '\n').strip() for k, f in SRC.items()}
dst = os.path.join(ROOT, 'assets/legal/licenses.json')
json.dump(out, open(dst, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print(dst, os.path.getsize(dst), 'bytes', len(out), 'texts')
