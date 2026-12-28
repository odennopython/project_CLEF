# 計算を軽く（iPhone と同じ JS の仕組みで測って、重い順に。docs/50）
import sys; D=sys.argv[1]
def R(f,L):
    s=open(D+'/'+f,encoding='utf8').read()
    for a,b,*n in L: assert s.count(a)==(n[0] if n else 1),(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(D+'/'+f,'w',encoding='utf8').write(s)
# 1. 外套：遅いコマほど刻みを増やす悪循環を止める（一コマ 6 刻みまで。20枚までは前と同じ）。割ったコマでは後の半分で一度だけ解く。当たりは、芯ごとの値を先に出してから回す（答えは同じ）
c=open(D+'/char.js',encoding='utf8').read(); i=c.index("    for (let k = W; k < n; k++) { const i = k * 3; for (let m = 0, me = b.rod ? P.length : P.length - 1; m < me; m++) { const [A, Bb, r0, r1, fl] = P[m], ax = c[A * 3]"); j=c.index("let x = p[i] - ax, y = p[i + 1] - ay, z = p[i + 2] - az; const q = Math.max(",i)
c=c[:i]+"""    const me = b.rod ? P.length : P.length - 1, Q = this.cQ ??= new Float64Array(P.length * 11); for (let m = 0; m < me; m++) { const e = P[m], A = e[0] * 3, B = e[1] * 3, o = m * 11, dx = c[B] - c[A], dy = c[B + 1] - c[A + 1], dz = c[B + 2] - c[A + 2]; Q[o] = c[A]; Q[o + 1] = c[A + 1]; Q[o + 2] = c[A + 2]; Q[o + 3] = dx; Q[o + 4] = dy; Q[o + 5] = dz; Q[o + 6] = dx * dx + dy * dy + dz * dz + 1e-9; Q[o + 7] = e[2]; Q[o + 8] = e[3]; Q[o + 9] = e[4]; const g = Math.sqrt(Q[o + 6]) + (Math.max(e[2], e[3]) * Math.max(1, e[4]) + .06) * S; Q[o + 10] = g * g; }
    for (let k = W; k < n; k++) { const i = k * 3; for (let m = 0; m < me; m++) { const O = m * 11, ax = Q[O], ay = Q[O + 1], az = Q[O + 2], dx = Q[O + 3], dy = Q[O + 4], dz = Q[O + 5], r0 = Q[O + 7], r1 = Q[O + 8], fl = Q[O + 9]; """+c[j:]
a="const q = Math.max(0, Math.min(1, (x * dx + y * dy + z * dz) / (dx * dx + dy * dy + dz * dz + 1e-9)));"; assert c.count(a)==1
c=c.replace(a,"if (x * x + y * y + z * z > Q[O + 10]) continue; /* 芯のどこからも届かない */ "+a.replace("(dx * dx + dy * dy + dz * dz + 1e-9)","Q[O + 6]"))
a="const N = Math.max(1, Math.round(dt * 120)),"; assert c.count(a)==1; c=c.replace(a,"const N = Math.max(1, Math.min(6, Math.round(dt * 120))),"); open(D+'/char.js','w',encoding='utf8').write(c)
R('game.js',[
("mount.collide(foes); P.cape.step(Math.max(rd, .008), T, (x, z, y) => W.ground(x, z, y));","mount.collide(foes); if (han === 1) rc9 = rd; else P.cape.step(Math.max(han ? rd + rc9 : rd, .008), T, GR9);"),
("let han = 0, rk9 = 0;","let han = 0, rk9 = 0, rc9 = 0; const GR9 = (x, z, y) => W.ground(x, z, y);"),
# 2. 動かしていない体の骨は、行列を作り直さない（遠くの気づいていない敵は、2〜4コマに一度しか動かさない）
("o.updateMatrixWorld = function (z) { if (this.visible || z) u.call(this, z); }; }","o.updateMatrixWorld = function (z) { if (z) return u.call(this, z); if (!this.visible || f.sk9 === 1 && !f.aggro && !f.dead) return; f.sk9 = 1; u.call(this, z); }; }"),
("if (n8 === 1 || f.mn8 % n8 === 0) { const d8","if (n8 === 1 || f.mn8 % n8 === 0) { f.sk9 = 0; const d8"),
])
R('engine.js',[
# 3. 質感の表：層の出入りがあった時だけ作り直す
("export function matTable(D) { matTable0(D); ttPut(); }","let mtS = -1; export function matTable(D) { let h = MID.size; for (const u of LS.used.values()) h = (h * 31 + u.l * 4 + (u.ok ?? 0) + 7) % 2147483647; if (h === mtS) return; mtS = h; matTable0(D); ttPut(); }"),
("export { THREE };","""export { THREE };
// 骨の表（boneTexture）は、骨が動いた時だけ作って送る。前は、一コマに描く回数ぶん作り直していた
{ const S = THREE.Skeleton.prototype, M = THREE.SkinnedMesh.prototype, su = S.update, mu = M.updateMatrixWorld; M.updateMatrixWorld = function (f) { mu.call(this, f); if (this.skeleton) this.skeleton.d9 = 1; }; S.update = function () { if (this.d9 === 0) return; su.call(this); if (this.d9 === 1) this.d9 = 0; }; }"""),
])
# 4. 外套の面：曲線の重みを先に出しておく（答えは同じ式）
c=open(D+'/char.js',encoding='utf8').read(); i=c.index("  smooth() { const { W, H, KX, KY, RW, RH, p, rp, tmp, F, S } = this, cr ="); j=c.index("    // ひだ：布が寄った段ほど深く",i)
c=c[:i]+"""  smooth() { const { W, H, KX, KY, RW, RH, p, rp, tmp, F, S } = this; if (!this.kw) { const mk = (n, K, M) => { const w = new Float64Array(n * 4), ix = new Int32Array(n * 4); for (let x = 0; x < n; x++) { const i = Math.min(M - 2, x / K | 0), t = x / K - i, t2 = t * t, t3 = t2 * t; w[x * 4] = .5 * (-t + 2 * t2 - t3); w[x * 4 + 1] = .5 * (2 - 5 * t2 + 3 * t3); w[x * 4 + 2] = .5 * (t + 4 * t2 - 3 * t3); w[x * 4 + 3] = .5 * (t3 - t2); for (let k = 0; k < 4; k++) ix[x * 4 + k] = Math.max(0, Math.min(M - 1, i - 1 + k)); } return [w, ix]; }; this.kw = [mk(RW, KX, W), mk(RH, KY, H)]; }
    { const [w, ix] = this.kw[0]; for (let j = 0; j < H; j++) { const o = j * W * 3; for (let x = 0; x < RW; x++) { const q = x * 4, a = o + ix[q] * 3, b = o + ix[q + 1] * 3, d = o + ix[q + 2] * 3, e = o + ix[q + 3] * 3, w0 = w[q], w1 = w[q + 1], w2 = w[q + 2], w3 = w[q + 3], u = (j * RW + x) * 3; tmp[u] = p[a] * w0 + p[b] * w1 + p[d] * w2 + p[e] * w3; tmp[u + 1] = p[a + 1] * w0 + p[b + 1] * w1 + p[d + 1] * w2 + p[e + 1] * w3; tmp[u + 2] = p[a + 2] * w0 + p[b + 2] * w1 + p[d + 2] * w2 + p[e + 2] * w3; } } }
    { const [w, ix] = this.kw[1], N3 = RW * 3; for (let y = 0; y < RH; y++) { const q = y * 4, a = ix[q] * N3, b = ix[q + 1] * N3, d = ix[q + 2] * N3, e = ix[q + 3] * N3, w0 = w[q], w1 = w[q + 1], w2 = w[q + 2], w3 = w[q + 3], o = y * N3; for (let x = 0; x < N3; x++) rp[o + x] = tmp[a + x] * w0 + tmp[b + x] * w1 + tmp[d + x] * w2 + tmp[e + x] * w3; } }
"""+c[j:]
c=c.replace("let w = 0; for (let x = 1; x < RW; x++) { const i = (o + x) * 3; w += Math.hypot(q[i] - q[i - 3], q[i + 1] - q[i - 2], q[i + 2] - q[i - 1]); }","let w = 0; for (let x = 1; x < RW; x++) { const i = (o + x) * 3, dx = q[i] - q[i - 3], dy = q[i + 1] - q[i - 2], dz = q[i + 2] - q[i - 1]; w += Math.sqrt(dx * dx + dy * dy + dz * dz); }")
open(D+'/char.js','w',encoding='utf8').write(c)
# 5. 見えない物（遠くの戸・鐘・仕掛け、およそ 1,900 個）の行列は作り直さない。見えるようになったコマの、描く前に作る
R('crowd.js',[("S.updateMatrixWorld(); this.fr","S.updateMatrix(); S.matrixWorld.copy(S.matrix); for (const c of S.children) if (c.visible) c.updateMatrixWorld(); this.fr")])
# 6. 絵を送る量：一コマ 700KB → 遊んでいる間は 350KB（起動・幕の間は前のまま）
R('engine.js',[("if (LS.see) budget = Math.max(budget, 1.6e6);","if (LS.see) budget = Math.max(budget, 1.6e6); else if (LS.booted && budget === 700e3) budget = 350e3;")])
# 7. 測る画面：実際に流して、間隔を数える
h='''// 重さの内訳を、その端末で測る（?hakaru を付けて開くと「重さを測る」が出る）。前は一枚ごとに描き終わりを待っていて、iPhone では待ち時間が混ざった。いまは、部分を外して 40枚ずつ流し、後ろの 30枚の間隔の平均を取る（二巡して、小さい方）
const mid = (a, p = .5) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, s.length * p | 0)] ?? 0; };
export async function hakaru(R, P, say) {
  const r = R.r, out = new Map(), raf = () => new Promise(o => requestAnimationFrame(o)), SM = r.shadowMap, pass = R.pass, S0 = R.scale;
  const run = async n => { let t0 = 0, js = 0; for (let i = 0; i < 40; i++) { const t = await raf(); if (i === 10) t0 = t; const a = performance.now(); R.render(P, 1 / 60); if (i >= 10) js += performance.now() - a; if (i === 39) { const t1 = await raf(), v = [(t1 - t0) / 30, js / 30], q = out.get(n); if (!q || v[0] < q[0]) out.set(n, v); } } };
  const hide = f => { const L = []; return [() => { R.scene.traverse(o => { if ((o.isMesh || o.isPoints || o.isSprite) && o.layers.mask && f(o)) { L.push([o, o.layers.mask]); o.layers.mask = 0; } }); }, () => { for (const [o, m] of L) o.layers.mask = m; L.length = 0; }]; };
  const key = o => Array.isArray(o.material) ? '' : o.material?.customProgramCacheKey?.() ?? '', kit = o => /^kit/.test(key(o)), body = o => o.isSkinnedMesh, SH = o => o.material?.type === 'ShaderMaterial', gnd = o => !!o.geometry?.attributes?.pch, rest = o => !kit(o) && !body(o) && !SH(o) && !gnd(o);
  const T = [['そのまま'], ['画素を4分の1', () => R.setScale(S0 * .5, true), () => R.setScale(S0, true)], ['影を描き直さない', () => { SM.autoUpdate = false; }, () => { SM.autoUpdate = true; }], ['仕上げなし', () => { R.pass = function (m, o) { if (!o) pass.call(this, m, o); }; }, () => { R.pass = pass; }], ...[['建物と岩なし', kit], ['地面なし', gnd], ['人と敵なし', body], ['草と小物なし', rest], ['空・水・遠景なし', SH], ['全部なし', () => true]].map(([n, f]) => [n, ...hide(f)])];
  try { for (let k = 0; k < 2; k++) for (const [n, on, off] of T) { say(`${k + 1}/2 ${n}`); on?.(); try { await run(n); } finally { off?.(); } } } finally { R.pass = pass; SM.autoUpdate = true; R.setScale(S0, true); }
  return [...out].map(([n, v]) => [n, ...v]);
}
export function hakaruBotan(g) { // g：{ R, P, held(v), W }
  const T0 = performance.now(), e = document.createElement('div'); e.style.cssText = 'position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:99;font:500 15px/1.5 sans-serif;color:#fff;background:#0009;padding:8px 18px;border-radius:8px;white-space:pre;max-height:94vh;overflow:auto'; e.textContent = '重さを測る'; document.body.append(e); let run = 0;
  e.addEventListener('pointerdown', async ev => { ev.stopPropagation(); ev.preventDefault(); if (run) return; run = 1; const R = g.R, K = R.kz, n = K.d.length, gl = R.r.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info'), f = L => `${mid(L).toFixed(0)}・${mid(L, .9).toFixed(0)}・${mid(L, .99).toFixed(0)}`;
    const hd = `遊んでいる間（真ん中・九割・99%）　${n}枚　始めてから ${((performance.now() - T0) / 1000).toFixed(0)}秒\\n 間隔 ${f(K.d)} ms　計算 ${f(K.j)}　うち描く命令 ${f(K.r ?? [])}`, st = `${R.w}×${R.h} 描く ${R.rt.width}×${R.rt.height} 出す ${R.oW}×${R.oH}　${R.half ? '30枚' : '60枚'} 細かさ ${R.scale.toFixed(2)} 段 ${R.tier}　飛頂 ${gl.getExtension('WEBGL_provoking_vertex') ? 'あり' : 'なし'} GPU ${navigator.gpu ? 'あり' : 'なし'} 芯 ${navigator.hardwareConcurrency ?? '?'}\\n${String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '').slice(0, 60)}`;
    g.held(1); const ad = R.adapt; R.adapt = () => { }; try { const o = await hakaru(R, g.P.pos, s => { e.textContent = '測っています… ' + s; }), b = o[0][1]; e.textContent = `${hd}\\n${st}\\n${g.P.pos.toArray().map(v => v | 0)}\\n` + o.map(([k, t, c]) => `${t.toFixed(1).padStart(6)} ms  ${(t - b >= 0 ? '+' : '') + (t - b).toFixed(1)}  命令 ${c.toFixed(1)}  ${k}`).join('\\n') + '\\n（この画面の写真を送ってください。もう一度触ると消えます）'; } catch (x) { e.textContent = '測れなかった ' + x.message; } finally { R.adapt = ad; g.held(0); } e.style.font = '500 12px/1.4 ui-monospace,monospace'; run = 2; e.addEventListener('pointerdown', () => { e.style.font = '500 15px/1.5 sans-serif'; e.textContent = '重さを測る'; setTimeout(() => { run = 0; }, 300); }, { once: true }); });
}
'''
open(D+'/hakaru.js','w',encoding='utf8').write(h)
R('game.js',[("R.render(P.pos, dt); if (mode === 'play' && raw < 2000) { kz('d', raw);","const j1 = performance.now(); R.render(P.pos, dt); if (mode === 'play' && raw < 2000) { kz('r', performance.now() - j1); kz('d', raw);"),("HZ9 = R.kz = { d: [], j: [] }","HZ9 = R.kz = { d: [], j: [], r: [] }")])
