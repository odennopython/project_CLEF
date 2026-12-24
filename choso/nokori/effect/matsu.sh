# 画が増えるまで待つ（最長570秒）
cd /tmp/claude-0/s/678062605581/scratchpad/kemuri; a=$(ls ga/ato | md5sum); for i in $(seq 1 57); do sleep 10; [ "$(ls ga/ato | md5sum)" != "$a" ] && break; done; ls -t --time-style=+%H:%M -l ga/ato | sed -n 2,5p | awk '{print $6,$7}'; ls /tmp/choso_q | wc -l; date +%H:%M
