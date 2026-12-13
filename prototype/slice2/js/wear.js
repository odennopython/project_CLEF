// wear.js：装い（docs/116）。風切りの者の戦闘服＝頭巾つきの合羽（ポンチョ）＋股引・手甲・脚絆・帯。
//   (1) 下の服（wearPrep・paintSuit）：見本の上衣・下衣の形は捨て、服の下に隠れていた「体の肌の三角形」を上衣の材質で描き直す（体にぴったりの股引と筒袖）。
//       手甲・脚絆・帯・衿は、体の UV の上に位置から描く（R＝明るさ、G＝手甲と脚絆の色、B＝帯と紐の色。色は native.js の染めで付ける）。描画回数は上衣のまま、下衣のぶん 2 減る。
//   (2) 合羽（Poncho）：首のまわりの輪から下がる閉じた布。上の 2 列は胸と肩の骨に固定、下は粒の網（ベルレ法＋距離の拘束＋体の筒との当たり）。cloth.js のマフラーと同じ考えを輪に閉じた。
//       頭巾（下ろした形・被った形）と襟の巻きは骨に固定の形。全部で 1 つの形＝描画 1 回＋線 1 回（下衣のぶんと差し引き 0）。
//   (3) 組の表（KUMI）：色・紋・裾の形・頭巾。見た目の名（chars.js の LOOKS）→ 組（LOOK_KUMI）。主人公は Lv の節目で縁の色（TRIMS、C.setTrim）。
import * as THREE from 'three';
import { outlineOf } from './shade.js';
import { gRng, gHash, grimePx, suitPx } from './grime_px.js';

const QS = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
// ───────── 使い込んだ跡（docs/121 A-18。オーナー「きれいすぎるから、もう少しリアリティがほしい」）。?grime=0 で前 ─────────
//   汚れの付く所は理屈で決める：地に近い所（裾・脛）＝泥と土ぼこり、板のしぶきは後ろの低い所へ、擦れる所（肘・膝・裾の縁）＝擦れて色が抜ける、日の当たる所（肩・背）＝褪せる、雨の当たる所（肩）＝輪じみ。
//   形は種の決まった乱数の値ノイズ（いくつかの大きさを重ねる）で作る：同じ形の繰り返し・同じ濃さの点・縁の均一な線を作らない（docs/124 §3.3）。描く物は増やさない（絵の中だけ）
export const GRIME = !(QS && QS.get('grime') === '0');
// 3 次元の値ノイズ（下の服：静止姿勢の体の位置 m から。UV の継ぎ目に関係なく続く）

// 合羽の跡の画素の計算を Worker の裏で（docs/127）。使えない端末・失敗した時は null を返し、呼び手が段に分けてその場で描く
let GW = null, gwId = 0; const gwWait = new Map();
function grimeWork(D, TWp, THp, H0, py, s, k, sd, row, col, hy) { const cp = D.slice(); return gwCall({ D: cp.buffer, a: [TWp, THp, H0, py, s, k, sd], row, col, hy }, [cp.buffer]); }
// 読めない・落ちた（error）・返事が無い（8 秒）時は null＝呼び手がその場で描く（?gw=0 と同じ道）。以後は Worker を使わない
function gwCall(msg, tr) {
  if (GW === false || !GWON) return Promise.resolve(null);
  try { if (!GW) { GW = new Worker(new URL('./grime_worker.js', import.meta.url), { type: 'module' }); GW.onmessage = (ev) => { const m = ev.data, f = gwWait.get(m.id); if (f) { gwWait.delete(m.id); f(m.err ? null : new Uint8ClampedArray(m.D)); } }; GW.onerror = () => { GW = false; for (const f of gwWait.values()) f(null); gwWait.clear(); }; } } catch (e) { GW = false; return Promise.resolve(null); }
  const id = ++gwId; msg.id = id; return new Promise((res) => { const to = setTimeout(() => { if (gwWait.delete(id)) { GW = false; res(null); } }, 8000); gwWait.set(id, (v) => { clearTimeout(to); res(v); }); try { GW.postMessage(msg, tr); } catch (e) { gwWait.delete(id); clearTimeout(to); GW = false; res(null); } });
}
// 合羽の跡。c：絵の 2D 文脈、k：強さ（主人公 1、相手 0.55）。表（0〜H0）と裏（H0 より下）
function* grimePoncho(c, key, geo, hemY, H0, py, TWp, THp, k, mode) {   // 生成器（docs/127）：画素の段を 16 段ごとに yield する。続けて回せば前と同じ一筆（乱数の順も同じ）。分けて回せば何コマかに散らせる
  if (mode !== 'sync') yield;   // 段に分ける時の区切り（形と柄を描いた後・画素を読む前）
  const sd = gHash('grime:' + key), s = geo.s, im = c.getImageData(0, 0, TWp, THp), D = im.data, ppm = TWp / geo.circ;   // ppm：横の 1m あたりの画素（肩の輪で）
  const rr = gRng(sd + 9), row = new Float32Array(THp), col = new Float32Array(TWp);   // 糸：段ごと・列ごとに太さと明るさが違う（同じ間隔の線にしない）。時々の節（太い糸）
  for (let y = 0; y < THp; y++) row[y] = (rr() - 0.5) * (rr() < 0.06 ? 2.6 : 1); for (let x = 0; x < TWp; x++) col[x] = (rr() - 0.5) * (rr() < 0.05 ? 2.4 : 1);
  const hy = new Float32Array(TWp); for (let x = 0; x < TWp; x++) hy[x] = hemY(x);
  // 画素ごとの計算（grime_px.js）：mode＝'sync' は一度に、'slice' は 16 段ごとに yield、'worker' は Worker の裏で（{ wait } を yield し、続きは結果を受けて）
  if (mode === 'worker') { const buf = yield { wait: grimeWork(D, TWp, THp, H0, py, s, k, sd, row, col, hy) }; if (buf) D.set(buf); else for (let y = 0; y < THp; y += 16) { grimePx(D, TWp, THp, H0, py, s, k, sd, row, col, hy, y, Math.min(THp, y + 16)); yield; } }
  else if (mode === 'slice') for (let y = 0; y < THp; y += 16) { grimePx(D, TWp, THp, H0, py, s, k, sd, row, col, hy, y, Math.min(THp, y + 16)); yield; }
  else grimePx(D, TWp, THp, H0, py, s, k, sd, row, col, hy);
  if (mode !== 'sync') yield;
  c.putImageData(im, 0, 0);
  if (mode !== 'sync') yield;
  // (6) 泥はね：板と足が跳ね上げた粒。裾に近いほど多く（高さは裾から 0.3m まで、下ほど密）、後ろと横に多い。大きさは小さい物がほとんどで、まれに大きい粒とその周りの小粒。上へ向けて細く伸びる
  const nd = Math.round(300 * k); c.save();
  for (let i = 0; i < nd; i++) { let u = rr() < 0.72 ? 0.5 + (rr() + rr() + rr() - 1.5) * 0.34 : rr(); u = ((u % 1) + 1) % 1; const x = u * TWp, h = 0.3 * s * Math.pow(rr(), 2.3), y = hy[Math.floor(x) % TWp] - h * py; if (y < 0) continue;
    const big = rr() < 0.1, rad = big ? 2.6 + rr() * 3.2 : 0.7 + Math.pow(rr(), 2) * 2.2, al = (big ? 0.45 : 0.18 + rr() * 0.32) * (0.6 + 0.4 * k), sh = 0.38 + rr() * 0.14;
    c.fillStyle = `rgba(${74 + Math.round(rr() * 26)},${62 + Math.round(rr() * 18)},${48 + Math.round(rr() * 12)},${al.toFixed(3)})`;
    c.beginPath(); c.ellipse(x, y, rad, rad * (1 + rr() * 0.9), (rr() - 0.5) * 0.5, 0, 7); c.fill();
    if (rr() < 0.4) { c.beginPath(); c.ellipse(x + (rr() - 0.5) * rad, y - rad * (1.5 + rr() * 2), rad * 0.4, rad * (0.8 + rr()), (rr() - 0.5) * 0.4, 0, 7); c.fill(); }   // 上へ跳ねた尾
    if (big) for (let j = 0, nj = 2 + Math.floor(rr() * 4); j < nj; j++) { const a2 = rr() * 6.28, d2 = rad * (1.8 + rr() * 2.5); c.beginPath(); c.arc(x + Math.cos(a2) * d2, y + Math.sin(a2) * d2 * 0.7, 0.5 + rr() * 1.1, 0, 7); c.fill(); } }
  // (7) 裾のほつれ：縁の折り返しから出た糸。間隔も長さも不揃い。ところどころ縁が欠けて暗い
  for (let x = 0; x < TWp;) { x += 3 + Math.floor(rr() * 11); if (x >= TWp) break; const y = hy[x], L = 2 + rr() * (rr() < 0.12 ? 12 : 4), dx = (rr() - 0.5) * 3;
    c.strokeStyle = rr() < 0.6 ? `rgba(206,198,178,${(0.35 + rr() * 0.35).toFixed(2)})` : `rgba(40,36,34,${(0.3 + rr() * 0.3).toFixed(2)})`; c.lineWidth = 0.7 + rr() * 0.6;
    c.beginPath(); c.moveTo(x, y - rr() * 3); c.quadraticCurveTo(x + dx, y + L * 0.5, x + dx * 1.6, y + L); c.stroke();
    if (rr() < 0.15) { c.fillStyle = 'rgba(30,28,30,0.35)'; c.fillRect(x - 2, y - 3 - rr() * 3, 3 + rr() * 6, 3); } }
  c.restore();
}

