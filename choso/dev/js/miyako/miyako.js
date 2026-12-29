// 溺れ都：入口。近づいた時だけ形を読み、地上の世界へ重ねる（天空の都と違い、世界は入れ替えない）。世界の受け口のうち、水の高さ・草の生えない所・用意・毎コマだけを包む
import { THREE } from '../engine.js';
import { NAKA, CHIKAI, TOOI } from './kazu.js';
import { Machi } from './machi.js';
import { Mizu } from './mizu.js';
import { yobu, gt } from './ishi.js';
const H = Math.hypot, nap = t => new Promise(r => setTimeout(r, t));
export class Miyako {
  constructor(c) { this.c = c; const { W, R } = c, me = this, o = this.o = {}; this.W = W; this.R = R; this.M = new Machi(R); this.on = 0; for (const k of ['waterLevel', 'inside', 'ready', 'update']) o[k] = W[k].bind(W); o.view = R.view;
    W.waterLevel = (x, z) => { const y = o.waterLevel(x, z); if (!me.mizu) return y; const q = me.mizu.at(x, z); return q > y ? q : y; };
    W.inside = (x, z) => o.inside(x, z) || (me.yuka?.(x, z) ? 128 : 0);
    W.ready = async (x, z, more) => { if (me.d(x, z) < CHIKAI) { await o.ready(x, z, more); await me.hairu({ x, z }).catch(e => console.error('溺れ都', e.message)); } else await o.ready(x, z, more); };
    W.update = (p, cam, dt, t) => { o.update(p, cam, dt, t); me.koma(p, cam, dt, t); }; R.view = (cam, dt) => { o.view(cam, dt); if (me.on) { const v = me.d(cam.position.x, cam.position.z) < 4200 && cam.position.z > -2590; me.M.root.visible = v; if (v) me.M.see(cam); } }; }
  d(x, z) { return z < -2590 ? 1e9 : H(x - NAKA[0], z - NAKA[1]); }
  /** 読む。p を渡すと、そのまわりがそろうまで待つ（鐘で渡る時）。渡さなければ、一コマずつ進む */
  hairu(p) { this.hp ??= (async () => { yobu(1); await this.M.load(); this.mizu = new Mizu(this.W, this.M.J); this.R.scene.add(this.M.root, this.mizu.o); const W = this.W, md = this.M.md; Object.defineProperty(md, 'visible', { get: () => W.mid.phase === 0, set() { } }); /* 影の図は四コマに分けて描く。都は初めの一コマだけ */ W.mid.scene.add(md); this.M.midMat = W.mid.mat; this.on = 1; })().catch(e => { this.hp = null; throw e; }); return p ? this.hp.then(async () => { while (this.M.atari(this.W, 4000)) await nap(0); this._yuka(1e9); await this.M.soroe(p); this.W.mid.x = 1e9; }) : this.hp; }
  koma(p, cam, dt, t) {
    const d = this.d(p.x, p.z); if (d > CHIKAI) { if (this.on && d > TOOI && !this.oki) { this.M.hanasu(); this.oki = 1; } return; } if (!this.on) { if (!this.hp && !(this.machi > performance.now())) this.hairu().catch(e => { console.error('溺れ都', e.message); this.machi = performance.now() + 8000; }); return; }
    this.oki = 0; gt.value = t % 1000; this.mizu.tick(); if (this.M.atari(this.W)) return; if (this._yuka(300)) return; this.M.hero = p; this.M.tick(p); if ((this.M.ver ?? 0) !== this.v) { this.v = this.M.ver ?? 0; this.W.mid.x = 1e9; } if (!this.W.box && (this.zt = (this.zt ?? 0) + 1) % 30 === 1) this.R._try?.('都の影', () => this.M.egaku(this.R.r)); }
  /** 床と水の下には草を生やさない：1m の升の印。一度に n 枚ずつ */
  _yuka(n) { const P = this.M.J.plat, X = -768, Z = -512, W = 1536, L = 1280; if (this.yi >= P.length) return 0; const B = this.yb ??= new Uint8Array(W * L >> 3); let i = this.yi ?? 0; for (const e = Math.min(P.length, i + n); i < e; i++) { const [x, z, w, l, a, y0, y1] = P[i], c = Math.cos(a), s = Math.sin(a), R = H(w, l) + 1; if (Math.min(y0, y1) > this.W.rawK(x, z) + 3.5) continue; for (let q = Math.floor(z - R); q <= z + R; q++) for (let v = Math.floor(x - R); v <= x + R; v++) { const lx = (v + .5 - x) * c - (q + .5 - z) * s, lz = (v + .5 - x) * s + (q + .5 - z) * c; if (Math.abs(lx) < w + .4 && Math.abs(lz) < l + .4) { const k = (q - Z) * W + v - X; if (v >= X && q >= Z && v < X + W && q < Z + L) B[k >> 3] |= 1 << (k & 7); } } } this.yi = i; if (i >= P.length) this.yuka = (x, z) => { const u = Math.floor(x) - X, v = Math.floor(z) - Z; if (u < 0 || v < 0 || u >= W || v >= L) return 0; const k = v * W + u; return B[k >> 3] >> (k & 7) & 1 || this.mizu.at(x, z) > this.W.rawK(x, z) + .3; }; return P.length - i; }
  async soroe() { for (let i = 0; i < 300; i++) { if (!this.on || !this.M.hero) return; if (!this.M.tick(this.M.hero, 6)) break; await nap(8); } }
}
