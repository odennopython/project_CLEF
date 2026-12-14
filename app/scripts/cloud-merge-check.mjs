// cloud-merge-check.mjs（docs/176 §3）：web-native/kz-cloud.js の合わせる関数を、殻なしで試す。node scripts/cloud-merge-check.mjs（失敗があれば 1 で終わる）
//   2 台（手元 A と雲 B）の保存を作って合わせ、決まりどおりか確かめる：進みは和、成長は累計の大きい方、刀は和と大きい方、天井は打った回数の多い方、
//   玉鋼と札は新しい方を土台に相手の台帳にしか無い購入を足す（有償として）、台帳は和、ほかは新しい方。同じ物を 2 度合わせても変わらない
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { merge } = require('../web-native/kz-cloud.js');
let bad = 0; const ok = (name, c, v) => { console.log((c ? 'ok  ' : 'NG  ') + name + (c ? '' : '  ' + JSON.stringify(v))); if (!c) bad++; };
const S = (o) => JSON.stringify(o);
const A = { t: 2000, d: {   // 手元（新しい）：A でステージ 3 まで、玉鋼は 300（うち有償 100）、取引 tx1 を買った
  'kazekiri.progress.v1': S({ v: 1, cleared: { 1: 1, 2: 1, 3: 1 }, skills: { mawari: 1 }, shown: { cut: 1 }, st: { 3: { maxSet: 11, clears: 1, bestSec: 300 } }, ring: { best: 2, fights: 10, tries: 1, deaths: 1 } }),
  'kazekiri.meta.v1': S({ v: 1, lv: 8, xp: 10, total: 900, tama: 300, paid: 100, first: { 1: 1, 3: 1 }, ms: { 5: 1 }, ringBest: 2, bought: 1, tipStat: 1 }),
  'kazekiri.swords.v1': S({ v: 1, own: { mumei: { n: 1, togi: 0, at: 0 }, shigure: { n: 2, togi: 1, at: 5 } }, eq: 'shigure', pulls: 10, cK: 10, cJ: 10, tK: 0, tJ: 0, seen: 3, log: ['shigure'] }),
  'kazekiri.cont.v1': S({ v: 1, n: 2, bought: 0, got: 2 }),
  'kazekiri.iap.v1': S({ v: 1, done: { tx1: { p: 'kazekiri.tama.s', n: 120, t: 1 } } }),
  'kazekiri.settings.v1': S({ q: 'low' }),
  'kazekiri.meta.v1.ok': S({ old: 1 }), 'kazekiri.recover.log': '[]',
} };
const B = { t: 1000, d: {   // 雲（古い）：別の端末で、ステージ 2 と 4、刀は kagerou、累計は 1500、tx2（650）と札 1 枚（tx3）を買った
  'kazekiri.progress.v1': S({ v: 1, cleared: { 1: 1, 2: 1, 4: 1 }, skills: { kazenori: 1 }, shown: {}, st: { 3: { maxSet: 6, clears: 0, bestSec: 0 }, 4: { maxSet: 11, clears: 1, bestSec: 280 } }, ring: { best: 5, fights: 4, tries: 3, deaths: 0 } }),
  'kazekiri.meta.v1': S({ v: 1, lv: 10, xp: 50, total: 1500, tama: 900, paid: 650, first: { 1: 1, 2: 1 }, ms: { 5: 1, 10: 1 }, ringBest: 5, bought: 1, tipStat: 0 }),
  'kazekiri.swords.v1': S({ v: 1, own: { mumei: { n: 1, togi: 0, at: 0 }, shigure: { n: 3, togi: 0, at: 9 }, kagerou: { n: 1, togi: 0, at: 7 } }, eq: 'kagerou', pulls: 30, cK: 30, cJ: 30, tK: 1, tJ: 0, seen: 5, log: ['kagerou'] }),
  'kazekiri.cont.v1': S({ v: 1, n: 1, bought: 1, got: 0 }),
  'kazekiri.iap.v1': S({ v: 1, done: { tx2: { p: 'kazekiri.tama.m', n: 650, t: 2 }, tx3: { p: 'kazekiri.cont.1', n: 1, t: 3 } } }),
  'kazekiri.settings.v1': S({ q: 'high' }),
} };
const m = merge(A, B), P = (k) => JSON.parse(m[k]);
const pr = P('kazekiri.progress.v1'), me = P('kazekiri.meta.v1'), sw = P('kazekiri.swords.v1'), co = P('kazekiri.cont.v1'), ia = P('kazekiri.iap.v1');
ok('進み：クリアは和', Object.keys(pr.cleared).sort().join() === '1,2,3,4', pr.cleared);
ok('進み：技は和', pr.skills.mawari && pr.skills.kazenori, pr.skills);
ok('進み：ステージ 3 の最高の組は大きい方、最短は 0 でない方', pr.st[3].maxSet === 11 && pr.st[3].bestSec === 300 && pr.st[4].maxSet === 11, pr.st);
ok('進み：エンドレスの最高は大きい方', pr.ring.best === 5 && pr.ring.fights === 10, pr.ring);
ok('成長：累計の大きい方（B）の Lv・経験値', me.lv === 10 && me.xp === 50 && me.total === 1500, me);
ok('成長：初回・節目は和', Object.keys(me.first).sort().join() === '1,2,3' && me.ms[10], me);
ok('玉鋼：新しい方（A 300）＋ 雲にだけある購入 tx2（650）＝ 950、有償は 100 ＋ 650 ＝ 750', me.tama === 950 && me.paid === 750, me);
ok('刀：持ち物は和、数と研ぎは大きい方', sw.own.kagerou && sw.own.shigure.n === 3 && sw.own.shigure.togi === 1, sw.own);
ok('刀：天井の数えは打った回数の多い方（B）', sw.pulls === 30 && sw.tK === 1 && sw.cK === 30, sw);
ok('刀：装備は新しい方（A）', sw.eq === 'shigure', sw.eq);
ok('札：新しい方（A 2 枚）＋ 雲にだけある購入 tx3（1 枚）＝ 3', co.n === 3 && co.bought === 1 && co.got === 2, co);
ok('台帳：取引 ID の和', ia.done.tx1 && ia.done.tx2 && ia.done.tx3, ia);
ok('設定：新しい方', JSON.parse(m['kazekiri.settings.v1']).q === 'low', m['kazekiri.settings.v1']);
ok('端末ごとの物（.ok・戻しの記録）は雲に載せない', !('kazekiri.meta.v1.ok' in m) && !('kazekiri.recover.log' in m), Object.keys(m));
// 合わせた結果を雲に書いた後、もう一度合わせても変わらない（台帳が同じなので足し直さない）
const m2 = merge({ t: 3000, d: m }, { t: 3000, d: m });
ok('同じ物を 2 度合わせても変わらない', JSON.stringify(m2) === JSON.stringify(m), null);
// 雲の方が新しい時：土台は雲。手元にだけある購入 tx1（120）を足す
const m3 = merge({ t: 1000, d: A.d }, { t: 2000, d: B.d }), me3 = JSON.parse(m3['kazekiri.meta.v1']);
ok('雲が新しい時：雲（900）＋ 手元にだけある購入 tx1（120）＝ 1020、有償 650 ＋ 120 ＝ 770', me3.tama === 1020 && me3.paid === 770, me3);
// 新しい端末（手元が空）：雲がそのまま
const m4 = merge({ t: 0, d: {} }, B);
ok('手元が空：雲の物がそのまま', m4['kazekiri.meta.v1'] === B.d['kazekiri.meta.v1'] && m4['kazekiri.iap.v1'] === B.d['kazekiri.iap.v1'], Object.keys(m4));
console.log(bad ? `NG ${bad}` : 'すべて ok'); process.exit(bad ? 1 : 0);
