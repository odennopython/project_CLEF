// 敵の溜めの間の配り方。姿勢の表は、振りかぶった形へすぐ着いて（3 乗の減速）、残りを同じ形で待っていた＝頂点が静止画に見える。
// 着くまでの道のりを、待つ間の 6 割まで引き延ばし、はじめは速く・終わりまで動き続ける配りへ読み替える。
// 変えるのは姿を読む時刻だけ。待ちが明けた所（tb）から先は元の時刻と同じなので、刃の通り道・当たり・受けの間は変わらない
const MEMO = new WeakMap();
const kyori = (a, b) => { let e = 0; const n = Math.min(a.length, b.length); for (let i = 0; i < n; i++) e += (a[i] - b[i]) ** 2; return Math.sqrt(e); };
/** 溜めの区切り [始め, 着く, 明ける] を探す。無ければ 0 */
function kugiri(c) {
  const k = c.ks, h = c.hit?.[0] < 8 ? c.hit[0] : c.snd8?.[1] ?? c.ring?.[0] ?? c.boom?.[0]; if (!k?.length || !(h > .3) || c.uke || c.shi || c.open || c.walk) return 0;
  for (let i = 0; i < k.length - 1 && k[i + 1].t <= h + .001; i++) { const s = i ? k[i - 1].t : 0, a = k[i].t, b = k[i + 1].t; if (!(b - a >= .10) || !(a - s >= .15) || !k[i].p || !k[i + 1].p) continue; const matsu = kyori(k[i].p, k[i + 1].p), ugoku = i ? kyori(k[i - 1].p, k[i].p) : .6; if (matsu / (b - a) > .45 * ugoku / (a - s)) continue; const n = Math.abs(k[i].e(.5) - .875) < .001 ? 3 : 0; if (!n) continue; /* 減速して着く形（out）だけ */ return [s, a, b]; }
  return 0;
}
/** 姿を読む時刻 */
export function tameT(c, t) {
  let q = MEMO.get(c); if (q === undefined) MEMO.set(c, q = kugiri(c)); if (!q || t >= q[2]) return t; const [s, a, b] = q; if (t <= s) return t;
  const T = a + (b - a) * .6; if (t >= T) return a + (t - T) * (b - a) / (b - T); return s + (a - s) * (1 - (1 - (t - s) / (T - s)) ** .52); /* 3 乗の減速と合わせて、1.56 乗の減速になる */
}
