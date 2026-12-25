"""鳴る貝の床：丸い一枚の布をやめて、割れた貝を一つずつ撒く。縁は疎らに終わる（mech/sound.js）。二度回しても同じ。 python js_kai.py <game/js>"""
import sys,os
f=sys.argv[1]+'/mech/sound.js';s=open(f,encoding='utf-8').read()
if 'function kaigara' not in s:
    a="if (F[1] && (M.w || M.r) < 20) mesh(M, drape(M, { up: .035, amp: .05 }), F[1], { cast: false });";assert s.count(a)==1
    s=s.replace(a,"if (m === 'shell') mesh(M, kaigara(M), 'shell', { cast: false }); else "+a)
    b="export function sound(M, d) {";assert s.count(b)==1
    s=s.replace(b,"""// 撒いた貝：二枚貝の片方・割れた欠け・小さな巻きの先。まん中に多く、外は疎らで、縁の線は見えない。大きさは人の指ほど
function kaigara(M) {
  const S = new Shape(), out = M.w ? slab(M.w, M.l) : oval(M.r), area = M.w ? M.w * M.l * 4 : M.r * M.r * PI, n = Math.round(clamp(area * 26, 90, 620)); let k = Math.floor(M.ph * 911) + 7; const r = () => { k = (k * 16807 + 11) % 2147483647; return k / 2147483647; }, A = (a, b, c) => S.i.push(a, b, c);
  for (let i = 0; i < n; i++) {
    const t = r() * PI * 2, u = Math.pow(r(), .62) * (.86 + .34 * r()), [ox, oz] = out(t), x = ox * u, z = oz * u; rot(M, x, z, q); const y = W.raw(q.x, q.z) - M.y, w = r() * PI * 2, sz = (.045 + .075 * r() * r()) * (u > .9 ? .8 : 1), ti = (r() - .5) * .9, kd = r(), c = Math.cos(w), e = Math.sin(w), P = (a, h, b, ao) => S.v(x + a * c + b * e, y + .012 + Math.max(0, h + a * ti * .6), z - a * e + b * c, ao);
    if (kd < .62) { const N = kd < .3 ? 7 : 5, o = P(0, sz * .42, 0, 1), hi = P(-sz * .95, .004, 0, .6), R = []; for (let j = 0; j < N; j++) { const g = (j / (N - 1) - .5) * 2.7; R.push(P(Math.cos(g) * sz, j % 2 ? sz * .10 : 0, Math.sin(g) * sz * 1.12, .75)); } for (let j = 0; j < N - 1; j++) A(o, R[j + 1], R[j]); A(o, R[0], hi); A(o, hi, R[N - 1]); }
    else if (kd < .93) { const a = P(-sz * .7, 0, -sz * .3, .7), b = P(sz * .8, sz * .15, -sz * .2, .9), d = P(sz * .3, sz * .30, sz * .7, 1), g = P(-sz * .5, sz * .1, sz * .4, .85); A(a, d, b); A(a, g, d); A(a, b, d); A(a, d, g); }
    else { const R = []; for (let j = 0; j < 5; j++) { const g = j / 5 * PI * 2; R.push(P(-sz * .5, sz * .35 + Math.cos(g) * sz * .35, Math.sin(g) * sz * .4, .8)); } const tp = P(sz * 1.3, .01, 0, .7), bk = P(-sz * .75, sz * .35, 0, .6); for (let j = 0; j < 5; j++) { A(tp, R[(j + 1) % 5], R[j]); A(bk, R[j], R[(j + 1) % 5]); } }
  } return S.done();
}
"""+b)
    open(f+'.t','w',encoding='utf-8').write(s);os.replace(f+'.t',f);print('貝の床')
