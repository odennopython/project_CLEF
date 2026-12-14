// fx2.js（docs/132）：効果を大胆に。オーナーの実機の指摘（2026-12-10）「剣筋、火花はもっともっと大袈裟に派手に。1 振りで滑らかな剣筋が複数出てもいい。
//   切られる瞬間の光がダサい。剣筋に貫かれるようにすれば？」を受けた層。fx.js の口を外から包む（fx.js の中身は変えない）。?fx2=0 で前の効果だけに戻る。
//   (1) 剣筋：主人公と相手の振りごとに、太さ・半径・傾き・遅れの違う滑らかな弧を 2〜4 本重ねて流す。振りの面は刃の先の通り道から求め、カメラへ起こす。
//       頭は 0.1 秒で振り抜きの先まで走り（終わりで遅くなる＝重さ）、尾は遅れて追い、0.5 秒ほど残る。描く回数 1（12 本の弧を uniform の配列で 1 枚の板に）。
//       色：主人公＝淡い琥珀（斬れた）／白（弾き）／金（とどめ）。相手＝鋼の藍紫（金・白・紅を使わない。docs/96・docs/121 A-10 の色の言葉の内）。
//   (2) 火花：弾き・受け・打ち合いの火花を GPU の粒（instancing、加算の板）で大量に足す。位置は頂点シェーダーが時間から決める（毎コマの CPU は 0）。
//       粒の数・飛ぶ距離・光の残り（長く冷める火の粉）・光の筋（一瞬の放射）、画面の揺れと露出の跳ね。白＝弾き。描く回数 1。
//   (3) とどめ：一閃の線が相手の体を貫いて画の外まで走り（0.06 秒）、遅れて（0.1 秒）線が体の所で裂けて金の光が開く。光の玉（金のフレア・背の光・横一文字）は出さない。描く回数 1。
//   (4) 分身に見えた震え（clash.js の震え。毎コマ向きを返す ±1〜3 cm）は clash.js 側で止める（同じ旗）。
import * as THREE from 'three';
import { COL } from './fx.js';
import { makeSpark2, spark2On } from './spark2.js';
import { makeJfx, ATTR, jfxOn } from './jfx.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ADD = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, transparent: true, depthWrite: false };
// 相手の筋の色の 2 案（統括の第 2 回）：?foecol=a（藍 → 紫、既定）／b（紅紫。崖っぷちの桃と比べる用）
const FOECOL = (() => { try { return window.RIDE.query.get('foecol') === 'b' ? [5.2, 0.9, 6.0] : null; } catch (e) { return null; } })();
export const fx2On = () => { try { return window.RIDE.query.get('fx2') !== '0'; } catch (e) { return true; } };

// 剣筋の組の形（j 本目）：半径の倍・太さ（半径に対する割合）・遅れ（秒）・明るさ・面の傾き（rad）・頭の遅れ（rad）
//   第 2 回（統括）：芯の 1 本は刃の実際の通り道（半径＝刃の先の平均）を通し、残りはその内側へ寄せる（外へ大きく回ると、相手の弧が主人公の弧に見えた）
const RIB = [
  { r: 1.00, w: 0.24, d: 0.000, k: 1.00, tilt: 0.00, lag: 0.00 },
  { r: 0.86, w: 0.12, d: 0.030, k: 0.75, tilt: 0.08, lag: 0.10 },
  { r: 0.74, w: 0.09, d: 0.055, k: 0.60, tilt: -0.10, lag: 0.18 },
  { r: 0.62, w: 0.06, d: 0.085, k: 0.45, tilt: 0.16, lag: 0.28 },
];
// 振りの種類ごと：本数・半径の倍・振り抜きの総角（rad）・頭の走る時間・残る時間・色
const KIND = {
  swing: { n: 4, rs: 1.0, sweep: 2.6, over: 0.6, run: 0.11, life: 0.52, col: [7.4, 5.4, 3.0] },
  big: { n: 4, rs: 1.0, sweep: 3.2, over: 0.7, run: 0.14, life: 0.6, col: [7.8, 5.8, 3.2] },
  kill: { n: 4, rs: 1.05, sweep: 3.0, over: 0.7, run: 0.10, life: 0.7, col: [9.0, 5.6, 1.6] },
  parry: { n: 2, rs: 0.9, sweep: 1.9, over: 0.4, run: 0.07, life: 0.28, col: [8.0, 7.8, 7.4] },
  foe: { n: 3, rs: 1.0, sweep: 0, over: 0.8, run: 0.12, life: 0.7, col: [1.6, 0.7, 6.4], hue: 1, wk: 2.0, live: 1 },   // 第 3 回：相手も主人公と同じ格（太さ 2 倍・にじみ・打ち下ろしの始めから着弾の後まで）。live＝刃と一緒に伸び、着弾の前が一番明るい   // 相手：藍〜紫。芯も白へ寄せず色のまま明るく（hue）＝弾きの白と分かれる。振り抜きの先へは 0.4 rad だけ
};
if (FOECOL) KIND.foe.col = FOECOL;
// 画面を斬るずれの 2 案（統括の第 2 回）：px＝画の高さに対する割合（844 で a 6 px・b 15 px）、n＝コマ数、dim＝線の外の色の落とし。?slice=a|b（既定 b）、?slice=0 で無し
const SLICE = { a: { px: 0.0072, n: 2, dim: 0.5 }, b: { px: 0.018, n: 4, dim: 0.8 } };
const SLV = (() => { try { const v = window.RIDE.query.get('slice'); return v === 'a' ? 'a' : v === '0' ? null : 'b'; } catch (e) { return 'b'; } })();
const NS = 12, SEG = 48;

