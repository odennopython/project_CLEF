// 神器刀の属性の層（docs/132 §23、JF）。オーナー 2026-12-10「神器刀は特別なエフェクトが欲しい。雷がばちばちなる、炎がでる、風を多く纏い貫くような剣筋がでる」
//   神器刀を装備している時だけ、主人公の振り・弾き・とどめに属性の層を足す。叢雲（murakumo）＝風、布都御魂（yata）＝雷、迦具土（yasakani）＝炎。
//   約束：まとわりつかない（出て消えるまで短く鋭く）。纏うのは刃だけ（体には纏わせない）。十字のきらり・同心の輪・均一な粒の撒き散らしは使わない。とどめは一段大きく。
//   描く物は 1 枚（画面で幅を持つ線分のインスタンス 1,024 本＝三角形 2,048）。火の粉・砂・葉は fx2 の粒（put）を借りる。音は WebAudio の合成（外の素材なし）。
//   ?jfx=0 で切る。
import * as THREE from 'three';

export const ATTR = { murakumo: 'wind', yata: 'thunder', yasakani: 'fire' };
export const jfxOn = () => { try { return window.RIDE.query.get('jfx') !== '0'; } catch (e) { return true; } };

export function makeJfx(o) {
  const { group, ride, hero, put } = o, rnd = (a, b) => a + Math.random() * (b - a);
  // ───── 線分のインスタンス（1 枚）─────
  const NS = 1024, gS = new THREE.InstancedBufferGeometry();
  gS.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); gS.setIndex([0, 1, 2, 0, 2, 3]);
  const mk = () => { const a = new THREE.InstancedBufferAttribute(new Float32Array(NS * 4), 4); a.setUsage(THREE.DynamicDrawUsage); return a; };
  const aA = mk(), aB = mk(), aV = mk(), aC = mk(); for (let i = 0; i < NS; i++) aA.array[i * 4 + 3] = -99;
  gS.setAttribute('aA', aA); gS.setAttribute('aB', aB); gS.setAttribute('aV', aV); gS.setAttribute('aC', aC); gS.instanceCount = NS;
  const ATT = [aA, aB, aV, aC];
  const mS = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uRes: { value: new THREE.Vector2(390, 844) }, uDpr: { value: 1 }, uG: { value: 1 } }, transparent: true, depthWrite: false, depthTest: true,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,   // 前掛けの重ね：a＝0 は足す光（雷・風）、a＞0 は後ろを覆う（炎。§27）
    vertexShader: `attribute vec4 aA, aB, aV, aC; uniform float uT, uDpr; uniform vec2 uRes; varying float vS, vI, vK, vX, vF; varying vec3 vCol;
      float h(float x){ return fract(sin(x * 91.37) * 43758.5453); }
      void main(){ float age = uT - aA.w, life = aB.w, u = age / life; if (age < 0.0 || u >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        float ty = aV.w, x = position.x; vec3 vel = aV.xyz; vec3 A = aA.xyz + vel * age, B = aB.xyz + vel * age;
        if (ty > 1.5) { A.y += 0.9 * age * age; B.y += 1.6 * age * age; B = mix(A, B, 1.0 + 0.8 * u); }   // 炎：上へ巻き上がりながら伸びて燃え尽きる
        vec4 ca = projectionMatrix * modelViewMatrix * vec4(A, 1.0), cb = projectionMatrix * modelViewMatrix * vec4(B, 1.0); if (ca.w < 0.05 || cb.w < 0.05) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        vec2 sa = ca.xy / ca.w * uRes, sb = cb.xy / cb.w * uRes, d = sb - sa; float L = length(d); vec2 n = L > 1e-3 ? vec2(-d.y, d.x) / L : vec2(0.0, 1.0);
        float w = aC.w * uDpr; if (ty > 1.5) w *= 0.4 * (1.0 - 0.4 * u);   // 炎の形（涙）は面の側で作る（線分は長さの向きに 2 点しか無い）;
        vec4 c = mix(ca, cb, x); vec2 dd = n * position.y * (w * 1.5 + 1.0 * uDpr) + (x - 0.5) * 2.0 * normalize(d + vec2(1e-5)) * (w * 0.15); c.xy += dd / uRes * c.w; c.z -= 0.02 * c.w; gl_Position = c;
        vS = position.y; vK = ty; vCol = aC.rgb; vX = x; vF = floor(age * 24.0) + aA.w * 131.0;   // 炎の揺らぎ：2〜3 コマで形が変わる
        if (ty > 0.5 && ty < 1.5) { float f = h(floor(age * 40.0) + aA.w * 977.0); vI = (1.0 - u) * (f > 0.35 ? 1.0 : 0.12); }   // 雷：2〜3 コマずつ明滅
        else if (ty > 1.5) vI = pow(1.0 - u, 1.1);
        else vI = pow(1.0 - u, 1.6);
        if (ty > 1.5) { vec3 c0 = vec3(1.0, 0.74, 0.28), c1 = vec3(1.0, 0.36, 0.04), c2 = vec3(0.34, 0.11, 0.02); /* 青を抜く（明るい所で桃・紫に寄らない）。終わりは赤でなく焦げ茶（明るい空に足すと赤は桃に見えた。§27） */ vCol = aC.rgb * (u < 0.3 ? mix(c0, c1, u / 0.3) : mix(c1, c2, (u - 0.3) / 0.7)); } }`,
    fragmentShader: `uniform float uG; varying float vS, vI, vK, vX, vF; varying vec3 vCol; float h2(float x){ return fract(sin(x * 57.31) * 43758.5453); } void main(){ float a = abs(vS) * 3.0; float core = exp(-a * a * 2.2), glow = exp(-a * 1.1) * 0.35;
      float wob = 0.7 + 0.6 * h2(vF + floor(vX * 5.0) * 7.0), pf = pow(max(1.0 - vX, 0.0), 0.8) * smoothstep(0.0, 0.3, vX) * 1.7 * mix(1.0, wob, smoothstep(0.2, 0.7, vX)) + 0.02, r = abs(vS) / pf;   // 先の側ほど形が揺らぐ   // 炎：根元が丸く膨らみ、先が尖る涙の形。縁は柔らかく（棒に見せない）
      if (vK > 1.5) { float tip = smoothstep(0.35, 1.0, vX), root = exp(-r * r * 9.0) * smoothstep(0.55, 0.05, vX);   // 根元の明るい芯／先は暗い赤から煙へ
        vec3 cc = mix(vCol, vec3(0.28, 0.1, 0.02) * max(vCol.r, 0.3), tip) + vec3(1.0, 0.8, 0.45) * root * 0.9 * vI;
        float sh = exp(-r * r * 2.5) * vI; gl_FragColor = vec4(cc * sh * pow(1.0 - tip, 1.6) * uG, sh * mix(0.75, 0.35, tip)); return; }   /* 先は煙へ：足す光をほぼ 0 に（足す光では暗くできないので、先は見えなくする） */
      float k = core * 1.3 + glow; gl_FragColor = vec4(vCol * k * vI * uG, 0.0); }`,
  });
  const mesh = new THREE.Mesh(gS, mS); mesh.frustumCulled = false; mesh.renderOrder = 22; mesh.visible = false; group.add(mesh);
  let sI = 0, lo = NS, hi = -1, clock = 0, lastSpawn = -9;
  const seg = (ax, ay, az, bx, by, bz, t0, life, vx, vy, vz, ty, r, g, b, w) => { const i = sI++ % NS, k = i * 4;
    aA.array[k] = ax; aA.array[k + 1] = ay; aA.array[k + 2] = az; aA.array[k + 3] = t0; aB.array[k] = bx; aB.array[k + 1] = by; aB.array[k + 2] = bz; aB.array[k + 3] = life;
    aV.array[k] = vx; aV.array[k + 1] = vy; aV.array[k + 2] = vz; aV.array[k + 3] = ty; aC.array[k] = r; aC.array[k + 1] = g; aC.array[k + 2] = b; aC.array[k + 3] = w;
    lo = Math.min(lo, i); hi = Math.max(hi, i); lastSpawn = Math.max(lastSpawn, t0 + life); mesh.visible = true; };
  // ───── 稲妻：中点をずらして折り、ときどき枝を出す（再帰。数だけを使い、物は作らない）─────
  const BC = [0.5, 0.75, 2.2];   // 青白（白い弾き・琥珀の主人公と分ける）
  const bolt = (ax, ay, az, bx, by, bz, disp, depth, t0, life, w, k, br) => {
    if (depth <= 0) { seg(ax, ay, az, bx, by, bz, t0, life, 0, 0, 0, 1, BC[0] * k, BC[1] * k, BC[2] * k, w); return; }
    let dx = bx - ax, dy = by - ay, dz = bz - az; const L = Math.hypot(dx, dy, dz) || 1; dx /= L; dy /= L; dz /= L;
    let px = Math.random() - 0.5, py = Math.random() - 0.5, pz = Math.random() - 0.5; const dp = px * dx + py * dy + pz * dz; px -= dp * dx; py -= dp * dy; pz -= dp * dz;
    const pl = Math.hypot(px, py, pz) || 1, s = disp * (Math.random() * 2 - 1) / pl, mx = (ax + bx) / 2 + px * s, my = (ay + by) / 2 + py * s, mz = (az + bz) / 2 + pz * s;
    bolt(ax, ay, az, mx, my, mz, disp * 0.55, depth - 1, t0, life, w, k, br); bolt(mx, my, mz, bx, by, bz, disp * 0.55, depth - 1, t0, life, w, k, br);
    if (br > 0 && depth >= 2 && Math.random() < br) { const bl = L * rnd(0.3, 0.55); bolt(mx, my, mz, mx + (dx + px / pl * 0.9) * bl, my + (dy + py / pl * 0.9) * bl, mz + (dz + pz / pl * 0.9) * bl, disp * 0.5, depth - 2, t0, life * 0.8, w * 0.6, k * 0.7, 0); } };
  // ───── 炎の舌：刃の点から後ろ・上へ噴いて、伸びながら燃え尽きる ─────
  const tongue = (px, py, pz, dx, dy, dz, len, sp, life, w, k, t0) => seg(px, py, pz, px + dx * len, py + dy * len, pz + dz * len, t0, life, dx * sp, dy * sp + 0.6, dz * sp, 2, k, k, k, w);
  // ───── 風の筋：始めから先へまっすぐ。細い螺旋が線に巻きつき、前へ抜ける（先へ行くほど遅れて出る＝走る）─────
  const WC = [0.55, 1.0, 0.82];   // 淡い青緑（白い弾き・琥珀・雷の青と分ける）
  const gust = (ax, ay, az, dx, dy, dz, len, rad, turns, t0, life, w, k, nl, nh) => {
    let ux = -dz, uy = 0, uz = dx; let ul = Math.hypot(ux, uy, uz); if (ul < 1e-3) { ux = 1; uz = 0; ul = 1; } ux /= ul; uz /= ul; const vx = dy * uz - dz * uy, vy = dz * ux - dx * uz, vz = dx * uy - dy * ux;
    const spd = 32;   // 風の頭の速さ m/s
    for (let i = 0; i < nl; i++) { const s0 = i / nl, s1 = (i + 1) / nl, tt = t0 + s0 * len / spd;
      seg(ax + dx * len * s0, ay + dy * len * s0, az + dz * len * s0, ax + dx * len * s1, ay + dy * len * s1, az + dz * len * s1, tt, life, dx * 1.2, dy * 1.2, dz * 1.2, 0, WC[0] * k, WC[1] * k, WC[2] * k, w);
      if (i % 2 === 0) seg(ax + dx * len * s0, ay + dy * len * s0, az + dz * len * s0, ax + dx * len * (s0 + 2 / nl), ay + dy * len * (s0 + 2 / nl), az + dz * len * (s0 + 2 / nl), tt, life * 1.2, dx * 2, dy * 2, dz * 2, 0, WC[0] * k * 0.12, WC[1] * k * 0.12, WC[2] * k * 0.12, w * 3); }   // 圧の帯（太く淡い）
    for (let hh = 0; hh < 2; hh++) for (let i = 0; i < nh; i++) { const s0 = i / nh, s1 = (i + 1) / nh, ph = hh * Math.PI, a0 = ph + s0 * turns * 6.2832, a1 = ph + s1 * turns * 6.2832, r0 = rad * (1 - 0.7 * s0), r1 = rad * (1 - 0.7 * s1), tt = t0 + s0 * len / spd;
      seg(ax + dx * len * s0 + (ux * Math.cos(a0) + vx * Math.sin(a0)) * r0, ay + dy * len * s0 + (uy * Math.cos(a0) + vy * Math.sin(a0)) * r0, az + dz * len * s0 + (uz * Math.cos(a0) + vz * Math.sin(a0)) * r0,
        ax + dx * len * s1 + (ux * Math.cos(a1) + vx * Math.sin(a1)) * r1, ay + dy * len * s1 + (uy * Math.cos(a1) + vy * Math.sin(a1)) * r1, az + dz * len * s1 + (uz * Math.cos(a1) + vz * Math.sin(a1)) * r1,
        tt, life * 0.85, dx * 2.0, dy * 2.0, dz * 2.0, 0, WC[0] * k * 0.7, WC[1] * k * 0.7, WC[2] * k * 0.7, w * 0.6); } };
  // 砂と葉：路面の上を、風の向きへ吹き飛ぶ（粒は fx2 の put を借りる）。葉は大きさを負で渡す＝fx2 が露光の尾を引かない（尾があると近くの速い葉が緑の長い線に見えた。統括 2026-12-11）
  const _q = new THREE.Vector3();
  const debris = (x, y, z, dx, dz, n, sp) => { for (let i = 0; i < n; i++) { const leaf = Math.random() < 0.45, s = sp * rnd(0.5, 1.2); _q.set(x + rnd(-0.4, 0.4), y + rnd(0.02, 0.15), z + rnd(-0.4, 0.4));
    if (leaf) put(_q, dx * s + rnd(-0.6, 0.6), rnd(1.0, 2.4), dz * s + rnd(-0.6, 0.6), rnd(0.5, 0.8), 0.9, 1.1, 0.3, -rnd(0.024, 0.034)); else put(_q, dx * s + rnd(-0.4, 0.4), rnd(0.4, 1.4), dz * s + rnd(-0.4, 0.4), rnd(0.35, 0.6), 0.9, 0.78, 0.55, rnd(0.005, 0.009)); } };
  const embers = (x, y, z, n, sp) => { for (let i = 0; i < n; i++) { _q.set(x + rnd(-0.1, 0.1), y + rnd(-0.1, 0.1), z + rnd(-0.1, 0.1)); const hot = rnd(0.7, 1.3);
    put(_q, rnd(-1, 1) * sp, rnd(0.8, 2.6) * sp * 0.6, rnd(-1, 1) * sp, rnd(0.45, 0.9), 1.7 * hot, 0.42 * hot, 0.05 * hot, rnd(0.005, 0.009)); } };   // 紅〜橙（黄色の火花と色で分ける）

  // ───── 風の形（統括の差し戻し 2026-12-10：螺旋は「蛇」に見えるので使わない）─────
  const basis = (dx, dy, dz) => { let ux = -dz, uz = dx; let ul = Math.hypot(ux, uz); if (ul < 1e-3) { ux = 1; uz = 0; ul = 1; } ux /= ul; uz /= ul; return [ux, 0, uz, dy * uz, dz * ux - dx * uz, -dy * ux]; };
  // 平行な細い直線の筋（切先の前へ一瞬で抜ける）。先へ行くほど遅れて出る＝走る
  const streaks = (ax, ay, az, dx, dy, dz, n, len, gap, t0, life, w, k) => { const B = basis(dx, dy, dz), NSG = 5, spd = 45;
    for (let i = 0; i < n; i++) { const o1 = (i - (n - 1) / 2) * gap, o2 = rnd(-0.5, 0.5) * gap, sx = ax + B[0] * o1 + B[3] * o2 + dx * rnd(0, 0.25), sy = ay + B[1] * o1 + B[4] * o2 + dy * rnd(0, 0.25), sz = az + B[2] * o1 + B[5] * o2 + dz * rnd(0, 0.25), L = len * rnd(0.7, 1.1), ww = w * rnd(0.7, 1.2);
      for (let j = 0; j < NSG; j++) { const s0 = j / NSG, s1 = (j + 1) / NSG, pw = Math.pow(Math.sin(Math.PI * (j + 0.5) / NSG), 0.6);
        seg(sx + dx * L * s0, sy + dy * L * s0, sz + dz * L * s0, sx + dx * L * s1, sy + dy * L * s1, sz + dz * L * s1, t0 + s0 * L / spd, life, dx * 3, dy * 3, dz * 3, 0, WC[0] * k, WC[1] * k, WC[2] * k, ww * pw); } } };
  // 風の刃：接点から横へ真っ直ぐ飛ぶ三日月（両端が針）
  const blade3 = (x, y, z, sx, sy, sz, R0, t0, life, w, k, tilt) => { const px = -sz * Math.sin(tilt), py = Math.cos(tilt), pz = sx * Math.sin(tilt), NB = 12, sp = 10;
    for (let j = 0; j < NB; j++) { const a0 = -1.0 + 2.0 * j / NB, a1 = -1.0 + 2.0 * (j + 1) / NB, pw = Math.pow(Math.sin(Math.PI * (j + 0.5) / NB), 0.8);
      seg(x + (sx * Math.cos(a0) + px * Math.sin(a0)) * R0, y + (sy * Math.cos(a0) + py * Math.sin(a0)) * R0, z + (sz * Math.cos(a0) + pz * Math.sin(a0)) * R0, x + (sx * Math.cos(a1) + px * Math.sin(a1)) * R0, y + (sy * Math.cos(a1) + py * Math.sin(a1)) * R0, z + (sz * Math.cos(a1) + pz * Math.sin(a1)) * R0,
        t0, life, sx * sp, sy * sp, sz * sp, 0, WC[0] * k, WC[1] * k, WC[2] * k, w * pw); } };
  // 風の筒：細い直線の筋が何十本も、外から線へ収束しながら切先の向きへ貫く
  const tube = (a, b, n, k) => { let dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z; const L = Math.hypot(dx, dy, dz) || 1; dx /= L; dy /= L; dz /= L; const B = basis(dx, dy, dz), spd = 40;
    for (let i = 0; i < n; i++) { const th = Math.random() * 6.2832, r0 = rnd(0.3, 0.85), p0 = rnd(-0.3, 0.35) * L, p1 = p0 + rnd(0.45, 0.8) * L, cx = Math.cos(th), sn = Math.sin(th), NSG = 5, w = rnd(1.4, 2.6);
      for (let j = 0; j < NSG; j++) { const s0 = j / NSG, s1 = (j + 1) / NSG, q0 = p0 + (p1 - p0) * s0, q1 = p0 + (p1 - p0) * s1, r_0 = r0 * (1 - 0.92 * s0), r_1 = r0 * (1 - 0.92 * s1);
        seg(a.x + dx * q0 + (B[0] * cx + B[3] * sn) * r_0, a.y + dy * q0 + (B[1] * cx + B[4] * sn) * r_0, a.z + dz * q0 + (B[2] * cx + B[5] * sn) * r_0, a.x + dx * q1 + (B[0] * cx + B[3] * sn) * r_1, a.y + dy * q1 + (B[1] * cx + B[4] * sn) * r_1, a.z + dz * q1 + (B[2] * cx + B[5] * sn) * r_1,
          clock + (q0 + 0.3 * L) / spd, rnd(0.14, 0.22), dx * 4, dy * 4, dz * 4, 0, WC[0] * k, WC[1] * k, WC[2] * k, w); } }
    for (let j = 0; j < 8; j++) { const s0 = j / 8, s1 = (j + 1) / 8; seg(a.x + dx * L * s0, a.y + dy * L * s0, a.z + dz * L * s0, a.x + dx * L * s1, a.y + dy * L * s1, a.z + dz * L * s1, clock + s0 * L / spd, 0.24, 0, 0, 0, 0, 1.0 * k, 1.3 * k, 1.2 * k, 6); } };   // 芯の一本
  // ───── 音（WebAudio の合成。外の素材なし）─────
  let noise = null; const ac = () => { const A = window.RIDE && window.RIDE.audio; return A && A.ctx && A.ctx.state === 'running' ? A : null; };
  const nb = (A) => { if (noise) return noise; const c = A.ctx, n = c.sampleRate; noise = c.createBuffer(1, n, n); const d = noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return noise; };
  const out = (A) => A.sfxBus || A.master;
  const nz = (A, t, dur, f, q, type, lv, a0, sweep) => { const c = A.ctx, s = c.createBufferSource(); s.buffer = nb(A); const fl = c.createBiquadFilter(), g = c.createGain(); fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f[0], t);
    if (sweep) { fl.frequency.exponentialRampToValueAtTime(f[1], t + dur * 0.35); fl.frequency.exponentialRampToValueAtTime(f[2], t + dur); }
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(lv, t + a0); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(out(A)); s.start(t, Math.random() * 0.8, dur + 0.05); };
  const SND = {
    thunder: (lv, dur) => { const A = ac(); if (!A) return; const t = A.ctx.currentTime + 0.005, n = Math.round(8 + 14 * dur);   // ばちばち：高い所の短い弾けを不揃いに重ね、低い唸りを薄く
      for (let i = 0; i < n; i++) nz(A, t + Math.pow(Math.random(), 1.5) * dur, rnd(0.006, 0.02), [rnd(2500, 6000)], 0.7, 'highpass', lv * rnd(0.4, 1.0), 0.001);
      nz(A, t, dur + 0.1, [180, 120, 70], 1.0, 'lowpass', lv * 0.35, 0.01, true); },
    fire: (lv, dur) => { const A = ac(); if (!A) return; const t = A.ctx.currentTime + 0.005;   // ごうっ：低い帯の息が膨らんで落ちる＋ぱちぱち少し
      nz(A, t, dur, [220, 650, 260], 0.9, 'bandpass', lv, dur * 0.25, true); nz(A, t, dur * 0.8, [500, 300, 160], 0.7, 'lowpass', lv * 0.6, 0.03, true);
      for (let i = 0; i < 4; i++) nz(A, t + rnd(0.05, dur), 0.012, [rnd(1500, 3500)], 1.5, 'bandpass', lv * 0.35, 0.001); },
    wind: (lv, dur) => { const A = ac(); if (!A) return; const t = A.ctx.currentTime + 0.005;   // ひゅおっ：細い帯が駆け上がって抜ける
      nz(A, t, dur, [600, 2600, 1100], 7, 'bandpass', lv, dur * 0.3, true); nz(A, t, dur * 0.9, [300, 900, 400], 1.2, 'bandpass', lv * 0.45, dur * 0.25, true); },
  };
  const SW = o.sfx !== false;

  // ───── 状態 ─────
  const J = { on: true, stat: { swing: 0, parry: 0, kill: 0, segs: 0 }, attr: null };
  const _c = new THREE.Vector3(), _g = new THREE.Vector3(), _t = new THREE.Vector3(), _r = new THREE.Vector3(), _d = new THREE.Vector3();
  const act = { on: false, attr: null, until: 0, kind: 'swing', nx: 0, k: 1 }, storm = { on: false, attr: null, until: 0, nx: 0, a: new THREE.Vector3(), b: new THREE.Vector3() };
  const blade = () => { if (!hero || !hero.tip || !hero.grip) return false; hero.grip(_g); hero.tip(_t); ride.worldToLocal(_g); ride.worldToLocal(_t); return true; };
  const ground = () => { if (!hero || !hero.root) return 0; hero.root.getWorldPosition(_r); ride.worldToLocal(_r); return _r.y + 0.02; };
  // 振りの始め（fx2 の trailStart・一閃の追跡から）
  J.swing = (attr, kind, dur) => { if (!attr) return; act.on = true; act.attr = attr; act.kind = kind; act.until = clock + Math.min(0.5, dur) + 0.14; act.nx = 0; act.k = kind === 'kill' ? 1.5 : kind === 'big' ? 1.2 : 1; J.stat.swing++;
    if (SW) SND[attr](attr === 'thunder' ? 0.16 : attr === 'fire' ? 0.3 : 0.26, attr === 'thunder' ? 0.22 : 0.32); };
  // 振りの終わり（fx2 の斬痕が出たコマ）：風は切先の向きへまっすぐ貫く筋
  J.hit = () => { if (act.on) act.until = Math.min(act.until, clock + (act.attr === 'fire' ? 0 : 0.05)); };   // 斬れた：当たりの後は刃の層を早く畳む（相手の体にかぶらない）
  J.swingEnd = (attr, kind) => { if (attr !== 'wind' || !blade()) return; _d.subVectors(_t, _g); const L = _d.length(); if (L < 1e-3) return; _d.multiplyScalar(1 / L); _d.y *= 0.4; _d.normalize();
    const big = kind === 'kill' || kind === 'big'; streaks(_t.x, _t.y, _t.z, _d.x, _d.y, _d.z, big ? 5 : 4, big ? 2.6 : 2.0, 0.07, clock, 0.1, big ? 3.0 : 2.4, big ? 2.6 : 2.2);   // 真っ直ぐで平行な細い筋 3〜5 本、100 ms
    debris(_t.x + _d.x * 1.2, ground(), _t.z + _d.z * 1.2, _d.x, _d.z, big ? 12 : 7, 5); };
  // 弾き（接点 world）と とどめ（線 a→b、ride の座標）
  const _sd = new THREE.Vector3();
  J.parry = (attr, pos, axis, pf, side, wet) => { if (!attr) return; if (side) { ride.worldToLocal(_sd.copy(pos).add(side)); } ride.worldToLocal(_r.copy(pos)); const x = _r.x, y = _r.y, z = _r.z, k = pf ? 1.3 : 1; J.stat.parry++; if (side) _sd.sub(_r).normalize(); else _sd.set(1, 0, 0);
    if (attr === 'thunder') { const n = pf ? 7 : 5; for (let i = 0; i < n; i++) { const a = (i + Math.random() * 0.6) / n * 6.2832, e = rnd(-0.5, 0.6), L = rnd(0.45, 0.85) * k; bolt(x, y, z, x + Math.cos(a) * Math.cos(e) * L, y + Math.sin(e) * L, z + Math.sin(a) * Math.cos(e) * L, 0.12 * L, 3, clock, rnd(0.07, 0.12), 4.0, 2.6 * k, 0.45); }
      const gy = ground(); bolt(x, y, z, x + rnd(-0.2, 0.2), gy, z + rnd(-0.2, 0.2), 0.12, 4, clock, 0.12, 4.0, 2.4 * k, 0.4);   // 地面へ走る
      for (let i = 0; i < 3; i++) { const a = Math.random() * 6.2832, L = rnd(0.8, 1.5) * k; bolt(x, gy, z, x + Math.cos(a) * L, gy, z + Math.sin(a) * L, 0.12 * L, 3, clock + 0.02, rnd(0.09, 0.14), 3.2, 2.0 * k, 0.5); }
      if (SW) SND.thunder(0.5 * k, 0.3); }
    else if (attr === 'fire') { for (let i = 0; i < (pf ? 90 : 70); i++) { const sg = Math.random() < 0.5 ? 1 : -1, sp = rnd(2.5, 7.5); _q.set(x + rnd(-0.06, 0.06), y + rnd(-0.06, 0.06), z + rnd(-0.06, 0.06)); const hot = rnd(0.7, 1.3);   // 鋼の火花の代わり：燃えて縮む紅〜橙の火の粉（二人を結ぶ線の横へ）
        put(_q, (_sd.x * sg + rnd(-0.5, 0.5)) * sp, rnd(-0.2, 1.0) * sp, (_sd.z * sg + rnd(-0.5, 0.5)) * sp, rnd(0.25, 0.55), 1.7 * hot, 0.42 * hot, 0.05 * hot, rnd(0.006, 0.013)); }   /* 明るさの上限を下げて橙に残す（白に飛ばない） */
      const n = pf ? 8 : 6; for (let i = 0; i < n; i++) { const sg = i % 2 ? 1 : -1, dx0 = _sd.x * sg + rnd(-0.35, 0.35), dz0 = _sd.z * sg + rnd(-0.35, 0.35), dy0 = rnd(0.3, 1.1), dl = Math.hypot(dx0, dy0, dz0), dx = dx0 / dl, dy = dy0 / dl, dz = dz0 / dl;   // 二人を結ぶ線の横（刃の流れる側と反対側）と上へ爆ぜる：顔と体にかぶせない
        tongue(x + dx * 0.12, y + dy * 0.12, z + dz * 0.12, dx, dy, dz, rnd(0.22, 0.36) * k, rnd(2.2, 3.6), rnd(0.12, 0.2), rnd(24, 32) * k, (wet ? 0.8 : 1.15) * k, clock); }
      if (SW) SND.fire(0.6 * k, 0.5); }
    else { _d.copy(axis || _d.set(1, 0, 0)); _d.y = 0; if (_d.lengthSq() < 1e-6) _d.set(1, 0, 0); _d.normalize(); const sx = -_d.z, sz = _d.x;   // 風：接点を横に抜ける一陣
      const sg = _sd.x * sx + _sd.z * sz >= 0 ? 1 : -1, bx = sx * sg, bz = sz * sg;   // 風：鋼の火花の代わりに、接点から横へ真っ直ぐ抜ける風の刃 1〜2 枚と、散る砂・葉
      blade3(x, y, z, bx, 0, bz, 0.34 * k, clock, 0.15, 8 * k, (wet ? 2.0 : 2.7) * k, rnd(-0.3, 0.3)); blade3(x, y, z, bx, 0, bz, 0.26 * k, clock + 0.025, 0.13, 6 * k, (wet ? 1.6 : 2.2) * k, rnd(0.35, 0.6)); if (pf || Math.random() < 0.5) blade3(x, y, z, bx, 0, bz, 0.2 * k, clock + 0.05, 0.12, 5 * k, (wet ? 1.3 : 1.8) * k, rnd(-0.6, -0.35));   // 風の刃 2〜3 枚
      for (let i = 0; i < (pf ? 9 : 7); i++) { const a = rnd(-1.1, 1.1) + (Math.random() < 0.25 ? Math.PI : 0), ca = Math.cos(a), sa = Math.sin(a), rx = bx * ca - bz * sa, rz = bx * sa + bz * ca, ry = rnd(-0.25, 0.35), rl = Math.hypot(rx, ry, rz);   // 接点から放射に抜ける短い突風の筋
        streaks(x + rx / rl * 0.12, y + ry / rl * 0.12, z + rz / rl * 0.12, rx / rl, ry / rl, rz / rl, 1, rnd(0.6, 1.1) * k, 0, clock, 0.09, rnd(2.0, 3.2), (wet ? 1.5 : 2.0) * k); }
      for (let i = 0; i < (pf ? 26 : 18); i++) { const leaf = Math.random() < 0.35, sp = rnd(3, 8); _q.set(x + rnd(-0.08, 0.08), y + rnd(-0.08, 0.08), z + rnd(-0.08, 0.08));
        if (leaf) put(_q, bx * sp + rnd(-1, 1), rnd(0.3, 2.0), bz * sp + rnd(-1, 1), rnd(0.5, 0.8), 0.9, 1.1, 0.3, -rnd(0.02, 0.03)); else put(_q, bx * sp + rnd(-1.2, 1.2), rnd(-0.5, 1.5), bz * sp + rnd(-1.2, 1.2), rnd(0.3, 0.55), 1.4, 1.2, 0.85, rnd(0.005, 0.009)); }
      if (SW) SND.wind(0.55 * k, 0.36); } };
  J.kill = (attr, a, b) => { if (!attr) return; storm.on = true; storm.attr = attr; storm.a.copy(a); storm.b.copy(b); storm.until = clock + (attr === 'thunder' ? 0.42 : 0.3); storm.nx = 0; J.stat.kill++;
    if (attr === 'wind') { _d.subVectors(b, a); const L = _d.length(); _d.multiplyScalar(1 / L); tube(a, b, 48, 2.4);   // 風の筒
      debris((a.x + b.x) / 2, ground(), (a.z + b.z) / 2, _d.x, _d.z, 30, 7); }
    if (attr === 'fire') storm.until = clock + 0.45;
    if (SW) SND[attr](attr === 'thunder' ? 0.8 : 0.75, attr === 'thunder' ? 0.55 : 0.6); };

  J.update = (dt) => { clock += dt;
    if (act.on) { if (clock > act.until) act.on = false; else if (clock >= act.nx && blade()) { const at = act.attr, k = act.k;
      if (at === 'thunder') { const o2 = 0.03;   // 刃に沿う枝分かれの稲妻：2〜4 コマずつ明滅
        bolt(_g.x + rnd(-o2, o2), _g.y + rnd(-o2, o2), _g.z + rnd(-o2, o2), _t.x + rnd(-o2, o2) * 3, _t.y + rnd(-o2, o2) * 3, _t.z + rnd(-o2, o2) * 3, 0.09, 4, clock, rnd(0.035, 0.07), 4.5, 2.6 * k, 0.6); act.nx = clock + rnd(0.03, 0.06); }
      else if (at === 'fire') {   // 刃から炎が短く噴いて燃え尽きる（刃の進む向きの後ろ・上へ）
        const en = o.getEnemy && o.getEnemy(); if (en && en.chest && en.root && en.root.visible) { en.chest(_c); ride.worldToLocal(_c); } else if (hero.chest) { hero.chest(_c); ride.worldToLocal(_c); } else _c.copy(_g);
        for (let i = 0; i < 2; i++) { const s = rnd(0.55, 1.0); _r.lerpVectors(_g, _t, s); _d.subVectors(_r, _c); _d.y = 0; _d.normalize(); _d.y = rnd(1.0, 1.8); _d.x += rnd(-0.25, 0.25); _d.z += rnd(-0.25, 0.25); _d.normalize();   // 刃の背の側（敵と反対）の上へ噴く
          tongue(_r.x, _r.y, _r.z, _d.x, _d.y, _d.z, rnd(0.13, 0.2) * k, rnd(1.0, 1.8), rnd(0.06, 0.09), rnd(20, 26) * k, (o.wet && o.wet() ? 0.6 : 0.9) * k, clock); }
        if (Math.random() < 0.3) embers(_t.x, _t.y, _t.z, 1, 0.8); act.nx = clock + 0.016; }
      else act.nx = clock + 9; } }   // 風：振りの間は刃に何も巻かない（振り抜きの筋だけ）
    if (storm.on) { if (clock > storm.until) storm.on = false; else if (clock >= storm.nx) { const a = storm.a, b = storm.b;
      if (storm.attr === 'thunder') { bolt(a.x, a.y, a.z, b.x, b.y, b.z, 0.3, 6, clock, rnd(0.05, 0.09), 8.0, 3.0, 0.5); /* 一閃の線に沿う太い雷 */ const s = rnd(0.3, 0.7), gy = ground(); _r.lerpVectors(a, b, s); bolt(_r.x, _r.y + 3.0, _r.z, _r.x, gy, _r.z, 0.3, 5, clock, 0.07, 3.0, 1.6, 0.4); storm.nx = clock + rnd(0.05, 0.08); }
      else if (storm.attr === 'fire') { const fade = 1 - (clock - (storm.until - 0.45)) / 0.45; for (let i = 0; i < 14; i++) { _r.lerpVectors(a, b, (i + Math.random()) / 14); _d.set(rnd(-0.2, 0.2), 1, rnd(-0.2, 0.2)).normalize();   // 炎の壁：一閃の線から上へ噴き、燃え尽きる
          tongue(_r.x, _r.y - 0.15, _r.z, _d.x, _d.y, _d.z, rnd(0.9, 1.6) * (0.5 + 0.5 * fade), rnd(1.8, 3.0), rnd(0.25, 0.4), rnd(90, 130), 1.7 * (0.4 + 0.6 * fade), clock); }
        _r.lerpVectors(a, b, Math.random()); embers(_r.x, _r.y, _r.z, 6, 1.8); storm.nx = clock + 0.03; }
      else storm.on = false; } }
    mS.uniforms.uT.value = clock;
    if (hi >= lo) { for (const at of ATT) { at.clearUpdateRanges(); at.addUpdateRange(lo * 4, (hi - lo + 1) * 4); at.needsUpdate = true; } J.stat.segs += hi - lo + 1; lo = NS; hi = -1; }
    if (mesh.visible && clock > lastSpawn + 0.05 && !act.on && !storm.on) mesh.visible = false; };
  J.setRes = (w, h, dpr) => { mS.uniforms.uRes.value.set(w, h); if (dpr) mS.uniforms.uDpr.value = dpr; };
  J.gain = (g) => { mS.uniforms.uG.value = g; };
  J.clear = () => { act.on = storm.on = false; for (let i = 0; i < NS; i++) aA.array[i * 4 + 3] = -99; aA.needsUpdate = true; aA.clearUpdateRanges(); mesh.visible = false; };
  J.mesh = mesh; J.clock = () => clock;
  return J;
}
