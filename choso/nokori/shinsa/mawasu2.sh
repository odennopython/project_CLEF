#!/bin/bash
# mawasu.sh が終わってから、石段を足す
while pgrep -f "shinsa/mawasu.sh" >/dev/null; do sleep 5; done
sed 's/for v in 村 石畳 ⑥a ①b/for v in 石段/' /tmp/claude-0/s/678062605581/scratchpad/shinsa/mawasu.sh | bash
