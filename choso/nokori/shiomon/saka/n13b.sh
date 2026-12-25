# 便13d の仕上げ：浮いて見えた崖の塊を一つ外す → inst と遠景。V42 へ入れて、雪の直しも当てる
. /home/user/project_CLEF/choso/tools/guard.sh; set -eo pipefail; S=/tmp/claude-0/s/678062605581/scratchpad/tomo; cd $S; PY=$S/../ven/bin/python; O=$S/watasu_13d; N=$S/saka/n13/out; R=/home/user/project_CLEF/choso
guard cp $O; $PY saka/norikae13d.py $R/game $N; cp $N/inst.bin $O/inst.bin; W=$S/V42/game/assets/world; guard cp $W; cp $N/inst.bin $W/inst.bin; nice -n 5 $PY iwa/hlod_yaki.py $W $O/hlod.bin.n | tail -1; mv $O/hlod.bin.n $O/hlod.bin
(cd $O; find . -type f ! -name md5.txt | sort | xargs md5sum > md5.txt); cp $R/game/js/*.js V42/game/js/; bash $O/ireru.sh $S/V42 2>&1 | tail -4; python3 yuki/js_yuki.py V42/game/js
