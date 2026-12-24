cd /tmp/claude-0/s/678062605581/scratchpad/w2/sh
while pgrep -f "node sakai3.cjs" >/dev/null; do sleep 2; done
node kaku.cjs kn kq hama,yane,ken,ishi 今,甲,甲二,甲三 > kaku3.log 2>&1
