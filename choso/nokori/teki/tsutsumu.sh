# 渡す包みを作る：A＝殻と部品と乳母、B＝天秤の船と板の材（A の上）
cd /tmp/claude-0/s/678062605581/scratchpad/foes; rm -rf aaa7/A aaa7/B aaa7/*.patch; mkdir -p aaa7/A/game aaa7/B/game; cp -r snm/base/js aaa7/A/game/js; J=bui/game/js
for f in mochimono nushi oldrek lords halvan; do cp $J/$f.js aaa7/A/game/js/; done
python3 - <<'P'
b=open('snm/base/js/roku.js').read(); n=open('bui/game/js/roku.js').read()
i=n.index("for (let i = 0; i < 70; i++) { const b = rnd(0, 6.283)"); j=n.index("\n",i); a="ctx.ring(v(f.arena.x, f.arena.y + .1, f.arena.z), 12, 5, 0); } } });"; assert b.count(a)==1
open('aaa7/A/game/js/roku.js','w').write(b.replace(a,n[i:j]))
P
cp -r aaa7/A/game/js aaa7/B/game/js; cp $J/roku.js aaa7/B/game/js/; cp $J/mech/base.js $J/mech/water.js $J/mech/fune.js aaa7/B/game/js/mech/
for t in A B; do for f in assets vendor index.html manifest.webmanifest sw.js; do ln -sfn /home/user/project_CLEF/choso/game/$f aaa7/$t/game/$f; done; done
(cd aaa7 && ln -sfn ../snm/base base_js; diff -ruN ../snm/base/js A/game/js | sed 's#^--- ../snm/base/js/#--- a/choso/game/js/#; s#^+++ A/game/js/#+++ b/choso/game/js/#' > A_kara.patch; diff -ruN A/game/js B/game/js | sed 's#^--- A/game/js/#--- a/choso/game/js/#; s#^+++ B/game/js/#+++ b/choso/game/js/#' > B_fune.patch)
mkdir -p aaa7/tools; for f in check_mochi check_fune check_nushi asobu_nushi honpen_rig foe_rig check_water check_glsl_nushi; do cp bui/tools/$f.mjs aaa7/tools/; done
grep "^+++" aaa7/*.patch