const PXF = !!(QS && QS.get('wpf') === '1');
export const WEAR_ON = !(QS && QS.get('wear') === '0');   // ?wear=0 で前の服（比べる用）
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ───────── 組の表 ─────────
// cloth：合羽の表、lining：裏、trim：縁、mark：紋と柄の色、suit：[股引と筒袖, 手甲と脚絆, 帯と紐]、shoe：靴。
// cut：裾の長さ（肩の輪からの長さ。身長比）f 前・s 横・b 後ろ、style：round 丸／point 前後が尖る／box 四角／swallow 燕尾／long 長い外套
// hood：down 下ろす／up 被る。band：裾の柄。crest：紋。wind：風の受け方（0＝無風）。indiv：その人の色（chars.js の LOOKS の服の色）を差す所
export const KUMI = {
  kaze: { name: '風切り', cowl: true, cloth: 0x2f3f7e, lining: 0xd2c290, trim: 0xece4d0, mark: 0xf2ecdc, suit: [0x1a1b2b, 0xcfc4a4, 0xb8a070], shoe: 0x1a1b2b, cut: { f: 0.27, b: 0.8, at: 2.45, pw: 1.25, style: 'slant', pleat: 0.046 }, hood: 'down', band: 'obi', crest: 'hane', wind: 1 },
  teisoku: { name: '定速会', cloth: 0xa5352b, lining: 0x2a2433, trim: 0xf0e6d2, mark: 0xf3ead8, suit: [0x231f2c, 0x35232c, 0xc9bfaa], shoe: 0x231f2c, cut: { f: 0.27, s: 0.2, b: 0.47, style: 'box' }, hood: 'down', band: 'dash', crest: 'ichi', wind: 0.9, indiv: 'collar' },
  banta: { name: '番太', cloth: 0x7a3a2a, lining: 0x2a2226, trim: 0xd8ccb4, mark: 0xdcd0b8, suit: [0x221c22, 0x3d2c28, 0xcfc4ae], shoe: 0x221c22, cut: { f: 0.3, s: 0.32, b: 0.66, style: 'long', vent: 0 }, hood: 'down', band: 'solid', crest: 'ban', wind: 0.8 },
  neko: { name: '猫足', cloth: 0x16b3a2, lining: 0x0d3a40, trim: 0x7ff0dc, mark: 0xbff8ec, suit: [0x10262c, 0x12333a, 0x7ff0dc], shoe: 0x12333a, cut: { f: 0.24, s: 0.27, b: 0.56, style: 'point' }, hood: 'up', band: 'none', crest: 'suzu', wind: 1.1, indiv: 'collar' },
  maneki: { name: '招き', cloth: 0xc2bbae, lining: 0xc4261c, trim: 0xc4261c, mark: 0xc4261c, suit: [0x7c1a16, 0xa02a20, 0xf1ece2], shoe: 0x2a1a1c, cut: { f: 0.2, s: 0.2, b: 0.24, style: 'box' }, hood: 'up', band: 'hem', crest: 'maneki', wind: 1.0 },
  muku: { name: '椋の群れ', cloth: 0x6e6258, lining: 0x2c2622, trim: 0xe8e2d4, mark: 0xece6d8, suit: [0x231f1e, 0x3a322c, 0xd8d0c0], shoe: 0x231f1e, cut: { f: 0.24, s: 0.24, b: 0.62, style: 'swallow' }, hood: 'up', band: 'wing', crest: 'none', wind: 1.2, indiv: 'cloth' },
  tobi: { name: '鳶', cloth: 0x4a3a9a, lining: 0x1c1a30, trim: 0xece8de, mark: 0xece8de, suit: [0x1a1a2c, 0x2c2c50, 0xece8de], shoe: 0x1a1a2c, cut: { f: 0.4, s: 0.4, b: 0.42, style: 'box' }, hood: 'down', band: 'double', crest: 'niji', wind: 0.9, indiv: 'cloth' },
  matoi: { name: '纏持ち', cloth: 0x27306e, lining: 0x14142a, trim: 0xece8de, mark: 0xece8de, suit: [0x16162a, 0x262a52, 0xece8de], shoe: 0x16162a, cut: { f: 0.5, s: 0.5, b: 0.56, style: 'box' }, hood: 'down', band: 'sashiko', crest: 'niji', wind: 0.85 },
  kage: { name: '影', cloth: 0x3c4052, lining: 0x16171f, trim: 0x3c4052, mark: 0x8a8ea4, suit: [0x16171f, 0x24262f, 0x5a5e70], shoe: 0x16171f, cut: { f: 0.36, s: 0.3, b: 0.68, style: 'long', vent: 0.36 }, hood: 'up', band: 'none', crest: 'none', wind: 0.25 },
  mufu: { name: '無風', cloth: 0x9a9eb2, lining: 0x55586e, trim: 0x9a9eb2, mark: 0x5a5e78, suit: [0x2a2a30, 0x3c3c44, 0xb4b4bc], shoe: 0x2a2a30, cut: { f: 0.5, s: 0.2, b: 0.72, style: 'point' }, hood: 'down', band: 'none', crest: 'enso', wind: 0 },
  mufu5: { name: '無風（師の襷）', cloth: 0xaeb1c2, lining: 0x55586e, trim: 0xffffff, mark: 0xffffff, suit: [0x2a2a30, 0x3c3c44, 0xffffff], shoe: 0x2a2a30, cut: { f: 0.5, s: 0.2, b: 0.72, style: 'point' }, hood: 'down', band: 'tasuki', crest: 'none', wind: 0 },
  // 雑魚の型（docs/139、kumi.js）：作りの最初の版の下っ端 6 型。裾の形と色は設計（docs/139 §3・§5）から
  k_wakashu: { name: '定速会・若衆', cloth: 0xa5352b, lining: 0x2a2433, trim: 0xf0e6d2, mark: 0xf3ead8, suit: [0x231f2c, 0x2b3352, 0xe9e2d3], shoe: 0x231f2c, cut: { f: 0.26, s: 0.22, b: 0.36, style: 'box', flare: 0.22 }, hood: 'down', band: 'dash', crest: 'ichi', wind: 0.9, indiv: 'collar' },
  k_koneko: { name: '猫足・子猫', cloth: 0x1f8f86, lining: 0x0d3a40, trim: 0x7ff0dc, mark: 0xbff8ec, suit: [0x10262c, 0x1f4e55, 0xc9a24a], shoe: 0x12333a, cut: { f: 0.36, s: 0.4, b: 0.5, style: 'round', flare: 0.42 }, hood: 'up', band: 'none', crest: 'suzu', wind: 1.1 },
  k_saosashi: { name: '渡り衆・棹差し', cloth: 0x6e6258, lining: 0x2c2622, trim: 0xd9772e, mark: 0xd9772e, suit: [0x2a2624, 0x3e3a3a, 0xd9772e], shoe: 0x2a2624, cut: { f: 0.3, s: 0.26, b: 0.4, style: 'box', flare: 0.24 }, hood: 'down', band: 'wing', crest: 'none', wind: 1.1, rim: 0xece2c8 },
  k_temoto: { name: '鳶・手元', cloth: 0x4a4060, lining: 0x1c1a30, trim: 0xe8e4ea, mark: 0xe8e4ea, suit: [0x1a1a2c, 0x2f2c3f, 0xe8e4ea], shoe: 0x1a1a2c, cut: { f: 0.24, s: 0.24, b: 0.28, style: 'box', flare: 0.16 }, hood: 'down', band: 'double', crest: 'niji', wind: 0.8 },
  k_ishidan: { name: '宮守・石段番', cloth: 0xd9d2c0, lining: 0x4a5228, trim: 0x6f7a3a, mark: 0x4a5228, suit: [0x2a2830, 0x4a5228, 0x6f7a3a], shoe: 0x2a2830, cut: { f: 0.3, s: 0.3, b: 0.4, style: 'box', flare: 0.2 }, hood: 'down', band: 'solid', crest: 'none', wind: 0.9 },
  k_taiko: { name: '定速会・太鼓打ち', cloth: 0xa5352b, lining: 0x2a2433, trim: 0xf0e6d2, mark: 0xf3ead8, suit: [0x231f2c, 0x2b3352, 0xe9e2d3], shoe: 0x231f2c, cut: { f: 0.17, s: 0.16, b: 0.22, style: 'box', flare: 0.3 }, hood: 'down', band: 'dash', crest: 'ichi', wind: 0.8, indiv: 'collar' },
  k_jitte: { name: '定速会・十手持ち', cloth: 0xa5352b, lining: 0x2a2433, trim: 0xf0e6d2, mark: 0xf3ead8, suit: [0x231f2c, 0x2b3352, 0xe9e2d3], shoe: 0x231f2c, cut: { f: 0.3, s: 0.34, b: 0.44, style: 'box', flare: 0.18 }, hood: 'down', band: 'dash', crest: 'ichi', wind: 1.0, indiv: 'collar' },
  k_odachi: { name: '定速会・大太刀', cloth: 0x8a2d26, lining: 0x2a2433, trim: 0xf0e6d2, mark: 0xf3ead8, suit: [0x231f2c, 0x2b3352, 0xe9e2d3], shoe: 0x231f2c, cut: { f: 0.14, s: 0.14, b: 0.2, style: 'box', flare: 0.38 }, hood: 'down', band: 'solid', crest: 'ichi', wind: 0.8 },
  k_iai: { name: '定速会・居合', cloth: 0x8a2d26, lining: 0x2b3352, trim: 0xe9e2d3, mark: 0xe9e2d3, suit: [0x231f2c, 0x2b3352, 0xe9e2d3], shoe: 0x231f2c, cut: { f: 0.62, s: 0.6, b: 0.66, style: 'long', vent: 0.3, flare: 0.3 }, hood: 'down', band: 'solid', crest: 'ichi', wind: 1.0 },
  k_yumi: { name: '定速会・弓', cloth: 0xa5352b, lining: 0x2a2433, trim: 0xf0e6d2, mark: 0xf3ead8, suit: [0x231f2c, 0x2b3352, 0xe9e2d3], shoe: 0x231f2c, cut: { f: 0.26, s: 0.24, b: 0.34, style: 'box', flare: 0.2 }, hood: 'down', band: 'dash', crest: 'ichi', wind: 1.0, indiv: 'collar' },
  k_banto: { name: '定速会・番頭', cloth: 0x8a2d26, lining: 0x2a2226, trim: 0xe9e2d3, mark: 0xe9e2d3, suit: [0x221c22, 0x2b3352, 0xe9e2d3], shoe: 0x221c22, cut: { f: 0.52, s: 0.5, b: 0.56, style: 'box', flare: 0.26 }, hood: 'down', band: 'double', crest: 'ichi', wind: 0.85 },
  k_hoko: { name: '宮守・鉾持ち', cloth: 0xd9d2c0, lining: 0x4a5228, trim: 0x4b5240, mark: 0x4a5228, suit: [0x2a2830, 0x4a5228, 0x6f7a3a], shoe: 0x2a2830, cut: { f: 0.24, s: 0.24, b: 0.32, style: 'box', flare: 0.2 }, hood: 'down', band: 'solid', crest: 'none', wind: 0.9 },
  k_naginata: { name: '宮守・薙刀', cloth: 0x56602f, lining: 0xe6dfd0, trim: 0xe6dfd0, mark: 0xe6dfd0, suit: [0x2a2830, 0x4a5228, 0xe6dfd0], shoe: 0x2a2830, cut: { f: 0.5, s: 0.5, b: 0.56, style: 'long', vent: 0.3, flare: 0.3 }, hood: 'down', band: 'solid', crest: 'none', wind: 1.0 },
  k_musha: { name: '宮守・武者', cloth: 0x3e4424, lining: 0x1c1e12, trim: 0xb89b5e, mark: 0xb89b5e, suit: [0x1c1e12, 0x3e4424, 0xb89b5e], shoe: 0x1c1e12, cut: { f: 0.1, s: 0.12, b: 0.16, style: 'box', flare: 0.3 }, hood: 'down', band: 'solid', crest: 'none', wind: 0.6 },
  k_a: { name: '宮守・阿', cloth: 0xd9d2c0, lining: 0x4a5228, trim: 0x4b5240, mark: 0x4a5228, suit: [0x2a2830, 0x4a5228, 0x6f7a3a], shoe: 0x2a2830, cut: { f: 0.4, s: 0.38, b: 0.46, style: 'box', flare: 0.32 }, hood: 'down', band: 'double', crest: 'none', wind: 1.0 },
  k_un: { name: '宮守・吽', cloth: 0x3e4424, lining: 0x1c1e12, trim: 0xb89b5e, mark: 0xb89b5e, suit: [0x1c1e12, 0x3e4424, 0xb89b5e], shoe: 0x1c1e12, cut: { f: 0.98, s: 0.98, b: 1.02, style: 'long', vent: 0.1, flare: 0.1, stiff: 0.09 }, hood: 'down', band: 'solid', crest: 'none', wind: 0.4 },
  k_yane: { name: '猫足・屋根走り', cloth: 0x1f8f86, lining: 0x0d3a40, trim: 0x7ff0dc, mark: 0xbff8ec, suit: [0x10262c, 0x1f4e55, 0x1a3a40], shoe: 0x12333a, cut: { f: 0.14, s: 0.16, b: 0.34, style: 'point', flare: 0.2 }, hood: 'up', band: 'none', crest: 'suzu', wind: 1.2 },
  k_ogi: { name: '猫足・扇', cloth: 0x1f8f86, lining: 0x0d3a40, trim: 0xc9a24a, mark: 0xc9a24a, suit: [0x10262c, 0x1f4e55, 0xc9a24a], shoe: 0x12333a, cut: { f: 0.74, s: 0.74, b: 0.8, style: 'long', vent: 0.2, flare: 0.3 }, hood: 'up', band: 'none', crest: 'suzu', wind: 1.1 },
  k_kasa: { name: '猫足・番傘', cloth: 0x1f8f86, lining: 0x0d3a40, trim: 0xece6da, mark: 0xece6da, suit: [0x10262c, 0x1f4e55, 0x1a3a40], shoe: 0x12333a, cut: { f: 0.24, s: 0.24, b: 0.3, style: 'box', flare: 0.2 }, hood: 'down', band: 'none', crest: 'suzu', wind: 1.0 },
  k_kusari: { name: '猫足・鎖鎌', cloth: 0x1f8f86, lining: 0x0d3a40, trim: 0x7ff0dc, mark: 0xbff8ec, suit: [0x10262c, 0x1f4e55, 0x7ff0dc], shoe: 0x12333a, cut: { f: 0.16, s: 0.18, b: 0.26, style: 'round', flare: 0.24 }, hood: 'up', band: 'none', crest: 'suzu', wind: 1.1 },
  k_deshi: { name: '猫足・招きの弟子', cloth: 0xd8d2c4, lining: 0x1f8f86, trim: 0x1f8f86, mark: 0x1f8f86, suit: [0x10262c, 0x1f4e55, 0xd8d2c4], shoe: 0x2a1a1c, cut: { f: 0.5, s: 0.48, b: 0.56, style: 'box', flare: 0.26 }, hood: 'down', band: 'hem', crest: 'suzu', wind: 1.0 },
  k_renjaku: { name: '渡り衆・連雀', cloth: 0x8a5a3a, lining: 0x2c2622, trim: 0xece6da, mark: 0xece6da, suit: [0x2a2420, 0x3e3430, 0x5a4434], shoe: 0x2a2420, cut: { f: 0.2, s: 0.22, b: 0.3, style: 'round', flare: 0.24 }, hood: 'up', band: 'none', crest: 'none', wind: 1.2, rim: 0xece2c8 },
  k_tsubame: { name: '渡り衆・燕', cloth: 0x2c3f8a, lining: 0x14183a, trim: 0xd9772e, mark: 0xd9772e, suit: [0x14183a, 0x1c2550, 0x2a3060], shoe: 0x14183a, cut: { f: 0.22, s: 0.3, b: 0.78, style: 'swallow', flare: 0.36 }, hood: 'down', band: 'wing', crest: 'none', wind: 1.3, rim: 0xece2c8 },
  k_mino: { name: '渡り衆・蓑', cloth: 0x6e6258, lining: 0x2c2622, trim: 0xd9772e, mark: 0xd9772e, suit: [0x2a2624, 0x3e3a3a, 0x3e3a3a], shoe: 0x2a2624, cut: { f: 0.12, s: 0.12, b: 0.14, style: 'round', flare: 0.2 }, hood: 'down', band: 'none', crest: 'none', wind: 0.8, rim: 0xece2c8 },
  k_kai: { name: '渡り衆・櫂', cloth: 0x6e6258, lining: 0x2c2622, trim: 0xd9772e, mark: 0xd9772e, suit: [0x2a2624, 0x3e3a3a, 0xd9772e], shoe: 0x2a2624, cut: { f: 0.24, s: 0.2, b: 0.3, style: 'box', flare: 0.3 }, hood: 'down', band: 'wing', crest: 'none', wind: 1.0, rim: 0xece2c8 },
  k_sendatsu: { name: '渡り衆・先達', cloth: 0x5a524c, lining: 0x2c2622, trim: 0xd9772e, mark: 0xece6d8, suit: [0x231f1e, 0x3a322c, 0xd9772e], shoe: 0x231f1e, cut: { f: 0.9, s: 0.9, b: 0.96, style: 'long', vent: 0.2, flare: 0.42 }, hood: 'down', band: 'wing', crest: 'none', wind: 1.0, rim: 0xece2c8 },
  k_kakeya: { name: '鳶・掛矢', cloth: 0x4a3a9a, lining: 0x1c1a30, trim: 0xe8e4ea, mark: 0xe8e4ea, suit: [0x1a1a2c, 0x2f2c3f, 0x2f2c3f], shoe: 0x1a1a2c, cut: { f: 0.16, s: 0.16, b: 0.2, style: 'box', flare: 0.32 }, hood: 'down', band: 'double', crest: 'niji', wind: 0.7 },
  k_tobi2: { name: '鳶・鳶', cloth: 0x5b4a9a, lining: 0x1c1a30, trim: 0xe8e4ea, mark: 0xe8e4ea, suit: [0x1a1a2c, 0x2f2c3f, 0xe8e4ea], shoe: 0x1a1a2c, cut: { f: 0.36, s: 0.36, b: 0.42, style: 'box', flare: 0.2 }, hood: 'down', band: 'double', crest: 'niji', wind: 0.9 },
  k_hashigo: { name: '鳶・梯子', cloth: 0x5b4a9a, lining: 0x1c1a30, trim: 0xe8e4ea, mark: 0xe8e4ea, suit: [0x1a1a2c, 0x2f2c3f, 0xe8e4ea], shoe: 0x1a1a2c, cut: { f: 0.3, s: 0.3, b: 0.34, style: 'box', flare: 0.2 }, hood: 'down', band: 'double', crest: 'niji', wind: 0.9 },
  k_nawa: { name: '鳶・縄', cloth: 0x4a4060, lining: 0x1c1a30, trim: 0xe8e4ea, mark: 0xe8e4ea, suit: [0x1a1a2c, 0x2f2c3f, 0x2f2c3f], shoe: 0x1a1a2c, cut: { f: 0.2, s: 0.2, b: 0.26, style: 'box', flare: 0.2 }, hood: 'down', band: 'double', crest: 'niji', wind: 0.9 },
  k_wakamatoi: { name: '鳶・若い纏持ち', cloth: 0x5b4a9a, lining: 0x1c1a30, trim: 0xe8e4ea, mark: 0xe8e4ea, suit: [0x1a1a2c, 0x2f2c3f, 0xe8e4ea], shoe: 0x1a1a2c, cut: { f: 0.46, s: 0.46, b: 0.52, style: 'box', flare: 0.22 }, hood: 'down', band: 'sashiko', crest: 'niji', wind: 0.85 },
  k_kashira: { name: '宮守・頭', cloth: 0x4a5228, lining: 0xece6d6, trim: 0xb89b5e, mark: 0xece6d6, suit: [0x2a2830, 0x3e4424, 0xece6d6], shoe: 0x2a2830, cut: { f: 0.6, s: 0.6, b: 0.7, style: 'long', vent: 0.3, flare: 0.36 }, hood: 'down', band: 'hem', crest: 'none', wind: 1.0, rim: 0xb89b5e },   // S6 の主（docs/151）
  k_boss7: { name: '猫足・鈴の頭', cloth: 0x7a1e20, lining: 0x1f8f86, trim: 0xc9a24a, mark: 0xc9a24a, suit: [0x2a1012, 0xe8e2d4, 0xc9a24a], shoe: 0x2a1012, cut: { f: 0.72, s: 0.7, b: 0.82, style: 'box', flare: 0.34 }, hood: 'down', band: 'hem', crest: 'suzu', wind: 1.0, rim: 0xc9a24a },
  k_narabi: { name: '影・並び', cloth: 0x2a2d37, lining: 0x111218, trim: 0x5c6274, mark: 0x5c6274, suit: [0x111218, 0x1c1e25, 0x1c1e25], shoe: 0x111218, cut: { f: 0.22, s: 0.24, b: 0.3, style: 'box', flare: 0.12, stiff: 0.09 }, hood: 'up', band: 'none', crest: 'none', wind: 0.2 },
  k_nagayari: { name: '影・長槍', cloth: 0x2a2d37, lining: 0x111218, trim: 0x5c6274, mark: 0x5c6274, suit: [0x111218, 0x1c1e25, 0x1c1e25], shoe: 0x111218, cut: { f: 0.94, s: 0.94, b: 1.0, style: 'long', vent: 0.3, flare: 0.2, stiff: 0.09 }, hood: 'down', band: 'none', crest: 'none', wind: 0.2 },
  k_tare: { name: '影・垂れ頭巾', cloth: 0x2a2d37, lining: 0x111218, trim: 0x5c6274, mark: 0x5c6274, suit: [0x111218, 0x1c1e25, 0x1c1e25], shoe: 0x111218, cut: { f: 0.42, s: 0.5, b: 0.56, style: 'point', flare: 0.4, stiff: 0.09 }, hood: 'down', band: 'none', crest: 'none', wind: 0.2 },
  k_ogaito: { name: '影・大外套', cloth: 0x2a2d37, lining: 0x111218, trim: 0x5c6274, mark: 0x101116, suit: [0x111218, 0x1c1e25, 0x1c1e25], shoe: 0x111218, cut: { f: 0.2, s: 0.2, b: 0.24, style: 'round', flare: 0.3, stiff: 0.09 }, hood: 'up', band: 'solid', crest: 'none', wind: 0.2 },
  k_kagegashira: { name: '影・影の頭', cloth: 0x2a2d37, lining: 0x111218, trim: 0x5c6274, mark: 0x9aa0ac, suit: [0x111218, 0x1c1e25, 0x1c1e25], shoe: 0x111218, cut: { f: 1.0, s: 1.0, b: 1.06, style: 'long', vent: 0.16, flare: 0.16, stiff: 0.09 }, hood: 'down', band: 'fuchi', fuchi: 0x101116, crest: 'none', wind: 0.2 },
  k_nukegara: { name: '影・抜け殻', cloth: 0x2a2d37, lining: 0x111218, trim: 0x5c6274, mark: 0x5c6274, suit: [0x111218, 0x1c1e25, 0x3c404c], shoe: 0x111218, cut: { f: 1.0, s: 1.0, b: 1.06, style: 'long', vent: 0.12, flare: 0.14, stiff: 0.09 }, hood: 'up', band: 'none', crest: 'none', wind: 0.2 },
};
// 主人公の配色の 3 案（docs/116 §8）。?wear=a|b|c|d で切り替え。既定は HERO_DEF
//   a 白：生成りの合羽に藍の頭巾・藍の帯（夜は大きい明るい面で立つ）／b 墨：墨の合羽に桃の一色／c 藍：藍の合羽に白藍の襟と脚絆（同じ色相で明るさの段）
const HERO = {
  a: { cowl: true, cloth: 0xe2dccd, lining: 0x252c55, mark: 0x252c55, suit: [0x1a1b2b, 0xdcdde0, 0x252c55], obi: [0.03, 0.088] },
  b: { cowl: false, cloth: 0x26262e, lining: 0xe58aa0, mark: 0xe58aa0, suit: [0x17171d, 0x3d3d4b, 0xe58aa0] },
  d: { cowl: false, cloth: 0x26262e, lining: 0xe2dccd, mark: 0xe58aa0, suit: [0x3d3d4b, 0xe2dccd, 0xe58aa0], legG: 0, bodyK: 0.4, band: 'fuchi', fuchi: 0xe2dccd },   // 既定（docs/116 §9・§10）：墨の合羽を生成りの太い縁で縁取る。桃は縁の内側の細い線と紐。手甲と裏も生成り。脚絆は灰墨（下の服の色の口をそのまま使い、ほかの所を bodyK で暗くする）
  c: { cowl: true, cloth: 0x2f3f7e, lining: 0xa9bfe0, mark: 0xdfe6f0, suit: [0x181a2c, 0xb9c8e2, 0x1d2850] },
};
const HERO_DEF = 'd';
export const HERO_WEAR = QS && HERO[QS.get('wear')] ? QS.get('wear') : HERO_DEF;
Object.assign(KUMI.kaze, HERO[HERO_WEAR]);
// 見た目の名 → 組。無い名は役の組（定速会・大太刀・居合・弓＝定速会、猫足＝猫足、無風＝無風）
export const LOOK_KUMI = { k_kashira: 'k_kashira', k_kakeya: 'k_kakeya', k_tobi2: 'k_tobi2', k_hashigo: 'k_hashigo', k_nawa: 'k_nawa', k_wakamatoi: 'k_wakamatoi', k_renjaku: 'k_renjaku', k_tsubame: 'k_tsubame', k_mino: 'k_mino', k_kai: 'k_kai', k_sendatsu: 'k_sendatsu', k_yane: 'k_yane', k_ogi: 'k_ogi', k_kasa: 'k_kasa', k_kusari: 'k_kusari', k_deshi: 'k_deshi', k_hoko: 'k_hoko', k_naginata: 'k_naginata', k_musha: 'k_musha', k_a: 'k_a', k_un: 'k_un', k_taiko: 'k_taiko', k_jitte: 'k_jitte', k_odachi: 'k_odachi', k_iai: 'k_iai', k_yumi: 'k_yumi', k_banto: 'k_banto', k_wakashu: 'k_wakashu', k_koneko: 'k_koneko', k_saosashi: 'k_saosashi', k_temoto: 'k_temoto', k_ishidan: 'k_ishidan', k_nukegara: 'k_nukegara', k_boss7: 'k_boss7', k_narabi: 'k_narabi', k_nagayari: 'k_nagayari', k_tare: 'k_tare', k_ogaito: 'k_ogaito', k_kagegashira: 'k_kagegashira', banta: 'banta', maneki: 'maneki', deshi: 'maneki', muku: 'muku', tsubame: 'muku', tobi: 'tobi', tobiB: 'tobi', tobiC: 'tobi', wakashu: 'tobi', matoi: 'matoi', kage: 'kage', kageB: 'kage', mufu5: 'mufu5' };
const ROLE_KUMI = { hero: 'kaze', teisoku: 'teisoku', odachi: 'teisoku', iai: 'teisoku', yumi: 'teisoku', neko: 'neko', mufu: 'mufu' };
// 主人公の縁（Lv の節目。docs/110 §4）：[Lv, 色, 形, 名]。色は増やさない（生成り・西日・紅の 3 つ。docs/113 S-11）。段は線の形で作る：1＝細い一本、2＝太い一本、3＝太い一本＋細い一本
export const TRIMS = [[1, 0xece4d0, 1, '生成りの細縁'], [5, 0xece4d0, 2, '生成りの太縁'], [10, 0xece4d0, 3, '生成りの二本縁'], [20, 0xffc878, 2, '西日の太縁'], [30, 0xffc878, 3, '西日の二本縁'], [40, 0xec5b45, 2, '紅の太縁'], [50, 0xec5b45, 3, '紅の二本縁'], [60, 0xec5b45, 4, '紅の太縁に西日の一本']];
export const trimOf = (lv) => { let t = TRIMS[0]; for (const x of TRIMS) if ((+lv || 1) >= x[0]) t = x; return t; };
export function wearSpec(role, look) { const k = (look && LOOK_KUMI[look]) || ROLE_KUMI[role] || 'teisoku'; return Object.assign({ key: k }, KUMI[k]); }

