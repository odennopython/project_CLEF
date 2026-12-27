// 動きの公平さを検査する。 node tools/check_moves.mjs [--all]   （--all は既存の moves.js も見る）
// 規則は docs/02-design.md の柱2と docs/10-team.md の決定による。破れば終了コード1
import { registerHooks } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
const G = process.env.HONPEN || path.join(path.dirname(fileURLToPath(import.meta.url)), '../game');
registerHooks({ resolve: (s, c, n) => s === 'three' ? { url: pathToFileURL(G + '/vendor/three.module.js').href, shortCircuit: true, format: 'module' } : n(s, c), load: (u, c, n) => u.endsWith('.js') && u.startsWith('file:') ? n(u, { ...c, format: 'module' }) : n(u, c) });
const { MF, STF, COMBOS, PLAYER_EXTRA } = await import(pathToFileURL(G + '/js/moves_foes.js').href); await import(pathToFileURL(G + '/js/moves_life.js').href);
const R = {
  WIND: .80,     // 初手：技の始まりから最初の判定まで（予告 pre を含む）
  FOLLOW: .50,   // 続き技と二段目：前の判定が終わってから次の判定まで
  AIM: .20,      // 追尾の終わりから判定まで
  WMAX: 1.70,    // 溜めの上限。長い溜めで惑わせない
  FREEZE: .40,   // 溜めの途中で止まって見える時間の上限
  SAME: .30,     // これより近い溜めの形なら同じ技に見える
  SAMET: .12,    // 同じに見える技どうしの、判定までの時間差の上限
  WIDTH: .36,    // 判定の長さ。前転の無敵(.40)で抜けられること
  REC: .75, RECB: 1.0,  // 隙：続きの無い技の、最後の判定から動けるまで。威力36以上は RECB
  POP: .06,      // 終わりの姿勢と構えの差
  DMG: 60, TELL: .5 };
