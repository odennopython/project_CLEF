// spark2.js（docs/132 §9）：鋼と鋼の火花。オーナー 2026-12-10「火花も等方的、均質なので、『火花！！』って感じがしない。もっと危なそうに、リアルに」。
//   fx2.js が呼ぶ。?spark=0 で前の火花（fx.js の粒＋fx2 の放射）に戻る。描く回数 1（instancing、加算の板）。毎コマの CPU は熱い粒 1 つの光の位置だけ。
//   柱：(1) 向き＝刃が擦れて滑る向きへ細い円錐（外へ出るのは 1 割強）、回ごとに円錐を揺らす
//       (2) ばらつき＝熱い粒が数個・中が少し・細かい粒が多数。速さと寿命は裾の長い分け方（ほとんど短く、数個だけ遠く長く）
//       (3) 筋の長さ＝速さ×露光（速いほど長い線、遅くなると点）
//       (4) 重さ＝重力の弧。路面に当たると跳ねて 2〜3 本に分かれる（跳ねる時刻は生まれた時に CPU で解く＝子の粒をその時刻から始める）。濡れた路面では跳ねた所が一瞬照り返す
//       (5) 冷める色＝白に近い黄 → 橙 → 暗い赤 → 消える。熱い粒だけ長く白い。弾きは白を長く、斬りは早く橙へ。瞬きのちらつき
//       (6) 危なさ＝数個はカメラの脇をかすめて画の手前を大きな筋で横切る。接点に 1〜2 コマの小さく強い閃き。熱い粒 1 つは飛んだ先を短く照らす（点光源の 2 つ目の口）
import * as THREE from 'three';
import { COL } from './fx.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ADD = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, transparent: true, depthWrite: false };
const CAMSTREAK = (() => { try { return window.RIDE.query.get('camspark') === '1'; } catch (e) { return false; } })();
export const spark2On = () => { try { return window.RIDE.query.get('spark') !== '0'; } catch (e) { return true; } };
// 粒の種類（cls）：0 細かい・1 中・2 熱い・3 カメラへ飛ぶ・4 跳ねた子・5 濡れた路面の照り返し。空気抵抗 k と重力 g
const KG = [[3.2, 9.8], [1.7, 9.8], [0.9, 9.8], [0.8, 9.8], [2.4, 9.8], [0, 0], [0.6, 9.8], [0.05, 9.8]];   /* 7＝跳ねる役（ほぼ空気抵抗なし。弧を読みやすく） */   // 6＝跳ねる粒（路面で何度も跳ねる。オーナー 2026-12-10「ぽんぽんぽんとバウンド」）
// 強さの段：細かい・中・熱い・カメラへの数、速さの基準、円錐の半角（rad）、白の長さ（細かい・中・熱い。寿命の割合）
const TIER = {
  //   第 3 回（ops）：遊ぶ距離で前の放射の半分以下だった → 細かい・中を 1.7 倍、速さの基準を 1.3 倍、裾を長く。熱い粒は数を増やさず明るさと筋で
  parry: { n: [200, 40, 6, 2], sp: 17, cone: 0.4, hold: [0.04, 0.06, 0.12], I: 8.5 },
  perfect: { n: [320, 62, 10, 3], sp: 20, cone: 0.44, hold: [0.05, 0.08, 0.16], I: 9.5 },
  clang: { n: [120, 24, 3, 1], sp: 13, cone: 0.38, hold: [0.03, 0.05, 0.1], I: 7.5 },
  dull: { n: [60, 12, 1, 0], sp: 9, cone: 0.42, hold: [0.02, 0.04, 0.08], I: 6.0 },
  cut: { n: [190, 38, 7, 2], sp: 16, cone: 0.38, hold: [0.02, 0.04, 0.08], I: 7.5 },
  kill: { n: [320, 64, 12, 4], sp: 19, cone: 0.45, hold: [0.05, 0.08, 0.16], I: 9.5 },
};

