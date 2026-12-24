#!/bin/bash
F=$1; shift; t=$(date +%s); trap 'u=$(cat $F 2>/dev/null || echo 0); echo $((u+$(date +%s)-t)) > $F' EXIT; "$@"
