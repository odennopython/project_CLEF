# 試し用の写し t4 を本編 HEAD から組む
S=/tmp/claude-0/s/678062605581/scratchpad/kemuri; G=/home/user/project_CLEF/choso; cd $S; mkdir -p t4/game/assets t4/tools t4/build
rm -rf t4/game/assets; mkdir -p t4/game/assets; for f in $G/game/assets/*; do ln -sfn $f t4/game/assets/$(basename $f); done; ln -sfn $S/fx t4/game/assets/fx
rm -rf t4/game/js t4/game/vendor; cp -r $G/game/js $G/game/vendor t4/game/; cp $G/game/index.html $G/game/sw.js t4/game/; cp $G/tools/check_glsl.mjs $G/tools/check_js.sh $G/tools/check_chuu.mjs t4/tools/
# ${SASHI:+操作感の班の差分も重ねる}
J=$G/game/js; [ -n "$SASHI" ] && { rm -rf kumi; cp -r $J kumi; bash ../soukakan/cam/sashi/ireru.sh kumi || exit 1; J=$S/kumi; cp kumi/*.js t4/game/js/; }
rm -rf dasu; python3 mk2.py dasu $J && cp -r dasu/* t4/game/js/ || { echo 当て直し失敗; exit 1; }
python3 - <<'P'
p='t4/tools/check_glsl.mjs'; s=open(p).read(); a="const P = Object.assign(Object.create(E.Renderer.prototype)"; assert a in s
s=s.replace(a,"{ const { Particles } = await import('../game/js/kemuri.js'); const K = new Particles(Rf, {}, () => -9), D = '#define STANDARD\\n#define USE_FOG\\n#define FOG_EXP2\\n'; run('kemuri', 'vert', V + D + inc(K.m.vertexShader)); run('kemuri', 'frag', F + D + inc(K.m.fragmentShader)); { K.W = {}; const n = K.nami(.4).material; run('nami', 'vert', V + D + inc(n.vertexShader)); run('nami', 'frag', F + D + inc(n.fragmentShader)); const hb = K.haiba().material; run('haiba', 'vert', V + D + inc(hb.vertexShader)); run('haiba', 'frag', F + D + inc(hb.fragmentShader)); } } { const { World } = await import('../game/js/world.js'); let m = null; World.prototype._mist.call({ R: Rf, t: { hU: {} }, scene: { add(o) { m = o.material; } } }); const D = '#define STANDARD\\n#define USE_FOG\\n#define FOG_EXP2\\n'; run('moya', 'vert', V + D + inc(m.vertexShader)); run('moya', 'frag', F + D + inc(m.fragmentShader)); } { const { Kizu } = await import('../game/js/kizu.js'); const z = new Kizu({ add() {} }, {}, {}, () => -9, () => 0); for (const k of ['F', 'D']) { const m = z[k].h.material; const D2 = k === 'D' ? '#define STANDARD\\n#define USE_FOG\\n#define FOG_EXP2\\n' : ''; run('kizu' + k, 'vert', V + D2 + inc(m.vertexShader)); run('kizu' + k, 'frag', F + D2 + inc(m.fragmentShader)); } }\n"+a)
r1="got.filter(m => m.material?.isShaderMaterial).forEach((m, i) => raw('w' + i, m.material));"; assert r1 in s; s=s.replace(r1,"got.filter(m => m.material?.isShaderMaterial).forEach((m, i) => m.material.name === 'moya' ? 0 : raw('w' + i, m.material));")
r0="raw('plume', q.material); raw('plumew', w.material);"; assert r0 in s
s=s.replace(r0,"for (const [k, o] of [['steam', { ugo: 1, bd: 1, r: 1 }], ['hot', { ugo: 2, bd: 1, r: 1 }], ['fire'], ['water'], ['ember']]) { const m = B.plume({ g: new THREE.Group() }, k, o).material, D = Object.entries(m.defines).map(([a, b]) => `#define ${a} ${b}\\n`).join(''); run('plume_' + k, 'vert', V + D + inc(m.vertexShader)); run('plume_' + k, 'frag', F + D + inc(m.fragmentShader)); }"); open(p,'w').write(s)
P
bash t4/tools/check_js.sh t4/game; (cd t4; node tools/check_glsl.mjs) || { echo 検査で不合格なので、前の写しのまま; exit 1; }
# 世界の絵と形は、前の版と同じ公開版の物に揃える（武具だけ本編）
KO=/tmp/claude-0/s/678062605581/scratchpad/kemuri/ko; for f in $KO/assets/*; do n=$(basename $f); [ $n = arsenal ] || ln -sfn $f t4/game/assets/$n; done
python3 - <<'P'
p='t4/game/js/game.js'; s=open(p).read(); a="window.__g = {"; assert s.count(a)==1; open(p,'w').write(s.replace(a,"window.__g = { get FX() { return FX; }, get KZ() { return KZ; }, fx: { dust, splash, glow, spark, hurtMe, dropSoul, EXT, die }, get items() { return items; },"))
P
rm -rf t4/ok.n t4/ok.o; cp -r t4/game/js t4/ok.n; [ -d t4/ok ] && mv t4/ok t4/ok.o; mv t4/ok.n t4/ok; rm -rf t4/ok.o; echo 組み終わり
