# 一枚ずつ撮って、撮れた物から保存する：hitotsu.sh <json> [口]
cd /home/user/project_CLEF/choso/dev/katachi/tenkuu; python3 -c "import json,sys;[print(json.dumps([q])) for q in json.load(open('$1'))]" | while read -r q; do timeout 150 node yaru.cjs ${CHI:-/home/user/w/chi.js} ${2:-9341} "$q" | tr -d '\n ' | cut -c1-260; echo; done
