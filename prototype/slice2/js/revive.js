// revive.js：命 ＋1 の起き上がりの見せ方（RV、docs/149。オーナー 2026-12-12「少し暗くなってタッチしたら独自の概念で復活する感じ」）。
//   流れは combat.js（revive → rvWait → rvTouch → reviveRise → reviveUp）。ここは画だけ：世界が沈む・触れる合図・起き上がりの画。言葉は出さない。
//   案（?rvk=）：1＝刃が凪を斬る（既定の候補）／2＝追い風／3＝焼き直し。統括が選ぶまで 3 つとも置く。?rv=0 では何もしない（combat.js も前の作り）。
//   描く物：触れる合図の点（DOM 1 つ）のほかは、fx.js・post.js・swords.js の今ある物を借りる（描く回数を増やさない）。音は足さない（docs/111 の約束。?rvsnd=1 で曲を下げるだけ）
import * as THREE from 'three';
import { ATTR } from './jfx.js';

export function makeRevive(o) {
  const { R, fx, post, U, FE, hero, ride, cam, camera } = o, Q = R.query;
  const ON = !(Q && Q.get('rv') === '0'), KIND = Q && Q.get('rvk') ? +Q.get('rvk') : 1;
  const V = () => new THREE.Vector3(), lp = (w) => ride.worldToLocal(w.clone());
  // ── 光の帯（1 枚・待ちと起き上がりの間だけ見える）：刃に沿う光（案 1・3）、主人公を巻く風の筋（案 2）。点の列を画面に向いた帯にする。加算・奥行きを見ない（体の陰でも合図が見える）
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
  // st：ph＝'' | fall | wait | rise | up。t＝その段に入ってからの実時間。dim＝世界の沈み（0〜1）
  const st = { ph: '', t: 0, dim: 0, beat: -1, expo0: 1, attr: '', auto: false, cue: null, cueK: 0, n: 0 };
  const C = { // 色：1＝白金の刃の光、2＝風の白、3＝鋼の熱（国宝刀の炉の色 #fff3d2 の手前の橙）
    1: { a: '#eaf2ff', b: '#fff3d2' }, 2: { a: '#f4f8ff', b: '#cfe6ff' }, 3: { a: '#ff5a14', b: '#fff0c8' } }[KIND] || { a: '#eaf2ff', b: '#fff3d2' };
  const ATC = { thunder: '#cfe6ff', fire: '#ffb070', wind: '#e6fff4' };
  const blade = () => { const g = hero.grip(V()), t = hero.tip(V()); return { g, t, m: g.clone().lerp(t, 0.55) }; };
  const fwd = () => { const f = new THREE.Vector3(0, 0, -1).applyQuaternion(hero.root.getWorldQuaternion(new THREE.Quaternion())); f.y = 0; return f.normalize(); };
  // ── 触れる合図の点（画の下の中ほど、親指の来る所）：白い点が静かに息をし、外へ輪が 1 つ広がる。2 案目と 3 案目は色だけ変える。文字は出さない
  const mkCue = () => { if (st.cue || typeof document === 'undefined') return; const el = document.createElement('div'); el.className = 'kz-rvcue'; el.setAttribute('aria-hidden', 'true');
    el.style.cssText = 'position:fixed;left:50%;top:82%;width:0;height:0;pointer-events:none;z-index:6;opacity:0;transition:opacity .35s';
    el.innerHTML = '<i style="position:absolute;left:-7px;top:-7px;width:14px;height:14px;border-radius:50%;background:#fff;box-shadow:0 0 14px 4px rgba(255,255,255,.55)"></i><b style="position:absolute;left:-7px;top:-7px;width:14px;height:14px;border-radius:50%;border:1.5px solid rgba(255,255,255,.9)"></b>';
    document.body.appendChild(el); st.cue = el; };
  const cueTick = () => { const el = st.cue; if (!el) return; const show = st.ph === 'wait' && st.t > 0.9; el.style.opacity = show ? '1' : '0'; if (!show) return;
    const u = ((st.t - 0.9) % 1.1) / 1.1, i = el.firstChild, b = el.lastChild, s = 1 + 3.2 * u, br = 1 - 0.25 * Math.sin(Math.PI * Math.min(1, u * 2));
    i.style.transform = 'scale(' + br.toFixed(3) + ')'; b.style.transform = 'scale(' + s.toFixed(3) + ')'; b.style.opacity = (1 - u).toFixed(3); };
  // ── 段の切り替え
  const go = (ph) => { st.ph = ph; st.t = 0; st.beat = -1; };
  const start = () => { if (!ON) return; st.n++; st.expo0 = U.uWorldExpo.value || 1; const id = R.swords && R.swords.eqId ? R.swords.eqId() : ''; st.attr = ATTR[id] || ''; go('fall');
    if (FE.flowDip) FE.flowDip(0.03, 60, 0.6);   // 街の流れも止める（待ちが明けるまで）
    R.bus.emit('nagi', { depth: 2 });   // 揺れ物（幟・洗濯物・草・雨）が空中で止まる＝この世界の「凪」（docs/93 §5.3）。マフラーと合羽は主人公側
    if (Q && Q.get('rvsnd') === '1' && R.audio && R.audio.duck) R.audio.duck(0.35, 4); mkCue(); push(); };
  // カメラ：今の置き場のまま、視線を主人公の胸へ向け、画角を 2.5 秒かけて 16 度狭める（望遠の寄り。前へ出ると手前の相手が主人公を隠した）。起き上がり（reviveRise）で今の遊びの画へ戻す。cam.js の寄せの画（cine）の口を借りる（cam.js は変えない）
  const push = () => { if (!cam || cam.cine || !cam.bo || (Q && Q.get('rvcam') === '0')) return; const a = cam.bo.slice(), ez = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
    st.cam = cam.cine = { t: 0, idx: -1, free: true, rv: true, shots: [{ dur: 1e9, pos: a.slice(0, 3), look: a.slice(3, 6), fov: a[6], track: (u, tt, sh) => { const c = ride.worldToLocal(hero.chest(V()).lerp(blade().m, 0.35)), hp = [c.x, c.y, -c.z], k = ez(tt / 2.5);
      sh.pos = [0, 1, 2].map((i) => a[i] + (hp[i] - a[i]) * 0.06 * k); sh.look = [0, 1, 2].map((i) => a[i + 3] + (hp[i] - a[i + 3]) * k); sh.fov = a[6] - 12 * k; } }] }; cam.init = true; };
  const unpush = () => { if (cam && st.cam && cam.cine === st.cam) { cam.cine = null; cam.init = false; } st.cam = null; };
  const touch = (ev) => { if (!ON || (st.ph !== 'wait' && st.ph !== 'fall')) return; st.auto = !!(ev && ev.auto); go('rise'); const b = blade();
    if (KIND === 1) { // 刃が凪を斬る：刃文の光が鍔元から切先へ走り（0.18 秒）、刃の高さで画面ごと横に斬れて、止まっていた風が刃の向きへ一気に流れる
      if (R.swords && R.swords.hamHold) R.swords.hamHold(1, -0.2);
      st.later = [0.18, () => { const c = blade(), side = new THREE.Vector3().crossVectors(fwd(), new THREE.Vector3(0, 1, 0)).normalize(), col = ATC[st.attr] || C.b;
        const a = c.m.clone().addScaledVector(side, -6), z = c.m.clone().addScaledVector(side, 6);
        if (post.slice) post.slice(a, z, 0.022, 10, 0.5);   // 画面ごと、刃の高さで横に斬れて、ずれて戻る（とどめの「画面を斬る」と同じ口）
        if (fx.slash) fx.slash(c.m, 9, 0.1, 0.36, 1.2, 0.2, col, C.a);
        fx.lightAt(c.m, col, 1.2, 0.5); R.bus.emit('nagi:end', { why: 'cut', dir: fwd() }); R.bus.emit('wind:gust', { lead: 0 });
        if (st.attr === 'thunder') fx.burst(c.m, { n: 46, power: 3.2, ramp: 'ice', axis: side });
        else if (st.attr === 'fire') fx.burst(c.m, { n: 56, power: 2.6, ramp: 'hot', axis: side });
        else if (st.attr === 'wind') fx.streak(lp(c.m), side.clone().multiplyScalar(7), ATC.wind, 26, 1.6, 0.5);
      }];
    } else if (KIND === 2) { // 追い風：背から一陣の風。止まっていた物が全部前へ流れ、主人公は風に押されて板の上へ立つ
      const f = fwd(), back = hero.chest(V()).addScaledVector(f, -1.2);
      fx.streak(lp(back), f.clone().multiplyScalar(10), C.a, 90, 2.2, 0.6); fx.streak(lp(back.clone().addScaledVector(f, 1.5)), f.clone().multiplyScalar(12), C.b, 50, 3, 0.5); if (fx.petals) fx.petals(lp(back), 24, 1.0);
      R.bus.emit('nagi:end', { why: 'cut', dir: f }); R.bus.emit('wind:gust', { lead: 0 });
      if (st.attr === 'thunder') fx.burst(back, { n: 30, power: 2.4, ramp: 'ice', axis: f }); else if (st.attr === 'fire') fx.burst(back, { n: 40, power: 2.2, ramp: 'hot', axis: f });
    } else { // 焼き直し：熱を持った刃に水を打つ（焼き入れ）。白い湯気と火の粉が散り、刃の銘（菱）が砕ける＝この刀の命を一つ使った
      fx.burst(b.m, { n: 140, power: 4, ramp: 'hot', axis: new THREE.Vector3(0, 1, 0) }); if (fx.flash) fx.flash(lp(b.m), C.b, 0.6, 0.8);
      fx.motes(lp(b.m), 60, '#ffffff', 0.7); if (fx.shards) fx.shards(b.g, b.t, 0, 10, 1);
      if (post.shock) post.shock(b.m, 0.7); fx.lightAt(b.m, C.b, 1.4, 0.45);
      R.bus.emit('nagi:end', {});
      if (st.attr === 'thunder') fx.burst(b.m, { n: 30, power: 3, ramp: 'ice' }); }
  };
  if (ON) R.bus.on('k', (ev) => { if (!ev) return; const t = ev.type;
    if (t === 'revive' && ev.wait) start();
    else if (t === 'rvWait') { if (st.ph === 'fall') go('wait'); }
    else if (t === 'rvTouch') touch(ev);
    else if (t === 'reviveRise') unpush();
    else if (t === 'reviveUp') { if (st.ph) go('up'); }
    else if (t === 'fightStart' || t === 'defeat') end(); });
  if (ON) for (const e of ['title', 'duel:start']) R.bus.on(e, () => end());   // 待ちの途中でタイトル・次の戦いへ移っても、沈みと寄せを残さない
  const end = () => { unpush(); RB.mesh.visible = false; if (!st.ph) return; st.ph = ''; st.dim = 0; U.uWorldExpo.value = st.expo0; if (R.swords && R.swords.hamHold) R.swords.hamHold(0); if (st.cue) st.cue.style.opacity = '0'; };
  // ── 毎コマ（present.update の後。post の値に重ねる）
  const update = (rdt) => { if (!st.ph) { if (RB.mesh.visible) { RB.mesh.visible = false; } return; } st.t += rdt; const t = st.t;
    if (st.later && st.ph === 'rise' && t >= st.later[0]) { const f = st.later[1]; st.later = null; f(); }
    // 沈み：倒れる 0.5 秒で 0→1、待つ間 1、触れたら案 1 は斬れた瞬間（0.18 秒）に一気に、2・3 は 0.45 秒で戻る
    const target = st.ph === 'fall' ? Math.min(1, t / 0.5) : st.ph === 'wait' ? 1 : st.ph === 'rise' ? (KIND === 1 ? (t < 0.18 ? 1 : Math.max(0, 1 - (t - 0.18) / 0.12)) : Math.max(0, 1 - t / 0.45)) : 0;
    st.dim = target; const d = st.dim * st.dim * (3 - 2 * st.dim);
    U.uWorldExpo.value = st.expo0 * (1 - 0.62 * d); U.uWorldSat.value = Math.min(U.uWorldSat.value, 1 - 0.85 * d); post.comp.uShade.value = Math.max(post.comp.uShade.value, 0.3 * d);   // 世界（街と路面）だけ暗く色を抜き、画全体も少し沈める。人物は色を残す
    const waiting = st.ph === 'wait' || st.ph === 'fall', k = st.ph === 'fall' ? Math.min(1, t / 0.5) * 0.5 : 1, bt = (t % 1.1) / 1.1, beat = Math.floor(t / 1.1);
    const pulse = waiting ? Math.exp(-bt * 4) * k * (st.ph === 'wait' ? Math.min(1.3, 0.85 + t * 0.1) : 1) : 0;   // 拍は 1.1 秒（息より少し速い）。待ちが長いほど少し強く
    stripBegin(); const M = RB.m.uniforms;
    if (KIND === 1) { // 刃が凪を斬る：止まった世界で刃だけが生きている。刃文に沿って光が鍔元から切先へ脈打つ（触れる合図）。触れると光が切先へ走り、斬れる
      M.uCol.value.set(C.a); M.uCol2.value.set(ATC[st.attr] || C.b);
      if (waiting) { M.uRun.value = -0.2 + 1.5 * Math.min(1, bt / 0.55); strip(bladePts(10), 0.035 + 0.03 * pulse, 0.35 + 0.9 * pulse); if (R.swords && R.swords.hamHold) R.swords.hamHold(Math.min(1, 0.35 + 0.65 * pulse), M.uRun.value); fx.lightAt(blade().m, C.a, 0.6 * pulse, 0.12); }
      else if (st.ph === 'rise' && t < 0.5) { const u = Math.min(1, t / 0.18); M.uRun.value = -0.2 + 1.4 * u; strip(bladePts(10), 0.06, t < 0.18 ? 1.3 : Math.max(0, 1.3 * (1 - (t - 0.18) / 0.3))); if (R.swords && R.swords.hamHold) R.swords.hamHold(1, M.uRun.value); }
      else if (R.swords && R.swords.hamHold) R.swords.hamHold(0); }
    else if (KIND === 2) { // 追い風：止まった世界に、主人公の周りだけ風が巻いて集まる（白い 2 本の筋の渦）。触れると渦がほどけて背から前へ吹き抜ける
      M.uCol.value.set(C.a); M.uCol2.value.set(C.b); M.uRun.value = -9; const c = lp(hero.chest(V())), base = lp(hero.root.getWorldPosition(V())), f = ride.worldToLocal(hero.chest(V()).add(fwd())).sub(c).normalize();
      const out = st.ph === 'rise' || st.ph === 'up' ? Math.min(1, t / 0.4) : 0; if (out < 1) for (let h = 0; h < 2; h++) { const pts = [];
        for (let i = 0; i <= 20; i++) { const u = i / 20, a = (waiting ? t * 2.6 : 2.6 * 3) + h * Math.PI + u * 5.2, r = (0.6 + 0.25 * Math.min(1, t / 3)) * (1 + 2.5 * out) * (0.7 + 0.3 * u);
          const p = new THREE.Vector3(c.x + Math.cos(a) * r, base.y + 0.15 + 1.5 * u + (waiting ? 0.08 * Math.sin(t * 3 + u * 6) : 0), c.z + Math.sin(a) * r); p.addScaledVector(f, 4 * out * out); pts.push(p); }
        strip(pts, 0.028 + 0.02 * pulse, (u) => Math.sin(Math.PI * u) * (waiting ? 0.45 + 0.8 * pulse : 1.2 * (1 - out))); } }
    else { // 焼き直し：刃が炉の中の鋼の色に灼け、拍ごとに鞴（ふいご）のように明るむ。火の粉が昇る。触れると水を打ったように白く弾け、銘（菱）が砕ける
      M.uCol.value.set(C.a); M.uCol2.value.set('#ffb040'); const b = blade();
      if (waiting) { M.uRun.value = 0.5; strip(bladePts(10), 0.05 + 0.04 * pulse, (u) => (0.5 + 0.9 * pulse) * (0.6 + 0.4 * Math.sin(Math.PI * u))); fx.lightAt(b.m, C.a, 0.9 * (0.4 + 0.6 * pulse), 0.12);
        if (Math.random() < 0.6) fx.motes(lp(b.g.clone().lerp(b.t, Math.random())), 1, Math.random() < 0.5 ? C.a : '#ffd080', 0.05); }
      else if (st.ph === 'rise' && t < 0.35) { M.uCol.value.set('#ffffff'); M.uRun.value = 0.5; strip(bladePts(10), 0.09 * (1 - t / 0.35) + 0.02, 1.6 * (1 - t / 0.35)); } }
    stripEnd(); st.beat = beat;
    if (st.ph === 'rise' && KIND !== 1 && t > 0.5 && R.swords && R.swords.hamHold) R.swords.hamHold(0);
    if (st.ph === 'up' && t > 0.2) end();
    cueTick(); };
  return { update, on: ON, kind: KIND, st, end };
}
