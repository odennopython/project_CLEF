// 葬った後（docs/27 §6、docs/28 §2）。主や名のある者が鎮まった所から、土地が生き返る。
// 口は一つ：S.laid[鍵] = [x, z, 時刻, 輪の大きさ]。人（村の父など）は大きさを書かない（今までどおり 60m まで）。鍵は、人なら who の id、主なら boss_… の名
// 「知って葬った」時だけに変えるなら、呼ぶ所（game.js の killFoe）を替えるだけで、ここから先は同じ
const lin = (x, a, b) => Math.min(1, Math.max(0, (x - a) / (b - a)));
// 大きな主：土地ごと生き返る。ほかの主（代わりの主）は 60m
export const LORD = { boss_salt: 340, boss_ashi_orusu: 320, boss_oto_mizukagami: 300, boss_kuro_kagura: 330, boss_sake_uro: 320, boss_shimo_shigure: 330, boss_oldrek: 180, boss_saigo: 340 };
// 返事の返った所からも芽吹く主：拠点の中心からの x, z。奥から入口へ 0.55秒ずつ遅れる（戦いの返事の輪と同じ所・同じ順）
export const TOKORO = { boss_oldrek: { s: 'shima_cathedral', p: [[0, -31], [11.3, -10.2], [-11.3, -3.3], [11.4, 3.7], [-11.2, 5.8], [11.3, 17.9], [-11.2, 26.2]] } };
export const sizeOf = id => LORD[id] ?? 60;
// 経った分 m と大きさ R から [輪の半径, 塩の抜けた割合]
//  人：10分で約30m、3時間で約60m。静かに、戻って来た時に気付く
//  主：戦いの余韻のうちに、足もとから走る。90秒で 30m（大きな主は 70m）、12分で半ば、3時間で縁まで
export function rin(m, R) {
  if (R === undefined) return [3 + 27 * Math.min(1, m / 10) ** .7 + 30 * lin(m, 10, 180), .25 + .75 * Math.min(1, m / 8)];
  const k = .30 + .70 * lin(m, 0, 1.5); if (R <= 90) return [3 + 27 * lin(m, 0, 1.5) ** .6 + (R - 30) * lin(m, 1.5, 30), k];
  return [4 + 66 * lin(m, 0, 1.5) ** .6 + (R - 70) * (.45 * lin(m, 1.5, 12) + .55 * lin(m, 12, 180)), k];
}
// 主を葬った所を書く。一度書いたら、時刻は動かさない
export const laid = (S, id, p, R = sizeOf(id)) => { const L = S.laid ??= {}; if (L[id]) return false; L[id] = [Math.round(p.x * 10) / 10, Math.round(p.z * 10) / 10, Date.now(), R]; return true; };
// この仕組みより前に主を倒した保存：その主の場所が、もう生き返っていたことにする（3時間前）
export function mukashi(S, sites) { let n = 0; for (const id of S.slain ?? []) { if (S.laid?.[id] || S.who?.[id] === 1) continue; /* 1＝誰か分かったが、力で倒した主。土地は生き返らない */ const s = sites.find(s => s.foes?.some(f => f.k === id)); if (!s) continue; const a = s.arena ?? s.foes.find(f => f.k === id); (S.laid ??= {})[id] = [a.abs ? a.x : s.x + (a.x ?? 0), a.abs ? a.z : s.z + (a.z ?? 0), Date.now() - 108e5, sizeOf(id)]; n++; } return n; }
// 輪を土地へ伝える。走っている間（主を葬って2分）は、細かく呼ぶ
export const bloom = (S, W) => { for (const id in S.laid ?? {}) { const [x, z, t, R, h = 0] = S.laid[id], [r, k] = rin(Math.max(0, (Date.now() - t) / 6e4) + h, R); /* h：葬った後の場面（movie/hon_hana.js）で早回しした分 */ W.bury?.(id, x, z, r, k); const q = TOKORO[id], m = (Date.now() - t) / 6e4; if (q && m < 3) { const s = W.sites?.find(s => s.id === q.s); if (s) q.p.forEach(([a, b], i) => { const u = lin(m * 60, 6 + i * .55, 75 + i * .55); if (u > 0) W.bury?.(id + '_' + i, s.x + a, s.z + b, 1.5 + 8 * u ** .6, .35 + .65 * u); }); } } };
export const every = S => { const n = Date.now(); for (const id in S.laid ?? {}) if (S.laid[id][3] && n - S.laid[id][2] < 12e4) return 1; return 10; };

