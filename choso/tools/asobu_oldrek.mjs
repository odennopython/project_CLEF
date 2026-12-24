// 本編を画面なしで動かし、人の腕を真似た遊び手が、沈鐘の司教オルドレクと最初から最後まで戦う（本物の操作の受け口・本物の釦を使う）
//  tools/light.sh node tools/asobu_oldrek.mjs <回数> <知る,力,知らない,半分> [乱数の種] [--log]
//   知る：待つ間に寄って止まり、釦で跪く／力：待つ間は深く斬り、戻る波は転がる／知らない：戻る波を避けず、待つ間も斬り続ける／半分：知っているが、技も波も二回に一回しか避けられない
//   半分力：力で戦うが、技も波も二回に一回しか避けられない。鐘の後は休める、だけは知っていて、その間に瓶を飲む
//   慣れ：半分力の人が何度か挑んだ後（三回に二回避けられる）
//  瞬間が見えた率＝前触れ（前半の、頭を垂れる所）を 9m 以内・画の中で見た率。葬れた率・負け率も出す
import { boot, indexSite } from './honpen_rig.mjs'; const LOG = process.argv.includes('--log'), [N = '4', MO = '知る,力,知らない,半分', SEED = '7'] = process.argv.slice(2).filter(q => q !== '--log'); let sd = +SEED; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647; Math.random = rnd;
const s = indexSite('shima_cathedral'), def = s.foes.find(f => f.k === 'boss_oldrek'), g = await boot({ sites: [{ ...s, x: 0, z: 0, y: 0, arena: { ...s.arena, y: undefined }, foes: [def], items: [], life: [], mech: [], gates: [] }] }), P = g.P, IN = g.IN, dt = 1 / 30, wait = () => new Promise(r => setTimeout(r, 4)), { __oldrek: O } = await import(new URL('./js/foes.js', 'file://' + process.env.HONPEN + '/').href), sum = {};
for (let n = 0; n < +N; n++) for (const mode of MO.split(',')) {
  delete g.S.who.boss_oldrek; g.S.slain = []; g.S.laid = {}; await g.respawn(); g.mode = 'play'; let f = null; for (let i = 0; i < 600 && !f; i++) { P.pos.set(0, 0, 8); g.step(dt); await wait(); f = g.foes.find(q => q.kind === 'boss_oldrek'); } if (!f) { console.log('居ない', [...g.lost]); process.exit(1); } P.pos.set(0, 0, 0);
  P.hp = 100; P.flask = 4; P.dead = 0; P.c = null; P.safe = 0; g.cam.intro = 0; let t = 0, hits = 0, hp0 = 100, rollAt = -1, seen = null, atkT = 0, sign = 0, signSeen = 0, waits = 0, w0 = 0, knelt = 0, inWait = 0, bare = -1, reads = new Map(), hw = 0, hr = 0, sips = 0; const skill = mode === '半分' || mode === '半分力' ? .5 : mode === '慣れ' ? .68 : mode === '知らない' ? .8 : .93, face = () => Math.atan2(f.pos.x - P.pos.x, f.pos.z - P.pos.z);
  for (; t < 420; t += dt) {
    const d = Math.hypot(f.pos.x - P.pos.x, f.pos.z - P.pos.z), c = f.c; if (f.dead || P.dead) break; if (!f.sleep) g.lock = f; if (f.bare && bare < 0) bare = t; g.cam.yaw = face(); if (P.hp < hp0 - 1) { hits++; if (O.waves.some(w => w.done && Math.abs(Math.hypot(P.pos.x - w.c.x, P.pos.z - w.c.z) - w.r) < 1.2)) hw++; if (LOG) console.log('  被弾', t.toFixed(1), f.cn, f.t.toFixed(2), (hp0 - P.hp).toFixed(0), '波', O.waves.map(w => w.r.toFixed(1) + (w.dir < 0 ? '戻' : '出')).join(' ')); } hp0 = P.hp;
    const wt = f.cn === 'o_machi'; if (wt && !w0) { waits++; if (!f.bare) sign = 1; } w0 = wt; if (wt && !f.bare && d < 9 && g.ctx.onScreen(f)) signSeen = 1;
    IN.mx = IN.my = IN.run = 0; const H8 = c?.hit; if (H8 && seen !== f.fl) { seen = f.fl; const lead = .20 + (rnd() - .5) * .14 + (rnd() < .2 ? -.14 : 0); rollAt = rnd() > skill ? -1 : H8[0] - lead; } if (!H8) seen = null;
    let wave = null; for (const w of O.waves) { if (!w.dm || w.done) continue; const q = Math.hypot(P.pos.x - w.c.x, P.pos.z - w.c.z), eta = (q - w.r) * w.dir / w.sp; if (eta > 0 && eta < .30) { const k = w.dir > 0 ? 'o' : 'b'; if (reads.get(w) === undefined || !reads.get(w)[k]) { const R = reads.get(w) ?? {}; R[k] = rnd() < (mode === '知らない' && w.dir < 0 && hr < 2 ? .1 : skill) ? 1 : -1; if (w.dir < 0) hr++; reads.set(w, R); } if (reads.get(w)[k] > 0 && eta < .16) wave = w; } }
    const lay = mode === '知る' || mode === '半分';
    if (P.cn === 'o_hiza') { knelt = 1; }
    else if (wave) { IN.my = 1; P.q = { k: 'roll', t: 1e9 }; reads.get(wave)[wave.dir > 0 ? 'o' : 'b'] = -1; }
    else if (H8 && f.t > .22 && rollAt > 0 && f.t >= rollAt && f.t < H8[1] && d < 5.5) { IN.mx = rnd() < .5 ? 1 : -1; IN.my = .25; P.q = { k: 'roll', t: 1e9 }; rollAt = -1; }
    else if (lay && f.bare && (wt || c?.ring && f.fl.r)) { if (d > 2.9) { IN.my = 1; if (d > 4.5) IN.run = 1; } else if (IN.fn && d < 3.8) { IN.fn(); if (LOG) console.log('  跪いた', t.toFixed(1), 'd', d.toFixed(1), '波', f.o8.w?.r.toFixed(1)); } }
    else if (lay && f.cn === 'o_kiku') { }
    else if (P.hp < (wt && mode !== '知らない' ? 78 : 50) && P.flask > 0 && (!H8 || f.t > H8[1]) && (d > 3 || wt)) { if (P.q?.k !== 'drink' && P.cn !== 'drink') sips++; P.q = { k: 'drink', t: 1e9 }; }
    else { const danger = H8 && f.t < H8[1] || c?.ring && f.t < c.ring, open = wt || f.open || c && (H8 ? f.t > H8[1] : c.ring ? f.fl.r : 0) || !c; if (d > f.r + 1.55) { IN.my = 1; if (d > 5) IN.run = 1; } else if (open && !danger && t - atkT > .30 && P.stm > 30) { P.q = { k: 'atk', t: 1e9 }; atkT = t; } else if (danger) IN.my = -.5; }
    g.step(dt); O.update; if (Math.round(t * 30) % 300 === 0) await wait();
  } if (f.dead) for (let k = 0; k < 7; k += dt) g.step(dt); await wait(); const end = P.dead ? '負け' : f.dead ? f.laid ? '葬った' : '倒した' : '時間切れ'; (sum[mode] ??= []).push({ end, t, sign, signSeen, waits, hits });
  console.log(mode, end, t.toFixed(0) + '秒', '顔が出るまで', bare < 0 ? '—' : bare.toFixed(0), '被弾', hits, '（波', hw + '）', '待つ', waits, '前触れ', sign, '見えた', signSeen, '返事', f.o8.heard, '瓶', 4 - P.flask, '残り', Math.round(P.hp), '敵', Math.round(f.hp / f.max * 100) + '%', '記録', g.WHO.st('boss_oldrek'), g.S.slain.join());
}
for (const [m, L] of Object.entries(sum)) { const c = e => Math.round(L.filter(q => q.end === e).length / L.length * 100), w = L.filter(q => q.end === '葬った' || q.end === '倒した').map(q => q.t).sort((a, b) => a - b); console.log(`まとめ ${m}（${L.length}回）：前触れが出た ${Math.round(L.filter(q => q.sign).length / L.length * 100)}%・見えた ${Math.round(L.filter(q => q.signSeen).length / L.length * 100)}%、葬れた ${c('葬った')}%、力で倒した ${c('倒した')}%、負け ${c('負け')}%、時間切れ ${c('時間切れ')}%、勝つまで ${w.length ? w[w.length >> 1].toFixed(0) : '—'}秒、待つ ${(L.reduce((a, q) => a + q.waits, 0) / L.length).toFixed(1)}回`); } process.exit(0);
