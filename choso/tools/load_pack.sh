#!/bin/bash
# ロードを速くするための「先に作っておく物」を全部作る：tools/load_pack.sh <game> [出力の game]
# 世界（height・ground・shade・eco・inst・index）、部品（k/・env.bin）、dan.js、主人公の絵のどれかを変えたら回す。順番も決まり：段の図（dan）は区画（q/）より先
#   k/<部品>.bin・k.json・env.bin・env2.bin  粗い段つき（pack_lod.mjs）　dan.bin・inst2.bin（pack_dan.mjs）　lo.bin・q/（split_world.py）　chars/h/（half_chars.py）
# 端末は、lo.bin が無ければ今までどおり全部を読んで計算する。だから、古い物が残る方が危ない：世界を焼き直したら必ず回す
set -e; cd "$(dirname "$0")/.."; G=${1:?game}; O=${2:-$G}; PY=${PY:-/tmp/claude-0/s/678062605581/scratchpad/ven/bin/python}; [ -x "$PY" ] || PY=python3
mkdir -p "$O/assets/world/k" "$O/assets/world/q"
node tools/pack_lod.mjs "$G" "$O"; node tools/pack_dan.mjs "$G" "$O"; $PY tools/split_world.py "$G" "$O"; $PY tools/half_chars.py "$G" "$O"
if [ "$G" = "$O" ]; then node tools/load_fuda.mjs "$G" --kaku; else echo "札は書かない（出力が別の場所）。本番の game へ入れたら node tools/load_fuda.mjs <game> --kaku"; fi   # release.sh がこの札を確かめ、合わなければ公開を止める
