cd $(dirname $0); for i in "$@"; do HEAVY_MAX=295 /home/user/project_CLEF/choso/tools/heavy.sh node cycle.cjs t/w_cyc$i.jpg "$(cat cyc$i.json)" '{"a":0.9,"d":2.9}' "1" > w_cyc$i.log 2>&1; done
