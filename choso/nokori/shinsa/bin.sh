#!/bin/bash
# bin.sh <便> <gameの道> ：その時の版を写して固定し、画（優先）→ 物差し（普通の列）を順に回す
S=/tmp/claude-0/s/678062605581/scratchpad/shinsa; cd /home/user/project_CLEF/choso; . tools/guard.sh || exit 1; n=$1; G=$2; D=$S/bin$n
mkdir -p $S/g$n $S/m$n; cp docs/stage/views.json $S/g$n/
python3 tools/check_empty.py $D/game > docs/stage/kara_$n.txt; date +%T
for a in "--bin --secs 262" "--world --secs 262" "--world --secs 262" "--world --secs 262" "--fight --secs 120" "--shio --secs 150" "--seq --secs 200"; do $S/pri.sh $n node tools/review/karte.cjs $D/game $S/g$n $a >> $S/g$n.log 2>&1; done; $S/pri.sh $n node tools/review/hajime.cjs $D/game $S/g$n/hajime >> $S/g$n.log 2>&1; echo "画おわり $(date +%T)" >> $S/g$n.log
echo '["near","roam:0-21","view:②","view:③","view:④","view:⑤","view:⑥","view:⑦","view:⑧","view:⑨","view:①"]' > $S/m$n/tsugi.json
HEAVY_MAX=400 tools/heavy.sh node tools/check_stage.cjs $D/game --part path --out $S/m$n >> $S/m$n.log 2>&1; HEAVY_MAX=300 tools/heavy.sh node tools/check_stage.cjs $D/game --part path --tide high --out $S/m$n >> $S/m$n.log 2>&1; for k in 1 2 3; do HEAVY_MAX=290 tools/heavy.sh node tools/check_stage.cjs $D/game --part near --out $S/m$n >> $S/m$n.log 2>&1; done
