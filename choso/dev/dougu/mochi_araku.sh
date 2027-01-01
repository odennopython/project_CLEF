#!/bin/bash
# 敵の持ち物・布の粗い形を焼き直す（六分ほど、頁を一つ開く）：bash dougu/mochi_araku.sh <組み立てた形> [meshoptimizer の package の場所]
# 持ち物の形を変えたら回す。回さないと、変えた形は鍵が合わず、元の形のまま描く（画は壊れない。重いだけ）。終わったら kumi.sh で組み立て直す
set -e; O=$(readlink -f "$1"); P=$2; cd "$(dirname "$(readlink -f "$0")")/.."; T=$(mktemp -d); if [ -z "$P" ]; then (cd "$T" && npm pack meshoptimizer@0.22.0 > /dev/null 2>&1 && tar xzf meshoptimizer-*.tgz); P=$T/package; fi
node dougu/te.cjs "$O" mochi_dasu - 1200 > "$T/m.json"; node --no-warnings dougu/mochi_araku.mjs "$T/m.json" "$P"; rm -rf "$T"
