// revive.js：命 ＋1 の起き上がりの見せ方（RV、docs/153。オーナー 2026-12-12「少し暗くなってタッチしたら独自の概念で復活する感じ」）。
//   流れは combat.js（revive → rvWait → rvTouch → reviveRise → reviveUp）。ここは画だけ。言葉は出さない。
//   概念「刃が凪を斬る」（統括 2026-12-12 に決定）：倒れると主人公の周りの世界が凪ぐ（揺れ物・舞う粒が空中で止まり、街は暗く色が抜ける）。
//   止まった中で刃だけが生き、刃文に光が脈打つ（触れる合図）。触れると光が切先へ走り、止まった世界が刃の高さで上下に食い違って斬れ（post.slice）、
//   止まっていた物が一斉に流れ出して、主人公は起きる。神器刀は、斬る線の色と jfx の属性の層（雷・炎・風）で差を付ける。放射状の直線の束は使わない。
//   描く物：光の帯 1 枚（待ちの間だけ）と触れる合図の点（DOM 1 つ）。ほかは fx.js・post.js・jfx.js・swords.js の今ある物を借りる。音は足さない（docs/111。?rvsnd=1 で曲を下げるだけ）
//   ?rv=0 では何もしない（combat.js も前の作り）
import * as THREE from 'three';
import { ATTR } from './jfx.js';

