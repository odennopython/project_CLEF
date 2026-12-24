cd /tmp/claude-0/s/678062605581/scratchpad/w2; export NODE_PATH=/opt/node22/lib/node_modules
for g in kl5 kl4 kl5; do echo "== $g $(cut -d' ' -f1 /proc/loadavg)"; timeout 120 node yomi2.cjs $PWD/$g/game 2>&1 | head -4; done
timeout 230 node /home/user/project_CLEF/choso/tools/check_first.cjs $PWD/kl5/game $PWD/first_kl5 8397 > first_kl5.log 2>&1
