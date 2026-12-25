# 便14（塩門の峠＋水鏡の南の対の石段）を焼く。 bash yaku18.sh [元の game]   元は、便13d が入った本物（それまでは U16）
set -eo pipefail; S=/tmp/claude-0/s/678062605581/scratchpad/tomo; R=/home/user/project_CLEF/choso; BASE=${1:-$R/game}; T=$S/T18; . $R/tools/guard.sh; export PY=$S/../ven/bin/python
if [ "$2" != b ]; then
for d in js assets/kit assets/world; do guard rm $T/game/$d; guard cp $T/game/$d; done
rm -rf /tmp/claude-0/s/678062605581/scratchpad/tomo/T18/game/js /tmp/claude-0/s/678062605581/scratchpad/tomo/T18/game/assets/kit /tmp/claude-0/s/678062605581/scratchpad/tomo/T18/game/assets/world
cp -rL $BASE/js $T/game/js; cp -rL $BASE/assets/kit $T/game/assets/kit; cp -rL $BASE/assets/world $T/game/assets/world; for f in env.bin env2.bin env.json; do guard cp $T/game/assets/$f; cp -L $BASE/assets/$f $T/game/assets/$f; done
guard cp $S/B18; cp -L $BASE/assets/world/inst.bin $BASE/assets/world/index.json $BASE/assets/kit.json $S/B18/
(cd $T/game/js && patch -s -p4 < $S/../foes/si/watasu/D_shiomon.patch)
guard rm $T/design; rm -rf /tmp/claude-0/s/678062605581/scratchpad/tomo/T18/design; D=$BASE/../design; [ -d $D/regions ] || D=$R/design; cp -r $D $T/design; guard cp $S/shiomon/fine; for f in $D/fine/*.npz; do cp $f $S/shiomon/fine/; done
TT=T18 BB=B18 bash $S/shiomon/tsukuru16.sh | tail -1; W=$T/game/assets/world
cd $S; TT=T18 $PY shiomon/sekkei.py $T
nice -n 5 $PY shiomon/gi_yaki.py $T $W -950,1505,-765,1715 -115,185,-35,240 -278,-662,-224,-608 -1070,-1858,-1032,-1820 -1122,-1768,-1080,-1730 1904,-78,1980,-36 -470,-1897,-432,-1862 318,-608,348,-578 | tail -4
nice -n 5 $PY iwa/hlod_yaki.py $W $W/hlod.bin.n | tail -1; mv $W/hlod.bin.n $W/hlod.bin
fi; [ "$2" = a ] && exit 0; W=$T/game/assets/world; cd $S
guard rm $T/tools; rm -rf /tmp/claude-0/s/678062605581/scratchpad/tomo/T18/tools; [ -f $BASE/../tools/fine.py ] && cp -r $BASE/../tools $T/tools || cp -r $R/tools $T/tools
nice -n 5 $PY $T/tools/eco.py --root $T | tail -1 | cut -c1-120
(cd $T && $PY tools/pack_kit.py | tail -1); for m in pack_lod pack_dan; do nice -n 5 node $R/tools/$m.mjs $T/game $T/game | tail -1 | cut -c1-160; done; nice -n 5 $PY $R/tools/split_world.py $T/game $T/game | tail -1; node $R/tools/load_fuda.mjs $T/game --kaku | tail -1
