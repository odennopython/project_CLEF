. $(dirname $(readlink -f $0))/kankyo; cd $T/../dev/katachi/gusoku; node $T/pack_start.mjs $KU | head -1 | cut -c1-60; S=$S KU=$KU DPR=2 KZ=3 bash okosu.sh
