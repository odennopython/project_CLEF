// 計算と描くを並べる（docs/88 §72）。Safari は、前のコマが描き終わって画面の係へ渡るまで、次の requestAnimationFrame を出さない（WebKit の main を読んだ）。
//  合図の中で計算して描くと「計算 → 描き終わり」が一列に並ぶ。合図の外（すぐ後の別の仕事）で計算して描けば、描く側が前のコマを描いている間に次の計算が進む。出すのは合図一つに一コマのまま
//  遅い端末（間隔の真ん中が 40ms より長い）だけで、遊びの中で二つの形を交互に試し、短い方を選ぶ。答えは休みの画に出す。?narabe=0 で前の形、1 で並べる形、2 で先に描く形に決め打ち
//  2（docs/88 §95）：合図の頭で、前の回に計算し終えた物をすぐ描いて送り、描く側がさばいている間に次の計算をする（game.js の koma9）。一コマ古い画が出る。勝手には選ばない
const md = a => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; }, KAI = 8 /* 交互に試す回数 */, HABA = 2500 /* 一回の長さ ms */;
export class Narabe {
  constructor() {
    const q = /[?&]narabe=([012])/.exec(globalThis.location?.search ?? ''); this.kime = q ? +q[1] : -1; this.on = Math.max(0, this.kime); this.kotae = ''; this.L = []; this.i = -1; this.D = [[], []]; this.t = 0; this.sute = 0; this.mati = 0;
    const c = new MessageChannel(); this.p = c.port2; c.port1.onmessage = () => { this.mati = 0; if (!globalThis.TOMARI9) this.f?.(this.now); };
  }
  /** 合図ごとに一度 */
  mawasu(now, f) { if (this.on !== 1) { if (!this.mati) f(now); return; } this.now = now; this.f = f; if (!this.mati) { this.mati = 1; this.p.postMessage(0); } }
  /** 遊びの一コマの間隔 */
  hakaru(ms) {
    if (this.kime >= 0 || ms > 400) return; if (this.i < 0) { const L = this.L; L.push(ms); if (L.length < 120) return; if (md(L) > 40) { this.i = 0; this.t = 0; this.sute = 4; } L.length = 0; return; }
    if (this.sute > 0) { this.sute--; return; } /* 替えた直後の四コマは、前の形の残り */ this.D[this.on].push(ms); if ((this.t += ms) < HABA) return; this.t = 0; this.sute = 4;
    if (++this.i < KAI) { this.on = [0, 1, 1, 0, 1, 0, 0, 1][this.i % 8]; return; } /* 順を入れ替え、場所や敵の数の移り変わりを両方へ等しく割る */
    const av = a => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length), [a, b] = this.D.map(av), ok = b < a * .95; this.kime = this.on = ok ? 1 : 0; this.kotae = `並べて描く　前の形 平均${a.toFixed(0)}（真ん中${md(this.D[0]).toFixed(0)}）ms　並べる形 平均${b.toFixed(0)}（真ん中${md(this.D[1]).toFixed(0)}）ms　→ ${ok ? '並べる' : '前の形'}`; this.D = [[], []];
  }
}
