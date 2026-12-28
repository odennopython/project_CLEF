cd /home/user/project_CLEF/choso/tools; export HONMONO=1 TOOLS=$PWD HONPEN=/tmp/claude-0/s/678062605581/scratchpad/omoi/hm; O=/tmp/claude-0/s/678062605581/scratchpad/omoi/kk
printf '%s\n' "$@" | xargs -P4 -I{} sh -c 'timeout 165 node check_toushi.mjs --nushi boss_{} > '$O'/nu_{}.txt 2>&1; echo "{} rc=$? $(tail -n 2 '$O'/nu_{}.txt | tr "\n" " " | cut -c1-330)"'
