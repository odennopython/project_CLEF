#!/bin/bash
# 地面の式が使う絵を 16 → 15 枚に。使い方：bash 当てる_25絵を15枚に.sh <js の置き場>（terrain.js だけ。束24 の後）
set -e; D=$(cd "$(dirname "$0")" && pwd); python3 "$D/hi15.py" "$1"
