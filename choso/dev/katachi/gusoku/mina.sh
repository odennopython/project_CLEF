#!/bin/bash
# 全部作り直す：mina.sh（PS：project_soul の写し）
H=$(dirname $(readlink -f "$0")); cd $H; grep -o "^def G_[a-z0-9]*" soroi.py | cut -c7- | timeout 110 xargs -P4 -n6 python3 kata.py $PS 2>&1 | grep -E "Error|line" ; grep -o "^def G_h_[a-z]*" hei.py | cut -c7- | timeout 110 xargs -P4 -n4 python3 kata.py $PS --hei 2>&1 | grep -E "Error|line" ; python3 kata.py $PS $(grep -o "^def G_w_[a-z0-9]*" emono.py | cut -c7-) 2>&1 | grep -E "Error|line"; du -sb $H/../../shisan/assets/yoroi
