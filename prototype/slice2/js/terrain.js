// terrain.js：道の高低差（docs/137 §2）。上り・下り・段（落ちる・上がる）を一つの表で書き、絵（mat.js の bendW）・乗り物の高さ・人物の足元・カメラ・流れの速さへ渡す。
//   ・世界は平らなまま作り、描く時だけ頂点を上下させる（S1 の坂の曲げと同じ流儀）。上げ下げは「主人公の板の高さ」を 0 とした相対：y += H(z) − ref。
//     乗り物・人物・カメラ・模擬は平らな座標のまま動く（combat の x・z は触らない）。人物の足元だけ H(その z) − ref を足す（present.js の place）。
//   ・高さの無いステージ（表に terrain が無い、または ?terrain=0）では何も作らない（TR_ON=false）。mat.js はシェーダーの文字列を変えない＝S1〜S5 は前と同じ絵。
//   ・表（ステージの定義 terrain.segs）：{ k: 'flat'|'slope', len, g（勾配。下り＝負）, fight（その組の帯なら組の番号 0〜10） } と { k: 'step', dh（上がる＝正、落ちる＝負） }。
//     勾配は 8m の幅でならしてつなぐ。段は 0.5m の内で一気に変わる（石段・擁壁の据え物が上を覆う）。
//   ・拍合わせ（§2.5）：戦いの帯の長さは、その組の勝つまでの秒の見込み（fightSec）× 流れの速さで決まる。戦いが長引けば流れを遅く（最小 0.35 倍）、戦いの外では次の帯まで速く（最大 1.6 倍）。
//   URL：?terrain=0（切る）、?tr=test（S1 の街の上に試しの地形：上り・下り・段の上下を全部含む）、?trmin=0.35（拍合わせの最小の倍）
import * as THREE from 'three';
import { TSUJI, EYEQ } from './tsuji.js';

const R = window.RIDE = window.RIDE || {}, Q = R.query || new URLSearchParams(location.search);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// 試しの地形（?tr=test）：平ら → 下り → 落ちる段 → 上り → 上がる段 → 峠 → 下り。戦いの帯は勾配一定
const TEST = { segs: [
  { k: 'flat', len: 60 }, { k: 'flat', len: 120, fight: 0 }, { k: 'slope', len: 40, g: -0.1 }, { k: 'step', dh: -2.4 },
  { k: 'slope', len: 140, g: -0.05, fight: 1 }, { k: 'step', dh: -1.5 }, { k: 'flat', len: 140, fight: 2 }, { k: 'slope', len: 50, g: 0.08 }, { k: 'step', dh: 1.5 },
  { k: 'slope', len: 140, g: 0.05, fight: 3 }, { k: 'slope', len: 30, g: 0.1 }, { k: 'slope', len: 30, g: -0.1 }, { k: 'slope', len: 140, g: -0.06, fight: 4 },
  { k: 'step', dh: -3.2 }, { k: 'slope', len: 150, g: -0.08, fight: 5 }, { k: 'flat', len: 150, fight: 6 }, { k: 'slope', len: 150, g: 0.04, fight: 7 },
  { k: 'step', dh: -1.6 }, { k: 'slope', len: 150, g: -0.04, fight: 8 }, { k: 'flat', len: 150, fight: 9 }, { k: 'slope', len: 40, g: -0.1 }, { k: 'slope', len: 220, g: -0.03, fight: 10 }, { k: 'flat', len: 400 } ], fightSec: 24 };

const DEF = (() => { const S = R.stages, d = S && S.current; if (Q.get('terrain') === '0') return null;
  if (Q.get('tr') === 'test' && S && S.n === 1 && !S.ring) return TEST;
  if (TSUJI && S && S.n === 1 && !S.ring) return { segs: [{ k: 'flat', len: 200 }], fightSec: 24 };   // ?tworld=1（docs/160）：仮の平らな表。街の区間の長さが分かった後に main.js が T.rebuild で並びの表に作り直す
  return d && d.terrain ? d.terrain : null; })();
export const TR_ON = !!DEF;
// 横の帯（?lane=1）：帯の間だけ谷側の柵（町の繰り返しの形）を地面の下へ畳む（水路が遊ぶ視点から見えるように。統括 2026-12-11）。切の時はシェーダーの文字列を変えない
export const LANE_ON = TR_ON && Q.get('lane') !== '0' && !!(DEF.lanes && DEF.lanes.some((l) => l.fold));   // 畳むシェーダーは表の lane に fold（畳む x の範囲）がある時だけ（S6。S7 の屋根の帯は畳まない）