export function makeSpark2(o) {
  const { group, ride, camera, fx } = o;
  // 体に重なる火花を消す・生まれる所をずらすのは、S7 の主の戦いだけ（統括 2026-12-11：主の杖の間合いと広い裾で、火花の扇が主の体を覆った。他の組の火花は変えない）。?sparkguard=0 で切る
  const GUARD = (() => { try { return window.RIDE.query.get('sparkguard') !== '0'; } catch (e) { return true; } })();
  const s7boss = () => { if (!GUARD) return false; try { const R = window.RIDE, C = R.combat, S0 = C && C.sim && C.sim(), F = C && C.FIGHTS; return !!(R.stages && R.stages.current && R.stages.current.n === 7 && S0 && F && F[S0.ei] && F[S0.ei].boss); } catch (e) { return false; } };
  const _e0 = new THREE.Vector3(), _e1 = new THREE.Vector3(), _o0 = new THREE.Vector3(), _eE = new THREE.Vector4(); let sdO = 7771; const rndO = (a, b) => a + ((sdO = (sdO * 1664525 + 1013904223) >>> 0) / 4294967296) * (b - a);   // ずらしは自前の乱数（Math.random の並びを変えない）
  // 人物の楕円（足元から頭まで。幅は高さの 0.55 倍（袖・裾・得物を含めた見た目の幅））：毎コマ画の NDC で出す。人物が無い・画の外なら切る
  const ellOf = (c, U) => { if (!c || !c.root || !c.root.visible || c.disposed) { U.set(0, 0, 0, 0); return; } c.root.getWorldPosition(_e0); _e1.copy(_e0); _e1.y += 1.75 * (c.s || 1); _e0.project(camera); _e1.project(camera);
    if (_e0.z > 1 || _e1.z > 1) { U.set(0, 0, 0, 0); return; } const ry = Math.abs(_e1.y - _e0.y) / 2, asp = m.uniforms.uRes.value.x / m.uniforms.uRes.value.y; U.set((_e0.x + _e1.x) / 2, (_e0.y + _e1.y) / 2, ry * 0.55 / asp, ry); };
  const NP = 1536, g = new THREE.InstancedBufferGeometry(); g.instanceCount = NP;
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0]), 3)); g.setIndex([0, 1, 2, 1, 3, 2]);
  const iA = new THREE.InstancedBufferAttribute(new Float32Array(NP * 4), 4), iB = new THREE.InstancedBufferAttribute(new Float32Array(NP * 4), 4), iC = new THREE.InstancedBufferAttribute(new Float32Array(NP * 4), 4);
  const ATT = [iA, iB, iC]; for (const a of ATT) a.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < NP; i++) iB.array[i * 4 + 3] = -1;
  g.setAttribute('iA', iA); g.setAttribute('iB', iB); g.setAttribute('iC', iC);
  // iA＝生まれの所・生まれの時刻、iB＝速度・寿命、iC＝(明るさ, 白の長さ, 種類, 太さ m)
  const m = new THREE.ShaderMaterial(Object.assign({ side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uE0: { value: new THREE.Vector4(0, 0, 0, 0) }, uE1: { value: new THREE.Vector4(0, 0, 0, 0) }, uRes: { value: new THREE.Vector2(390, 844) }, uDpr: { value: 1 }, uG: { value: 1 }, uMir: { value: 0 } },
    vertexShader: `attribute vec4 iA, iB, iC; uniform float uT, uDpr, uMir; uniform vec2 uRes; uniform vec4 uE0, uE1; varying vec2 vS; varying float vU, vI, vH, vCls, vSeed, vOv;
      float ell(vec4 e, vec2 n){ return e.z <= 0.0 ? 9.0 : length((n - e.xy) / e.zw); }   // 人物の楕円（画の NDC。中心 xy・半径 zw）からの距離。1 で縁
      vec3 at(float t, float k, float g){ if (k <= 0.0) return iA.xyz; float f = (1.0 - exp(-k * t)) / k; vec3 p = iA.xyz + iB.xyz * f; p.y -= g * (t - f) / k; if (iC.z > 3.5) p.y = max(p.y, 0.02); return p; }   /* 跳ねた子は路面に着いたら転がる（路面の上を滑って遅くなる） */
      void main(){ float t = uT - iA.w, life = iB.w, cls = iC.z; vOv = 1.0; vS = position.xy; vU = 0.0; vI = 0.0; vH = iC.y; vCls = cls; vSeed = fract(iA.w * 91.7 + iA.x * 13.1 + iA.z * 7.3);
        if (life <= 0.0 || t < 0.0 || t > life) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        float k = cls < 0.5 ? 3.2 : cls < 1.5 ? 1.7 : cls < 2.5 ? 0.9 : cls < 3.5 ? 0.8 : cls < 4.5 ? 2.4 : cls < 5.5 ? 0.0 : cls < 6.5 ? 0.6 : 0.05, g = cls < 4.5 || cls > 5.5 ? 9.8 : 0.0;
        if (uMir > 0.5 && cls > 4.5 && cls < 5.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        vec3 p = at(t, k, g); vU = t / life; vI = iC.x;
        if (cls > 4.5 && cls < 5.5) {   // 照り返し・跳ねた瞬間の明るみ：路面に寝た丸い光（画面に向けた円）
          vec4 c = projectionMatrix * modelViewMatrix * vec4(p, 1.0); float w = max(iC.w * uRes.y / max(c.w, 0.05), uDpr * 3.0); c.xy += vec2(position.x, position.y * 2.0 - 1.0) * vec2(w, w * 0.45) / uRes * c.w * 2.0; gl_Position = c; return; }
        float ex = cls > 2.5 && cls < 3.5 ? 0.04 : cls > 1.5 && cls < 2.5 ? 0.042 : cls > 6.5 ? 0.034 : 0.026;   /* 跳ねる役は速さの向きの短い尾（数 cm）＝放物線の形が一瞬で読める */   /* 熱い粒は筋を長く */   // 露光（秒）：筋の長さ＝速さ×露光。遅くなると点へ縮む
        vec3 q = at(max(0.0, t - ex), k, g);
        vec4 gz = vec4(0.0, 0.0, 0.0, 1.0);
        if (uMir > 0.5) { vI *= 0.6 * exp(-max(p.y, 0.0) / 0.45); p.y = -p.y; q.y = -q.y;
          vec3 camL = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz, rd = p - camL; float tt = camL.y / max(camL.y - p.y, 1e-3); gz = projectionMatrix * modelViewMatrix * vec4(camL + rd * tt, 1.0); }   // 映りの深さ＝その画素に見える路面の点（カメラから映った点への線が路面を通る所）の深さ＝手前の人物には隠れる   /* 高い所の粒ほど映りは弱い（濡れた路面のにじみ。人物の脚に重ならない） */   /* 濡れた路面への映り（路面＝y 0 で折り返す。安い偽の映り） */
        vec4 a = projectionMatrix * modelViewMatrix * vec4(q, 1.0), b = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        if (a.w < 0.12 || b.w < 0.12) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }   // カメラの後ろへ抜けたら消す
        vec2 d = (b.xy / b.w - a.xy / a.w) * uRes; float L = length(d);
        if (cls > 2.5 && cls < 3.5 && L > uRes.y * 0.05) { a = mix(b, a, uRes.y * 0.05 / L); d = (b.xy / b.w - a.xy / a.w) * uRes; L = length(d); }   /* カメラの近くで筋が画を横切る長い線にならないよう、画面での長さを高さの 5% まで */ vec2 tn = L > 1e-3 ? d / L : vec2(0.0, 1.0), nn = vec2(-tn.y, tn.x);
        vec4 c = mix(a, b, position.y); float cap = cls > 2.5 && cls < 3.5 ? 0.024 : 0.010, w = clamp(max(iC.w * uRes.y / max(c.w, 0.05), uDpr * (cls < 0.5 ? 1.3 : 1.9)), 0.0, uRes.y * cap) * (uMir > 0.5 ? 1.6 : 1.0);
        c.xy += (nn * position.x * w + tn * (position.y * 2.0 - 1.0) * w * 0.5) / uRes * c.w; if (uMir > 0.5) c.z = (gz.z / gz.w - 2e-4) * c.w; gl_Position = c;
        { vec2 nd = c.xy / max(c.w, 1e-3); vOv = smoothstep(0.72, 1.05, min(ell(uE0, nd), ell(uE1, nd))); } }`,   /* 人物（主人公・相手）の体に重なる所では消す（縁はなめらか）。火花は HDR で明るく、0.04 倍でも隠れ率の 0.12 を越えて体を覆ったままだった。体の後ろを抜けて見える。当たりの一点の手応えは、接点の白い閃き（fx.flash。この粒とは別の物）が担う。体の外の火花はそのまま（docs/142 §25） */
    fragmentShader: `uniform float uG, uT; varying vec2 vS; varying float vU, vI, vH, vCls, vSeed, vOv;
      vec3 heat(float T){ vec3 a = vec3(1.0, 0.80, 0.34), b = vec3(1.0, 0.46, 0.09), c = vec3(0.80, 0.10, 0.02), d = vec3(0.22, 0.02, 0.0);   // 明るい黄 → 橙 → 赤 → 暗い赤 → 消える（オーナー 2026-12-10「赤と黄色の本格的なもの」。白は接点の一瞬だけ）
        return T < 0.3 ? mix(a, b, T / 0.3) : T < 0.72 ? mix(b, c, (T - 0.3) / 0.42) : mix(c, d, (T - 0.72) / 0.28); }
      void main(){ float e = clamp(1.0 - abs(vS.x), 0.0, 1.0), hy = clamp(vS.y, 0.0, 1.0);
        if (vCls > 4.5 && vCls < 5.5) { vec2 q = vec2(vS.x, vS.y * 2.0 - 1.0); float r = dot(q, q); float a = exp(-r * 3.0) * (1.0 - vU) * (1.0 - vU); gl_FragColor = vec4(vec3(1.0, 0.62, 0.3) * a * vI * uG, 0.0); return; }
        float hd = max(vH, 0.0), T0 = vH < 0.0 ? -vH : vCls > 3.5 && vCls < 4.5 ? 0.3 : vCls > 2.5 && vCls < 3.5 ? 0.28 : 0.0, T = clamp(T0 + (vU - hd) / max(1.0 - hd, 0.05) * (1.0 - T0), 0.0, 1.0);   /* 負の vH＝始まりの温度（跳ねる粒は跳ねるたびに冷める） */   // 白の長さ vH の間は白いまま、その後に冷める。跳ねた子は橙から
        float fl = 0.78 + 0.22 * sin(uT * 70.0 + vSeed * 50.0) * sin(uT * 23.0 + vSeed * 17.0);   // 瞬きのちらつき
        float bri = vI * (1.15 - 0.85 * T) * fl * (1.0 - smoothstep(0.82, 1.0, vU));
        gl_FragColor = vec4(heat(T) * bri * e * e * mix(0.25, 1.0, hy) * uG * vOv, 0.0); }`,
  }, ADD));
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 20; mesh.visible = false; group.add(mesh);
  // 濡れた路面の映り（S4・夜だけ。同じ粒を路面で折り返して、暗く太く描く。描く回数 +1）：深さは真下の路面の点の深さにそろえる（路面の下に隠れず、手前の人物には隠れる）
  const mm = m.clone(); mm.uniforms = Object.assign({}, m.uniforms, { uMir: { value: 1 } }); mm.depthTest = true; const mirror = new THREE.Mesh(g, mm); mirror.frustumCulled = false; mirror.renderOrder = 19; mirror.visible = false; group.add(mirror);
  const S = { clock: 0, last: -9, lo: NP, hi: -1, idx: 0, light: null, stat: { n: 0, bursts: 0, kids: 0, glints: 0 } };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const put = (p, v, t0, life, I, hold, cls, w) => { const i = S.idx++ % NP, k = i * 4; iA.array[k] = p.x; iA.array[k + 1] = p.y; iA.array[k + 2] = p.z; iA.array[k + 3] = t0;
    iB.array[k] = v.x; iB.array[k + 1] = v.y; iB.array[k + 2] = v.z; iB.array[k + 3] = life; iC.array[k] = I; iC.array[k + 1] = hold; iC.array[k + 2] = cls; iC.array[k + 3] = w; S.lo = Math.min(S.lo, i); S.hi = Math.max(S.hi, i); S.stat.n++; return i; };
  // 位置と速度（シェーダーと同じ式）。路面に当たる時刻を探す（生まれた時に一度だけ）
  const _p = V(), _v = V(), _o = V(), _w0 = V();
  const posAt = (o0, v0, cls, t, out) => { const [k, gg] = KG[cls]; if (k <= 0) return out.copy(o0); const f = (1 - Math.exp(-k * t)) / k; out.copy(o0).addScaledVector(v0, f); out.y -= gg * (t - f) / k; return out; };
  const velAt = (v0, cls, t, out) => { const [k, gg] = KG[cls]; const e = Math.exp(-k * t); out.copy(v0).multiplyScalar(e); out.y -= gg * (1 - e) / k; return out; };
  const GROUND = 0.02;
  const hitT = (o0, v0, cls, life) => { if (o0.y <= GROUND) return -1; let y0 = o0.y; for (let t = 1 / 45; t < life; t += 1 / 45) { posAt(o0, v0, cls, t, _p); if (_p.y <= GROUND) return t - (1 / 45) * (GROUND - _p.y) / Math.max(1e-4, y0 - _p.y); y0 = _p.y; } return -1; };   // 1/45 秒刻みで探し、間を線で割る（爆ぜるコマの計算を軽く）
  // 1 粒を置く（跳ねるなら、跳ねる時刻で親を終え、子を 2〜3 本その時刻から始める）
  const one = (o0, v0, t0, life, I, hold, cls, w, wet, depth) => {
    const th = cls === 3 ? -1 : hitT(o0, v0, cls, life);
    if (th < 0) return put(o0, v0, t0, life, I, hold, cls, w);
    const pi = put(o0, v0, t0, th, I, hold, cls, w); if (depth > 0) return pi;
    posAt(o0, v0, cls, th, _o); _o.y = GROUND + 0.005; velAt(v0, cls, th, _v); const sp = Math.hypot(_v.x, _v.z), up = Math.abs(_v.y);
    if ((cls === 1 || cls === 2) && Math.random() < 0.1) { bounce(_o, _v, t0 + th, I, w, Math.min(0.55, 0.12 + 0.5 * th / life), wet); return pi; }   // 大きめの粒の 2〜3 割：路面で 2〜3 回跳ねる
    const u = th / life, kids = cls === 0 ? (Math.random() < 0.3 ? 2 : 0) : cls === 2 ? 3 : 2, Ik = I * (1.05 - 0.5 * u);   // 細かい粒は 3 割だけ分かれる。熱い粒は 3 本
    for (let j = 0; j < kids; j++) { const an = Math.atan2(_v.z, _v.x) + rnd(-0.6, 0.6); const s = sp * rnd(0.35, 0.75) + rnd(0.3, 1.2), vy = up * rnd(0.25, 0.55) + rnd(0.2, 1.0);
      _w0.set(Math.cos(an) * s, vy, Math.sin(an) * s); const lf = (cls === 2 ? rnd(0.5, 1.0) : cls === 1 ? rnd(0.3, 0.7) : rnd(0.15, 0.35)) * (1.1 - 0.4 * u); put(_o, _w0, t0 + th, lf, Ik * rnd(0.9, 1.2), 0, 4, w * rnd(0.7, 1.0)); S.stat.kids++; }   // 第 3 回：14 コマ目にも転がって見えるよう、子を長く明るく
    if (wet && cls >= 1 && Math.random() < 0.5) { put(_o, _w0.set(0, 0, 0), t0 + th, 0.08, I * 0.5 * (cls === 2 ? 1.4 : 0.8), 0, 5, cls === 2 ? 0.16 : 0.09); S.stat.glints++; }   // 濡れた路面：跳ねた所が一瞬照り返す
    return pi; };
  // 跳ねる：反発 0.3〜0.45、横は摩擦で 0.6〜0.8 倍。跳ねるたびに小さく明るみ（路面に寝た光）、冷めて赤くなり、最後は転がって消える。跳ねる時刻は生まれた時に解く
  const _bo = V(), _bv = V(), _bz = V();
  const bounce = (o0, v0, tt, I, w, T0, wet) => { _bo.copy(o0); _bv.copy(v0); const nb = Math.random() < 0.5 ? 2 : 3; let T = T0;
    for (let b = 0; b < nb; b++) { const e = rnd(0.3, 0.45); _bv.y = Math.max(Math.abs(_bv.y) * e, rnd(2.4, 3.2) * Math.pow(0.66, b));   /* 遊ぶ距離で跳ねが読める高さ（初めの跳ね 0.3〜0.5 m、跳ねるたびに低く） */ _bv.x *= rnd(0.35, 0.55); _bv.z *= rnd(0.35, 0.55);   /* 横は摩擦で強く落とす（その場で跳ねる） */ _bo.y = GROUND + 0.01;
      put(_bo, _bz.set(0, 0, 0), tt, 0.06, I * (0.9 - 0.2 * b), -T, 5, Math.max(0.035, w * 2.0)); S.stat.glints++;   // 跳ねた瞬間に小さく明るむ
      const h = hitT(_bo, _bv, 6, 2.0); if (h < 0) break; put(_bo, _bv, tt, h, I * (1.3 - 0.2 * b), -T, 6, w * 1.4); S.stat.bounces = (S.stat.bounces || 0) + 1;
      posAt(_bo, _bv, 6, h, _p); velAt(_bv, 6, h, _v); _bo.copy(_p); _bv.copy(_v); tt += h; T = Math.min(0.8, T + 0.16); }
    _bo.y = GROUND + 0.005; _bv.y = 0; _bv.multiplyScalar(0.5); put(_bo, _bv, tt, rnd(0.25, 0.5), I * 0.6, -T, 4, w * 0.9); };   // 最後は転がって消える
  // 跳ねる役（docs/132 §17、ops の跳ねの 2 回目）：1 回の当たりで 3〜6 粒。周りより一回り大きく、黄から橙。人物から 1〜2 m の画の中へ落ち、
  //   1 回目の跳ね返りは 0.3〜0.45 m、2 回目・3 回目は 0.38 倍ずつ低く（1 回目から 3 回目の跳ねまで約 0.8 秒）。跳ねるたびに小さく明るみ、冷めて、最後は転がって消える。量ではなく少数の粒の動きで見せる
  const HOP = { parry: 4, perfect: 6, clang: 3, dull: 0, cut: 4, kill: 6 }, _hp = V(), _hv = V(), _hd = V(), _pv = V(); S.hopAt = V(); S.hopD = V(); S.hopT = -9;
  // 跳ねの音（docs/132 §19）：跳ねる役のうち 2 粒だけ、跳ねるたびに小さく高い金属の「ちっ」（金属の欠片の素材を高く短く）。だんだん小さく、間は物理で詰まっていく。?hopsfx=0 で切る
  const HOPSFX = (() => { try { return window.RIDE.query.get('hopsfx') !== '0'; } catch (e) { return true; } })();
  const SQ = []; for (let i = 0; i < 24; i++) SQ.push({ t: -1, g: 0, r: 1 }); let sqI = 0; S.sndLog = [];
  const sndAt = (t, g, r) => { if (!HOPSFX) return; const q = SQ[sqI++ % SQ.length]; q.t = t; q.g = g; q.r = r; };
  let sfxDef = false; const sfxReady = () => { if (sfxDef) return true; const A = window.RIDE && window.RIDE.audio; if (!A || !A.def) return false; A.def('hop_chi', { f: ['kakera_te_a', 'kakera_te_b', 'kakera_te_c'], lv: 0.22, jit: 0.05, gj: 1.5, nr: 1, cap: 4, pri: 0, L: 'world' }); sfxDef = true; return true; };
  // 跳ねた瞬間の小さな弾け：3〜5 粒の細かい火花を上へ小さく散らす（0.1 秒ほど）。跳ねるたびに数と明るさを落とす
  const pop = (p, tt, I, b, T) => { const n = 5 - b; for (let j = 0; j < n; j++) { const a = Math.random() * 6.2832, h = rnd(0.3, 0.9); put(p, _pv.set(Math.cos(a) * h, rnd(1.2, 2.2) * (1 - 0.2 * b), Math.sin(a) * h), tt, rnd(0.08, 0.12), I * (1.0 - 0.25 * b), -T, 0, rnd(0.006, 0.009)); } };
  const hopper = (lp, ax, t0, I, kind) => { const n = HOP[kind] || 0;
    for (let i = 0; i < n; i++) { _hd.set(ax.x, 0, ax.z); if (_hd.lengthSq() < 1e-4) _hd.set(1, 0, 0); _hd.normalize(); const an = rnd(-0.8, 0.8), cx = Math.cos(an), sx0 = Math.sin(an); _hd.set(_hd.x * cx - _hd.z * sx0, 0, _hd.x * sx0 + _hd.z * cx);
      const dist = rnd(1.0, 2.0), T1 = rnd(0.30, 0.40), w = rnd(0.045, 0.055);   /* 周りより一回り大きい丸い頭 */ _hp.copy(lp); _hv.set(_hd.x * dist / T1, (GROUND - lp.y + 4.9 * T1 * T1) / T1, _hd.z * dist / T1);
      let tt = t0 + rnd(0, 0.03), T = 0.04, h = hitT(_hp, _hv, 7, 1.5); if (h < 0) continue;
      put(_hp, _hv, tt, h, I * 2.2, -T, 7, w); posAt(_hp, _hv, 7, h, _p); _hp.copy(_p); _hp.y = GROUND + 0.01; tt += h; T += 0.1;
      if (i === 0) { S.hopAt.copy(_hp); S.hopT = tt; S.hopD.copy(_hd); }
      if (i < 2) sndAt(tt, 1.0, rnd(1.5, 1.7)); pop(_hp, tt, I, 0, T);   // 最初の着地   // 撮る道具が追う 1 粒（最初の着地の所と時刻）
      let hgt = rnd(0.3, 0.45), sp = rnd(0.5, 0.9);
      for (let b = 0; b < 3; b++) { put(_hp, _bz.set(0, 0, 0), tt, 0.07, I * (0.9 - 0.2 * b), -T, 5, 0.04); S.stat.glints++;   // 跳ねた瞬間に小さく明るむ
        _hv.set(_hd.x * sp, Math.sqrt(19.6 * hgt), _hd.z * sp); h = hitT(_hp, _hv, 7, 2.0); if (h < 0) break;
        put(_hp, _hv, tt, h, I * (2.1 - 0.35 * b), -T, 7, w); posAt(_hp, _hv, 7, h, _p); _hp.copy(_p); _hp.y = GROUND + 0.01; tt += h; T = Math.min(0.7, T + 0.14); hgt *= 0.38; sp *= 0.6; S.stat.hops = (S.stat.hops || 0) + 1; if (b < 2) { pop(_hp, tt, I, b + 1, T); if (i < 2) sndAt(tt, 0.7 - 0.25 * b, rnd(1.6, 1.8) + 0.1 * b); } }   // 次の着地：弾けと「ちっ」（だんだん小さく）
      put(_hp, _hv.set(_hd.x * sp * 0.6, 0, _hd.z * sp * 0.6), tt, rnd(0.3, 0.5), I * 0.8, -T, 4, w * 0.9); } };   // 最後は転がって消える
  // 円錐の中の向き（axis＝円錐の軸。half＝半角）
  const _a = V(), _b = V(), _c = V(), _d = V(), _cam = V(), _r = V(), _lp = V(), _ax = V(), _dt = V(), _up = V();
  const cone = (ax, half, out) => { _a.set(ax.y, -ax.x, 0.3).cross(ax); if (_a.lengthSq() < 1e-6) _a.set(1, 0, 0); _a.normalize(); _b.crossVectors(ax, _a); const th = half * Math.sqrt(Math.random()), ph = Math.random() * 6.2832;
    return out.copy(ax).multiplyScalar(Math.cos(th)).addScaledVector(_a, Math.sin(th) * Math.cos(ph)).addScaledVector(_b, Math.sin(th) * Math.sin(ph)).normalize(); };
  const tail = (r) => Math.exp((r - 0.55) * 2.3 + 0.3 * (Math.random() - 0.5));   // 裾の長い分け方（多くは 0.4〜1.2 倍、数個は 2〜3 倍）   // 裾の長い分け方（多くは 1 前後、少しだけ大きい）
  // 爆ぜる：pos・dir は世界。dir＝刃が擦れて滑る向き（円錐の軸）
  const _N = [0, 0, 0, 0, 0, 0];
  S.emit = (pos, dir, kind, wet, nk) => { /* nk＝粒の数の倍（神器刀の雷は半分を放電の折れ線に置き換える。jfx.js） */ S.wetNow = !!wet; const T = TIER[kind] || TIER.parry; const lp = ride.worldToLocal(_lp.copy(pos)); _d.copy(dir).normalize();
    // 世界の向き → 乗り物の座標の向き（乗り物は回さない前提でも、回っていれば合わせる）
    _r.copy(pos).add(_d); ride.worldToLocal(_r); _d.subVectors(_r, lp).normalize();
    _a.set(rnd(-1, 1), rnd(-0.3, 1), rnd(-1, 1)).normalize(); _d.addScaledVector(_a, 0.22).normalize();   // 回ごとに円錐の向きを揺らす
    _d.y -= 0.32; _d.normalize();   /* 少し下へ：近くの路面に落ちて、跳ねるのが画に入る（水平だと 3〜6 m 先の画の外で落ちた） */
    let into = false; S.guard = s7boss(); if (!S.guard) { m.uniforms.uE0.value.set(0, 0, 0, 0); m.uniforms.uE1.value.set(0, 0, 0, 0); } else if (o.chars) { const cs = o.chars(); ellOf(cs[0], m.uniforms.uE0.value); ellOf(cs[1], m.uniforms.uE1.value); ellOf(cs[1], _eE);   /* 楕円は出す時にも出す（毎コマの更新は出す前に走るので、1 コマ目は古い楕円のままだった） */ if (_eE.z > 0) { _e0.copy(lp).addScaledVector(_d, 0.6); ride.localToWorld(_e0); _e0.project(camera); into = Math.hypot((_e0.x - _eE.x) / _eE.z, (_e0.y - _eE.y) / _eE.w) < 1.2; } }   // 火花の扇が相手の体へ向かう時だけ（主の杖の間合い、docs/142 §25）、生まれる所を接点から粒の向きへ出す
    const ax = _ax.copy(_d), t0 = S.clock - 0.008, half = T.cone, N = nk && nk !== 1 ? _N.map((x, j) => Math.round((T.n[j] || 0) * nk)) : T.n, dirT = _dt;
    for (let c = 0; c < 3; c++) for (let i = 0; i < N[c]; i++) {
      const outC = Math.random() < 0.13; /* 第 4 回の 3（ops）：円錐の外の粒は上へ投げない（速いまま上へ伸びて、真っ直ぐな長い白い線に見えた） */ if (outC) { dirT.set(rnd(-1, 1), rnd(-0.3, 0.4), rnd(-1, 1)).normalize(); } else cone(ax, half * (c === 2 ? 0.7 : 1), dirT);   // 1 割強だけ円錐の外へ
      const r = Math.random(), s = T.sp * (c === 0 ? 1.1 : c === 1 ? 0.9 : 0.75) * tail(r), life = c === 0 ? 0.1 + 0.6 * Math.pow(Math.random(), 2) : c === 1 ? 0.35 + 0.9 * Math.pow(Math.random(), 1.5) : rnd(0.9, 1.6);
      const I = T.I * (c === 0 ? rnd(0.5, 1.0) : c === 1 ? rnd(0.9, 1.3) : rnd(2.2, 3.0)), w = c === 0 ? rnd(0.005, 0.009) : c === 1 ? rnd(0.012, 0.018) : rnd(0.022, 0.032);
      if (into) _o0.copy(lp).addScaledVector(dirT, rndO(0.1, 0.22)); else _o0.copy(lp);   // 扇が相手の体へ向かう時：接点に粒の塊が乗って、刃と腕を覆った。接点そのものは白い閃きが担う
      const pi = one(_o0, dirT.multiplyScalar(outC ? s * 0.5 : s), t0, life, outC ? I * 0.7 : I, outC ? 0 : T.hold[c], c, w, wet, 0);   // 円錐の外：遅く・暗く・生まれから冷め始める（重力で弧を描く）
      if (c === 2 && i === 0) S.light = { i: pi, o: lp.clone(), v: dirT.clone(), t0, life: Math.min(life, 0.6), cls: 2 };   // 熱い粒の 1 つ目が飛んだ先を照らす
    }
    hopper(lp, ax, t0, T.I, kind);   // 跳ねる役
    // カメラの脇をかすめる数粒（画の手前を大きな筋で横切る。主人公を隠さないよう、横へ 1〜1.4 m・上へずらす）
    camera.getWorldPosition(_cam); ride.worldToLocal(_cam); _a.subVectors(_cam, lp); const dist = _a.length(); _a.normalize(); _b.set(-_a.z, 0, _a.x).normalize();
    for (let i = 0; i < (CAMSTREAK ? N[3] : 0); i++) {   // 第 4 回の 3（ops）：カメラへ向かう筋は、弧にしても画面の上では真っ直ぐな線に見えた → 既定でやめる（?camspark=1 で出す）
    const sd = Math.random() < 0.5 ? -1 : 1; _r.copy(_cam).addScaledVector(_b, sd * rnd(1.3, 1.9)).add(_up.set(0, rnd(0.9, 1.5), 0)).sub(lp).normalize(); const s = rnd(11, 14);   // 第 3 回：上へ投げて重力で弧を描き、冷める色で横切る（真っ直ぐな白い線はゴミに見えた）
      put(lp, _r.multiplyScalar(s), t0 + rnd(0, 0.03), dist / s * 0.8, T.I * 1.2, 0, 3, rnd(0.014, 0.019)); }   // 第 4 回の 3（ops）：カメラへ届く前に消え、明るさを下げる（近くで白く飛んで真っ直ぐな長い白い線に見えた）
    // 接点の閃き：1〜2 コマの小さく強い白
    if (fx.flash) { const f = fx.flash(lp, COL.white, kind === 'perfect' || kind === 'kill' ? 0.13 : 0.1, kind === 'perfect' || kind === 'kill' ? 3.2 : 2.6); if (f) f.life = 0.035; }
    S.last = S.clock; mesh.visible = true; S.stat.bursts++; };
  S.update = (dt) => { S.clock += dt; m.uniforms.uT.value = S.clock; if (mesh.visible && S.guard && o.chars) { const cs = o.chars(); ellOf(cs[0], m.uniforms.uE0.value); ellOf(cs[1], m.uniforms.uE1.value); } m.uniforms.uG.value = fx.gain; mirror.visible = mesh.visible && !!S.wetNow;
    if (S.hi >= S.lo) { for (const at of ATT) { at.clearUpdateRanges(); at.addUpdateRange(S.lo * 4, (S.hi - S.lo + 1) * 4); at.needsUpdate = true; } S.lo = NP; S.hi = -1; }
    const L = S.light; if (L) { const t = S.clock - L.t0; if (t > L.life) S.light = null; else if (t > 0 && fx.lightAt) { posAt(L.o, L.v, L.cls, t, _p); if (_p.y < GROUND) _p.y = GROUND; ride.localToWorld(_p); fx.lightAt(_p, COL.hot || COL.warm, 0.32 * (1 - t / L.life), 0.05, 1); } }
    for (let i = 0; i < SQ.length; i++) { const q = SQ[i]; if (q.t >= 0 && S.clock >= q.t) { q.t = -1; S.stat.snd = (S.stat.snd || 0) + 1; if (S.sndLog.length < 64) S.sndLog.push(S.stat.snd); if (sfxReady()) window.RIDE.audio.play('hop_chi', { gain: q.g, rate: q.r }); } }   // 跳ねの音を、跳ねた時刻に
    if (mesh.visible && S.clock - S.last > 2.0) mesh.visible = false; };
  S.setRes = (w, h, dpr) => { m.uniforms.uRes.value.set(w, h); if (dpr) m.uniforms.uDpr.value = dpr; };   // 映りは uniforms を分け合う（uMir だけ別）
  S.clear = () => { for (const q of SQ) q.t = -1; for (let i = 0; i < NP; i++) iB.array[i * 4 + 3] = -1; iB.needsUpdate = true; mesh.visible = false; mirror.visible = false; S.light = null; };
  S.mesh = mesh;
  return S;
}
