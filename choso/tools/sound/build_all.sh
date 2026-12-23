#!/bin/bash
# 効果音を最初から作り直す。必ず順番待ち（tools/heavy.sh）を通す
cd "$(dirname "$0")"; P="${SND_PY:-/tmp/claude-0/s/678062605581/scratchpad/ven/bin/python} -W ignore"; H=../heavy.sh; export OMP_NUM_THREADS=1
for g in step foley swing impact guard water world; do $H $P build_sfx.py $g || echo "失敗 $g"; done; $H $P build_breath.py || echo 失敗 breath
for g in soldier knight archer monk diver giant hound oldrek salt; do $H $P build_voice.py $g || echo "失敗 $g"; done; $H $P build_amb.py shots || echo 失敗 shots; $H $P pack.py; $H $P build_amb.py beds; $P build_bells.py; $P provenance.py
