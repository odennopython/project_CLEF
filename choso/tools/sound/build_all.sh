#!/bin/bash
# 効果音を最初から作り直す。順番待ちは束ごとに1回（1束 5分以内）： tools/heavy.sh tools/sound/build_all.sh A ／ B ／ C
cd "$(dirname "$0")"; P="${SND_PY:-/tmp/claude-0/s/678062605581/scratchpad/ven/bin/python} -W ignore"; export OMP_NUM_THREADS=1; W=${SND_WORK:-/tmp/claude-0/s/678062605581/scratchpad/sound}
t() { [ -f "$W/sfx/$1/src.json" ] && [ "$W/sfx/$1/src.json" -nt "$2" ] && return; shift; shift; "$@" || echo "失敗 $*"; }  # 済んだ組は飛ばす
case "$1" in
A) for g in step foley swing impact guard water world; do t $g build_sfx.py $P build_sfx.py $g; done;;
B) t breath build_breath.py $P build_breath.py; for g in soldier knight archer monk diver giant hound oldrek salt; do t v_$g build_voice.py $P build_voice.py $g; done;;
C) t amb build_amb.py $P build_amb.py shots; $P pack.py && $P build_amb.py beds; $P build_bells.py;;
esac; echo "束 $1 終わり"
