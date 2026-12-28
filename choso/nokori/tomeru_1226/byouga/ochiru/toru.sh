# 撮影の部屋を作り直して、引数の並びを撮る（toru.txt に結果）
rm -f /tmp/claude-0/s/678062605581/scratchpad/omoi/toru.txt; cd /tmp/claude-0/s/678062605581/scratchpad/omoi; [ "$1" = new ] && { shift; pkill -f sv9c.cjs; sleep 2; rm -f sv9.txt; (nohup node sv9c.cjs ot ${XZ:-505,1700} > sv9.txt 2>&1 &); until grep -q 用意 sv9.txt 2>/dev/null; do sleep 1; done; }
rm -f toru.txt; S9=$1; shift; node $S9 "$@" > toru.txt 2>&1; echo 済 >> toru.txt
