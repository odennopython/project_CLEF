// 瓶を飲む者への罰し方（監査 A40）。人の敵は踏み込む。生き物は、種ごとに一つ、体の作りに合った応え方をする（rule.js の sip が選んだ一体だけ）
//  way＝寄り方：mawaru 弧を描いて背へ回る／fusagu 逃げ道（体の向いている方）へ回り込んで塞ぐ／semaru まっすぐ詰める／sonoba その場から届かせる／oriru 空から降りる（地面に居れば、まず飛び立つ）
//  c＝出す技、near〜far＝実際に届く間合い（体の縁から m）、sp＝寄る速さ m/秒。yobu＝近くに仲間が居る時だけ、代わりに鳴らして皆を寄せる技
//  どの技も、溜めの長さは元のまま（速くしない）。飲む所を見てから寄るので、3m より離れるか、物陰で飲めば、飲み切れる
export const NOMI = {
  // 塞ぐ：鋏の者は、背からは来ない。帰り道に座る
  saltcrab: { way: 'fusagu', c: ['shear', 'snip'], near: 0, far: 1.9, sp: 5.8 }, slagcrab: { way: 'fusagu', c: ['brand'], near: 0, far: 1.8, sp: 5.2 }, crabhelm: { way: 'fusagu', c: ['butt'], near: .1, far: 1.7, sp: 5.2 }, kani: { way: 'fusagu', c: ['clamp'], near: 0, far: 1.7, sp: 6 },
  // 回り込む：群れで狩る者と、背を取りたい者
  frostwolf: { way: 'mawaru', c: ['bite'], near: 0, far: 1.8, sp: 7 }, lanternhound: { way: 'mawaru', c: ['bite'], near: 0, far: 1.6, sp: 6, yobu: ['bark'] }, mourner: { way: 'mawaru', c: ['clasp'], near: .1, far: 1.4, sp: 4.2 }, reedknight: { way: 'mawaru', c: ['mow'], near: .3, far: 1.7, sp: 5 }, rimeweaver: { way: 'mawaru', c: ['stab', 'stab2'], near: .2, far: 1.8, sp: 6 },
  // 降りる
  cormorant: { way: 'oriru', c: ['stoop'], near: 1.5, far: 9, sp: 3.4, ji: ['jab', 'slap'], jf: 1.1 }, bonegull: { way: 'oriru', c: ['dive'], near: .8, far: 9, sp: 3.4, ji: ['sweep'], jf: 1.0 }, emberbird: { way: 'oriru', c: ['drop'], near: .5, far: 9, sp: 3.2, ji: ['stab'], jf: 1.0 }, iciclebat: { way: 'sonoba', c: ['swoop'], near: 0, far: 6, sp: 4, rare: 1 /* ぶら下がっている間は来ない */ },
  // 呼ぶ：自分では来ない。鳴らして、皆を寄せる
  eelbell: { way: 'semaru', c: ['bite'], near: .4, far: 2.2, sp: 5, yobu: ['toll'] }, ringer: { way: 'semaru', c: ['strike', 'clap'], near: 0, far: .9, sp: 4, yobu: ['call'] },
  // 詰める
  backpullers: { way: 'semaru', c: ['fore', 'follow'], near: 0, far: .8, sp: 4.2 }, headsman: { way: 'semaru', c: ['drag'], near: .3, far: 2.2, sp: 3.2 }, funamushi: { way: 'semaru', c: ['climb'], near: 0, far: .8, sp: 5 }, ashi_tsubo: { way: 'semaru', c: ['butt'], near: .1, far: 1.5, sp: 3.6 } /* 飲む音へ */, ashi_doro: { way: 'semaru', c: ['hug'], near: .1, far: 1.5, sp: 4 }, ashi_kawauso: { way: 'semaru', c: ['snatch'], near: 0, far: 1.0, sp: 7 } /* 殴るより、盗む */, cliffeater: { way: 'semaru', c: ['drag'], near: .1, far: 1.4, sp: 5 }, chamberknight: { way: 'semaru', c: ['lance'], near: .3, far: 1.9, sp: 2.4 }, heron: { way: 'semaru', c: ['pierce'], near: .8, far: 2.2, sp: 3 }, tiderider: { way: 'semaru', c: ['reap'], near: 0, far: 3, sp: 7 }, potocto: { way: 'semaru', c: ['reel'], near: 0, far: .6, sp: 6 }, cinderfly: { way: 'semaru', c: ['cling'], near: 0, far: 2.0, sp: 4.4 }, hammerer: { way: 'semaru', c: ['spark'], near: .2, far: 1.9, sp: 3.6 },
  // その場から：跳ぶ・投げる・転がる・伸ばす
  handcrawler: { way: 'sonoba', c: ['pounce'], near: 1.6, far: 5.5, sp: 4 }, ama: { way: 'sonoba', c: ['dive'], near: 1.8, far: 5.5, sp: 4 }, fogtoad: { way: 'sonoba', c: ['hop'], near: 1.4, far: 4.2, sp: 2 }, gutterbeast: { way: 'sonoba', c: ['spout'], near: 1, far: 3.6, sp: 2.6 }, netter: { way: 'sonoba', c: ['castR'], near: 1.2, far: 4.5, sp: 3.4 }, ashghoul: { way: 'sonoba', c: ['toss'], near: .6, far: 2.8, sp: 4.4 }, tickroller: { way: 'sonoba', c: ['roll'], near: .8, far: 4.5, sp: 2.6 }, cindergoat: { way: 'sonoba', c: ['ram'], near: .2, far: 2.6, sp: 4.6 }, rootman: { way: 'sonoba', c: ['lash'], near: .6, far: 6, sp: .5 }, drifter: { way: 'sonoba', c: ['ram'], near: .8, far: 4.6, sp: 5 }, cagebird: { way: 'sonoba', c: ['song'], near: 0, far: 9, sp: 2.8 }, frostflea: { way: 'sonoba', c: ['blade'], near: .6, far: 4.2, sp: 3.1 }, sumi: { way: 'sonoba', c: ['pool'], near: 1, far: 7, sp: 2.7 }, panfrog: { way: 'sonoba', c: ['foam'], near: 0, far: 6, sp: 0 }, sandfin: { way: 'sonoba', c: ['breach'], near: 1.5, far: 7, sp: 5 }, belljelly: { way: 'sonoba', c: ['numb'], near: 0, far: 4.2, sp: .8 } };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
