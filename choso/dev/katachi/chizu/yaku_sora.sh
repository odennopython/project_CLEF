#!/bin/bash
# 空の地図を全部焼く：yaku_sora.sh <材料と仕事の置き場> [並べる数=4]　→ shisan/assets/chizu/sora/
D=$(dirname $(readlink -f "$0")); W=$1; N=${2:-4}; mkdir -p $W/out; [ -f $W/zai/zai.json ] || { node $D/zai_sora.mjs $W/zai && node $D/chijou_kishi.mjs $W/zai; } || exit 1
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1; python3 $D/sora.py $W/zai $W/out 2; python3 $D/sora.py $W/zai $W/out k
{ for j in 1 2 3; do for i in 0 1 2 3; do echo 0 $j,$i; done; done; for j in 1 2 3 4 5; do for i in 0 1 2 3 4 5 6 7; do echo 1 $j,$i; done; done; } | xargs -P $N -L 1 bash -c 'python3 '$D'/sora.py '$W'/zai '$W'/out $0 $1'
python3 $D/tsumeru.py $W/out $D/../../shisan/assets/chizu/sora
