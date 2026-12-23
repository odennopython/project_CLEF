cd /tmp/claude-0/s/678062605581/scratchpad/oto; C=/home/user/project_CLEF/choso; S=$PWD/snap
rm -rf snap; mkdir -p snap/build; cp -a $C/game $C/design $C/tools snap/; cp b.json snap/design/regions/oto.json; cp root/build/world.npz root/build/roads.json root/build/walk_density_box.json snap/build/; ls $C/build/gi_* >/dev/null 2>&1 && cp $C/build/gi_*.npz snap/build/
../ven/bin/python snap/tools/pack_world.py | tail -3
for r in "A|-80,772;-72,735;-60,702;-60,612;-82,628;-142,633;-200,613" "B|-60,609;-34,630;22,607;64,593"; do NODE_PATH=${NODE_PATH:-$C/node_modules:/usr/lib/node_modules:$(npm root -g)} node snap/tools/review/walk.cjs --box -210,520,90,820 --route "${r#*|}" --step 13 --secs 230 --snap $S --out $PWD/shots/${r%%|*}; done
