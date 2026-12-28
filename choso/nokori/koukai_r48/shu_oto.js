// 主の「葬る瞬間」の音（docs/27「主にも、葬る道を」）。動きと仕組みは敵の側（oldrek.js・halvan.js・roku.js）。ここは、動きの名（f.cn）と時刻だけを見て鳴らす
//  決まり：瞬間の間は、曲を引く。鳴らすのは、その主が待っている物に関わる音だけ。前触れ（前半に一度）にも同じ音を鳴らし、人が出た後に思い出せるようにする
//  司教＝打った後、息を吸って聴く ／ 灯守＝灯が海へ問い、光の中に人影が居る間だけ、硝子が一段ずつ上がる ／ 船長＝三度振り終えて、息を止める（ここが瞬間） ／ 振った灯に、葬った後、岸から三つ返る
//  水鏡＝二つの音の間が一つ空いている。そこへ立つと、真ん中の音（ハ短調の、欠けていたミ♭）が鳴る ／ 渡し守＝数える音だけを残す（足さない） ／ 乳母＝炉の鉄が冷める音。じっとしているほど間が延びる
//  底荷の番＝軋みが右、左、右と小さくなって止まる。荷が片方残っている間は、残った側が軋む ／ 聴き女＝何も鳴らさず、周りの音まで引く
const KAN = /^(o_machi|bh_umi|bh_kage|sh_aizu1?|mi_rei|mi_kami|ya_yobu\d|ya_mimi|kg_ubugi1?|ur_tsuri1?|or_yuka1?)$/, cl = (x, a, b) => Math.min(b, Math.max(a, x)), st = n => 2 ** (n / 12);
const NOBORI = [-12, -9, -5, -2, 0]; // 灯守：短三度を重ねて一オクターブ
const TE = {
  boss_oldrek(f, q, S) { if (f.cn === 'o_machi' && S.once(1, f.t > .35)) S.put('breath/in_soft', S.at(f, 2.6), { dB: 1, r: .66 }); },
  boss_salt(f, q, S) { const h = f.h8 ?? {}; if (!/^bh_(umi|kage)$/.test(f.cn)) { q.dan = 0; q.toi = 0; return; }
    const w = h.seen ? 4.4 : 1.9, k = Math.min(4, Math.floor((h.lit ?? 0) / w * 4.6)); if (k > (q.dan ?? 0)) S.put('nushi/wa', S.at(f, 3.4), { r: st(NOBORI[k]), dB: 2 }); q.dan = k;
    if (!k && S.now > (q.toi || (q.toi = S.now + .8))) { q.toi = S.now + 2.6; S.put('nushi/wa', S.at(f, 3.4), { r: .5, dB: -3 }); } },
  boss_shimo_shigure(f, q, S) { if (/^sh_aizu/.test(f.cn)) { if (S.once(1, f.t > (f.cn === 'sh_aizu1' ? 1.5 : 2.95))) S.put('breath/in_soft', S.at(f, 2.4), { dB: 0, r: .74 }); } if (f.laid) for (let i = 0; i < 3; i++) if (S.once(64 << i, (f.dt ?? 0) > 2.2 + 1.05 * i)) S.put('nushi/kane', S.at(f, 2, 0, 18), { r: 1.6, dB: -7 - i, max: 120, ref: 14 }); },
  boss_oto_mizukagami(f, q, S) { const s = f.sh8, h = f.h8 ?? {}; if (!s) return; if (f.cn === 'mi_rei') { if (S.once(1, f.t > .5)) S.put('nushi/wa', S.at(f, 1.6), { r: st(-9), dB: 1 }); if (S.once(2, f.t > 1.4)) S.put('nushi/wa', S.at(s, 1.6), { r: st(-2), dB: 1 }); return; }
    if (f.cn !== 'mi_kami') { q.m = 0; return; } const n = Math.floor(f.t / 1.5), u = f.t - n * 1.5; if (S.once(1 << (n * 2), u > .15)) S.put('nushi/wa', S.at(f, 1.6), { r: st(-9) }); if (S.once(2 << (n * 2), u > 1.05)) S.put('nushi/wa', S.at(s, 1.6), { r: st(-2) });
    const on = (h.tatsu ?? 0) > .05; if (on && (!q.m || S.now > q.mm)) { q.mm = S.now + 1.5; const a = S.at(f, 1.3), b = S.at(s, 1.3); S.put('nushi/wa', { x: (a.x + b.x) / 2, y: a.y, z: (a.z + b.z) / 2 }, { r: st(-6), dB: 3 }); } q.m = on; },
  boss_ashi_yaso() { },
  boss_kuro_kagura(f, q, S) { if (!/^kg_ubugi/.test(f.cn)) { q.tk = 0; return; } const u = f.cn === 'kg_ubugi1' ? cl(f.t / 2.6, 0, 1) : cl((f.h8?.st ?? 0) / 2.2, 0, 1); if (S.now > (q.tk || 0)) { q.tk = S.now + .24 + .9 * u * u; const a = f.arena ?? f.pos; S.put('nushi/tick', { x: a.x, y: (a.y ?? f.pos.y) + .7, z: a.z }, { dB: 1 - 4 * u, r: 1.1 - .3 * u, pri: 7.6, j: .06 }); } },
  boss_sake_uro(f, q, S) { if (/^ur_tsuri/.test(f.cn)) { for (const [i, t, s, dB, r] of [[0, .65, 1, 4, .72], [1, 1.35, -1, 0, .80], [2, 2.05, 1, -5, .88]]) if (S.once(1 << i, f.t > t)) S.put('world/creak', S.at(f, 1.8, s * 2.4), { dB, r }); return; } // 傾きが小さくなり、止まる
    const L = !!f.h8?.L, R = !!f.h8?.R; if (f.bare && !f.dead && L !== R && !f.c?.hit && S.now > (q.ni ?? 0)) { q.ni = S.now + 3.4; S.put('world/creak', S.at(f, 2.2, L ? -2.4 : 2.4), { dB: -2, r: .60, pri: 7.4 }); } },
  boss_ashi_orusu(f, q, S) { if (/^or_yuka/.test(f.cn) && f.t > .3) S.A.hiku_(-15); }
};
export class ShuOto {
  constructor(A) { this.A = A; this.m = new WeakMap(); }
  // f から見た所。横（左が正）と前へのずれ
  at(f, h = 1.6, side = 0, fwd = 0) { const a = f.face ?? 0, s = Math.sin(a), c = Math.cos(a), p = f.pos; return { x: p.x + s * fwd + c * side, y: p.y + h, z: p.z + c * fwd - s * side }; }
  put(n, p, o = {}) { return this.A.play(n, { p, pri: 8, ref: 9, max: 80, occ: 0, late: .15, j: .004, ...o }); }
  once(k, c) { const q = this.q; return c && !(q.u & k) && (q.u |= k, true); }
  frame(x) {
    this.now = this.A.c.currentTime; for (const f of x.foes) {
      const te = TE[f.kind]; if (!te || f.shade8 || f.hid && !f.dead) continue; const d = Math.hypot(f.pos.x - x.P.pos.x, f.pos.z - x.P.pos.z); if (d < 90) this.A._pack('nushi'); if (d > 60 || f.sleep) continue;
      let q = this.m.get(f); if (!q) this.m.set(f, q = { cn: '', t: 0, u: 0 }); if (f.cn !== q.cn || f.t < q.t) { q.u &= f.laid ? ~63 : 0; q.cn = f.cn; } q.t = f.t; this.q = q;
      if (f.dead && !f.laid) continue; if (KAN.test(f.cn) && !f.dead && this.now > (q.nk ?? 0)) { q.nk = this.now + .4; this.A.nuki(-12, .8, 1.5); } te(f, q, this);
    }
  }
}
