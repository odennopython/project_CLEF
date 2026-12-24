# 渡る時だけの写し（船虫・シェーダを除く）：tsukuru.sh 名
cd /tmp/claude-0/s/678062605581/scratchpad/w2; L=/home/user/project_CLEF/choso/game/js; bash utsushi.sh $1 >/dev/null; cp b1/world.js b1/engine.js $1/game/js/; cp $L/crowd.js $1/game/js/; cp $L/rigs/flock.js $1/game/js/rigs/; bash /home/user/project_CLEF/choso/tools/check_js.sh $PWD/$1/game | tail -1
