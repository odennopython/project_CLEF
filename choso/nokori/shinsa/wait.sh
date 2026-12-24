#!/bin/bash
# 指した文字が記録に出るか、時間が来たら終わる
f=$1; p=$2; t=${3:-500}; for i in $(seq $((t/5))); do grep -qE "$p" $f 2>/dev/null && break; sleep 5; done; tail -${4:-12} $f | cut -c1-400
