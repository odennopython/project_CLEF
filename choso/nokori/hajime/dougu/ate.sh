A=/tmp/claude-0/s/678062605581/scratchpad/ato; cd $A; R=/home/user/project_CLEF
rm -rf /tmp/claude-0/s/678062605581/scratchpad/ato/t_js; mkdir t_js; git -C $R archive HEAD choso/game/js choso/tools/honpen_sekai.mjs | tar x -C t_js
rm -rf /tmp/claude-0/s/678062605581/scratchpad/ato/t_x/choso/game/js; mv t_js/choso/game/js t_x/choso/game/js; cp --remove-destination t_js/choso/tools/honpen_sekai.mjs t_x/choso/tools/
git -C $R archive HEAD choso/tools | tar x -C t_js; for f in t_js/choso/tools/*.mjs t_js/choso/tools/*.sh t_js/choso/tools/*.py; do cp --remove-destination $f t_x/choso/tools/; done
cp --remove-destination $R/choso/game/assets/world/index.json t_x/choso/game/assets/world/index.json
bash watashi_shiomichi/ateru.sh t_x/choso && bash watashi_shiomichi/ateru.sh t_x/choso; for f in michishirube game guide; do node --check t_x/choso/game/js/$f.js; done