const err = [], warn = [], rows = []; const fail = (c, s) => err.push(`${c}: ${s}`);
const dist = (a, b) => { let m = 0; for (let i = 0; i < a.length; i++) m += (a[i] - b[i]) ** 2; return Math.sqrt(m); };
const events = c => { const e = []; for (const h of [c.hit, c.hit2]) if (h) e.push({ s: h[0], e: h[1], d: h[2], k: 'hit' }); if (c.boom) e.push({ s: c.boom[0], e: c.boom[0], d: c.boom[3], k: 'boom' }); if (c.ring) e.push({ s: c.ring[0], e: c.ring[0], d: c.ring[3], k: 'ring' }); if (c.cast) e.push({ s: c.cast[0], e: c.cast[0], d: 0, k: 'cast', tell: c.cast[2] }); if (c.shoot) e.push({ s: c.shoot[0], e: c.shoot[0], d: 0, k: 'shoot' }); return e.sort((a, b) => a.s - b.s); };
const apex = c => { const s = events(c)[0].s; let r = c.ks[0]; for (const k of c.ks) if (k.t <= s - .05) r = k; return r.p; };
// 綱の先の桶：技ぜんたいの長さでなく、立っている一点の傍を桶が通っている秒
const { along } = await import(pathToFileURL(G + '/js/haha.js').href);
const dwell = (c, h) => { let m = 0; for (let a = -3; a < 3.1; a += .3) for (let r = .8; r < 5; r += .3) { let t = 0; for (let s = h[0]; s < h[1]; s += 1 / 120) { const [z, q, y] = along(c.bk, s); if (y < 1.9 && Math.hypot(Math.sin(z) * q - Math.sin(a) * r, Math.cos(z) * q - Math.cos(a) * r) < .34 + (c.rad ?? .13)) t += 1 / 120; } m = Math.max(m, t); } return m; };
function clipRules(n, c, st, lastInCombo, bad = fail) {
  const ev = events(c); if (!ev.length) return; const f = ev[0], pre = c.pre ?? 0, W = f.s + pre, need = c.follow ? R.FOLLOW : R.WIND;
  if (W < need - 1e-6) bad(n, `溜め ${W.toFixed(2)}s < ${need}s`); if (W > R.WMAX) bad(n, `溜め ${W.toFixed(2)}s が長すぎる（> ${R.WMAX}s）`);
  if (c.track !== undefined && f.s - c.track < R.AIM - 1e-6) bad(n, `追尾の終わりから判定まで ${(f.s - c.track).toFixed(2)}s < ${R.AIM}s`); if (c.track === undefined) bad(n, '追尾の終わりが書かれていない');
  if (c.hit2) { if (c.hit2[0] - c.hit[1] < R.FOLLOW - 1e-6) bad(n, `二段目まで ${(c.hit2[0] - c.hit[1]).toFixed(2)}s < ${R.FOLLOW}s`); if (c.track2 && c.hit2[0] - c.track2[1] < R.AIM - 1e-6) bad(n, `二段目の追尾の終わりから判定まで ${(c.hit2[0] - c.track2[1]).toFixed(2)}s`); if (c.track2 && c.track2[0] < c.hit[1]) bad(n, '一段目の判定中に追尾している'); }
  for (const h of [c.hit, c.hit2]) if (h) { const w = c.bk ? dwell(c, h) : h[1] - h[0]; if (w > R.WIDTH + 1e-6) bad(n, `判定 ${w.toFixed(2)}s は前転で抜けられない`); if (h[2] > R.DMG) bad(n, `一撃 ${h[2]} は重すぎる`); }
  if (c.cast && !(c.cast[2] >= R.TELL)) bad(n, `術の予告 ${c.cast[2]}s < ${R.TELL}s`);
  if (c.beam && c.beam[1] - c.beam[0] < 1.5) bad(n, '光の一巡が速すぎる');
  for (let i = 1; i < c.ks.length; i++) { const a = c.ks[i - 1], b = c.ks[i]; if (b.t <= f.s && b.t - a.t > R.FREEZE && dist(a.p, b.p) < .015) bad(n, `溜めの途中で ${(b.t - a.t).toFixed(2)}s 止まる`); }
  const last = Math.max(...ev.map(e => e.e), c.beam?.[1] ?? 0), rec = c.len - last, big = Math.max(...ev.map(e => e.d ?? 0)) >= 36; if (lastInCombo && !c.hold && rec < (big ? R.RECB : R.REC) - 1e-6) bad(n, `隙 ${rec.toFixed(2)}s < ${big ? R.RECB : R.REC}s`);
  if (st && !c.hold) { const d = dist(c.ks[c.ks.length - 1].p, st); if (d > R.POP && !(/^(sb|hk)_/.test(n) && dist(c.ks[c.ks.length - 1].p, STF[/^sb/.test(n) ? 'sao2' : 'ho2']) <= R.POP) /* サオの後半は、短い二本の構えへ戻る */) bad(n, `終わりの姿勢が構えと ${d.toFixed(2)} ずれる`); }
  for (let i = 1; i < c.ks.length; i++) if (c.ks[i].t <= c.ks[i - 1].t) bad(n, `時刻が戻る ${c.ks[i].t}`);
  if (c.chain !== undefined && c.chain < last) bad(n, 'つなぎが判定より早い');
  rows.push({ 技: n, 溜め: +W.toFixed(2), 追尾差: c.track === undefined ? '' : +(f.s - c.track).toFixed(2), 判定: c.hit ? `${c.hit[0]}-${c.hit[1]}` : f.k + '@' + f.s, 二段: c.hit2 ? `${c.hit2[0]}-${c.hit2[1]}` : '', 威力: ev.map(e => e.d).filter(Boolean).join('/'), 隙: c.hold ? '' : +rec.toFixed(2) });
}
for (const [kind, L] of Object.entries(COMBOS)) {
  const ends = new Set(L.map(o => o.c[o.c.length - 1])), all = [...new Set(L.flatMap(o => o.c))]; if (kind === 'diver') { all.push('d_rise'); ends.add('d_rise'); }
  for (const n of all) if (!MF[n]) fail(kind, `技 ${n} が無い`); else { clipRules(n, MF[n], MF[n].st ?? STF[kind], ends.has(n)); if (MF[n].hit && !'hvtb'.includes(MF[n].dir ?? '?') || MF[n].hit2 && !MF[n].dir2) fail(kind, `技 ${n} に刃の向き（h v t b）が無い`); }
  for (const o0 of L) { const o = { ...o0, c: o0.c.filter(n => events(MF[n]).length) }; if (!o.c.length) continue; /* 当たりの無い間（耳を向ける等）は、続き技の数に入れない */ if (o.c.length > 3) fail(kind, `連続技が長い ${o.c}`); if (MF[o.c[0]].follow) fail(kind, `続き技 ${o.c[0]} が初手に来る`); for (let i = 1; i < o.c.length; i++) { const a = MF[o.c[i - 1]], b = MF[o.c[i]]; if (a.chain === undefined) { fail(kind, `${o.c[i - 1]} に chain が無い`); continue; } const e = events(a), g = a.chain + events(b)[0].s - Math.max(...e.map(x => x.e)); if (g < R.FOLLOW) fail(kind, `${o.c[i - 1]}→${o.c[i]} の間 ${g.toFixed(2)}s`); } if (!(o.far > o.near)) fail(kind, `間合いが逆 ${o.c}`); }
  // 同じに見える溜めで、出る時刻だけ違う技を禁じる
  //   ただし、初手が決まれば続きが一通りに決まる種類（漁師の父の三打）では、続き技は比べない。何が来るかは順番で分かる
  const op = L.map(o => o.c[0]), fixed = new Set(op).size === op.length && L.some(o => o.c.length > 2 && o.ok); const at = all.filter(n => MF[n] && events(MF[n]).length && !(fixed && MF[n].follow)); for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) { const A = MF[at[i]], B = MF[at[j]], q = dist(apex(A), apex(B)) + (A.bk && B.bk ? (([a, r, h], [b, s, g]) => .5 * Math.hypot(Math.sin(a) * r - Math.sin(b) * s, Math.cos(a) * r - Math.cos(b) * s, h - g))(along(A.bk, events(A)[0].s - .1), along(B.bk, events(B)[0].s - .1)) : 0), t = Math.abs(events(A)[0].s - events(B)[0].s); if (q < R.SAME && t > R.SAMET) fail(kind, `${at[i]} と ${at[j]} は溜めが見分けられない（形の差 ${q.toFixed(2)}、時間差 ${t.toFixed(2)}s）`); }
}
// 主人公の受け
{ const { guard, parry, guardhit, guardbreak } = PLAYER_EXTRA; if (guard.on > .12) fail('guard', '構えるのが遅い'); const w = parry.parry[1] - parry.parry[0]; if (parry.parry[0] > .08) fail('parry', '弾きの始まりが遅い（触れてから出るまでの遅れを足すと間に合わない）'); if (w < .14 || w > .22) fail('parry', `弾きの幅 ${w.toFixed(2)}s は .14〜.22 の外`); if (parry.free - parry.parry[1] < .2) fail('parry', '空振りの隙が無い（連打で済む）'); if (guardhit.free > R.FOLLOW) fail('guardhit', '受けた後、次の判定までに動けない'); if (guardbreak.free < .8) fail('guardbreak', '割られた代償が軽い'); }
if (process.argv.includes('--all')) { const { M, ST } = await import(pathToFileURL(G + '/js/moves.js').href); for (const n of Object.keys(M)) if (/^(s|b)_/.test(n)) { M[n].follow ??= n === 'b_back'; clipRules('既存 ' + n, M[n], null, !M[n].chain, (c, s) => warn.push(`${c}: ${s}`)); } }
// 行の途中の // が、後ろの命令を飲み込んでいないか（二度起きた事故：check_fight.mjs と foes.js の space）
{ const fs = await import('node:fs'), root = process.env.HONPEN ? G : G + '/..'; for (const f of [(process.env.HONPEN ? '' : 'game/') + 'js/foes.js', (process.env.HONPEN ? '' : 'game/') + 'js/jobs.js', (process.env.HONPEN ? '' : 'game/') + 'js/chichi.js', (process.env.HONPEN ? '' : 'game/') + 'js/haha.js', (process.env.HONPEN ? '' : 'game/') + 'js/high.js', (process.env.HONPEN ? '' : 'game/') + 'js/people.js', 'tools/check_haha.mjs', 'tools/check_high.mjs', 'tools/check_deai.mjs', 'tools/check_kemono.mjs', (process.env.HONPEN ? '' : 'game/') + 'js/rule.js', (process.env.HONPEN ? '' : 'game/') + 'js/doors.js', (process.env.HONPEN ? '' : 'game/') + 'js/feet.js', (process.env.HONPEN ? '' : 'game/') + 'js/moves_foes.js', (process.env.HONPEN ? '' : 'game/') + 'js/moves_life.js', 'tools/check_fight.mjs', 'tools/check_motion.mjs', 'tools/check_water.mjs', 'tools/check_jobs.mjs', 'tools/check_chichi.mjs', 'tools/foe_rig.mjs']) fs.readFileSync((process.env.HONPEN && f.startsWith('tools') ? path.join(path.dirname(fileURLToPath(import.meta.url)), '..') : root) + '/' + f, 'utf8').split('\n').forEach((l, i) => { const q = l.replace(/https?:\/\//g, '').replace(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`/g, "''").replace(/\/(?:[^\/\\\s*]|\\.)[^\/\n]*\/[gimsuy]*(?=[.,;) ])/g, 'R'), k = q.indexOf('//'); if (k > 0 && /;\s*(const|let|if|for|return|while)\b|\breturn \[|=>\s*\{.*;/.test(q.slice(k))) fail(`${f}:${i + 1}`, `行の途中の注釈が命令を飲み込んでいる： ${q.slice(k, k + 70)}`); }); }
console.table(rows); for (const w of warn) console.log('注意', w); for (const e of err) console.log('違反', e);
console.log(err.length ? `違反 ${err.length} 件` : `合格 ${rows.length} 技`); process.exit(err.length ? 1 : 0);
