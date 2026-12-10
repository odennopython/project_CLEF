// 刀と鍛冶の画面の「前と後」を同じ並びで撮る（docs/123）。node tools/forge123_shots.js <印> [名,…]
//   印＝ファイル名の頭（before・after）。置き場は shots/forge123/。390×844、倍率 2。
//   古い画面（選び札）と新しい画面（確定の一振り）の両方で動く：口が無い場面は飛ばす。
const { open, launch, SLICE2 } = require('./harness');
const fs = require('fs'), path = require('path');
const TAG = process.argv[2] || 'after', ONLY = process.argv[3] ? process.argv[3].split(',') : null;
const OUT = path.join(SLICE2, 'shots', 'forge123'); fs.mkdirSync(OUT, { recursive: true });
const FEW = { 無銘: 0, 朱鞘: 2, 時雨: 0 };
const MANY = { 無銘: 0, 鉄拵: 1, 黒鞘: 0, 朱鞘: 5, 直刃: 2, 乱刃: 0, 野分: 3, 時雨: 2, 陽炎: 0, 疾風: 1, 月影: 0, 夕立: 4, 鴉羽: 0, 紅葉: 1, 凪: 1, 朧: 0, 篝: 0, 澪: 2, 山断ち: 0, 星落とし: 1, 夜叉丸: 0, 叢雲: 0, 布都御魂: 0, 迦具土: 0 };
const ALL = Object.fromEntries(['無銘', '時雨', '凪', '國崩し', '山断ち', '海鳴り', '鬼哭', '星落とし', '嵐呼び', '月喰み', '百鬼斬り', '地鳴らし', '夜叉丸', '叢雲', '布都御魂', '迦具土'].map((n) => [n, 0]));
const TEN = [['無銘', 0, 3], ['時雨', 1], ['朱鞘', 0, 5, 10], ['黒鞘', 1], ['凪', 1], ['夕立', 0, 2], ['直刃', 0, 1], ['海鳴り', 1], ['野分', 1], ['鴉羽', 0, 1]];   // [名, 新しいか, 研ぎ, 戻した玉鋼]
const prog = (cl) => JSON.stringify({ v: 1, cleared: cl, st: {}, skills: {}, shown: { cut: 1 }, ring: { best: 0, fights: 0, tries: 0, deaths: 0 } });
const CL5 = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 };
const setup = (p, own, eq, extra) => p.evaluate(({ own, eq, extra }) => { const R = window.RIDE, S = R.swords; window.R = R; S.reset(); const id = (n) => S.TABLE.find((s) => s.name === n).id;
  for (const [n, tg] of Object.entries(own)) { if (!S.has(id(n))) S.add(id(n)); for (let i = 0; i < tg; i++) S.add(id(n)); } S.equip(id(eq)); Object.assign(S.state(), extra || {}); S.save();
  const M = R.meta; if (M && M.tama) { const d = 1240 - M.tama(); if (d > 0) M.add('tama', d, 'test'); else if (d < 0) M.spend(-d, 'test'); } window.__id = id; }, { own, eq, extra });
