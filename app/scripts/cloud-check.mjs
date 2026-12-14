// iCloud の引き継ぎ（web-native/kz-cloud.js、docs/176）を、真似た KzCloud（lib/mock-native.js）で確かめる。node scripts/copy-web.mjs && node scripts/cloud-check.mjs
//   本物の iCloud（同期の遅れ・別の端末・アカウント）は確かめられない（実機の冬休み、docs/176 §6）。ここで見るのは JS の側：
//   新しい端末（手元が空）で雲から戻る／手元と雲を合わせて読み直す（購入の台帳の取引を足し直す）／旗が切なら何もしない／Apple ID が替わったら書かない
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { serve } from './lib/serve.mjs';

const require = createRequire(import.meta.url);
const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(APP, 'www');
if (!fs.existsSync(path.join(WWW, 'native', 'kz-cloud.js'))) { console.error('www/ が無い：先に node scripts/copy-web.mjs'); process.exit(1); }
const MOCK = fs.readFileSync(path.join(APP, 'scripts', 'lib', 'mock-native.js'), 'utf8');
const page = (cloud) => `<!doctype html><meta charset="utf-8"><script>window.KZ_FLAGS = { cloud: ${cloud} };</script><script src="native/kz-save.js"></script><script src="native/kz-cloud.js"></script>`;
const srv = await serve(WWW, { '/cloud-on.html': page(true), '/cloud-off.html': page(false) });
const { chromium } = require('playwright');
const browser = await chromium.launch();
let failed = 0; const ok = (name, c, info) => { console.log((c ? 'OK   ' : 'NG   ') + name + (c || !info ? '' : '  ' + info)); if (!c) failed++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const S = (o) => JSON.stringify(o);
const CLOUD = { v: 1, t: 1000, dev: 'b', seq: 3, d: {
  'kazekiri.meta.v1': S({ v: 1, lv: 10, xp: 50, total: 1500, tama: 900, paid: 650, first: { 1: 1 }, ms: {}, ringBest: 0, bought: 1, tipStat: 0 }),
  'kazekiri.iap.v1': S({ v: 1, done: { tx2: { p: 'kazakiri.tama.m', n: 650, t: 2 } } }),
  'kazekiri.progress.v1': S({ v: 1, cleared: { 1: 1, 2: 1 }, st: {}, skills: {}, shown: {}, ring: { best: 0, fights: 0, tries: 0, deaths: 0 } }) } };
const LOCAL = { 'kazekiri.meta.v1': S({ v: 1, lv: 8, xp: 10, total: 900, tama: 300, paid: 100, first: { 3: 1 }, ms: {}, ringBest: 0, bought: 1, tipStat: 1 }),
  'kazekiri.iap.v1': S({ v: 1, done: { tx1: { p: 'kazakiri.tama.s', n: 120, t: 1 } } }),
  'kazekiri.progress.v1': S({ v: 1, cleared: { 3: 1 }, st: {}, skills: {}, shown: {}, ring: { best: 0, fights: 0, tries: 0, deaths: 0 } }), 'kz.cloud.t': '2000' };
async function open(file, local) {
  const ctx = await browser.newContext();
  await ctx.route('**/*', (r) => (r.request().url().startsWith(srv.origin) ? r.continue() : r.abort()));
  await ctx.addInitScript(`if(!sessionStorage.getItem('seed')){localStorage.clear();localStorage.setItem('mock.cloud', ${JSON.stringify(S(CLOUD))});var L=${S(local || {})};for(var k in L)localStorage.setItem(k,L[k]);sessionStorage.setItem('seed','1')}`);
  await ctx.addInitScript(MOCK);
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(srv.origin + '/' + file); await sleep(900);   // 読み → 合わせる → 書く → 読み直し
  return { ctx, p, errs };
}
const st = (p) => p.evaluate(() => { const g = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }; const c = g('mock.cloud');
  return { meta: g('kazekiri.meta.v1'), prog: g('kazekiri.progress.v1'), iap: g('kazekiri.iap.v1'), cloudMeta: c && c.d && JSON.parse(c.d['kazekiri.meta.v1'] || 'null'), cloudIap: c && c.d && JSON.parse(c.d['kazekiri.iap.v1'] || 'null'), log: g('kazekiri.recover.log') || [], reloaded: sessionStorage.getItem('kz.cloud.reload'), sets: g('mock.cloudSets') || 0 }; });