// ───────── 下の服：体の肌の三角形を、上衣の材質で描く ─────────
// parts：native.js の buildGear の parts（mpos＝静止姿勢の模型の座標、idx＝索引）。体・上衣・下衣は同じ頂点の列を共有している（VRoid の書き出し）。
export function wearPrep({ parts, R, s }) {
  const body = parts.find((p) => p.kind === 1 && !p.face && /Body/i.test(p.name)), tops = parts.find((p) => /Tops/i.test(p.name)), bots = parts.find((p) => /Bottoms/i.test(p.name));
  if (!body || !tops || body.m.geometry.attributes.position !== tops.m.geometry.attributes.position) return null;
  const P = body.mpos, wrX = Math.abs(R.leftHand.x), neckY = R.neck.y, ankY = R.leftFoot.y, keep = [], suit = [];
  for (let i = 0; i < body.idx.length; i += 3) { const a = body.idx[i], b = body.idx[i + 1], c = body.idx[i + 2];
    const ax = (Math.abs(P[a * 3]) + Math.abs(P[b * 3]) + Math.abs(P[c * 3])) / 3, y = (P[a * 3 + 1] + P[b * 3 + 1] + P[c * 3 + 1]) / 3;
    if (ax < wrX - 0.004 * s && y < neckY + 0.02 * s && y > ankY + 0.005 * s) suit.push(a, b, c); else keep.push(a, b, c); }
  // 体の寸法（合羽の形と当たりに使う）：帯ごとの前・後ろ・横の端
  const band = (y0, y1, xm) => { let zf = -1e9, zb = 1e9, xw = 0, n = 0; for (const v of new Set(suit)) { const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; if (y < y0 || y > y1 || Math.abs(x) > xm) continue; n++; if (z > zf) zf = z; if (z < zb) zb = z; if (Math.abs(x) > xw) xw = Math.abs(x); } return n ? { zf, zb, xw } : { zf: 0.09 * s, zb: -0.09 * s, xw: 0.14 * s }; };
  const armY = R.leftUpperArm.y, shX = Math.abs(R.leftUpperArm.x), hipY = R.hips.y;
  const m = { sh: band(armY - 0.1 * s, armY + 0.01 * s, shX * 0.9), bust: band(armY - 0.24 * s, armY - 0.08 * s, shX), waist: band(hipY + 0.05 * s, hipY + 0.2 * s, 0.3 * s), hip: band(hipY - 0.14 * s, hipY + 0.04 * s, 0.3 * s), neck: band(neckY + 0.025 * s, neckY + 0.05 * s, 0.1 * s) };
  return { body, tops, bots, keep, suit, m };
}
// 下の服の絵（体の UV の上に、静止姿勢の位置から描く）。R＝明るさ、G＝手甲・脚絆、B＝帯・紐・衿
// 下の服の絵は、同じ見本・同じ設定なら同じ絵になる（入力の指紋で覚えて写す。docs/127 P1：相手を作るたびに CPU×4 で 0.2〜0.4 秒かかっていた）。?perf=0 で前
const SC = new Map(), SC_MAX = 4;
const fnvArr = (h, a) => { const u = a instanceof Float32Array || a instanceof Uint32Array ? new Uint32Array(a.buffer, a.byteOffset, a.length) : null; if (u) for (let i = 0; i < u.length; i++) h = Math.imul(h ^ u[i], 16777619); else for (let i = 0; i < a.length; i++) h = Math.imul(h ^ (a[i] * 2654435761 | 0), 16777619); return h; };
export function paintSuit(uv, idx, P, R, s, N = 512, legG = 255, bodyK = 1, gk = 0.55, gkey = 'suit', async = false) {   // async：初めての絵の画素を Worker で（cv._ready が描き終えた時に解ける。それまでは白紙）。docs/127
  if (!PERF) return paintSuit0(uv, idx, P, R, s, N, legG, bodyK, gk, gkey);
  let h = 2166136261; h = fnvArr(h, uv.array); h = fnvArr(h, idx); h = fnvArr(h, P); h = fnvArr(h, new Float32Array(Object.keys(R).sort().flatMap((k) => (R[k] && R[k].isVector3 ? [R[k].x, R[k].y, R[k].z] : []))));
  const sig = [h >>> 0, uv.count, idx.length, P.length, s, N, legG, bodyK, gk, gkey, GRIME].join('|'), hit = SC.get(sig);
  const copy = (src) => { const c = document.createElement('canvas'); c.width = c.height = N; c.getContext('2d', { willReadFrequently: true }).drawImage(src, 0, 0); return c; };
  if (hit) { SC.delete(sig); SC.set(sig, hit); return copy(hit); }
  const put = (cv) => { SC.set(sig, copy(cv)); while (SC.size > SC_MAX) { const k = SC.keys().next().value; SC.get(k).width = 0; SC.delete(k); } };
  if (async && GWON && GW !== false) { const cv = document.createElement('canvas'); cv.width = cv.height = N; const cx = cv.getContext('2d', { willReadFrequently: true }), im = cx.createImageData(N, N);
    const uvA = new Float64Array(uv.count * 2); for (let i = 0; i < uv.count; i++) { uvA[i * 2] = uv.getX(i); uvA[i * 2 + 1] = uv.getY(i); }
    const Rp = {}; for (const k of Object.keys(R)) if (R[k] && R[k].isVector3) Rp[k] = { x: R[k].x, y: R[k].y, z: R[k].z };
    cv._ready = gwCall({ type: 'suit', D: im.data.buffer.slice(0), a: [N, s, legG, bodyK, gk, gkey, GRIME], uvA, idx: Int32Array.from(idx), P: Float32Array.from(P), R: Rp }).then((buf) => { if (buf) { im.data.set(buf); cx.putImageData(im, 0, 0); } else { const c2 = paintSuit0(uv, idx, P, R, s, N, legG, bodyK, gk, gkey); cx.drawImage(c2, 0, 0); c2.width = 0; } put(cv); return true; });
    return cv; }
  const cv = paintSuit0(uv, idx, P, R, s, N, legG, bodyK, gk, gkey); put(cv); return cv;
}
function paintSuit0(uv, idx, P, R, s, N = 512, legG = 255, bodyK = 1, gk = 0.55, gkey = 'suit') {   // gk：使い込んだ跡の強さ（docs/121 A-18。主人公 1、相手 0.55。0 で無し）   // legG：脚絆の G（255＝手甲と同じ色、0＝下の服の色そのまま）。bodyK：脚絆・手甲・紐でない所の明るさの倍率（脚絆を下の服の色で塗る時、ほかを暗くして差を付ける）
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const cx = cv.getContext('2d', { willReadFrequently: true }), im = cx.createImageData(N, N), D = im.data, done = new Uint8Array(N * N);
  const uvA = new Float64Array(uv.count * 2); for (let i = 0; i < uv.count; i++) { uvA[i * 2] = uv.getX(i); uvA[i * 2 + 1] = uv.getY(i); }
  suitPx(D, N, uvA, idx, P, R, s, legG, bodyK, gk, gkey, GRIME);
  cx.putImageData(im, 0, 0); return cv;
}

