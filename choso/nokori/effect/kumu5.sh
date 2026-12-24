cd /tmp/claude-0/s/678062605581/scratchpad/kemuri; KO=$PWD/ko
# 前の版＝公開した物。検査の窓口だけ足す
rm -rf t5; mkdir -p t5/game; for f in $KO/*; do n=$(basename $f); [ $n = js ] || ln -sfn $f t5/game/$n; done; cp -r $KO/js t5/game/js
python3 - <<'P'
p='t5/game/js/all.js'; s=open(p).read(); a="window.__g={get mech"; assert s.count(a)==1; open(p,'w').write(s.replace(a,"window.__g={get FX(){return ctx2.FX},fx:{dust,splash,glow,spark,hurtMe,dropSoul,EXT,die:die2},get items(){return items},get mech"))
P
