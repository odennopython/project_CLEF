cd /tmp/claude-0/s/678062605581/scratchpad/w2
for m in "LIVE=1 EXT=1" "LIVE=1 EXT=1 NOSTAGE=1 NOPATCH=1"; do echo "-- $m"; env $m RT=70000 node shot.cjs 640 360 bt "g.tideNow(0);await g.at(-1148,1975,2.4,40)" 2>&1 | grep -v "warning.*GL Driver" | cut -c1-400; done
