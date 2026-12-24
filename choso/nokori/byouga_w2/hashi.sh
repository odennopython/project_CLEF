cd /tmp/claude-0/s/678062605581/scratchpad/w2; H=/home/user/project_CLEF/choso/tools/heavy.sh; export HEAVY_PRI=2 HEAVY_MAX=1500
until grep -q OWARI ../pk/kioku/ken17.log || ! pgrep -f ken17.sh >/dev/null; do sleep 5; done
KILL=1 $H node toji.cjs $PWD/nk4_kou > toji_kill.log 2>&1; $H node toji.cjs $PWD/nk4_kou > toji_ato.log 2>&1; SEC=20 KILL=1 $H node toji.cjs $PWD/../koukai/6944477 > toji_moto.log 2>&1
