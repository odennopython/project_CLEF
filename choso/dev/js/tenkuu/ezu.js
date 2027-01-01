// 地図の北：空に浮く大陸と都（docs/90）。絵は katachi/chizu/sora.py が、地上の絵（ezu3.py）と同じ紙・顔料・墨で焼いた物（assets/chizu/sora…）。ここは絵を置く事と、光の筋・字だけ
import { O, ZOU6 } from './kazu.js';
import { TOMO4 } from './shikake.js';
/** 絵の北の端（世界の z）。地上の絵の北の端 −2560 から、途切れずに続く */
export const KITA9 = -5440;
const HABA = 2560, DAN = [[1280, 3], [640, 5]]; // 段ごとの升の大きさ（m）と縦の数。いちばん北の段だけは 320m
const MASU = DAN.map(([s, n], lv) => { const L = []; for (let j = 1; j <= n; j++) { const y1 = -HABA - (j - 1) * s, y0 = Math.max(KITA9, y1 - s); for (let i = 0; i < 5120 / s; i++) L.push([`sora/${lv}/${j}_${i}`, i * s - HABA, y0, s, y1 - y0]); } return L; }), ZEN = k => [k, -HABA, KITA9, 5120, 2880];
/** 絵：地上の絵を置いた後、縁のぼかしの前に。shiku は map.js の、升を読んで敷く手 */
export function ezu(t, x, X, Y, z, w, h, ask, o, g) {
  if (!g || Y(-2080) < 0) return; g.shiku(['sora_kage', -HABA, -HABA, 5120, 480], []); // 影は、地上の海と北の岸へも落ちる
  g.shiku(ZEN('sora'), MASU[g.dan] ?? []); if (!t.aite) g.shiku(ZEN('sora_kiri'), []); // 道の開くまでは、雲に包まれている
}
/** 光：灯した巨像から、都へ金の筋 */
export function hikariSuji(t, x, X, Y, z) {
  const hi = t.c.S.tk?.hi ?? []; x.save(); for (const k of ZOU6) { const s = t.W.sites?.find(s => s.id === 'kyozou_' + k); if (!s) continue; const a = X(s.x), b = Y(s.z), c = X(O.x - 356), d = Y(O.z), on = hi.includes(k); if (on) for (const [lw, col] of [[7, '#ffe7a440'], [2.4, '#e2a93a'], [1, '#fff3cf']]) { x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo((a + c) / 2, Math.min(b, d) - 60 * z, c, d); x.stroke(); } x.beginPath(); x.arc(a, b, on ? 4.6 : 3.2, 0, 7); if (on) { x.fillStyle = '#ffd873'; x.fill(); } x.strokeStyle = '#33241a'; x.lineWidth = 1.2; x.stroke(); }
  const tk = t.c.S.tk ?? {}, to = tk.tomo ?? []; if (t.aite && z > .1 && (tk.fureta || to.length)) { // 都の灯火：まだの物は白い炎、灯した物は金。三つで開く扉は、門の形
    const n = Math.max(6, Math.min(15, 26 * z)), aki = to.length >= 3; x.lineJoin = 'round'; for (const [k, a, , b] of TOMO4) { const on = to.includes(k); if (aki && !on) continue; const u = X(a + O.x), v = Y(b + O.z); x.beginPath(); x.moveTo(u, v - n); x.quadraticCurveTo(u + n * .62, v - n * .1, u + n * .32, v + n * .34); x.quadraticCurveTo(u, v + n * .6, u - n * .32, v + n * .34); x.quadraticCurveTo(u - n * .62, v - n * .1, u, v - n); x.lineWidth = 4; x.strokeStyle = '#efe4c6'; x.stroke(); x.fillStyle = on ? '#f0b43a' : '#fbf6e6'; x.fill(); x.lineWidth = 1.6; x.strokeStyle = on ? '#7a3c12' : '#a8412c'; x.stroke(); }
    if (!aki) { const u = X(-194 + O.x), v = Y(O.z), m = n * .8; x.beginPath(); x.moveTo(u - m * .6, v + m * .7); x.lineTo(u - m * .6, v - m * .2); x.quadraticCurveTo(u, v - m * 1.1, u + m * .6, v - m * .2); x.lineTo(u + m * .6, v + m * .7); x.closePath(); x.lineWidth = 4; x.strokeStyle = '#efe4c6'; x.stroke(); x.fillStyle = '#6f5a44'; x.fill(); x.lineWidth = 1.4; x.strokeStyle = '#33241a'; x.stroke(); } }
  x.restore();
}
/** 地方の名（地上の土地と同じ仕組みで書く） */
export const KUNI = { name: '天空の都', c: [0, -4680] };
// 七区と、鐘の無い都の所。都の中の座標。鐘のある所の名は、鐘の字が書く
const KU = [['焼け野', 1240, -420], ['日除けの里', -1200, -400], ['日の境', -1330, -905], ['日の境', 1330, -870], ['日陰の谷', -1060, -1085], ['日を割る峰', 560, -1500], ['縁', -1560, -190]], TOKORO = [['上の都', -210, -536], ['中の都', -330, -860], ['下の町', 163, 120], ['六燈の大橋', 490, 34], ['日の座', -556, -78]];
/** 字：map.js の、重なる字は書かない仕組みへ渡す */
export function ezuJi(t, X, Y, z, Ji, ji0) { const ji = (n, ...a) => { if (!Ji.some(q => q[0] === n && q[3] < 15)) ji0(n, ...a); }; const hi = t.c.S.tk?.hi ?? [], U = a => X(a + O.x), V = b => Y(b + O.z); if (z < .62 && !t.aite) ji(`巨像　${hi.length}／6`, X(KUNI.c[0]), Y(KUNI.c[1]) + 27, 15, '#33241a', 500); { const tk = t.c.S.tk ?? {}, to = tk.tomo ?? []; if (t.aite && z > .3 && to.length < 3 && (tk.fureta || to.length)) ji(`灯火　${to.length}／3`, U(-194), V(0) + 24, 15.6, '#33241a', 600); } if (t.aite && z > .13 && z < .9) for (const [n, a, b] of KU) ji(n, U(a), V(b), 15, '#4a3828', 500); if (t.aite && z > .32) for (const [n, a, b] of TOKORO) ji(n, U(a), V(b), 13.5, '#33241a', 500); }
