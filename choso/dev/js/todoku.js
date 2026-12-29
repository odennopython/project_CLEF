// 「着くまで歩く」が、柱や鐘に当たって終わらなくなるのを防ぐ（docs/78 §12）
//  決まった所へ歩く者は、毎コマ残りの長さ l を渡す。s 秒のあいだ 15cm も近づけないか、歩き始めて mx 秒経ったら 1 を返す。呼ぶ側は「着いた事」にして次へ進む
//  0.6秒呼ばれなかった時と、行き先が遠くへ変わった時は、数え直す
export function tomaru(f, k, l, T, s = 1.2, mx = 8) { const M = f.tdk ??= {}, q = M[k]; if (!q || T - q.n > .6 || T < q.n || l > q.l + 1.5) { M[k] = { l, t: T, n: T, h: T }; return 0; } q.n = T; if (l < q.l - .15) { q.l = l; q.t = T; } return T - q.t > s || T - q.h > mx ? 1 : 0; }
/** 着いた事にした後、同じ所へもう一度歩く時のために、数え直す */
export const sumi = (f, k) => { if (f.tdk) delete f.tdk[k]; };