// ---------- 葬った後の変化（資料の形：docs/27-core.md §13） ----------
// 拠点に ato:[{ when, k, … }] を書く。when は置く物と同じ言葉：'slain:boss_…' 主を葬った後 ／ 'laid:人' ／ 'known:人' ／ 'rung:鐘の名' この仕組みで打った後 ／ 'watashi:鐘' 残響を沈めた後（watashi.js）。! で逆、& でつなぐ
// 場所は拠点の中心からの [x, z]（at、既定は中心）と半径 R。region を書けば、その地方の全部。変化は、葬った所から外へ順に走る（ato.js の HAYA）
//  hito   人が去る（do:'saru'）・得物を伏せて動かない（do:'fuseru'。斬れば、また襲ってくる）。only:[種類] だけ、not:[種類] は除く。書かなければ、人の形の者みな
//  hi     灯。do:'on' add:[[x, z, 高さ, 大きさ, 色?]…]（高さは地面から。y:1 で拠点の床から） ／ do:'off' 消す ／ do:'iro' c:[r,g,b] 色を変える。low・high で高さ（拠点の床から）を絞る
//  kemuri 煙・湯気・火の粉・灰を止める。only:[life の種類]。vent:1 で噴気の仕掛けも止める。遠くの煙の柱も消える
//  tomaru 仕掛けが止まる。type:[float（上がったまま動かない）・pour・vent（もう出ない）]、m:[部品] で絞る
//  inochi 増える物。add:[life の行…]（鳥・旗・布・流れ）
//  oto    音。add:[{x, z, y, play:[[音, 高さ]…], every:[秒, 秒], when:'wind', r, dB, ref, n, gap}…]
//  to     開く戸。g:[門の id…]
//  kiri   霧。v：いまの何倍まで薄くするか
//  mono   現れる物。add:[{m:部品, x, z, h, a, s, mat:'mizu'}…]。mizu は、水でできた姿
//  utsu   打てる鐘。id（打つと 'rung:id' が立つ）, x, z, r, s:釦の字
//  hikari 日の筋。add:[{x, z, y0, y1, w, tooi?}…]（y は拠点の床から）。hi:1 は日の差す向きに傾く。tooi:1 は、300m より遠くからだけ見える明るみ（たくさんの灯が靄に映った物）
import { THREE, layerNeed, SUN } from './engine.js';
const HAYA = 55, HUMAN = new Set('axe spear elite archer monk diver knight resident ringer netter bearer mourner hunter reedhands icehusk captain oarchain harpooner shroud founder hammerer bellowsman rigger smithpair smelterarms obsidian rakeman sledger pillarmonk taxman pikewall noble laundress headsman beggar bogmother reedknight ashi_sao kuro_hinawa kuro_katawaku kuro_futamochi kneeler ropepair chamberknight coralknight drummer lovers rootman ama kusari nagare tsuribi'.split(' ')), GONE8 = 1.4;
const V3 = THREE.Vector3, st = (S, id) => S.who?.[id] ?? 0;
// 葬った時だけの物：資料では slain: だが、力で倒した時には出さない（haka:。S.who は場面の後で書かれるので、倒した時に書かれる S.laid を見る）。溺れ都は二体の水の像と滴、雪は船の灯と光の筋、灰は大鐘のそばの灯
const HAKA = { oto_naien: ['mono', 'oto'], shimo_fleet: ['hi+', 'hikari'], kuro_tatara: ['hi+'] }, haka = (s, d) => HAKA[s.id]?.includes(d.k + (d.do === 'on' ? '+' : '')) ? { ...d, when: d.when?.replace(/(^|&)slain:boss_/g, '$1haka:boss_') } : d;
/** when の言葉を読む。game.js の WHO.ok もこれを使う */
export const ok = (S, w) => !w || w.split('&').every(c => { const n = c[0] === '!', [k, id] = c.slice(n ? 1 : 0).split(':'); return n !== (k === 'haka' ? !!S.laid?.[id] : k === 'laid' ? st(S, id) > 1 : k === 'known' ? st(S, id) > 0 : k === 'rung' ? !!S.ato?.[id] : k === 'watashi' ? !!S.watashi?.[id] : S.slain.includes(id ?? k)); });
// いつ起きたか：主なら葬った時刻、打った鐘なら打った時刻。無ければ、ずっと前
const since = (S, w) => { let t = 0; for (const c of (w ?? '').split('&')) { const [k, id] = c.split(':'); t = Math.max(t, (k === 'rung' ? S.ato?.[id] : k === 'watashi' ? S.watashi?.[id] : S.laid?.[id]?.[2]) ?? 0); } return t; };
const MIZU = time => new THREE.ShaderMaterial({ transparent: true, depthWrite: true, fog: false, uniforms: { t: time, k: { value: 0 } }, vertexShader: 'attribute vec4 nao; uniform float t; varying vec3 n,w; varying float ao; void main(){ vec3 N=normalize(nao.xyz), p=position; ao=nao.w; p+=N*(sin(p.y*7.-t*3.1)*.012+sin(p.y*17.+p.x*9.-t*5.)*.006); vec4 q=modelMatrix*vec4(p,1.); w=q.xyz; n=normalize(mat3(modelMatrix)*N); gl_Position=projectionMatrix*viewMatrix*q; }', fragmentShader: 'uniform float t,k; varying vec3 n,w; varying float ao; void main(){ vec3 V=normalize(cameraPosition-w), m=normalize(n+vec3(sin(w.y*9.-t*4.+w.x*5.),sin(w.x*11.+t*2.)*.4,sin(w.y*8.-t*3.7+w.z*6.))*.075+vec3(sin(w.x*23.+w.z*19.),0.,sin(w.x*21.-w.z*17.))*.05); float f=pow(1.-max(dot(m,V),0.),3.), s=pow(max(dot(reflect(-V,m),normalize(vec3(.656,.375,-.656))),0.),60.), fall=.5+.5*sin(w.y*2.3-t*5.+sin(w.x*31.+w.z*27.)*2.6+sin(w.x*11.-w.z*13.)*1.7); vec3 c=mix(vec3(.012,.030,.036),vec3(.15,.21,.25),f)+vec3(1.,.86,.66)*s*.28+vec3(.030,.048,.055)*fall*fall; c*=.45+.55*ao; gl_FragColor=vec4(c,(.55+.38*f)*k); }' });
export class Ato {
  constructor(x) { this.x = x; this.sig = null; this.L = []; this.D = null; this.t = 0; this.f8 = new Map(); this.on = []; }
  get S() { return this.x.S; } get W() { return this.x.W; }
  // 資料から、いま効いている変化を集める
  _list() {
    this.L ??= []; const { S, W } = this, T = Date.now(); if (!this.all) { this.all = []; for (const s of W.sites ?? []) for (const d0 of s.ato ?? []) { const d = haka(s, d0); const at = d.at ?? [0, 0]; this.all.push({ d, s, x: s.x + at[0], z: s.z + at[1], R: d.R ?? s.r ?? 60, on: 0 }); } }
    for (const o of this.all) { const v = ok(S, o.d.when); if (v && !o.on) { o.on = 1; o.t0 = since(S, o.d.when); const h = (o.d.when ?? '').match(/(?:slain|laid|haka):(\w+)/), b = h && (S.laid?.[h[1]] ?? this._taoshi(h[1], T)); if (b && !o.t0) o.t0 = b[2]; o.cx = b ? b[0] : o.x; o.cz = b ? b[1] : o.z; o.set = new Set(); this.on.push(o); if (b && T - o.t0 < 3000 && this.hs !== h[1] + b[2]) { this.hs = h[1] + b[2]; this.x.A?.hashiru?.({ x: b[0], z: b[1], R: Math.max(150, sizeOf(h[1])), in: 3.2 - (T - o.t0) / 1000, v: HAYA, laid: st(S, h[1]) > 1 }); } /* 画の変化と同じ速さで、音が遠くへ走る（audio.js） */ } }
    this.yonda = 1; // 一度見終えた：この後に起きる変化は、いま起きた事
  }
  // 力で倒した主は S.laid に書かれない。読み込んだ時にもう倒れていたなら昔のこと（null）、いま倒れたなら、主の場から外へ走らせる
  _taoshi(k, T) { if (!this.yonda) return null; const m = this.ima ??= new Map(); if (!m.has(k)) { const s = this.W.sites.find(s => s.foes?.some(f => f.k === k)), a = s && (s.arena ?? s.foes.find(f => f.k === k)); m.set(k, a ? [a.abs ? a.x : s.x + (a.x ?? 0), a.abs ? a.z : s.z + (a.z ?? 0), T] : null); } return m.get(k); }
  /** この変化が、その点まで届いたか。葬った所から秒速 HAYA で広がる。前から葬ってあれば、もう済んでいる */
  got(o, x, z) { return Date.now() - o.t0 > 3200 + Math.hypot(x - o.cx, z - o.cz) / HAYA * 1000; }
  hits(o, x, z, reg) { return o.d.region !== undefined ? (reg ?? this.W.region?.(x, z)) === o.d.region : Math.hypot(x - o.x, z - o.z) < o.R; }
  // ---- 人 ----
  /** 置く時に game.js の place が聞く：もう居ない者か */
  gone(s, d, k = d.k) { return this._who(s.x + d.x, s.z + d.z, k, 'saru', d); }
  _who(x, z, k, how, d) { if (/^boss/.test(k) || d?.who) return null; for (const o of this.on) { const q = o.d; if (q.k !== 'hito' || q.do !== how || !this.hits(o, x, z) || q.not?.includes(k) || !(q.only ? q.only.includes(k) : HUMAN.has(k))) continue; if (this.got(o, x, z)) return o; } return null; }
  _people() {
    const { x } = this; for (const f of [...x.foes]) { if (f.dead || f.boss || f.chief || !f.home) continue; const k = f.kind0 ??= f.def?.own ?? f.kind; if (f.at8 === 2) continue;
      if (f.at8 === undefined && (this._who(f.home.x, f.home.z, k, 'saru', f.def) || this._who(f.home.x, f.home.z, k, 'fuseru', f.def))) { f.at8 = 1; f.leave8 = !!this._who(f.home.x, f.home.z, k, 'saru', f.def); this.fuse(f); }
      if (f.leave8 && f.at8 === 1) { const d = x.near(f, x.P); if (d > 12 && !x.onScreen?.(f) || d > 60) x.unmake(f); } }
  }
  // 得物を伏せ、膝をついて、もう来ない。斬られれば、また襲ってくる（見えている者は全て敵）
  fuse(f) { const E = f.ext, T0 = this.x.T, w = .3 + Math.random() * 1.8; f.aggro = 0; f.sus = 0; f.comb = []; const h0 = f.onHit; f.onHit = h => { f.onHit = h0; f.ext = E; f.at8 = 2; f.aggro = 1; f.c = null; f.cn = ''; return h0 ? h0(h) : h; }; f.ext = { ...E, ai: (q, dt, ctx) => { if (q.at8 !== 1) return E?.ai?.(q, dt, ctx); q.hush = 0; if (!q.stand8 && ctx.T - T0 > w && q.cn !== 'pp_lay' && !(q.c && ctx.T - T0 < 4)) { try { q.play('pp_lay', .5); } catch { q.stand8 = 1; } } /* 膝をつく動きを持たない体は、立ったまま動かない */ q.go(dt, 0, 0); q.anim(dt); } }; }
  // ---- 灯 ----
  _lamps(dt) {
    const { W } = this, A = W.lampM?.geometry.attributes, now = Date.now(); if (!A) return; let ch = 0;
    for (const o of this.on) { const q = o.d; if (q.k !== 'hi') continue;
      if (q.do === 'on') { if (!o.m) this._add(o); if (o.k8 !== 1) { const C = o.m.geometry.attributes.c; let all = 1; o.P.forEach((l, i) => { const e = Math.min(1, Math.max(0, (now - o.t0 - 3200 - Math.hypot(l.p.x - o.cx, l.p.z - o.cz) / HAYA * 1000) / 1600)); if (e < 1) all = 0; l.r = l.r0 * Math.max(.02, e); l.c.copy(l.c0).multiplyScalar(e); C.setXYZ(i, l.c.x, l.c.y, l.c.z); }); C.needsUpdate = true; if (all) o.k8 = 1; } continue; }
      if (o.k8 === 1) continue; let all = 1; (o.Q ??= W.lamps.map((l, i) => [l, i]).filter(([l]) => !l.ato && this.hits(o, l.p.x, l.p.z) && l.p.y - o.s.y >= (q.low ?? -1e9) && l.p.y - o.s.y <= (q.high ?? 1e9))).forEach(([l, i]) => { l.c0 ??= l.c.clone(); l.r0 ??= l.r; const e = Math.min(1, Math.max(0, (now - o.t0 - 3200 - Math.hypot(l.p.x - o.cx, l.p.z - o.cz) / HAYA * 1000) / 1600)); if (e < 1) all = 0; if (q.do === 'off') { l.c.copy(l.c0).multiplyScalar(1 - e); l.off = e === 1; } else { l.c.copy(l.c0).lerp(new V3(...q.c), e); if (q.r) l.r = l.r0 + (q.r - l.r0) * e; } A.c.setXYZ(i, l.c.x, l.c.y, l.c.z); A.r.setX(i, l.off ? 0 : l.r); ch = 1; }); if (all) o.k8 = 1; }
    if (ch) { A.c.needsUpdate = A.r.needsUpdate = true; }
  }
  _add(o) { const { W } = this, q = o.d, P = o.P = q.add.map(([x, z, h, r, c]) => { const X = o.s.x + x, Z = o.s.z + z, C = new V3(...(c ?? q.c ?? [1, .56, .24])); return { p: new V3(X, (q.y ? o.s.y : W.raw(X, Z)) + h, Z), c: new V3(), c0: C, r: .1, r0: r ?? 11, ato: 1 }; }); W.lamps.push(...P); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.flatMap(l => l.p.toArray()), 3)); g.setAttribute('c', new THREE.Float32BufferAttribute(new Float32Array(P.length * 3), 3)); g.setAttribute('r', new THREE.Float32BufferAttribute(P.map(l => l.r0), 1)); const m = o.m = new THREE.Points(g, W.lampM.material); m.frustumCulled = false; m.renderOrder = 9; this.x.R.scene.add(m); }
  // ---- 煙・湯気・火の粉・遠くの煙の柱・噴気の仕掛け ----
  _smoke() {
    const { W } = this, F = W.farLife; for (const o of this.on) { const q = o.d; if (q.k !== 'kemuri') continue; const K = new Set(q.only ?? ['smoke', 'steam', 'spark', 'ash']);
      if (!o.done) { o.Q ??= (W.life?.src ?? []).filter(s => K.has(s.k) && this.hits(o, s.x, s.z)); let n = 0; for (const s of o.Q) if (!s.off && this.got(o, s.x, s.z)) s.off = 1; else if (!s.off) n++; if (q.vent) for (const s of W.sites) for (const m of s.mech ?? []) if (m.type === 'vent' && m.on !== 'yamu' && this.hits(o, s.x + (m.x ?? 0), s.z + (m.z ?? 0))) m.on = 'yamu'; if (!n) o.done = 1; }
      if (F?.sift && K.has('smoke') && (o.far !== F || !o.fd)) { if (o.far !== F) { o.far = F; o.fd = 0; } let left = 0; F.sift((x, z) => { const h = this.hits(o, x, z); if (!h) return true; if (this.got(o, x, z)) return false; left++; return true; }); if (!left) o.fd = 1; } }
  }
  // ---- 増える物・音・戸・霧・現れる物・打つ鐘・日の筋 ----
  _more(dt) {
    const { W, x } = this; let fog = 1; for (const o of this.on) { const q = o.d, s = o.s, P = x.P.pos;
      if (q.k === 'inochi' && !o.done && this.got(o, s.x, s.z)) { o.done = 1; for (const d of q.add) { const X = s.x + (d.x ?? 0), Z = s.z + (d.z ?? 0), g = d.gy ? s.y + d.gy : W.raw(X, Z); W.life?.src.push({ d, k: d.k, x: X, z: Z, s, g, y: d.y === undefined ? null : g + d.y, ...(d.k === 'line' ? { mx: s.x + (d.x + d.x2) / 2, mz: s.z + (d.z + d.z2) / 2, R: 175 } : {}) }); } }
      if (q.k === 'oto' && !o.done && x.A?.spots) { o.done = 1; const el = (Date.now() - o.t0) / 1000; q.add.forEach((d, i) => { const X = s.x + d.x, Z = s.z + d.z, w = 3.2 + Math.hypot(X - o.cx, Z - o.cz) / HAYA - el; x.A.spots.push({ id: 'ato_' + s.id + i, j: .06, ref: 5, r: 60, dB: 0, every: [2, 6], y: 3, ...d, x: X, z: Z, ...(w > 0 && x.A.c ? { dai: x.A.c.currentTime + w } : {}) }); }); } /* dai：変化がそこへ届く時刻。それまでは鳴らず、届いた時に必ず一度鳴る */
      if (q.k === 'to' && !o.done) { o.done = 1; for (const id of q.g) { const g = W.gates?.find(g => g.id === id); if (g && !g.done) { W.setGate(g, true); if (!this.S.open.includes(id)) this.S.open.push(id); } } }
      if (q.k === 'tomaru' && !o.done) { let n = 0; for (const t of W.sites) for (const m of t.mech ?? []) { const X = t.x + (m.x ?? 0), Z = t.z + (m.z ?? 0); if (!q.type.includes(m.type) || q.m && !q.m.includes(m.m) || !this.hits(o, X, Z)) continue; if (!this.got(o, X, Z)) { n++; continue; } if (m.type === 'float') m.tomaru = 1; else m.on = 'yamu'; } if (!n) o.done = 1; }
      if (q.k === 'kiri' && this.hits(o, P.x, P.z) && this.got(o, P.x, P.z)) fog = Math.min(fog, q.v ?? .4);
      if (q.k === 'mono' && this.got(o, s.x, s.z)) this._mono(o, dt);
      if (q.k === 'utsu') this._bell(o);
      if (q.k === 'hikari') this._ray(o, dt); }
    W.fogK = fog;
  }
  async _mono(o, dt) {
    const { W, x } = this, s = o.s, P = x.P.pos, d = Math.hypot(P.x - s.x, P.z - s.z); if (o.G) { o.G.visible = d < 420; if (o.k < 1) { o.k = Math.min(1, o.k + dt / 5); for (const m of o.M) { if (m.material.uniforms?.k) m.material.uniforms.k.value = o.k; m.scale.y = m.sc * (.02 + .98 * o.k ** .6); } } return; } if (o.wait || d > 420) return; o.wait = 1; o.k = 0; const env = W.env, M = o.M = [], G = new THREE.Group();
    try { for (const q of o.d.add) { if (!env[q.m]) { if (!env.lazy?.has(q.m)) throw Error('部品が無い ' + q.m); await env.lazy.need(q.m); } const e = env[q.m], wa = q.mat === 'mizu'; if (!wa) await Promise.all((e.mats ?? [e.mat]).map(k => W.idx?.materials?.[k]?.uvtex).filter(Boolean).map(layerNeed)); const m = new THREE.Mesh(e.g, wa ? o.wm ??= MIZU(x.R.time) : W.doorMat(e, q.m)), X = s.x + q.x, Z = s.z + q.z; m.sc = q.s ?? 1; m.scale.setScalar(m.sc); if (wa) m.scale.y = .02; m.position.set(X, q.y !== undefined ? s.y + q.y : W.raw(X, Z) + (q.h ?? 0), Z); m.rotation.y = q.a ?? 0; m.castShadow = m.receiveShadow = !wa; if (wa) m.renderOrder = 7; G.add(m); M.push(m); if (q.w) W.dyn?.push({ x: X, z: Z, w: q.w, l: q.w, c: 1, s: 0, ato: 1, R2: (q.w + 2) ** 2, top: m.position.y + (q.H ?? 3), bot: m.position.y - 2 }); } if (!o.d.add.some(q => q.mat === 'mizu')) o.k = 1; o.G = G; x.R.scene.add(G); } catch (e) { console.error('ato', s.id, e.message); }
  }
  _bell(o) { const { S, x } = this, q = o.d, C = x.ctx; if (!C) return; const u = o.u ??= { x: o.s.x + q.x, z: o.s.z + q.z, r: q.r ?? 3, s: q.s ?? '打つ', ato: 1, ok: () => !S.ato?.[q.id], f: () => { x.P.face = Math.atan2(o.u.x - x.P.pos.x, o.u.z - x.P.pos.z); x.P.play?.('pl_knock'); setTimeout(() => { (S.ato ??= {})[q.id] = Date.now(); x.save(); const p = new V3(o.u.x, x.P.pos.y + 2, o.u.z); x.A.bell?.(1); C.ring(p.clone().setY(x.P.pos.y + .2), 3, 26, 0); C.shake?.(.35); x.vib?.(40); this.t = 0; }, 420); } }; if (!C.uses?.includes(u)) C.uses = [...(C.uses ?? []), u]; }
  _ray(o, dt) {
    const s = o.s, P = this.x.P.pos; if (!o.m) { const A = [], U = [], I = []; o.d.add.forEach((q, i) => { for (const [a, b] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { const h = b && q.hi ? (q.y1 - q.y0) / SUN.y * .32 : 0; A.push(s.x + q.x + SUN.x * h, s.y + (b ? q.y1 : q.y0), s.z + q.z + SUN.z * h); U.push(a, b, q.tooi ? -q.w : q.w); } const n = i * 4; I.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); g.setAttribute('u', new THREE.Float32BufferAttribute(U, 3)); g.setIndex(I);
      const m = o.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: 2, blending: THREE.AdditiveBlending, uniforms: { t: this.x.R.time, k: { value: 0 }, c: { value: new V3(...(o.d.c ?? [1, .84, .58])) } }, vertexShader: 'attribute vec3 u; varying vec3 q; varying vec2 p; varying float fr; void main(){ vec3 r=normalize(vec3(cameraPosition.z-position.z,0.,position.x-cameraPosition.x)*vec3(1.,1.,1.)); vec3 w=position+r*u.x*abs(u.z)*(1.35-.35*u.y); float D=distance(position.xz,cameraPosition.xz); fr=u.z<0.?1.:0.; q=vec3(u.xy,u.z<0.?smoothstep(260.,560.,D)*.8:smoothstep(4.,26.,D)); p=w.xz+w.y*.2; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }', fragmentShader: 'uniform float t,k; uniform vec3 c; varying vec3 q; varying vec2 p; varying float fr; void main(){ float e=exp(-q.x*q.x*3.2)*(1.-q.x*q.x), b=.84+.16*(1.-fr)*sin(q.x*4.3+t*.21)*sin(q.x*7.1-t*.13+1.7), v=smoothstep(0.,.10,q.y)*smoothstep(1.,.55,q.y); gl_FragColor=vec4(c*max(0.,e)*b*v*k*.34*q.z,1.); }' })); m.frustumCulled = false; m.renderOrder = 7; this.x.R.scene.add(m); }
    const U = o.m.material.uniforms.k; U.value += ((this.got(o, s.x, s.z) ? 1 : 0) - U.value) * Math.min(1, dt * .5); o.m.visible = Math.hypot(P.x - s.x, P.z - s.z) < 2600;
  }
  /** 毎コマ呼んでよい。重い所は 0.25秒に一度 */
  tick(dt) { if (!this.W?.sites || !this.W.lamps) return; this.t -= dt; this.acc = (this.acc ?? 0) + dt; if (this.t > 0) return; this.t = .25; this._list(); if (!this.on.length) return; const d = this.acc; this.acc = 0; this._people(); this._lamps(d); this._smoke(); this._more(d); }
}
