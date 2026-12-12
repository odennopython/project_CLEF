// 購入の口（prototype/slice2/js/iap.js）と保存の控え（web-native/kz-save.js）を、真似た StoreKit（lib/mock-native.js）で確かめる（docs/114 §6）。
//   node scripts/copy-web.mjs && node scripts/iap-check.mjs
// 本物の StoreKit・App Store の通信は確かめられない（Xcode とサンドボックスの端末が要る）。ここで見るのは JS の側の順序と守り：
//   付与は 1 回だけ／finish は付与と記録の後／取り消し・失敗・通信切れ・承認待ち／落ちて finish が届かなかった時の再配達／成長の口がまだ無い時は finish しない／
//   二度押し／Web では何もしない／保存が消えた時に控えから戻る
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { serve } from './lib/serve.mjs';

const require = createRequire(import.meta.url);
const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(APP, 'www');
if (!fs.existsSync(path.join(WWW, 'js', 'iap.js'))) { console.error('www/ が無い：先に node scripts/copy-web.mjs'); process.exit(1); }
const MOCK = fs.readFileSync(path.join(APP, 'scripts', 'lib', 'mock-native.js'), 'utf8');
const PAGE = '<!doctype html><meta charset="utf-8"><script src="native/kz-save.js"></script><script src="js/core.js"></script><script src="js/savekeep.js"></script><script src="js/iap.js"></script>';   // savekeep.js：台帳の鍵ごとの控え（docs/157。index.html と同じ順）
const srv = await serve(WWW, { '/iap-test.html': PAGE });
const { chromium } = require('playwright');
const browser = await chromium.launch();
const results = []; let failed = 0;
const ok = (name, cond, info) => { results.push((cond ? 'OK   ' : 'NG   ') + name + (info ? '  ' + info : '')); if (!cond) failed++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fresh(cfg, { native = true } = {}) {
  const ctx = await browser.newContext();
  const ext = [];
  await ctx.route('**/*', (r) => { const u = r.request().url(); if (u.startsWith(srv.origin) || u.startsWith('data:')) return r.continue(); ext.push(u); return r.abort(); });
  await ctx.addInitScript(`if(!sessionStorage.getItem('cfgset')){localStorage.setItem('mock.cfg', ${JSON.stringify(JSON.stringify(cfg || {}))});sessionStorage.setItem('cfgset','1')}`);
  if (native) await ctx.addInitScript(MOCK);
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(srv.origin + '/iap-test.html');
  await p.waitForFunction(() => window.RIDE && window.RIDE.iap && window.RIDE.iap.state !== 'init', null, { timeout: 10000 });
  return { ctx, p, errs, ext };
}
const log = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('mock.log') || '[]'));
const adds = async (p) => (await log(p)).filter((x) => x.k === 'add');
const buy = (p, id) => p.evaluate((id) => window.RIDE.iap.purchase(id), id);
const ledger = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('kazekiri.iap.v1') || 'null'));

// 0. Web（Capacitor が無い）：何もしない
{ const { ctx, p, ext } = await fresh({}, { native: false });
  const r = await p.evaluate(() => ({ native: window.RIDE.iap.native, route: window.RIDE.iap.route('tama_s'), st: window.RIDE.iap.state }));
  ok('Web：口だけ（native=false、route は null＝meta.js は「準備中」のまま）', !r.native && r.route === null && r.st === 'web');
  ok('Web：外への通信なし', ext.length === 0, ext.join(' ')); await ctx.close(); }