// ───────── 合羽の絵（表・裏・縁・紋・柄）─────────
// 横 512＝首のまわり一周（0＝前の中心、256＝背の中心）、縦 0〜184＝襟から裾（表）、192〜256＝裏。頭巾と襟は表の上の端（無地）と裏を引く
const TW = 1024, TH = 512, TK = TW / 512, V_OUT = 0.72, V_LIN = 0.86;
const hex = (c) => '#' + new THREE.Color(c).getHexString();
const CREST = {
  // 風切羽：三枚の羽を斜めに重ねる（主人公）
  hane(c) { for (let k = 0; k < 3; k++) { c.save(); c.translate(-0.42 + k * 0.42, 0.1 - k * 0.08); c.rotate(-0.5); c.beginPath(); c.moveTo(0, 0.95); c.quadraticCurveTo(-0.34, 0.1, -0.05, -0.9); c.quadraticCurveTo(0.3, 0.0, 0, 0.95); c.fill(); c.restore(); } },
  // 丸に一つ引き（定速会：一定の速さ）
  ichi(c) { c.lineWidth = 0.17; c.beginPath(); c.arc(0, 0, 0.84, 0, 7); c.stroke(); c.fillRect(-0.62, -0.13, 1.24, 0.26); },
  // 丸に二つ引き（鳶・纏持ち）
  niji(c) { c.lineWidth = 0.17; c.beginPath(); c.arc(0, 0, 0.84, 0, 7); c.stroke(); c.fillRect(-0.6, -0.36, 1.2, 0.22); c.fillRect(-0.6, 0.14, 1.2, 0.22); },
  // 拍子木（番太）：丸の中に縦の二本
  ban(c) { c.lineWidth = 0.17; c.beginPath(); c.arc(0, 0, 0.84, 0, 7); c.stroke(); c.fillRect(-0.36, -0.55, 0.24, 1.1); c.fillRect(0.12, -0.55, 0.24, 1.1); },
  // 鈴（猫足）：丸・横の切れ目・口
  suzu(c) { c.lineWidth = 0.19; c.beginPath(); c.arc(0, 0.05, 0.78, 0, 7); c.stroke(); c.fillRect(-0.78, -0.02, 1.56, 0.16); c.beginPath(); c.arc(0, 0.42, 0.17, 0, 7); c.fill(); c.fillRect(-0.12, -1.0, 0.24, 0.3); },
  // 招き（猫の顔）
  maneki(c) { c.beginPath(); c.arc(0, 0.15, 0.7, 0, 7); c.fill(); for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(sx * 0.7, -0.05); c.lineTo(sx * 0.62, -0.92); c.lineTo(sx * 0.12, -0.45); c.fill(); } },
  // 鳥の群れ（椋）：山形を三つ
  tori(c) { c.lineWidth = 0.17; c.lineJoin = 'miter'; for (const [x, y, k] of [[0, -0.35, 1], [-0.5, 0.4, 0.7], [0.5, 0.4, 0.7]]) { c.beginPath(); c.moveTo(x - 0.42 * k, y - 0.1 * k); c.lineTo(x, y + 0.3 * k); c.lineTo(x + 0.42 * k, y - 0.1 * k); c.stroke(); } },
  // 円相（無風）：途中で切れた一筆の丸
  enso(c) { c.lineWidth = 0.15; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, 0.8, -1.2, 4.3); c.stroke(); },
  none() {},
};
function* paintPoncho(cv, sp, col, geo, mode = 'sync') {   // 生成器（docs/127）：前半（形と柄）は一度に、汚し（grimePoncho）は段ごとに yield   // geo：{ s, circ（肩の輪の一周 m）, tot（襟から一番長い裾まで m）, yoke（襟から肩の輪 m）, hem(θ), Lc（列ごとの裾の長さ m）, Lb（切れ込みを除いた長さ）, pl（ひだ） }。縦は長さに比例（紋が歪まない）
  const c = cv.getContext('2d', { willReadFrequently: GRIME }), H0 = Math.round(TH * V_OUT), py = H0 / geo.tot, s = geo.s, cols = geo.Lc.length, sh = (k) => hex(col.cloth.clone().multiplyScalar(k));
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.fillStyle = hex(col.cloth); c.fillRect(0, 0, TW, H0 + 8); c.fillStyle = hex(col.lining); c.fillRect(0, H0 + 8, TW, TH - H0 - 8);
  // 裾の線は、形（列と列のあいだは直線）と同じ折れ線で引く。柄の縁が形の裾と平行になり、段にならない
  const at = (x, arr) => { const f = ((x / TW * cols) % cols + cols) % cols, i = Math.floor(f), t = f - i; return (geo.yoke + arr[i] * (1 - t) + arr[(i + 1) % cols] * t) * py; }, hemY = (x) => at(x, geo.Lc), bandY = (x) => at(x, geo.Lb);
  const band = sp.band, mk = hex(col.mark), tr = hex(col.trim);
  const along = (d0, d1, color, dash, ref) => { ref = ref || bandY; c.fillStyle = color; const seg = (x0, x1) => { c.beginPath(); for (let x = x0; x <= x1; x += 4) c.lineTo(x, ref(x) - d1 * s * py); for (let x = x1; x >= x0; x -= 4) c.lineTo(x, ref(x) - d0 * s * py + (d0 === 0 ? 10 : 0)); c.closePath(); c.fill(); };
    if (!dash) seg(0, TW); else for (let x = 0; x < TW; x += dash) seg(x, x + Math.round(dash * 0.62)); };   // 裾から d0〜d1（身長比）の帯。dash：破線の周期（px）
  // 地の目（ごく弱い横の織り）と、肩の当て布（一段濃い。縫い目の点線）
  if (!GRIME) { c.fillStyle = sh(0.93); for (let y = 3; y < H0; y += 7) c.fillRect(0, y, TW, 1.5); }   // 汚しの時は、糸ごとに違う織り（grimePoncho）に置き換える（同じ間隔の線を作らない）
  { const yk = (geo.yoke + 0.045 * s) * py; c.fillStyle = sh(0.84); c.fillRect(0, 0, TW, yk); c.fillStyle = sh(0.6); c.fillRect(0, yk, TW, 2.5); c.fillStyle = mk; c.globalAlpha = 0.5; for (let x = 0; x < TW; x += 14) c.fillRect(x, yk - 7, 8, 2); c.globalAlpha = 1; }
  // 折り目：ひだの谷の列に、裾へ広がる楔の陰と、その隣の細い光
  { const n = geo.pl.length, w = TW / n, y1 = geo.yoke * py;
    for (let i = 0; i < n; i++) { const k = Math.min(1, Math.abs(geo.pl[i]) * 1.3); if (k < 0.2) continue; const x = i * w, yh = hemY(x), y0 = y1 + (yh - y1) * (0.42 - 0.3 * k), dark = geo.pl[i] < 0;
      for (const xo of [0, TW, -TW]) { c.fillStyle = dark ? sh(0.7) : sh(1.13); c.beginPath(); c.moveTo(x + xo + w * 0.08, y0); c.lineTo(x + xo + w * (dark ? 0.1 + 0.5 * k : 0.22), yh + 10); c.lineTo(x + xo - w * (dark ? 0.22 * k : 0.04), yh + 10); c.closePath(); c.fill(); } } }
  { c.fillStyle = sh(0.5); c.fillRect(TW / 2 - 5, 0, 10, 24); c.fillStyle = sh(1.18); c.fillRect(TW / 2 - 9, 0, 4, 24); c.fillRect(TW / 2 + 5, 0, 4, 24); }   // 背の縫い目（頭巾の後ろの中心の線。頭巾は上の端の行を引く）
  if (band === 'sashiko') { c.strokeStyle = mk; c.globalAlpha = 0.4; c.lineWidth = 1.6; for (let x = -TH; x < TW + TH; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + H0, H0); c.stroke(); c.beginPath(); c.moveTo(x + H0, 0); c.lineTo(x, H0); c.stroke(); } c.globalAlpha = 1; }
  if (band === 'speckle') { c.fillStyle = mk; let sd = 7; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }; for (let i = 0; i < 170; i++) { const x = rnd() * TW, y = (geo.yoke + 0.06 * s) * py + rnd() * (hemY(x) - (geo.yoke + 0.1 * s) * py), r = (1.2 + rnd() * 1.8) * TK; c.beginPath(); c.ellipse(x, y, r * 0.8, r * 1.6, 0, 0, 7); c.fill(); } }
  if (band === 'wing') { c.strokeStyle = mk; c.lineCap = 'butt'; const yb = (geo.yoke + geo.Lb[cols >> 1] * 0.8) * py; for (const [k, lw] of [[0.2, 0.03], [0.13, 0.016]]) { c.lineWidth = lw * s * py; c.beginPath(); c.moveTo(TW * (0.5 - k), geo.yoke * py); c.lineTo(TW * 0.5, yb - (0.2 - k) * 2.2 * s * py); c.lineTo(TW * (0.5 + k), geo.yoke * py); c.stroke(); } }   // 椋・燕：翼の二本線（背で V に交わる）。これだけ
  if (band === 'dash') along(0.07, 0.092, mk, 64);   // 車線の破線（定速会）
  if (band === 'double' || band === 'sashiko') { along(0.055, 0.073, mk); along(0.09, 0.108, mk); }
  if (band === 'solid') along(0.06, 0.09, mk);
  if (band === 'fuchi') { const y0 = geo.yoke * py, top = (x, k, d) => { const h = bandY(x); return h - Math.max(0.05 * s * py, k * (h - y0)) - d * s * py; }, fill = (col, k, d0, d1) => { c.fillStyle = col; c.beginPath(); for (let x = 0; x <= TW; x += 4) c.lineTo(x, top(x, k, d1)); for (let x = TW; x >= 0; x -= 4) c.lineTo(x, d0 == null ? hemY(x) + 10 : top(x, k, d0)); c.closePath(); c.fill(); };
    fill(hex(sp.fuchi), 0.16, null, 0); fill(mk, 0.16, 0, 0.014); }   // 主人公：裾の太い縁（丈の 16%、少なくとも 0.05）。法被の縁取り。内側の境に差し色の細い線
  if (sp.rim) along(0, sp.rimW || 0.028, hex(sp.rim));   // 外周の細い明るい縁（裾の線に沿う。統括 2026-12-11：宵の路面に溶けない）
  if (band === 'obi') { const ob = sp.obi || [0.062, 0.088]; along(ob[0], ob[1], mk); }   // 主人公：裾の上の生成りの一本（夜の後ろ姿でも読める）。縁（Lv の印）はその下
  if (band === 'tasuki') { c.strokeStyle = mk; c.lineWidth = 0.05 * s * py; c.beginPath(); c.moveTo(TW * 0.1, 0); c.lineTo(TW * 0.5, (geo.yoke + 0.34 * s) * py); c.lineTo(TW * 0.9, 0); c.stroke(); }   // 襷（背で交わる白い帯）
  const tn = col.trimN || 2, tw = band === 'none' || band === 'tasuki' ? 0.01 : tn === 1 ? 0.014 : 0.026; along(tw, tw + 0.006, sh(0.55), 0, hemY); along(0, tw, tr, 0, hemY);   // 縁（裾の折り返し）と、その上の陰（布の厚み）
  if (tn >= 3) along(0.036, 0.046, tn === 4 ? '#ffc878' : tr, 0, hemY);   // 二本目（主人公の Lv の節目）
  const fn = CREST[sp.crest] || CREST.none, d = 0.22 * s, Lb = geo.Lb[geo.Lb.length >> 1], yb = geo.yoke + Math.min(0.27 * s, Lb * 0.46), rx = 0.5 * d / (geo.circ * (1 + 0.5 * (yb - geo.yoke) / Math.max(Lb, 1e-3))) * TW;
  c.fillStyle = mk; c.strokeStyle = mk; c.save(); c.translate(TW / 2, yb * py); c.scale(rx * (sp.cut.style === 'point' ? 0.72 : 1), 0.5 * d * py); fn(c); c.restore();   // 背の紋
  if (sp.key !== 'kaze') { c.save(); c.translate(TW * 0.09, (geo.yoke + 0.1 * s) * py); c.scale(0.045 * s / geo.circ * TW, 0.045 * s * py); fn(c); c.restore(); }   // 胸の小さな紋（相手は正面から見る）
  if (GRIME) yield* grimePoncho(c, sp.key, geo, hemY, H0, py, TW, TH, sp.key === 'kaze' ? 1 : 0.55, mode);   // 使い込んだ跡（docs/121 A-18）：主人公は強く、相手は弱く（全員が新品だと主人公だけ浮く）
}

