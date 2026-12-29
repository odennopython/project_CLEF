#!/bin/bash
# 当て布を当てて組み立てる：kumu.sh <project_soul の写し> <出力>
set -e; H=$(dirname $(readlink -f "$0")); T=${TMPD:-/tmp}/kumu_$(basename $2); rm -rf $T; mkdir -p $T/moto/dev; cp -r $H/../../../tools $T/moto/tools; cp -r $H/../../{index.html,js,kumi.sh,shisan,vendor} $T/moto/dev/; python3 $H/ateru.py $T/moto/dev
bash $T/moto/dev/kumi.sh $1 $2 | tail -2; rm -rf $T