// 1. 成功：付与 1 回、finish は付与の後、台帳に載る、値段は App Store の物
{ const { ctx, p, errs, ext } = await fresh({ purchase: 'success' });
  const pr = await p.evaluate(() => window.RIDE.iap.products());
  ok('品の一覧と値段（StoreKit の表示値）', pr.length === 5 && pr[1].price === '¥800' && pr[1].tama === 650 && pr[4].packId === 'cont_1' && pr[4].cont === 1 && pr[4].price === '¥160', JSON.stringify([pr[1], pr[4]]));
  const ev = p.evaluate(() => new Promise((r) => window.RIDE.bus.on('iap:granted', r)));
  const r = await buy(p, 'tama_m'); const g = await ev;
  const L = await log(p), ai = L.findIndex((x) => x.k === 'add'), fi = L.findIndex((x) => x.k === 'finish');
  ok('成功：ok と玉鋼の量', r.ok === true && r.tama === 650 && r.packId === 'tama_m', JSON.stringify(r));
  ok('成功：R.meta.add("tama", 650, "iap") が 1 回', (await adds(p)).length === 1 && L[ai].kind === 'tama' && L[ai].n === 650 && L[ai].why === 'iap');
  ok('成功：finish は付与の後', ai >= 0 && fi > ai, JSON.stringify(L.map((x) => x.k)));
  ok('成功：台帳に取引 ID', !!(await ledger(p)).done[r.txid]);
  ok('成功：iap:granted（購入の画面の中＝late:false）', g.tama === 650 && g.late === false);
  await sleep(50); ok('成功：StoreKit に未完了が残らない', (await p.evaluate(() => window.__mock.unfinished())).length === 0);
  ok('成功：控え（Preferences）にも台帳が入る', await p.evaluate(() => { const v = JSON.parse(localStorage.getItem('mock.prefs') || '{}')['kz.save.v1']; return !!v && JSON.parse(v).d['kazekiri.iap.v1'] != null; }));
  ok('成功：例外なし・外への通信なし', errs.length === 0 && ext.length === 0, errs.concat(ext).join(' '));
  // 二度押し
  const two = await p.evaluate(() => Promise.all([window.RIDE.iap.purchase('tama_s'), window.RIDE.iap.purchase('tama_s')]));
  ok('二度押し：2 回目は busy、付与は合わせて 2 回', two[0].ok === true && two[1].reason === 'busy' && (await adds(p)).length === 2, JSON.stringify(two.map((x) => x.reason || x.ok)));
  const un = await buy(p, 'nope'); ok('表に無い品：unknown_pack', un.reason === 'unknown_pack');
  await ctx.close(); }



// 1c. 購入の約束が解けない：保険のタイマーで pending として返し、次の購入が busy にならない
{ const { ctx, p } = await fresh({ purchase: 'hang' });
  const r = await p.evaluate(() => Promise.race([window.RIDE.iap.purchase('tama_s'), new Promise((r) => setTimeout(() => r({ timeout: true }), 6000))]));
  ok('約束が解けない：保険で pending（付与なし）', r.reason === 'pending' && !r.timeout && (await adds(p)).length === 0, JSON.stringify(r));
  await p.evaluate(() => { const c = JSON.parse(localStorage.getItem('mock.cfg') || '{}'); c.purchase = 'success'; localStorage.setItem('mock.cfg', JSON.stringify(c)); });
  const r2 = await buy(p, 'tama_s'); ok('約束が解けない：その後の購入は busy にならない', r2.ok === true, JSON.stringify(r2));
  await ctx.close(); }
// 1b. 続きの品（cont_1）：玉鋼は足さず、R.cont.add(1, 'iap') が 1 回、finish は付与の後
{ const { ctx, p } = await fresh({ purchase: 'success' });
  await p.evaluate(() => window.RIDE.iap.products());
  const r = await buy(p, 'cont_1'); const L = await log(p), A = L.filter((x) => x.k === 'add'), ai = L.findIndex((x) => x.k === 'add'), fi = L.findIndex((x) => x.k === 'finish');
  ok('続きの品：ok・n=1・玉鋼 0', r.ok === true && r.n === 1 && r.tama === 0 && r.packId === 'cont_1', JSON.stringify(r));
  ok('続きの品：R.cont.add(1, "iap") が 1 回、玉鋼の付与なし', A.length === 1 && A[0].kind === 'cont' && A[0].n === 1 && A[0].why === 'iap', JSON.stringify(A));
  ok('続きの品：finish は付与の後', ai >= 0 && fi > ai);
  await ctx.close(); }
// 2. 取り消し・失敗・通信切れ
{ const { ctx, p } = await fresh({ purchase: 'cancel' });
  const r = await buy(p, 'tama_s'); ok('取り消し：cancelled、付与なし、finish なし', r.ok === false && r.reason === 'cancelled' && (await adds(p)).length === 0 && !(await log(p)).some((x) => x.k === 'finish'), JSON.stringify(r));
  await p.evaluate(() => localStorage.setItem('mock.cfg', JSON.stringify({ purchase: 'error' })));
  const e = await buy(p, 'tama_s'); ok('失敗（StoreKit の例外）：failed と和文の案内', e.reason === 'failed' && /購入できませんでした/.test(e.message), JSON.stringify(e));
  await ctx.setOffline(true);
  const o = await buy(p, 'tama_s'); ok('通信切れの購入：offline', o.reason === 'offline', JSON.stringify(o));
  await ctx.close(); }
{ const { ctx, p } = await fresh({ loadFail: true });
  await ctx.setOffline(true);
  const r = await buy(p, 'tama_s'); ok('通信切れで品が読めない：offline', r.reason === 'offline', JSON.stringify(r));
  await ctx.setOffline(false); await p.evaluate(() => localStorage.setItem('mock.cfg', '{}'));
  const r2 = await buy(p, 'tama_s'); ok('つながった後は買える', r2.ok === true, JSON.stringify(r2));
  await ctx.close(); }