// ───────── 合羽 ─────────
const _a = V(), _b = V(), _c = V(), _n = V(), _m = new THREE.Matrix4();
// 裾の長さ（肩の輪から。th：0＝前、π＝後ろ）
function hemLen(cut, th) {
  const c = Math.cos(th), front = Math.max(0, c), back = Math.max(0, -c), side = 1 - Math.abs(c);
  let L = cut.f * front * front + cut.b * back * back + cut.s * (1 - front * front - back * back);
  if (cut.style === 'point') { const d = Math.abs(Math.atan2(Math.sin(th), Math.cos(th))); L = cut.s + (cut.f - cut.s) * Math.pow(Math.max(0, 1 - d / 1.3), 1.4) + (cut.b - cut.s) * Math.pow(Math.max(0, 1 - (Math.PI - d) / 1.35), 1.3); if (cut.f < cut.s) L = Math.min(L, cut.s); }
  else if (cut.style === 'box') L = cut.s + (cut.f - cut.s) * sm(0.55, 0.9, front) + (cut.b - cut.s) * sm(0.35, 0.8, back);
  else if (cut.style === 'swallow') { const d = Math.PI - Math.abs(Math.atan2(Math.sin(th), Math.cos(th))); L = cut.s + (cut.f - cut.s) * front * front + (cut.b - cut.s) * Math.exp(-Math.pow((d - 0.5) / 0.32, 2)) + (cut.b * 0.45 - cut.s) * Math.exp(-Math.pow(d / 0.2, 2)) * 0.6; }
  else if (cut.style === 'slant') L = cut.f + (cut.b - cut.f) * Math.pow(0.5 + 0.5 * Math.cos(th - (cut.at == null ? 2.5 : cut.at)), cut.pw || 1.3);   // 斜めの裾：刀の腕の側が短く、反対の肩から背へ長い（f＝いちばん短い所、b＝いちばん長い所、at＝長い所の向き）
  else if (cut.style === 'long') { L = cut.s + (cut.f - cut.s) * sm(0.2, 0.9, front) + (cut.b - cut.s) * sm(0.0, 0.75, back); const d = Math.PI - Math.abs(Math.atan2(Math.sin(th), Math.cos(th))); L *= 1 - (cut.vent == null ? 0.17 : cut.vent) * Math.exp(-Math.pow(d / 0.1, 2)); }   // 長い外套：背の真ん中に切れ込み（馬乗り。裾が二つに割れて、丸い塊に見えない）
  return Math.max(0.1, L + 0 * side);
}
// ───────── 合羽の絵の使い回しと分けて描く（docs/127 P1）。?perf=0 で前（毎回その場で描き切る）─────────
//   合羽の絵（1024×512 の 2D の絵に画素ごとの汚し）は、CPU ×4 で 1 枚 1〜3.5 秒かかり、遊びの途中（相手の組み立て・duel:start の見た目・Lv の縁）で止まりの元だった。
//   (1) 同じ人物へ同じ組を描き直す時は描かない（絵も GPU へ上げ直さない）。(2) 同じ組・同じ寸法の絵は覚えておき、写すだけ（最大 PC_MAX 枚）。
//   (3) 初めての組は、呼び手が望めば（slice）何コマかに分けて描き、描き終えてから GPU へ上げる。描き終えた絵は前と画素まで同じ。
export const PERF = !(QS && QS.get('perf') === '0');
const GWON = PERF && !(QS && QS.get('gw') === '0') && typeof Worker !== 'undefined';   // 汚しの画素を Worker で（?gw=0 で段に分けてその場で）
const PC = new Map(), PC_MAX = 6;
const pcGet = (sig) => { const v = PC.get(sig); if (v) { PC.delete(sig); PC.set(sig, v); } return v; };
const pcPut = (sig, cv) => { const c2 = document.createElement('canvas'); c2.width = cv.width; c2.height = cv.height; c2.getContext('2d').drawImage(cv, 0, 0); PC.set(sig, c2); while (PC.size > PC_MAX) { const k = PC.keys().next().value, o = PC.get(k); o.width = o.height = 0; PC.delete(k); } };
const rnd6 = (x) => (typeof x === 'number' ? Math.round(x * 1e6) / 1e6 : x);
const sigOf = (sp, col, geo) => JSON.stringify([sp, [col.cloth, col.lining, col.trim, col.mark].map((c) => c.getHexString()), col.trimN, geo.s, geo.circ, geo.tot, geo.yoke, geo.pl, geo.Lc, geo.Lb, GRIME], (k, v) => rnd6(v));
const sliceYield = () => new Promise((res) => setTimeout(res, 0));
export const ponchoCache = () => ({ n: PC.size, worker: GW === false ? 'failed' : GW ? 'on' : GWON ? 'unused' : 'off', clear: () => PC.clear() });   // 確かめ用（tools/perf_look.js）

