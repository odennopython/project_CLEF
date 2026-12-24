# 今の本物に、js の直しだけを重ねた試しの形 $1 を作る
set -e;cd /tmp/claude-0/s/678062605581/scratchpad/tomo;R=/home/user/project_CLEF/choso;[ -e $1 ]&&exit 1;mkdir -p $1;cp -r $R/game/js $R/game/index.html $R/game/sw.js $R/game/manifest.webmanifest $R/game/vendor $1/;ln -s $R/game/assets $1/assets;python3 js13b.py $1/js;for f in mech/acts mech/base;do node --check $1/js/$f.js;done