// 3. 承認待ち（承認と保留・追加の認証）→ 後から届く
{ const { ctx, p } = await fresh({ purchase: 'pending' });
  const r = await buy(p, 'tama_l'); ok('承認待ち：pending（付与なし）', r.reason === 'pending' && (await adds(p)).length === 0, JSON.stringify(r));
  const ev = p.evaluate(() => new Promise((res) => window.RIDE.bus.on('iap:granted', res)));
  await p.evaluate(() => window.__mock.approveDeferred()); const g = await ev;
  ok('承認された後：付与 1 回（late:true）と finish', g.tama === 1400 && g.late === true && (await adds(p)).length === 1 && (await log(p)).some((x) => x.k === 'finish'));
  await ctx.close(); }

// 4. 付与の後、finish が届く前に落ちた → 次の起動で StoreKit がもう一度届ける → 台帳で弾いて finish だけ
{ const { ctx, p } = await fresh({ purchase: 'success', dropFinish: true });
  const r = await buy(p, 'tama_m'); ok('落ちる前：付与 1 回', r.ok && (await adds(p)).length === 1);
  ok('落ちる前：StoreKit に未完了が 1 つ残る', (await p.evaluate(() => window.__mock.unfinished())).length === 1);
  await p.evaluate(() => localStorage.setItem('mock.cfg', JSON.stringify({ purchase: 'success' })));
  await p.reload(); await p.waitForFunction(() => window.RIDE.iap.state === 'ready'); await sleep(300);
  ok('次の起動：付与は増えない（合わせて 1 回）', (await adds(p)).length === 1);
  ok('次の起動：finish されて未完了が消える', (await p.evaluate(() => window.__mock.unfinished())).length === 0);
  await ctx.close(); }

// 5. 成長の口（R.meta）がまだ無い → 付与も finish もしない → 口が来たら付与して finish
{ const { ctx, p } = await fresh({ purchase: 'success', meta: 'none' });
  await p.evaluate(() => { const a = JSON.parse(localStorage.getItem('mock.sk') || '[]'); a.push({ id: '2999999999', p: 'kazekiri.tama.s' }); localStorage.setItem('mock.sk', JSON.stringify(a)); });   // 前の起動で買って、届く前に落ちた取引
  await p.evaluate(() => localStorage.setItem('mock.cfg', JSON.stringify({ meta: 'late' })));
  await p.reload(); await p.waitForFunction(() => window.RIDE.iap.state === 'ready');
  await sleep(300); const before = (await log(p)).some((x) => x.k === 'finish');
  ok('R.meta が無い間：finish しない', !before && (await adds(p)).length === 0);
  await sleep(1500);
  ok('R.meta が来た後：付与 1 回と finish（起動時に届いた取引）', (await adds(p)).length === 1 && (await log(p)).some((x) => x.k === 'finish' && x.id === '2999999999'));
  await ctx.close(); }

// 6. 保存の控え：localStorage が消えても、Preferences の控えから戻る
{ const { ctx, p } = await fresh({});
  await p.evaluate(() => { localStorage.setItem('kazekiri.progress.v1', '{"v":1,"cleared":{"1":1}}'); localStorage.setItem('kazekiri.meta.v1', '{"tama":777}'); });
  await p.evaluate(() => window.__kzSave.flush());
  await p.evaluate(() => { Object.keys(localStorage).filter((k) => /^kazekiri\./.test(k)).forEach((k) => localStorage.removeItem(k)); sessionStorage.removeItem('kz.save.restored'); });
  await p.reload(); await sleep(800); await p.waitForFunction(() => window.RIDE && window.RIDE.iap);
  const back = await p.evaluate(() => [localStorage.getItem('kazekiri.progress.v1'), localStorage.getItem('kazekiri.meta.v1')]);
  ok('控えから戻る（進み・成長）', back[0] === '{"v":1,"cleared":{"1":1}}' && back[1] === '{"tama":777}', JSON.stringify(back));
  await ctx.close(); }

