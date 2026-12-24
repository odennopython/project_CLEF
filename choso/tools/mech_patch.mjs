// 仕掛け（game/js/mech.js）を本体へつなぐ差分。world.js は描画・配信班、game.js はディレクターの持ち場なので、本体には当てず、写しにだけ当てる。
//   node tools/mech_patch.mjs <game の写し>     写しへ当てる
//   node tools/mech_patch.mjs --show            差分を見せる（そのまま貼れる）
//   node tools/mech_patch.mjs --check           本体に入っているかを調べる
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
export const EDITS = {
  'js/world.js': [
    ['世界の側が形を持つ四つだけを受け持ち、残りは mech.js に任せる（NaN の元を断つ）', `  _mech(s, d) {\n`, `  _mech(s, d) {\n    if (d.type !== 'floatship' && !(d.y_low !== undefined && d.w > 0 && d.l > 0 && /^(lift|sluice|floodroom)$/.test(d.type))) return; // 残りは mech.js\n`],
    ['水位：丸い溜まりと、外の水より低い「空気の間」', `for (const M of this.rooms) { const X = x - M.x, Z = z - M.z; if (Math.abs(X * M.c - Z * M.s) < M.w && Math.abs(X * M.s + Z * M.c) < M.l && M.y > y) y = M.y; } return y; }`, `let air; for (const M of this.rooms) { if (M.off) continue; const X = x - M.x, Z = z - M.z; if (!(M.r ? X * X + Z * Z < M.r * M.r : Math.abs(X * M.c - Z * M.s) < M.w && Math.abs(X * M.s + Z * M.c) < M.l)) continue; if (M.air) air = M.y; else if (M.y > y) y = M.y; } return air ?? y; }`],
    ['視線：霧・影・黙った足音は、敵の目から主人公への線だけを遮る（カメラの線は、blind の側で通す）', `    this.rayDyn = 0;\n`, `    this.rayDyn = 0; if (this.blind?.(a, b)) return 0;\n`],
    ['差分が入っている印', `this.dyn = [];\n`, `this.dyn = []; this.mechV = 1;\n`]
  ],
  'js/game.js': [
    ['mech.js の登録', `if (ARMS) { const a = await get('./arms.js');`, `const mc = await get('./mech.js'); if (mc) try { await mc.register(ctx); EXT.mech = mc; const u = EXT.update, k = EXT.clear, ng = e => { console.error('仕掛けを止めた', e); EXT.mech = null; }; EXT.update = (dt, x) => { u?.(dt, x); if (EXT.mech) try { mc.update(dt, x); } catch (e) { ng(e); } }; EXT.clear = x => { k?.(x); if (EXT.mech) try { mc.clear(x); } catch (e) { ng(e); } }; } catch (e) { console.warn('仕掛け', e); } if (ARMS) { const a = await get('./arms.js');`],
    ['触れる物の札', `  for (const g of W.gates ?? []) if (!g.done && q(g.x, g.z, 3.2)) return useGate(g);\n`, `  { const m = EXT.mech?.prompt(); if (m) return m; }\n  for (const g of W.gates ?? []) if (!g.done && q(g.x, g.z, 3.2)) return useGate(g);\n`],
    ['潮だけを動かす・仕掛けの傷・上限の体力', `level: s => 1 + ((s?.level ?? 1) - 1) * .28,`, `level: s => 1 + ((s?.level ?? 1) - 1) * .28, turnTide: () => { if (T - (toll.t ?? -9) < 6) return 0; toll.t = T; S.tide = S.tide ? 0 : 1; EXT.arms?.tideTurned(); W.tideTo = S.tide ? HIGH : LOW; save(); return 1; }, envFoe: (f, dm, ps, at) => { const h = P.hs, k = shake; hurtFoe(f, dm, ps, at, 0); P.hs = h; shake = k; },`],
    ['戻らない仕掛けの保存', `get soul() { return S.soul; } }`, `get soul() { return S.soul; }, get mech() { return S.mech ??= {}; }, get got() { return S.got; }, get keys() { return S.keys; }, save }`],
    ['試験の口', `const g = window.__g = { lost,`, `const g = window.__g = { get mech() { return EXT.mech; }, ctx, lost,`]
  ]
};
// 部屋の位置を使う仕掛け（光の筋・組の床・霧の棚）のために、世界の索引へ部屋の点だけを残す（描画・配信班の tools/pack_world.py）
export const PACK = ["e['mech']=list(s.get('mech',[])); sites.append(e)", "e['mech']=list(s.get('mech',[])); sites.append(e)\n        if any(m.get('type') in ('beam','fogdam') or m.get('pair') for m in e['mech']): e['spaces']=[dict(id=q.get('id'),x=q['x'],z=q['z']) for q in s.get('spaces',[]) if 'x' in q]"];
export function addSpaces(game) { const f = game + '/assets/world/index.json', I = JSON.parse(fs.readFileSync(f, 'utf8')), D = path.join(game, '../design/regions'), by = new Map(); for (const n of fs.readdirSync(D)) if (n.endsWith('.json')) for (const s of JSON.parse(fs.readFileSync(path.join(D, n), 'utf8')).sites) by.set(s.id, s); let n = 0; for (const e of I.sites) if (e.mech?.some(m => m.type === 'beam' || m.type === 'fogdam' || m.pair)) { e.spaces = (by.get(e.id)?.spaces ?? []).map(q => ({ id: q.id, x: q.x, z: q.z })); n++; } fs.writeFileSync(f, JSON.stringify(I)); return n; }
export function patch(src, file) { const log = []; for (const [why, a, b] of EDITS[file] ?? []) { if (src.includes(b)) { log.push(['済', why]); continue; } const n = src.split(a).length - 1; if (n !== 1) { log.push([`当たらない（${n} か所）`, why]); continue; } src = src.replace(a, () => b); log.push(['当てた', why]); } return { src, log, ok: !log.some(l => /当たらない/.test(l[0])) }; }
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const real = path.join(path.dirname(fileURLToPath(import.meta.url)), '../game'), a = process.argv[2];
  if (a === '--show') { for (const f in EDITS) { console.log('=== game/' + f); for (const [why, x, y] of EDITS[f]) console.log(`# ${why}\n- ${x.trim()}\n+ ${y.trim()}\n`); } console.log(`=== tools/pack_world.py\n# 部屋の点を索引に残す（回した後、世界を詰め直す）\n- ${PACK[0]}\n+ ${PACK[1]}`); }
  else if (a === '--check') { let bad = 0; for (const f in EDITS) for (const [r, why] of patch(fs.readFileSync(path.join(real, f), 'utf8'), f).log) { if (r !== '済') bad = 1; console.log(f, r === '済' ? '入っている' : r === '当てた' ? '入っていない' : r, why); } process.exit(bad); }
  else if (a && path.resolve(a) !== path.resolve(real)) { let bad = 0; for (const f in EDITS) { const p = path.join(a, f), r = patch(fs.readFileSync(p, 'utf8'), f); fs.writeFileSync(p, r.src); if (!r.ok) bad = 1; for (const l of r.log) console.log(f, ...l); } console.log('索引に部屋の点を足した拠点', addSpaces(a)); process.exit(bad); }
  else { console.error('写しの場所を渡す。本体には当てない'); process.exit(2); }
}
