#!/bin/bash
# 遊べる一式を、公開先のフォルダへ写す：tools/release.sh <出力先>（中身はそのまま GitHub Pages の根になる）
# 使っていない武具庫（arsenal）は入れない。写した後に、足りないファイルが無いかを必ず確かめる
set -e; cd "$(dirname "$0")/.."; O=${1:?出力先}; . tools/guard.sh; guard cp "$O"; mkdir -p "$O"
rsync -a --delete --exclude .git --exclude README.md --exclude assets/arsenal game/ "$O"/ 2>/dev/null || { find "$O" -mindepth 1 -maxdepth 1 ! -name .git ! -name README.md -exec rm -rf {} +; tar cf - -C game --exclude=./assets/arsenal . | tar xf - -C "$O"; }
(cd "$O" && find assets -name "*.webp" -print0 | sort -z | xargs -0 sha1sum | sha1sum | cut -c1-16) > "$O/assets/tex.ver"   # 端末に残した圧縮済みの絵が、まだ使えるかを見分ける札
touch "$O/.nojekyll"
sed -i '0,/<html/s/<html/<html data-trial/' "$O/index.html"; grep -q 'data-trial' "$O/index.html" || { echo "体験版の印を付けられない" >&2; exit 1; }
[ -f "$O/README.md" ] || cat > "$O/README.md" <<'R'
# 潮葬 CHOSO（開発中）
潮の満ち引きを鐘で動かす、スマホ向けの三次元アクション。横向き、Wi-Fi 推奨。制作の途中で、欠けている物が多くあります。
音と素材の出典は、制作元のリポジトリ project_CLEF の `choso/docs/16-sound.md` ほかに記しています。
R
echo "$(find "$O" -type f -not -path '*/.git/*' | wc -l) 個　$(du -sm --exclude=.git "$O" | cut -f1)MB　最大 $(find "$O" -type f -not -path '*/.git/*' -printf '%s %p\n' | sort -n | tail -1)"
