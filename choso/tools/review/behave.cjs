// 欠陥台帳の「数で確かめられる約束」を、本物の game.js を一コマずつ進めて測る。人の手・目・実機の代わりにはならない。
// tools/heavy.sh node tools/review/behave.cjs [--snap 写し] [--out 置き場]
const L = require('./lib.cjs'), fs = require('fs'), path = require('path');
(async () => {
  const a = L.args(), snap = L.snapshot(a.snap), S = await L.open(snap, 844, 390, '/?test=1&dpr=1'); const ok = await S.p.waitForFunction('window.__g&&__g.ready', { timeout: 200000 }).then(() => 1).catch(() => 0);
  if (!ok) { console.log('ゲームが起動しない\n' + S.log.slice(0, 10).join('\n')); await S.close(); process.exit(1); }
  const T = {}, run = async (n, f, arg) => { try { T[n] = await S.p.evaluate(f, arg); } catch (e) { T[n] = '測れない ' + e.message.slice(0, 300); } console.log(n, JSON.stringify(T[n])); };
  await S.p.evaluate(async () => { const g = __g; g.go(); g.tick = n => { for (let i = 0; i < n; i++) g.step(1 / 60); }; g.tick(60 * 9); });
  await run('回復の杯', () => { const g = __g, P = g.P; P.c = null; P.hp = 30; const f0 = P.flask, h0 = P.hp; g.want('drink'); let t = 0, at = 0, full = 0; for (let i = 0; i < 180; i++) { g.step(1 / 60); t += 1 / 60; if (!at && P.hp > h0) at = t; if (!full && !P.heal && P.flask < f0) full = t; } return { 前: h0, 後: P.hp, 杯: [f0, P.flask], 戻り始め秒: +at.toFixed(2), 戻り終わり秒: +full.toFixed(2) }; });
  await run('杯が空のとき', () => { const g = __g, P = g.P; P.flask = 0; P.c = null; g.want('drink'); g.tick(3); return { 動作: P.cn }; });
  await run('持久切れの前転', () => { const g = __g, P = g.P; P.c = null; P.stm = -10; g.want('roll'); const b = document.body.innerHTML.length; g.step(1 / 60); return { 前転した: P.cn === 'roll' || P.cn === 'back', 札: document.querySelector('.deny') ? 1 : 0 }; });
  // 種類ごとに、設計で最初に出てくる拠点へ行き、目を覚まさせて1秒進める。落ちる種類・出てこない種類を挙げる
  const by = {}; for (const f of fs.readdirSync(snap + '/design/regions').filter(f => f.endsWith('.json'))) for (const s of JSON.parse(fs.readFileSync(snap + '/design/regions/' + f)).sites) for (const e of s.foes ?? []) (by[e.k] ??= []).push([s.id, s.x, s.z]);
  for (const k in by) await run(`敵 ${k}（設計 ${by[k].length} 体）`, async ([k, list]) => { const g = __g, P = g.P; for (const [id, x, z] of list.slice(0, 2)) { P.hp = 1e6; P.dead = 0; P.pos.set(x, 0, z); if (g.W.ready) await g.W.ready(x, z); P.pos.y = g.W.ground(x, z); g.tick(60); const me = g.foes.filter(f => Math.hypot(f.pos.x - x, f.pos.z - z) < 90); if (me.length) return { 拠点: id, 出た数: me.length, その種類が居る: me.some(f => (f.k ?? f.kind) === k), 種類: [...new Set(me.map(f => f.k ?? f.kind ?? f.name ?? '?'))] }; } return '出てこない ' + list.slice(0, 2).map(q => q[0]); }, [k, by[k]]);
  await run('出せない敵', () => __g.lost ? [...__g.lost].map(([k, v]) => `${k}＠${v.at}：${String(v.why).slice(0, 120)}`) : '一覧が公開されていない');
  await run('斬った相手以外は動き続けるか', () => { const g = __g, L = g.foes.filter(f => !f.dead).sort((a, b) => a.pos.distanceTo(g.P.pos) - b.pos.distanceTo(g.P.pos)); if (L.length < 2) return '近くに敵が二体いない'; const [x, y] = L, move = f => { const p = [...f.buf ?? []].join(); g.tick(3); return [...f.buf ?? []].join() !== p; }; const 普段 = [move(x), move(y)]; x.hs = 1; const 当たった方 = move(x); x.hs = 1; return { 普段, 当たった方, 他: move(y) }; });
  await run('死から復帰まで（触れない）', async () => { const g = __g, P = g.P; P.hp = 1; P.c = null; P.hp = 0; P.dead = 1; let t = 0; while (P.dead && t < 8) { g.step(1 / 60); t += 1 / 60; await new Promise(r => setTimeout(r)); } return { 秒: +t.toFixed(2) }; });
  const out = path.resolve(a.out ?? `${L.ROOT}/build/review/${L.stamp()}`); fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(out + '/behave.json', JSON.stringify(T, null, 1)); for (const l of new Set(S.log)) if (!l.includes('GPU')) console.log('  ', l.slice(0, 300)); await S.close(); L.drop(a.keep); process.exit(0);
})();
