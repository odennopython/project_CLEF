// 地図の上の端：雲の上の都。形は床の一覧から墨と金で描く（絵のファイルは持たない）
import { O } from './kazu.js';
const KU = [['r', 268, 372, -46, 46], ['r', 58, 268, -128, 128], ['c', 0, 0, 60], ['r', -86, 86, 58, 300], ['r', -44, 44, -172, -58], ['r', -62, 62, -300, -172], ['r', -332, -128, -330, -132], ['r', -330, -128, 132, 330], ['r', -470, -60, -76, 76], ['r', -575, -470, -30, 20], ['c', -556, -104, 48], ['r', 372, 604, -9, 9], ['c', 628, 0, 26], ['r', -128, -62, -243, -233], ['r', -128, -86, 167, 177], ['r', -264, -254, 76, 132]];
export function ezu(t, x, X, Y, z, w, h, ask, o) {
  const y0 = Y(-2560), top = Y(-3950); if (y0 < -20) return; x.save(); const g = x.createLinearGradient(0, top, 0, y0 + 60 * z * 4); g.addColorStop(0, '#6f6a5a'); g.addColorStop(.5, '#cdb98f'); g.addColorStop(.86, '#cdb98f'); g.addColorStop(1, '#cdb98f00'); x.fillStyle = g; x.fillRect(X(-2560), top, 5120 * z, y0 + 240 * z - top);
  const aite = t.aite, P = q => { x.beginPath(); if (q[0] === 'c') x.arc(X(q[1] + O.x), Y(q[2] + O.z), q[3] * z, 0, 7); else x.rect(X(q[1] + O.x), Y(q[3] + O.z), (q[2] - q[1]) * z, (q[4] - q[3]) * z); }; x.globalAlpha = aite ? 1 : .35;
  x.lineJoin = 'round'; x.strokeStyle = '#33241a'; x.lineWidth = Math.max(2, 9 * z); for (const q of KU) { P(q); x.stroke(); } x.fillStyle = '#e6d3a2'; for (const q of KU) { P(q); x.fill(); } x.globalAlpha = 1; x.restore();
}
