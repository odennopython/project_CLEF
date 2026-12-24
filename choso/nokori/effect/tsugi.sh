# 前の一本が済んでから次へ（同時には走らせない）
cd /tmp/claude-0/s/678062605581/scratchpad/kemuri; while pgrep -f "hashiru.sh" | grep -qv $$; do sleep 3; done; bash hashiru2.sh "$@"
