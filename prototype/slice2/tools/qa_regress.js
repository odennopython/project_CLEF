// qa_regress.js（QA、docs/149）：見つかった不具合が戻っていないかを、統合のたびに回す。1 件 1 行で PASS／FAIL と数を出す。
//   node tools/qa_regress.js [件,件…]       件の名は下の CHECKS の鍵（省けば全部）。KZ_SHELL=1 で殻を通す（統括は両方回す）
//   出力：標準出力に表、$QA_OUT（既定 shots/qa/regress_<shell|plain>.json）に数の全部。FAIL が 1 つでもあれば終了の値 1
//   M1・M2 は別の通し試験（qa_forge・qa_meta）を子で回す。M2 は QA_META=all|bd・QA_BASE で全部か B・D かを決める（既定は変わったファイルから）
//   O1〜O3 はオーナーが見つけた物、Q1〜 は QA が見つけた物（台帳 docs/149 の番号と同じ）。担当が直すまでは FAIL が正しい
const Q = require('./qa_lib'), path = require('path'), fs = require('fs');
const SHELL = process.env.KZ_SHELL === '1';
const OUT = process.env.QA_OUT || path.join(Q.SLICE2, 'shots', 'qa', 'regress_' + (SHELL ? 'shell' : 'plain') + '.json');
const ONLY = (process.argv[2] || '').split(',').filter(Boolean);
const ALL = Q.PROG({ cleared: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1 }, skills: { mawari: 1, kazenori: 1, kuzushi: 1, iaigiri: 1 } });
const F1_MAX = Object.assign({ S1: 1.5, S4: 1, S7: 3 }, Object.fromEntries((process.env.QA_F1_MAX || '').split(',').filter(Boolean).map((x) => { const [k, n] = x.split(':'); return [k, +n]; })));   // F1 の上限（%、docs/01 2026-12-13 の門。S1 は docs/155 §20）
let F1_LAST = null;   // F1 の走りの結果（F1s が使う）
const F2_MAX = { S1: 12, S4: 6, S7: 9 };   // F2 の上限（main b96ce39c の数。下の F2_hero_in_frame）
const COMBAT = /^(stalk|approach|attack|staggered|retreat|broken|open)$/, PLAYM = /^(stalk|approach|attack|staggered|retreat|open)$/;   // PLAYM：とどめの寄せ（broken〜）を除いた遊びの間
const med = (a) => { const v = a.filter((x) => x != null).sort((x, y) => x - y); return v.length ? v[v.length >> 1] : null; };
const pct = (a, f) => { const v = a.filter((x) => x != null).sort((x, y) => x - y); return v.length ? +v[Math.min(v.length - 1, Math.floor(v.length * f))].toFixed(3) : null; };
// ホームから修練の一覧を開き、技 id の「試す」で修練の場へ入る（人の指で）
async function enterDojo(b, tech, init2 = '') {
  const r = await Q.openQA(b, 'q=low&seed=7', { init: Q.seed(ALL, Q.META()) + '\n' + init2 }); const p = r.p; await Q.wait(p, 1500);
  await Q.tapSel(r, '.kz-home .ent', ['技', '修練']); await Q.wait(p, 1200);
  await p.evaluate((id) => { const t = document.querySelector('.kz-dojo .tile.t-' + id); if (t) t.scrollIntoView({ block: 'center' }); }, tech); await Q.tapSel(r, '.kz-dojo .tile.t-' + tech, null); await Q.wait(p, 500);
  const l0 = await Q.loads(r); await Q.tapSel(r, '.kz-dojo .go', null); await Q.wait(p, 2500); await Q.waitReady(p); await Q.wait(p, 1500);
  for (let i = 0; i < 160 && SHELL && await r.page.evaluate(() => !!(window.KZShell && window.KZShell.busy)).catch(() => false); i++) await Q.wait(p, 250);   // 殻：入れ替えが終わるまで待つ（終わる前は修練の iframe は隠れていて、触れは前のホームの iframe に当たる。人も触れない。DJ 2026-12-12）
  return { r, p, enterLoads: (await Q.loads(r)) - l0 }; }
// R3・R4（docs/159）の道具：組の番号 set の最初の戦いまで開発者の「斬る」で進む／今の状態／一時停止 →「ホーム」→ 札 →「つづきから」→ 再開した後の状態
async function runReach(p, set) { const at = await p.evaluate((set) => { const F = window.RIDE.combat.FIGHTS; let e0 = 0; while (e0 < F.length && F[e0].set !== set) e0++; return e0; }, set);
  for (let i = 0; i < 400; i++) { const s = await p.evaluate(() => { const S = window.RIDE.combat.sim(); return S ? { ei: S.ei, mode: S.mode } : null; }); if (s && s.ei >= at && /stalk|approach/.test(s.mode)) break;
    await p.evaluate(() => { const S = window.RIDE.combat.sim(); if (S && S.devKill && !/intro|arrive/.test(S.mode)) S.devKill(); }); await Q.tick(p, 30, false); } return at; }
const runState = (p) => p.evaluate(() => { const C = window.RIDE.combat, S = C.sim(), F = C.FIGHTS; return S && F ? { ei: S.ei, set: F[S.ei].set, mode: S.mode, P: +S.p.P.toFixed(1), B: +S.e.B.toFixed(1), phase: S.phase, life: !!S.lifeUsed, wind: +(+window.RIDE.wind.level).toFixed(3), resumed: window.RIDE.run ? window.RIDE.run.stat.resumed : -1, applied: window.RIDE.run ? window.RIDE.run.stat.applied || null : null } : null; }).catch(() => null);
async function runTrip(r) { const p = r.p;
  await Q.tapSel(r, '[aria-label="一時停止"]', null); await Q.wait(p, 700); await Q.tapSel(r, '.kz-pause button', ['ホーム', 'ホームへ']); await Q.wait(p, 2500); await Q.waitReady(p); await Q.wait(p, 1200);
  const card = await p.evaluate(() => { const b = document.querySelector('.kz-home .primary'); const sm = b && b.querySelector('small.run'); return b ? { label: (b.querySelector('span') || {}).textContent, run: !!sm, pick: sm ? !!sm.querySelector('.ticks i.pick') : false, hp: sm ? !!sm.querySelector('.hp i') : false, text: sm ? sm.textContent : '' } : null; });
  const saved = await p.evaluate(() => { try { return JSON.parse(localStorage.getItem('kazekiri.run.v1')); } catch (e) { return null; } });
  await Q.tapSel(r, '.kz-home .primary', null); await Q.wait(p, 2500); await Q.waitReady(p);
  for (let i = 0; i < 40 && SHELL && await r.page.evaluate(() => !!(window.KZShell && window.KZShell.busy)).catch(() => false); i++) await Q.wait(p, 250);
  let after = null; for (let i = 0; i < 60; i++) { const tp = await runState(p); if (tp && tp.resumed > 0) { after = tp; break; } const c2 = await p.evaluate(() => !!document.querySelector('.kz-card')).catch(() => false); if (c2) await Q.tapSel(r, '.kz-card', null); await Q.tick(p, 10, false); await Q.wait(p, 200); }
  // 再開から 2 秒（遊びの時間）に打たれたか、と勢いの段（QA Q11・Q12）。待ちの道具（Q.wait）も遊びを進めるので、再開の瞬間（run.js の applied.gt）から数える
  let hits2s = -1, tier2s = null; if (after) { await p.evaluate(() => window.RIDE.combat.bot(false)); for (let k = 0; k < 12; k++) { const g = await p.evaluate(() => { const S = window.RIDE.combat.sim(), a = window.RIDE.run.stat.applied; return S.gt - a.gt; }); if (g >= 2.05) break; await Q.tick(p, 10, false); }
    const a2 = await p.evaluate(() => window.RIDE.run.stat.applied); hits2s = a2.firstHit != null && a2.firstHit < 2 ? 1 : 0; tier2s = await p.evaluate(() => window.RIDE.state.tier); after.firstHit = a2.firstHit; }
  return { card, saved: saved && { at: saved.at, ei0: saved.ei0, P: saved.P, B: saved.B, phase: saved.phase, tier: saved.tier }, after, hits2s, tier2s }; }
// 別の通し試験（qa_forge・qa_meta）を子の処理で回し、1 手ずつの "名 {…,"ok":…}" の行を数える（統括 2026-12-14、docs/154 §28）
function runSub(file, args, sec) { const { spawnSync } = require('child_process'), dir = path.join(path.dirname(OUT), 'sub_' + (SHELL ? 'shell' : 'plain')); fs.mkdirSync(dir, { recursive: true });
  const r = spawnSync(process.execPath, [path.join(__dirname, file), ...args], { env: Object.assign({}, process.env, { QA_OUT: dir }), timeout: sec * 1000, encoding: 'utf8', maxBuffer: 64 << 20 });
  const steps = {}; for (const ln of String(r.stdout || '').split('\n')) { const m = ln.match(/^(\w+) (\{.*\})\s*$/); if (!m) continue; try { const o = JSON.parse(m[2]); if ('ok' in o) steps[m[1]] = o.ok === true ? true : (o.why || false); } catch (e) { steps[m[1]] = 'JSON が読めない'; } }
  const bad = Object.entries(steps).filter(([, v]) => v !== true); return { pass: Object.keys(steps).length > 0 && !bad.length && !r.error, v: { n: Object.keys(steps).length, bad: Object.fromEntries(bad), err: r.error ? String(r.error.message).slice(0, 120) : undefined, code: r.status } }; }