const closeAll = (p) => p.evaluate(() => { document.querySelectorAll('.kz-show').forEach((e) => e.remove()); const st = R.forge.cur && R.forge.cur(); if (st && st.end) st.end(true); document.querySelectorAll('#ui > .kz-sheet').forEach((e) => { if (e._back) e._back(); }); });
const tick = (p, n) => p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1); }, n);
const GROUPS_RATES = async (p) =>  { await p.evaluate(() => { R.forge.openForge(); }); await p.waitForTimeout(600); await p.evaluate(() => { [...document.querySelectorAll('.kz-fg button')].find((b) => /提供割合|出る割合/.test(b.textContent)).click(); }); };
const GROUPS = [
  { cl: CL5, own: ALL, eq: '時雨', shots: {   // 国宝刀・神器刀の札を全部（縦の名が潰れていないか）
    list_all1: async (p) => { await p.evaluate(() => { R.forge.openSwords(); }); await p.waitForTimeout(900); await p.evaluate(() => { const b = [...document.querySelectorAll('.kz-sw .body')].pop(); b.scrollTop = 300; }); },
    list_all2: async (p) => { await p.evaluate(() => { R.forge.openSwords(); }); await p.waitForTimeout(900); await p.evaluate(() => { const b = [...document.querySelectorAll('.kz-sw .body')].pop(); b.scrollTop = 1000; }); },
    list_all3: async (p) => { await p.evaluate(() => { R.forge.openSwords(); }); await p.waitForTimeout(900); await p.evaluate(() => { const b = [...document.querySelectorAll('.kz-sw .body')].pop(); b.scrollTop = 1700; }); },
    list_all4: async (p) => { await p.evaluate(() => { R.forge.openSwords(); }); await p.waitForTimeout(900); await p.evaluate(() => { const b = [...document.querySelectorAll('.kz-sw .body')].pop(); b.scrollTop = 2400; }); },
  } },
  { cl: {}, own: { 無銘: 0 }, eq: '無銘', shots: { list_fresh: (p) => p.evaluate(() => { R.forge.openSwords(); }) } },
  { cl: { 1: 1, 2: 1 }, own: FEW, eq: '無銘', shots: { list_few: (p) => p.evaluate(() => { R.forge.openSwords(); }) } },
  { cl: CL5, own: MANY, eq: '星落とし', extra: { cK: 63, cJ: 63, pulls: 63 }, shots: {
    list_many: (p) => p.evaluate(() => { R.forge.openSwords(); }),
    list_many2: async (p) => { await p.evaluate(() => { R.forge.openSwords(); }); await p.waitForTimeout(900); await p.evaluate(() => { const b = [...document.querySelectorAll('.kz-sw .body')].pop(); b.scrollTop = 760; }); },
    list_many3: async (p) => { await p.evaluate(() => { R.forge.openSwords(); }); await p.waitForTimeout(900); await p.evaluate(() => { const b = [...document.querySelectorAll('.kz-sw .body')].pop(); b.scrollTop = 1500; }); },
    detail_samurai: (p) => p.evaluate(() => { R.forge.openDetail(__id('朱鞘')); }),
    detail_meito: (p) => p.evaluate(() => { R.forge.openDetail(__id('時雨')); }),
    detail_houtou: (p) => p.evaluate(() => { R.forge.openDetail(__id('凪')); }),
    detail_kokuhou: (p) => p.evaluate(() => { R.forge.openDetail(__id('山断ち')); }),
    detail_jingi: (p) => p.evaluate(() => { R.forge.openDetail(__id('叢雲')); }),
    detail_futsu: (p) => p.evaluate(() => { R.forge.openDetail(__id('布都御魂')); }),
    detail_kagu: (p) => p.evaluate(() => { R.forge.openDetail(__id('迦具土')); }),
    forge: (p) => p.evaluate(() => { R.forge.openForge(); }),
    forge_a: async (p) => { await p.evaluate(() => { R.forge.D.hearth = 'a'; R.forge.openForge(); }); await p.waitForTimeout(700); },   // 鍛冶場の絵の案 a（描き直し）。既定は案 b（闇に沈める）
    ten_hi: async (p) => { await p.evaluate(() => { const S = R.swords, T = [['山断ち', 1], ['時雨', 0], ['海鳴り', 1], ['朱鞘', 0], ['叢雲', 1], ['凪', 1], ['直刃', 0], ['黒鞘', 1], ['野分', 0], ['鴉羽', 0]], ids = T.map((r) => __id(r[0])), tiers = ids.map((i) => S.get(i).tier), res = T.map((r, k) => ({ tier: tiers[k], id: ids[k], isNew: !!r[1], togi: r[1] ? 0 : 1, refund: 0, prev: r[1] ? -1 : 0 }));
      const st = R.forge.demo(tiers, { ids: ids.slice(), res, promo: false, n: 10, rng: () => 0.5 }); st.clock = 0; R.forge.seek(st.pl.tEnd + 1.5); }); await p.waitForTimeout(900); const fit = await p.evaluate(() => { const a = document.querySelector('.kz-show .sum').getBoundingClientRect(), b = document.querySelector('.kz-show .res .bar').getBoundingClientRect(); return { sumBottom: Math.round(a.bottom), barTop: Math.round(b.top) }; }); console.log('ten_hi fit', JSON.stringify(fit)); },   // 十振りで国宝刀 2 振りと神器刀 1 振り：まとめの行が画面に収まるか
    forge_sure: async (p) => { await p.evaluate(() => { R.forge.D.hearth = null; Object.assign(R.swords.state(), { tK: 1, cK: 80 }); R.swords.save(); R.forge.openForge(); }); await p.waitForTimeout(700); },
    rates: async (p) => { await GROUPS_RATES(p); },
    rates_open: async (p) => { await GROUPS_RATES(p); await p.evaluate(() => { const ds = [...document.querySelectorAll('.kz-rates details')]; const d = ds[ds.length - 2] || ds[0]; if (d) d.open = true; }); await p.waitForTimeout(500); },
    ten: async (p, a) => { await p.evaluate((TEN) => { const S = R.swords, ids = TEN.map((r) => __id(r[0])), tiers = ids.map((i) => S.get(i).tier); const res = TEN.map((r, k) => ({ tier: tiers[k], id: ids[k], isNew: !!r[1], togi: r[2] || 0, refund: r[3] || 0, prev: r[1] ? -1 : (r[2] || 1) - 1 }));
      const st = R.forge.demo(tiers, { ids: ids.slice(), res, promo: false, n: 10, rng: () => 0.5 }); st.clock = 0; R.forge.seek(st.pl.tEnd + 1.5); }, a.TEN); await p.waitForTimeout(900); },
    reveal_samurai: async (p) => { await p.evaluate(() => { const st = R.forge.demo([0], { ids: [__id('朱鞘')], promo: false, rng: () => 0.5 }); st.clock = 0; R.forge.seek(st.pl.tEnd + 1.2); }); await p.waitForTimeout(900); },
    reveal_meito: async (p) => { await p.evaluate(() => { const st = R.forge.demo([1], { ids: [__id('時雨')], promo: false, rng: () => 0.5 }); st.clock = 0; R.forge.seek(st.pl.tEnd + 1.2); }); await p.waitForTimeout(900); },
    reveal_houtou: async (p) => { await p.evaluate(() => { const st = R.forge.demo([2], { ids: [__id('凪')], promo: false, rng: () => 0.5 }); st.clock = 0; R.forge.seek(st.pl.tEnd + 1.2); }); await p.waitForTimeout(900); },
    reveal_kokuhou: async (p) => { await p.evaluate(() => { const st = R.forge.demo([3], { ids: [__id('山断ち')], promo: false, rng: () => 0.5 }); st.clock = 0; R.forge.seek(st.pl.tEnd + 1.2); }); await p.waitForTimeout(900); },
    reveal_jingi: async (p) => { await p.evaluate(() => { const st = R.forge.demo([4], { ids: [__id('叢雲')], promo: false, rng: () => 0.5 }); st.clock = 0; R.forge.seek(st.pl.tEnd + 1.2); }); await p.waitForTimeout(900); },
    sure1: (p) => p.evaluate(() => { if (R.forge.demoSure) { const st = R.forge.demoSure(3, __id('山断ち')); st.clock = 0; R.forge.seek(0.95); } else { Object.assign(R.swords.state(), { tK: 1, cK: 80 }); R.forge.openPick(); } }),
    sure2: (p) => p.evaluate(() => { if (!R.forge.demoSure) return 'skip'; const st = R.forge.demoSure(3, __id('山断ち')); st.clock = 0; R.forge.seek(st.pl.strikes[0].t + 0.1); }),
    sure3: async (p) => { const r = await p.evaluate(() => { if (!R.forge.demoSure) return 'skip'; const st = R.forge.demoSure(3, __id('山断ち')); st.clock = 0; R.forge.seek(st.pl.tEnd + 1.2); }); await p.waitForTimeout(900); return r; },
    sure_jingi: async (p) => { const r = await p.evaluate(() => { if (!R.forge.demoSure) return 'skip'; const st = R.forge.demoSure(4, __id('叢雲')); st.clock = 0; R.forge.seek(st.pl.tEnd + 1.2); }); await p.waitForTimeout(900); return r; },
  } },
];
(async () => {
  const b = await launch(); const rep = [];
  for (const G of GROUPS) {
    const names = Object.keys(G.shots).filter((n) => !ONLY || ONLY.some((o) => n.startsWith(o))); if (!names.length) continue;
    const init = `(() => { try { localStorage.clear(); localStorage.setItem('kazekiri.progress.v1', ${JSON.stringify(prog(G.cl))}); localStorage.setItem('kazekiri.forge.stub.v0', '{"tama":1240}'); } catch (e) {} })();`;
    const [VW, VH] = (process.env.SIZE || '390x844').split('x').map(Number), SZ = process.env.SIZE ? '_' + process.env.SIZE : '';   // SIZE=375x667 などで幅を変える（P3、名の終わりに大きさ）
    const { p, errs } = await open(b, VW, VH, 2, 'q=low' + (process.env.QX ? '&' + process.env.QX : ''), { init });   // QX＝足す問い合わせ（例 ui3=0。P3）
    await tick(p, 8); await p.waitForTimeout(1200);
    for (const n of names) {
      await setup(p, G.own, G.eq, G.extra); const e0 = errs.length;
      const r = await G.shots[n](p, { TEN }).catch((e) => 'ERR ' + e.message.split('\n')[0]);
      if (r === 'skip') { rep.push(n + ' （口が無いので飛ばした）'); continue; }
      await p.waitForTimeout(1300);
      await p.screenshot({ path: path.join(OUT, TAG + '_' + n + SZ + '.png') }); await require('./p3_dump').save(p, path.join(OUT, TAG + '_' + n + SZ + '.png'));   // TXT=1：見えている文字（docs/129）
      rep.push(n + (r ? ' ' + r : '') + ' errs=' + (errs.length - e0) + (errs.length > e0 ? ' ' + errs.slice(e0, e0 + 2).join(' / ') : ''));
      await closeAll(p); await p.waitForTimeout(400);
    }
    await p.close();
  }
  console.log(rep.join('\n')); await b.close();
})();
