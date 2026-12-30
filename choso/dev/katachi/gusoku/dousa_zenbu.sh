#!/bin/bash
# 全部の具足を三つの番で撮る：dousa_zenbu.sh 置き場 ['{撮り方}'] [名,名…]
H=$(dirname $(readlink -f "$0")); L=(${3//,/ }); [ -z "$3" ] && L=(moto sabi moraiki kujira kamome rofu ami hasu tsurigane rousoku torikago haguruma9 kabutogani warabocchi konoe shimogitsune nanazao todai noubi taruhi enrai hikishio mumei ryuurin kaerazu)
for n in 0 1 2; do A=; for i in $(seq $n 3 $((${#L[@]}-1))); do A=$A,${L[$i]}; done; [ -n "$A" ] && BAN=$((9333+n)) node $H/dousa.cjs $1 ${A:1} "${2:-{\}}" & done; wait
