# 目印の試し：T21（束A 入り）に重ねた軽い写し T31 へ置いて、遠景だけ焼く。 bash yaku.sh 名…
set -eo pipefail; S=/tmp/claude-0/s/678062605581/scratchpad/tomo; . /home/user/project_CLEF/choso/tools/guard.sh; B=$S/T21/game; T=$S/T31/game; for f in assets/kit.json assets/world/inst.bin assets/world/index.json assets/world/hlod.bin.n; do [ ! -e $T/$f ] || guard cp $T/$f; done; for f in $T/assets/kit/me_*.bin; do [ ! -e $f ] || guard cp $f; done; export PY=$S/../ven/bin/python
mkdir -p $T/assets; [ -L $T/js ] && rm -f $T/js; mkdir -p $T/js; guard cp $T/js; cp -r $B/js/. $T/js/; W9=$S/../kini_shima/w/game/js; for f in nori tenbin; do cp $W9/mech/$f.js $T/js/mech/; done; sed -i 's/if (!far \&\& Math.sign(vv) !== muki)/if (D < (d.kiku ?? 170) \&\& Math.sign(vv) !== muki)/' $T/js/mech/tenbin.js; bash $S/mejirushi/js32.sh $T/js
for f in index.html vendor sw.js manifest.webmanifest; do ln -sfn $B/$f $T/$f; done
for f in $(ls $B/assets); do case $f in tex|kit|kit.json|world|load.ver) ;; *) ln -sfn $B/assets/$f $T/assets/$f;; esac; done
[ -L $T/assets/tex ] && rm -f $T/assets/tex; mkdir -p $T/assets/tex/h; for f in $(ls $B/assets/tex); do [ $f = h ] || ln -sfn $B/assets/tex/$f $T/assets/tex/$f; done; for f in $(ls $B/assets/tex/h); do ln -sfn $B/assets/tex/h/$f $T/assets/tex/h/$f; done; for k in c n; do cp $S/mejirushi/v_tokeshio_$k.webp $T/assets/tex/; cp $S/mejirushi/h_v_tokeshio_$k.webp $T/assets/tex/h/v_tokeshio_$k.webp; done
mkdir -p $T/assets/kit $T/assets/world; for f in $(ls $B/assets/kit); do ln -sfn $B/assets/kit/$f $T/assets/kit/$f; done
for f in $(ls $B/assets/world); do case $f in inst.bin|index.json|lo.bin|q|k|k.json|dan.bin|inst2.bin) ;; *) ln -sfn $B/assets/world/$f $T/assets/world/$f;; esac; done
cp $B/assets/kit.json $T/assets/; cp $B/assets/world/inst.bin $B/assets/world/index.json $T/assets/world/
cd $S/mejirushi; $PY oku.py $T "$@"; [ -z "$HLOD" ] || { W=$T/assets/world; cd $S; nice -n 5 $PY iwa/hlod_yaki.py $W $W/hlod.bin.n | tail -1; rm -f $W/hlod.bin; mv -f $W/hlod.bin.n $W/hlod.bin; }
