cd /tmp/claude-0/s/678062605581/scratchpad/w2; export NODE_PATH=/opt/node22/lib/node_modules
for g in kl4 kl3 kl4 kl3; do echo "== $g $(cut -d' ' -f1 /proc/loadavg)"; timeout 140 node yomi2.cjs $PWD/$g/game 2>&1 | head -4; done
