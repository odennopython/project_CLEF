// かえらぬ卵の姿勢（docs/65）：いくつかの数から、全部の骨の曲げを決める
export const NAGI0 = { py: -.28, pit: 0, rol: 0, nk: 0, ny: 0, hd: 0, jw: .05, tw: 0, aL: 0, aR: 0, oL: 0, oR: 0, eL: 0, eR: 0, tl: 0, ty: 0, wk: 0, wa: 0, cu: 0 };
/** pit 上体の傾き（+前）、nk 首（+前へ）、ny 首の横、hd 頭、jw 口、tw 胴のひねり、aL/aR 腕の上げ、oL/oR 腕の開き、eL/eR 肘の曲げ、tl/ty 尾、wk/wa 這う拍と量、cu 卵の中の丸まり */
export function nagiPose(p, set) {
  const S = Math.sin, C = Math.cos, c = p.cu, w = p.wk; set('hips', p.rol * .2, 0, p.rol); for (let i = 0; i < 3; i++) set(['sp0', 'sp1', 'chest'][i], p.pit * .34 + c * .42 + .02 * S(w - i), p.tw * .33 + .04 * S(w) * p.wa, 0); set('neck0', p.nk * .5 + c * .35, p.ny * .4, 0); set('neck2', p.nk * .5 + c * .30, p.ny * .4, 0); set('head', p.hd - p.pit * .45 - p.nk * .5 + c * .35, p.ny * .3, .05 * S(w * .5)); set('jaw', p.jw, 0, 0);
  for (let i = 0; i < 10; i++) set('tail' + i, -c * .46 + p.tl * (i < 5 ? .10 : -.05), p.ty * (.09 + i * .024) + (.07 + .03 * p.wa) * S(w * .7 - i * .62) * (1 - c * .6), 0);
  for (const [s, n, a, o, e, ph] of [[1, 'L', p.aL, p.oL, p.eL, 0], [-1, 'R', p.aR, p.oR, p.eR, Math.PI]]) { const st = S(w + ph) * p.wa, li = Math.max(0, C(w + ph)) * p.wa; set('ua' + n, -a * 1.5 - li * .30 - st * .28 + c * .9 - p.pit * .8, s * (o * .9) + s * c * .5, s * (a * .55 + li * .22) - s * c * .7); set('fa' + n, e * 1.1 - a * .35 + li * .45 - st * .20 - c * 1.5, s * o * -.2, 0); set('ha' + n, a * .5 - e * .5 + st * .4 - li * .5 + c * .4, 0, 0); }
}
