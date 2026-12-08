// feel.js（slice2、docs/101）：手応えの層を一枚ずつ外して比べる切り替え。**既定（?feel なし）では何も差し替えない**＝今の見た目と手応えのまま。
//   ?feel=4：第 2 段の試作（docs/101 §7）。**動作は一切変えない**（参考資料の「动作完全没换」）。刃と刃が当たったコマに返す層だけを 3 に足す（clash）：
//   強さで長さの変わる止め、両者がその場で細かく震えてほんの少し押される、両者が一コマ白く光る、当たりの向きへの見えるカメラの一蹴り（止めの中でも動く）。
//   present.update の後に足し、次のコマの前に引く（担当の cam.js・chars.js・combat.js・rival_motion.js は触らない）。
//   ?feel=0〜3（オーナーの示した順）：0＝何も無し、1＝当たりの手応え＋受けた側の反応、2＝＋カメラの揺れ＋画面、3＝＋画角（＝今の既定と同じ）。
//   ?feel=-shake,-fov のような引き算（3 から引く）、?feel=1,+fov のような足し算もできる。
//   層の名：stop（止め：判定の時計の止め・火花と街の止め・街の流れの間）、hit（当たりの光と粒・当たりの音・体の閃き）、react（受けた側・打った側の芝居：相手ののけぞり・斬られ・受け、主人公の弾きの跳ね上げ・板の技・弾かれ・斬られ）、
//   shake（カメラの一蹴り・揺れ・ロールの跳ね）、screen（露出の跳ね・白飛び・翳り・色抜け・光芒・衝撃波・とどめの静けさ）、fov（画角の一蹴り・弾きの寄せ）。別名：cam＝shake＋fov、time＝stop。
//   外し方は「出来事（模擬の 'k'）の間に呼ばれた効果を捨てる」：present.js・cam.js・fx.js・audio.js の中身は変えず、外から包む（担当の物に手を入れない）。
//   **外せない物**（feel=0 でも残る）：弾いた後のスロー（柱 鈍3＝規則）、弾かれ 0.14 秒・受けられ 0.07 秒・とどめ 0.08 秒の止め（combat.js の中の数）、
//   予兆（刃の閃き・音 glint）・早すぎ／遅すぎの刃の影（読みやすさ）、とどめの寄せの画（cam.issen）、倒れて転がる体、相手を押す・自分が押される位置（規則）。
const ALL = ['stop', 'hit', 'react', 'shake', 'screen', 'fov', 'clash'];
const L3 = ['stop', 'hit', 'react', 'shake', 'screen', 'fov'];
const LEVEL = [[], ['stop', 'hit', 'react'], ['stop', 'hit', 'react', 'shake', 'screen'], L3, ALL];   // 4＝第 2 段の試作（docs/101 §7）：3 に弾き合いの当たりの層（clash）を足す
const ALIAS = { cam: ['shake', 'fov'], time: ['stop'], camera: ['shake', 'fov'], sound: ['hit'] };
export function parseFeel(q) {
  if (!q || !q.has('feel')) return null;
  const on = new Set(L3); let lv = 3;
  for (const tk of String(q.get('feel') || '').split(',').map((s) => s.trim()).filter(Boolean)) {
    if (/^\d$/.test(tk)) { lv = Math.max(0, Math.min(4, +tk)); on.clear(); for (const k of LEVEL[lv]) on.add(k); continue; }
    const sg = tk[0] === '-' ? -1 : 1, nm = tk.replace(/^[-+]/, ''), ks = ALIAS[nm] || [nm];
    for (const k of ks) if (ALL.includes(k)) { if (sg < 0) on.delete(k); else on.add(k); }
  }
  const o = {}; for (const k of ALL) o[k] = on.has(k); o.level = lv; o.label = String(q.get('feel'));
  return o;
}
// 模擬の出来事で「当たり」に数える物（この間に呼ばれた光・カメラ・画面を外す）
const IMPACT = new Set(['parry', 'perfect', 'block', 'cut', 'eblock', 'deflected', 'evaded', 'whiff', 'shallow', 'hit', 'break', 'issen', 'stomp', 'mikiri', 'mawari', 'kazenori', 'kill']);
const SFX_HIT = new Set(['parry', 'perfect', 'hit', 'hurt', 'blocked', 'uke', 'guard', 'break', 'finisher', 'down', 'don']);
const E_REACT = new Set(['stagger', 'stagger_l', 'stagger_cut', 'cut_a', 'cut_b', 'uke', 'block', 'k_struck', 'k_arch']);
const H_REACT = new Set(['k_parry', 'k_tail', 'recoil', 'block']);
export function installFeel(o) {
  const F = parseFeel(o.R.query); if (!F) return null;
  const { R, fx, cam, feFace, hero, chars, present } = o, K = R.combat && R.combat.CFG && R.combat.CFG.K;
  const st = { ctx: '', n: {} }; F.st = st; R.feel = F;
  const imp = () => IMPACT.has(st.ctx), cnt = (k) => { st.n[k] = (st.n[k] || 0) + 1; };
  const gate = (obj, name, layer, always) => { const f = obj && obj[name]; if (typeof f !== 'function' || f._feel) return; const g = function (...a) { if (!F[layer] && (always || imp())) { cnt(layer + ':' + name); return name === 'flare' ? { m: { material: {} } } : undefined; } return f.apply(this, a); }; g._feel = true; obj[name] = g; };
  // 止め（stop）：判定の時計の止め（弾き・一拍・斬り。弾いた後のスローは残す）、火花と街の止め（fx.js の HOLD）、街の流れの間（flowDip）
  if (!F.stop) { if (K) { K.freeze = 0; K.cutStop = 0; K.bigStop = 0; } if (fx.HOLD) fx.HOLD.t = 0; gate(feFace, 'flowDip', 'stop'); }
  // 当たり（hit）：present.js が出来事の間に呼ぶ光と粒（刃の影 ghostBlade は読みやすさなので残す）、当たりの音、体の閃き（rimT）
  for (const k of Object.keys(fx)) if (typeof fx[k] === 'function' && !['update', 'held', 'clear', 'ghostBlade', 'setRes', 'trailTick', 'bladeGlint'].includes(k) && !/^(set|get|stat)/.test(k)) gate(fx, k, 'hit');
  if (R.audio) { const s0 = R.audio.sfx; if (typeof s0 === 'function') R.audio.sfx = function (n, oo) { if (!F.hit && SFX_HIT.has(n)) { cnt('hit:sfx:' + n); return; } return s0.call(this, n, oo); }; gate(R.audio, 'duck', 'hit'); }
  // 受けた側の芝居（react）
  const wrapPlay = (c, set) => { if (!c || c._feelPlay || typeof c.play !== 'function') return; c._feelPlay = true; const p0 = c.play; c.play = function (n, oo) { if (!F.react && set.has(n) && (imp() || n === 'stagger_cut' || n === 'k_struck' || n === 'k_arch' || c === hero)) { cnt('react:' + n); return; } return p0.call(this, n, oo); }; };
  wrapPlay(hero, H_REACT);
  // カメラ（shake・fov）：一蹴り・揺れは出来事の外（着地など）でも手応えなので常に外す。前後の一蹴り（lurch）は早すぎ／遅すぎの読みなので残す
  gate(cam, 'kick', 'shake', true); gate(cam, 'shakeBy', 'shake', true); gate(cam, 'fovPunch', 'fov', true);
  { const s0 = cam.shot; if (typeof s0 === 'function') cam.shot = function (kind) { if (F.fov && F.shake) return s0.call(this, kind); s0.call(this, kind); const SH = cam.sh; if (!SH) return; if (!F.fov) { SH.k = null; cnt('fov:shot'); } if (!F.shake) { SH.rollV = 0; SH.roll = 0; cnt('shake:roll'); } }; }
  // 画面（screen）：露出の跳ね・白飛び・翳り・色抜け・光芒・とどめの静けさ。衝撃波（post.shock）は fx.onShock を包む
  for (const k of ['impact', 'kick', 'shade', 'rays', 'sat']) gate(feFace, k, 'screen');
  { const q0 = feFace.quiet; if (typeof q0 === 'function') feFace.quiet = function (v) { if (!F.screen && v > 0) { cnt('screen:quiet'); return; } return q0.call(this, v); }; }
  if (typeof fx.onShock === 'function') { const s0 = fx.onShock; fx.onShock = function (...a) { if (!F.screen) { cnt('screen:shock'); return; } return s0.apply(this, a); }; }
  // 出来事の間（ctx）：模擬の 'k' を配る間だけ、その種類を覚える。体の閃き（rimT・desatT）は hit を外した時、配った後に元へ戻す
  { const e0 = R.bus.emit; R.bus.emit = function (e, d) { if (e !== 'k' || !d) return e0.call(this, e, d);
    const prev = st.ctx; st.ctx = d.type; const cs = chars(), rim = cs.map((c) => [c, c.rimT, c.desatT]); for (const c of cs) wrapPlay(c, E_REACT);
    try { return e0.call(this, e, d); } finally { st.ctx = prev; if (!F.hit && IMPACT.has(d.type)) for (const [c, r, ds] of rim) { if (c.rimT !== r) { c.rimT = r; cnt('hit:rim'); } if (c.desatT !== ds && d.type !== 'fightStart') c.desatT = ds; } } }; }
  // 接点の光は姿勢を解いた後に出す（present の PR.after）：積んだ時の ctx を持たせる
  if (present && present.after) { const a = present.after, p0 = a.push; a.push = function (...fs) { const c = st.ctx; return p0.apply(a, fs.map((f) => () => { const pr = st.ctx; st.ctx = c; try { f(); } finally { st.ctx = pr; } })); }; }
  // とどめ（刃が抜けた後の光・倒れの光）と、弾けた板の技：毎コマの present.update の中なので、その間を 'kill' と見なす／板の技を消す
  if (present && present.update) { const u0 = present.update; present.update = function (rdt) { for (const c of chars()) wrapPlay(c, E_REACT);
    const k = present.kill, pr = st.ctx; if (k) st.ctx = 'kill'; try { return u0.call(this, rdt); } finally { st.ctx = pr; if (!F.react && present.trick) { present.trick = null; cnt('react:trick'); } } }; }
  if (F.clash) installClash(o, F, st);
  console.info('[feel]', F.label, JSON.stringify({ stop: F.stop, hit: F.hit, react: F.react, shake: F.shake, screen: F.screen, fov: F.fov, clash: F.clash }));
  return F;
}

