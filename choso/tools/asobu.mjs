// 本編を画面なしで動かし、人の腕を真似た遊び手が、名のある住人と最初から最後まで戦う（本物の操作の受け口を使う）
//  tools/light.sh node tools/asobu.mjs <mura_chichi|mura_haha|mura_ami|mura_kan|mura_kagi> <回数> <知る,知らない,半分> [乱数の種]
//   読む：殻のある間は、相手が気を取られた隙だけを斬り、鎮める機会を待つ
//   知る：鎮める機会を待つ／知らない：ただ斬る／半分：知っているが、二回に一回は避けられない
//  結果は一回ごとに出す。反応は敵の技が見えてから .20秒前後（五回に一回は .22秒遅れる）
import { boot, indexSite } from './honpen_rig.mjs'; const [K = 'mura_chichi', N = '5', MO = '知る,半分', SEED = '7'] = process.argv.slice(2); let sd = +SEED; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647; Math.random = rnd;
const s = indexSite('shima_mura'), ID = { mura_haha: 'mura_ido', mura_ami: 'mura_gyofu', mura_kan: 'mura_hitsugi', mura_kagi: 'mura_kagi' }[K] ?? K, def = s.foes.find(f => f.k === K || f.who?.id === ID); if (!def) throw Error('居ない ' + K); const D = { ...def, k: K }, g = await boot({ sites: [{ ...s, x: 0, z: 0, foes: [D], items: [], doors: s.doors }] }), P = g.P, IN = g.IN, dt = 1 / 30, wait = () => new Promise(r => setTimeout(r, 5)); const sum = {};
const place = () => { const [x, z] = K === 'mura_haha' ? [def.x - 3.5, def.z + 2.5] : [def.x - 5.5, def.z + .3]; P.pos.set(x, 0, z); P.face = Math.atan2(def.x - x, def.z - z); };
for (let n = 0; n < +N; n++) for (const mode of MO.split(',')) {
  delete g.S.who[def.who.id]; g.S.laid && delete g.S.laid[def.who.id]; await g.respawn(); g.mode = 'play'; let f = null; for (let i = 0; i < 400 && !f; i++) { place(); g.step(dt); await wait(); f = g.foes.find(q => q.kind === K); } place(); if (!f) { console.log(mode, '居ない', g.foes.map(q => q.kind), [...g.lost]); continue; }
  P.hp = 100; P.flask = 4; P.dead = 0; P.c = null; P.safe = 0; g.cam.intro = 0; let t = 0, hits = 0, hp0 = P.hp, rollAt = -1, seen = null, atkT = 0, chances = 0, h1 = 0, used = 0, first = -1, bare = -1; const face = () => Math.atan2(f.pos.x - P.pos.x, f.pos.z - P.pos.z), H = def.x, HZ = def.z;
  for (; t < 300; t += dt) {
    const d = Math.hypot(f.pos.x - P.pos.x, f.pos.z - P.pos.z); if (f.aggro && first < 0) { first = t; g.lock = f; } if (f.dead || P.dead) break; if (f.bare && bare < 0) bare = t; g.cam.yaw = face(); if (P.hp < hp0 - 1) hits++; hp0 = P.hp; if (f.hush && !h1) chances++; h1 = f.hush;
    const c = f.c, H8 = c?.hit; if (H8 && seen !== f.fl) { seen = f.fl; const lead = .20 + (rnd() - .5) * .14 + (rnd() < .2 ? -.22 : 0); rollAt = mode === '避けない' || mode === '半分' && rnd() < .5 ? -1 : H8[0] - lead; } if (!H8) seen = null; IN.mx = 0; IN.my = 0; IN.run = 0;
    if (H8 && f.t > .22 && rollAt > 0 && f.t >= rollAt && f.t < H8[1] && d < 4) { IN.mx = rnd() < .5 ? 1 : -1; IN.my = .2; P.q = { k: 'roll', t: 1e9 }; rollAt = -1; used++; }
    else if (P.hp < 45 && P.flask > 0 && !H8 && d > 2) P.q = { k: 'drink', t: 1e9 };
    else { const danger = H8 && f.t < H8[1], want = mode !== '知らない' && f.bare ? f.hush || (f.hp > f.max * .25 && !danger && c && f.t > (H8?.[1] ?? 0)) : !danger; const hold = mode === '読む' && !f.bare && !f.open && !c?.open; if (hold && !danger) { IN.my = d > 3.0 ? .8 : d < 2.2 ? -.7 : 0; IN.mx = .35; } else if (d > f.r + 1.45) { IN.my = 1; if (d > 4) IN.run = 1; } else if (want && t - atkT > .28 && P.stm > 18) { P.q = { k: 'atk', t: 1e9 }; atkT = t; } else if (danger) IN.my = -.6; }
    g.step(dt); if (Math.round(t * 30) % 300 === 0) await wait();
  } if (f.dead && f.laid) for (let k = 0; k < 7; k += dt) g.step(dt); await wait(); const end = P.dead ? '負け' : f.dead ? (f.calm ? '葬った' : '倒した') : '時間切れ', T = first < 0 ? t : t - first; (sum[mode] ??= []).push([end, T]);
  console.log([mode, end, '気づいてから', T.toFixed(0) + '秒', '顔が出るまで', bare < 0 ? '—' : (bare - first).toFixed(0) + '秒', '被弾', hits, '残り体力', Math.round(P.hp), '使った瓶', 4 - P.flask, '機会', chances, '前転', used, '敵の命', Math.round(f.hp / f.max * 100) + '%', '記録', g.WHO.st(def.who.id)].join(' '));
}
for (const [m, L] of Object.entries(sum)) { const W = L.filter(q => q[0] === '葬った' || q[0] === '倒した').map(q => q[1]).sort((a, b) => a - b); console.log(`まとめ ${m}：${L.length}回中 勝ち${W.length}（葬った${L.filter(q => q[0] === '葬った').length}）${W.length ? `、勝つまで ${W[0].toFixed(0)}〜${W.at(-1).toFixed(0)}秒、真ん中 ${W[W.length >> 1].toFixed(0)}秒` : ''}`); } process.exit(0);
