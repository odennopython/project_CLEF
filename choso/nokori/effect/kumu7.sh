# 全部入り t7 ＝ t4（effect）＋壁・蔦＋川・濡れ際＋塩の像
cd /tmp/claude-0/s/678062605581/scratchpad/kemuri; G=/home/user/project_CLEF/choso; rm -rf t7; mkdir -p t7/game/assets/tex t7/tools; for f in t4/game/assets/*; do n=$(basename $f); [ $n = tex ] || ln -sfn $(readlink -f $f) t7/game/assets/$n; done; for f in $(readlink -f t4/game/assets/tex)/*; do ln -sfn $f t7/game/assets/tex/; done; cp ../kabe/tex/* t7/game/assets/tex/
cp -r t4/game/js t4/game/vendor t4/game/index.html t4/game/sw.js t7/game/; cp t4/tools/*.mjs t4/tools/*.sh t7/tools/; J=t7/game/js
for p in ../kabe/mk_h.py ../kabe/mk_i.py ../mizu/mk_u.py ../shiozo/mk_shio.py; do python3 $p $J $G/game/js --kasane || { echo 失敗 $p; exit 1; }; done
python3 - <<'P'
p='t7/tools/check_glsl.mjs'; s=open(p).read(); a="std('moss',"; assert s.count(a)==1; open(p,'w').write(s.replace(a,"std('ivy', Fl.D.find(d => d.o.material.defines?.IVY).o.material, ['IVY']); std('moss',"))
P
bash t7/tools/check_js.sh t7/game; (cd t7; node tools/check_glsl.mjs) || { echo 検査で不合格なので、前の写しのまま; exit 1; }
rm -rf t7/ok.n t7/ok.o; cp -r t7/game/js t7/ok.n; [ -d t7/ok ] && mv t7/ok t7/ok.o; mv t7/ok.n t7/ok; rm -rf t7/ok.o; echo 組み終わり
