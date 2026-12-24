#!/bin/bash
cd /tmp/claude-0/s/678062605581/scratchpad/foes; ./ck.sh high > ck5.log 2>&1; ./ck.sh jobs chichi haha > ck6.log 2>&1
rm -rf old; mkdir -p old/game; cp -r /home/user/project_CLEF/choso/tools old/tools; cp -r /home/user/project_CLEF/choso/game/js /home/user/project_CLEF/choso/game/vendor old/game/; ln -s /home/user/project_CLEF/choso/game/assets old/game/assets
python3 - <<'P'
p='old/game/js/jobs.js'; s=open(p).read(); a=s.index("    ai(f, dt, ctx) {"); s=s[:a]+s[a:].replace("f.c = null; f.cn = '';","f.c = null;"); open(p,'w').write(s)
P
node old/tools/check_high.mjs 2>&1 | grep "⑫\|違反\|合格" > ck7.log; rm -rf old
