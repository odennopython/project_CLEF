// PF（docs/127 §8.31）：題（章の札）が出るまでに組んだ program を 1 本ずつ割る。
//   ・いつ：ready の前／ready の後（題の初めての描き）。どこで：link を呼んだ所の呼び出し元（js の関数）＝画面の描き・影・後処理・焼き など。
//   ・持ち主：場面（scene）の物の材質で、その program を使う物。見える印（自分と親が全部 visible）と、題のカメラの視野に入るか（frustum）。場面に無い物（後処理の板など）は「場面の外」。
//   ・写し：同じシェーダ（材質の型、ShaderMaterial は頂点＋断片の文）で program が何本に分かれたか（定義・骨・影の受けなどの違い）。
//   node tools/pf_titleprog.js [query 既定 stage=1&card=1] [印]   VIEW（既定 195x422）
const { open } = require('./harness'), path = require('path'), fs = require('fs');
const Q = process.argv[2] || 'stage=1&card=1', TAG = process.argv[3] || 'run';
const INIT = `(() => {
  Error.stackTraceLimit = 60; const G = window.__tp = { links: new Map(), readyAt: null };
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) { if (!C) continue; const f = C.prototype.linkProgram;
    C.prototype.linkProgram = function (prog) { const st = (new Error().stack || '').split('\\n').slice(2).map((l) => { const f = l.match(/\\/(js\\/[\\w.]+):(\\d+)/), n = l.match(/at ([\\w$.<>]+) \\(/); return f ? (n ? n[1] : '?') + '@' + f[1].slice(3) + ':' + f[2] : null; }).filter(Boolean).slice(0, 4);
      const L = window.__slice; G.links.set(prog, { t: performance.now(), afterReady: !!(L && L.ready), by: st.join(' ← ') }); return f.call(this, prog); }; }
})();`;
(async () => {
  const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const [VW, VH] = (process.env.VIEW || '195x422').split('x').map(Number);
  const { p, errs } = await open(b, VW, VH, 1, `${Q}&bot=human&seed=7&q=low`, { live: true, init: INIT });
  await p.waitForFunction(() => !!document.querySelector('.kz-card.in, .kz-home.in'), null, { timeout: 120000, polling: 50 }).catch(() => errs.push('no card'));
  const r = await p.evaluate(() => {
    const G = window.__tp, L = window.__slice, r = L.renderer, cam = L.camera, T = cam.constructor; const THREE = { Frustum: null };
    // 視野：カメラの射影×逆の世界行列で frustum を作る（three の Frustum を物の型から辿れないので、Box3 の代わりに境の球の中心と半径で近似）
    cam.updateMatrixWorld(); const pm = cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse), e = pm.elements;
    const planes = [[e[3] - e[0], e[7] - e[4], e[11] - e[8], e[15] - e[12]], [e[3] + e[0], e[7] + e[4], e[11] + e[8], e[15] + e[12]], [e[3] + e[1], e[7] + e[5], e[11] + e[9], e[15] + e[13]], [e[3] - e[1], e[7] - e[5], e[11] - e[9], e[15] - e[13]], [e[3] - e[2], e[7] - e[6], e[11] - e[10], e[15] - e[14]], [e[3] + e[2], e[7] + e[6], e[11] + e[10], e[15] + e[14]]].map(([a, b2, c, d]) => { const n = Math.hypot(a, b2, c); return [a / n, b2 / n, c / n, d / n]; });
    const inView = (o) => { if (o.frustumCulled === false) return true; const g = o.geometry; if (!g) return false; if (!g.boundingSphere) try { g.computeBoundingSphere(); } catch (x) { return true; } const s = g.boundingSphere; if (!s) return true; const c = s.center.clone().applyMatrix4(o.matrixWorld), rad = s.radius * o.matrixWorld.getMaxScaleOnAxis(); return planes.every(([a, b2, cc, d]) => a * c.x + b2 * c.y + cc * c.z + d >= -rad); };
    const shown = (o) => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
    const users = new Map();   // three の program → [{ name, type, shown, view }]
    const top = (o) => { let t = o; while (t.parent && t.parent !== L.scene) t = t.parent; return t === (L.hero && L.hero.root) ? 'hero' : t === (L.enemy && L.enemy.root) ? 'enemy' : (t.name || t.type); };
    L.scene.traverse((o) => { if (!o.material) return; for (const m of (Array.isArray(o.material) ? o.material : [o.material])) { const pr = m && r.properties.get(m).currentProgram; if (!pr) continue; const a = users.get(pr) || users.set(pr, []).get(pr); a.push({ m: m.name || m.type, top: top(o), shown: shown(o), view: shown(o) && inView(o) }); } });
    const src = (pr) => { const gl = r.getContext(); let s = ''; try { s = gl.getAttachedShaders(pr.program).map((x) => gl.getShaderSource(x)).join(''); } catch (x) {} const i = s.indexOf('void main'); return s.slice(Math.max(0, i - 4000), i + 3000); };   // 定義の前置きを除いた本文の近く（同じシェーダの写しを束ねる鍵）
    const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); };
    const rows = r.info.programs.map((pr) => { const lk = G.links.get(pr.program) || {}; const us = users.get(pr) || []; return { name: pr.name, key: String(pr.cacheKey), afterReady: lk.afterReady, by: lk.by || '', users: us.length, shown: us.some((u) => u.shown), view: us.some((u) => u.view), owners: [...new Set(us.map((u) => u.top + ':' + u.m))].slice(0, 4), body: hash(src(pr)) }; });
    return rows; });
  const first = r.filter((x) => x.afterReady);
  const cls = (x) => (x.users === 0 ? (/post\.js/.test(x.by) ? '場面の外：後処理' : /bake|焼|Sky|sky/i.test(x.by) ? '場面の外：焼き' : '場面の外：その他') : x.view ? '映る（視野の中）' : x.shown ? '見えるが視野の外' : '隠れている');
  const count = (a, f) => { const o = {}; for (const x of a) { const k = f(x); o[k] = (o[k] || 0) + 1; } return o; };
  const groups = {}; for (const x of first) (groups[x.body] = groups[x.body] || []).push(x);
  const multi = Object.values(groups).filter((g) => g.length > 1).map((g) => ({ n: g.length, names: g.map((x) => x.name || x.owners[0] || x.key).slice(0, 6) }));
  const out = { q: Q, total: r.length, firstDraw: first.length, byClass: count(first, cls), byPass: count(first, (x) => (x.by.split(' ← ')[0] || '?').replace(/:\d+$/, '')), shaders: Object.keys(groups).length, variants: multi, rows: first.map((x) => ({ c: cls(x), name: x.name, key: x.key, owners: x.owners, by: x.by.split(' ← ').slice(0, 2).join(' ← '), body: x.body })), errs: errs.slice(0, 5) };
  fs.writeFileSync(path.join(__dirname, '..', 'shots', 'perf', `pf_titleprog_${TAG}.json`), JSON.stringify(out, null, 1));
  console.log(JSON.stringify({ q: out.q, total: out.total, firstDraw: out.firstDraw, byClass: out.byClass, byPass: out.byPass, shaders: out.shaders, variants: out.variants, errs: out.errs }));
  await b.close();
})();