// ───────── 第 2 段の試作（?feel=4、docs/101 §7）：刃と刃が当たったコマに返す層。人物の姿勢・動きは変えない ─────────
// 強さの順（弾き < 一拍）に層の量を増やす。hold＝画の止め（秒、fx.js の HOLD。今は全て 0.05）、jh／je＝主人公／相手の震え（m）、ph／pe＝押される量（m）、
// wh／we＝白く光る強さとコマ数、cam＝カメラの一蹴り（m）、roll（度）
const CLASH = {
  parry: { hold: 0.05, jh: 0.010, je: 0.012, ph: 0.02, pe: 0.03, wh: [0.35, 1], we: [0.45, 1], cam: 0.06, roll: 1.2 },
  perfect: { hold: 0.10, jh: 0.008, je: 0.030, ph: 0.01, pe: 0.07, wh: [0.5, 2], we: [0.9, 3], cam: 0.11, roll: 2.4 },
  eblock: { hold: 0.04, jh: 0.014, je: 0.008, ph: 0.03, pe: 0.015, wh: [0.4, 1], we: [0.3, 1], cam: 0.05, roll: 1.0 },
  deflected: { hold: 0.08, jh: 0.028, je: 0.008, ph: 0.06, pe: 0.01, wh: [0.8, 2], we: [0.3, 1], cam: 0.09, roll: 2.0 },
};
function installClash(o, F, st) {
  const { R, fx, hero, present, camera, getEnemy, THREE } = o; if (!THREE || !camera || !getEnemy || !present) return;
  const V = () => new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4();
  const act = [], undo = [];   // act：走っている当たり、undo：前のコマで足した物（次の present.update の前に引く）
  st.clash = act; F.clashN = () => act.length;
  const e0 = R.bus.emit; R.bus.emit = function (ev, d) {
    const c = ev === 'k' && d ? CLASH[d.type] : null;
    try { return e0.call(this, ev, d); } finally {
      if (c) { const e = getEnemy(); if (e && e.root.visible) { const a = hero.root.getWorldPosition(V()), b = e.root.getWorldPosition(V()), dir = b.sub(a).setY(0); if (dir.lengthSq() < 1e-6) dir.set(1, 0, 0); dir.normalize();
        act.push({ t: 0, n: 0, c, e, dir, sg: Math.random() < 0.5 ? -1 : 1 }); st.n['clash:' + d.type] = (st.n['clash:' + d.type] || 0) + 1; } } } };
  const shift = (obj, vW) => { const p = obj.parent; if (!p) { const lv = vW.clone(); obj.position.add(lv); undo.push(() => obj.position.sub(lv)); return; } p.updateWorldMatrix(true, false); M.copy(p.matrixWorld).invert(); const s = Math.abs(p.getWorldScale(V()).x) || 1; const lv = vW.clone().transformDirection(M).multiplyScalar(vW.length() / s); obj.position.add(lv); undo.push(() => obj.position.sub(lv)); };
  const white = (c, k) => { const u = c.own && c.own.uFlash; if (!u) return; const old = u.value.clone(); u.value.setRGB(Math.max(old.r, k), Math.max(old.g, k), Math.max(old.b, k)); undo.push(() => u.value.copy(old)); };
  const u0 = present.update; present.update = function (rdt) {
    while (undo.length) undo.pop()();
    const r = u0.call(this, rdt);
    if (present.kill || present.down) { act.length = 0; return r; }
    let camV = null, camRoll = 0;
    for (let i = act.length - 1; i >= 0; i--) { const A = act[i], c = A.c, e = A.e; A.n++; const t = A.t; A.t += rdt;
      if (t > 0.4 || e.disposed || !e.root.visible) { act.splice(i, 1); continue; }
      if (A.n === 1) fx.holdT = Math.max(fx.holdT || 0, c.hold);   // 画の止め（火花・街・カメラの寄せ）の長さを強さで変える。火花は present の PR.after で出る（このコマの u0 の中）ので、その後で延ばす
      // 震え：止めの間＋2 コマ、コマごとに向きを返す（当たりの向きへ）。押される：0 コマで最大、0.2 秒で戻る（姿勢は変えず、人物ごと少しずれる）
      const shk = t < c.hold + 2 / 60 ? (A.n % 2 ? 1 : -1) * (1 - t / (c.hold + 3 / 60)) : 0, push = Math.exp(-t / 0.07);
      shift(hero.root, A.dir.clone().multiplyScalar(-(c.jh * shk + c.ph * push)));
      shift(e.root, A.dir.clone().multiplyScalar(c.je * shk + c.pe * push));
      // 白く光る：当たったコマから wh[1]／we[1] コマ
      if (A.n <= c.wh[1]) white(hero, c.wh[0]); if (A.n <= c.we[1]) white(e, c.we[0]);
      // カメラ：当たりの向きへ一蹴り。当たったコマに最大、4 コマで約半分（止めの中でも動く）
      const ck = Math.exp(-t / 0.08);
      camV = (camV || V()).addScaledVector(A.dir, c.cam * ck).addScaledVector(UP, -0.3 * c.cam * ck); camRoll += c.roll * 0.0174533 * A.sg * ck * (shk || 1); }
    if (camV) { shift(camera, camV); if (camRoll) { const qr = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), camRoll); camera.quaternion.multiply(qr); const qi = qr.clone().invert(); undo.push(() => camera.quaternion.multiply(qi)); } }
    return r; };
}