// 7. 保存の控え（QA Q5、docs/155）：読めない鍵だけを控えから戻す。壊れた値で控えを上書きしない。保存に無い鍵（消した物）は戻さない
{ const { ctx, p } = await fresh({});
  await p.evaluate(() => { localStorage.setItem('kazekiri.progress.v1', '{"v":1,"cleared":{"1":1,"2":1}}'); localStorage.setItem('kazekiri.meta.v1', '{"tama":555}'); localStorage.setItem('kazekiri.swords.v1', '{"v":1,"eq":"x"}'); });
  await p.evaluate(() => window.__kzSave.flush());
  await p.evaluate(() => { localStorage.setItem('kazekiri.meta.v1', '{"tama":55'); localStorage.removeItem('kazekiri.swords.v1'); });   // 成長を壊し、刀を消す
  await p.evaluate(() => window.__kzSave.flush());   // 壊れたまま控えを書く（壊れた値は控えに入らないこと）
  const bk = await p.evaluate(() => JSON.parse(JSON.parse(localStorage.getItem('mock.prefs') || '{}')['kz.save.v1']).d);
  ok('控え：壊れた値で上書きしない（前の読める値が残る）', bk['kazekiri.meta.v1'] === '{"tama":555}', JSON.stringify(bk['kazekiri.meta.v1']));
  await p.evaluate(() => sessionStorage.removeItem('kz.save.restored'));
  await p.reload(); await sleep(800); await p.waitForFunction(() => window.RIDE && window.RIDE.iap);
  const back = await p.evaluate(() => [localStorage.getItem('kazekiri.progress.v1'), localStorage.getItem('kazekiri.meta.v1'), localStorage.getItem('kazekiri.swords.v1'), localStorage.getItem('kazekiri.recover.log')]);
  ok('読めない鍵だけ戻る（成長）・読める鍵はそのまま（進み）・消した鍵は戻さない（刀）・記録が残る', back[0] === '{"v":1,"cleared":{"1":1,"2":1}}' && back[1] === '{"tama":555}' && back[2] === null && /"how":"keys"/.test(back[3] || ''), JSON.stringify(back));
  await ctx.close(); }

// 8. 購入の台帳が壊れた（docs/157）：finish の前に落ちた取引がもう一度届いても、控えから戻した台帳で弾いて二重に付与しない。
//    2 回目：遊びの中の控え（.ok）も消す → アプリの控え（kz-save.js。閉じる時に、読めない鍵には前の読める値を残して書く）から台帳の鍵だけ戻る
for (const withBk of [true, false]) { const { ctx, p } = await fresh({ purchase: 'success', dropFinish: true });
  const r = await buy(p, 'tama_m'); const okBk = await p.evaluate(() => !!localStorage.getItem('kazekiri.iap.v1.ok'));
  await p.evaluate((withBk) => { localStorage.setItem('kazekiri.iap.v1', '{"v":1,"done":{"'); if (!withBk) localStorage.removeItem('kazekiri.iap.v1.ok'); localStorage.setItem('mock.prefs', '{}');   // 台帳を壊す（アプリの控え＝Preferences も空にして、遊びの中の控えだけで守れるかを見る）
    localStorage.setItem('mock.cfg', JSON.stringify({ purchase: 'success' })); }, withBk);
  await p.reload(); await p.waitForFunction(() => window.RIDE.iap.state === 'ready'); await sleep(400);
  const n = (await adds(p)).length, L = await ledger(p), rl = await p.evaluate(() => localStorage.getItem('kazekiri.recover.log') || '');
  if (withBk) { ok('台帳が壊れても：控え（.ok）が付与の時に書かれている', r.ok && okBk);
    ok('台帳が壊れても：もう一度届いた取引を二重に付与しない（合わせて 1 回）・台帳に戻る・記録 ok', n === 1 && !!(L && L.done && L.done[r.txid]) && /kazekiri\.iap\.v1","how":"ok"/.test(rl), JSON.stringify({ n, rl: rl.slice(0, 160) }));
    ok('台帳が壊れても：finish されて未完了が消える', (await p.evaluate(() => window.__mock.unfinished())).length === 0); }
  else ok('遊びの中の控え（.ok）も無い時：アプリの控え（kz-save、閉じる時に読める値だけ書く）から台帳の鍵だけ戻り、二重に付与しない・記録 keys', n === 1 && !!(L && L.done && L.done[r.txid]) && /"how":"keys"/.test(rl), JSON.stringify({ n, rl: rl.slice(0, 160) }));
  await ctx.close(); }

await browser.close(); await srv.close();
console.log(results.join('\n'));
console.log(failed ? `\n${failed} 件が通らない` : `\n全部通った（${results.length} 件）`);
process.exit(failed ? 1 : 0);
