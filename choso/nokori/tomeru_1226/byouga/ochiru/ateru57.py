import sys, shutil
B=sys.argv[1]+'/'
exec(open('/tmp/claude-0/s/678062605581/scratchpad/omoi/ateru52.py',encoding='utf8').read().split('# ---- 描く細かさ')[0].split("B=sys.argv[1]+'/'")[1])
N='/tmp/claude-0/s/678062605581/scratchpad/omoi/nana/'
shutil.copy(N+'hako.js',B+'hako.js')
# ---- ジャストガードの受付：0.22 → 0.27 秒
R('uke.js',[("export const HAJIKU = .22,","export const HAJIKU = .27,")])
# ---- 品：武器・防具・お守りは宝箱と、倒した者の落とし物だけ。光の筋は海図の断片だけに
g=open(B+'gear.js',encoding='utf8').read(); a=g.index("let tab = 'w', sel = null; export function open("); b=g.index("/** 拾い物：その場では二行しか出さない品の"); g=g[:a]+open(N+'soubi_in.js',encoding='utf8').read()+g[b:]
c="@media(orientation:portrait){#gear,.gl{touch-action:auto!important}}`; }"; assert g.count(c)==1; g=g.replace(c,open(N+'soubi.css',encoding='utf8').read()+c); open(B+'gear.js','w',encoding='utf8').write(g)
R('gear.js',[
("export function show(it) {\n  const w = nakami(it); if (!w) return;","""export let HK = null; const otoshi = id => /^(fell_|te_|teoi_|hoshi|nagare)/.test(id), hakoka = it => { const w = nakami(it); return !!it.d.hako || !!w && 'wyc'.includes(w[0]) && !otoshi(it.d.id); }, TS = new Set(['camp', 'dungeon', 'legacy', 'field', 'secret', 'boss']), toride = s => TS.has(s.kind) && (s.foes ?? []).length >= 2;
/** 出さない品：場所の決まっていない箱と、道ばたの小さな名残の六割 */
export const ira = (d, s) => d.x === undefined || d.kind === 'echo' && s.kind === 'fill' && h01(d.id) < .6;
/** 箱の手：封のある間は開かない。蓋が上がってから、中の物を取る */
export function te9(it, toru) { const q = out.get(it); if (!q?.box) return null; if (it.d.fu) return { s: '宝箱', f: () => { C.A.clang?.(.15); C.tip('敵をすべて倒すと開く', 2.4); } }; return { s: '開ける', f: () => { it.o.visible = false; q.ake = 1; HK.aku(q.box); C.A.play?.('foley/leather', { self: 1, pri: 6 }); C.A.clang?.(.3); C.vib?.(14); setTimeout(() => { it.o.visible = true; toru(it); it.o.visible = false; }, 430); } }; }
/** 弱い所に散らばっていた武器とお守りを、いちばん近い拠点の箱へ移す */
function atsumeru() { const L = C.W.sites.filter(s => toride(s) && Math.abs(s.x) < 2500), tuka = new Set(); for (const s of C.W.sites) { if (!s.items || toride(s)) continue; s.items = s.items.filter(d => { const p = D.place?.[d.id] ?? d.gear; if (!p || !'wc'.includes(p[0]) || otoshi(d.id)) return true; let b = null, e = 1e9; for (const t of L) { const q = Math.hypot(t.x - s.x, t.z - s.z); if (q < e && !tuka.has(t) && (t.region ?? '') === (s.region ?? '')) { e = q; b = t; } } if (!b) return true; tuka.add(b); (b.items ??= []).push({ id: d.id, kind: d.kind, gear: d.gear, name: d.name, hako: 1, oki: 1 }); return false; }); } }
export function show(it) {
  const w = nakami(it); if (!w && !it.d.hako) return; if (hakoka(it)) { HK ??= new Hako({ R: C.R, W: C.W, P: C.P }); HK.c.P = C.P; const p = it.o.position, q = { b: null, m: null, id: w?.[1], y: p.y - .6 }; q.box = HK.oku(new THREE.Vector3(p.x, q.y, p.z), it.d.a ?? h01(it.d.id) * 6.283); p.y = q.y + .5; it.o.scale.setScalar(it.d.fu ? .001 : .8); out.set(it, q); return; }"""),
("H = t === 'w' && !dup ? 11 : t === 'c' || t === 'y' ? 6 : 3 /* 高く明るい筋は、画面の記号に見えて安い。近くで気づける高さに */, b = new THREE.Mesh((beam(c), beamG), beam(c)); b.scale.set(1, H, 1); b.position.set(it.o.position.x, y, it.o.position.z); b.frustumCulled = false; b.renderOrder = 9; C.R.scene.add(b); const q = { b,","q = { b: null,"),
("it.o.position.y = q.y + .9; C.R.scene.add(m);","it.o.position.y = q.y + .9; C.R.scene.add(m);"),
("q.y = g; p.y += d; q.b.position.y += d; if (q.m) q.m.position.y += d;","q.y = g; p.y += d; if (q.box) { q.box.g.position.y += d; q.box.k.top += d; q.box.k.bot += d; } if (q.m) q.m.position.y += d;"),
("out.delete(it); C.R.scene.remove(q.b); if (q.m)","out.delete(it); if (q.box && !q.ake) HK.kesu(q.box); if (q.m)"),
("bt = .25; teTick(); world(); seat();","bt = .25; teTick(); world(); seat(); for (const [it, q] of out) if (q.box && !it.d.fu && it.o.scale.x < .5) it.o.scale.setScalar(.8);"),
("export function update(dt) {","export function update(dt) { HK?.tick(dt);")])
g=open(B+'gear.js',encoding='utf8').read(); i=g.index("(s.items ??= []).push(e); }"); j=i+len("(s.items ??= []).push(e); }"); g=g[:j]+" atsumeru();"+g[j:]; assert "from './engine.js'" in g; g="import { Hako } from './hako.js';\n"+g; open(B+'gear.js','w',encoding='utf8').write(g)
# ---- 拠点の宝箱：敵が居る間は封。倒し切ると開く
R('yorimichi.js',[
("  oku(s, p, g, id) {","""  /** 近づいた拠点に箱を据える。敵の残る間は封をしておく */
  hakoban() { const { P, W, S } = this.c; for (const s of this.c.chika()) { if (!OF.has(s.kind) || s.hk9 === 0) continue; const d = H(P.pos.x - s.x, P.pos.z - s.z); if (d > 85 || W.loaded?.(s.x, s.z) === false) continue; const yo = (s.items ?? []).filter(i => i.x !== undefined).map(i => [s.x + i.x, s.z + i.z]); for (const i of s.items ?? []) if (i.oki && i.x === undefined) { const p = basho(W, s, yo); i.oki = 0; if (p) { yo.push(p); this.sueru(i, s, p); } else { i.x = i.z = 0; } } const n = this.teki(s).length, k = this.c.h9(s.id), id = 'yori_' + k; s.hk9 = 0; if (n < 2 || S.got.includes(id) || S.fell?.[id] || (s.items ?? []).some(i => i.id === id)) continue; const p = basho(W, s, yo); if (!p) continue; const i = { id, kind: 'weapon', gear: this.erabu(s, s.kind), name: '', hako: 1, fu: this.sumi(s) ? 0 : 1 }; this.sueru(i, s, p); (s.items ??= []).push(i); } }
  sueru(i, s, p) { i.x = p[0] - s.x; i.z = p[1] - s.z; i.y = p[2] - this.c.W.raw(s.x, s.z); i.a = p[3]; }
  oku(s, p, g, id) {"""),
("this.now = null; let p = q.p;","this.now = null; const hk = (q.s.items ?? []).find(i => i.id === 'yori_' + this.c.h9(q.s.id)); if (hk) { hk.fu = 0; this.c.save(); this.c.tip('制圧\\n宝箱が開くようになった', 3); A.kachi?.(); A.clang?.(.4); this.c.vib?.(24); return; } let p = q.p;"),
("if ((this.t -= dt) > 0) return; this.t = .7;","if ((this.t -= dt) > 0) return; this.t = .7; this.hakoban();")])
y=open(B+'yorimichi.js',encoding='utf8').read(); y="import { basho } from './hako.js';\n"+y; open(B+'yorimichi.js','w',encoding='utf8').write(y)
R('kyouteki.js',[("import { Teoi, Tori } from './teoi.js';","import { Teoi, Tori } from './teoi.js'; import { Kaizu, Kanehata } from './hako.js';"),("this.to = new Tori(c);","this.to = new Tori(c); this.ka = new Kaizu(c); this.hata = new Kanehata(c);"),("this.to.tick(dt);","this.to.tick(dt); this.ka.tick(dt); this.hata.tick(dt);")])
# ---- game.js
R('game.js',[
("return { s: '拾う', f: () => take(it) };","return EXT.gear?.te9?.(it, take) ?? { s: '拾う', f: () => take(it) };"),
("!S.got.includes(it.id) && WHO.ok(it.when)) { const o = glow(","!S.got.includes(it.id) && WHO.ok(it.when) && !EXT.gear?.ira?.(it, s)) { const o = glow("),
("let YB = null; //","const KAKUNIN = TRIAL && !/[?&]honban\\b/.test(location.search); /* 確かめている間は、鐘も海図も全部開いている扱い。?honban で本来の姿 */ let YB = null; //"),
("function mapOpen(back, all = TRIAL, can = true) { const m = $('menu'); m.className = '';","let AKU9 = null; function mapOpen(back, all = KAKUNIN, can = true) { const m = $('menu'); m.className = ''; const aku = AKU9; AKU9 = null;"),
("openMap({ W, P, S,","openMap({ kaizu: KAKUNIN ? null : S.kaizu ?? {}, aku, W, P, S,"),
("function mapKey() { if (mode !== 'play'","function mapKey(r) { if (typeof r === 'string') { if (mode !== 'play' || !calmNow()) return; AKU9 = r; } if (mode !== 'play'"),
("}, TRIAL, TRIAL); }","}, KAKUNIN, TRIAL); }"),
("else mapOpen(() => pauseUI(), TRIAL, false);","else mapOpen(() => pauseUI(), KAKUNIN, false);"),
("KT = new Kyouteki({ live,","KT = new Kyouteki({ chizu: r => mapKey(r), live,"),
("const ctx = { KT: () => KT,","""// 装備の画面の間：主人公を画に立たせ、正面から写す（0＝終わり 1＝始め 2＝回す）
let SOU = null; function sugata(v, a = 0) { if (!v) { SOU = null; return; } if (v === 2) { if (SOU) SOU.a += a; return; } if (SOU) return; const at = new V3(P.pos.x, P.pos.y + 1, P.pos.z); let y = P.face + .42; for (const q of [.42, -.42, .95, -.95, 1.6, -1.6, 2.4, -2.4, 3.1]) { const w = P.face + q, to = new V3(at.x + Math.sin(w) * 3.4, at.y + .3, at.z + Math.cos(w) * 3.4); if (W.ray(at, to, .22) > .97 && W.raw(to.x, to.z) + .35 < to.y) { y = w; break; } } SOU = { y, a: 0, k: 0, fd: P.body.fade.value }; }
function sugataE(dt) { const s = SOU, c = R.cam, o = [P.sp, P.c, P.vx, P.vz], y = s.y + s.a; s.k += (1 - s.k) * damp(9, dt); T += dt; if (!P.cl && !P.gl && !P.dead && !P.inAir) { P.sp = P.vx = P.vz = 0; P.c = null; } try { P.anim(dt); } finally { [P.sp, P.c, P.vx, P.vz] = o; } if (P.cape.m.material.visible !== false) P.cape.step(Math.max(dt, .008), T, GR9); P.body.fade.value = 1; const d = 3.7 - .5 * s.k; c.position.set(P.pos.x + Math.sin(y) * d, P.pos.y + 1.22, P.pos.z + Math.cos(y) * d); c.lookAt(P.pos.x, P.pos.y + .93, P.pos.z); c.rotateY(Math.atan(.26 * Math.tan(c.fov * Math.PI / 360) * c.aspect)); c.updateMatrixWorld(true); }
const ctx = { sugata: (v, a) => sugata(v, a), KT: () => KT,"""),
("const raw = now - last; last = now; if (document.hidden || held || hakariCyu) return;","const raw = now - last; last = now; if (SOU && !document.hidden && (held || mode === 'gear')) { mamo('姿', sugataE, Math.min(.05, dt)); R.render(P.pos, dt); return; } if (document.hidden || held || hakariCyu) return;"),
("const T0 = performance.now(), mark = () => document.hidden ?","const T0 = performance.now(), mark = () => { if (mode === 'play' && !document.hidden) ls('choso.ima', Date.now()); mark9(); }, mark9 = () => document.hidden ?")])
# ---- 地図
R('map.js',[
("if (IMG.size > 40) {","if (IMG.size > 14) {"),
("export const junbi = ","const hanasu = () => { for (const [k, v] of IMG) if (/\\//.test(k)) { v.i?.close?.(); IMG.delete(k); } }; /* 閉じたら、寄った絵は全部放す（40枚で160MBを抱えたままだった） */\nexport const junbi = "),
(".then(i => { q.i = i; ok(); })",".then(i => { if (IMG.get(k) !== q) return i.close?.(); q.i = i; ok(); })"),
("const shut = () => { el.className = ''; el.innerHTML = ''; };","const shut = () => { el.className = ''; c.width = c.height = 1; el.innerHTML = ''; hanasu(); };")])
# ---- 落ちた後：題名で止めず、その場から続ける。遊んでいる間の場所も 10 秒ごとに残す
R('game.js',[("mark(); setInterval(mark, 5000);","mark(); setInterval(mark, 5000); setInterval(() => { if (mode === 'play' && !document.hidden && !P.dead) mamo('場所の保存', () => { safeSave(); save(); }); }, 10000);"),
("ls('choso.was0', was); ls('choso.was', null);","ls('choso.was0', was); ls('choso.was', null); if (S.inv && !TEST && Date.now() - +(ls('choso.ima') ?? 0) < 60000) { e.textContent = '続きから再開しています'; setTimeout(() => { try { if (mode === 'title') window.__g.go(); } catch { } }, 500); }")])
# ---- 地図の塗り：色を絵に合わせ、海図の無い土地は白地にする
R('map.js',[
("x.fillStyle = '#4d5852'; x.fillRect(0, 0, w, h);","x.fillStyle = '#1b3f58'; x.fillRect(0, 0, w, h);"),
("    x.textAlign = 'center'; x.textBaseline = 'middle'; const ga =","    if (o.kaizu) { const k = shiroji(W, o.kaizu, o.aku, Math.min(1, Math.max(0, (performance.now() - t9 - 500) / 1500))); x.drawImage(k, X(-2560), Y(-2560), 5120 * z, 5120 * z); if (o.aku && performance.now() - t9 < 2100) ask(); }\n    x.textAlign = 'center'; x.textBaseline = 'middle'; const ga ="),
("  let z = h / 5120 * 3.6, cx = P.pos.x, cy = P.pos.z,","  const t9 = performance.now(), AK = o.aku && (W.idx.regions ?? []).find(r => r.id === o.aku); let z = h / 5120 * (AK ? 1.9 : 3.6), cx = AK?.c?.[0] ?? P.pos.x, cy = AK?.c?.[1] ?? P.pos.z,"),
("// o：{ W, P, S, all すべての鐘を選べる","""// 海図の無い土地の白地：640² の升に土地の番号を置き、持っていない所だけを塗る
const BAN = ['shio', 'ashi', 'oto', 'kuro', 'sake', 'shimo']; let SJ = null; function shiroji(W, have, aku, u) { const n = 256; if (!SJ) { SJ = { c: document.createElement('canvas'), r: new Uint8Array(n * n) }; SJ.c.width = SJ.c.height = n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = (i + .5) / n * 5120 - 2560, b = (j + .5) / n * 5120 - 2560, r = W.region(a, b); SJ.r[j * n + i] = r === 6 ? 0 : r; } } const key = BAN.filter(k => have[k]).join() + (aku ? '|' + aku + u.toFixed(2) : ''); if (SJ.k !== key) { SJ.k = key; const g = SJ.c.getContext('2d'), d = g.createImageData(n, n), A = BAN.map(k => k === aku ? 1 - u : have[k] ? 0 : 1); for (let q = 0; q < n * n; q++) { const v = A[SJ.r[q]]; d.data[q * 4] = 27; d.data[q * 4 + 1] = 63; d.data[q * 4 + 2] = 88; d.data[q * 4 + 3] = 255 * v; } g.putImageData(d, 0, 0); } return SJ.c; }
// o：{ W, P, S, all すべての鐘を選べる"""),
("const been = S.bells.includes(b.id), on = sel === b; if (!been && !on) continue;","const been = o.all || S.bells.includes(b.id), on = sel === b; if (!been && !on || !S.bells.includes(b.id) && !on && z < .24) continue;"),
("ji(b.name, u, v - nk - 10, on ? 16 : 13.5, SUMI, on ? 700 : 500); }","if (on || z > .30 || S.bells.includes(b.id)) ji(b.name, u, v - nk - 10, on ? 16 : 13.5, SUMI, on ? 700 : 500); }"),
("if (o.all || z > .3) for (const b of bells) {","if (!o.all && z > .3) for (const b of bells) {"),
("for (const b of bells) { const u = X(b.x), v = Y(b.z); if (S.bells.includes(b.id) || sel === b ||","for (const b of bells) { const u = X(b.x), v = Y(b.z); if (S.bells.includes(b.id) || o.kaizu && !o.kaizu[BAN[W.region(b.x, b.z)] ?? 'shio'] || sel === b ||"),
("x.strokeStyle = '#cdb98fb0'; x.stroke(); if (fill)","x.strokeStyle = '#fbf3dccc'; x.stroke(); if (fill)"),
("x.strokeStyle = '#d8c59a90'; x.strokeText(nm, u, v);","x.strokeStyle = '#f7ecd0c8'; x.strokeText(nm, u, v);"),
("x.lineWidth = 3.4; x.strokeStyle = '#d3c096d8';","x.lineWidth = 3.8; x.strokeStyle = '#fbf4e0f0';"),
("on ? '#e2b04a' : '#c99a3e', SUMI, 1.4)","on ? '#ffd15c' : '#f0b83c', SUMI, 1.4)"),
("'#map{background:#4d5852}#mapw{position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 90px 26px #17110ad0,inset 0 0 14px 4px #120c06;background:linear-gradient(#120d08e0,#120d0800 62px)}","'#map{background:#1b3f58}#mapw{position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 44px 8px #0a1a26a0;background:linear-gradient(#0b1c28d8,#0b1c2800 58px)}")])
R('map.js',[
("    if (o.kaizu) { const k = shiroji(","    { const f = 200 * z, a = X(-2560), b = Y(-2560), n = 5120 * z; for (const [x0, y0, x1, y1, u, v, p, q] of [[a, 0, a + f, 0, a - 2, b - 2, f + 2, n + 4], [a + n, 0, a + n - f, 0, a + n - f, b - 2, f + 2, n + 4], [0, b, 0, b + f, a - 2, b - 2, n + 4, f + 2], [0, b + n, 0, b + n - f, a - 2, b + n - f, n + 4, f + 2]]) { const g = x.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#1b3f58'); g.addColorStop(.12, '#1b3f58'); g.addColorStop(1, '#1b3f5800'); x.fillStyle = g; x.fillRect(u, v, p, q); } }\n    if (o.kaizu) { const k = shiroji("),
("for (const e of E) { const u = X(e.x), v = Y(e.z);","for (const e of E) { if (o.kaizu && !o.kaizu[BAN[W.region(e.x, e.z)] ?? 'shio']) continue; const u = X(e.x), v = Y(e.z);"),
("x.globalAlpha = ga * .78;","x.globalAlpha = ga * .94;")])
g=open(B+'map.js',encoding='utf8').read(); g=g.replace("if (z * D > .3) masu(0, 4); if (z * D > 1.0) masu(1, 8);","if (z * D > .3 && z * D <= 1.0) masu(0, 4); if (z * D > 1.0) masu(1, 8);"); open(B+'map.js','w',encoding='utf8').write(g)
# ---- 光の柱は海図の断片だけ：主の上の柱（760m）を消し、引き潮の底の品は低い灯に
R('guide.js',[("this.pa, ","this.pa, ") if False else ("g.instanceCount = n + 1;","g.instanceCount = 0;")])
R('obiki.js',[("position.y*(9.+30.*A.w)","position.y*(1.5+3.*A.w)")])
# 石積みが黒かった：三面貼りの材質が読む欄（向き＋陰）を付ける
R('game.js',[("g.computeVertexNormals(); g0.dispose(); tsumiM = new THREE.Mesh(g,","g.computeVertexNormals(); { const n = g.attributes.normal, a = new Float32Array(n.count * 4); for (let i = 0; i < n.count; i++) { a[i * 4] = n.getX(i); a[i * 4 + 1] = n.getY(i); a[i * 4 + 2] = n.getZ(i); a[i * 4 + 3] = .62 + .38 * Math.max(0, n.getY(i)); } g.setAttribute('nao', new THREE.BufferAttribute(a, 4)); } g0.dispose(); tsumiM = new THREE.Mesh(g,")])