/** 飲んでいる所へ寄る一コマ。戻り：{c:[技…]} 出す ／ {v:[vx,vz]} 寄る。g＝縁どうしの間合い */
export function nomu(f, dt, ctx, g, face) {
  const N = NOMI[f.kind], { P, T } = ctx, k = f.boss ? 1 : f.sc / (f.sc0 ?? f.sc), W8 = f.nm8 ??= {}; if (W8.t !== f.rush8) { W8.t = f.rush8; W8.t0 = T; W8.a = P.face; W8.s = 0; W8.yo = N.yobu && ctx.foes.some(o => o !== f && !o.dead && !o.boss && !o.passive && !o.under && ctx.near(o, f) < 16); }
  if (W8.yo) return { c: N.yobu, any: 1 };
  const a = ctx.angTo(f, P), hold = N.way === 'oriru' && !f.fly, far = (hold ? N.jf : N.far) * k, near = (hold ? 0 : N.near) * k; if (hold && g > 2.4 && T > (f.nf ?? 0)) return { c: ['lift'], any: 1 };
  let ok = g >= near && g <= far, tx = P.pos.x, tz = P.pos.z, sp = N.sp * (f.mk ?? 1) * Math.sqrt(k); const th = Math.atan2(f.pos.x - P.pos.x, f.pos.z - P.pos.z);
  if (N.way === 'mawaru' || N.way === 'fusagu') { const goal = wrap(W8.a + (N.way === 'mawaru' ? Math.PI : 0)), e = wrap(goal - th); if (Math.abs(e) > .75 && T - W8.t0 < 1.15) { ok = false; W8.s ||= Math.sign(e) || 1; const R = f.r + P.r + (N.way === 'fusagu' ? far * .82 /* 歩き出せば、鋏の前へ入る所 */ : Math.max(.5, far * .7)), q = th + W8.s * Math.min(Math.abs(e), .9); tx += Math.sin(q) * R; tz += Math.cos(q) * R; } }
  if (ok) { if (Math.abs(wrap(a - f.face)) < .7) return { c: hold ? N.ji : N.c }; f.turn(a, f.tr * 2.2, dt); return { v: [0, 0] }; }
  f.turn(face ?? a, f.tr * 1.8, dt); const x = tx - f.pos.x, z = tz - f.pos.z, l = Math.hypot(x, z) || 1, dir = g < near ? -.6 : 1; return { v: [x / l * sp * dir, z / l * sp * dir] };
}