export class Poncho {
  // o：{ s, R（静止の骨の位置・模型の座標）, m（wearPrep の寸法）, restM（骨の名 → 模型 → 骨の局所の行列）, bones（骨の名 → 生の骨）, cm（材質）, hair（髪の頂点の列：頭巾の大きさ）, spec, still }
  constructor(o) {
    const s = this.s = o.s, R = o.R, m = o.m, C = this.C = o.cols || 28, RW = this.R = o.rows || 9; this.o = o; this.still = !!o.still; this.t = 0; this.init = false; this.k = 1; this.lodLow = false;
    const top = R.upperChest ? 'upperChest' : 'chest'; this.names = []; const bi = (n) => { let i = this.names.indexOf(n); if (i < 0) { i = this.names.length; this.names.push(n); } return i; };
    this.Mb = []; const loc = (n, p) => p.clone().applyMatrix4(o.restM[n]);
    // 固定の点（骨に付く）：輪 0（襟）・輪 1（肩）・当たりの筒の端
    const rig = this.rig = { b: [], l: [], b2: [], l2: [], w: [] }, addR = (n, p, n2, w) => { rig.b.push(bi(n)); const a = loc(n, p); rig.l.push(a.x, a.y, a.z); if (n2 && o.restM[n2]) { rig.b2.push(bi(n2)); const q = loc(n2, p); rig.l2.push(q.x, q.y, q.z); rig.w.push(w); } else { rig.b2.push(-1); rig.l2.push(0, 0, 0); rig.w.push(0); } return rig.b.length - 1; };
    const armY = R.leftUpperArm.y, shX = Math.abs(R.leftUpperArm.x), neckY = R.neck.y, zc = (m.sh.zf + m.sh.zb) / 2, nz = (m.neck.zf + m.neck.zb) / 2;
    const nrx = Math.max(m.neck.xw, 0.04 * s) + 0.026 * s, nrf = Math.max(m.neck.zf - nz, 0.04 * s) + 0.03 * s, nrb = Math.max(nz - m.neck.zb, 0.04 * s) + 0.028 * s;
    this.th = []; this.ring0 = []; this.ring1 = []; const r0 = [], r1 = [];
    const ax = shX + 0.035 * s, af = m.sh.zf - zc + 0.03 * s, ab = zc - m.sh.zb + 0.035 * s;
    for (let i = 0; i < C; i++) { const th = i / C * Math.PI * 2, sn = Math.sin(th), cs = Math.cos(th); this.th.push(th);
      const p0 = V(sn * nrx, neckY + 0.012 * s - 0.03 * s * Math.max(0, cs) + 0.012 * s * Math.max(0, -cs), nz + cs * (cs > 0 ? nrf : nrb)); r0.push(p0);
      // 肩の輪：角の丸い四角（肩の端は上腕の付け根の上、前と後ろは胸と背の面の外）
      const e = 2.6, k = Math.pow(Math.pow(Math.abs(sn), e) + Math.pow(Math.abs(cs), e), -1 / e), side = Math.pow(Math.abs(sn * k), 2.2);
      const p1 = V(sn * k * ax, armY + 0.042 * s * side - 0.055 * s * (1 - side) - 0.015 * s * Math.max(0, cs), zc + cs * k * (cs > 0 ? af : ab)); r1.push(p1);
      this.ring0.push(addR(top, p0)); this.ring1.push(addR(top, p1, sn > 0 ? 'leftShoulder' : 'rightShoulder', 0.75 * side)); }
    this.rest0 = r0; this.rest1 = r1; this.lat1 = r1.map((p, i) => p.distanceTo(r1[(i + 1) % C])); this.circ = this.lat1.reduce((a, b) => a + b, 0); this.yoke = r0[C / 2 | 0].distanceTo(r1[C / 2 | 0]);
    // 当たりの筒（a・b＝固定の点の番号、r＝半径）
    const caps = this.caps = [], cap = (n1, p1, n2, p2, r) => caps.push({ a: addR(n1, p1), b: addR(n2, p2), r: r * s });
    const hipY = R.hips.y, hz = (m.hip.zf + m.hip.zb) / 2, hr = (m.hip.zf - m.hip.zb) / 2 / s, wz = (m.waist.zf + m.waist.zb) / 2, wr = (m.waist.zf - m.waist.zb) / 2 / s, bzr = (m.bust.zf - m.bust.zb) / 2 / s, bz = (m.bust.zf + m.bust.zb) / 2, sp = R.spine ? 'spine' : 'hips', ch = R.chest ? 'chest' : sp;
    for (const sx of [-1, 1]) { const tx = sx * Math.max(0.02 * s, m.waist.xw - wr * s), bx = sx * Math.max(0.03 * s, shX - bzr * s * 0.9);
      cap('hips', V(sx * Math.max(0.02 * s, m.hip.xw - hr * s), hipY - 0.06 * s, hz), sp, V(tx, hipY + 0.12 * s, wz), Math.max(hr, wr) + 0.012);
      cap(sp, V(tx, hipY + 0.12 * s, wz), top, V(bx, armY - 0.14 * s, bz), Math.max(wr, bzr) + 0.012);
      cap(top, V(bx, armY - 0.14 * s, bz), top, V(sx * (shX - 0.03 * s), armY - 0.02 * s, zc), Math.max(bzr, (m.sh.zf - m.sh.zb) / 2 / s) + 0.008);
      const S = sx > 0 ? 'left' : 'right', ua = R[S + 'UpperArm'], la = R[S + 'LowerArm'], hd = R[S + 'Hand'], ul = R[S + 'UpperLeg'], ll = R[S + 'LowerLeg'], ft = R[S + 'Foot'];
      cap(S + 'UpperArm', ua, S + 'UpperArm', la, 0.084); cap(S + 'LowerArm', la, S + 'LowerArm', hd, 0.074);
      cap(S + 'UpperLeg', ul, S + 'UpperLeg', ll, 0.082); cap(S + 'LowerLeg', ll, S + 'LowerLeg', ft, 0.058); }
    this.rigN = rig.b.length; this.rp = new Float32Array(this.rigN * 3);
    // 粒（輪×列）。p＝今、q＝前
    this.p = new Float32Array(C * RW * 3); this.q = new Float32Array(C * RW * 3); this.nrm = new Float32Array(C * RW * 3); this.tg = new Float32Array(C * RW * 3); this.dp = new Float32Array(C * RW * 3);
    this.pl = new Float32Array(C); for (let i = 0; i < C; i++) this.pl[i] = (Math.sin(i * 2.4 + 0.7) + 0.6 * Math.sin(i * 5.1 + 1.9) + 0.35 * Math.sin(i * 9.3)) / 1.6;   // ひだ（列ごとの出入り。規則正しく並ばない）
    this.Lc = new Float32Array(C); this.dl = new Float32Array(C);
    // 骨に付く形（襟の巻き・頭巾）：模型の座標で作り、骨の局所へ写す
    this.stat = []; this.buildStatic(o);
    // 形の入れ物
    const nCape = (C + 1) * RW * 2; let nv = nCape; for (const st of this.stat) { st.base = nv; nv += st.n; } this.nv = nv;
    const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(nv * 2), 2));
    const UV = g.attributes.uv; for (let r = 0; r < RW; r++) for (let i = 0; i <= C; i++) { const k = r * (C + 1) + i, v = r / (RW - 1); UV.setXY(k, i / C, 0.004 + v * (V_OUT - 0.008)); UV.setXY((C + 1) * RW + k, i / C, V_LIN); }
    for (const st of this.stat) for (let k = 0; k < st.n; k++) UV.setXY(st.base + k, st.uv[k * 2], st.uv[k * 2 + 1]);
    this.cv = document.createElement('canvas'); this.cv.width = TW; this.cv.height = TH; this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.flipY = false; this.tex.wrapS = THREE.RepeatWrapping; this.tex.anisotropy = 8;
    this.mat = o.cm({ map: this.tex, name: 'poncho' }); this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.line = outlineOf(this.mesh, this.mat, 0.0017); this.group = new THREE.Group(); this.group.add(this.mesh, this.line); this.group.name = 'poncho';
    this.col = {}; this.ready = this.setSpec(o.spec, null, o.slice ? { slice: true } : undefined);
  }
  buildStatic(o) {
    const s = this.s, R = o.R, m = o.m, C = this.C, top = R.upperChest ? 'upperChest' : 'chest', r0 = this.rest0, r1 = this.rest1;
    const mk = (name, bone, pos, idx, uv, tag) => { const n = pos.length / 3, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const pos0 = g.attributes.position.array.slice(), nrm0 = g.attributes.normal.array.slice(), M = o.restM[bone]; g.applyMatrix4(M);
      const st = { name, bone, pos0, nrm0, bi: this.names.indexOf(bone) < 0 ? (this.names.push(bone) - 1) : this.names.indexOf(bone), n, pos: g.attributes.position.array, nrm: g.attributes.normal.array, idx, uv, tag }; this.stat.push(st); return st; };
    const cowl = !!(o.spec && o.spec.cowl), cu = 0.004 + 0.02, UVc = (i, n) => [i / n, cu], UVl = (i, n) => [i / n, V_LIN];
    // 襟の巻き（輪 0 に沿った筒。後ろほど太い＝頭巾の付け根）
    { const NS = 7, pos = [], idx = [], uv = [], cen = V(0, 0, 0); r0.forEach((p) => cen.add(p)); cen.multiplyScalar(1 / C);
      for (let i = 0; i <= C; i++) { const p = r0[i % C], cs = Math.cos(this.th[i % C]), rad = (0.038 + 0.03 * Math.max(0, -cs)) * s, outw = _a.subVectors(p, cen).setY(0).normalize().clone();
        for (let j = 0; j < NS; j++) { const a = j / NS * Math.PI * 2; pos.push(p.x + outw.x * (Math.cos(a) * rad + 0.012 * s), p.y + 0.004 * s + Math.sin(a) * rad * 0.9, p.z + outw.z * (Math.cos(a) * rad + 0.012 * s)); uv.push(...(cowl || (Math.sin(a) > 0.5 && Math.cos(a) < 0.3) ? UVl(i, C) : UVc(i, C))); } }
      for (let i = 0; i < C; i++) for (let j = 0; j < NS; j++) { const a = i * NS + j, b = i * NS + (j + 1) % NS, c = a + NS, d = b + NS; idx.push(a, c, b, b, c, d); }
      mk('collar', top, pos, idx, uv, 'all'); }
    // 下ろした頭巾（背に垂れる袋。上の口は裏の色が覗く）
    { const NA = 9, NB = 7, pos = [], idx = [], uv = [], bk = C / 2 | 0, yT = r0[bk].y + 0.02 * s, H = 0.24 * s;
      const zAt = (y) => { const t = Math.min(1, Math.max(0, (r0[bk].y - y) / Math.max(1e-4, r0[bk].y - r1[bk].y))); return r0[bk].z + (r1[bk].z - r0[bk].z) * t - 0.012 * s; };
      for (let b = 0; b <= NB; b++) { const v = b / NB, w = (0.155 - 0.08 * Math.pow(v, 1.6)) * s * (b === NB ? 0.6 : 1), y = yT - v * H;
        for (let a = 0; a <= NA; a++) { const u = a / NA * 2 - 1, x = u * w, bul = (0.022 + 0.056 * Math.sqrt(Math.max(0, 1 - u * u)) * Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + v * 0.95)), 0.8)) * s;
          pos.push(x, y - 0.012 * s * u * u, zAt(y) - bul + 0.02 * s * u * u); uv.push(...(b === 0 || cowl ? UVl(a, NA) : [0.3 + 0.4 * a / NA, cu])); } }
      for (let b = 0; b < NB; b++) for (let a = 0; a < NA; a++) { const i0 = b * (NA + 1) + a, i1 = i0 + 1, i2 = i0 + NA + 1, i3 = i2 + 1; idx.push(i0, i1, i2, i1, i3, i2); }
      // 口の内側（裏の色の半月）
      const c0 = pos.length / 3; pos.push(0, yT - 0.035 * s, zAt(yT) - 0.02 * s); uv.push(0.5, V_LIN); for (let a = 0; a < NA; a++) idx.push(c0, a + 1, a);
      mk('hoodDown', top, pos, idx, uv, 'down'); }
    // 被った頭巾（頭の骨に付く殻。髪の外側＋余白。顔の窓は開ける。耳は猫足だけ）
    if (R.head) { const HC = R.head.clone().add(V(0, 0.075 * s, 0.012 * s)), HS = 0.108 * s; let hr = 1.18;
      if (o.hair) for (const hp of o.hair) for (let i = 0; i < hp.length; i += 3 * 7) { const x = (hp[i] - HC.x) / HS, y = (hp[i + 1] - HC.y) / HS, z = (hp[i + 2] - HC.z) / HS, r = Math.hypot(x, y, z); if (y > -0.2 && r < 1.7 && r > hr) hr = r; }
      const rad0 = Math.min(1.5, hr + 0.07), NA = 22, NE = 11, pos = [], idx = [], uv = [], ok = [], win = [];
      const lowEl = (az) => -0.7 - 0.55 * sm(1.0, 2.6, Math.abs(az)), open = (az, el) => Math.pow(az / 0.9, 2) + Math.pow((el + 0.25) / 0.62, 2);
      for (let j = 0; j <= NE; j++) for (let i = 0; i <= NA; i++) { let az = -Math.PI + i / NA * 2 * Math.PI, el = Math.PI / 2 - 0.03 - j / NE * (Math.PI / 2 + 1.25); const back = sm(1.2, 2.8, Math.abs(az)), o1 = open(az, el), lo = lowEl(az);
        let good = o1 >= 1 && el >= lo; if (!good) { if (o1 < 1 && o1 > 0.45) { const k = 1 / Math.sqrt(o1); az *= k; el = (el + 0.25) * k - 0.25; good = 2; } else if (el < lo && el > lo - 0.2) { el = lo; good = 2; } }
        ok.push(good ? 1 : 0);
        const r = rad0 * (1 + 0.1 * back * sm(-0.2, -1.0, el) + 0.07 * back * sm(0.2, 1.0, el) + 0.36 * back * back * Math.exp(-Math.pow((el - 0.45) / 0.3, 2)) + 0.14 * back * sm(-0.9, -1.25, el) + 0.3 * Math.exp(-Math.pow((Math.PI - Math.abs(az)) / 0.55, 2)) * Math.exp(-Math.pow((el - 1.12) / 0.26, 2)) + 0.035 * Math.exp(-Math.pow((Math.PI - Math.abs(az)) / 0.13, 2)) * sm(1.3, 0.9, el)) * (good === 2 && o1 < 1.01 ? 1.05 : 1) * HS;
        pos.push(HC.x + Math.cos(el) * Math.sin(az) * r, HC.y + Math.sin(el) * r, HC.z + Math.cos(el) * Math.cos(az) * r); uv.push(...(open(az, el) < 1.25 ? UVl(i, NA) : [i / NA + 0.5, cu])); }
      for (let j = 0; j < NE; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + 1, c = a + NA + 1, d = c + 1; if (ok[a] && ok[b] && ok[c] && ok[d]) idx.push(a, c, b, b, c, d); else if (Math.abs(-Math.PI + (i + 0.5) / NA * 2 * Math.PI) < 1.2) win.push(a, c, b, b, c, d); }
      { const st = mk('hoodUp', 'head', pos, idx, uv, 'up'); st.win = win; st.okv = ok; }   // win：顔の窓（代役だけが塞ぐ。代役には顔の形が無い → 頭巾の陰の色で埋める）
      // 耳（猫足）：頭巾の上の左右に、厚みのある三角
      { const pos2 = [], idx2 = [], uv2 = []; for (const sx of [-1, 1]) { const az = sx * 0.78, el = 0.8, r = rad0 * HS * 0.99, base = V(HC.x + Math.cos(el) * Math.sin(az) * r, HC.y + Math.sin(el) * r, HC.z + Math.cos(el) * Math.cos(az) * r), up = base.clone().sub(HC).normalize().add(V(sx * 0.25, 0.3, -0.05)).normalize(), sd = V(up.y, -up.x, 0).normalize().multiplyScalar(sx), fw = V(0, 0, 1), w = 0.046 * s, h = 0.085 * s, t = 0.012 * s, k0 = pos2.length / 3;
          const P3 = [[-1, 0, 1], [1, 0, 1], [0, 1, 1], [-1, 0, -1], [1, 0, -1], [0, 1, -1]]; for (const [a, b, c] of P3) { const q = base.clone().addScaledVector(sd, a * w).addScaledVector(up, b * h).addScaledVector(fw, c * t); pos2.push(q.x, q.y, q.z); uv2.push(...(c > 0 && b < 1 ? [0.5, V_LIN] : [0.5, cu])); }
          const F = [0, 1, 2, 4, 3, 5, 0, 3, 4, 0, 4, 1, 1, 4, 5, 1, 5, 2, 2, 5, 3, 2, 3, 0]; for (let q = 0; q < F.length; q += 3) { if (sx > 0) idx2.push(k0 + F[q], k0 + F[q + 1], k0 + F[q + 2]); else idx2.push(k0 + F[q], k0 + F[q + 2], k0 + F[q + 1]); } }
        mk('ears', 'head', pos2, idx2, uv2, 'ears'); } }
  }
  // 組を替える（色・絵・裾・頭巾）。indiv：その人の色（THREE.Color、線形。無ければ組の色）
  // o.slice：初めての絵を何コマかに分けて描き、Promise を返す（描き終えてから GPU へ上げる。それまでは前の絵のまま）。o.budget：1 コマに使う ms（既定 4）
  setSpec(sp, indiv, o) {
    if (this.disposed || !this.cv.width || !this.cv.height) { (window.__ponchoSkip = window.__ponchoSkip || []).push({ disposed: !!this.disposed, w: this.cv.width, h: this.cv.height, stack: String(new Error().stack).split('\n').slice(2, 7).join(' | ') }); return; }   // 捨てた合羽（canvas 0）へは描かない（docs/154 Q22）
    let ret; this.spec = sp; const C = this.C, RW = this.R, s = this.s, col = this.col = { cloth: new THREE.Color(sp.cloth), lining: new THREE.Color(sp.lining), trim: new THREE.Color(this.trim != null && sp.key === 'kaze' ? this.trim : sp.trim), mark: new THREE.Color(sp.mark), trimN: sp.key === 'kaze' ? this.trimN || 1 : 2 };
    if (indiv && sp.indiv === 'cloth') col.cloth.copy(indiv); else if (indiv && sp.indiv === 'collar') col.lining.copy(indiv);
    for (let i = 0; i < C; i++) { this.Lc[i] = hemLen(sp.cut, this.th[i]) * s; this.dl[i] = this.Lc[i] / (RW - 2); }
    { let Lm = 0; for (let i = 0; i < C; i++) Lm = Math.max(Lm, this.Lc[i]); const tot = this.yoke + Lm, UV = this.geo.attributes.uv;
      for (let r = 0; r < RW; r++) for (let i = 0; i <= C; i++) UV.setY(r * (C + 1) + i, 0.004 + (r === 0 ? 0 : this.yoke + (r - 1) * this.dl[i % C]) / tot * (V_OUT - 0.008)); UV.needsUpdate = true;
      const geo = { s, circ: this.circ, tot, yoke: this.yoke, hem: (th) => hemLen(sp.cut, th) * s, pl: this.pl, Lc: Array.from(this.Lc), Lb: this.th.map((th) => hemLen(Object.assign({}, sp.cut, { vent: 0 }), th) * s) };
      const sig0 = PERF ? sigOf(sp, col, geo) : null;
      if (this.job && this.job.sig === sig0) ret = this.job.p;   // 同じ絵を裏で描いている途中（見えない相手へ先に付けた見た目に、duel:start が同じ見た目を付け直す時）：捨てずに待つ。描き終えたら GPU へ上げる
      else { if (this.job) { this.job.cancel = true; this.job = null; }   // 違う絵を描いている途中の物は捨てる（後から来た組が勝つ）
      if (!PERF) { for (const _ of paintPoncho(this.cv, sp, col, geo)); this.tex.needsUpdate = true; }   // eslint-disable-line no-unused-vars
      else { const sig = sig0, hit = sig === this.sig ? 'same' : pcGet(sig);
        if (hit === 'same') { /* 同じ絵が描いてある＝何もしない（GPU にも上げ直さない） */ }
        else if (hit) { const c = this.cv.getContext('2d', { willReadFrequently: GRIME }); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.drawImage(hit, 0, 0); this.sig = sig; this.tex.needsUpdate = true; }
        else if (o && o.slice) { const job = this.job = { cancel: false, sig }, it = paintPoncho(this.cv, sp, col, geo, GWON ? 'worker' : 'slice'), BUD = o.budget || 4; this.sig = null;
          ret = (async () => { let v; for (;;) { const t0 = performance.now(); let d, w = null; do { const st = it.next(v); v = undefined; d = st.done; if (!d && st.value && st.value.wait) { w = st.value.wait; break; } } while (!d && performance.now() - t0 < BUD);
            if (job.cancel) return false; if (d) break; if (w) v = await w; else await sliceYield(); if (job.cancel) return false; }
            this.job = null; this.sig = sig; pcPut(sig, this.cv); this.tex.needsUpdate = true; return true; })(); job.p = ret; }
        else { for (const _ of paintPoncho(this.cv, sp, col, geo)); this.sig = sig; pcPut(sig, this.cv); this.tex.needsUpdate = true; } } } }   // eslint-disable-line no-unused-vars
    // 索引：合羽（表・裏・裾の縁）＋襟＋頭巾（下ろす／被る）＋耳
    const W = C + 1, idx = [], nO = 0, nI = W * RW;
    for (let r = 0; r < RW - 1; r++) for (let i = 0; i < C; i++) { const a = r * W + i, b = a + 1, c = a + W, d = c + 1; idx.push(nO + a, nO + c, nO + b, nO + b, nO + c, nO + d); idx.push(nI + a, nI + b, nI + c, nI + b, nI + d, nI + c); }
    for (let i = 0; i < C; i++) { const a = (RW - 1) * W + i, b = a + 1; idx.push(nO + a, nI + a, nO + b, nO + b, nI + a, nI + b); }
    const up = sp.hood === 'up'; for (const st of this.stat) { if (st.tag === 'all' || (st.tag === 'down' && !up) || (st.tag === 'up' && up) || (st.tag === 'ears' && up && sp.ears)) for (const k of st.idx) idx.push(st.base + k); }
    this.geo.setIndex(idx); this.tris = idx.length / 3; this.init = false; return ret;
  }
  // 代役（映り込み・囲みの待ち手）へ焼き込む合羽（native.js の wearProxy）：布の計算をしない、骨に付けた円錐と頭巾。描画を足さない（docs/116 §4.3）。
  //   形の決まり（頂点の数・索引・骨・色の重み＝布・縁・裏）は 1 度だけ作る。位置は組（裾の長さ・頭巾）で変わる → proxyPos
  proxyShape() {
    if (this.px) return this.px; const C = this.C, NC = C / 2, stp = 2, NR = 6, top = this.o.R.upperChest ? 'upperChest' : 'chest', hipW = [0, 0, 0.2, 0.4, 0.4, 0.45], nrm = [], col = [], b1 = [], b2 = [], w2 = [], idx = [], parts = [];
    for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) { const th = this.th[c * stp]; nrm.push(Math.sin(th) * 0.95, 0.3, Math.cos(th) * 0.95); col.push(r >= 4 ? 0 : 1, r >= 4 ? 1 : 0, 0); b1.push(top); b2.push('hips'); w2.push(hipW[r]); }
    for (let r = 0; r < NR - 1; r++) for (let c = 0; c < NC; c++) { const a = r * NC + c, b = r * NC + (c + 1) % NC, e = a + NC, d = b + NC; idx.push(a, e, b, b, e, d); }
    let n = NR * NC;
    for (const st of this.stat) { if (st.tag === 'all') continue; parts.push({ tag: st.tag, v0: n, n: st.n, st });
      let mx = 0, my = 0, mz = 0; for (let k = 0; k < st.n; k++) { mx += st.pos0[k * 3] / st.n; my += st.pos0[k * 3 + 1] / st.n; mz += st.pos0[k * 3 + 2] / st.n; }
      for (let k = 0; k < st.n; k++) { if (st.okv && !st.okv[k]) { const x = st.pos0[k * 3] - mx, y = st.pos0[k * 3 + 1] - my, z = st.pos0[k * 3 + 2] - mz, l = Math.hypot(x, y, z) || 1; nrm.push(x / l, y / l, z / l); } else nrm.push(st.nrm0[k * 3], st.nrm0[k * 3 + 1], st.nrm0[k * 3 + 2]);   /* 顔の窓の頂点は本体では使わない（法線が無い）→ 外向きを入れる */ const lin = Math.abs(st.uv[k * 2 + 1] - V_LIN) < 1e-3 || (st.okv && !st.okv[k]); col.push(lin ? 0 : 1, 0, lin ? 1 : 0); b1.push(st.bone); b2.push(st.bone); w2.push(0); }
      for (const k of st.idx) idx.push(n + k); if (st.win) for (const k of st.win) idx.push(n + k); n += st.n; }
    if (PXF) for (let k = 0; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; }
    return (this.px = { n, NC, NR, stp, idx, nrm, col, b1, b2, w2, parts, pos: new Float32Array(n * 3) });
  }
  // 代役の合羽の位置（模型の座標・静止）。all：頭巾を両方とも広げたまま（簡略化の前）。そうでなければ、使わない頭巾は襟の後ろの 1 点へ畳む
  proxyPos(all) {
    const px = this.proxyShape(), out = px.pos, sp = this.spec, s = this.s, fa = (sp.cut.flare == null ? 0.3 : sp.cut.flare) - 0.08, ca = Math.cos(fa), sa = Math.sin(fa), r0 = this.rest0, r1 = this.rest1, T = [0, 0.45, 0.86, 0.875, 1];
    let cx = 0, cz = 0; for (const p of r1) { cx += p.x; cz += p.z; } cx /= r1.length; cz /= r1.length;
    for (let c = 0; c < px.NC; c++) { const i = c * px.stp, p0 = r0[i], p1 = r1[i], L = this.Lc[i]; let ox = p1.x - cx, oz = p1.z - cz; const l = Math.hypot(ox, oz) || 1; ox /= l; oz /= l;
      out[c * 3] = p0.x; out[c * 3 + 1] = p0.y; out[c * 3 + 2] = p0.z;
      for (let r = 1; r < px.NR; r++) { const t = T[r - 1] * L, e = (r > 1 ? 0.02 * s : 0) + t * sa, k = (r * px.NC + c) * 3; out[k] = p1.x + ox * e; out[k + 1] = p1.y - t * ca; out[k + 2] = p1.z + oz * e; } }
    const up = sp.hood === 'up', bk = r0[this.C / 2 | 0];
    for (const pt of px.parts) { const on = all || (pt.tag === 'down' && !up) || (pt.tag === 'up' && up) || (pt.tag === 'ears' && up && sp.ears);
      for (let k = 0; k < pt.n; k++) { const o = (pt.v0 + k) * 3; if (on) { out[o] = pt.st.pos0[k * 3]; out[o + 1] = pt.st.pos0[k * 3 + 1]; out[o + 2] = pt.st.pos0[k * 3 + 2]; } else { out[o] = bk.x; out[o + 1] = bk.y; out[o + 2] = bk.z; } } }
    return out;
  }
  get pending() { return this.job ? this.job.p : null; }   // 分けて描いている途中の絵の Promise（無ければ null。docs/127）
  setTrim(c, n, o) { this.trim = c; this.trimN = n || 1; if (this.spec.key === 'kaze') { const i = this.init, r = this.setSpec(this.spec, null, o); this.init = i; return r; } }   // o.slice：遊びの途中の Lv の節目（docs/127）
  reset() { this.init = false; }
  // 骨に付く点を今の姿勢へ（Mb＝骨の行列。合羽の座標＝mir の局所）
  evalRig() { const g = this.rig, out = this.rp, Mb = this.Mb;
    for (let k = 0; k < this.rigN; k++) { const e = Mb[g.b[k]].elements, x = g.l[k * 3], y = g.l[k * 3 + 1], z = g.l[k * 3 + 2]; let X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = e[2] * x + e[6] * y + e[10] * z + e[14];
      if (g.b2[k] >= 0) { const f = Mb[g.b2[k]].elements, w = g.w[k], x2 = g.l2[k * 3], y2 = g.l2[k * 3 + 1], z2 = g.l2[k * 3 + 2]; X += (f[0] * x2 + f[4] * y2 + f[8] * z2 + f[12] - X) * w; Y += (f[1] * x2 + f[5] * y2 + f[9] * z2 + f[13] - Y) * w; Z += (f[2] * x2 + f[6] * y2 + f[10] * z2 + f[14] - Z) * w; }
      out[k * 3] = X; out[k * 3 + 1] = Y; out[k * 3 + 2] = Z; } }
  // dt：秒。frame：{ inv（mir.matrixWorld の逆）, wind：[x,y,z]（合羽の座標の風の加速度）, shift：[x,y,z]（この一歩で足元が動いた量。合羽の座標）, k（体の縮み）, low（待ち手：粗く）}
  step(dt, F) {
    const C = this.C, RW = this.R, p = this.p, q = this.q, rp = this.rp, s = this.s, bones = this.o.bones;
    for (let i = 0; i < this.names.length; i++) { const b = bones[this.names[i]]; (this.Mb[i] || (this.Mb[i] = new THREE.Matrix4())).multiplyMatrices(F.inv, b.matrixWorld); }
    this.evalRig(); const k = this.k = F.k || 1, sp = this.spec; this.ks = (sp.cut.stiff == null ? 0.05 : sp.cut.stiff) * (F.low ? 1.5 : 1);
    const pin = () => { for (let i = 0; i < C; i++) { const a = this.ring0[i] * 3, b = this.ring1[i] * 3, k0 = i * 3, k1 = (C + i) * 3; p[k0] = rp[a]; p[k0 + 1] = rp[a + 1]; p[k0 + 2] = rp[a + 2]; p[k1] = rp[b]; p[k1 + 1] = rp[b + 1]; p[k1 + 2] = rp[b + 2]; } };
    pin();
    // 下向き（合羽の座標）：mir の局所の −y を、足元の回転ぶん戻す（F.down）
    const dn = F.down || [0, -1, 0];
    // 形の目当て（裾へ開いた円錐）：肩の輪から、下へ・外へ。粒は弱いばねでここへ寄る（合羽の輪郭が崩れない。風と体の当たりはその上で動かす）
    { const tg = this.tg, fa = sp.cut.flare == null ? 0.3 : sp.cut.flare, ca = Math.cos(fa), sa = Math.sin(fa), W0 = F.wind || [0, 0, 0], wl = Math.hypot(W0[0], W0[1], W0[2]) || 1, wd = [W0[0] / wl, W0[1] / wl, W0[2] / wl], ln = (F.lean || 0) * (this.still ? 0 : (sp.wind == null ? 1 : sp.wind));   /* ln：速さで裾が風下へ流れる量（長さ比） */ let cx = 0, cy = 0, cz = 0; for (let i = 0; i < C; i++) { cx += p[(C + i) * 3]; cy += p[(C + i) * 3 + 1]; cz += p[(C + i) * 3 + 2]; } cx /= C; cy /= C; cz /= C;
      for (let i = 0; i < C; i++) { const k1 = (C + i) * 3; let ox = p[k1] - cx, oy = p[k1 + 1] - cy, oz = p[k1 + 2] - cz; const d = ox * dn[0] + oy * dn[1] + oz * dn[2]; ox -= d * dn[0]; oy -= d * dn[1]; oz -= d * dn[2]; const l = Math.hypot(ox, oy, oz) || 1; ox /= l; oy /= l; oz /= l;
        for (let r = 2; r < RW; r++) { const kk = (r * C + i) * 3, t = (r - 1) * this.dl[i] * k, lv = ln * (r - 1) / (RW - 2); let dx = dn[0] * ca + ox * sa + wd[0] * lv, dy = dn[1] * ca + oy * sa + wd[1] * lv, dz = dn[2] * ca + oz * sa + wd[2] * lv; const dl2 = Math.hypot(dx, dy, dz) || 1; dx /= dl2; dy /= dl2; dz /= dl2;   /* 風下へ倒す（長さは変えない＝裾が後ろへ持ち上がる） */
          tg[kk] = p[k1] + dx * t; tg[kk + 1] = p[k1 + 1] + dy * t; tg[kk + 2] = p[k1 + 2] + dz * t;
          if (r === RW - 1 && i === (C / 2 | 0)) this.hemDbg = { kk, lean: [(dx - dn[0] * ca - ox * sa) * t, (dy - dn[1] * ca - oy * sa) * t, (dz - dn[2] * ca - oz * sa) * t], wd }; } } }
    if (!this.init) { this.init = true; for (let i = 2 * C * 3; i < C * RW * 3; i++) p[i] = this.tg[i]; q.set(p); dt = 0; this.relax(4, k); }
    if (!(dt > 0)) { this.relax(2, k); this.build(); return; }
    dt = Math.min(dt, 1 / 30); this.t += dt; const t = this.t;
    // 足元が動いたぶん、粒を置いていく（慣性。全部は置いていかない＝すばやい横移動で布が体から離れすぎない）
    if (F.shift) { const f = 0.6, sx = F.shift[0] * f, sy = F.shift[1] * f, sz = F.shift[2] * f; if (Math.abs(sx) + Math.abs(sy) + Math.abs(sz) < 0.5) for (let i = 2 * C * 3; i < C * RW * 3; i += 3) { p[i] -= sx; p[i + 1] -= sy; p[i + 2] -= sz; q[i] -= sx; q[i + 1] -= sy; q[i + 2] -= sz; } }
    const sub = F.low ? 1 : 3, h = dt / sub, wk = this.still ? 0 : (sp.wind == null ? 1 : sp.wind), Wn = F.wind || [0, 0, 0], g = 9.5, N = this.nrm;
    for (let it = 0; it < sub; it++) { const damp = Math.pow(0.06, h), hh = h * h;
      for (let r = 2; r < RW; r++) { const v = (r - 1) / (RW - 2), v2 = v * v; for (let i = 0; i < C; i++) { const kk = (r * C + i) * 3, nx = N[kk], ny = N[kk + 1], nz = N[kk + 2], th = this.th[i];
          const ph = t * 9.5 - v * 4.4 + th * 2.0, fl = (Math.sin(ph) * 21 + Math.sin(ph * 0.47 + th * 3.1 + 1.3) * 13) * v2 * wk * (0.5 + 0.5 * (F.gust || 1));
          const wn = (Wn[0] * nx + Wn[1] * ny + Wn[2] * nz) * wk; let ax = dn[0] * g + nx * (wn * 0.8 + fl) + Wn[0] * wk * 0.4, ay = dn[1] * g + ny * (wn * 0.8 + fl) + Wn[1] * wk * 0.4, az = dn[2] * g + nz * (wn * 0.8 + fl) + Wn[2] * wk * 0.4;
          const x = p[kk], y = p[kk + 1], z = p[kk + 2]; p[kk] += (x - q[kk]) * damp + ax * hh; p[kk + 1] += (y - q[kk + 1]) * damp + ay * hh; p[kk + 2] += (z - q[kk + 2]) * damp + az * hh; q[kk] = x; q[kk + 1] = y; q[kk + 2] = z; } }
      this.relax(F.low ? 2 : 3, k); }
    for (let i = 0; i < C * RW * 3; i++) if (!(p[i] === p[i]) || Math.abs(p[i]) > 1e4) { this.init = false; break; }   // 壊れたら置き直す
    this.build();
  }
  relax(n, k) {
    const C = this.C, RW = this.R, p = this.p, rp = this.rp, caps = this.caps, flare = 0.85, fl = this.o.floor != null ? this.o.floor : -1e9;
    const link = (i, j, L, st, fix, only) => { const dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2], l = Math.hypot(dx, dy, dz) || 1e-6; if (only > 0 && l < L) return; if (only < 0 && l > L) return; const f = (l - L) / l * st;
      if (fix) { p[j] -= dx * f; p[j + 1] -= dy * f; p[j + 2] -= dz * f; } else { p[i] += dx * f * 0.5; p[i + 1] += dy * f * 0.5; p[i + 2] += dz * f * 0.5; p[j] -= dx * f * 0.5; p[j + 1] -= dy * f * 0.5; p[j + 2] -= dz * f * 0.5; } };
    for (let it = 0; it < n; it++) {
      for (let r = 1; r < RW - 1; r++) for (let i = 0; i < C; i++) { const a = (r * C + i) * 3, dl = this.dl[i] * k; link(a, a + C * 3, dl, 1, r === 1, 0); if (r < RW - 2) link(a, a + 2 * C * 3, dl * 2, 0.22, r === 1, 0); }
      for (let r = 2; r < RW; r++) { const f = (1 + flare * (r - 1) / (RW - 2)) * k; for (let i = 0; i < C; i++) { const j = (i + 1) % C, a = (r * C + i) * 3, b = (r * C + j) * 3, w = Math.hypot(this.lat1[i] * f, (this.dl[j] - this.dl[i]) * (r - 1) * k);
          link(a, b, w, 0.8, false, 1); link(a, b, w * 0.4, 0.5, false, -1); } }
      for (let c = 0; c < caps.length; c++) { const cp = caps[c], a = cp.a * 3, b = cp.b * 3, ax = rp[a], ay = rp[a + 1], az = rp[a + 2], bx = rp[b] - ax, by = rp[b + 1] - ay, bz = rp[b + 2] - az, bb = bx * bx + by * by + bz * bz || 1e-9, rr = cp.r * k;
        for (let kk = 2 * C * 3; kk < C * RW * 3; kk += 3) { const px = p[kk] - ax, py = p[kk + 1] - ay, pz = p[kk + 2] - az; let u = (px * bx + py * by + pz * bz) / bb; u = u < 0 ? 0 : u > 1 ? 1 : u; const dx = px - bx * u, dy = py - by * u, dz = pz - bz * u, d2 = dx * dx + dy * dy + dz * dz;
          if (d2 < rr * rr) { const d = Math.sqrt(d2) || 1e-6, f = (rr - d) / d; p[kk] += dx * f; p[kk + 1] += dy * f; p[kk + 2] += dz * f; } } }
      { const tg = this.tg, ks = this.ks || 0.05;   /* 形のばね：裾ほど弱く（裾は風で動く。肩の近くは形を保つ） */ for (let r = 2; r < RW; r++) { const v = (r - 2) / (RW - 2), w = ks * (0.06 + 0.94 * Math.pow(1 - v, 1.5)); for (let i = 0; i < C; i++) { const kk = (r * C + i) * 3; p[kk] += (tg[kk] - p[kk]) * w; p[kk + 1] += (tg[kk + 1] - p[kk + 1]) * w; p[kk + 2] += (tg[kk + 2] - p[kk + 2]) * w; } } }
      if (fl > -1e8) for (let kk = 2 * C * 3 + 1; kk < C * RW * 3; kk += 3) if (p[kk] < fl) p[kk] = fl;
    }
  }
  build() {
    const C = this.C, RW = this.R, W = C + 1, p0 = this.p, N = this.nrm, d = this.dp, P = this.geo.attributes.position.array, NA = this.geo.attributes.normal.array, th = 0.0035 * this.s * this.k, nI = W * RW, pa = (this.spec.cut.pleat == null ? 0.032 : this.spec.cut.pleat) * this.s * this.k;
    const nrmOf = (p, out) => { for (let r = 0; r < RW; r++) for (let i = 0; i < C; i++) { const r0 = r > 0 ? r - 1 : 0, r1 = r < RW - 1 ? r + 1 : r, a = (r1 * C + i) * 3, b = (r0 * C + i) * 3, c = (r * C + (i + 1) % C) * 3, e = (r * C + (i + C - 1) % C) * 3;
      const ux = p[a] - p[b], uy = p[a + 1] - p[b + 1], uz = p[a + 2] - p[b + 2], vx = p[c] - p[e], vy = p[c + 1] - p[e + 1], vz = p[c + 2] - p[e + 2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; const kk = (r * C + i) * 3; out[kk] = nx / l; out[kk + 1] = ny / l; out[kk + 2] = nz / l; } };
    nrmOf(p0, N);   // 粒の面の向き（風の受け方に使う）
    for (let r = 0; r < RW; r++) { const v = r < 2 ? 0 : Math.pow((r - 1) / (RW - 2), 1.15); for (let i = 0; i < C; i++) { const kk = (r * C + i) * 3, a = pa * v * this.pl[i]; d[kk] = p0[kk] + N[kk] * a; d[kk + 1] = p0[kk + 1] + N[kk + 1] * a; d[kk + 2] = p0[kk + 2] + N[kk + 2] * a; } }   // ひだ：裾へ向けて、列ごとに面を出し入れする（陰の境が縦の折り目になる）
    const M = this.nd || (this.nd = new Float32Array(C * RW * 3)); nrmOf(d, M);
    for (let r = 0; r < RW; r++) for (let i = 0; i < C; i++) { const kk = (r * C + i) * 3, nx = M[kk], ny = M[kk + 1], nz = M[kk + 2];
      const o = (r * W + i) * 3, o2 = (nI + r * W + i) * 3, x = d[kk], y = d[kk + 1], z = d[kk + 2];
      P[o] = x + nx * th; P[o + 1] = y + ny * th; P[o + 2] = z + nz * th; NA[o] = nx; NA[o + 1] = ny; NA[o + 2] = nz; P[o2] = x - nx * th; P[o2 + 1] = y - ny * th; P[o2 + 2] = z - nz * th; NA[o2] = -nx; NA[o2 + 1] = -ny; NA[o2 + 2] = -nz;
      if (i === 0) { const e = (r * W + C) * 3, e2 = (nI + r * W + C) * 3; for (let j = 0; j < 3; j++) { P[e + j] = P[o + j]; NA[e + j] = NA[o + j]; P[e2 + j] = P[o2 + j]; NA[e2 + j] = NA[o2 + j]; } } }
    for (const st of this.stat) { const e = this.Mb[st.bi].elements, sp = st.pos, sn = st.nrm; let o = st.base * 3;
      for (let k = 0; k < st.n * 3; k += 3, o += 3) { const x = sp[k], y = sp[k + 1], z = sp[k + 2], a = sn[k], b = sn[k + 1], c = sn[k + 2];
        P[o] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        const nx = e[0] * a + e[4] * b + e[8] * c, ny = e[1] * a + e[5] * b + e[9] * c, nz = e[2] * a + e[6] * b + e[10] * c, l = Math.hypot(nx, ny, nz) || 1; NA[o] = nx / l; NA[o + 1] = ny / l; NA[o + 2] = nz / l; } }
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.normal.needsUpdate = true;
  }
  dispose() { this.disposed = true; if (this.job) { this.job.cancel = true; this.job = null; } this.geo.dispose(); this.tex.dispose(); this.mat.dispose(); this.line.material.dispose(); this.cv.width = this.cv.height = 0; }
}
