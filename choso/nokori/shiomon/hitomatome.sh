# r43 の一まとめの写し：T32（自分の物を全部入れた物）→ T38 へ写し、④⑤⑦と島の三つを当てる。 bash hitomatome.sh
set -eo pipefail; S=/tmp/claude-0/s/678062605581/scratchpad/tomo; R=/home/user/project_CLEF/choso; . $R/tools/guard.sh; T=$S/T38
guard rm $T; rm -rf /tmp/claude-0/s/678062605581/scratchpad/tomo/T38; cp -a $S/T32 $T
for d in arsenal kini; do [ ! -L $T/game/assets/$d ] || { rm $T/game/assets/$d; cp -rL $R/game/assets/$d $T/game/assets/$d; }; done      # 綱を辿って本物へ書かないように、書かれる所は自分の物に
for d in chars chars/h; do [ ! -L $T/game/assets/$d ] || rm $T/game/assets/$d; mkdir -p $T/game/assets/$d; for f in $(ls $R/game/assets/$d); do [ $f = h ] || ln -sfn $R/game/assets/$d/$f $T/game/assets/$d/$f; done; done      # 中身は一つずつの綱（206MB を写さない）。足される新しい物だけが、自分の物になる
[ ! -L $T/tools ]; ls $T/tools/arsenal >/dev/null
(cd $R; find game design tools -type f -newer $T/moto_head -not -path '*/node_modules/*' | sort | head -5) > $S/hito_mae.txt || true
a=$(cd $R; find game/assets/chars game/assets/arsenal game/js -type f | sort | xargs md5sum | md5sum; md5sum game/assets/arsenal/pick.json tools/arsenal/pick.py game/js/foes.js game/js/mech.js game/assets/world/index.json design/regions/shima.json | md5sum)
rm -f $T/game/js/mech/kini.js      # 気になる物の班の新しい方に替わる（向こうの束は、違う物が在ると止まる）
(cd $S/../kini; ../ven/bin/python tsumeru.py taba457_t38 $T/game ki gonin nami | tail -3 && python3 taba457_t38/ateru.py $T/game | tail -5)
bash $S/../kini_shima/hako/ireru.sh $T | tail -3
[ "$a" = "$(cd $R; find game/assets/chars game/assets/arsenal game/js -type f | sort | xargs md5sum | md5sum; md5sum game/assets/arsenal/pick.json tools/arsenal/pick.py game/js/foes.js game/js/mech.js game/assets/world/index.json design/regions/shima.json | md5sum)" ] || { echo '★本物が変わった' >&2; exit 1; }
for f in $T/game/js/*.js $T/game/js/mech/*.js; do node --check --input-type=module < $f || echo 読めない $f; done
node $R/tools/load_fuda.mjs $T/game --kaku | tail -1
(cd $T/game/assets/world; cat height.bin fine.bin inst.bin index.json; cd ../../js; cat mech/*.js) | sha1sum | cut -c1-16
