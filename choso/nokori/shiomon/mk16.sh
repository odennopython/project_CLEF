# 試しの世界 T16：今の本物に、塩門を重ねる。書き換える所だけ写し、ほかは本物を読むだけの近道
set -e;cd /tmp/claude-0/s/678062605581/scratchpad/tomo;R=/home/user/project_CLEF/choso;. $R/tools/guard.sh;[ -e T16 ]&&{ echo 在る;exit 1;}
mkdir -p T16/game/assets;cp -r $R/game/js $R/game/index.html $R/game/sw.js $R/game/manifest.webmanifest $R/game/vendor T16/game/;cp -r $R/tools T16/tools;cp -r $R/design T16/design;ln -s $R/build T16/build
for f in $(ls $R/game/assets);do case $f in world|kit|tex|kit.json|env.bin|env2.bin|env.json|load.ver) cp -r $R/game/assets/$f T16/game/assets/;;*) ln -s $R/game/assets/$f T16/game/assets/$f;;esac;done
mkdir -p B16;cp $R/game/assets/world/inst.bin $R/game/assets/world/index.json $R/game/assets/kit.json B16/;cp $R/design/fine/*.npz shiomon/fine/