export function installFx2(o) {
  const { fx, cam, FE, ride, camera } = o; if (!fx || !fx.group || fx.fx2) return null;
  const on = fx2On(); const X = { on, stat: { ribbons: 0, sparks: 0, pierce: 0, sets: 0 } }; fx.fx2 = X;
  if (!on) return X;
  const group = fx.group;
  // ───── (1) 剣筋：12 本の弧を 1 枚に ─────
  const uC = [], uU = [], uW = [], uK = []; for (let i = 0; i < NS; i++) { uC.push(new THREE.Vector4()); uU.push(new THREE.Vector4()); uW.push(new THREE.Vector4()); uK.push(new THREE.Vector4()); }
  const gR = new THREE.BufferGeometry(), nv = NS * SEG * 2, aR = new Float32Array(nv * 3), idx = [];
  for (let r = 0; r < NS; r++) for (let i = 0; i < SEG; i++) for (let v = 0; v < 2; v++) { const k = ((r * SEG + i) * 2 + v) * 3; aR[k] = r; aR[k + 1] = i / (SEG - 1); aR[k + 2] = v; }
  for (let r = 0; r < NS; r++) for (let i = 0; i < SEG - 1; i++) { const a = (r * SEG + i) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  gR.setAttribute('position', new THREE.BufferAttribute(aR, 3)); gR.setIndex(idx);
  const mR = new THREE.ShaderMaterial(Object.assign({ side: THREE.DoubleSide, uniforms: { uC: { value: uC }, uU: { value: uU }, uW: { value: uW }, uK: { value: uK }, uPush: { value: 0.25 } },
    vertexShader: `uniform vec4 uC[${NS}], uU[${NS}], uW[${NS}], uK[${NS}]; uniform float uPush; varying vec2 vA; varying vec4 vK;
      void main(){ int r = int(position.x + 0.5); vec4 C = uC[r], U = uU[r], W = uW[r], K = uK[r]; float s = position.y, v = position.z; vA = vec2(s, v); vK = K;
        if (K.w <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        float a = mix(U.w, W.w, s), prof = pow(s, 0.7) * (1.0 - 0.75 * smoothstep(0.9, 1.0, s)), rr = C.w - v * K.w * prof;   /* 三日月：頭の少し手前が一番太く、尾は尖る。頭は丸く細る */
        vec3 p = C.xyz + (U.xyz * cos(a) + W.xyz * sin(a)) * rr; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        float zv = gl_Position.w + uPush; gl_Position.z = (projectionMatrix[2][2] * -zv + projectionMatrix[3][2]) / zv * gl_Position.w; }`,
    fragmentShader: `varying vec2 vA; varying vec4 vK; void main(){ float s = clamp(vA.x, 0.0, 1.0), v = clamp(vA.y, 0.0, 1.0);
      float edge = exp(-pow(v / 0.07, 2.0)), core = exp(-pow((v - 0.05) / 0.16, 2.0)), body = exp(-v * 2.6) * (vK.r < 0.0 ? 0.75 : 0.32) * (1.0 - v);   /* 相手の筋は膜（にじみ）を厚く */   /* 外の縁に鋭い白い線、内へ柔らかい光の膜 */
      float along = pow(s, 1.6) * smoothstep(0.0, 0.08, s), head = smoothstep(0.72, 1.0, s);
      vec3 kc = abs(vK.rgb); float m = max(kc.r, max(kc.g, kc.b)); vec3 hot = vK.r < 0.0 ? kc * 1.7 + vec3(0.12, 0.08, 0.3) * m : vec3(m, m * 0.97, m * 0.9);   /* 負の色＝相手：芯は同じ色相のまま明るく（白にしない） */
      vec3 c = mix(kc, hot, clamp(edge * 0.85 + head * 0.5, 0.0, 1.0)) * (edge * 1.5 + core * 0.7 + body) * along;
      gl_FragColor = vec4(c, 0.0); }`,
  }, ADD));
  const ribbon = new THREE.Mesh(gR, mR); ribbon.frustumCulled = false; ribbon.renderOrder = 21; ribbon.visible = false; group.add(ribbon);
  // ───── (1b) 纏う剣筋（docs/132 §12、オーナー 2026-12-10「剣筋が太すぎ…髪束みたい。もっと分散して、綺麗にシュルシュル纏って（安っぽくないように）」）─────
  //   1 本の細い芯（刃の通った弧。両端を絞り、真ん中が一番太い。明るさはここに集める）＋その周りを螺旋に回りながら離れていく細い筋 4〜7 本。
  //   筋ごとに位相・ねじれの速さと向き・広がり・長さ・消える早さを番号のハッシュでばらつかせる（平行にしない）。時間とともに芯から広がり、ほどけるように薄れて消える。
  //   筋は淡く、彩度は芯の近くだけ（白飛び・きらきら・太い滲みで量を稼がない）。幅は画面の画素で決める（遠近で太らない）。組ごとの uniform 5 つだけ（毎コマの CPU はそれだけ）。?trail=0 で前の束
  const TVAR = (() => { try { const v = window.RIDE.query.get('trailv'); return v === 'a' ? 0 : v === 'b' ? 1 : v === 'c' ? 2 : v === 'body' ? 3 : 4; } catch (e) { return 4; } })();   // 纏う筋の形の案（ops が選ぶ）：a＝螺旋で纏う／b＝巻き上がる／c＝離れて流れる
  const TRAIL2 = (() => { try { return window.RIDE.query.get('trail') !== '0'; } catch (e) { return true; } })();
  const NT = 8, TS = 40, tC = [], tU = [], tW = [], tK = [], tPv = []; for (let i = 0; i < 3; i++) { tC.push(new THREE.Vector4()); tU.push(new THREE.Vector4()); tW.push(new THREE.Vector4()); tK.push(new THREE.Vector4()); tPv.push(new THREE.Vector4()); }
  const gT2 = new THREE.BufferGeometry(), nT2 = 3 * NT * TS * 2, aT2 = new Float32Array(nT2 * 4), iT2 = [];
  for (let si = 0; si < 3; si++) for (let k = 0; k < NT; k++) for (let i = 0; i < TS; i++) for (let v = 0; v < 2; v++) { const q = (((si * NT + k) * TS + i) * 2 + v) * 4; aT2[q] = si; aT2[q + 1] = k; aT2[q + 2] = i / (TS - 1); aT2[q + 3] = v * 2 - 1; }
  for (let st = 0; st < 3 * NT; st++) for (let i = 0; i < TS - 1; i++) { const a = (st * TS + i) * 2; iT2.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  gT2.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nT2 * 3), 3)); gT2.setAttribute('aI', new THREE.BufferAttribute(aT2, 4)); gT2.setIndex(iT2);
  const mT2 = new THREE.ShaderMaterial(Object.assign({ side: THREE.DoubleSide, uniforms: { tC: { value: tC }, tU: { value: tU }, tW: { value: tW }, tK: { value: tK }, tP: { value: tPv }, uRes: { value: new THREE.Vector2(390, 844) }, uDpr: { value: 1 }, uPush: { value: 0.25 }, uVar: { value: TVAR } },
    vertexShader: `attribute vec4 aI; uniform vec4 tC[3], tU[3], tW[3], tK[3], tP[3]; uniform vec2 uRes; uniform float uDpr, uPush, uVar; varying float vSide, vI, vCore, vU; varying vec3 vCol;
      float h1(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
      vec3 pt(int si, float k, float s, float ag){ vec4 C = tC[si], U = tU[si], W = tW[si]; float a = mix(U.w, W.w, s); vec3 rd = U.xyz * cos(a) + W.xyz * sin(a), p = C.xyz + rd * C.w; if (k < 0.5) return p;
        vec3 N = normalize(cross(U.xyz, W.xyz)); float sd = k * 7.13 + float(si) * 3.1 + tP[si].w * 17.0, ph = h1(sd) * 6.2832, tw = mix(1.2, 3.6, h1(sd + 1.0)) * (h1(sd + 2.0) < 0.5 ? -1.0 : 1.0);
        float sp = (0.06 + (0.30 + 0.30 * h1(sd + 3.0)) * sqrt(ag) + 0.14 * (1.0 - s) * (0.5 + h1(sd + 7.0))) * C.w;   // 芯からの離れ：時間とともに、尾の側ほど広い（第 5 回の 3：遊ぶ距離で背丈の 1/3〜1/2 まで。sqrt＝早く開いてゆっくり）
        float th = ph + tw * 6.2832 * s + ag * 2.5 * sign(tw);
        if (uVar > 1.5) {   // 案 c「離れて流れる」：筋は刃から離れた大きな弧（半径 1.15〜1.8 倍、面を傾ける）を、刃と逆向きへ流れながら広がる。螺旋は小さく
          float hr = h1(sd + 9.0), dir = h1(sd + 10.0) < 0.75 ? -1.0 : 1.0, a2 = a + dir * ag * (0.5 + 0.9 * hr) - 0.15 * hr, tl = (h1(sd + 11.0) - 0.5) * 0.9;
          vec3 r2 = U.xyz * cos(a2) + W.xyz * sin(a2); r2 = normalize(r2 * cos(tl) + N * sin(tl)); float rr = C.w * (1.0 + (0.2 + 0.55 * hr) * (0.5 + sqrt(ag)));
          return C.xyz + r2 * rr + (r2 * cos(th) + N * sin(th)) * sp * 0.35; }
        vec3 q = p + (rd * cos(th) + N * sin(th)) * sp + rd * 0.05 * ag * C.w;
        if (uVar > 0.5) {   // 案 b「巻き上がる」：筋は尾の側へ逆流し、振りの終わり（頭）で大きく巻き上がってほどける
          float cu = smoothstep(0.55, 1.0, s) * ag, hr = h1(sd + 9.0), th2 = th + cu * (3.0 + 4.0 * hr) * sign(tw);
          q = p + (rd * cos(th2) + N * sin(th2)) * sp * (1.0 + 1.8 * cu) + vec3(0.0, 1.0, 0.0) * cu * (0.45 + 0.5 * hr) * C.w - (U.xyz * -sin(a) + W.xyz * cos(a)) * ag * 0.25 * hr * C.w; }
        return q; }
      void main(){ int si = int(aI.x + 0.5); float k = aI.y, s = aI.z, sd = aI.w, nW = tP[si].z, ag = tP[si].x; vSide = sd; vU = s; vCore = k < 0.5 ? 1.0 : 0.0; vCol = abs(tK[si].rgb); vI = 0.0;
        if (tC[si].w <= 0.0 || k > nW + 0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        if (uVar > 3.5) {   // 斬撃の跡（docs/132 §20）：刃先の通り道の三日月 1 本。外の縁＝硬い明るい線、内へ素早く淡く。全長が一度に出て、内側から縁へ削がれて細くなり消える
          if (k > 0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
          vec3 p = pt(si, 0.0, s, 0.0), p2 = pt(si, 0.0, min(s + 0.01, 1.0), 0.0), p0 = pt(si, 0.0, max(s - 0.01, 0.0), 0.0);
          vec4 c = projectionMatrix * modelViewMatrix * vec4(p, 1.0), c2 = projectionMatrix * modelViewMatrix * vec4(p2, 1.0), c0 = projectionMatrix * modelViewMatrix * vec4(p0, 1.0), cc = projectionMatrix * modelViewMatrix * vec4(tC[si].xyz, 1.0);
          vec2 d = (c2.xy / c2.w - c0.xy / c0.w) * uRes; float L = length(d); vec2 nn = L > 1e-4 ? vec2(-d.y, d.x) / L : vec2(0.0, 1.0); if (dot(nn, (cc.xy / cc.w - c.xy / c.w) * uRes) < 0.0) nn = -nn;   // 内（弧の中心）向き
          float prof = pow(sin(3.1416 * s), 0.75), W = uDpr * tP[si].y * prof * (1.0 - 0.6 * smoothstep(0.2, 1.0, ag)), v = sd * 0.5 + 0.5, H = 1.2 * uDpr * prof;   // 幅は消える間に内から削がれて 1/4 へ（揺れない）。H＝外の縁の外へ出る細い琥珀のにじみ   // 両端は針のように尖り、真ん中が一番太い
          c.xy += nn * (v * W - (1.0 - v) * H) / uRes * 2.0 * c.w; float zv = c.w + uPush; c.z = (projectionMatrix[2][2] * -zv + projectionMatrix[3][2]) / zv * c.w; gl_Position = c;
          vSide = v - (1.0 - v) * H / max(W, 1.0); vU = s; vCore = 2.0; vI = mix(1.0, 0.4, smoothstep(0.12, 0.35, ag)) * (1.0 - smoothstep(0.5, 1.0, ag)) * (0.6 + 0.4 * prof); return; }   /* 明るいのは最初の 1〜2 コマだけ */   /* vSide：0＝刃の縁、負＝外のにじみ、1＝内の端 */
        float hs = k * 7.13 + float(si) * 3.1 + tP[si].w * 17.0, lo = k < 0.5 ? 0.0 : 0.05 + 0.4 * h1(hs + 4.0), uu = clamp((s - lo) / (1.0 - lo), 0.0, 1.0), sw = mix(lo, 1.0, uu);   // 筋ごとの長さ（尾の側を短く切る）
        vec3 p = pt(si, k, sw, ag), p2 = pt(si, k, min(sw + 0.02, 1.0), ag), p0 = pt(si, k, max(sw - 0.02, 0.0), ag);
        vec4 c = projectionMatrix * modelViewMatrix * vec4(p, 1.0), c2 = projectionMatrix * modelViewMatrix * vec4(p2, 1.0), c0 = projectionMatrix * modelViewMatrix * vec4(p0, 1.0);
        vec2 d = (c2.xy / c2.w - c0.xy / c0.w) * uRes; float L = length(d); vec2 nn = L > 1e-4 ? vec2(-d.y, d.x) / L : vec2(0.0, 1.0);
        float prof = pow(sin(3.1416 * uu), 0.8), fadeA = pow(max(0.0, 1.0 - ag), k < 0.5 ? 1.2 : 0.5 + 1.2 * h1(hs + 6.0));   // 両端を絞る／筋ごとに消える早さが違う
        float w = k < 0.5 ? uDpr * (0.9 + 2.1 * prof) * tP[si].y : uDpr * (0.8 + 0.5 * h1(hs + 5.0)) * (0.35 + 0.65 * prof);   // 第 5 回の 3：遊ぶ距離の下限＝芯 3〜4 CSS px、筋 1.5 CSS px 以上（見える幅）   // 芯は真ん中で幅 5.4 px 前後、筋は芯の 1/3 前後（第 2 回：遊ぶ距離で消えたので少し太く）
        vI = (k < 0.5 ? 0.9 : (0.28 + 0.16 * h1(hs + 8.0)) * tK[si].w) * fadeA * pow(uu, k < 0.5 ? 0.9 : 1.4);   // 尾の側ほど淡い。筋は淡く
        c.xy += nn * sd * (w + 0.75 * uDpr) / uRes * 2.0 * c.w; float zv = c.w + uPush; c.z = (projectionMatrix[2][2] * -zv + projectionMatrix[3][2]) / zv * c.w; gl_Position = c; }`,
    fragmentShader: `varying float vSide, vI, vCore, vU; varying vec3 vCol; void main(){ float e = clamp(1.0 - abs(vSide), 0.0, 1.0); float m = max(vCol.r, max(vCol.g, vCol.b)), lu = dot(vCol, vec3(0.2126, 0.7152, 0.0722));
      if (vCore > 1.5) { float v = vSide, x = max(v, 0.0), ins = step(0.0, v), ha = (1.0 - ins) * smoothstep(-0.5, 0.0, v) * 0.45, cr = ins * exp(-x / 0.22), bd = ins * exp(-x * 2.0) * 0.6;   // 第 7 回の 2：白熱の芯（縁から内へ約 1/4）＋琥珀の身（内へ素早く淡く）＋外の細い琥珀のにじみ   // 硬い縁の線（約 1 px）と、内へ素早く淡くなる面
        vec3 pale = vCol.b > vCol.r ? vCol : vec3(m, m * 0.97, m * 0.9) * 0.75, hot = vCol.b > vCol.r ? mix(vCol, vec3(m), 0.35) : vec3(m, m * 0.98, m * 0.94);   // 第 8 回：白に近い淡い色、暖色はかすか（黄・金は使わない）。相手は藍のまま
        gl_FragColor = vec4((hot * cr * 1.2 + pale * (bd + ha)) * vI, 0.0); return; }
      vec3 col = vCore > 0.5 ? mix(vCol, vec3(m, m * 0.97, m * 0.9), 0.35 * e * e) : mix(vec3(lu) * 1.1, vCol, 0.4);   // 彩度は芯の近くだけ
      gl_FragColor = vec4(col * vI * (vCore > 0.5 ? pow(e, 0.9) : pow(e, 0.8)), 0.0); }   /* 縁まで光る（細い線が遊ぶ距離で消えないよう、落ちを緩く） */`,
  }, ADD));
  const trail2 = new THREE.Mesh(gT2, mT2); trail2.frustumCulled = false; trail2.renderOrder = 21; trail2.visible = false; group.add(trail2);
  if (TRAIL2) for (const k of Object.keys(KIND)) KIND[k].life *= 1.6;   // 第 5 回の 3：ほどけて消える過程が 10 コマ目にも見えるよう、組を長く残す
  const SLM = TRAIL2 && fx.slashMeshes ? fx.slashMeshes() : null;   // 一度だけ取る（毎コマ配列を作らない）
  const WISP = { swing: 6, big: 7, kill: 7, parry: 3, foe: 5 };
  const SLW = { swing: 7, big: 8, kill: 8, parry: 5, foe: 6 }, SLT = { swing: 0.09, big: 0.1, kill: 0.1, parry: 0.08, foe: 0.09 };   // 第 8 回（オーナーの実機「黄色の蛇」）：一瞬の風＝細く（真ん中 6〜8 CSS px）、実時間 80〜100 ms で消える   // 第 7 回の 2：幅を約 2 倍（CSS px）、消えるまで 120〜180 ms   // 斬撃の跡：一番太い所（CSS px）と消えるまで（秒）。強さの段は長さと太さだけ
  const tSet = (S, aT, aH, R, kk, ag) => { const i = S.i;
    if (TVAR === 4) { let u; const span = S.a1 - S.a0, L3 = Math.max(0.5, span / 3);   // 第 8 回：振りの道筋の約 1/3、刃が抜けた先の短い区間だけ
      if (S.live) { if (S.aCur - S.a0 < 0.3) { tC[i].w = 0; return; } u = 0; } else { u = (S.kind === 'foe' ? S.age - S.tEnd : S.rt) / (SLT[S.kind] || 0.09); if (u < 0 || u >= 1) { tC[i].w = 0; return; } }   /* 主人公は実時間（コマ数で効く。当たりで 0 へ戻す） */
      const g = 0.5 * S.k * fx.gain, aH = (S.kind === 'foe' ? S.aCur + 0.02 : S.a0 + span * 0.97) + 0.12 * u, aT = (S.kind === 'foe' && S.live ? Math.max(S.a0, S.aCur - 0.45) : aH - 0.12 * u - L3) + 0.12 * u;   // 消える間は形を変えず、振りの向きへ 0.12 rad だけ流れる
      tC[i].set(S.c.x, S.c.y, S.c.z, R); tU[i].set(S.u.x, S.u.y, S.u.z, aT); tW[i].set(S.w.x, S.w.y, S.w.z, aH);
      tK[i].set(S.col.r * g, S.col.g * g, S.col.b * g, 1); tPv[i].set(u, SLW[S.kind] || 7, 0, S.seed || 0); return; } tC[i].set(S.c.x, S.c.y, S.c.z, R); tU[i].set(S.u.x, S.u.y, S.u.z, aT); tW[i].set(S.w.x, S.w.y, S.w.z, aH);
    const g = 0.55 * kk; tK[i].set(S.col.r * g, S.col.g * g, S.col.b * g, S.kind === 'foe' ? 0.7 : 1.0); /* w＝纏う筋の明るさの倍（相手は控える：人物を覆う割合） */ tPv[i].set(Math.min(1, ag), S.kind === 'foe' ? 1.1 : 1.0, TVAR === 3 ? 0 : (WISP[S.kind] || 5), S.seed || 0); };

  // ───── (1d) 体に纏う筋（docs/132 §16、オーナー 2026-12-10「剣筋に剣筋が纏うんじゃなくて、剣を奮っている人の体にしゅるしゅるなるんだよね」）─────
  //   既定（?trailv なし）＝体に纏う。剣筋の芯は細い 1 本のまま（纏う筋は出さない）。?trailv=a|b|c で前の「剣筋に纏う」3 案。
  //   人物ごとに 10 本：胴の螺旋 6（腰から肩へ巻き上がる）・振る腕 2（肩から手へ流れる）・脚 2（足から腰へ）。腰・肩・手・足の位置を毎コマ uniform で渡す＝人物と一緒に動く。
  //   強さの段（見切り斬りの構造：読み切って満ちた体の印）：振り＝控えめ（4＋1 本）、弾きの成功＝はっきり（6＋2＋1）、一拍の成功＝一番強く長く（全部）。色は主人公の琥珀。相手は ?foeaura=1 で控えめに出す（既定は出さない）
  //   肩より上（顔）には出さない。筋は細く淡く（幅は 1.5 CSS px 以上）、時間とともに体から離れてほどける。描く物 1 枚（2 人 × 10 本 × 40 区切り＝三角形 1,560）
  const FOEAURA = (() => { try { return window.RIDE.query.get('foeaura') === '1'; } catch (e) { return false; } })();
  const NA = 10, AS = 40, aU = [0, 1].map(() => [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()]);
  const gA = new THREE.BufferGeometry(), nA = 2 * NA * AS * 2, aAI = new Float32Array(nA * 4), iA2 = [];
  for (let si = 0; si < 2; si++) for (let k = 0; k < NA; k++) for (let i = 0; i < AS; i++) for (let v = 0; v < 2; v++) { const q = (((si * NA + k) * AS + i) * 2 + v) * 4; aAI[q] = si; aAI[q + 1] = k; aAI[q + 2] = i / (AS - 1); aAI[q + 3] = v * 2 - 1; }
  for (let st = 0; st < 2 * NA; st++) for (let i = 0; i < AS - 1; i++) { const a = (st * AS + i) * 2; iA2.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  gA.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nA * 3), 3)); gA.setAttribute('aI', new THREE.BufferAttribute(aAI, 4)); gA.setIndex(iA2);
  const flatU = [], ucol = () => { flatU.length = 0; for (const a of aU) for (const v of a) flatU.push(v); return flatU; };
  const mA = new THREE.ShaderMaterial(Object.assign({ side: THREE.DoubleSide, uniforms: { aP: { value: ucol() }, uRes: { value: new THREE.Vector2(390, 844) }, uDpr: { value: 1 } },
    vertexShader: `attribute vec4 aI; uniform vec4 aP[10]; uniform vec2 uRes; uniform float uDpr; varying float vSide, vI; varying vec3 vCol;
      float h1(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
      // aP[5*si+0]＝腰.xyz・強さ、+1＝肩.xyz・経過（0〜1）、+2＝手.xyz・本数、+3＝足.xyz・種、+4＝色.rgb・0
      vec3 axisPt(vec3 c, vec3 d, vec3 e1, vec3 e2, float th, float r){ return c + (e1 * cos(th) + e2 * sin(th)) * r; }
      vec3 pt(int si, float k, float s){ vec4 H = aP[si * 5], S = aP[si * 5 + 1], Hd = aP[si * 5 + 2], F = aP[si * 5 + 3]; float ag = S.w, sd = k * 5.31 + F.w * 13.0 + float(si) * 2.7;
        float ph = h1(sd) * 6.2832, dirn = h1(sd + 1.0) < 0.5 ? -1.0 : 1.0, sp = ag * (1.4 + 1.2 * h1(sd + 2.0)) * dirn;   // 回りながらほどける
        vec3 a0, a1; float r0, turns;
        if (k < 5.5) { a0 = H.xyz + vec3(0.0, -0.08, 0.0); a1 = S.xyz; r0 = 0.30 + 0.12 * h1(sd + 3.0); turns = 0.5 + 0.3 * h1(sd + 4.0); }        // 胴：腰から肩へ巻き上がる
        else if (k < 7.5) { a0 = S.xyz; a1 = Hd.xyz; r0 = 0.13 + 0.06 * h1(sd + 3.0); turns = 0.6 + 0.4 * h1(sd + 4.0); }                        // 振る腕：肩から手へ流れる
        else { a0 = F.xyz + vec3(0.0, 0.05, 0.0); a1 = H.xyz; r0 = 0.22 + 0.08 * h1(sd + 3.0); turns = 0.4 + 0.3 * h1(sd + 4.0); }              // 脚：足から腰へ
        vec3 d = a1 - a0; float L = max(length(d), 1e-3); d /= L; vec3 e1 = normalize(abs(d.y) < 0.9 ? cross(d, vec3(0.0, 1.0, 0.0)) : cross(d, vec3(1.0, 0.0, 0.0))), e2 = cross(d, e1);
        float tl1 = (h1(sd + 9.0) - 0.5) * 1.3, tl2 = (h1(sd + 10.0) - 0.5) * 1.0; d = normalize(d + e1 * tl1 + e2 * tl2); e1 = normalize(cross(d, e2)); e2 = cross(d, e1);   // 第 6 回の 2：筋ごとに軸を大きく傾ける（同じ向きの輪が重なって「ばね」に見えた）
        float r = r0 * (1.0 + 1.3 * ag) * (0.85 + 0.3 * sin(s * 6.0 + ph)), th = ph + dirn * turns * 6.2832 * s + sp;
        float tw = pow(1.0 - s, 1.5) * ag; return axisPt(a0 + d * L * s, d, e1, e2, th, r) + vec3(0.0, 0.18, 0.0) * ag * s + (vec3(0.0, 0.35, 0.0) + vec3(0.0, 0.0, 0.45)) * tw; }   // ほどけながら上へ。尾（巻き始めの側）は上と後ろ（路面の流れる +z）へ流れる
      void main(){ int si = int(aI.x + 0.5); float k = aI.y, s = aI.z, sd = aI.w; vec4 H = aP[si * 5], S = aP[si * 5 + 1], Hd = aP[si * 5 + 2]; float st = H.w, ag = S.w, n = Hd.w; vSide = sd; vI = 0.0; vCol = aP[si * 5 + 4].rgb;
        if (st <= 0.0 || k > n - 0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        float hs = k * 5.31 + aP[si * 5 + 3].w * 13.0, dl = 0.12 * h1(hs + 6.0), head = smoothstep(0.0, 0.22, ag * 6.0 - dl), tail = smoothstep(0.35, 1.0, ag + 0.15 * h1(hs + 7.0));   // 頭が巻き上がり（0.07 秒ほど）、尾が遅れて追い、ほどけて消える
        float lo = tail, hi = max(head, lo + 0.001), sw = mix(lo, hi, s);
        vec3 p = pt(si, k, sw), p2 = pt(si, k, min(sw + 0.02, 1.0)), p0 = pt(si, k, max(sw - 0.02, 0.0));
        vec4 c = projectionMatrix * modelViewMatrix * vec4(p, 1.0), c2 = projectionMatrix * modelViewMatrix * vec4(p2, 1.0), c0 = projectionMatrix * modelViewMatrix * vec4(p0, 1.0);
        vec2 dd = (c2.xy / c2.w - c0.xy / c0.w) * uRes; float L = length(dd); vec2 nn = L > 1e-4 ? vec2(-dd.y, dd.x) / L : vec2(0.0, 1.0);
        float prof = pow(sin(3.1416 * s), 0.6), w = uDpr * (0.8 + 0.5 * h1(hs + 5.0)) * (0.4 + 0.6 * prof) * mix(0.4, 1.0, smoothstep(0.0, 0.6, s));   // 尾は細く
        vec3 cm = mix(H.xyz, S.xyz, 0.5), camL = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz, rv = p - cm; rv.y = 0.0; vec3 cv = camL - cm; cv.y = 0.0;
        float fr = dot(normalize(rv + vec3(1e-4)), normalize(cv + vec3(1e-4)));   // 体の前（カメラ側）を通る所は暗く＝体を覆わない。輪郭の左右で纏いを見せる
        vI = st * (0.55 + 0.45 * h1(hs + 8.0)) * prof * pow(max(0.0, 1.0 - ag), 0.8) * smoothstep(0.0, 0.05, hi - lo) * mix(1.0, 0.12, smoothstep(0.05, 0.6, fr));
        c.xy += nn * sd * (w + 0.75 * uDpr) / uRes * 2.0 * c.w; gl_Position = c; }`,
    fragmentShader: `varying float vSide, vI; varying vec3 vCol; void main(){ float e = clamp(1.0 - abs(vSide), 0.0, 1.0); float lu = dot(vCol, vec3(0.2126, 0.7152, 0.0722)); vec3 col = mix(vec3(lu) * 1.05, vCol, 0.6);
      gl_FragColor = vec4(col * vI * pow(e, 0.8), 0.0); }`,
  }, ADD));
  const aura = new THREE.Mesh(gA, mA); aura.frustumCulled = false; aura.renderOrder = 21; aura.visible = false; group.add(aura);
  const AL = { swing: { st: 0.85, life: 0.9, n: 9 }, kill: { st: 1.0, life: 1.0, n: 9 }, parry: { st: 1.15, life: 1.1, n: 10 }, perfect: { st: 1.8, life: 1.9, n: 10 }, foe: { st: 0.45, life: 0.7, n: 5 } };
  const AC = [new THREE.Color(3.6, 2.5, 1.2), new THREE.Color(1.3, 0.7, 3.4)];   // 主人公＝琥珀、相手＝藍紫（淡く）
  const AUR = [0, 1].map((i) => ({ on: false, who: null, age: 0, L: null, seed: 0, i }));
  const _ah = V(), _as = V(), _ad = V(), _af = V();
  const ORDER = ['swing', 'kill', 'parry', 'perfect'];
  const auraGo = (slot, who, kind) => { if (!who || !TRAIL2 || TVAR !== 3 || feelOff()) return; const A = AUR[slot], L0 = AL[kind];
    if (A.on && A.L && A.age < A.L.life * 0.6 && ORDER.indexOf(A.kind) > ORDER.indexOf(kind)) return;   // 強い纏いの途中に弱い振りが来ても弱めない
    if (A.on && A.who === who && A.age < 0.4 && ORDER.indexOf(kind) > ORDER.indexOf(A.kind)) { A.L = L0; A.kind = kind; X.stat.aura = (X.stat.aura || 0) + 1; return; }   // 振り始めに巻き始めた纏いを、弾き・一拍の成功で強める（巻き直さない）
    A.on = true; A.who = who; A.age = 0; A.L = L0; A.kind = kind; A.seed = Math.random(); X.stat.aura = (X.stat.aura || 0) + 1; };
  const auraTick = (dt) => { let any = false;
    for (const A of AUR) { const U = aU[A.i]; if (!A.on || !A.who || (A.who.root && !A.who.root.visible)) { U[0].w = 0; A.on = false; continue; } A.age += dt; const u = A.age / A.L.life; if (u >= 1) { A.on = false; U[0].w = 0; continue; } any = true;
      const w = A.who; w.chest(_as); w.root.getWorldPosition(_af); _ah.lerpVectors(_af, _as, 0.58); _as.y += 0.06; if (w.grip) w.grip(_ad); else _ad.copy(_as);
      ride.worldToLocal(_ah); ride.worldToLocal(_as); ride.worldToLocal(_ad); ride.worldToLocal(_af);
      U[0].set(_ah.x, _ah.y, _ah.z, A.L.st * fx.gain); U[1].set(_as.x, _as.y, _as.z, u); U[2].set(_ad.x, _ad.y, _ad.z, A.L.n); U[3].set(_af.x, _af.y, _af.z, A.seed); const c = AC[A.i]; U[4].set(c.r, c.g, c.b, 0); }
    aura.visible = any; };
  // 組（1 回の振り）：最大 3 組 × 4 本
  const sets = [0, 1, 2].map((i) => ({ i, on: false, age: 0, kind: null, n: 0, c: V(), u: V(), w: V(), n0: V(), R: 1, a0: 0, aCur: 0, a1: 0, col: new THREE.Color(), hot: 0, k: 1, j: [0, 1, 2, 3].map(() => ({ u: V(), w: V() })) }));
  let setI = 0, realDt = 1 / 60;   // 実時間の 1 コマ（斬痕の命はコマ数で数える：スローでも 5〜6 コマで消える）
  const _n = V(), _u = V(), _w = V(), _r0 = V(), _r1 = V(), _cr = V(), _cv = V(), _cl = V(), _t = V();
  const SAMP = 40;
  const mkTrack = () => ({ on: false, who: null, until: 0, kind: 'swing', n: 0, P: new Float32Array(SAMP * 3), acc: 0, last: V(), set: null, id: null });
  const tH = mkTrack(), tE = mkTrack(); let clock = 0;
  const startTrack = (T, who, kind, dur, id) => { T.on = true; T.who = who; T.kind = kind; T.until = clock + dur; T.n = 0; T.acc = 0; T.set = null; T.id = id; };
  const _g = V(); const rel = (who, out) => { who.tip(_t); if (who.grip) { who.grip(_g); const L = _t.distanceTo(_g); if (L > 1.0) _t.sub(_g).multiplyScalar(1.0 / L).add(_g); }   // 棒・槍：握りから 1.0 m の所の通り道（長い得物でも束が画の上を覆わない）
    ride.worldToLocal(_t); ride.worldToLocal(who.chest(out)); out.subVectors(_t, out); return out; };   // 刃の先 − 胸（乗り物の座標）
  const spawn = (T, into) => {   // 刃の先の通り道から振りの面を求め、組を流す（into＝伸びている組を求め直す）
    const P = T.P, n = T.n; if (n < 3) return null; const K = KIND[T.kind] || KIND.swing;
    _n.set(0, 0, 0); for (let i = 0; i + 1 < n; i++) { _r0.fromArray(P, i * 3); _r1.fromArray(P, i * 3 + 3); _n.add(_cr.crossVectors(_r0, _r1)); }
    if (_n.lengthSq() < 1e-8) return null; _n.normalize();
    const S = into || sets[setI++ % sets.length]; if (!into) { T.who.chest(_cl); ride.worldToLocal(S.c.copy(_cl)); }
    camera.getWorldPosition(_cv); ride.worldToLocal(_cv); _cv.sub(S.c).normalize(); _n.addScaledVector(_cv, (_n.dot(_cv) >= 0 ? 1 : -1) * 0.3).normalize();   // 面を少しだけカメラへ起こす（大きく起こすと弧が刃の通り道から外れた。第 2 回）
    _u.fromArray(P, 0); _u.addScaledVector(_n, -_u.dot(_n)); if (_u.lengthSq() < 1e-8) return null; _u.normalize(); _w.crossVectors(_n, _u);
    let sweep = 0, prev = 0, Rs = 0; for (let i = 0; i < n; i++) { _r0.fromArray(P, i * 3); const a = Math.atan2(_r0.dot(_w), _r0.dot(_u)); let d = a - prev; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; if (i) sweep += d; prev = a; Rs += Math.hypot(_r0.dot(_u), _r0.dot(_w)); }
    if (sweep < 0) { _n.negate(); _w.negate(); sweep = -sweep; }
    S.R = Math.max(0.55, Math.min(1.4, Rs / n * K.rs)); S.a0 = -0.12; S.aCur = sweep; S.a1 = Math.max(sweep + K.over, K.sweep);
    S.u.copy(_u); S.w.copy(_w); S.n0.copy(_n); if (!into) { S.seed = Math.random(); S.on = true; S.age = 0; S.rt = 0; S.tEnd = 0; S.live = !!K.live; S.kind = T.kind; S.n = K.n; S.col.setRGB(K.col[0], K.col[1], K.col[2]); S.hot = T.kind === 'kill' ? 1 : 0; S.k = 1; S.K = K; }
    for (let j = 0; j < 4; j++) { const J = S.j[j], tl = RIB[j].tilt; J.u.copy(_u); J.w.copy(_w).multiplyScalar(Math.cos(tl)).addScaledVector(_n, Math.sin(tl)).normalize(); }   // 面を少しずつ傾ける＝重ならず、束になる
    if (!into) { X.stat.sets++; X.stat[T.kind] = (X.stat[T.kind] || 0) + 1; } return S; };
  X.dbg = () => sets.map((S) => S.on ? S.kind + ':' + S.age.toFixed(3) + (S.live ? 'L' : '') : '-').join(' ') + ' trkH:' + (tH.on ? tH.kind + '/' + tH.acc.toFixed(2) : '-');   // 撮影の道具が当たりのコマで読む（剣筋の組が出ているか）
  const track = (T, rdt) => { if (!T.on) return; const who = T.who; if (!who || !who.tip || !who.chest || (who.root && !who.root.visible)) { T.on = false; return; }
    rel(who, _r0); if (T.n === 0 || _r0.distanceToSquared(T.last) > 1e-4) { if (T.n > 0) { _r1.copy(T.last); const l0 = _r0.length(), l1 = _r1.length(); if (l0 > 1e-3 && l1 > 1e-3) T.acc += Math.acos(Math.max(-1, Math.min(1, _r0.dot(_r1) / (l0 * l1)))); }
      if (T.n < SAMP) { _r0.toArray(T.P, T.n * 3); T.n++; } T.last.copy(_r0); }
    const live = KIND[T.kind] && KIND[T.kind].live;
    if (live) {   // 相手：早く出して、刃と一緒に伸ばす（毎コマ求め直す）。追い終わったら振り抜きの先へ走る
      if (!T.set && T.acc >= 0.3) T.set = spawn(T); else if (T.set && T.set.live) spawn(T, T.set);
      if (clock > T.until) { if (T.set && T.set.live) { T.set.live = false; T.set.tEnd = T.set.age; } T.on = false; } return; }
    if (!T.set && T.acc >= (TVAR === 4 ? 0.6 : 0.85)) { T.set = spawn(T); if (T === tH && T.set && JF) JF.swingEnd(jA(), T.kind);   /* 斬痕：刃が 0.6 rad 進んだら全長で出す（当たりの約 4 コマ前） */ if (T.set) T.on = false; }
    else if (clock > T.until) { if (!T.set && T.acc >= 0.4) { T.set = spawn(T); if (T === tH && T.set && JF) JF.swingEnd(jA(), T.kind); } T.on = false; } };
  const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const ribTick = (rdt) => { let any = false, slot = 0;
    for (const S of sets) { if (S.on) { S.age += rdt; S.rt += realDt; if (!S.live && S.age - S.tEnd > S.K.life + 0.12) S.on = false; }
      for (let j = 0; j < 4; j++, slot++) { const K4 = uK[slot]; if (!S.on || j >= S.n) { K4.w = 0; continue; } const RB = RIB[j], t = S.age - S.tEnd - RB.d, K = S.K, J = S.j[j], R = S.R * RB.r;
        if (S.live) {   // 伸びている間：頭は刃の今の角、尾は打ち下ろしの始め。着弾の前が一番明るい（読ませる合図）
          if (S.age < RB.d * 0.5) { K4.w = 0; continue; } any = true; const aH = Math.max(S.aCur - RB.lag * 0.4, S.a0 + 0.12), aT = S.a0 - RB.lag * 0.3;
          uC[slot].set(S.c.x, S.c.y, S.c.z, R); uU[slot].set(J.u.x, J.u.y, J.u.z, aT); uW[slot].set(J.w.x, J.w.y, J.w.z, aH); const kk = RB.k * S.k * 1.9 * fx.gain; if (j === 0) tSet(S, aT, aH, R, kk * 0.75, 0);
          K4.set(-S.col.r * kk, S.col.g * kk, S.col.b * kk, R * RB.w * (K.wk || 1)); continue; }
        if (t < 0 || t > K.life) { K4.w = 0; continue; } any = true;
        const run = Math.min(1, t / K.run), eo = 1 - Math.pow(1 - run, 3), aH = Math.max(S.aCur - RB.lag, S.a0 + 0.2) + (S.a1 - RB.lag * 0.5 - Math.max(S.aCur - RB.lag, S.a0 + 0.2)) * eo;   // 頭：今の刃の角から振り抜きの先まで（終わりで遅くなる）
        const tt = smooth(0.0, 1.0, (t - K.run * 0.6) / (K.life - K.run * 0.6)), aT = Math.min(aH - 0.03, S.a0 - RB.lag + (S.a1 - S.a0) * tt * tt);   // 尾：遅れて追い、最後に頭へ追いつく
        const fade = 1 - smooth(K.life * 0.55, K.life, t), flash = 1 + 0.9 * Math.exp(-t / 0.06) + 0.9 * S.hot * Math.exp(-S.age / 0.12);
        uC[slot].set(S.c.x, S.c.y, S.c.z, R); uU[slot].set(J.u.x, J.u.y, J.u.z, aT); uW[slot].set(J.w.x, J.w.y, J.w.z, aH);
        const kk = RB.k * S.k * fade * flash * fx.gain; const sg = S.K.hue ? -1 : 1; if (j === 0) tSet(S, aT, aH, R, kk, t / K.life); K4.set(sg * S.col.r * kk, S.col.g * kk, S.col.b * kk, R * RB.w * (K.wk || 1)); } }
    if (TRAIL2) { for (let i = 0; i < 3; i++) if (!sets[i].on || (uK[i * 4].w === 0)) tC[i].w = 0; for (const K4 of uK) K4.w = 0; trail2.visible = any; ribbon.visible = false; } else ribbon.visible = any;   // 纏う剣筋：前の束は描かない（芯の組の値だけ借りる）
    if (any) X.stat.ribbons++; };

  // ───── (2) 火花：GPU の粒 ─────
  const NP = 1536, gP = new THREE.InstancedBufferGeometry(); gP.instanceCount = NP;
  gP.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0]), 3)); gP.setIndex([0, 1, 2, 1, 3, 2]);
  const iA = new THREE.InstancedBufferAttribute(new Float32Array(NP * 4), 4), iB = new THREE.InstancedBufferAttribute(new Float32Array(NP * 4), 4), iC = new THREE.InstancedBufferAttribute(new Float32Array(NP * 4), 4);
  for (const a of [iA, iB, iC]) a.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < NP; i++) iB.array[i * 4 + 3] = -1;   // 寿命 −1＝空き
  const IATT = [iA, iB, iC]; gP.setAttribute('iA', iA); gP.setAttribute('iB', iB); gP.setAttribute('iC', iC);
  const mP = new THREE.ShaderMaterial(Object.assign({ side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uRes: { value: new THREE.Vector2(390, 844) }, uDpr: { value: 1 }, uG: { value: 1 } },
    vertexShader: `attribute vec4 iA, iB, iC; uniform float uT, uDpr, uG; uniform vec2 uRes; varying vec4 vC; varying vec2 vS; varying float vU, vFar;
      vec3 at(float t, float k, float g){ float f = (1.0 - exp(-k * t)) / k; vec3 p = iA.xyz + iB.xyz * f; p.y -= g * (t / k - f / k); if (p.y < 0.015) p.y = 0.015 + (0.015 - p.y) * 0.3; return p; }
      void main(){ float t = uT - iA.w, life = iB.w, sz = abs(iC.w), lf = step(iC.w, -1e-6); vC = vec4(iC.xyz, sz);   /* 大きさが負＝葉（jfx の風の砂と葉）。葉は露光の尾を引かない（近くを速く飛ぶ葉が、緑の長い線に見えた。統括 2026-12-11） */ vS = position.xy; vU = 0.0; vFar = 0.0;
        if (life <= 0.0 || t < 0.0 || t > life) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        float big = step(0.017, sz), ray = step(sz, 0.0035), k = ray > 0.5 ? 1.0 : big > 0.5 ? 1.4 : 2.6, g = ray > 0.5 ? 0.0 : big > 0.5 ? 6.0 : 9.0;   /* 光の筋（細い）・火の粉（大）・火花（中） */
        vec3 p = at(t, k, g); float far = ray > 0.5 ? 1.0 - smoothstep(0.45, 1.3, length(p - iA.xyz)) : 1.0 - 0.6 * smoothstep(1.2, 2.4, length(p - iA.xyz)); vFar = far;   /* 第 3 回：光の筋は体の外（接点から 0.45〜1.3 m）で減って消える＝画の外まで伸びて二人を横切らない */
        vec3 q = at(max(0.0, t - (lf > 0.5 ? 0.003 : ray > 0.5 ? 0.075 : big > 0.5 ? 0.025 : 0.04)), k, g);   // 尾＝少し前の位置（露光の筋）
        vec4 a = projectionMatrix * modelViewMatrix * vec4(q, 1.0), b = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        vec2 d = (b.xy / b.w - a.xy / a.w) * uRes; float L = length(d); vec2 tn = L > 1e-3 ? d / L : vec2(0.0, 1.0), nn = vec2(-tn.y, tn.x);
        vec4 c = mix(a, b, position.y); float w = clamp(max(sz * uRes.y / max(c.w, 0.05), uDpr * (ray > 0.5 ? 1.2 : 1.8)), 0.0, uRes.y * 0.012);
        c.xy += (nn * position.x * w + tn * (position.y * 2.0 - 1.0) * w * 0.5) / uRes * c.w; gl_Position = c; vU = t / life; }`,
    fragmentShader: `uniform float uG; varying vec4 vC; varying vec2 vS; varying float vU, vFar; void main(){ float e = clamp(1.0 - abs(vS.x), 0.0, 1.0), hy = clamp(vS.y, 0.0, 1.0);
      float m = max(vC.r, max(vC.g, vC.b)), hot = 1.0 - smoothstep(0.0, 0.22, vU); vec3 cool = vC.b > vC.r ? vec3(0.45, 0.65, 1.0) : vec3(1.0, 0.62, 0.32);
      vec3 col = mix(vC.rgb * mix(vec3(1.0), cool, smoothstep(0.25, 1.0, vU)), vec3(m, m * 0.96, m * 0.88), hot);   /* 生まれは白熱 → 色 → 冷めて暖（白の弾きは淡い金へ）・冷（青白は藍へ） */
      float fade = pow(1.0 - vU, 1.4) * (0.75 + 0.25 * sin(vU * 40.0 + vC.a * 3000.0)) * (vC.a < 0.0035 ? 1.0 : mix(0.2, 1.0, smoothstep(0.0, 0.12, vU)));   /* 生まれた直後は暗め（重なって玉にならない）。光の筋は最初から明るい */
      gl_FragColor = vec4(col * e * e * mix(0.35, 1.0, hy) * fade * vFar * uG, 0.0); }`,
  }, ADD));
  const parts = new THREE.Mesh(gP, mP); parts.frustumCulled = false; parts.renderOrder = 20; parts.visible = false; group.add(parts);
  let pI = 0, lastBurst = -9, pLo = NP, pHi = -1;
  // 鋼の火花（docs/132 §9、spark2.js）：向き・ばらつき・重さ・冷める色・危なさ。?spark=0 で前の放射の火花
  const SP = spark2On() ? makeSpark2({ group, ride, camera, fx, chars: () => [o.hero, o.getEnemy && o.getEnemy()] }) : null; X.sp = SP;
  const wet = () => { try { return !!(o.wet && o.wet()); } catch (e) { return false; } };
  const _sd = V(), _sg = V(), _st = V(), _sa = V(), _c1 = V(), _c2 = V(), _c3 = V();
  const swingDir = (out) => { const S = tH.set || sets.find((x) => x.on && x.kind !== 'foe'); if (!S) return null; const a = S.aCur; _st.copy(S.u).multiplyScalar(-Math.sin(a)).addScaledVector(S.w, Math.cos(a)).normalize();   // 主人公の刃の進む向き（振りの面の接線）
    ride.localToWorld(_sa.copy(S.c)); ride.localToWorld(out.copy(S.c).add(_st)); return out.sub(_sa).normalize(); };
  const parryDir = (out, axis) => { const h = o.hero; if (!h || !h.tip || !h.grip) return out.set(0, 1, 0); h.tip(_sd); h.grip(_sg); _sg.subVectors(_sd, _sg).normalize();   // 刃の向き
    // 第 3 回（ops）：顔と体にかぶらないよう、二人を結ぶ線の横へ噴く（刃の流れる側）。上へは投げない
    const ln = _sa.copy(axis || _sg).setY(0); if (ln.lengthSq() < 1e-6) ln.set(1, 0, 0); ln.normalize(); out.set(-ln.z, 0, ln.x); if (out.dot(_sg) < 0) out.negate();
    out.multiplyScalar(0.85).addScaledVector(_sg, 0.3).addScaledVector(ln, 0.1); out.y = Math.min(out.y, 0.05) - 0.05; return out.normalize(); };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const _d = V(), _ax = V(), _lp = V(), _q = V();
  const put = (lp, vx, vy, vz, life, r, g, b, w) => { const i = pI++ % NP, k = i * 4; iA.array[k] = lp.x; iA.array[k + 1] = lp.y; iA.array[k + 2] = lp.z; iA.array[k + 3] = clock - 0.012;
    iB.array[k] = vx; iB.array[k + 1] = vy; iB.array[k + 2] = vz; iB.array[k + 3] = life; iC.array[k] = r; iC.array[k + 1] = g; iC.array[k + 2] = b; iC.array[k + 3] = w; pLo = Math.min(pLo, i); pHi = Math.max(pHi, i); X.stat.sparks++; };
  // 爆ぜる：pos は世界、axis は二人を結ぶ向き（扇はこれに直角に開く）
  const burst = (pos, n, col, o = {}) => { ride.worldToLocal(_lp.copy(pos)); const sp = o.speed || 11, life = o.life || 0.75, ax = o.axis ? _ax.copy(o.axis).normalize() : null;
    for (let i = 0; i < n; i++) { _d.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5); if (_d.lengthSq() < 1e-4) _d.set(0, 1, 0); _d.normalize(); if (ax) _d.addScaledVector(ax, -_d.dot(ax) * 0.7); _d.y += 0.28; if (o.fall) { _d.x *= 0.5; _d.z *= 0.5; _d.y = -Math.abs(_d.y) - 0.5; } _d.normalize();
      const u = Math.random(), big = u < 0.12, ray = !big && u > (o.rays ? 1 - o.rays : 0.92), s = ray ? rnd(26, 40) : big ? rnd(3, 7) * (o.emb || 1) : sp * rnd(0.35, 1.25), lf = ray ? rnd(0.14, 0.24) : big ? rnd(0.9, 1.5) * life : rnd(0.45, 1.0) * life, b = ray ? 1.3 : big ? rnd(0.5, 0.8) : rnd(0.7, 1.4);
      const o0 = ray ? rnd(0.12, 0.35) : rnd(0.08, 0.3); _q.copy(_lp).addScaledVector(_d, o0);   // 生まれの所を少し散らす（接点に白い玉を作らない）
      put(_q, _d.x * s, _d.y * s, _d.z * s, lf, col[0] * b, col[1] * b, col[2] * b, ray ? 0.003 : big ? rnd(0.019, 0.03) : rnd(0.006, 0.013)); }
    lastBurst = clock; parts.visible = true; };
  // 神器刀の属性の層（docs/132 §23、jfx.js）。?jfx=0 で切る
  const JF = jfxOn() ? makeJfx({ group, ride, hero: o.hero, getEnemy: o.getEnemy, wet, shock: (p, a) => { if (o.post && o.post.shock) o.post.shock(p, a); }, put: (lp, vx, vy, vz, life, r, g, b, w) => { put(lp, vx, vy, vz, life, r, g, b, w); lastBurst = clock; parts.visible = true; } }) : null; X.jfx = JF; if (JF) X.stat.jf = JF.stat;
  const jA = () => { if (!JF || feelOff()) return null; const S = window.RIDE && window.RIDE.swords; return (S && S.eqId && ATTR[S.eqId()]) || null; };
  // 線に沿って散らす（とどめの裂け目から）
  const along = (a, b, n, col) => { for (let i = 0; i < n; i++) { const s = Math.pow(Math.random(), 1.0); _q.lerpVectors(a, b, 0.5 + (s - 0.5) * (Math.random() < 0.7 ? 0.35 : 1)); _d.set(rnd(-1, 1), rnd(-0.3, 1.2), rnd(-1, 1)).normalize(); const sp = rnd(1.2, 5.5), big = Math.random() < 0.3;
      put(_q, _d.x * sp, _d.y * sp, _d.z * sp, big ? rnd(0.9, 1.6) : rnd(0.4, 0.9), col[0] * rnd(0.6, 1.2), col[1] * rnd(0.6, 1.2), col[2] * rnd(0.6, 1.2), big ? rnd(0.018, 0.026) : rnd(0.006, 0.011)); }
    lastBurst = clock; parts.visible = true; };

  // ───── (3) とどめの貫く一閃 ─────
  const PN = 40, gL = new THREE.BufferGeometry(), aL = new Float32Array(PN * 2 * 3), iL = [];
  for (let i = 0; i < PN; i++) for (let v = 0; v < 2; v++) { const k = (i * 2 + v) * 3; aL[k] = i / (PN - 1); aL[k + 1] = v * 2 - 1; }
  for (let i = 0; i < PN - 1; i++) { const a = i * 2; iL.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  gL.setAttribute('position', new THREE.BufferAttribute(aL, 3)); gL.setIndex(iL);
  const ISSEN_D = (() => { try { return window.RIDE.query.get('issend') !== '0'; } catch (e) { return true; } })();   // ?issend=0：前の見え方（深さを見ず、人物の上にも描く）
  const mL = new THREE.ShaderMaterial(Object.assign({ side: THREE.DoubleSide, depthTest: ISSEN_D, uniforms: { uA: { value: V() }, uB: { value: V() }, uRes: { value: new THREE.Vector2(390, 844) }, uDpr: { value: 1 }, uT: { value: 0 }, uMid: { value: 0.4 }, uGold: { value: new THREE.Color(9.0, 5.4, 1.5) }, uG: { value: 1 } },
    vertexShader: `#define ISD ${ISSEN_D ? '1.0' : '0.0'}
      uniform vec3 uA, uB; uniform vec2 uRes; uniform float uDpr, uT, uMid; varying float vS, vD, vHW, vCr, vFr;
      float crack(float s){ float open = smoothstep(0.10, 0.17, uT) * (1.0 - smoothstep(0.22, 0.75, uT)); return open * exp(-pow((s - uMid) / 0.17, 2.0)); }
      void main(){ float s = position.x, sd = position.y; vS = s; vec4 a = projectionMatrix * modelViewMatrix * vec4(uA, 1.0), b = projectionMatrix * modelViewMatrix * vec4(uB, 1.0);
        if (a.w < 0.05) a = mix(a, b, (0.05 - a.w) / max(b.w - a.w, 1e-3)); if (b.w < 0.05) b = mix(b, a, (0.05 - b.w) / max(a.w - b.w, 1e-3));   /* カメラの後ろへ抜ける端は手前で切る */
        vec2 d = (b.xy / b.w - a.xy / a.w) * uRes; float L = length(d); vec2 tn = L > 1e-3 ? d / L : vec2(1.0, 0.0), nn = vec2(-tn.y, tn.x);
        vec4 c = mix(a, b, s), mid = mix(a, b, uMid); float cr = crack(s); vCr = cr; float fr = ISD * smoothstep(0.25, 0.9, mid.w - c.w) * (1.0 - smoothstep(0.3, 0.7, cr)); vFr = fr;   /* 人物より手前（カメラ側）を通る所 */
        float hw = (uDpr * (9.0 + 26.0 * cr) + uRes.y * 0.006 * cr) * (1.0 - 0.6 * fr); vHW = hw; vD = sd * hw;
        c.xy += nn * sd * hw / uRes * 2.0 * c.w; { float zv = c.w - ISD * 0.3 * smoothstep(0.15, 0.6, cr); c.z = (projectionMatrix[2][2] * -zv + projectionMatrix[3][2]) / zv * c.w; } gl_Position = c; }`,   // 裂け目の所だけ深さを 0.45 m 手前へ（体の中に沈めない）。線の残りは深さで人物の体の後ろ・中を抜ける（docs/155 §9.1、docs/132 §28）
    fragmentShader: `uniform float uT, uMid, uDpr, uG; uniform vec3 uGold; varying float vS, vD, vHW, vCr, vFr; void main(){ float d = abs(vD) / uDpr;
      float head = smoothstep(0.0, 0.06, uT), tail = smoothstep(0.30, 0.62, uT); if (vS > head * 1.02 || vS < tail * 1.02 - 0.02) discard;   // 頭が 0.06 秒で走り抜け、0.3 秒から端から消える
      float near = exp(-pow((vS - uMid) / 0.25, 2.0)), ends = smoothstep(0.0, 0.08, vS) * smoothstep(0.0, 0.08, 1.0 - vS);
      float core = exp(-d * d / 1.6) * (2.6 + 3.0 * near) * (1.0 - smoothstep(0.4, 0.7, uT)), glow = exp(-d / 3.5) * 0.55 * (0.5 + near), cr = vCr * (exp(-d * d / (vHW * vHW / uDpr / uDpr * 0.06)) * 3.0 + exp(-d / (vHW / uDpr * 0.3)) * 0.35);   /* 裂け目＝細長い切れ目（丸い光にしない） */
      float hot = exp(-pow((vS - head) / 0.03, 2.0)) * (1.0 - head * 0.6);   /* 走っている頭の白い閃き */
      vec3 c = vec3(1.0, 0.96, 0.88) * (core + hot * 4.0 + vCr * exp(-d * d / 3.0) * 3.0) * 2.4 + uGold * (glow * 0.6 + cr);
      gl_FragColor = vec4(c * ends * uG * (1.0 - 0.7 * vFr), 0.0); }`,
  }, ADD));
  const pierce = new THREE.Mesh(gL, mL); pierce.frustumCulled = false; pierce.renderOrder = 25; pierce.visible = false; group.add(pierce);
  const WINDC = new THREE.Color(1.6, 3.2, 2.6);
  const GOLD0 = new THREE.Color(9.0, 5.4, 1.5), GOLD_TH = new THREE.Color(4.2, 6.2, 10.0);
  const PI = { on: false, t: 0, sparked: false, a: V(), b: V(), at: -9 };
  const _pa = V(), _pb = V(), _dl = V();
  const pierceGo = (center, dir) => { _dl.copy(dir); _dl.y = 0; if (_dl.lengthSq() < 1e-6) _dl.set(1, 0, 0); _dl.normalize(); if (Math.random() < 0.5) _dl.negate(); _dl.y = -0.5; _dl.normalize();   // 袈裟（斜め下へ）に体を通る
    _pa.copy(center).addScaledVector(_dl, -2.6); _pb.copy(center).addScaledVector(_dl, 5.0); ride.worldToLocal(PI.a.copy(_pa)); ride.worldToLocal(PI.b.copy(_pb));
    mL.uniforms.uA.value.copy(PI.a); mL.uniforms.uB.value.copy(PI.b); mL.uniforms.uMid.value = 2.6 / 7.6; PI.on = true; PI.t = 0; PI.sparked = false; PI.sliced = false; PI.at = clock; pierce.visible = true; X.stat.pierce++; const ja = JF ? jA() : null; PI.alt = ja === 'fire' || ja === 'wind' || ja === 'thunder';   /* 雷も金の一閃の帯を隠し、jfx の折れた雷（killBolt）に任せる（青白の真っ直ぐな帯が、画を横切る直線に読めた。統括 2026-12-11） */ PI.th = ja === 'thunder'; mL.uniforms.uGold.value.copy(PI.th ? GOLD_TH : GOLD0); if (PI.alt) pierce.visible = false;   /* 布都御魂：一閃を青白に寄せる */ if (ja) JF.kill(ja, PI.a, PI.b);   // 炎・風：金の一閃を属性の一閃に置き換える（画面の裂け目は残す）
    if (PI.alt) {} else if (SP) SP.emit(center, _dl, 'kill', wet()); else burst(center, 60, [9.0, 8.6, 7.6], { speed: 16, life: 0.5 }); if (cam && cam.shakeBy) cam.shakeBy(0.1); };
  const pierceTick = (rdt) => { if (!PI.on) return; if (PI.alt) pierce.visible = false; PI.t += rdt; mL.uniforms.uT.value = PI.t; mL.uniforms.uG.value = fx.gain;
    if (!PI.sliced) { PI.sliced = true; if (SLV && o.post && o.post.slice) { const mk = cam && cam.motK ? cam.motK('shake') : 1, P = SLICE[SLV], mm = mk <= 0 ? 0.25 : mk < 1 ? 0.45 : 1;   // 揺れを抑える設定ではずれを小さく
        ride.localToWorld(_pa.copy(PI.a).lerp(PI.b, 2.6 / 7.6 - 0.05)); ride.localToWorld(_pb.copy(PI.a).lerp(PI.b, 2.6 / 7.6 + 0.05)); o.post.slice(_pa, _pb, P.px * mm, P.n, P.dim); } }
    if (!PI.sparked && PI.t >= 0.12) { PI.sparked = true; _pa.copy(PI.a).lerp(PI.b, 2.6 / 7.6 - 0.12); _pb.copy(PI.a).lerp(PI.b, 2.6 / 7.6 + 0.12); if (!PI.alt) along(_pa, _pb, 150, PI.th ? [4.0, 6.0, 9.5] : [9.0, 5.6, 1.8]);   // 裂けた所から金の火の粉
      if (cam) { if (cam.shakeBy) cam.shakeBy(0.16); if (cam.kick) cam.kick(0.5); } if (FE && FE.kick) FE.kick(0.35, 0.18); if (fx.lightAt) { ride.localToWorld(_q.copy(PI.a).lerp(PI.b, 2.6 / 7.6)); fx.lightAt(_q, PI.alt ? COL.white : PI.th ? COL.ice : COL.gold, 0.9, 0.35); } }
    if (PI.t > 0.8) { PI.on = false; pierce.visible = false; } };

  // ───── fx の口を包む ─────
  const A11Y = (() => { try { return window.RIDE.query.get('a11y') !== '0'; } catch (e) { return true; } })();   // A6：色だけの合図に動きの違いを足す（?a11y=0 で前）
  let blinkAt = -9; const blinkP = V();
  const feelOff = () => { const F = window.RIDE && window.RIDE.feel; return !!(F && !F.hit); };   // ?feel で当たりの層を外した時は足さない（docs/101 の比べを壊さない）
  const W = (name, fn) => { const f0 = fx[name]; if (typeof f0 !== 'function') return; const g = function (...a) { return fn(f0, this, a); }; fx[name] = g; };
  const PARRY_N = { parry: 150, perfect: 260, clang: 110, ice: 130, dull: 60, gold: 120, amber: 100 };   // 第 2 回：数を減らし（中心の白い塊が体を隠した）、手応えは長い筋と揺れで
  const PCOL = { parry: [8.4, 8.2, 7.8], perfect: [9.0, 8.8, 8.2], clang: [8.4, 7.0, 5.0], ice: [4.4, 6.4, 9.0], dull: [6.0, 4.6, 3.0], gold: [9.0, 5.6, 1.8], amber: [7.4, 5.6, 3.4], bruise: [3.0, 3.2, 8.0] };
  W('burst', (f0, me, a) => { const [pos, oo = {}] = a; const rp0 = oo.ramp || 'parry';
    if (SP && pos && !(fx.off && fx.off.sparks) && !feelOff() && (rp0 === 'parry' || rp0 === 'perfect' || rp0 === 'clang' || rp0 === 'dull')) {   // 鋼の火花に置き換える（前の放射の粒は出さない）
      if (rp0 === 'parry' || rp0 === 'perfect') auraGo(0, o.hero, rp0);   // 体に纏う：弾きの成功（はっきり）・一拍の成功（一番強く長く）
      const pf = rp0 === 'perfect', strong = rp0 === 'parry' || pf, d = strong ? parryDir(_sd, oo.axis) : (swingDir(_sd) || parryDir(_sd, oo.axis)); const ja = strong ? jA() : null; if (ja !== 'fire' && ja !== 'wind') SP.emit(pos, d, rp0, wet(), ja === 'thunder' ? 0.5 : 1); else SP.last = SP.clock;   /* 火花を出さない時も「今弾いた」を立てる＝白い大きなフレアと十字の筋を出さない */ if (ja) JF.parry(ja, pos, oo.axis, pf, d, wet()); if (ja === 'wind' && fx.flash) { ride.worldToLocal(_q.copy(pos)); fx.flash(_q, WINDC, pf ? 0.5 : 0.38, 0.7); }   /* 白い大フレアの代わりに、一瞬だけ淡い青緑の閃き */   // 神器刀：鋼の火花を属性の形に置き換える（雷は半分、炎・風は全部。予算は同じ）
      if (strong && cam) { if (cam.shakeBy) cam.shakeBy(pf ? 0.12 : 0.08); if (cam.kick) cam.kick(pf ? 0.45 : 0.28); } if (strong && FE && FE.kick) FE.kick(pf ? 0.3 : 0.2, 0.1); if (fx.lightAt) fx.lightAt(pos, COL.white, pf ? 0.6 : 0.45, 0.12);
      return undefined; }
    if (A11Y && rp0 === 'ice' && pos && !(fx.off && fx.off.sparks) && !feelOff()) { burst(pos, 46, PCOL.ice || PCOL.parry, { speed: 4.2, life: 0.5, fall: 1, rays: 0 }); blinkAt = clock + 0.1; ride.worldToLocal(blinkP.copy(pos)); return undefined; }   // A6（docs/132 §30）：弾かれた（青白）は色だけでなく動きで分ける＝外へ散らず、下へこぼれ落ちる＋閃きが 2 度またたく（弾いた火花は外へ長く飛ぶ）
    const r = f0.apply(me, a); if (!pos || (fx.off && fx.off.sparks) || feelOff()) return r; const rp = oo.ramp || 'parry', n = PARRY_N[rp] || Math.round((oo.n || 20) * 1.3), col = PCOL[rp] || PCOL.parry;
    const pf = rp === 'perfect', strong = rp === 'parry' || pf; burst(pos, n, col, { axis: oo.axis, speed: pf ? 16 : strong ? 13.5 : 9, life: pf ? 0.95 : strong ? 0.8 : 0.6, emb: pf ? 1.4 : 1, rays: strong ? 0.26 : 0.1 });
    if (strong && cam) { if (cam.shakeBy) cam.shakeBy(pf ? 0.12 : 0.08); if (cam.kick) cam.kick(pf ? 0.45 : 0.28); } if (strong && FE && FE.kick) FE.kick(pf ? 0.3 : 0.2, 0.1);   // 画面の揺れと露出の跳ね（光の瞬き）
    return r; });
  // 主人公の振り：刃の軌跡の始まり（present.js の各技・居合）で、刃の先を追い始める。k（強さ）で種類を分ける
  W('trailStart', (f0, me, a) => { const r = f0.apply(me, a); const [color, dur = 0.3, k = 1, , , oo = {}] = a; const hero = o.hero; if (!hero || feelOff()) return r;
    const kind = oo.hot ? 'kill' : k <= 0.3 ? 'parry' : (oo.wide || 0) >= 0.4 ? 'big' : 'swing'; if (kind === 'parry') return r;   // 弾きの刃は短すぎて弧にならない（火花が主役）
    auraGo(0, hero, kind === 'kill' ? 'kill' : 'swing');   // 体に纏う：振り（控えめ）
    if (kind === 'kill' && (tH.kind === 'kill' && (tH.on || tH.set))) return r; startTrack(tH, hero, kind, Math.min(0.6, dur) + 0.1, null); if (JF) JF.swing(jA(), kind, dur); return r; });
  // 斬れた（k ≧ 1）：今の組を熱くし、相手の胸から琥珀の火花
  W('trailTint', (f0, me, a) => { const r = f0.apply(me, a); const [, k = 1] = a; if (feelOff()) return r; const S = tH.set;
    if (k >= 1) { if (S) { S.hot = 1; S.age = Math.min(S.age, 0.05); S.rt = 0; } if (JF) JF.hit(); const e = o.getEnemy && o.getEnemy(); if (e && e.chest && e.root && e.root.visible) { e.chest(_q); if (SP) { const ln = _c1.set(0, 0, 0); if (o.hero && o.hero.chest) { o.hero.chest(_c2); ln.subVectors(_c2, _q).setY(0); if (ln.lengthSq() > 1e-6) ln.normalize(); }   // ln＝相手 → 主人公（水平）
      const d = swingDir(_sd) || _sd.set(1, 0.3, 0).normalize(); const sd = _c2.set(-ln.z, 0, ln.x); if (sd.dot(d) < 0) sd.negate();   // sd＝二人の横（刃の抜ける側）。swingDir は _sa・_st を使うので、ここでは別の入れ物を使う
      camera.getWorldPosition(_c3); _c3.sub(_q).normalize(); d.multiplyScalar(0.5).addScaledVector(sd, 0.7).addScaledVector(_c3, 0.35); d.y = Math.min(d.y, 0.05); d.normalize(); _q.addScaledVector(sd, 0.28).addScaledVector(ln, 0.12);   /* 胸の横の縁から、刃の抜ける向き＋横＋少しカメラへ（危なさ） */
      SP.emit(_q, d, 'cut', wet()); } else burst(_q, 120, PCOL.amber, { speed: 9, life: 0.7 }); if (cam && cam.shakeBy) cam.shakeBy(0.07); } }
    else if (S) S.k = 0.55;   // 空振り・弾かれ：弧は残すが暗く
    return r; });
  // とどめ：光の一線（finLine、長いもの）を貫く一閃に置き換える。直後の背の光・横一文字・反り返りの金のフレア（光の玉）は出さない
  W('finLine', (f0, me, a) => { const [center, , dur = 0.9, dir] = a; if (dur <= 0.25 || feelOff()) return f0.apply(me, a); const c = center.isVector3 ? center : null; if (!c) return f0.apply(me, a);
    pierceGo(c, dir || V(1, 0, 0)); return undefined; });
  const eat = () => PI.on && clock - PI.at < 0.9;
  // 鋼の火花の時：接点の全方向の白い筋（present.js の fx.streak の parry・perfect）と大きな白いフレアは出さない（等方の星に見えた。接点の閃きは spark2 の 1〜2 コマの小さな白）
  const spNow = () => SP && SP.clock - SP.last < 0.05;
  W('streak', (f0, me, a) => { const rp = a[6]; if (SP && (rp === 'parry' || rp === 'perfect')) return undefined; return f0.apply(me, a); });
  W('backGlow', (f0, me, a) => (eat() ? undefined : f0.apply(me, a)));
  W('slash', (f0, me, a) => (eat() ? undefined : f0.apply(me, a)));
  W('flare', (f0, me, a) => { const c = a[1]; if ((eat() && c === COL.gold) || (spNow() && (c === COL.white || c === COL.crimson))) return { m: { material: {} } }; return f0.apply(me, a); });
  // 毎コマ
  let foeId = null, killPa = null, guardPa = null;
  W('update', (f0, me, a) => { const r = f0.apply(me, a); const [rdt, ctx = {}] = a; realDt = Math.min(0.05, rdt || 0); const held = fx.held && fx.held(), dt = held ? rdt * 0.12 : rdt * Math.max(0.45, ctx.scale || 1); clock += dt;
    // 相手の振り：着弾の直前から追う
    const S = ctx.sim, e = ctx.enemy, act = S && S.action; if (S && e && e.tip && S.mode === 'attack' && act && !(S.E && S.E.yumi) && act !== foeId && S.gt >= act.T - 0.13) { foeId = act; startTrack(tE, e, 'foe', Math.max(0.08, act.T - S.gt) + 0.06, act); if (FOEAURA) auraGo(1, e, 'foe'); }   // 打ち下ろし（着弾の 0.13 秒前から）を追う。振りかぶりで出すと弧が頭の上に浮いた（第 2 回）
    const pa = S && S.pa; if (pa && pa.kind === 'deflect' && pa !== guardPa && o.hero) { guardPa = pa; auraGo(0, o.hero, 'swing'); }   // 構え（弾く振り）の始まりから巻き始める＝当たりの前から見えている
    if (pa && pa.kind === 'issen' && pa !== killPa && o.hero && !feelOff()) { killPa = pa; startTrack(tH, o.hero, 'kill', 0.5, pa); if (JF) JF.swing(jA(), 'kill', 0.5); }   // とどめの一閃：振り始めから追う（刃が抜けたコマの trailStart では振りが終わっている）
    auraTick(dt);
    if (TRAIL2 && SLM) { const ms = SLM; for (let i = 0; i < ms.length; i++) ms[i].visible = false; }   // 纏う剣筋の時：fx.js の刃の軌跡の帯・刃の先の線・斬れた時の三日月（太い束に見えた）は描かない
    if (blinkAt > 0 && clock >= blinkAt) { blinkAt = -9; if (fx.flash) fx.flash(blinkP, COL.ice, 0.42, 0.8); }   // 2 度目のまたたき
    track(tH, dt); track(tE, dt); ribTick(dt); if (JF) { JF.gain(fx.gain); JF.update(realDt); } pierceTick(rdt); if (SP) SP.update(dt);
    mP.uniforms.uT.value = clock; mP.uniforms.uG.value = fx.gain;
    if (pHi >= pLo) { for (const at of IATT) { at.clearUpdateRanges(); at.addUpdateRange(pLo * 4, (pHi - pLo + 1) * 4); at.needsUpdate = true; } pLo = NP; pHi = -1; }
    if (parts.visible && clock - lastBurst > 2.2) parts.visible = false;
    return r; });
  W('setRes', (f0, me, a) => { const r = f0.apply(me, a); const [w, h, dpr] = a; if (JF) JF.setRes(w, h, dpr); mP.uniforms.uRes.value.set(w, h); mL.uniforms.uRes.value.set(w, h); mT2.uniforms.uRes.value.set(w, h); mA.uniforms.uRes.value.set(w, h); if (SP) SP.setRes(w, h, dpr); if (dpr) { mP.uniforms.uDpr.value = dpr; mL.uniforms.uDpr.value = dpr; mT2.uniforms.uDpr.value = dpr; mA.uniforms.uDpr.value = dpr; } return r; });
  W('clear', (f0, me, a) => { const r = f0.apply(me, a); if (JF) JF.clear(); for (const S of sets) S.on = false; for (const A of AUR) { A.on = false; aU[A.i][0].w = 0; } aura.visible = false; tH.on = tE.on = false; PI.on = false; pierce.visible = false; ribbon.visible = false; for (let i = 0; i < NP; i++) iB.array[i * 4 + 3] = -1; iB.needsUpdate = true; parts.visible = false; if (SP) SP.clear(); return r; });
  if (o.res) { const [w, h, dpr] = o.res(); mP.uniforms.uRes.value.set(w, h); mL.uniforms.uRes.value.set(w, h); mT2.uniforms.uRes.value.set(w, h); mA.uniforms.uRes.value.set(w, h); mP.uniforms.uDpr.value = mL.uniforms.uDpr.value = mT2.uniforms.uDpr.value = mA.uniforms.uDpr.value = dpr || 1; if (SP) SP.setRes(w, h, dpr || 1); if (JF) JF.setRes(w, h, dpr || 1); }
  if (fx.parts) { const p0 = fx.parts; fx.parts = () => Object.assign(p0(), { 剣筋の束: ribbon, 火花の粒: parts, 貫く一閃: pierce }); }
  X.burst = burst; X.pierce = pierceGo; X.sets = sets;
  return X;
}
