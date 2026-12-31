// 始まりの島の「人の手の跡」（docs/81 §45）：場面ごとに組んだ小物の高さを、開いた頁の地面から読んで js/shima/te_ato.js に書く。node te_ato.cjs <口>
//  場面：[中心 x, z, 向き, [[部品, 横, 奥, 向き, 大きさ, 浮かせる高さ]…]]。三つ以上が触れ合い、使っていた人の居た所へ向く
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const BA = [
  /* 難破船をばらして板を取る野営：台の上に挽きかけの板、足もとに挽き屑、脇に積んだ板、火と腰掛けは荷車の陰 */
  [-1126.2, 2118.6, .35, [['sawhorse', 0, 0, 0, 1], ['shavings', .25, .45, .3, 1.25], ['shavings', -.7, -.2, 1.9, .9], ['tools_carp', 1.35, .35, -.7, 1], ['kizuchi', .75, .85, .9, 1], ['plank_stack', -1.9, -.9, 1.35, 1], ['plank_single', -1.5, .55, 1.1, 1], ['plank_single', -1.15, .75, .75, .9], ['chopping_block', 1.7, -1.0, .5, 1], ['firewood', 2.35, -1.35, .9, 1], ['rope_coil_2', -.95, 1.25, .2, 1]]],
  [-1128.4, 2110.4, 2.4, [['campfire', 0, 0, 0, 1], ['koshikake', -.95, .35, 1.3, 1], ['koshikake', .8, .7, -.7, 1], ['wan', .45, -.65, 0, 1], ['wan_2', -.55, -.6, .6, 1], ['oke_te', 1.25, -.2, .4, 1], ['kutsu', -1.2, 1.15, .5, 1], ['firewood', 1.45, .95, 1.1, .8]]],
  /* 倒れた荷車：積み荷が道の側へ流れ、靴の片方と桶が、村と逆へ点々と落ちる（追われて捨てた） */
  [-1150.2, 2129.6, -.5, [['sack_salt_torn', 0, 0, .3, 1.1], ['sack_stack', -.95, -.35, 1.1, 1], ['basket', .75, .45, .8, 1.1], ['creels', .35, 1.0, 2.0, 1], ['jar_broken', 1.35, .1, .4, 1], ['shell_heap', .9, -.55, 0, .7], ['oke_broken', 1.9, 1.25, 1, 1], ['shoe_one', 2.6, 2.3, .9, 1], ['helmet', -.5, .95, 2.2, 1]]],
  /* 葬りかけ：蓋の開いた棺、掘りかけの穴の土、突き立てた鋤。途中で居なくなった */
  [-1136.3, 2108.3, .2, [['coffin_lid', .95, -1.25, .5, 1], ['soil_mound', -1.0, -.1, .3, .9], ['shovel', -.45, .55, -.5, 1], ['grave_plank', -1.35, -1.25, .12, 1], ['grave_plank', -2.15, -.95, -.15, .9], ['candles', -1.35, .75, .3, 1.2], ['flower_dry', -.9, .95, .5, 1]]],
  /* 桟橋の先の舟：引き上げて網を繕っていた */
  [-1150.8, 2109.2, .8, [['net_heap', 0, 0, .3, 1.1], ['float_glass', .75, .35, .2, 1], ['uo_kago', -.8, .45, .7, 1], ['koshikake', .35, -.85, .4, 1], ['eel_trap', -1.05, -.35, .9, 1], ['eel_trap', -1.3, .1, .5, 1]]],
  /* 最初の一枚：打ち上げられた船の半分と荷。拾いに来た者へ矢が射込まれ、盾と兜が残る。矢の来た方＝西の晒し杭の丘 */
  [-1134.6, 2141.2, .9, [['boat_half', 0, 0, .2, 1], ['crate_smashed', 2.2, .7, .8, 1], ['barrel_burst', 2.9, -.6, 2.0, 1], ['sack_salt_torn', 1.7, 1.9, .3, 1], ['rope_tangle', -1.9, 1.0, .5, 1], ['arrows_ground', 1.0, 2.6, .5, 1.1], ['arrows_ground', 2.9, 2.9, 1.3, 1], ['shield_broken', 1.7, 3.3, .7, 1.1], ['helmet', 2.5, 3.9, 1.9, 1]]],
  [-1141.6, 2137.6, .3, [['arrows_ground', 0, 0, .9, 1.1], ['spear', .8, .6, .6, 1], ['shoe_one', -.5, 1.0, .4, 1], ['basket', 1.0, -.4, 1.2, 1]]],
  /* 引きずった跡の脇：投げ出された担架、火の跡（薪と鍋だけ。燃え跡の部品は半径 6m、かなくその部品は大岩で、合わなかった）。跡の終わりに片方の靴 */
  [-1141.2, 2130.4, 2.5, [['bier', 0, 0, .5, 1], ['nuno_long', 1.2, .5, .9, 1], ['kutsu', -1.3, .6, 1.2, 1]]],
  [-1151.6, 2119.4, .4, [['firewood', .1, .1, .9, .7], ['wan', 1.0, .5, .3, 1], ['koshikake', -1.1, .3, .8, 1], ['pot_bowls', .5, -1.0, .5, 1]]],
  [-1148.7, 2095.2, .2, [['shoe_one', 0, 0, .8, 1.1], ['helm_spear', 1.9, -.6, .3, 1]]],
];
(async () => {
  const p = (await chromium.connectOverCDP('http://127.0.0.1:' + process.argv[2])).contexts()[0].pages()[0];
  const r = await p.evaluate(({ BA }) => {
    const W = __g.W, L = [], put = (k, x, z, a, s, up = 0) => { const h = (u, v) => W.raw(x + u, z + v), e = .35 * s, gx = (h(e, 0) - h(-e, 0)) / 2 / e, gz = (h(0, e) - h(0, -e)) / 2 / e, tatsu = /spear|torch|banner|grave_plank|shovel|koshikake|sawhorse/.test(k); L.push([k, x, Math.min(h(0, 0), h(e, 0) + .06, h(-e, 0) + .06, h(0, e) + .06, h(0, -e) + .06) - .02 + up, z, a, s, tatsu ? 0 : Math.max(-.5, Math.min(.5, gx)), tatsu ? 0 : Math.max(-.5, Math.min(.5, gz))]); };
    for (const [X, Z, A, Q] of BA) for (const [k, u, v, a, s, up] of Q) put(k, X + Math.cos(A) * u + Math.sin(A) * v, Z - Math.sin(A) * u + Math.cos(A) * v, A + a, s, up);
    return { L, nai: [...new Set(L.map(q => q[0]))].filter(k => !W.idx.kinds.includes(k)) };
  }, { BA });
  fs.writeFileSync(path.join(__dirname, '../../js/shima/te_ato.js'), '// 始まりの島の「人の手の跡」（docs/81 §45）：[部品, x, y, z, 向き, 大きさ, 傾き, 傾き]。katachi/bamen/te_ato.cjs が書き出す。手で直さない\nexport const TE_ATO = ' + JSON.stringify(r.L.map(q => q.map(v => typeof v === 'number' ? +v.toFixed(2) : v))) + ';\n');
  console.log('置いた', r.L.length, '無い部品', r.nai.join()); process.exit(0);
})();