// 見晴らし台（S6 の峠、統括 2026-12-11 の案 A）：表の terrain.view＝{ a, b（道のり）, x: [内, 外] } の間、谷側の町の繰り返しの形（柵・灯籠・家・段々）を地面の下へ畳む。?s6view=0 で切る
export const VIEW_ON = TR_ON && Q.get('s6view') !== '0' && !!DEF.view;
export const TR_DEF = TR_ON ? '#ifndef TERRAIN\n#define TERRAIN 1\n#endif\n' + (LANE_ON ? '#ifndef TERRAIN_LANE\n#define TERRAIN_LANE 1\n#endif\n' : '') + (VIEW_ON ? '#ifndef TERRAIN_VIEW\n#define TERRAIN_VIEW 1\n#endif\n' : '') : '';
// GLSL：bendW の中で使う。z（世界）→ 高さ。uTerrP＝(始まりの z, 1/刻み, 標本の数, ref＝主人公の板の高さ)。標本は 2 つを読んで自分で混ぜる（浮動小数の線形の絞りに頼らない）
export const GLSL_TERRAIN = TR_ON ? /* glsl */`
uniform sampler2D uTerr; uniform vec4 uTerrP, uTerrX;   // uTerrX＝帯の伸び（docs/137 §2.5）：(伸ばし始める所 cut, 伸びた長さ E, その分の高さ g·E, 全体の足し C)
float tAnc = 0.0;
#ifdef TERRAIN_VIEW
uniform vec4 uViewZ;   // 見晴らし台の世界の z（遠い・近い）、畳む side·x の内・外
#endif
#ifdef TERRAIN_LANE
uniform vec4 uLaneZ, uLaneX;   // 帯の世界の z（遠い・近い）、畳む x の範囲（side·x の内・外、side、0）
#endif   // 据える z のずれ（家は据える所の高さでまるごと上下する。aAnc を持たない形は 0＝頂点ごと）
float terrH(float z){ float ss = uTerrP.x - z, add = uTerrX.w; if (ss > uTerrX.x) { ss -= uTerrX.y; add += uTerrX.z; }
  float u = clamp(ss * uTerrP.y, 0.0, uTerrP.z - 1.001); float i0 = floor(u);
  vec2 a = texelFetch(uTerr, ivec2(int(i0), 0), 0).rg, b = texelFetch(uTerr, ivec2(int(i0) + 1, 0), 0).rg; vec2 v = mix(a, b, u - i0);
  return v.x + add - (tAnc == 0.0 ? v.y : 0.0);   // 頂点ごとに沿う形（路面・地面・塀）は石段の下へ沈める（石段の据え物が上を覆う。g＝沈める深さ）。据えた形は沈めない
}
` : '';

// ───────── 表 → 高さの列 ─────────
let STEP = 0.5;   // 標本の刻み（m）。?tworld=1 だけ T.rebuild で def.step（1m）に替える（7km の表を 8,000 画素に収める）
function build(def) {
  const segs = def.segs || [], back = 400;   // 始まりより後ろ（+z）も 400m 平らに敷く（後ろを向いた画）
  // 段：落ちる段で 1m より高い物は石段（蹴上げ 0.3m・踏み面 0.36m の斜面で下る。主人公は縁で宙へ出て越える）、他は 0.5m の内で一気に変わる（崖・擁壁）。run で長さを上書きできる
  const runOf = (sg) => (sg.run != null ? sg.run : sg.dh <= -1 && sg.stairs !== false ? Math.max(1, Math.round(-sg.dh / 0.3)) * 0.36 : 0.5);
  let total = back; for (const s of segs) total += s.k === 'step' ? runOf(s) : s.len;
  const n = Math.min(16384, Math.ceil((total + 600) / STEP) + 2), g = new Float32Array(n), steps = [], bands = [], kSegs = [];
  let s0 = back; for (const sg of segs) {
    if (sg.k === 'step') { const run = runOf(sg); steps.push({ s: s0, dh: sg.dh, run, stairs: run > 0.5 && !sg.jump, minor: Math.abs(sg.dh) < 0.5 && !sg.jump, gate: sg.gate || null, jump: !!sg.jump }); s0 += run; continue; }   // jump：割れ目（?eye=1、docs/173）。主人公は跳んで渡る（段の高さの差の向きに依らず）   // minor：帯の中の低い段差（板で越える。拍合わせで守らない）
    const i0 = Math.round(s0 / STEP), i1 = Math.round((s0 + sg.len) / STEP);
    for (let i = i0; i < i1 && i < n; i++) g[i] = sg.g || 0;
    if (sg.fightK != null) kSegs.push({ a: s0 - back, b: s0 + sg.len - back, k: sg.fightK });   // 戦いの間の流れの倍（峠の上り、ST7 #21・統括：止めない、上りで 35〜50% へ）。b＝棟（越えた合図）
    if (sg.fight != null) { if (bands[sg.fight]) bands[sg.fight].b = s0 + sg.len - back; else bands[sg.fight] = { a: s0 - back, b: s0 + sg.len - back, g: sg.g || 0 }; }   // 同じ組の帯が低い段差で分かれていても 1 つの帯
    s0 += sg.len; }
  // 勾配を 8m の幅でならす（段は別）
  const W = Math.round(4 / STEP), gs = new Float32Array(n); let acc = 0; for (let i = 0; i < n; i++) { acc += g[i] - (i - 2 * W - 1 >= 0 ? g[i - 2 * W - 1] : 0); gs[Math.max(0, i - W)] = acc / (2 * W + 1); }
  const h = new Float32Array(n), dip = new Float32Array(n);   // s が進む（世界の −z）と y += g·刻み（下り＝g<0 で下がる）。段は run の間に一直線に dh
  { let yy = 0; for (let i = 0; i < n; i++) { const s = i * STEP; let st = 0; for (const x of steps) { if (s >= x.s + x.run) st += x.dh; else if (s > x.s) { st += x.dh * (s - x.s) / x.run; if (x.stairs) dip[i] = 0.42; } } h[i] = yy + st; yy += gs[i] * STEP; } }
  // 始まり（s＝back）の高さを 0 にそろえる
  const h0 = h[Math.round(back / STEP)]; const rg = new Float32Array(n * 2); for (let i = 0; i < n; i++) { h[i] -= h0; rg[i * 2] = h[i]; rg[i * 2 + 1] = dip[i]; }
  return { h, rg, n, back, steps: steps.map((x) => ({ s: x.s - back, dh: x.dh, run: x.run, stairs: x.stairs, minor: x.minor, gate: x.gate, jump: x.jump })), bands, kSegs, total: total - back };
}

