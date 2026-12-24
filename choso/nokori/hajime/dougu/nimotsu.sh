# 今の HEAD の上に全部を当てた game（kou3）と、渡すフォルダを作る：bash nimotsu.sh <渡すフォルダの名>
set -e; A=/tmp/claude-0/s/678062605581/scratchpad/ato; H=/home/user/project_CLEF; O=$A/$1; [ ! -e "$O" ]; . $H/choso/tools/guard.sh; [ -d "$A/kou3" ] && { guard rm "$A/kou3"; rm -rf "/tmp/claude-0/s/678062605581/scratchpad/ato/kou3"; }; mkdir -p $A/kou3 $O/{sabun,tools,design}; git -C $H rev-parse --short HEAD > $O/moto.txt
git -C $H archive HEAD choso/game/js choso/game/index.html | tar -x -C $A/kou3; N=$A/kou3/choso/game
for f in far flora guide life map terrain world mech/base mech/water; do diff -u --label a/$f.js --label b/$f.js $A/moto/choso/game/js/$f.js $A/game/js/$f.js > $O/sabun/$(basename $f).patch || true; done
cp $A/game/js/ato.js $A/game/js/owari.js $O/; cp $A/game_b65.py $A/game_b66.py $A/game_d65.py $O/sabun/; cp $A/design/ato.json $O/design/; cp $A/27_13.md $O/
cp $A/tools/{ato_ireru.py,check_laid.mjs,check_ato.cjs,check_owari.cjs,tooshi_owari.mjs,honpen_rig.mjs} $A/watashi_ato/tools/{asobu_hajime,asobu_hito,honpen_sekai,dan_lift}.mjs $O/tools/
cat > $O/ateru.sh <<'X'
#!/bin/bash
# 葬った後の変化・芽吹き・終わりを game へ入れる：bash ateru.sh <game>　先に全部を写しで試し、一つでも当たらなければ何も書かない
set -e; O=$(cd "$(dirname "$0")"; pwd); G=$(cd "$1"; pwd); T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; cp -r $G/js $T/js
for f in far flora guide life map terrain world mech/base mech/water; do patch -s --no-backup-if-mismatch $T/js/$f.js $O/sabun/$(basename $f).patch; done; for t in b65 b66 d65; do python3 $O/sabun/game_$t.py $T/js/game.js; done; cp $O/ato.js $O/owari.js $T/js/
for f in far flora guide life map terrain world mech/base mech/water game ato owari; do node --input-type=module --check < $T/js/$f.js; done
for f in far flora guide life map terrain world mech/base mech/water game ato owari; do cat $T/js/$f.js > $G/js/$f.js.t; mv $G/js/$f.js.t $G/js/$f.js; done; echo "当てた $G"
X
bash $O/ateru.sh $N; for e in $H/choso/game/*; do n=$(basename $e); case $n in js|assets|index.html) ;; *) ln -sfn $e $N/$n;; esac; done; mkdir -p $N/assets/world; for e in $H/choso/game/assets/*; do n=$(basename $e); [ $n = world ] || ln -sfn $e $N/assets/$n; done; for e in $H/choso/game/assets/world/*; do n=$(basename $e); [ $n = index.json ] || ln -sfn $e $N/assets/world/$n; done; cp $H/choso/game/assets/world/index.json $N/assets/world/; python3 $O/tools/ato_ireru.py $N/assets/world/index.json $O/design/ato.json; mkdir -p $A/kou3/choso/tools; cp $O/tools/* $A/kou3/choso/tools/; cp $H/choso/tools/foe_rig.mjs $A/kou3/choso/tools/; bash $H/choso/tools/check_js.sh $N | tail -1