{ const { ctx, p, errs } = await open('cloud-on.html', {}); const s = await st(p);   // 1. 新しい端末（手元が空）
  ok('新しい端末：雲の成長と玉鋼がそのまま入る（Lv 10・玉鋼 900・有償 650）', s.meta && s.meta.lv === 10 && s.meta.tama === 900 && s.meta.paid === 650, S(s.meta));
  ok('新しい端末：進みも入る', s.prog && s.prog.cleared[2] === 1, S(s.prog));
  ok('新しい端末：記録 pull・読み直しは 1 回', s.log.some((x) => x.key === 'kz.cloud' && x.how === 'pull') && s.reloaded === '1', S(s.log));
  ok('新しい端末：落ちない', !errs.length, errs.join(' | ')); await ctx.close(); }
{ const { ctx, p, errs } = await open('cloud-on.html', LOCAL); const s = await st(p);   // 2. 手元（新しい）と雲（古い）を合わせる
  ok('合わせる：玉鋼は手元 300 ＋ 雲にだけある購入 650 ＝ 950、有償 100 ＋ 650 ＝ 750', s.meta && s.meta.tama === 950 && s.meta.paid === 750, S(s.meta));
  ok('合わせる：成長は累計の大きい方（雲の Lv 10）、初回は和', s.meta && s.meta.lv === 10 && s.meta.first[1] && s.meta.first[3], S(s.meta));
  ok('合わせる：進みは和（1・2・3）', s.prog && s.prog.cleared[1] && s.prog.cleared[2] && s.prog.cleared[3], S(s.prog));
  ok('合わせる：台帳は和', s.iap && s.iap.done.tx1 && s.iap.done.tx2, S(s.iap));
  ok('合わせる：雲にも同じ物が書かれる（950・台帳 2 件）', s.cloudMeta && s.cloudMeta.tama === 950 && s.cloudIap && Object.keys(s.cloudIap.done).length === 2, S(s.cloudMeta));
  ok('合わせる：記録 merge', s.log.some((x) => x.key === 'kz.cloud' && x.how === 'merge'), S(s.log));
  // 合わせた後にもう一度読んでも増えない（同じ物の合わせは変わらない）
  await p.evaluate(() => window.__kzCloud && window.__kzCloud.pull('again')); await sleep(400); const s2 = await st(p);
  ok('合わせ直し：玉鋼は 950 のまま（購入を二重に足さない）', s2.meta && s2.meta.tama === 950 && s2.meta.paid === 750, S(s2.meta));
  ok('合わせる：落ちない', !errs.length, errs.join(' | '));
  // 設定の「iCloud の保存を消す」：雲の値が消え、この端末は雲へ書かない（kz.cloud.optout）。「保存する」で戻すと、また書く
  await p.evaluate(() => window.__kzCloud.clear()); await sleep(200); const c1 = await p.evaluate(() => ({ cloud: localStorage.getItem('mock.cloud'), out: localStorage.getItem('kz.cloud.optout') }));
  await p.evaluate(() => { localStorage.setItem('kazekiri.settings.v1', '{"q":"y"}'); return window.__kzCloud.push(); }); await sleep(200); const c2 = await p.evaluate(() => localStorage.getItem('mock.cloud'));
  ok('保存を消す：雲が消え、その後は書かない（この端末の保存は残る）', c1.cloud == null && c1.out === '1' && c2 == null && (await st(p)).meta.tama === 950, S(c1));
  await p.evaluate(() => window.__kzCloud.resume()); await sleep(200); const c3 = await p.evaluate(() => { try { return JSON.parse(localStorage.getItem('mock.cloud')); } catch (e) { return null; } });
  ok('保存する（戻す）：また雲へ書く', c3 && c3.d && JSON.parse(c3.d['kazekiri.meta.v1']).tama === 950 && !(await p.evaluate(() => localStorage.getItem('kz.cloud.optout'))), S(c3 && c3.t));
  // Apple ID が替わった：この起動の間は書かない
  const n0 = (await st(p)).sets; await p.evaluate(() => { window.__mock.cloudChanged('account'); localStorage.setItem('kazekiri.settings.v1', '{"q":"x"}'); return window.__kzCloud.push(); }); await sleep(200); const s3 = await st(p);
  ok('Apple ID が替わった：雲へ書かない・記録 account', s3.sets === n0 && s3.log.some((x) => x.how === 'account'), `sets ${n0}→${s3.sets}`);
  await ctx.close(); }
{ const { ctx, p, errs } = await open('cloud-off.html', LOCAL); const s = await st(p), hasApi = await p.evaluate(() => !!window.__kzCloud);   // 3. 旗が切
  ok('旗が切：手元は変えない（玉鋼 300）・雲へ書かない', s.meta && s.meta.tama === 300 && s.sets === 0 && !hasApi, S(s.meta));
  ok('旗が切：落ちない', !errs.length, errs.join(' | ')); await ctx.close(); }
await browser.close(); srv.close && srv.close();
console.log(failed ? `\n${failed} 件が通らない` : '\n全部通った'); process.exit(failed ? 1 : 0);
