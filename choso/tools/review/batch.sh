#!/bin/bash
# 審査の撮影を、少しずつ tools/heavy.sh の順番待ちに入れる。途中で止まっても、撮れた分は残り、次は続きから撮る。
#   tools/review/batch.sh <chars|motion|weapons|modules|sites> <置き場> <写し> 名前…      （写しは mkdir して game と design を cp した場所）
# 一度に入れる数は N（既定2）。同じ置き場に一覧の画像がある名前は飛ばす。撮り直すときはその画像を消す。
cd "$(dirname "$0")/../.." || exit 1; kind=$1; out=$2; snap=$3; shift 3; N=${N:-2}; mkdir -p "$out"; todo=()
for n in "$@"; do ls "$out/$kind/${n}"_*一覧.jpg "$out/$kind/${n}_"*.jpg >/dev/null 2>&1 || todo+=("$n"); done
for ((i=0;i<${#todo[@]};i+=N)); do s=$(IFS=,; echo "${todo[*]:i:N}")
  if [ "$kind" = sites ]; then set -- tools/review/sites.cjs; else set -- tools/review/shoot.cjs "$kind"; fi
  HEAVY_MAX=${HEAVY_MAX:-280} tools/heavy.sh node "$@" --only "$s" --out "$out" --snap "$snap" ${EXTRA:-} >>"$out/$kind.log" 2>&1 || echo "$s 終了コード $?" >>"$out/$kind.log"; done; echo "済 $kind ${#todo[@]}" >>"$out/$kind.log"
