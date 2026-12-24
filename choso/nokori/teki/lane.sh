#!/bin/bash
# lane.sh "敵 段階…" "敵 段階…"
cd $(dirname $0); for x in "$@"; do ./go.sh $x; done; echo LANEDONE >> lane.log
