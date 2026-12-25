# 目印だけの束を焼く（元は本物の今）。 bash mejirushi/yaku32.sh 出す根 名…   例: T32 toride
set -eo pipefail; S=/tmp/claude-0/s/678062605581/scratchpad/tomo; R=${RR:-/home/user/project_CLEF/choso}; O=$(cd "$(dirname "$0")" && pwd); . $R/tools/guard.sh; export PY=$S/../ven/bin/python; TT=$1; shift; T=$S/$TT; case $TT in T3[2-9]) ;; *) echo 名が違う; exit 1;; esac
for d in game/assets/kit game/assets/world game/js design tools; do [ ! -e $T/$d ] || guard cp $T/$d; done; mkdir -p $T/game/assets $T/build
[ $TT = T32 ] || { echo T32 だけ; exit 1; }
guard rm $T/game; guard rm $T/design; guard rm $T/tools
rm -rf /tmp/claude-0/s/678062605581/scratchpad/tomo/T32/game /tmp/claude-0/s/678062605581/scratchpad/tomo/T32/design /tmp/claude-0/s/678062605581/scratchpad/tomo/T32/tools
mkdir -p $T/game/assets $T/build; for d in kit world; do cp -rL $R/game/assets/$d $T/game/assets/$d; done; cp -rL $R/game/js $T/game/js; cp -r $R/design $T/design; mkdir $T/tools; for f in $(ls $R/tools); do case $f in node_modules) ;; *) cp -r $R/tools/$f $T/tools/;; esac; done; for f in world.npz gi_last.npy; do ln -sfn $R/build/$f $T/build/$f; done
for f in index.html vendor sw.js manifest.webmanifest; do ln -sfn $R/game/$f $T/game/$f; done; for f in $(ls $R/game/assets); do case $f in kit|world|kit.json|env.bin|env2.bin|env.json) ;; *) ln -sfn $R/game/assets/$f $T/game/assets/$f;; esac; done; for f in kit.json env.bin env2.bin env.json; do cp -L $R/game/assets/$f $T/game/assets/$f.t; mv -f $T/game/assets/$f.t $T/game/assets/$f; done
if [ -d $O/tex ]; then rm -f $T/game/assets/tex; mkdir -p $T/game/assets/tex/h; for f in $(ls $R/game/assets/tex); do [ $f = h ] || ln -sfn $R/game/assets/tex/$f $T/game/assets/tex/$f; done; for f in $(ls $R/game/assets/tex/h); do ln -sfn $R/game/assets/tex/h/$f $T/game/assets/tex/h/$f; done; (cd $O/tex; for f in *.webp h/*.webp; do rm -f $T/game/assets/tex/$f; cp $f $T/game/assets/tex/$f; done); fi
git -C $R rev-parse --short HEAD > $T/moto_head; W=$T/game/assets/world; cd $S
grep -q v_ume_san $W/index.json || $PY $S/watasu_ume/okuU.py $T      # r42 の大石段の石が、まだ本物に無い時だけ
$PY $O/kaku.py $T "$@"; (cd $O; $PY oku.py $T/game "$@" | tail -3)
bash $O/js32.sh $T/game/js
[ -z "$TOBIRA" ] || $PY $O/tobira.py $T      # 束12（水の戸）が入った後だけ
KB=$O/kubo; [ -d $KB ] || KB=$S/kubo; bash $KB/ji.sh $T      # 地面の便：窪地・岩肌の印。墓掘りの置き場も（hori.py）
nice -n 5 $PY shiomon/gi_yaki.py $T $W ${GIBOX:-508,1364,612,1428 -1100,-1740,-1086,-1726 2122,4,2140,18 1838,196,1864,212 -394,-1950,-380,-1936 -1160,2158,-1130,2190 -260,-660,-224,-608 318,-608,348,-578} | tail -3
[ -f $O/hlod_kata.py ] && cp $O/hlod_kata.py $T/tools/; HLT=$T/tools nice -n 5 $PY $O/hlod_yaki.py $W $W/hlod.bin.n | tail -5; mv -f $W/hlod.bin.n $W/hlod.bin
nice -n 5 $PY $T/tools/eco.py --root $T | tail -1 | cut -c1-160
(cd $T && $PY tools/pack_kit.py | tail -1); for m in pack_lod pack_dan; do nice -n 5 node $R/tools/$m.mjs $T/game $T/game | tail -1 | cut -c1-160; done; nice -n 5 $PY $R/tools/split_world.py $T/game $T/game | tail -1; node $R/tools/load_fuda.mjs $T/game --kaku | tail -1; echo 焼けた
