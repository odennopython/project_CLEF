#!/bin/bash
# 遊べる一式を、公開先のフォルダへ写す：tools/release.sh <出力先>（中身はそのまま GitHub Pages の根になる）
# 武具庫（arsenal）は、選んだ物（pick.json・w/・m/・i/。tools/arsenal/pack.py が詰める）だけを入れ、320 の元（*.bin・種ごとの json・data・mat）は入れない。写した後に、足りないファイルが無いかを必ず確かめる
set -e; cd "$(dirname "$0")/.."; O=${1:?出力先}; bash "${CHECK_JS:-/home/user/project_CLEF/choso/tools/check_js.sh}" game || { echo "js が壊れているので公開しない" >&2; exit 1; }; . tools/guard.sh; guard cp "$O"; mkdir -p "$O"
# 絵の式の検査（2026-12-25：品の光の式で、頂点の側に名を足し忘れ、全部の品の光が消えていた。画なしの検査は通っていた）
node tools/check_awase.mjs >/dev/null || { echo '頂点と画素の名が合わない（check_awase）' >&2; exit 1; }; node tools/check_glsl.mjs >/dev/null || { echo '絵の式が通らない（check_glsl）' >&2; exit 1; }; node tools/check_hikari.mjs >/dev/null 2>&1 || { echo '品の光の式が合わない（check_hikari）' >&2; exit 1; }
# 当て具の控え（.orig・.rej）が混ざっていたら止める（2026-12-24：3つ、本編に入ったままだった）
B=$(find game -name '*.orig' -o -name '*.rej'); [ -z "$B" ] || { echo "控えが混ざっている $B" >&2; exit 1; }
if grep -q "lo.bin" game/js/stream-worker.js; then node tools/load_fuda.mjs game || { echo "先に作った物（load_pack.sh）が古いので公開しない" >&2; exit 1; }; fi   # 世界・部品・dan.js を変えた後に load_pack.sh を忘れると、粗い全体と本物が食い違う
CJ=; TJ=; for f in game/assets/arsenal/*.bin; do c=$(basename "$f" .bin); CJ="$CJ --exclude /assets/arsenal/$c.json"; TJ="$TJ --exclude=./assets/arsenal/$c.json --exclude=./assets/arsenal/$c.bin"; done
rsync -a --delete --exclude .git --exclude README.md --exclude '/assets/arsenal/*.bin' --exclude '/assets/arsenal/data' --exclude '/assets/arsenal/mat' $CJ game/ "$O"/ 2>/dev/null || { find "$O" -mindepth 1 -maxdepth 1 ! -name .git ! -name README.md -exec rm -rf {} +; tar cf - -C game --exclude=./assets/arsenal/data --exclude=./assets/arsenal/mat $TJ . | tar xf - -C "$O"; }
for f in $(python3 -c "import json;print(' '.join(json.load(open('$O/assets/arsenal/pick.json'))['weapon']))"); do [ -f "$O/assets/arsenal/w/$f.bin" ] || { echo "武器の形が無い $f" >&2; exit 1; }; done
(cd "$O" && find assets -name "*.webp" -print0 | sort -z | xargs -0 sha1sum | sha1sum | cut -c1-16) > "$O/assets/tex.ver"   # 端末に残した圧縮済みの絵が、まだ使えるかを見分ける札
touch "$O/.nojekyll"
sed -i '0,/<html/s/<html/<html data-trial/' "$O/index.html"; grep -q 'data-trial' "$O/index.html" || { echo "体験版の印を付けられない" >&2; exit 1; }
# 始まりの一包み（assets/start.json の一覧どおりに、いまの中身で詰める）と、js の束ね。files.json より先（中身が変わるため）、tex.ver と data-trial より後
if [ -f "$O/assets/start.json" ]; then node tools/pack_start.mjs "$O" || { echo "包みを作れない" >&2; exit 1; }; fi
node tools/bundle.mjs "$O" || { echo "js を束ねられない" >&2; exit 1; }
# 端末に残す仕組み（game/sw.js）の表：道 → 中身の sha1 の頭16桁。最後に作る（この後で中身を変えない）
python3 -c "
import hashlib,json,os,sys
o=sys.argv[1];f={}
for d,ds,fs in os.walk(o):
    ds[:]=[x for x in ds if x!='.git']
    for n in fs:
        p=os.path.relpath(os.path.join(d,n),o)
        if p.startswith(('assets/','js/','vendor/')) or p in('index.html','manifest.webmanifest'): f[p]=hashlib.sha1(open(os.path.join(o,p),'rb').read()).hexdigest()[:16]
json.dump({'f':dict(sorted(f.items()))},open(os.path.join(o,'files.json'),'w'),separators=(',',':'))
print('files.json',len(f),'個')" "$O"
[ -f "$O/README.md" ] || cat > "$O/README.md" <<'R'
# 潮葬 CHOSO（開発中）
潮の満ち引きを鐘で動かす、スマホ向けの三次元アクション。横向き、Wi-Fi 推奨。制作の途中で、欠けている物が多くあります。
音と素材の出典は、制作元のリポジトリ project_CLEF の `choso/docs/16-sound.md` ほかに記しています。
R
echo "$(find "$O" -type f -not -path '*/.git/*' | wc -l) 個　$(du -sm --exclude=.git "$O" | cut -f1)MB　最大 $(find "$O" -type f -not -path '*/.git/*' -printf '%s %p\n' | sort -n | tail -1)"
