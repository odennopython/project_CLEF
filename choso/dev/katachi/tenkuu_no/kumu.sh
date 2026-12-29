#!/bin/bash
# 野の当て布を当てて組み立てる：kumu.sh <出力>
set -e; H=$(dirname $(readlink -f "$0")); T=${TMPDIR:-/home/user/w}/moto_no; rm -rf $T; mkdir -p $T/dev; cp -r $H/../../../tools $T/tools; cp -r $H/../../{index.html,js,katachi,kumi.sh,shisan,vendor} $T/dev/; python3 $H/../tenkuu/ateru.py $T/dev; python3 $H/ateru.py $T/dev
bash $T/dev/kumi.sh /home/user/odennopython/project_soul $1 | tail -2
