#!/bin/bash
# 着る物を全部起こし直して詰める：zen.sh <写し> [名…]
cd $(dirname $(readlink -f "$0")); W=$1; shift; N=${@:-$(python3 -c "import re;print(' '.join(re.findall(r\"'(tk_\w+)':\",open('sets.py').read().split('SETS = {')[1])))")}; printf '%s\n' $N | xargs -P4 -n3 python3 kata.py $W 2>&1 | grep -v "KB$"; python3 tsume.py
