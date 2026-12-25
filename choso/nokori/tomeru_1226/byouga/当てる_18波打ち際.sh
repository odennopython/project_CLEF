#!/bin/bash
# 波打ち際の泡を三段に、縁を丸く（束15 の後）。使い方：bash 当てる_18波打ち際.sh <js の置き場>（world.js）
set -e; D=$(cd "$(dirname "$0")" && pwd); python3 "$D/awa_b.py" "$1"