export function makeRevive(o) {
  const { R, fx, post, U, FE, hero, ride, cam, camera } = o, Q = R.query, jfx = () => o.jfx && o.jfx();
  const ON = !(Q && Q.get('rv') === '0'), DIM = !(Q && Q.get('rvdim') === '0');
  const V = () => new THREE.Vector3(), lp = (w) => ride.worldToLocal(w.clone());
  // ── 光の帯（1 枚・待ちと起き上がりの間だけ見える）：刃に沿う光。点の列を画面に向いた帯にする。加算・奥行きを見ない（体の陰でも合図が見える）
  const NQ = 64, RB = (() => { const g = new THREE.BufferGeometry(), pos = new Float32Array(NQ * 4 * 3), uv = new Float32Array(NQ * 4 * 2), al = new Float32Array(NQ * 4), idx = [];
    for (let i = 0; i < NQ; i++) { const b = i * 4; idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aA', new THREE.BufferAttribute(al, 1)); g.setIndex(idx);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uCol: { value: new THREE.Color(1, 1, 1) }, uCol2: { value: new THREE.Color(1, 1, 1) }, uRun: { value: -9 } },
      vertexShader: 'attribute float aA; varying vec2 vU; varying float vA; void main(){ vU = uv; vA = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 uCol, uCol2; uniform float uRun; varying vec2 vU; varying float vA; void main(){ float c = 1.0 - abs(vU.y); float core = pow(c, 6.0), halo = pow(c, 2.0) * 0.45; float run = exp(-pow((vU.x - uRun) * 9.0, 2.0)); vec3 col = mix(uCol, uCol2, run) * (core + halo) * (vA + 1.6 * run * vA); gl_FragColor = vec4(col, 1.0); }' });
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 30; mesh.visible = false; ride.add(mesh); return { g, m, mesh, n: 0 }; })();
  const _e = new THREE.Vector3(), _d = new THREE.Vector3(), _s = new THREE.Vector3();
  // pts：乗り物の座標の点の列、w：幅（m）、a：明るさ（点ごとの関数 or 数）。u は帯の長さに沿って 0→1
  const strip = (pts, w, a) => { const P = RB.g.attributes.position.array, T = RB.g.attributes.uv.array, A = RB.g.attributes.aA.array; camera.updateMatrixWorld(); _e.setFromMatrixPosition(camera.matrixWorld); ride.worldToLocal(_e);
    for (let i = 0; i < pts.length - 1 && RB.n < NQ; i++) { const p0 = pts[i], p1 = pts[i + 1], q = RB.n++; _d.subVectors(p1, p0); _s.subVectors(p0, _e).cross(_d).normalize().multiplyScalar(w);
      const u0 = i / (pts.length - 1), u1 = (i + 1) / (pts.length - 1), a0 = typeof a === 'function' ? a(u0) : a, a1 = typeof a === 'function' ? a(u1) : a, b = q * 4;
      const V4 = [[p0, -1, u0, a0], [p0, 1, u0, a0], [p1, -1, u1, a1], [p1, 1, u1, a1]];
      for (let k = 0; k < 4; k++) { const [p, sg, u, aa] = V4[k]; P[(b + k) * 3] = p.x + _s.x * sg; P[(b + k) * 3 + 1] = p.y + _s.y * sg; P[(b + k) * 3 + 2] = p.z + _s.z * sg; T[(b + k) * 2] = u; T[(b + k) * 2 + 1] = sg; A[b + k] = aa; } } };
  const stripBegin = () => { RB.n = 0; }, stripEnd = () => { const n = RB.n; RB.g.setDrawRange(0, n * 6); RB.mesh.visible = n > 0; RB.g.attributes.position.needsUpdate = true; RB.g.attributes.uv.needsUpdate = true; RB.g.attributes.aA.needsUpdate = true; };
  const bladePts = (n) => { const b = blade(), g = lp(b.g), t = lp(b.t), out = []; for (let i = 0; i <= n; i++) out.push(g.clone().lerp(t, i / n)); return out; };
  const st = { ph: '', t: 0, dim: 0, beat: -1, expo0: 1, attr: '', auto: false, cue: null, n: 0, down: false, later: null, cam: null };
  const COLA = '#eaf2ff', COLB = '#fff3d2', ATC = { thunder: '#bfe0ff', fire: '#ffb070', wind: '#d8ffe8' };   // 刃の光（白）と斬る線（国宝刀は白金、神器刀は属性の色。jfx の色に合わせる）
  const blade = () => { const g = hero.grip(V()), t = hero.tip(V()); return { g, t, m: g.clone().lerp(t, 0.55) }; };
  const fwd = () => { const f = new THREE.Vector3(0, 0, -1).applyQuaternion(hero.root.getWorldQuaternion(new THREE.Quaternion())); f.y = 0; return f.normalize(); };
  // ── 触れる合図の点（画の下 82%、親指の来る所）：白い点が静かに息をし、外へ輪が 1 つ広がる。0.9 秒たっても触れない時だけ。文字は出さない
  const mkCue = () => { if (st.cue || typeof document === 'undefined') return; const el = document.createElement('div'); el.className = 'kz-rvcue'; el.setAttribute('aria-hidden', 'true');
    el.style.cssText = 'position:fixed;left:50%;top:82%;width:0;height:0;pointer-events:none;z-index:6;opacity:0;transition:opacity .35s';
    el.innerHTML = '<i style="position:absolute;left:-7px;top:-7px;width:14px;height:14px;border-radius:50%;background:#fff;box-shadow:0 0 14px 4px rgba(255,255,255,.55)"></i><b style="position:absolute;left:-7px;top:-7px;width:14px;height:14px;border-radius:50%;border:1.5px solid rgba(255,255,255,.9)"></b>';
    document.body.appendChild(el); st.cue = el; };
  const cueTick = () => { const el = st.cue; if (!el) return; const show = st.ph === 'wait' && st.t > 0.9; el.style.opacity = show ? '1' : '0'; if (!show) return;
    const u = ((st.t - 0.9) % 1.1) / 1.1, i = el.firstChild, b = el.lastChild, s = 1 + 3.2 * u, br = 1 - 0.25 * Math.sin(Math.PI * Math.min(1, u * 2));
    i.style.transform = 'scale(' + br.toFixed(3) + ')'; b.style.transform = 'scale(' + s.toFixed(3) + ')'; b.style.opacity = (1 - u).toFixed(3); };
  // ── 凪いだ空気：主人公の周りに、砂と葉が宙に浮いたまま漂う（fx の粒は止めの間も 0.4 倍で動くので、ゆっくり漂う。fx.holdT で止めるとカメラの寄せも止まるので使わない）
  const still = () => { const c = hero.root.getWorldPosition(V()); for (let i = 0; i < 26; i++) { const a = Math.random() * Math.PI * 2, r = 0.8 + Math.random() * 2.2, p = c.clone(); p.x += Math.cos(a) * r; p.z += Math.sin(a) * r; p.y += 0.2 + Math.random() * 1.8;
      if (i % 2 && fx.petals) fx.petals(lp(p), 1, 0.05); else fx.motes(lp(p), 1, '#e8e4da', 0.05); } };
  // ── 段の切り替え
  const go = (ph) => { st.ph = ph; st.t = 0; st.beat = -1; };
  const start = () => { st.n++; st.expo0 = U.uWorldExpo.value || 1; const id = R.swords && R.swords.eqId ? R.swords.eqId() : ''; st.attr = ATTR[id] || ''; st.down = false; st.tc = 0; go('fall');
    if (FE.flowDip) FE.flowDip(0.03, 60, 0.6);   // 街の流れも止める（待ちが明けるまで）
    R.bus.emit('nagi', { depth: 2 });   // 揺れ物（幟・洗濯物・草・雨）が空中で止まる＝この世界の「凪」（docs/93 §5.3）
    if (Q && Q.get('rvsnd') === '1' && R.audio && R.audio.duck) R.audio.duck(0.35, 4); mkCue(); push(); };
  // カメラ：今の置き場のまま、視線を主人公（胸と刃の間）へ向け、画角を 1.6 秒かけて 12 度狭める（望遠の寄り。前へ出ると手前の相手が主人公を隠した）。
  //   斬れる瞬間は寄りのまま、満ちて走り出す瞬間（reviveUp）に遊びの画へ切り替える。cam.js の寄せの画（cine）の口を借りる（cam.js は変えない）
  const push = () => { if (!cam || (cam.cine && (cam.cine.close || cam.cine.vista)) || !cam.bo || (Q && Q.get('rvcam') === '0')) return; const a = cam.bo.slice(), ez = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
    st.cam = cam.cine = { t: 0, idx: -1, free: true, rv: true, shots: [{ dur: 1e9, pos: a.slice(0, 3), look: a.slice(3, 6), fov: a[6], track: (u, tt, sh) => { const c = ride.worldToLocal(hero.chest(V()).lerp(blade().m, 0.35)), hp = [c.x, c.y, -c.z], k = ez(st.tc / 1.6);   /* 寄せの画の時計は遊びの時間で進む（待つ間は止まる）ので、実時間の st.tc で寄せる */
      sh.pos = [0, 1, 2].map((i) => a[i] + (hp[i] - a[i]) * 0.06 * k); sh.look = [0, 1, 2].map((i) => a[i + 3] + (hp[i] - a[i + 3]) * k); sh.fov = a[6] - 12 * k; } }] }; cam.init = true; };
  const unpush = () => { if (cam && st.cam && cam.cine === st.cam) { cam.cine = null; cam.init = false; } st.cam = null; };
  // 触れた：刃文の光が鍔元から切先へ走り（0.18 秒）、刃の高さで止まった世界が上下に食い違って斬れ、止まっていた物が一斉に流れ出す
  const touch = (ev) => { if (st.ph !== 'wait' && st.ph !== 'fall') return; st.auto = !!(ev && ev.auto); go('rise'); if (R.swords && R.swords.hamHold) R.swords.hamHold(1, -0.2);
    st.later = [0.18, () => { const c = blade(), side = new THREE.Vector3().crossVectors(fwd(), new THREE.Vector3(0, 1, 0)).normalize(), col = ATC[st.attr] || COLB;
      const a = c.m.clone().addScaledVector(side, -6), z = c.m.clone().addScaledVector(side, 6);
      if (post.slice) post.slice(a, z, 0.06, 14, 0.55);   // 画面ごと刃の高さで上下に食い違う（上下が逆向きへ約 23px＝幅 390 の 6%）。14 コマかけて戻る。線から離れた所は色を少し落とす
      if (fx.slash) fx.slash(c.m, 9, 0.1, 0.36, 1.2, 0.2, col, COLA);
      fx.lightAt(c.m, col, 1.2, 0.5);
      R.bus.emit('nagi:end', { why: 'cut', dir: fwd() }); R.bus.emit('wind:gust', { lead: 0 });   // 揺れ物が刃の向きへ一気に流れる（凪返しと同じ口、docs/93 §10）
      fx.streak(lp(c.m.clone().addScaledVector(side, -1.5)), side.clone().multiplyScalar(6).add(fwd().multiplyScalar(2)), '#f4f6fa', 18, 1.4, 0.55);   // 流れ出した空気（線の向きに沿う細い筋。放射にしない）
      if (fx.petals) fx.petals(lp(c.m), 10, 0.9);
      st.cutLine = [lp(a.clone().lerp(z, 0.25)), lp(a.clone().lerp(z, 0.75))];   // 炎の刀：斬る線そのものが燃える（下の帯）
      if (st.attr === 'fire') for (let i = 0; i < 24; i++) fx.motes(lp(a.clone().lerp(z, 0.3 + 0.4 * Math.random())), 1, Math.random() < 0.5 ? '#ff9040' : '#ffd080', 0.06);   // 火の粉が線から昇る（放射にしない）
      const J = jfx(); if (J && J.kill && st.attr && st.attr !== 'fire') { const aw = c.m.clone().sub(camera.getWorldPosition(V())); aw.y = 0; aw.normalize().multiplyScalar(1.1); J.kill(st.attr, lp(a.clone().lerp(z, 0.3).add(aw)), lp(a.clone().lerp(z, 0.7).add(aw))); }   // 主人公の奥（カメラと逆の側）へ 1.1m ずらす。炎（jfx の炎の壁）は奥行きを見ずに主人公を覆った（隠れ 0.7）ので使わず、線そのものを燃やす   // 神器刀：斬る線に沿って属性の層（雷の枝・炎の壁・風の砂と葉。jfx.js のとどめと同じ層、音は jfx の旗のまま鳴らさない）
    }]; };
  const end = () => { unpush(); RB.mesh.visible = false; if (!st.ph) return; st.ph = ''; st.dim = 0; U.uWorldExpo.value = st.expo0; if (R.swords && R.swords.hamHold) R.swords.hamHold(0); if (st.cue) st.cue.style.opacity = '0'; };
  if (ON) { R.bus.on('k', (ev) => { if (!ev) return; const t = ev.type;
      if (t === 'revive' && ev.wait) start();
      else if (t === 'rvWait') { if (st.ph === 'fall') go('wait'); }
      else if (t === 'rvTouch') touch(ev);
      else if (t === 'reviveUp') { unpush(); if (st.ph) go('up'); }   // 斬れる瞬間は寄りのまま（主人公ごと世界が斬れる画）。満ちて走り出す時に遊びの画へ
      else if (t === 'fightStart' || t === 'defeat') end(); });
    for (const e of ['title', 'duel:start']) R.bus.on(e, () => end()); }   // 待ちの途中でタイトル・次の戦いへ移っても、沈みと寄せを残さない
  // ── 毎コマ（present.update の後。post の値に重ねる）
  const update = (rdt) => { if (!st.ph) { if (RB.mesh.visible) RB.mesh.visible = false; return; } st.t += rdt; st.tc += rdt; const t = st.t;
    if (st.later && st.ph === 'rise' && t >= st.later[0]) { const f = st.later[1]; st.later = null; f(); }
    if (st.ph === 'fall' && !st.down && t >= 0.16) { st.down = true; hero.play('k_rv_down', { dur: 0.22, loop: true }); if (fx.clear) fx.clear(); still(); }   // 斬られの火花（放射の線）は止めて残さず消す   // 斬られの決めの後、膝が落ちて沈みかけた姿で止まる。周りの粒も止める
    // 沈み：倒れる 0.6 秒で 0→1、待つ間 1、斬れた瞬間（0.18 秒）から 0.12 秒で戻る
    const d0 = st.ph === 'fall' ? Math.min(1, t / 0.6) : st.ph === 'wait' ? 1 : st.ph === 'rise' ? (t < 0.18 ? 1 : Math.max(0, 1 - (t - 0.18) / 0.12)) : 0;
    st.dim = DIM ? d0 : 0; const d = st.dim * st.dim * (3 - 2 * st.dim);
    U.uWorldExpo.value = st.expo0 * (1 - 0.62 * d); U.uWorldSat.value = Math.min(U.uWorldSat.value, 1 - 0.85 * d); post.comp.uShade.value = Math.max(post.comp.uShade.value, 0.3 * d);   // 世界（街と路面）だけ暗く色を抜き、画全体も少し沈める。人物は色を残す
    const waiting = st.ph === 'wait' || st.ph === 'fall', k = st.ph === 'fall' ? Math.min(1, t / 0.6) * 0.5 : 1, bt = (t % 1.1) / 1.1, beat = Math.floor(t / 1.1);
    const pulse = waiting ? Math.exp(-bt * 4) * k * (st.ph === 'wait' ? Math.min(1.3, 0.85 + t * 0.1) : 1) : 0;   // 拍は 1.1 秒（息より少し速い）。待ちが長いほど少し強く
    if (waiting) hero.rimT = Math.max(hero.rimT || 0, 0.55 + 0.35 * pulse);   // 止まった世界で主人公の縁だけ灯す（寄りで見える髪の房の隙間の暗い筋を、縁の光で埋める。筋は髪の作りの物で、沈みの処理ではない＝?rvdim=0 でも同じ）
    stripBegin(); const M = RB.m.uniforms; M.uCol.value.set(COLA); M.uCol2.value.set(ATC[st.attr] || COLB);
    if (waiting) { M.uRun.value = -0.2 + 1.5 * Math.min(1, bt / 0.55); strip(bladePts(10), 0.035 + 0.03 * pulse, 0.35 + 0.9 * pulse); if (R.swords && R.swords.hamHold) R.swords.hamHold(Math.min(1, 0.35 + 0.65 * pulse), M.uRun.value); fx.lightAt(blade().m, COLA, 0.6 * pulse, 0.12); }
    else if (st.ph === 'rise' && t < 0.8) { const u = Math.min(1, t / 0.18); M.uRun.value = -0.2 + 1.4 * u; if (t < 0.5) strip(bladePts(10), 0.06, t < 0.18 ? 1.3 : Math.max(0, 1.3 * (1 - (t - 0.18) / 0.3)));
      if (st.attr === 'fire' && st.cutLine && t > 0.18) { const L0 = st.cutLine[0], L1 = st.cutLine[1], pts = []; for (let i = 0; i <= 12; i++) pts.push(L0.clone().lerp(L1, i / 12)); M.uCol.value.set('#ff7a30'); strip(pts, 0.05, (q) => Math.sin(Math.PI * q) * 1.4 * Math.max(0, 1 - (t - 0.18) / 0.6)); } if (R.swords && R.swords.hamHold) R.swords.hamHold(1, M.uRun.value); }
    else if (R.swords && R.swords.hamHold) R.swords.hamHold(0);
    stripEnd(); st.beat = beat;
    if (st.ph === 'up' && t > 0.2) end();
    cueTick(); };
  return { update, on: ON, st, end };
}
