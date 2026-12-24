"""部屋の灯：壁のある側だけで切る。python3 akari.py <js フォルダ>（world.js だけ）
前は、屋内と書かれた四角の四辺すべてで灯を切っていた。壁の落ちた廃墟や、柱だけの所では、床に四角い光の縁が出る"""
import sys,os,shutil
J=sys.argv[1].rstrip('/'); p=f'{J}/world.js'; s=open(p).read()
R=[("l.in ? (G.uLA.value[i].set(l.in.s, 1, l.in.c, 1), G.uLB.value[i].set(l.in.x, l.in.z, l.in.w, l.in.l))","l.in ? (G.uLA.value[i].set(l.in.s, 1, l.in.c, 1), G.uLB.value[i].set(...(l.box ?? this._lampBox(l))))"),
("  gatesBy(key) {","""  // 灯を閉じ込める四角：部屋の四辺それぞれに、灯の高さで 7 本ずつ内から外へ当てて、半分より多く壁に当たる側だけで切る。壁の無い側は、灯の届く先まで広げる。当たりが届くまでは部屋の四角のまま
  _lampBox(l) {
    const I = l.in, big = l.r * 1.7 + 1, E = [I.w, I.w, I.l, I.l]; if (!this.loaded(I.x, I.z)) return [I.x, I.z, I.w, I.l]; const A = new V3(), B = new V3(), at = (v, a, b) => v.set(I.x + a * I.c + b * I.s, l.p.y, I.z - a * I.s + b * I.c);
    for (let k = 0; k < 4; k++) { const ax = k < 2, sg = k % 2 ? 1 : -1, h = ax ? I.w : I.l, o = ax ? I.l : I.w; let n = 0; for (let i = 0; i < 7; i++) { const u = (i / 6 * 2 - 1) * o * .86; ax ? (at(A, sg * Math.max(0, h - .9), u), at(B, sg * (h + 1.1), u)) : (at(A, u, sg * Math.max(0, h - .9)), at(B, u, sg * (h + 1.1))); if (this.ray(A, B, .02) < 1) n++; } if (n < 4) E[k] = Math.max(h, big); }
    const a = (E[1] - E[0]) / 2, b = (E[3] - E[2]) / 2; return l.box = [I.x + a * I.c + b * I.s, I.z - a * I.s + b * I.c, (E[0] + E[1]) / 2, (E[2] + E[3]) / 2];
  }
  gatesBy(key) {""")]
for a,b in R:
    if s.count(a)!=1: raise SystemExit(f'当たらない {s.count(a)}か所：{a[:90]}')
    s=s.replace(a,b)
open(p+'.t','w').write(s); shutil.copymode(p,p+'.t'); os.replace(p+'.t',p); print('当てた')