const T = R.terrain = { on: TR_ON, def: DEF, ref: 0 };
if (TR_ON) {
  let P = build(DEF);   // let：?tworld=1 だけ T.rebuild で作り直す（下の関数は P を読む）
  Object.assign(T, P);
  // 世界の z ⇔ 道のり s：s＝(zs − z)。zs は始まりの世界の z（main.js が乗り物の始まりに合わせる。負けて 1 戦目へ戻る時は付け直す）
  T.zs = -120;
  const tex = new THREE.DataTexture(P.rg, P.n, 1, THREE.RGFormat, THREE.FloatType); tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
  T.uniforms = { uTerr: { value: tex }, uTerrP: { value: new THREE.Vector4(T.zs + P.back, 1 / STEP, P.n, 0) }, uTerrX: { value: new THREE.Vector4(1e9, 0, 0, 0) }, uShadeH: { value: 1e5 }, uLaneZ: { value: new THREE.Vector4(1e9, -1e9, 0, 0) }, uLaneX: { value: new THREE.Vector4(5.2, 5.9, -1, 0) }, uViewZ: { value: new THREE.Vector4(1e9, -1e9, 99, 99) } };   // uShadeH：後ろの尾根の影の縁の世界の z（これより +z＝山の側は影。ステージが動かす。既定は全部日向）
  const hAtS = (s) => { const u = clamp((s + P.back) / STEP, 0, P.n - 1.001), i = Math.floor(u); return P.h[i] + (P.h[i + 1] - P.h[i]) * (u - i); };
  T.hS = hAtS;   // 道のり s（表の上の位置）の高さ
  // 帯の伸び（docs/137 §2.5）：戦いが長引いて次の段が近づいたら、今の帯（勾配一定）を cut から E だけ延ばし、その先の道を前へずらす。足元の勾配は変わらないので近くの画は動かない。
  //   X＝{ cut：世界の道のり, E, gE：延ばした分の高さ, C：前に畳んだ分の高さの足し }。sOf は表の上の道のり（段・帯と比べる値）を返す
  const X = T.stretch = { cut: 1e9, E: 0, gE: 0, C: 0 };
  const wS = (z) => T.zs - z, cS = (sw) => (sw > X.cut ? sw - X.E : sw), hW = (sw) => hAtS(cS(sw)) + (sw > X.cut ? X.gE : 0) + X.C;
  const pushX = () => { T.uniforms.uTerrX.value.set(X.cut + P.back, X.E, X.gE, X.C); for (const f of T.onAnchor) f(T.zs - T.zs0 - X.E); };
  T.sOf = (z) => cS(wS(z));
  T.hEnd = () => hAtS(T.total) + X.gE + X.C;   // 道の終わりの高さ（世界の高さ＝帯の伸び gE と畳んだ足し C を含む。hS(total) だけでは伸びの分ずれる。docs/143 §2）
  T.h = (z) => hW(wS(z));
  T.slope = (z) => (hW(wS(z) + 0.4) - hW(wS(z) - 0.4)) / 0.8;   // 進む向きの勾配（上り＝正）
  // 伸ばす：今の帯 bd の終わり（表の上）が、主人公の前 lead m より近くならないように E を増やす（増えるだけ）
  T.stretchTo = (bd, z, lead) => { if (X.E > 0 && X.cut !== bd.b) { T.foldX(); } const sw = wS(z), need = sw + lead - bd.b;   /* 畳んだ後の位置で測る */ if (need <= X.E) return; X.cut = bd.b; X.E = need; X.gE = bd.g * need; pushX(); };
  // 畳む：伸びを道のりの付け直しに移す（その先の表の位置が元に戻る。高さの差は C に足す）。主人公が伸びた所を十分越えてから
  T.foldX = () => { if (!(X.E > 0)) return; const E = X.E, gE = X.gE; X.cut = 1e9; X.E = 0; X.gE = 0; X.C += gE; T.zs -= E; T.uniforms.uTerrP.value.x = T.zs + P.back; pushX(); };
  T.rel = (z) => T.h(z) - T.ref;   // 主人公の板の高さに対する、その z の地面の高さ（人物の足元・カメラ）
  T.eDh = 0; T.dh = () => T.eDh;   // 二人の高さの差（相手 − 主人公、m）。present.js が毎コマ書く。combat・カメラ・来かたが読む（docs/137 §2.6.1）
  const zOfS = (ss) => T.zs - (ss > X.cut ? ss + X.E : ss);   // 表の道のり → 世界の z（帯の伸び E を足す。ST7 #24）
  T.ledges = (z0, z1) => (DEF.ledges || []).filter((l) => { const z = zOfS(l.s); return z <= Math.max(z0, z1) && z >= Math.min(z0, z1); }).map((l) => Object.assign({ z: zOfS(l.s) }, l));   // 脇の高い段（{ s, side, h, len }）。降りる相手の来かたが読む
  // 横の帯（docs/137 §8.8、統括 2026-12-10）：組の帯の間だけ、道の片側（side・|x| > x）の地面を dy だけ上下させる（S6 の組 6＝水路沿いの上の道：谷側の水路が 1.2m 低い）。
  //   描く高さ（シェーダー）は変えない：脇の形はステージ（stage6.js）が dy を入れて作る。既定は切（?lane=1 で入る。統括 2026-12-10：EB の口が来たら既定を入に）
  T.lanes = Q.get('lane') === '0' ? [] : (DEF.lanes || []).filter((l) => P.bands[l.fight]).map((l) => Object.assign({ a: P.bands[l.fight].a - (l.pre || 0), b: P.bands[l.fight].b + (l.post || 0) }, l));
  // 帯の高さ：dyAfter があれば、帯の中の棟（fightK の区間の終わり、または表の ridgeAt＝帯の始まりからの m）を越えた所から dyAfter（S7 組 6：上り +1.0 → 棟の後 −1.0。ST7 #25）
  const ridgeS = (l) => { if (l._rs !== undefined) return l._rs; const q = P.kSegs.find((k) => k.b > l.a && k.b <= l.b + 0.5); return (l._rs = l.ridgeAt != null ? l.a + (l.pre || 0) + l.ridgeAt : q ? q.b : Infinity); };
  const dyAt = (l, s) => (l.dyAfter != null && s >= ridgeS(l) ? l.dyAfter : l.dy);
  T.laneDy = (x, z) => { if (!T.lanes.length) return 0; const s = T.sOf(z); for (const l of T.lanes) if (s >= l.a && s <= l.b && x * l.side > l.x) return dyAt(l, s); return 0; };   // その x・z の地面の足し（帯の外・道の上は 0）
  // EB の読む口（ledges と同じ形）：z0〜z1 にかかる帯ごとに { z：問いの中ほどに一番近い帯の中の z, side, h：dy, x0・x1：水路の縁と向こうの縁の x（side 込み）, w }
  T.lane = (z0, z1) => { const out = []; for (const l of T.lanes) { const za = zOfS(l.a), zb = zOfS(l.b), lo = Math.min(z0, z1), hi = Math.max(z0, z1); if (za < lo || zb > hi) continue; const zm = clamp((z0 + z1) / 2, zb, za), w = l.w || 1.6;
    out.push({ z: zm, side: l.side, h: dyAt(l, T.sOf(zm)), x0: l.side * l.x, x1: l.side * (l.x + w), w, fight: l.fight }); } return out; };
  //   combat（EB の並走の帯、docs/140 §13）が読む口：その z に帯があれば { dy, x：走る所の |x|（水路の中ほど）, side, edge：帯の縁の |x| }。相手の高さは combat の En.hy が持つ（人物の足元・dh へは combat から。ここでは足さない＝二重にしない）
  // 解きの合図（EB の combat が守りを解いた時に呼ぶ）：ridge（峠）なら、次の棟を越えるまで fightK の減速を外す＝板の速さで棟へ上がる
  T.onRelease = (d) => { if (d && d.ridge) F.relRidge = true; };
  T.ridgeAhead = (z) => { if (!P.kSegs.length) return null; const s = T.sOf(z); for (const q of P.kSegs) if (q.b > s - 0.5) return { ds: q.b - s, k: q.k, s: q.b }; return null; };   // 次の棟までの道のり（無ければ null）
  T.laneAt = (z) => { if (!T.lanes.length) return null; const s = T.sOf(z); for (const l of T.lanes) if (s >= l.a && s <= l.b) return { dy: dyAt(l, s), x: l.x + (l.w || 1.6) / 2, side: l.side, edge: l.x }; return null; };
  // 門のある段（docs/151、S6 の主の第二形）：表の step に gate:'名' があれば、その段は門が開くまで主人公の前 hold m より先に保つ（帯を伸ばす）。
  //   combat（主の第二形の drop2）が T.gateOpen(名) で開くと、段が近づいて来て主人公が縁で跳ぶ。T.gateZ(名)＝段の始まりの世界の z と run（段の長さ）
  const GATE = T.gates = {};
  T.gateOpen = (g) => { GATE[g] = true; };
  T.gateZ = (g) => { const st = P.steps.find((x) => x.gate === g); return st ? { z: zOfS(st.s), run: st.run, dh: st.dh, s: st.s } : null; };
  // ?tworld=1（docs/160・docs/150 §18.4）：表を作り直す（転がす窓）。def.zs＝新しい表の始まりの世界の z。高さは続ける：新しい表の始まりの高さを前の表で読み、畳んだ足し C に入れる。
  //   帯の伸び（cut・E）も新しい道のりへ写す（札の間に作り直しても、段の前で留まっている石段が跳ばない）
  if (TSUJI) T.rebuild = (def) => { const zsN = def.zs != null ? def.zs : T.zs, dz = zsN - T.zs, C = X.C + (T.built ? hAtS(-dz) : 0);
    T.def = def; STEP = def.step || STEP; P = build(def); { const { h, ...rest } = P; Object.assign(T, rest); }   /* h（高さの列）は写さない＝T.h（高さの関数）を上書きしない */ const t2 = new THREE.DataTexture(P.rg, P.n, 1, THREE.RGFormat, THREE.FloatType); t2.minFilter = t2.magFilter = THREE.NearestFilter; t2.generateMipmaps = false; t2.needsUpdate = true;
    const old = T.uniforms.uTerr.value; T.uniforms.uTerr.value = t2; if (old && old.dispose) old.dispose(); T.zs = zsN; T.zs0 = zsN; X.C = C; if (X.cut < 1e8) X.cut += dz; T.uniforms.uTerrP.value.set(T.zs + P.back, 1 / STEP, P.n, T.uniforms.uTerrP.value.w); T.lanes = []; T.built = true; pushX(); };
  T.zs0 = T.zs; T.onAnchor = [];   // 据え物（石段・擁壁の面・水路の壁）は zs0 で作り、付け直した分だけ群を動かす（stage6.js）
  T.anchor = (z) => { T.zs = z; X.cut = 1e9; X.E = 0; X.gE = 0; X.C = 0; T.uniforms.uTerrP.value.x = T.zs + P.back; pushX(); };
  // ?tworld=1：表の始まりは区間の頭にそろえたまま（付け直しで主人公の z へ動かさない）。畳む時も表をずらさず、伸びを捨てるだけ（石段の画は区間に据わっているので、ずらすと先の段が画とずれる。帯は平ら＝gE は 0）
  if (TSUJI) { T.anchor = () => { X.cut = 1e9; X.E = 0; X.gE = 0; pushX(); }; T.foldX = () => { if (!(X.E > 0)) return; X.C += X.gE; X.cut = 1e9; X.E = 0; X.gE = 0; pushX(); }; }

  // ── 主人公の板の高さ（地面に沿う・段で宙へ・上がる段の手前で跳ぶ）──
  const G = 9.8 * 1.25, B = T.body = { y: 0, vy: 0, air: false, land: 0, landV: 0, jumpT: -1 };
  T.step = (z, v, dt) => {   // z＝主人公の世界の z、v＝前へ進む速さ（m/秒）
    if (!(dt > 0)) return; const gr = T.h(z);
    if (!B.air) {
      // 上がる段の手前で跳ぶ（跳びの頂が段の縁の少し先に来るように）
      const s = T.sOf(z); for (const st of P.steps) { if (st.dh <= 0.05 && !st.jump) continue; const d = st.s - s; if (d < 0 || d > 30) continue;
        if (st.jump) { if (d > 2.5) continue; const s1 = st.s + st.run + 0.6; B.jp = { s0: s, s1, y0: B.y, y1: T.hS(s1) + X.C, H: 1.3 }; B.air = true; B.jumpT = 0; break; }   /* 割れ目（?eye=1、docs/173）：縁の 2.5m 手前で跳ぶ。弧は進んだ道のりで決める（当たりの止め・速さの変わりで割れ目の中に着かない） */
        const top = T.h(z - (d + st.run + 0.2)), rise = Math.max(0.3, top + 0.6 - B.y), vy = Math.sqrt(2 * G * rise), tUp = vy / G;   /* 頂は段の上の高さ＋0.6m（手前の上り坂で踏み切りが低い分も足す。ST7 の指摘） */ if (d <= v * tUp + 0.1) { B.air = true; B.vy = vy; B.jumpT = 0; break; } }
      if (!B.air) { const nv = (gr - B.y) / dt; if (gr < B.y - 0.05 && nv < B.vy - G * dt - 0.6) { B.air = true; } else { B.vy = nv; B.y = gr; } }   // 地面が重力より速く落ちたら宙へ（落ちる段・峠の縁）
    }
    if (!B.jp && !B.air && P.steps.length) { const s = T.sOf(z); for (const st of P.steps) if (st.jump && s > st.s && s < st.s + st.run) { const s1 = st.s + st.run + 0.6; B.jp = { s0: s, s1, y0: B.y, y1: T.hS(s1) + X.C, H: 0.8 }; B.air = true; B.jumpT = 0; break; } }   // 割れ目に地面のまま入った時（取りこぼし）：その場から弧で渡る
    if (B.jp) { const J = B.jp, s = T.sOf(z), u = Math.min(1, Math.max(0, (s - J.s0) / Math.max(0.1, J.s1 - J.s0))), y = J.y0 + (J.y1 - J.y0) * u + J.H * 4 * u * (1 - u); B.vy = (y - B.y) / dt; B.y = y; if (B.jumpT >= 0) B.jumpT += dt;
      if (u >= 1) { B.jp = null; B.landV = Math.max(2.5, -B.vy); B.land = 1; B.y = T.h(z); B.vy = 0; B.air = false; B.jumpT = -1; if (R.bus) R.bus.emit('terrain:land', { v: B.landV }); } T.ref = B.y; T.uniforms.uTerrP.value.w = B.y; return; }
    if (B.air) { B.vy -= G * dt; B.y += B.vy * dt; if (B.jumpT >= 0) B.jumpT += dt;
      if (B.y <= gr && B.vy <= 0) { B.landV = -B.vy; B.land = 1; B.y = gr; B.vy = T.slope(z) * v;   /* 着地：坂に沿う縦の速さから続ける（0 にすると下り坂で宙を繰り返した） */ B.air = false; B.jumpT = -1; if (R.bus) R.bus.emit('terrain:land', { v: B.landV }); } }
    if (B.land > 0) B.land = Math.max(0, B.land - dt / 0.18);
    T.ref = B.y; T.uniforms.uTerrP.value.w = B.y;
  };
  T.reset = (z) => { T.anchor(z + 0); B.y = T.h(z); B.vy = 0; B.air = false; B.jp = null; B.land = 0; T.ref = B.y; T.uniforms.uTerrP.value.w = B.y; };

  // ── 拍合わせと坂の速さ（§2.5・§2.10）──
  const ALL = (!!DEF.stretchAll || Q.get('trall') === '1') && Q.get('trstretch') !== '0', ALL_LEAD = DEF.stretchLead || 20, KOFF = Q.get('fightk') === '0', MIN = Q.has('trmin') ? +Q.get('trmin') : 0.35, MAX = 1.6, FS = DEF.fightSec || 24, STRETCH = Q.get('trstretch') !== '0';
  const THOLD = TSUJI ? (Q.has('thold') ? +Q.get('thold') : 0.6) : MIN;   // ?tworld=1：段の前・組の間の流れの下限（docs/160 §8）
  const F = T.flow = { k: 1, set: -1, inFight: false, t0: 0, slopeK: 1, gov: 1 };
  if (R.bus) {
    R.bus.on('duel:start', (d) => { if (!d) return; if (d.restart || (d.set === 0 && d.n === 0 && F.set > 0)) { /* 負けて戻る：高さを戻り先の組（チェックポイント・続き）の帯の始まりへ付け直す（前は常に 1 組目の帯＝docs/143 §2 の見込み） */ T.wantReset = true; T.wantSet = d.set | 0; F.relRidge = false; F.prevS = null; }
      if (d.set !== F.set) { F.set = d.set; F.t0 = R.time ? R.time.real : 0; F.fresh = true; } if (d.restart || d.set !== F.setG) { for (const k in GATE) delete GATE[k]; F.setG = d.set; } F.inFight = true; });   // 門は組が始まるたび（負けて戻った時も）閉じる
    R.bus.on('set:clear', () => { F.inFight = false; });
  }
  // ?eye=1：次の相手の登場の門（combat.js の gateShut が読む。docs/173 §9）。戦いが割れ目を跨がないように、欠片の残りが 1 人の戦いの長さ（130m）に足りなければ、登場を割れ目を跳んで着いた後まで待たせる。
  //   1 人の戦いは 100〜150m（測り）。残り 130m 未満なら待たせ、割れ目の手前 90m からの流れ 0.6 で足りない分を補う。2 人以上の組の 1 人目は欠片の頭（残り 165m 以上＝着いてから約 20m の内）に揃える。跳んでいる間は閉じる
  if (EYEQ) R.arriveGate = (f) => { if (B.jp) return false; const s = F.sNow; if (s == null) return true; const jp = P.steps.find((x) => x.jump && x.s > s - 0.5); if (!jp) return true;
    const ok = jp.s - s >= (f && f.firstOfSet && (f.foes || 1) > 1 ? 165 : 130); if (!ok) F.gateAt = R.time ? R.time.real : 0; return ok; };   // 閉じている間は流れを上げて割れ目へ急ぐ（下の flowStep）
  T.flowStep = (z, dt, phase) => {
    if (F.lock) return (F.k = F.lock);   // 測りの道具だけが使う（流れの倍を固定）
    const s = T.sOf(z), gnow = T.slope(z); F.sNow = s; if (X.E > 0 && wS(z) > X.cut + X.E + (TSUJI ? 260 : 90)) T.foldX();   /* ?tworld=1：伸びを捨てると後ろの段が元の所へ戻るので、後ろを向いた画（165m）の外へ出てから */   // 伸びた所を 90m 越えたら畳む
    // 坂の速さ：戦いの外だけ（下り＝速く +40% まで、上り＝遅く −30% まで）
    const fight = F.inFight && phase !== 'clear';
    if (phase !== 'intro' && F.inFight) F.fresh = false;   // 組の最初の入りが明けた（?tworld=1 の段の留め）
    const ks = KOFF || F.relRidge ? null : P.kSegs.find((q) => s >= q.a && s < q.b);
    const sk = fight ? (ks ? clamp(ks.k, 0.35, 1) : 1) : clamp(1 - gnow * 4, 0.7, 1.4);   // 戦いの間：fightK の上り（峠）だけ遅く（下限 0.35＝止めない）
    for (const q of P.kSegs) if (F.prevS != null && F.prevS < q.b && s >= q.b && R.bus) { R.bus.emit('terrain:ridge', { s: q.b, fight }); F.relRidge = false; }   // 棟を越えた合図（EB の release:'ridge' が聞く）
    F.prevS = s;
    if (VIEW_ON) { const v = DEF.view, wz = (ss) => T.zs - (ss > X.cut ? ss + X.E : ss); T.uniforms.uViewZ.value.set(wz(v.b), wz(v.a), v.x[0], v.x[1]); }
    if (LANE_ON && T.lanes.length) { const l = T.lanes.find((q) => q.fold) || T.lanes[0], wz = (ss) => T.zs - (ss > X.cut ? ss + X.E : ss); T.uniforms.uLaneZ.value.set(wz(l.b), wz(l.a), 0, 0); T.uniforms.uLaneX.value.set(l.fold ? l.fold[0] : 99, l.fold ? l.fold[1] : 99, l.side, 0); }   /* 4.2〜5.9：谷側の柵・幟・石灯籠・手すり（カメラと水路の間に立つ物。統括 2026-12-11）を帯の間は畳む */   // 帯の世界の z（伸びを足す）
    // 拍合わせ：今の組の帯の終わりへの残り
    let gov = 1; const bd = P.bands[Math.max(0, F.set)];
    if (STRETCH) { const gt = P.steps.find((x) => x.gate && !GATE[x.gate] && x.s > s - 0.5); if (gt && gt.s - s < 90) { const pre = (DEF.gateHold || {}).pre || 14; if (X.E > 30 && X.cut < 1e8 && wS(z) > X.cut + 12) T.foldX();   /* 勾配は表の帯の値（足元で測ると伸ばしの継ぎ目で跳ね、高さが −34 万 m に飛んでカメラが真下を向いた）。伸びが 30m を越えたら畳む（主人公が伸ばし始めより 12m 先なら継ぎ目なし）。畳まずに伸ばし続けると、伸びた所が帯より前の地形（段）を読み直し、主人公の後ろに崖ができてカメラが真下を向いた */ const gb = P.bands.find((b) => b && b.a <= gt.s && b.b >= gt.s); T.stretchTo({ b: gt.s - pre, g: gb ? gb.g : 0 }, z, ((DEF.gateHold || {}).lead || 26) - pre); } }   // 門の段：開くまで主人公の前 26m より先に保つ（docs/151）
    if (fight && bd) { if (STRETCH) { const st = P.steps.find((x) => x.s > s - 0.5 && !x.minor && !x.gate); let pb = null;   /* 門の段は下の行（門の守り）が持つ */ if (st) for (const b of P.bands) if (b && b.b <= st.s + 0.01 && (!pb || b.b > pb.b)) pb = b;
        const ridgeRel = F.relRidge && P.kSegs.some((q) => Math.abs(q.b - bd.b) < 0.6);   // 峠の帯：onRelease の ridge の後は伸ばさない（棟を越える）
        if (ALL && !ridgeRel && s > bd.a - 1 && (!pb || pb === bd || st.s - s >= 60)) T.stretchTo(bd, z, ALL_LEAD);   // stretchAll（ST7 #24）：今の組の帯の終わりを主人公の前 ALL_LEAD m より先に保つ（段の守りと同じ帯なら下の行が長い方を取る）
        if (pb && st.s - s < 60 && !(ridgeRel && pb === bd) && (!TSUJI || (!EYEQ && !(F.fresh && phase === 'intro') && (X.E < 40 || (F.cine && X.E < 70)))))   /* ?eye=1：伸ばさない（欠片の形は動かないので、伸ばすと割れ目の上の宙を走る。docs/173） */ T.stretchTo(pb, z, 26 - (st.s - pb.b)); gov = 1;   /* ?tworld=1：組の最初の入り（組が変わった後、相手が来る間、約 3 秒）は段を留めない＝とどめの後の間と入りの間に段を下りる。伸びは 40m まで（寄せの画＝cam.cine の間だけ 70m まで：寄せのカメラは低い所に据わり、主人公が段を下りると上の段の路面に埋まって画が路面だけになった。区間の段の後の平らな 47m の内。それより伸ばすと石段の画が次の区間の街へ滑り込む。docs/160 §8） */
          if (TSUJI) { if (s < bd.a) { const left = bd.a - s; gov = left > 30 ? MAX : 1 + (MAX - 1) * (left / 30); }   /* 組が自分の区間の手前で始まったら、帯へ着くまで流れを速める */
            if (st && !(F.fresh && phase === 'intro')) { const left = st.s - s; if (left < 90) gov = Math.min(gov, clamp(THOLD + (1 - THOLD) * (left - 30) / 60, THOLD, 1)); if (THOLD < 0.5 && X.E >= 40 && left < 30) gov = Math.min(gov, 0.15); } } }   /* 段が近づいたら流れを THOLD まで落とす（既定 0.6＝統括 2026-12-13：風と速さを削らない。伸びが 40m に達したら段を戦いながら下りてよい）。?thold=0.35：前の形（0.35、40m の後は 0.15 で這う） */   /* 次の段の手前の帯（段の前の帯）を延ばし、段を主人公の前 26m より先に保つ（帯の終わり＋E ≥ 主人公＋26 −（段 − 帯の終わり）） */ else { const left = bd.b - s; gov = left > 40 ? 1 : left > 0 ? MIN + (1 - MIN) * (left / 40) : MIN; } }   // 伸ばす形（既定）：流れは落とさない。?trstretch=0 で前の「流れを落とす」形
    else if (!fight && F.set >= 0) { const nx = P.bands[F.set + 1]; if (nx && ALL && STRETCH && s > nx.a - 1) T.stretchTo(nx, z, ALL_LEAD);   /* stretchAll：戦いの外でも、次の帯に入ったら帯を伸ばして段・棟へ届かせない（ST7 #24 の 4） */ if (nx) { const left = nx.a - s; gov = left > 60 ? MAX : left > 0 ? 1 + (MAX - 1) * (left / 60) : TSUJI ? Math.max(THOLD, 1 + left / 40) : 1; } }   /* ?tworld=1：組の間に次の組の帯へ入ったら流れを落とす（下限 0.35。次の組を自分の区間で始める） */
    if (EYEQ && F.gateAt != null && R.time && R.time.real - F.gateAt < 0.3) gov = MAX;   // ?eye=1：登場の門が閉じている間（相手が居ない）は割れ目へ急ぐ
    F.slopeK += (sk - F.slopeK) * (1 - Math.exp(-dt * 1.5)); F.gov += (gov - F.gov) * (1 - Math.exp(-dt * 2.0));
    F.k = F.slopeK * F.gov; if (TSUJI && F.k < THOLD) F.k = THOLD;
    return F.k; };   // ?tworld=1：流れの下限（辻風に上りは無い。坂の速さ×拍合わせの掛け算でも下限を割らない。docs/160 §12）
}
