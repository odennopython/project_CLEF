cd /tmp/claude-0/s/678062605581/scratchpad/w2
LIVE=1 EXT=1 URLS=1 node shot.cjs 400 225 u1 "return 1" > u.log 2>&1; grep -a "MB\|^[0-9.]* /" u.log
