cd /tmp/claude-0/s/678062605581/scratchpad/omoi/chizu; . ../../ongaku/env.sh
f() { for a in "$@"; do set -- ${a%%:*} ${a##*:}; [ -f out3/$1/${2/,/_}.webp ] || $PY ezu3.py $1 $2; done; }
A=(); for j in 0 1 2 3; do for i in 0 1 2 3; do A+=("0:$j,$i"); done; done; for j in {0..7}; do for i in {0..7}; do A+=("1:$j,$i"); done; done
for k in 0 1 2; do B=(); for ((n=k;n<${#A[@]};n+=3)); do B+=("${A[n]}"); done; f "${B[@]}" & done; wait; echo 終わり
