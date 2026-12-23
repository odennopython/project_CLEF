# 自分だけの写し snap/ に、いまの設計を詰める
cd /tmp/claude-0/s/678062605581/scratchpad/ashi; C=/home/user/project_CLEF/choso; mkdir -p snap/build snap/tools
rsync -a --delete --exclude assets/world $C/game/ snap/game/ 2>/dev/null || { rm -rf snap/game; cp -r $C/game snap/game; }
rm -rf snap/design; cp -r $C/design snap/design; cp ashi.json snap/design/regions/ashi.json; cp $C/tools/*.py $C/tools/*.c snap/tools/; ln -sf $PWD/root/build/world.npz snap/build/world.npz; cp root/build/roads.json snap/build/; mkdir -p snap/game/assets/world; cp -n $C/game/assets/world/* snap/game/assets/world/
$C/../choso/tools/heavy.sh ../ven/bin/python snap/tools/pack_world.py | tail -12