// qa_meta を全部回すか：QA_META=all|bd で決め打ち。無ければ、変わったファイルに meta.js・home.js・iap.js があれば全部（無ければ B・D だけ）。
//   比べる元：QA_BASE（commit）。無ければ、HEAD が統合（merge）ならその 1 つ目の親（統合の前の main）、そうでなければ origin/main との分かれ目。作業中の変更も含める
function metaFull() { const e = (process.env.QA_META || '').toLowerCase(); if (e === 'all') return { full: true, why: 'QA_META=all' }; if (e === 'bd') return { full: false, why: 'QA_META=bd' };
  const { execFileSync } = require('child_process'), git = (...a) => { try { return execFileSync('git', a, { cwd: __dirname, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (x) { return null; } };
  let base = process.env.QA_BASE || null; if (!base) { const ps = (git('rev-list', '--parents', '-n', '1', 'HEAD') || '').split(' '); base = ps.length > 2 ? ps[1] : git('merge-base', 'HEAD', 'origin/main'); }
  if (!base) return { full: true, why: '比べる元が分からないので全部' };
  const files = ((git('diff', '--name-only', base) || '') + '\n' + (git('diff', '--name-only', base, 'HEAD') || '')).split('\n').filter(Boolean);
  const hit = [...new Set(files.filter((f) => /prototype\/slice2\/js\/(meta|home|iap)\.js$/.test(f)))]; return { full: hit.length > 0, why: hit.length ? hit.join(',') : '触れていない', base: base.slice(0, 8) }; }
const CHECKS = {
  // O1 オーナー：修練で木人（かかし）を倒すと、主人公が前（カメラ）を向く。
  //   測り（DJ 2026-12-12 に作り直し、docs/149 §15）：カメラに対する顔の向き。頭の骨の前とカメラへの向きの角（0＝顔が真っ直ぐカメラ、180＝背）を、
  //   倒した瞬間（falling に入った所）から遊びが戻って 2 秒まで 0.1 秒ごとに測る。体ごと回る技の途中（跳び斬り・薙ぎ・回り斬り・風乗り・跳び込み）と、倒れに入って 0.3 秒（斬ったその瞬間＝主人公は木人を向いて斬る）は除く。
  //   崩し斬り（bot human）と一閃（見本）で 3 回ずつ倒し、角が 60° より小さい（顔が見える）測りが 1 つも無ければ PASS。前の測り（道の向きからの体の角）は倒れの間を測らず、決めの画で顔が見える所を取りこぼした
  O1_dojo_face: async (b) => { const v = {}; let pass = true, short = [];
    // 作り直し（QA 2026-12-14、統括の頼み、docs/154 §29）：
    //   (1) 1 コマごとに R.dojo.step() を回す（手で進める時は rAF が回らず、修練の場の決まり＝とどめの画を外す等が、測りの合間に気まぐれに掛かっていた。tools/defeat_strip.js と同じ）。
    //   (2) 倒れに入った所から 0.3〜4.8 秒の 45 コマ（0.1 秒ごと）を、毎回決まって見る。倒れ（falling、2.9 秒）も数える（docs/149 §15.1：オーナーの見た顔は倒れの間の決めの画）。
    //       体ごと回る技の途中のコマは除き、除いた数も出す。(3) 3 回倒せない・135 コマを見切れない・測れたコマが 6 割に届かない時は FAIL ではなく「測れていない」（pass: null）
    const SLOTS = 45, SKIP = 3, WINS = 3, FACE = () => { const L = window.__slice, T = L.THREE, S = L.R.combat.sim(); if (!S) return null; const hd = L.hero.vrm.humanoid.getNormalizedBoneNode('head'), f = new T.Vector3(0, 0, -1).applyQuaternion(hd.getWorldQuaternion(new T.Quaternion())); f.y = 0; f.normalize(); const tc = L.camera.getWorldPosition(new T.Vector3()).sub(hd.getWorldPosition(new T.Vector3())); tc.y = 0; tc.normalize(); return { dbg: [S.gt.toFixed(3), S.rt.toFixed(3), S.p.x.toFixed(3), S.p.z.toFixed(3), S.e.x.toFixed(3), S.e.z.toFixed(3), L.camera.position.x.toFixed(3), L.camera.position.z.toFixed(3), S.action ? (S.action.name || S.action.id) + '@' + (+S.action.T).toFixed(3) : '-', (S.slowScale || 1).toFixed(3), S.hold ? 'H' + (S.hold.kind || '') : '', (S.queue || []).length, S.lockUntil ? (+S.lockUntil).toFixed(2) : ''].join(','), mode: S.mode, pa: S.pa ? S.pa.kind : '', face: Math.round(Math.acos(Math.max(-1, Math.min(1, f.dot(tc)))) * 57.3) }; };
    //   (4) 修練の場の毎コマの処理（dojo.js の tryTick：手助けのゆっくり・止め等）は rAF で回り、実時間しだいで回る数が変わっていた（崩しの流れが回ごとに揺れた元、§30）。
    //       rAF に渡る tryTick を預かり、道具が 1 コマごとに 1 度だけ呼ぶ（O1_RAF=1 で前の回し方）
    //   (5) 修練の場の URL（dojo.js の urlDojo）は ?seed を引き継がないので、戦いの種が時計（Date.now）から取られ、木人の打ちの並びが回ごとに違っていた（揺れの一番の元、§30）。
    //       本編より先に ?seed=O1_SEED（既定 7）を URL へ足す
    const SEEDJS = "(() => { try { if (/[?&]dojo=/.test(location.search) && !/[?&]seed=/.test(location.search)) history.replaceState(history.state, '', location.pathname + location.search + '&seed=" + (+(process.env.O1_SEED || 7) | 0) + "'); } catch (e) {} })();";
    const HOLD = SEEDJS + (process.env.O1_RAF === '1' ? '' : "(() => { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (cb) => { if (cb && cb.name === 'tryTick') { window.__djTick = cb; return 0; } return raf(cb); }; const pn = performance.now.bind(performance); performance.now = () => (window.__djUseF ? window.__djT0 + window.__djF * 1000 / 60 : pn());   /* 見本の止め（dojo.js makeDemo の B.cue）は performance.now で進む＝測る間だけ、遊びのコマで数える時計にする */ const st = window.setTimeout.bind(window); window.__djF = 0; window.__djQ = []; window.setTimeout = (fn, ms, ...a) => { if (fn && fn.name === 'cueOff') { window.__djQ.push({ fn, at: window.__djF + Math.round((ms || 0) * 60 / 1000) }); return 0; } return st(fn, ms, ...a); }; })();");   // 合図を消す時計（dojo.js の setTimeout(cueOff, 200)）も、遊びのコマで数える
    for (const [tech, how] of [['kuzushi', 'try'], ['issen', 'watch']].filter(([t]) => !process.env.O1_TECH || process.env.O1_TECH === t)) { const { p } = await enterDojo(b, tech, HOLD);
      //   (6) 揃え：一度描いてから、遊びの時計が O1_GT0 秒（既定 2.0）に届くまで 1 コマずつ進め、そこで bot（見本）を入れる（入る所の時計が回ごとにずれていた）
      const gt0 = await p.evaluate(async (G) => { const L = window.__slice, D = window.RIDE.dojo; L.tick(1 / 60, true); for (let k = 0; k < 900; k++) { const S = L.R.combat.sim(); if (S && S.gt >= G) return S.gt; L.tick(1 / 60, false); if (window.__qaSettle) await window.__qaSettle(); if (D && D.step) D.step(); const t = window.__djTick; if (t) { window.__djTick = null; t(); } if (window.__djQ) { window.__djF++; const due = window.__djQ.filter((q) => q.at <= window.__djF); window.__djQ = window.__djQ.filter((q) => q.at > window.__djF); due.forEach((q) => q.fn()); } } return -1; }, +(process.env.O1_GT0 || 2.0));
      if (process.env.O1TRACE) fs.appendFileSync(process.env.O1TRACE, 'GT0 ' + gt0 + '\n'); await p.evaluate(() => { if (window.__djQ) { window.__djT0 = performance.now(); window.__djF = 0; window.__djQ.forEach((q) => { q.at = 0; }); window.__djUseF = true; } }); if (how === 'try') await p.evaluate(() => window.RIDE.combat.bot(true, 'human')); else await p.evaluate(() => window.RIDE.dojo.setMode('watch'));
      const step6 = (draw) => p.evaluate(async ([draw, F]) => { const L = window.__slice, D = window.RIDE.dojo; for (let k = 0; k < 6; k++) { L.tick(1 / 60, draw && k === 5); if (window.__qaSettle) await window.__qaSettle();   // 実時間の用意（R.pending）が明けるまで待つ（qa_lib の tick と同じ）
        if (D && D.step) D.step(); const t = window.__djTick; if (t) { window.__djTick = null; t(); } if (window.__djQ) { window.__djF++; const due = window.__djQ.filter((q) => q.at <= window.__djF); window.__djQ = window.__djQ.filter((q) => q.at > window.__djF); due.forEach((q) => q.fn()); } } return (0, eval)('(' + F + ')')(); }, [draw, FACE.toString()]);
      const bad = [], c = { measured: 0, skipped: 0, falling: 0, after: 0, min: 999, trace: 0 }; let wins = 0, slot = -1, armed = true;
      for (let i = 0; i < 2400 && (wins < WINS || slot >= 0); i++) { const x = await step6(i % 4 === 0); if (process.env.O1DBG && i % 50 === 0) console.log('O1', tech, i, wins, slot, x && x.mode); if (!x) continue; if (process.env.O1TRACE) fs.appendFileSync(process.env.O1TRACE, [tech, i, slot, x.mode, x.pa, x.face, x.dbg].join(' ') + '\n');
        if (slot < 0) { if (!armed && COMBAT.test(x.mode)) armed = true; if (armed && x.mode === 'falling') { wins++; slot = 0; armed = false; } else continue; }
        c.trace = (c.trace * 31 + x.face + x.mode.length * 1000) >>> 0;   // 流れの印（同じ流れなら同じ数）
        if (slot >= SKIP) { if (/^(counter|slash3|mawari|kaze|dash)$/.test(x.pa)) c.skipped++; else { c.measured++; c[x.mode === 'falling' ? 'falling' : 'after']++; c.min = Math.min(c.min, x.face); if (x.face < 60) { bad.push(x.face + ':' + x.mode + ':' + (slot / 10).toFixed(1) + 's'); if (bad.length === 1) await Q.shot(p, path.dirname(OUT), 'regress_O1_' + tech + (SHELL ? '_s' : '_p')); } } }
        if (++slot >= SKIP + SLOTS) slot = -1; }
      const want = WINS * SLOTS, ok = wins >= WINS && c.measured + c.skipped === want && c.measured >= 0.6 * want;   // 窓は毎回 135 コマ見切る。技の途中で除くコマ（bot の回り斬り等、1 割〜2 割）があるので、測れた数の線は 6 割 if (!ok) short.push(tech);
      v[tech] = Object.assign({ defeats: wins, slots: want }, c, { faceSeen: bad.slice(0, 8), nBad: bad.length }); if (bad.length) pass = false; await p.context().close(); }
    if (pass && short.length) pass = null;   // 顔の見えるコマは無いが、測りが足りない
    return { pass, v, need: '崩し斬り・一閃で 3 回ずつ倒し、倒れに入って 0.3〜4.8 秒の 45 コマずつ（135 コマを見切り、除いた技の途中を引いて 6 割以上を測る）で、顔がカメラを向く（< 60°）コマ 0。測りが足りなければ「測れていない」' }; },
  // O1b 統括（2026-12-14）：O1 の時々の FAIL を決まった形で（DJ の tools/dj_o1probe.js、docs/149 §21）。修練の崩し（試す）を URL で直に開き（seed=7・skills=all）、
  //   読み込みの後 O1B_WARM コマ（既定 29。41 も直す前に毎回落ちた）進めてから bot human を入れ、3 回倒す。各倒れの 0.3〜1.0 秒（0.1 秒ごと 8 コマ）で顔がカメラを向く（< 60°）コマ 0 なら PASS
  O1b_dojo_warm: async () => { const H = require('./harness'), b2 = await H.launch(); const v = {}; let pass = true;
    try { for (const W of (process.env.O1B_WARM || '29').split(',').map(Number)) { const { p, errs } = await H.open(b2, 390, 844, 1, 'q=low&stage=1&dojo=kuzushi&dm=try&autostart=1&seed=7&skills=all', {});
      const F = `() => { const L = window.__slice, T = L.THREE, S = L.R.combat.sim(); if (!S) return null; const hd = L.hero.vrm.humanoid.getNormalizedBoneNode('head'), f = new T.Vector3(0, 0, -1).applyQuaternion(hd.getWorldQuaternion(new T.Quaternion())); f.y = 0; f.normalize(); const tc = L.camera.getWorldPosition(new T.Vector3()).sub(hd.getWorldPosition(new T.Vector3())); tc.y = 0; tc.normalize(); return { mode: S.mode, face: Math.round(Math.acos(Math.max(-1, Math.min(1, f.dot(tc)))) * 57.3) }; }`;
      const res = await p.evaluate(([W, F]) => { const L = window.__slice, D = window.RIDE.dojo, fn = (0, eval)('(' + F + ')'); const st = (n) => { for (let i = 0; i < n; i++) { L.tick(1 / 60, false); if (D && D.step) D.step(); } };
        st(W); const gt0 = L.R.combat.sim().gt; window.RIDE.combat.bot(true, 'human'); const falls = []; let armed = true, k0 = -1, t = 0, cur = null;
        for (let i = 0; i < 60 * 240 && falls.length < 3; i++) { st(1); t++; const x = fn(); if (!x) continue;
          if (!cur && armed && x.mode === 'falling') { cur = { at: t, s: [] }; armed = false; k0 = t; } if (!armed && !cur && x.mode !== 'falling') armed = true;
          if (cur) { const dt = t - k0; if (dt % 6 === 0 && dt >= 18 && dt <= 60) cur.s.push([+(dt / 60).toFixed(1), x.face]); if (dt > 60) { falls.push(cur); cur = null; } } }
        return { gt0: +gt0.toFixed(3), falls }; }, [W, F]);
      const bad = res.falls.flatMap((f, k) => f.s.filter(([, a]) => a < 60).map(([t, a]) => `倒れ${k + 1}@${t}s:${a}°`)), n = res.falls.reduce((a, f) => a + f.s.length, 0);
      v['W' + W] = { gt0: res.gt0, falls: res.falls.map((f) => f.at), n, min: Math.min(...res.falls.flatMap((f) => f.s.map((x) => x[1]))), bad, errs: errs.length };
      if (res.falls.length < 3 || n < 24) { v['W' + W].short = true; if (pass) pass = null; } if (bad.length) pass = false; await p.context().close(); } } finally { await b2.close(); }
    return { pass, v, need: '修練の崩し（seed 7、読み込みの後 29 コマで bot）を 3 回倒し、各倒れの 0.3〜1.0 秒の 8 コマで、顔がカメラを向く（< 60°）コマ 0' }; },
  // O2 オーナー：修練の場の「戻る」で、読み込み（ページの読み直し）が挟まる。測り：戻るを押してから一覧が出るまでに読まれた index.html の数。0 なら PASS
  O2_dojo_back: async (b) => { const { r, p, enterLoads } = await enterDojo(b, 'hajiki'); const l0 = await Q.loads(r);
    await Q.tapSel(r, '#kzDojo .dj-back', null); let kind = ''; const t0 = Date.now();
    for (let i = 0; i < 60; i++) { await Q.wait(p, 250); const u = await Q.uiProbe(p).catch(() => ({})); kind = u.kind; if (kind === 'dojo') break; if (i > 8 && (await Q.loads(r)) > l0) await Q.waitReady(p); }
    const n = (await Q.loads(r)) - l0, ms = Date.now() - t0; await p.context().close();
    return { pass: n === 0 && kind === 'dojo', v: { backLoads: n, listShown: kind === 'dojo', ms, enterLoads }, need: '戻るで読み直し 0、一覧が出る' }; },
  // O3 オーナー：遊びの中でカメラが上すぎ（主人公が画面の下すぎ）。測り：各ステージを章の札から入って bot で 20 秒、戦いの間（stalk〜broken）の足の画面の y（0 上・1 下）。
  //   遊びの間（stalk〜open。とどめの寄せは除く）を 30 回測る。S1〜S5・S7・環の中央は 0.64〜0.73。中央 ≤ 0.80 かつ 90% 点 ≤ 0.92 を全部のステージで満たせば PASS
  O3_camera_high: async (b) => { const v = {}; let pass = true;
    for (const n of (process.env.QA_STAGES || '1,2,3,4,5,6,7,ring').split(',')) {
      const r = await Q.openQA(b, (n === 'ring' ? 'ring=1' : 'stage=' + n) + '&card=1&seed=7&q=low&ready=all&god=1', { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 900);
      await Q.tap(r, 195, 520); await Q.wait(p, 1200); await p.evaluate(() => window.RIDE.combat.bot(true, 'human')); const fy = [];   // 戦いの間を 0.25 秒おきに 30 回まで（40 秒まで）
      for (let i = 0; i < 160 && fy.length < 30; i++) { await Q.tick(p, 15, false); await p.evaluate(() => { const S = window.RIDE.combat.sim(); if (S) S.p.P = 0; }); const u = await Q.uiProbe(p); if (!PLAYM.test(u.mode || '')) continue; const h = await Q.heroProbe(p); if (h && h.hPx <= 300) fy.push(h.foot[1]); }   // 人物の高さ 300 px を越える寄せ（始めの寄りの名残・とどめ）は「上すぎ」とは別の画なので数えない
      const m = pct(fy, 0.5), q9 = pct(fy, 0.9), ok = m != null && m <= 0.80 && q9 <= 0.92; if (!ok) { pass = false; await Q.shot(p, path.dirname(OUT), 'regress_O3_s' + n); }
      v['S' + n] = { p50: m, p90: q9, n: fy.length, ok }; await p.context().close(); }
    return { pass, v, need: '戦いの間の足の y：中央 ≤ 0.80・90% 点 ≤ 0.92（全ステージ）' }; },
  // Q1 QA：カメラの位置が発散（負けの前後に 1e7 m まで）した時、cam.js の遮りの線分（OCC.seg）が長さ／0.22 回まわり、ページが固まった（JS が 100% のまま 10 分）。
  //   測り：OCC.seg に 1 km と 1 万 km の線分（街の上 900 m＝何にも当たらず最後まで回る）を渡した時の時間。刻みに上限があれば時間はほぼ同じ。100 ms 未満かつ 10 倍未満なら PASS（cam.js の持ち主 CM が直す）
  Q1_occ_unbounded: async (b) => { const r = await Q.openQA(b, 'stage=1&autostart&seed=7&q=low', { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 600); await Q.tick(p, 120, false);
    const v = await p.evaluate(() => { const O = window.__slice.cam.occ; if (!O || !O.seg) return { none: 1 }; if (!O.ok && O.build) O.build(window.__slice.world); const t = (L) => { const t0 = performance.now(); O.seg(0, 900, 0, 0, 900, L, 0, 0.5); return +(performance.now() - t0).toFixed(1); }; t(10); return { ok: O.ok, ms1k: t(1e3), ms10Mm: t(1e7) }; });   // 街の上 900 m（何にも当たらない＝最後まで回る）
    await p.context().close(); return { pass: !v.none && v.ms10Mm < 100 && v.ms10Mm < Math.max(1, v.ms1k) * 10, v, need: '1 万 km の線分が 100 ms 未満・1 km の 10 倍未満' }; },
  // Q1b QA（2 巡目）：被害は普通の値のまま、指を下へ引いたまま（後ろへ滑り続ける＝bot runner）にすると、主人公と相手の間が約 75 m の所でカメラが跳んで発散する（S2・種 11 で y −62 → −386）。
  //   ?gap=0 で一騎討ちの間の上限（Q6、DJ）を外して回す（上限があると主人公が 18 m より離れず、カメラの壊れが隠れる。この件はカメラ自身を見張る）。
  //   測り：?stage=2&seed=11&gap=0、bot human で 600 コマの後 runner で 40 秒。0.5 秒ごとのカメラと主人公の間と |カメラの y|。間 ≤ 40 m かつ |y| ≤ 30 なら PASS（CM が直す）
  Q1b_cam_runaway: async (b) => { const r = await Q.openQA(b, 'stage=2&autostart&seed=11&q=low&gap=0', { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 600);
    await p.evaluate(() => window.RIDE.combat.bot(true, 'human')); await Q.tick(p, 600, false); await p.evaluate(() => window.RIDE.combat.bot(true, 'runner'));
    let worst = { d: 0, y: 0 }, at = null;
    for (let i = 0; i < 80; i++) { await Q.tick(p, 30, false); const c = await p.evaluate(() => { const L = window.__slice, c = L.camera.position, hp = L.hero.root.getWorldPosition(new L.THREE.Vector3()), S = L.R.combat.sim(); return { d: c.distanceTo(hp), y: c.y, gap: S ? Math.hypot(S.e.x - S.p.x, S.e.z - S.p.z) : 0 }; });
      if (!isFinite(c.d) || !isFinite(c.y)) { worst = { d: 1e9, y: 1e9 }; at = i; break; } if (c.d > worst.d) worst.d = c.d; if (Math.abs(c.y) > worst.y) worst.y = Math.abs(c.y); if (!at && (c.d > 40 || Math.abs(c.y) > 30)) { at = { i, gapM: +c.gap.toFixed(1) }; await Q.shot(p, path.dirname(OUT), 'regress_Q1b'); break; } }
    await p.context().close(); return { pass: worst.d <= 40 && worst.y <= 30, v: { camHeroMaxM: +worst.d.toFixed(1), camYMaxM: +worst.y.toFixed(1), at }, need: 'カメラと主人公の間 ≤ 40 m・|y| ≤ 30 m（40 秒）' }; },
  // U1 統括（2 巡目）：DJ がホーム・鍛冶の釦に二重の触れの守り（触れの始まりが同じ釦でない click は捨てる、home.js・forge.js の press）を入れた。人の 1 回の触れで、どの釦も 1 回で効くか。
  //   測り：指で 1 回触れ、0.9 秒のうちに画面の種類（R.home.kind）か、見える釦の並びか、鳴った音が変わったか。変わらなければ「効かない触れ」。
  //   もう 1 つ：指を置いている間にホームが描き直された時（玉鋼が増えた知らせ meta:tama）、離した触れが効くか（tapDuringRefresh）。効かない触れ 0 なら PASS
  U1_one_tap: async (b) => { const r = await Q.openQA(b, 'q=low&seed=7', { init: Q.seed(ALL, Q.META({ tama: 3000 })) }); const p = r.p; await Q.wait(p, 1500); const dead = [], log = [];
    const sig = () => p.evaluate(() => ({ k: window.RIDE.home.kind(), b: [...document.querySelectorAll('button')].filter((x) => { const q = x.getBoundingClientRect(); return q.height > 0 && getComputedStyle(x).visibility !== 'hidden'; }).map((x) => x.textContent.trim().slice(0, 8)).join('|'), n: window.__qa ? window.__qa.sfx.length : 0 }));
    const one = async (label, sel, text) => { const a = await sig(); const t = await Q.tapSel(r, sel, text, { must: false }); if (t.miss) { log.push(label + ':無い'); dead.push(label + '（釦が無い＝道が切れた）'); return false; } let ok = false; for (let i = 0; i < 6 && !ok; i++) { await Q.wait(p, 150); const c = await sig(); ok = c.k !== a.k || c.b !== a.b || c.n > a.n; } log.push(label + (ok ? '' : ':効かない')); if (!ok) dead.push(label); await Q.wait(p, 700); return ok; };
    await one('設定', '.kz-home button', '設定'); await one('設定を閉じる', 'button', ['閉じる']);
    await one('主人公', '.kz-home button', '主人公'); await one('主人公の戻る', 'button', '戻る');
    await one('ステージ', '.kz-home .ent', 'ステージ'); await one('地図の戻る', 'button', '戻る');
    await one('技', '.kz-home .ent', ['技', '修練']); await one('技の戻る', 'button', '戻る');
    await one('鍛冶場', '.kz-home .ent', '鍛冶場'); await one('提供割合', 'button', '提供割合'); await one('割合を閉じる', 'button', ['閉じる', '戻る']);
    await one('1回打つ', '.kz button.hit', ['1回打つ', '一振り打つ']);
    for (let i = 0; i < 40; i++) { if (await p.evaluate(() => [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'もう1回' && b.getBoundingClientRect().height > 0))) break; await Q.tap(r, 195, 420, 30); await Q.wait(p, 400); } await Q.wait(p, 600);
    await one('結果のもう1回', 'button', 'もう1回');
    for (let i = 0; i < 40; i++) { if (await p.evaluate(() => [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'もう1回' && b.getBoundingClientRect().height > 0))) break; await Q.tap(r, 195, 420, 30); await Q.wait(p, 400); } await Q.wait(p, 600);
    await one('結果の戻る', 'button', '戻る'); await one('鍛冶場の戻る', 'button', '戻る');
    await one('玉鋼', '.kz-home button.tama', null); await one('テスト購入', '.kz button', 'テスト購入する'); await one('店の戻る', 'button', '戻る');
    // 指を置いている間にホームが描き直される
    const t = await p.evaluate(() => { const e = [...document.querySelectorAll('.kz-home .ent')].find((x) => x.textContent.trim() === '鍛冶場'); const q = e.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; });
    const k0 = await p.evaluate(() => window.RIDE.home.kind()); await r.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: t.x, y: t.y, id: 1 }] }); await (p.shellPage || p).waitForTimeout(60);
    await p.evaluate(() => { const M = window.RIDE.meta; M.add('tama', 1, 'qa'); }); await (p.shellPage || p).waitForTimeout(60); await r.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await Q.wait(p, 900);
    const refreshOk = await p.evaluate(() => [...document.querySelectorAll('button')].some((b) => /1回打つ|一振り打つ/.test(b.textContent) && b.getBoundingClientRect().height > 0));
    if (!refreshOk) dead.push('描き直しの間の触れ（鍛冶場）');
    await p.context().close(); return { pass: dead.length === 0, v: { dead, tapDuringRefresh: refreshOk, log }, need: '効かない触れ 0' }; },
  // E1 CM と決めた（2026-12-12。戦いの既定の画を留めないのは CM の意図＝合否に使わない）：道の端のカメラ（docs/155 §6、tools/cam_edge.js と同じ作り）。主人公を道の端（x ±4.5、0.5 秒ごとに左右を入れ替え）に置き続けて bot で 20 秒。
  //   寄せの画（cam.cine）・戦いの既定の画（cam.sideW > 0.05）・S6 の水路の帯（cam.lnA）を除いたコマ（＝道を走る画。cam.js 527 の留めがそのまま効く所）で、出来上がったカメラの |x|（乗り物の座標）≤ 3.45 m（留め 3.4 に丸めの余り）なら PASS。手前 0.7・1.5 m に当たり表の物があるコマの割合（near）は数だけ（幟は当たり表に無い）
  // J1 CM（QA 11 巡目 Q14、docs/154 §14・docs/155 §12）：遊びの中で、カメラが 1 コマで跳ぶ・向きが逆になるのは不可（統括の決め）。前は S7 の 7 人目で、相手が主人公の後ろへ回ると戦いの最中（attack）に道の後ろ向きの画へ切った（0.1 秒で 16m、向き z −0.96→+0.91）。
  //   測り：bot human・無敵で S7（種 7）を 40〜150 秒・S1（種 7）を 0〜60 秒、毎コマ（1/60 秒）。寄せ（cine）の間・寄せの終わりのコマ・数えた切り（C.stat.cuts・模擬の向きの切り camCutN）のコマは除く（編集の切り）。
  //   測るのは画面のカメラ。当たりの揺れ（clash.js の act が動いているコマとその次）と sk_heavy のボスの見上げ・ボスのとどめの画は演出として数えない（統括 2026-12-13）。動きは「前のコマの動きとの差」（跳び＝急な変わり。なめらかな回り込みは数えない）。QA_J1_OWN=1 で cam.js が出したカメラ（C.outP・C.outD）を測る。
  //   線：カメラの動きの、前のコマからの変わり ≤ 1.0m／コマ（主人公から見ても道から見ても）、カメラの向きの回り ≤ 12°／コマ（今の上限は 1 秒に 145〜200°＝1 コマ 2.4〜3.3°）。?off=norev で前（S7 で落ちる）
  // J2（統括 2026-12-22、docs/155 §28）：主人公と相手の腰・胸・頭・手が 1 コマおきに逆へ振れる（震え）コマが無い。測りは tools/qa_jitter.js
  J2_body_jitter: async (b) => { const { scan } = require('./qa_jitter'), v = {}; let pass = true; for (const n of (process.env.QA_J2_STAGES || '1,4,7').split(',')) { const o = await scan(b, n, 20, '', '7'), k = o.ev.reduce((a, e) => a + e.n, 0); if (k > 1 || o.errs.length || o.n < 600) pass = false; v['S' + n] = { frames: o.n, jitter: k, ev: o.ev.slice(0, 4), errs: o.errs.slice(0, 2) }; }
    return { pass, v, need: '体の震え（続く 3 つの差が互い違いで、腰・胸 14°・頭 16°・手 0.1m を超える）が各ステージ 20 秒で 1 コマまで。例外 0・測ったコマ 600 以上' }; },
  J1_cam_jump: async (b) => { const v = {}; let pass = true;
    for (const [n, t0, t1] of (process.env.QA_J1_ST ? process.env.QA_J1_ST.split(',').map((x) => x.split(':').map(Number)) : [[7, 40, 150], [1, 0, 60]])) {   /* QA_J1_ST=7:40:150,1:0:60,4:0:60 */ const r = await Q.openQA(b, `stage=${n}&autostart&seed=7&q=low&ready=all&god=1${process.env.QA_J1_Q ? '&' + process.env.QA_J1_Q : ''}`, { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 600); await p.evaluate(() => window.RIDE.combat.bot(true, 'human'));
      await p.evaluate((tr) => { window.__j1 = { n: 0, maxM: 0, maxA: 0, worst: null, prev: null, ev: [], tr: tr ? [] : null }; }, !!process.env.QA_J1_TRACE);
      for (let g = 0; g < t1 * 10; g++) { await p.evaluate(async ([on, fin]) => { const L = window.__slice, C = L.cam, cam = L.camera, T = cam.position.constructor, J = window.__j1;
          if (J.tr) { const S = L.R.combat.sim(); J.tr.push([+L.R.time.real.toFixed(3), S ? S.ei : -1, S ? S.mode : '', S && S.p ? +S.p.x.toFixed(6) : null, S && S.e ? +S.e.x.toFixed(6) : null, L.R.state.phase, L.R.pending, J.hc || 0, J.hw || 0]); }   // QA_J1_TRACE：0.1 秒ごとの sim（docs/156 §18）
          for (let k = 0; k < 6; k++) { const S = L.R.combat.sim(); if (S) S.p.P = 0; L.tick(1 / 60, false); if (window.__qaSettle) await window.__qaSettle(); if (J.tr) { const f = new Float32Array(1), u = new Uint32Array(f.buffer), fh = (h, v) => { f[0] = v; return Math.imul(h ^ u[0], 16777619) >>> 0; }; let h = J.hc || 2166136261; for (const v of cam.matrixWorld.elements) h = fh(h, v); J.hc = h; let w = J.hw || 2166136261; const S2 = L.R.combat.sim(); if (S2) for (const v of [S2.p.x, S2.p.z, S2.e.x, S2.e.z, S2.gt || 0]) w = fh(w, v); J.hw = w; }   /* 跡：カメラの行列と模擬の毎コマの指紋（積み上げ） */ if (!on) { J.prev = null; continue; }
            const hp = L.hero.root.getWorldPosition(new T()), cp = fin && C.outP ? C.outP.clone() : cam.position.clone(), d = fin && C.outD ? C.outD.clone() : cam.getWorldDirection(new T()), shk = !!(L.clash && L.clash.act && L.clash.act.length) || !!(L.heavy && (L.heavy.low || L.heavy.bc)),   /* sk_heavy のボスの見上げ（low）・ボスのとどめの画（bc）もカメラを差し替える演出の層＝数えない */ cur = { hp, cp, d, cine: !!C.cine, cuts: C.stat.cuts, cn: S ? S.camCutN : 0, mode: S ? S.mode : '', shk, v: null }, q = J.prev; J.prev = cur;
            cur.lp = cp.clone().sub(hp); cur.lr = cp.clone().sub(L.ride.position); if (q) { cur.v = cur.lp.clone().sub(q.lp); cur.vr = cur.lr.clone().sub(q.lr); }   // 主人公から見た動きと道（乗り物）から見た動きの両方を持つ
            if (!q || q.cine || cur.cine || q.cuts !== cur.cuts || q.cn !== cur.cn || cur.mode === 'title' || cur.shk || q.shk) { cur.v = null; continue; }   // 除くコマの動き（切りの跳びを含む）は次のコマの比べに使わない
            if (!q.v) continue; J.n++;
            const m = Math.min(cur.v.distanceTo(q.v), q.vr && cur.vr ? cur.vr.distanceTo(q.vr) : 1e9),   /* 主人公から見ても道から見ても急に変わった時だけ（主人公だけが跳ぶ＝入りで置き直す・道の基準の付け替え＝主人公とカメラが一緒に跳ぶ は、カメラの跳びではない） */   /* 跳び＝動きの急な変わり（前のコマの動きとの差）。なめらかな回り込みは速くても数えない */ a = Math.acos(Math.max(-1, Math.min(1, d.dot(q.d)))) * 57.2958;
            const sn = { rl: C.stat.rateLimN || 0, tk: C.stat.trKeep || 0, sw: C.stat.swingCut || 0, fa: C.stat.faceN || 0, ar: C.stat.arriveN || 0 }, ps = J.ps || sn; J.ps = sn;
            if ((m > 1.0 || a > 12) && J.ev.length < 12) J.ev.push({ t: +L.R.time.real.toFixed(2), mode: cur.mode, m: +m.toFixed(2), a: +a.toFixed(1), gl: C.gl ? (C.gl.orbit ? 'orbit' : 'gl') : '', glt: C.gl ? +C.gl.t.toFixed(3) : null, arr: !!C.arr, cuts: cur.cuts, drop: !!(C.cine && C.cine.drop), face: !!C.faceOn, eb: !!C.eBehind, ebK: +(C.ebK || 0).toFixed(2), fz: +(C.fz || 0).toFixed(2), sideW: +(C.sideW || 0).toFixed(2), d: Object.fromEntries(Object.keys(sn).map((k) => [k, sn[k] - ps[k]])), pa: S && S.pa ? S.pa.kind : '', G: !!(S && S.G), sc: +(L.R.time.scale || 1).toFixed(2) });
            if (m > J.maxM || a > J.maxA) { J.maxM = Math.max(J.maxM, m); J.maxA = Math.max(J.maxA, a); J.worst = { t: +L.R.time.real.toFixed(2), mode: cur.mode, m: +m.toFixed(2), a: +a.toFixed(1) }; } } }, [g >= t0 * 10, !!process.env.QA_J1_OWN]); }
      const o = await p.evaluate(() => { const J = window.__j1; return { n: J.n, maxM: +J.maxM.toFixed(2), maxA: +J.maxA.toFixed(1), worst: J.worst, ev: J.ev, tr: J.tr, stuck: (window.__qa && window.__qa.stuck) || 0, seam: J.tr ? (window.__slice.SEAM.log || []).map((x) => ({ role: x.role, sph: x.sph, tex: x.tex, shown: x.shown, n: x.n, at: x.at, waited: x.waited })) : null }; }); if (o.tr) { fs.writeFileSync(`${process.env.QA_J1_TRACE}_S${n}.json`, JSON.stringify(o.tr)); fs.writeFileSync(`${process.env.QA_J1_TRACE}_S${n}_seam.json`, JSON.stringify(o.seam)); o.trN = o.tr.length; } delete o.tr; delete o.seam; const ok = o.maxM <= 1.0 && o.maxA <= 12; if (!ok) pass = false; v['S' + n] = Object.assign(o, { ok }); await p.context().close(); }
    return { pass, v, need: '遊びの中（寄せ・数えた切り・当たりの揺れの外）で、カメラの動きの 1 コマの急な変わり ≤ 1.0m・向きの回り ≤ 12°' }; },
  E1_cam_edge: async (b) => { const v = {}; let pass = true;
    for (const n of (process.env.QA_STAGES || '1,2,3,4,5,6,7').split(',')) { const r = await Q.openQA(b, `stage=${n}&autostart&bot=human&seed=5&q=low&fresh&ready=all`, {}); const p = r.p; await Q.wait(p, 600);
      const o = await p.evaluate((sec) => { const L = window.__slice, C = L.cam, O = C.occ; let nf = 0, nw = 0, hit = 0, xMax = 0, xF = 0, at = -1;
        for (let i = 0; i < sec * 60; i++) { const S = L.R.combat.sim(); if (S && S.p) S.p.x = (Math.floor(i / 30) % 2 ? 1 : -1) * 4.5; L.tick(1 / 60, false); if (C.cine) continue; if ((C.sideW || 0) > 0.05 || (C.lnA && C.lnA.v > 0.01) || (C.gl && C.gl.orbit)) { nw++; const Xw = Math.abs(L.camera.position.x - L.ride.position.x); if (Xw > xF) xF = Xw; continue; } nf++;   /* cam.js 527：戦いの既定の画（sideW）・S6 の水路の帯（lnA）・組の切り替わりの回り込み（gl.orbit、CM 1e150dcf 以降）は留めを掛けない作り＝数えない（CM と決めた 2026-12-12） */
          const cp = L.camera.position, rp = L.ride.position, X = cp.x - rp.x; if (Math.abs(X) > xMax) { xMax = Math.abs(X); at = i; }
          if (O && O.ok) { const fw = L.camera.getWorldDirection(cp.clone()), Y = cp.y - rp.y, Z = -(cp.z - rp.z), vx = fw.x, vz = -fw.z, vl = Math.hypot(vx, vz) || 1, vy = fw.y / vl; let h = false;
            for (const a of [-0.22, 0, 0.22]) { const c = Math.cos(a), s2 = Math.sin(a), rx = (vx * c + vz * s2) / vl, rz = (-vx * s2 + vz * c) / vl; for (const dy of [-0.45, 0, 0.4]) for (const d of [0.7, 1.5]) if (O.at(X + rx * d, Y + (vy + dy) * d, Z + rz * d, 0, 0.05)) h = true; } if (h) hit++; } }
        return { nf, skipFight: nw, xMaxFight: +xF.toFixed(2), near: +(hit / Math.max(1, nf)).toFixed(3), xMax: +xMax.toFixed(2), at }; }, 20);
      o.ok = o.xMax <= 3.5; if (!o.ok) { pass = false; await Q.shot(p, path.dirname(OUT), 'regress_E1_s' + n); } v['S' + n] = o; await p.context().close(); }
    return { pass, v, need: '道を走る画のカメラ |x| ≤ 3.5 m（留め 3.4＋揺れの余り、全ステージ）。戦いの既定の画の |x|（xMaxFight）と near は数だけ' }; },
  // R1 QA（5 巡目）：道と地面が尽きる。高低差の無いステージ（S1〜S5・環）は、道と地面を 1 本の長い帯（main.js の opt.roadLen＝3,200 m）で敷き、街だけを繰り返す。
  //   流れ ~10.5 m/s で約 300 秒走ると帯の先を越え、道の所に空が見える（通しの S1 で 300 秒から終わりまで。S3・S4・S5 も同じ）。
  //   測り：各ステージを開いた所で、道（world.meshes.road）と地面（gnd）の帯の先（世界の z の最小）までの距離 ÷ 今の流速＝道が続く秒。高低差のステージ（world.follow）は帯が主人公について動く＝無限。
  //   どのステージも 1,200 秒（20 分）以上なら PASS。通しで実際に見た値は docs/154 §9
//   帯を送るステージ（world.loop、AR6 の直し）は、乗り物を 25km 先へ送って数コマ後に、帯が主人公の前 1,000m・後ろ 200m 以上を覆えば無限とみなす
  R1_road_end: async (b) => { const v = {}; let pass = true;
    for (const n of (process.env.QA_STAGES || '1,2,3,4,5,6,7,ring').split(',')) { const r = await Q.openQA(b, (n === 'ring' ? 'ring=1' : 'stage=' + n) + '&autostart&seed=7&q=low&ready=all', {}); const p = r.p; await Q.wait(p, 600); await Q.tick(p, 120, false);
      const o = await p.evaluate(() => { const L = window.__slice, W = L.world, R = L.R, T = L.THREE, cz = L.ride.position.z + L.hero.root.position.z; if (W.follow) return { follow: true, sec: Infinity };
        const end = (k) => { const m = W.meshes[k]; if (!m) return null; m.geometry.computeBoundingBox(); m.updateMatrixWorld(true); const bb = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld); return bb.min.z; };
        const ez = Math.max(end('road') ?? -Infinity, end('gnd') ?? -Infinity), sp = (R.cfg.speed || 7) * Math.max(1, (R.state && R.state.tierSpd) || 1) * 1.5;   /* 速さの段の上（約 1.5 倍）で見積もる */
        return { follow: false, endZ: Math.round(ez), heroZ: Math.round(cz), m: Math.round(cz - ez), speed: +sp.toFixed(1), sec: Math.round((cz - ez) / sp) }; });
      if (!o.follow) { const far = await p.evaluate(() => { const L = window.__slice; return !!(L.world.loop && L.shiftTravel); }); if (far) {   // 帯を送るステージ（world.loop、docs/154 Q9 の直し）：乗り物を 25km 先へ送り、数コマ進めた後に帯が主人公の前後を覆うかを測る
          await p.evaluate(() => window.__slice.shiftTravel(25000)); await Q.tick(p, 6, false);
          const o2 = await p.evaluate(() => { const L = window.__slice, W = L.world, cz = L.ride.position.z + L.hero.root.position.z, bb = (k) => { const m = W.meshes[k]; m.geometry.computeBoundingBox(); m.updateMatrixWorld(true); return m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld); };
            const r = bb('road'), g = W.meshes.gnd ? bb('gnd') : r; return { heroZ: Math.round(cz), ahead: Math.round(cz - Math.max(r.min.z, g.min.z)), behind: Math.round(Math.min(r.max.z, g.max.z) - cz) }; });
          o.after25km = o2; o.loop = true; if (o2.ahead >= 1000 && o2.behind >= 200) o.sec = Infinity; } }   // 前 1,000m・後ろ 200m 以上を覆えば、帯は尽きない（送りは主人公の z だけで決まる）
      o.ok = o.sec >= 1200; if (!o.ok) pass = false; v[n === 'ring' ? 'Sring' : 'S' + n] = o; await p.context().close(); }
    return { pass, v, need: '道と地面が 1,200 秒以上続く（全ステージ）' }; },
  // B1：ボス戦でも命 ＋1 で起き上がる（オーナー 2026-12-16、docs/01。前は 2026-12-11 の「ボス戦では起き上がらない」を見ていた）。国宝刀を装備し、主の戦い（?set=boss）で触れずに打たれて倒れる。
  //   起き上がり（S.rv）が 1 コマ以上あり、その後に負けの画（「もう一度」）が出れば PASS。S1〜S7。道中で起き上がる事は qa_sweep revive で見る
  B1_boss_revive: async (b) => { const v = {}; let pass = true;
    for (const n of (process.env.QA_STAGES || '1,2,3,4,5,6,7').split(',')) { const r = await Q.openQA(b, `stage=${n}&set=boss&seed=7&q=low&ready=all`, { init: Q.seed(ALL, Q.META()) }); const p = r.p, pg = p.shellPage || p; await Q.wait(p, 600);
      await p.evaluate(() => { const W = window.RIDE.swords, s2 = W.TABLE.find((x) => x.tier === W.LIFE_TIER); const P = W.state(); P.own[s2.id] = { n: 1, togi: 0, at: 0 }; P.eq = s2.id; W.save(); }); await pg.reload(); await Q.wait(p, 1500); await Q.waitReady(p); await Q.wait(p, 600);
      await p.evaluate(() => { const C = window.RIDE.combat; C.bot(false); C.CFG.K.dmg = 6; }); let rv = 0, dead = false;
      for (let i = 0; i < 600 && !dead; i++) { await Q.tick(p, 10, false); const c = await p.evaluate(() => { const S = window.RIDE.combat.sim(); return { rv: !!(S && S.rv), m: S && S.mode, ph: window.RIDE.state.phase }; }); if (c.rv) rv++; if (c.m === 'defeat' || c.ph === 'over') dead = true; }
      let btn = false; for (let i = 0; i < 40 && dead && !btn; i++) { await Q.wait(p, 250); btn = await p.evaluate(() => [...document.querySelectorAll('button')].some((x) => /もう一度/.test(x.textContent) && x.getBoundingClientRect().height > 0)); }
      const lifeLeft = await p.evaluate(() => (window.RIDE.combat.lifeLeft ? window.RIDE.combat.lifeLeft() : null)); const ok = dead && rv > 0 && btn; if (!ok) pass = false;
      v['S' + n] = { dead, rvTicks: rv * 10, retryShown: btn, lifeLeft, ok }; await p.context().close(); }
    return { pass, v, need: '国宝刀ならボス戦でも 1 回起き上がり、その後に負けの画（全ステージ）' }; },
  // F1 QA（8 巡目、人の目の件 Q10）：遊びの中で、寄せ・回り込みでない普通の戦いの画で、主人公の体がカメラ側を向く（肩の線から 135° 超）コマの割合。
  //   人の目では「主人公が前を向く」と見える（返し斬り・崩した後・相手を跳び越えた後に多い）。S1・S4 を種 7・11・23 で 60 秒ずつ、0.1 秒ごと（stalk〜broken）。
  //   定義の変更（統括 2026-12-13、CM が入れた。docs/155 §11）：主人公の技が回転の技（S.pa.def.spin：slash3・dash・counter・mawari・kaze）の間のコマは数えない。線は 1%、判定は種 3 つの割合の平均（1 つの種では揺れる）。
  //   F1s（新）：回転の技の一回（S.pa が同じ間）ごとに、毎コマ（1/60 秒）胸がカメラを向く（body ≥ 145°＝カメラの向きの逆から ±35°）連続の最長が、実時間で 0.15 秒以下。参考の測り tools/cam_spin.js と同じ
  F1_fight_face: async (b) => { const v = {}; let pass = true;
    for (const n of (process.env.QA_F1_STAGES || '1,4,7').split(','))   /* S7 も既定に（門に S7 がある。docs/155 §20） */ { const pcts = [], spins = [], fronts = []; let tot = 0, front = 0, shot = 0;
      for (const seed of (process.env.QA_F1_SEEDS || '7,11,23').split(',')) { const r = await Q.openQA(b, `stage=${n}&autostart&seed=${seed}&q=low&ready=all&god=1${process.env.QA_F1_Q ? '&' + process.env.QA_F1_Q : ''}`, { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 600); await p.evaluate(() => window.RIDE.combat.bot(true, 'human'));
        await p.evaluate(() => { window.__f1 = { spins: [], tot: 0, front: 0, cur: null, nf: 0, fr: [] }; });
        for (let i = 0; i < 600; i++) { const nf = await p.evaluate(() => { const L = window.__slice, C = L.cam, cam = L.camera, T = cam.position.constructor, HB = L.hero.vrm && L.hero.vrm.humanoid, bn = (k) => (HB ? HB.getRawBoneNode(k) : null), out = window.__f1, f0 = out.front;
            const body = () => { const ls = bn('leftShoulder') || bn('leftUpperArm'), rs = bn('rightShoulder') || bn('rightUpperArm'); if (!ls || !rs) return null; const rr = rs.getWorldPosition(new T()).sub(ls.getWorldPosition(new T())), f = new T(0, 1, 0).cross(rr); f.y = 0; if (f.lengthSq() < 1e-6) return null; f.normalize(); const cf = cam.getWorldDirection(new T()); cf.y = 0; cf.normalize(); return Math.acos(Math.max(-1, Math.min(1, f.dot(cf)))) * 57.2958; };
            for (let k = 0; k < 6; k++) { const S = L.R.combat.sim(); if (S) S.p.P = 0; L.tick(1 / 60, false); if (!S) continue;
              const spin = !!(S.pa && S.pa.def && S.pa.def.spin), view = !C.cine && !(C.gl && C.gl.orbit) && /^(stalk|approach|attack|staggered|retreat|open|broken)$/.test(S.mode);
              if (spin && view) { const bd = body(); if (bd == null) continue; if (!out.cur || out.cur.pa !== S.pa) { out.cur = { pa: S.pa, kind: S.pa.kind, run: 0, longest: 0 }; out.spins.push(out.cur); } { const hp = L.hero.root.getWorldPosition(new T()), ep = L.enemy.root.getWorldPosition(new T()), cf = cam.getWorldDirection(new T()); (out.cur.tr || (out.cur.tr = [])).push([+(S.gt - S.pa.t0).toFixed(3), Math.round(bd), Math.round(Math.abs(Math.atan2(cf.x * (ep.z - hp.z) - cf.z * (ep.x - hp.x), cf.x * (ep.x - hp.x) + cf.z * (ep.z - hp.z))) * 57.3), S.mode, +(L.R.time.scale || 1).toFixed(2)]); }   /* tr：コマごとの [技の時刻, 胸, 相手の角（カメラの前から）, 局面, 時の速さ]。超えた回だけ出す */ if (bd >= 145) { if (!out.cur.run) out.cur.rt0 = +(S.gt - S.pa.t0).toFixed(3); out.cur.run += 1 / 60; if (out.cur.run > out.cur.longest) { out.cur.lt = [out.cur.rt0, +(S.gt - S.pa.t0).toFixed(3)]; out.cur.sc = +(L.R.time.scale || 1).toFixed(2); out.cur.at = +L.R.time.real.toFixed(1); } out.cur.longest = Math.max(out.cur.longest, out.cur.run); } else out.cur.run = 0; }
              else { out.cur = null; if (view && k === 5) { const bd = body(); if (bd != null) { out.tot++; if (bd > 135) { out.front++; if (out.fr.length < 30) out.fr.push({ t: +L.R.time.real.toFixed(1), m: S.mode, rxz: [+L.hero.root.rotation.x.toFixed(2), +L.hero.root.rotation.z.toFixed(2)], hv: (L.heavy && L.heavy.stat && L.heavy.stat.last) ? L.heavy.stat.last.who : '', pa: S.pa ? S.pa.kind : '', G: !!S.G, face: !!C.faceOn, eb: !!C.eBehind, sw: +(C.sideW || 0).toFixed(2), bd: Math.round(bd), eCam: (() => { const cf = cam.getWorldDirection(new T()); const hp = L.hero.root.getWorldPosition(new T()), ep = L.enemy.root.getWorldPosition(new T()); const dx = ep.x - hp.x, dz = ep.z - hp.z; return Math.round(Math.atan2(cf.x * dz - cf.z * dx, cf.x * dx + cf.z * dz) * 57.3); })(), gY: Math.round((C.gY || 0) * 57.3), rs: C.roadSg, fz: +(C.fz || 0).toFixed(2) }); } } } } }
            return out.front > f0; });
          if (nf && shot < 2) { await Q.shot(p, path.dirname(OUT), 'regress_F1_s' + n + '_' + shot); shot++; } }
        const o = await p.evaluate(() => ({ fr: window.__f1.fr, tot: window.__f1.tot, front: window.__f1.front, spins: window.__f1.spins.map((x) => ({ kind: x.kind, longest: +x.longest.toFixed(3), lt: x.lt, sc: x.sc, at: x.at, tr: x.longest > 0.1501 ? x.tr : undefined })) }));
        if (o.fr.length) fronts.push(...o.fr.map((x) => Object.assign({ seed }, x))); tot += o.tot; front += o.front; pcts.push(o.tot ? 100 * o.front / o.tot : 0); spins.push(...o.spins.map((x) => Object.assign({ seed }, x))); await p.context().close(); }
      const pct = +(pcts.reduce((a, x) => a + x, 0) / pcts.length).toFixed(2), sMax = Math.max(0, ...spins.map((x) => x.longest)), sOver = spins.filter((x) => x.longest > 0.1501).length, lim = F1_MAX['S' + n] ?? 1, ok = pct <= lim; if (!ok) pass = false;
      v['S' + n] = { frames: tot, front, pct, max: lim, pctSeeds: pcts.map((x) => +x.toFixed(2)), spins: spins.length, spinOver: sOver, spinMax: +sMax.toFixed(3), ok, overs: spins.filter((x) => x.longest > 0.1501).slice(0, 10), fronts: fronts.slice(0, 20) }; }
    F1_LAST = v; return { pass, v, need: 'F1：回転の技の間を除いた普通の戦いの画で主人公がカメラ側を向くコマが、ステージごとの上限以下（種 7・11・23 の平均。S1 1.5%・S4 1%・S7 3%＝docs/01 2026-12-13 の門。QA_F1_MAX で替えられる）。回転の技の間（F1s）は下の F1s_spin_face' }; },
  // F1s CM（統括 2026-12-14、docs/155 §20）：F1 から回転の技の間の測りを分けた（F1 の門を docs/01 の改めた門に合わせた時、既知の F1s の超えで F1 がいつも FAIL になり、本物の後退が見えなくなるため）。
  //   回転の技の一回ごとに、胸がカメラを向く（±35°）連続 ≤ 0.15 秒（実時間）。F1 と同じ走りの結果を使う（F1 を回していなければ回す）
  F1s_spin_face: async (b) => { if (!F1_LAST) await CHECKS.F1_fight_face(b); const v = {}; let pass = true;
    for (const k in F1_LAST) { const x = F1_LAST[k], ok = x.spinOver === 0; if (!ok) pass = false; v[k] = { spins: x.spins, spinOver: x.spinOver, spinMax: x.spinMax, ok, overs: x.overs }; }
    return { pass, v, need: 'F1s：回転の技の一回ごとに、胸がカメラを向く（±35°）連続 ≤ 0.15 秒（実時間）。S1・S4・S7 × 3 種' }; },
  // F2 CM（統括 2026-12-13、docs/155 §16）：主人公が画の外のコマ。F1 は体の向きしか見ないので、向きを回して主人公を画の外へ出す手（docs/155 §15 の肩越しの回り直し）を見逃した。
  //   F1 と同じ開き方（S1・S4・S7 × 種 7・11・23、60 秒、bot human）で、0.1 秒ごとに、戦いの型の間（寄せ・とどめの画 C.cine の外。回り込みの振り C.gl の間は数える）、主人公の腰と頭の両方が画の外（錐台の外）のコマを数える。
  //   門：各ステージで 3 つの種の合計が上限以下（上限は main 00a28420 の前の数。QA_F2_MAX=S1:5,S4:6,S7:9 で替えられる）。増えたら FAIL
  F2_hero_in_frame: async (b) => { const v = {}; let pass = true; const MAX = Object.assign({ S1: F2_MAX.S1, S4: F2_MAX.S4, S7: F2_MAX.S7 }, Object.fromEntries((process.env.QA_F2_MAX || '').split(',').filter(Boolean).map((x) => { const [k, n] = x.split(':'); return [k, +n]; })));
    for (const n of (process.env.QA_F2_STAGES || '1,4,7').split(',')) { let tot = 0, off = 0; const at = [], seeds = [];
      for (const seed of (process.env.QA_F1_SEEDS || '7,11,23').split(',')) { const r = await Q.openQA(b, `stage=${n}&autostart&seed=${seed}&q=low&ready=all&god=1${process.env.QA_F1_Q ? '&' + process.env.QA_F1_Q : ''}`, { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 600); await p.evaluate(() => window.RIDE.combat.bot(true, 'human'));
        await p.evaluate(() => { window.__f2 = { tot: 0, off: 0, at: [] }; });
        for (let i = 0; i < 600; i++) await p.evaluate(() => { const L = window.__slice, C = L.cam, cam = L.camera, T = cam.position.constructor, HB = L.hero.vrm && L.hero.vrm.humanoid, o = window.__f2;
          for (let k = 0; k < 6; k++) { const S = L.R.combat.sim(); if (S) S.p.P = 0; L.tick(1 / 60, false); if (!S || k < 5 || !HB) continue;
            if (C.cine || !/^(stalk|approach|attack|staggered|retreat|open|broken)$/.test(S.mode)) continue; cam.updateMatrixWorld(true);
            const q = ['hips', 'head'].map((x) => HB.getRawBoneNode(x)).filter(Boolean).map((x) => x.getWorldPosition(new T()).project(cam)); if (!q.length) continue; o.tot++;
            if (!q.some((w) => w.z < 1 && Math.abs(w.x) <= 1 && Math.abs(w.y) <= 1)) { o.off++; if (o.at.length < 20) o.at.push({ t: +L.R.time.real.toFixed(1), m: S.mode, gl: C.gl ? (C.gl.eb ? 'eb' : C.gl.orbit ? 'orb' : 'g') : '', G: !!S.G }); } } });
        const o = await p.evaluate(() => window.__f2); tot += o.tot; off += o.off; seeds.push(o.off); at.push(...o.at.map((x) => Object.assign({ seed }, x))); await p.context().close(); }
      const k = 'S' + n, ok = off <= (MAX[k] ?? 0); if (!ok) pass = false; v[k] = { frames: tot, off, max: MAX[k], seeds, ok, at: at.slice(0, 20) }; }
    return { pass, v, need: 'F2：戦いの画（寄せ・とどめの画の外、回り込みの振りは含む）で主人公の腰と頭の両方が画の外のコマ数が、S1・S4・S7 の各 3 種の合計で上限（main の数）以下' }; },
  // F3 CM（統括 2026-12-14、AU 監査 A7・docs/155 §19）：始まり（戦いの型に入ってから 3 秒）と、とどめの寄せ（C.cine.f0＝C.issen の画）の全コマで、主人公の腰と頭の両方が画の内か。
  //   F2 は寄せの画を数えないので、AU の監査の 2 つの崩れ（始まりの迎えの画で主人公が画の縁の外・とどめの背の画に主人公がいない）を見逃した。S1・S4・S7 × 種 7・11・23、30 秒、bot human。1 コマでも外なら FAIL
  F3_hero_start_kill: async (b) => { const v = {}; let pass = true;
    for (const n of (process.env.QA_F3_STAGES || '1,4,7').split(',')) { let st = 0, ki = 0, bad = 0; const at = [];
      for (const seed of (process.env.QA_F1_SEEDS || '7,11,23').split(',')) { const r = await Q.openQA(b, `stage=${n}&autostart&seed=${seed}&q=low&ready=all&god=1${process.env.QA_F1_Q ? '&' + process.env.QA_F1_Q : ''}`, { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 600); await p.evaluate(() => window.RIDE.combat.bot(true, 'human'));
        await p.evaluate(() => { window.__f3 = { st: 0, ki: 0, bad: 0, at: [], t0: null }; });
        for (let i = 0; i < 300; i++) await p.evaluate(() => { const L = window.__slice, C = L.cam, cam = L.camera, T = cam.position.constructor, HB = L.hero.vrm && L.hero.vrm.humanoid, o = window.__f3;
          for (let k = 0; k < 6; k++) { const S = L.R.combat.sim(); if (S) S.p.P = 0; L.tick(1 / 60, false); if (!S || k < 5 || !HB) continue;
            if (o.t0 == null && /^(arrive|intro|stalk|approach)$/.test(S.mode)) o.t0 = L.R.time.real; const rt = o.t0 == null ? null : L.R.time.real - o.t0, isSt = rt != null && rt <= 3, isKi = !!(C.cine && C.cine.f0); if (!isSt && !isKi) continue;
            cam.updateMatrixWorld(true); const q = ['hips', 'head'].map((x) => HB.getRawBoneNode(x).getWorldPosition(new T()).project(cam)), inF = (w) => w.z < 1 && Math.abs(w.x) <= 1 && Math.abs(w.y) <= 1; if (isSt) o.st++; if (isKi) o.ki++;
            if (!(inF(q[0]) && inF(q[1]))) { o.bad++; if (o.at.length < 20) o.at.push({ t: +L.R.time.real.toFixed(1), m: S.mode, kind: isSt ? 'start' : 'kill' + C.cine.idx, hip: [+q[0].x.toFixed(2), +q[0].y.toFixed(2)], head: [+q[1].x.toFixed(2), +q[1].y.toFixed(2)] }); } } });
        const o = await p.evaluate(() => window.__f3); st += o.st; ki += o.ki; bad += o.bad; at.push(...o.at.map((x) => Object.assign({ seed }, x))); await p.context().close(); }
      const ok = bad === 0 && ki > 0; if (!ok) pass = false; v['S' + n] = { start: st, kill: ki, bad, ok, at: at.slice(0, 20) }; }
    return { pass, v, need: 'F3：始まり 3 秒と、とどめの寄せの全コマで、主人公の腰と頭が画の内（外のコマ 0）。S1・S4・S7 × 3 種' }; },
  // Q4 QA：ステージ選択の地図で、右上の縦書きの見出し「ステージ」と帯の地名が重なって読めない。測り：地図を上から下まで送り、見出しと地名の箱が重なった数。0 なら PASS
  // Q6 QA（2 巡目）：後ろへ滑り続けると、相手から何十〜何百 m 離れても戦いが続く（S3 で 800 m）。決め（docs/01 2026-12-12 Q6）：約 12 m を超えたら相手が板で追い、約 25 m を硬い上限。
  //   測り：S2・S3 を seed 11 で、bot human で 600 コマの後 runner（後ろへ滑り続ける）で 30 秒。主人公と相手の間の最大（戦いの間の模擬の距離）。S2・S3 とも ≤ 25 m なら PASS（DJ、docs/149 §10）
  Q6_gap_cap: async (b) => { const v = {}; let pass = true;
    for (const n of [2, 3]) { const r = await Q.openQA(b, 'stage=' + n + '&autostart&seed=11&q=low', { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 600);
      await p.evaluate(() => window.RIDE.combat.bot(true, 'human')); await Q.tick(p, 600, false); await p.evaluate(() => { window.RIDE.combat.bot(true, 'runner'); window.__gapMax = 0; window.__chase = 0; window.RIDE.bus.on('k', (e) => { if (e && e.type === 'chase') window.__chase++; }); });
      for (let i = 0; i < 60; i++) { await Q.tick(p, 30, false); await p.evaluate(() => { const S = window.RIDE.combat.sim(); if (S && !S.fightOver) window.__gapMax = Math.max(window.__gapMax, Math.hypot(S.e.x - S.p.x, S.e.z - S.p.z)); }); }
      const g = await p.evaluate(() => ({ gapMax: +window.__gapMax.toFixed(1), chases: window.__chase })); v['S' + n] = g; if (!(g.gapMax <= 25)) pass = false; await p.context().close(); }
    return { pass, v, need: '後ろへ滑り続けても、間の最大 ≤ 25 m（S2・S3）' }; },
  Q4_map_head: async (b) => {   // 帯（S3・S4）を選んでから送る
    const r = await Q.openQA(b, 'q=low&seed=7', { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 1500); await Q.tapSel(r, '.kz-home .ent', 'ステージ'); await Q.wait(p, 1200);
    for (const k of ['3', '4']) { await p.evaluate((k) => { const m = document.querySelector('.kz-map .bd[data-k="' + k + '"]'); if (m) m.scrollIntoView({ block: 'center' }); }, k); await Q.wait(p, 300); await Q.tapSel(r, '.kz-map .bd[data-k="' + k + '"]', null, { must: false }); await Q.wait(p, 900); }   // 帯を選ぶと帯が伸び、送れる幅が増える（重なりはこの時に出た）
    const v = await p.evaluate(async () => { const sc = document.querySelector('.kz-map .mp'), hd = document.querySelector('.kz-map .head'); if (!sc || !hd) return { none: 1 }; const hit = []; const H = hd.getBoundingClientRect();
      for (let y = 0; y <= sc.scrollHeight; y += 40) { sc.scrollTop = y; await new Promise((f) => requestAnimationFrame(() => f())); await new Promise((f) => setTimeout(f, 300)); if (+getComputedStyle(hd).opacity < 0.1) continue;   // 見出しが消えている間は重なっても読める
        for (const n of document.querySelectorAll('.kz-map .bd .nm .t')) { const a = n.getBoundingClientRect(); if (a.width && a.left < H.right && a.right > H.left && a.top < H.bottom && a.bottom > H.top) hit.push(n.textContent + '@' + y); } }
      return { n: hit.length, hit: [...new Set(hit)].slice(0, 6) }; });
    await p.context().close(); return { pass: !v.none && v.n === 0, v, need: '見えている見出しと地名の重なり 0' }; },
  // Q5 QA（docs/154 §6.3）：保存（進み・成長・刀）が読めない形だと、黙って初めの値（Lv 1・玉鋼 0・無銘だけ）に戻っていた。直し：savekeep.js（docs/157）。
  //   測り：(1) 用意した保存で起動 → 4 つの鍵（進み・成長・刀・復活の札）を読めない形に壊して読み直す → 4 つとも最後に読めた値（Lv・玉鋼・装備・クリア数・札の数）に戻り、記録（kazekiri.recover.log）に how=ok が 4 件、壊れた写し .bad が残る。購入の台帳の二重付与は app/scripts/iap-check.mjs の 8 番
  //         (2) 成長の控え（.ok）も消して壊す → 成長だけ初めの値（Lv 1）、記録に how=fresh。進み・刀はそのまま。どれも落ちない（errs 0）
  Q5_save_recover: async (b) => {
    const SW = '{"v":1,"eq":"kunikuzushi","own":{"mumei":{"n":1,"togi":0,"at":0},"kunikuzushi":{"n":2,"togi":3,"at":0}}}';
    const r = await Q.openQA(b, 'q=low&seed=7', { init: Q.seed(ALL, Q.META({ lv: 23, tama: 4321 }), `localStorage.setItem('kazekiri.swords.v1', ${JSON.stringify(SW)}); localStorage.setItem('kazekiri.cont.v1', '{"v":1,"n":3,"bought":2,"got":1}');`) }); const p = r.p; await Q.wait(p, 1500);
    const state = () => p.evaluate(() => { const R = window.RIDE, L = localStorage, pr = (() => { try { return JSON.parse(L.getItem('kazekiri.progress.v1')); } catch (e) { return null; } })();
      let log = []; try { log = JSON.parse(L.getItem('kazekiri.recover.log') || '[]'); } catch (e) { /* */ }
      const cn = (() => { try { return JSON.parse(L.getItem('kazekiri.cont.v1')).n; } catch (e) { return null; } })();   // 復活の札の持ち数（Web では R.cont.n() が無限なので保存の値を読む）
      return { lv: R.meta && R.meta.lv(), tama: R.meta && R.meta.tama(), eq: R.swords && R.swords.eqId(), cont: cn, cleared: pr && pr.cleared ? Object.keys(pr.cleared).length : -1,
        ok: ['progress', 'meta', 'swords'].filter((k) => L.getItem('kazekiri.' + k + '.v1.ok')).length, bad: ['progress', 'meta', 'swords'].filter((k) => L.getItem('kazekiri.' + k + '.v1.bad')).length, log: log.map((x) => x.key.replace('kazekiri.', '') + ':' + x.how) }; });
    const reload = async () => { await r.page.reload(); await Q.wait(p, 1500); await Q.waitReady(p); await Q.wait(p, 800); };
    const a = await state();
    await p.evaluate(() => { const L = localStorage; L.setItem('kazekiri.progress.v1', '{"v":1,"cleared":{"1":1'); L.setItem('kazekiri.meta.v1', 'tama=9'); L.setItem('kazekiri.swords.v1', '{"v":2}'); L.setItem('kazekiri.cont.v1', '{"n":'); L.removeItem('kazekiri.recover.log'); });
    await reload(); const c = await state();
    await p.evaluate(() => { const L = localStorage; L.setItem('kazekiri.meta.v1', '{"lv":'); L.removeItem('kazekiri.meta.v1.ok'); L.removeItem('kazekiri.recover.log'); });
    await reload(); const d = await state();
    await p.context().close();
    const pass1 = a.lv === 23 && a.tama === 4321 && a.eq === 'kunikuzushi' && a.cleared === 7 && a.cont === 3 && a.ok === 3 && c.lv === a.lv && c.tama === a.tama && c.eq === a.eq && c.cleared === a.cleared && c.bad === 3 && c.cont === 3 && c.log.filter((x) => /:ok$/.test(x)).length === 4;
    const pass2 = d.lv === 1 && d.tama === 0 && d.eq === 'kunikuzushi' && d.cont === 3 && d.cleared === 7 && d.log.length === 1 && d.log[0] === 'meta.v1:fresh';
    return { pass: pass1 && pass2 && !r.errs.length, v: { before: a, broken3: c, brokenNoBackup: d, errs: r.errs.length, errsTop: r.errs.slice(0, 3) }, need: '壊した 3 鍵が最後に読めた値へ戻る・記録 ok×3／控えも無い鍵だけ初めの値・記録 fresh' }; },
  // R3・R4 オーナー（2026-12-12）：「一時停止でホーム行ったらステージ内の連勝ストップするくない？」。直し：js/run.js（docs/159）。折衷（統括 2026-12-12）の 2 つを確かめる。
  //   R3 戦いの最中に出て戻る：S2 の 4 組目で相手の体幹 B＝55・体力 P＝37 にして、一時停止 →「ホーム」→ ホームの札（刻み・紅・体力の帯）→「つづきから」→ 同じ戦い・B 55・P 37・風の段が同じ。
  //      ボス：第二形（S.phase 2）で B＝40・P＝20 にして同じ往復 → 第二形・B 40・P 20。続けて負けると、続きは消える（負けの抜け道にしない）
  //   R4 戦いの外で出て戻る：S2 の 4 組目の相手を倒した直後（倒れ〜残心の間）に出る → 次の戦いの手前から、体幹 0、体力・風の段はそのまま
  R3_run_fight: async (b) => { const v = {}; let pass = true;
    { const r = await Q.openQA(b, 'stage=2&autostart&bot=human&seed=7&q=low&noteach', { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 1200);
      await runReach(p, 3); await p.evaluate(() => { window.RIDE.combat.bot(false); const S = window.RIDE.combat.sim(); S.p.P = 37; S.p.lastHit = S.gt + 999; S.e.B = 55; S.e.lastPressure = S.gt + 999; window.RIDE.combat.live.M.setTier(3, 40); }); await Q.tick(p, 4, true);
      const before = await runState(p), t = await runTrip(r), after = t.after;
      await p.evaluate(() => { window.RIDE.combat.CFG.K.dmg = 60; window.RIDE.combat.bot(false); window.__dft = 0; window.RIDE.bus.on('k', (e) => { if (e && e.type === 'defeat') window.__dft++; }); });
      for (let i = 0; i < 80 && !(await p.evaluate(() => window.__dft)); i++) { await Q.tick(p, 30, false); if (await p.evaluate(() => { const S = window.RIDE.combat.sim(); return !!(S && S.rv && S.rv.wait); })) await p.evaluate(() => window.RIDE.combat.rvTouch()); }
      const lost = await p.evaluate(() => ({ defeats: window.__dft, run: localStorage.getItem('kazekiri.run.v1') }));
      await p.context().close();
      const ap = after && after.applied;   // 戻した直後の値で比べる（再開の後は遊びが進む）
      const ok = !!(t.card && t.card.run && t.card.pick && t.card.hp && ap && ap.ei === before.ei && ap.at === 'fight' && Math.abs(ap.P - 37) < 0.6 && Math.abs(ap.B - 55) < 0.6 && ap.tier === 3 && t.hits2s === 0 && after.life === before.life && Math.abs(after.wind - before.wind) < 0.02 && lost.defeats > 0 && lost.run === null) && !r.errs.length;
      v.fight = { before, card: t.card, after, hits2s: t.hits2s, tier2s: t.tier2s, lost: { defeats: lost.defeats, runLeft: lost.run !== null }, errs: r.errs.length, ok }; if (!ok) pass = false; }
    { const r = await Q.openQA(b, 'stage=2&autostart&bot=human&seed=7&q=low&noteach', { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 1200);
      const boss = await p.evaluate(() => { const F = window.RIDE.combat.FIGHTS; for (let i = 0; i < F.length; i++) if (F[i].boss) return { ei: i, set: F[i].set, phases: F[i].E.phases || 1 }; return null; });
      await runReach(p, boss.set); await p.evaluate(() => window.RIDE.combat.bot(false));
      for (let i = 0; i < 60 && boss.phases > 1; i++) { const st = await p.evaluate(() => { const S = window.RIDE.combat.sim(); return { ph: S.phase, mode: S.mode }; }); if (st.ph >= 2 && /stalk|approach/.test(st.mode)) break; if (st.ph < 2 && /stalk|approach|attack/.test(st.mode)) await p.evaluate(() => window.RIDE.combat.sim().devKill()); await Q.tick(p, 30, false); }
      await p.evaluate(() => { const S = window.RIDE.combat.sim(); S.p.P = 20; S.p.lastHit = S.gt + 999; S.e.B = 40; S.e.lastPressure = S.gt + 999; }); await Q.tick(p, 4, true);
      const before = await runState(p), t = await runTrip(r), after = t.after; await p.context().close();
      const ap = after && after.applied, ok = !!(boss.phases > 1 && before.phase === 2 && ap && ap.ei === boss.ei && ap.phase === 2 && Math.abs(ap.B - 40) < 0.6 && Math.abs(ap.P - 20) < 0.6 && t.hits2s === 0) && !r.errs.length;
      v.boss = { boss, before, after, hits2s: t.hits2s, errs: r.errs.length, ok }; if (!ok) pass = false; }
    { const r = await Q.openQA(b, 'stage=2&autostart&bot=human&seed=7&q=low&noteach', { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 1200);   // 2 人の組の 2 人目で出る → 2 人目から（1 人目は倒したまま）
      const g2 = await p.evaluate(() => { const F = window.RIDE.combat.FIGHTS; for (let i = 1; i < F.length; i++) if (F[i].foe > 0 && !F[i].boss) return { ei: i, set: F[i].set }; return null; });
      for (let i = 0; i < 400; i++) { const st = await p.evaluate(() => { const S = window.RIDE.combat.sim(); return S ? { ei: S.ei, mode: S.mode } : null; }); if (st && st.ei >= g2.ei && /stalk|approach/.test(st.mode)) break;
        await p.evaluate(() => { const S = window.RIDE.combat.sim(); if (S && S.devKill && !/intro|arrive/.test(S.mode)) S.devKill(); }); await Q.tick(p, 30, false); }
      await p.evaluate(() => { window.RIDE.combat.bot(false); const S = window.RIDE.combat.sim(); S.p.P = 44; S.p.lastHit = S.gt + 999; S.e.B = 33; S.e.lastPressure = S.gt + 999; }); await Q.tick(p, 4, true);
      const before = await runState(p), t = await runTrip(r), ap = t.after && t.after.applied; await p.context().close();
      const ok = !!(g2 && before.ei === g2.ei && ap && ap.ei === g2.ei && ap.at === 'fight' && Math.abs(ap.B - 33) < 0.6 && Math.abs(ap.P - 44) < 0.6 && t.hits2s === 0) && !r.errs.length;
      v.second = { g2, before, applied: ap, hits2s: t.hits2s, errs: r.errs.length, ok }; if (!ok) pass = false; }
    return { pass, v, need: '戦いの最中に出て戻る：同じ戦い・体幹・ボスの形・体力・風の段・勢いの段が同じ／再開から 2 秒は打たれない／2 人の組の 2 人目なら 2 人目から／札に刻みと体力の帯／再開の後に負けたら続きは消える' }; },
  R4_run_out: async (b) => {
    const r = await Q.openQA(b, 'stage=2&autostart&bot=human&seed=7&q=low&noteach', { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 1200);
    await runReach(p, 3); await p.evaluate(() => { window.RIDE.combat.bot(false); const S = window.RIDE.combat.sim(); S.p.P = 30; S.p.lastHit = S.gt + 999; });
    await p.evaluate(() => window.RIDE.combat.live.M.setTier(2, 30));
    const ei = await p.evaluate(() => window.RIDE.combat.sim().ei); await p.evaluate(() => window.RIDE.combat.sim().devKill());
    let m = null; for (let i = 0; i < 40; i++) { await Q.tick(p, 6, false); m = await p.evaluate(() => { const S = window.RIDE.combat.sim(); return { mode: S.mode, won: !!(S.fightOver && S.fightOver.won), ei: S.ei }; }); if (m.won || /falling|victory/.test(m.mode)) break; }
    await Q.tick(p, 2, true); const before = await runState(p), t = await runTrip(r), after = t.after; await p.context().close();
    const ap = after && after.applied;   // 戻した直後の値（再開の後は遊びが進むので、その場の値で比べる）。風は倒した組の後の段（次の戦いの手前）
    const pass = !!(m && ap && ap.ei === ei + 1 && ap.at === 'out' && ap.B === 0 && Math.abs(ap.P - before.P) < 0.6 && after.wind >= before.wind - 0.01 && t.saved && ap.tier === t.saved.tier && t.saved.tier >= 2 && t.hits2s === 0) && !r.errs.length;
    return { pass, v: { exitAt: m, before, card: t.card, saved: t.saved, after, hits2s: t.hits2s, tier2s: t.tier2s, errs: r.errs.length, errsTop: r.errs.slice(0, 3) }, need: '倒した直後に出て戻る：次の戦いの手前から（体幹 0）、体力はそのまま、風は倒した組の後の段、勢いの段が戻る、再開から 2 秒は打たれない' }; },
  // K1 統括（2026-12-12）：遊びの中の風乗りの合図（金の筋、js/kazecue.js）は、予兆の光（着弾 175 ms 前の刃の閃き、fx.js）より暗いこと（docs/68 T10：予兆の光が画で一番明るい）。
  //   測り：同じステージ・同じ遊びの中で、(a) 閃きの出たコマを、閃きあり／なし（OFF.tell）で時を進めずに 4 度描き、出し消しに揃って変わる画素の輝度（tools/qa_lum.py）、(b) 合図の出たコマを、合図あり／なし（材の visible）で同じく。
  //   合図（相手がのけぞって遠い間）と閃き（相手が打つ直前）は同じコマに重ならないので、数秒違いの 2 コマで比べる。合図の 99% 点 < 閃きの 99% 点 なら PASS（tools/qa_lum.py）
  K1_kazecue_dim: async (b) => { const dir = path.dirname(OUT), py = path.join(__dirname, 'qa_lum.py'), { execFileSync } = require('child_process'); fs.mkdirSync(dir, { recursive: true });
    let pass = true; const v = {};
    for (const st of (process.env.QA_K1_STAGES || '1,4').split(',')) {   // 昼（S1）と夜（S4）
    const r = await Q.openQA(b, 'stage=' + st + '&autostart&bot=human&seed=7&q=high&skills=all&noteach', {}); const p = r.p, pg = p.shellPage || p; await Q.wait(p, 600);
    const pair = async (tag, on, off) => { const fs4 = []; for (let k = 0; k < 4; k++) { await p.evaluate(k % 2 ? off : on); await p.evaluate(() => window.__slice.tick(0, true)); const f = path.join(dir, 'k1_s' + st + '_' + tag + '_' + k + '.png'); await pg.screenshot({ path: f }); fs4.push(f); } await p.evaluate(on);   // 同じコマ（時を進めない）を 出す・消す・出す・消す
      return JSON.parse(execFileSync('python3', [py, ...fs4]).toString()); };
    // (a) 閃き：相手の技の着弾 0.03〜0.12 秒前のコマ
    let gl = null; for (let tries = 0; tries < 12 && !(gl && gl.n > 30); tries++) { const ok = await p.evaluate(() => { const L = window.__slice, C = L.R.combat; for (let f = 0; f < 60 * 30; f++) { L.tick(1 / 60, false); const S = C.sim(), a = S && S.action; if (a && !a.resolved && a.T - S.gt > 0.03 && a.T - S.gt < 0.12) return true; } return false; }); if (!ok) break;
      gl = await pair('glint', () => { window.__slice.OFF.tell = false; }, () => { window.__slice.OFF.tell = true; }); await p.evaluate(() => { window.__slice.OFF.tell = false; }); await Q.tick(p, 20, false); }
    // (b) 合図：最初に弾いた後、bot を外し、のけぞりの間に相手を 6.5 m 先へ置く（tools/kc_shots.js と同じ作り）。合図が 9 コマ続いた所
    const found = await p.evaluate(() => { const L = window.__slice, C = L.R.combat; let on = 0; for (let f = 0; f < 60 * 160; f++) { L.tick(1 / 60, false); const S = C.sim(); if (S && S.mode === 'staggered' && S.counterUntil > S.gt) { if (C.live) C.live.bot = null; const d = S.dirPE(); if (d.d < 6.0 && !S.pa) { S.e.x = S.p.x + d.x * 6.5; S.e.z = S.p.z + d.z * 6.5; } S.counterUntil = Math.max(S.counterUntil, S.gt + 0.2); S.modeUntil = Math.max(S.modeUntil, S.gt + 0.2); }
      const K = L.kazeCue; if (K && K.stat.on) { if (++on >= 9) return true; } else on = 0; } return false; });
    let cue = null; if (found) cue = await pair('cue', () => { const m = window.__slice.scene.getObjectByName('kazeCue'); if (m) m.material.visible = true; }, () => { const m = window.__slice.scene.getObjectByName('kazeCue'); if (m) m.material.visible = false; });
    await p.context().close();
    const ok = !!(gl && gl.n > 30 && cue && cue.n > 30 && cue.p99 < gl.p99); if (!ok) pass = false; v['S' + st] = { glint: gl, cue, ok };
    }
    return { pass, v, need: '合図の輝度の 99% 点 < 予兆の閃きの 99% 点（S1・S4。画：shots/qa/k1_s<n>_*.png）' }; },
  // FL1 オーナー（2026-12-16「ステージ3 敵が宙に浮いている」、docs/154 §32）：敵の足（板の底）とその場の地面の差を毎コマ（tools/qa_float.js）。
  //   S2（遊ぶ人の「ステージ3」）と S3 を種 7 で通し、模擬の高さ（En.hy）で 0.3 秒以上 0.15m を超えて浮いた件が 0 なら PASS。動きの跳び（跳び斬り・板の技・倒れの転がり）は数だけ出す
  FL1_float: async () => { const { spawnSync } = require('child_process'), v = {}; let pass = true;
    for (const st of (process.env.QA_FL_STAGES || '2,3').split(',')) { const dir = path.join(path.dirname(OUT), 'float_' + (SHELL ? 'shell' : 'plain')); fs.mkdirSync(dir, { recursive: true });
      const r = spawnSync(process.execPath, [path.join(__dirname, 'qa_float.js')], { env: Object.assign({}, process.env, { QA_OUT: dir, STAGE: st, SEED: '7', STRIPS: '0', MIN: '14' }), timeout: 1200 * 1000, encoding: 'utf8', maxBuffer: 64 << 20 });
      let o = null; try { o = JSON.parse(fs.readFileSync(path.join(dir, `s${st}_seed7_${SHELL ? 'shell' : 'plain'}.json`), 'utf8')); } catch (e) { o = null; }
      if (!o || o.ph !== 'clear') { pass = false; v['S' + st] = { error: o ? 'clear に届かない ' + o.ph : '結果なし', code: r.status }; continue; }
      const fl = o.ev.filter((e) => e.kind === 'float'), sk = o.ev.filter((e) => e.kind === 'sink');
      v['S' + st] = { n: o.n, hyFloat: o.hyFloat, animFloat: fl.length - o.hyFloat, sink: sk.length, dmax: o.dmax, worst: fl.filter((e) => (e.cause || {}).hy >= 18).slice(0, 3).map((e) => `set${e.set} ${e.mode} ${e.dmax}m ${e.dur}s`) };
      if (o.hyFloat > 0) pass = false; }
    return { pass, v, need: 'S2・S3（種 7）を通し、模擬の高さで 0.15m を超えて 0.3 秒以上浮いた件 0（tools/qa_float.js）' }; },
  // P3 の見つけた落ち（docs/154 §28）：鍛冶の通し（21 手、約 3 分）。全部
  // A1 オーナー（2026-12-16）：一時停止して再開すると音が消える。原因は、裏から戻った知らせを取りこぼすと audio.js の hidden が真のまま残り、曲・効果音・床が二度と鳴らなかった事（docs/170 §26）。
  //   測り：戦いの最中に止め、①一時停止の画面から「つづける」②裏へ回して戻った知らせが来ない ③document.hidden が真のまま残り、人が触れて「つづける」の 3 つで、再開 3 秒後に
  //   効果音・床の道が鳴っている・主音量・文脈・曲の道の音量が止める前に戻っている、10 秒後に曲のこもりが解けている、を見る（tools/sd_pause.js。BGM_OGG がある時は曲の大きさも）
  A1_pause_sound: async () => { const r = runSub('sd_pause.js', ['duel', '5', 'menu,missed,stuck'], 900); r.need = '3 つの止め方の全部で、再開の後に音が戻る'; return r; },
  M1_forge: async () => { const r = runSub('qa_forge.js', [], 900); r.need = 'qa_forge の手が全部 ok'; return r; },
  // 成長と通貨の通し：毎回は B（負けの結果）・D（命と復活の札の順）。meta.js・home.js・iap.js に触る統合の時だけ全部（A〜）
  M2_meta: async () => { const m = metaFull(), r = runSub('qa_meta.js', m.full ? [] : ['BD'], 1200); r.v.full = m.full; r.v.why = m.why; if (m.base) r.v.base = m.base; r.need = 'qa_meta の手が全部 ok（' + (m.full ? '全部' : 'B・D') + '）'; return r; },
};
(async () => {
  const b = await Q.launch(), rows = [];
  for (const [k, f] of Object.entries(CHECKS)) { if (ONLY.length && !ONLY.some((o) => k.startsWith(o))) continue; const t0 = Date.now(); let r;
    try { r = await f(b); } catch (e) { r = { pass: false, v: { error: String(e.message || e).split('\n')[0].slice(0, 300) } }; for (const c of b.contexts()) await c.close().catch(() => {}); }
    rows.push(Object.assign({ k, sec: Math.round((Date.now() - t0) / 1000) }, r)); console.log((r.pass === null ? '未測 ' : r.pass ? 'PASS ' : 'FAIL ') + k.padEnd(18) + JSON.stringify(r.v).slice(0, 400)); }
  fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify({ at: new Date().toISOString(), shell: SHELL, rows }, null, 1));
  if (process.env.QA_BAKEPAINT === '1') { const S = Q.BPSTAT, hit = S.filter((d) => d && d.hit && d.hit.length).length, n = S.length, names = [...new Set(S.flatMap((d) => (d && d.hit) || []))]; console.log(`焼いた町の絵（QA_BAKEPAINT）：開いた ${n} 文書のうち ${hit} 文書で使った（${names.join('・')}）、外れ ${[...new Set(S.flatMap((d) => (d && d.miss) || []))].join('・') || 'なし'}`); }
  const nf = rows.filter((x) => x.pass === false).length, nn = rows.filter((x) => x.pass === null).length; console.log(`\n${rows.length - nf - nn}/${rows.length} PASS（${SHELL ? '殻あり' : '殻なし'}）` + (nn ? `、測れていない ${nn}` : ''));
  await b.close(); process.exit(nf ? 1 : 0);   // 測れていない（pass: null）は FAIL に数えない
})();
