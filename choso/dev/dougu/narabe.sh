# 確認を4つずつ並行で。使い方: narabe.sh 名前…
D=$(dirname $(readlink -f "$0")); cd /home/user/project_CLEF/choso/tools; export HONMONO=1 TOOLS=$PWD HONPEN=${HONPEN:-$D/hm}
O=$D/kk; mkdir -p $O
printf '%s\n' "$@" | xargs -P4 -I{} sh -c 't=$(date +%s); timeout 170 node {}.mjs > '$O'/{}.txt 2>&1; echo "{} rc=$? $(( $(date +%s)-t ))s | $(tail -n 2 '$O'/{}.txt | tr "\n" " " | cut -c1-230)"'
