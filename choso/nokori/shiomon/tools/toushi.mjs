// 端から端まで通す：始まりの船 → 浜の鐘 → 村 → 頂 → 大聖堂 → 司教 → 外 → 本土の最初の鐘 → 塩の主。人と同じ押し方（左の棒・カメラ・避ける・斬る・札を押す）だけで、置き直しは一度もしない
//  tools/light.sh node tools/check_toushi.mjs [HONPEN=<game>] [--nushi boss_salt] [--teki 敵も居るまま] [--michi 焼いたばかりの michi.bin] [--kiroku x.json]　2分以内。便を焼くたびに回す
//  行き先は、導きの光（guide.js の next）が指す方だけを見る。部品ごとの検査が通っても、つなぐと人が詰まる所を拾うのが役目：入れない戸、崖へ誘う光、出られない部屋、物の陰で進めない所
//  落ちる線：①20秒、行き先へ近づけない　②導きどおりに歩いて、体力が25より多く減る所から落ちる　③行く先の順が抜ける。敵の強さは見ない（司教のほかの敵は眠らせ、司教から受けた傷は戻す）。絵と本物の操作は、QA の michiyuki.cjs の役目
import { readFileSync, writeFileSync, existsSync } from 'fs'; import { gunzipSync } from 'zlib'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const av = process.argv.slice(2), opt = (k, d) => { const i = av.indexOf('--' + k); return i < 0 ? d : av[i + 1]; }; process.env.HONMONO = '1'; process.env.HONPEN ??= '/home/user/project_CLEF/choso/game'; const ROOT = path.resolve(process.env.HONPEN), T0 = Date.now(), WALL = +opt('byou', 112) * 1000;
let sd = 7; Math.random = () => (sd = sd * 16807 % 2147483647) / 2147483647; const er = new Set(); console.error = (...a) => er.add(a.join(' ').slice(0, 160)); console.warn = () => { };
const { boot } = await import('/home/user/project_CLEF/choso/tools/honpen_sekai.mjs'), g = await boot(), { W, P, IN, S, ctx } = g, GD = g.OW.x.GD, H = Math.hypot, NUSHI = opt('nushi', 'boss_salt'); { const f = opt('michi', ROOT + '/assets/world/michi.bin'); if (existsSync(f)) { const z = gunzipSync(readFileSync(f)); (await import(pathToFileURL(ROOT + '/js/michishirube.js').href)).setMichi(new Uint8Array(z.buffer, z.byteOffset, z.length)); } }
GD.goals = GD.goals.filter(q => q.bid === NUSHI); // 本土の主は、一体だけに絞る（どの主が近いかは check_michi が見る）
const TEKI = av.includes('--teki'); if (!TEKI) for (const s of W.sites) if (s.foes?.length) s.foes = s.foes.map(d => d.k === 'boss_oldrek' || d.k === NUSHI ? d : { ...d, when: 'slain:nai' }); // 番号を変えずに、主のほかは出さない
// 絵のためだけの計算を抜く（布と、戦いの無い間の骨組み）。足・当たり・登り・水は本物のまま
{ const C = await import(pathToFileURL(ROOT + '/js/char.js').href); for (const k of ['Cape', 'Trail']) if (C[k]) C[k].prototype.step = () => { }; if (P.cape) P.cape.step = () => { }; } { const b = P.body, ap = b.apply; b.apply = (...a) => g.boss || P.cl || P.crit ? ap.apply(b, a) : undefined; } let dt = 1 / 20; const ray0 = W.ray.bind(W);
let t = 0, i = 0, ng = '', noKanban = 0; const LOG = [], fmt = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`, at = () => P.pos.toArray().map(v => v.toFixed(1)).join(','), say = (s, x = '') => { LOG.push([+t.toFixed(1), s, at()]); console.log(fmt(t), s, x, '@' + at()); };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), look = a => { IN.cx = -Math.max(-.14, Math.min(.14, wrap(a - g.cam.yaw))); }, SM = [['船を出た', () => H(P.pos.x + 1152, P.pos.z - 2193.5) < 4], ['浜の鐘に跪いた', () => S.bells.includes('shima_0')], ['村に着いた', () => H(P.pos.x + 1146.5, P.pos.z - 1980) < 9 && P.pos.y > 17], ['頂に着いた', () => P.pos.y > 101], ['大聖堂に入った', () => P.pos.z < 1884 && Math.abs(P.pos.x + 1150) < 12 && P.pos.y > 101], ['司教の戦いが始まった', () => g.boss?.bid === 'boss_oldrek'], ['司教が鎮まった', () => S.slain.includes('boss_oldrek')], ['大聖堂を出た', () => P.pos.z > 1890.5 && S.slain.includes('boss_oldrek')], ['島を出た', () => W.region(P.pos.x, P.pos.z) !== 6 && P.pos.y < 40], ['本土の最初の鐘に跪いた', () => S.bells.some(b => !b.startsWith('shima'))], ['次の主の戦いが始まった', () => g.boss?.bid === NUSHI]]; let k = 0; const falls = [];
// 札：人が押す物だけ。鐘は一つにつき一度。戻る札（もう一度入る）は押さない
const PUSH = n => n && (/^(霧の中へ|扉を押して出る|拾う|取る|開ける)$/.test(n.s) || n.s === '跪く' && !S.bells.includes(W.bells.reduce((m, b) => H(b.x - P.pos.x, b.z - P.pos.z) < H(m.x - P.pos.x, m.z - P.pos.z) ? b : m).id));
let hp0 = P.hp, best = 1e9, bt = 0, vk = '', nuke = 0, nk = 0, roll = -1, seen = null, atkT = 0, stuck = [], pressed = 0, rested = 0, yMax = P.pos.y;
while (k < SM.length && !ng) {
  if (Date.now() - T0 > WALL) { ng = `時間切れ（実時間${WALL / 1000}秒）`; break; }
  IN.mx = IN.my = IN.cx = IN.cy = 0; IN.run = 0; const B = g.boss && !g.boss.dead ? g.boss : null;
  dt = B ? 1 / 30 : 1 / 20; W.ray = B || TEKI ? ray0 : (a, b, r, c) => r === .2 && !c ? ray0(a, b, r) : 1; /* 見通しの線は、カメラと敵が使う分だけ抜く。導き（太さ .2）は本物 */
  if (g.mode === 'rest' || g.mode === 'menu') { if (++rested > 20) { rested = 0; const b = document.querySelector('#menu'); g.mode = 'play'; P.c = null; P.cn = ''; } g.step(dt); t += dt; if (++i % 10 === 0) await g.wait(); continue; } // 鐘の窓を閉じる（窓の操作は絵の側の検査）
  if (P.dead) { ng = `死んだ（${B ? g.WHO.label(B.who) : '落ちた・溺れた'}）`; break; }
  if (B && B.bid === 'boss_oldrek') { // 司教：回り込みと避け、斬る。負けない（傷は戻す）
    const f = B, d = H(f.pos.x - P.pos.x, f.pos.z - P.pos.z), h = f.c?.hit; P.hp = 100; P.stm = Math.max(P.stm, 40); look(Math.atan2(f.pos.x - P.pos.x, f.pos.z - P.pos.z)); if (h && seen !== f.fl) { seen = f.fl; roll = h[0] - .2; } if (!h) seen = null; const dg = h && f.t < h[1]; if (dg && roll > 0 && f.t >= roll && d < 5) { IN.mx = 1; IN.my = .2; P.q = { k: 'roll', t: 1e9 }; roll = -1; } else if (d > f.r + 1.45) { IN.my = 1; IN.run = d > 4 ? 1 : 0; } else if (t - atkT > .3 && P.stm > 18) { P.q = { k: 'atk', t: 1e9 }; atkT = t; } best = 1e9; bt = t;
  } else {
    const n = !P.cl && !P.c ? g.near1() : null; if (PUSH(n) && t - pressed > 1.2) { pressed = t; if (n.s !== '拾う') say('札を押す', n.s); n.f(); best = 1e9; bt = t; }
    const q = GD.next(P.pos); if (!q) { ng = '導きが何も指さない'; break; } const v = q.via ?? [q.x, q.z, q.y], dx = v[0] - P.pos.x, dz = v[1] - P.pos.z, a = Math.atan2(dx, dz), D = H(q.x - P.pos.x, q.z - P.pos.z);
    // 進み：指す点が替わるか、近づけば良し
    const key = v.map(n => Math.round(n / 3)).join(); const rem = H(dx, dz); if (key !== vk) { vk = key; best = Math.min(best, 1e9); } const cell = `${Math.round(P.pos.x / 3)},${Math.round(P.pos.y / 3)},${Math.round(P.pos.z / 3)}`; if (!stuck.includes(cell)) { stuck.push(cell); if (stuck.length > 14) stuck.shift(); bt = t; nuke = 0; } // 14升のうちに新しい升へ出ない＝足踏み
    if (t - bt > 20) { ng = `進めない：${q.name} へ。指す点 ${v.map(n => (+n).toFixed(1))}　札「${n?.s ?? '無し'}」${P.cl ? '　壁を登っている' : ''}`; break; }
    const w = t - bt; look(a); const e = wrap(a - g.cam.yaw); // 人の足掻き：右へ、左へ、下がって避けて、もう一度
    if (P.cl) { IN.my = 1; if (v[2] !== undefined && v[2] < P.pos.y + 1.2 && P.cl.t > .6 && !P.cl.m) { P.q = { k: 'roll', t: 1e9 }; } } else if (w > 3) { const s = Math.floor(w / 1.4) % 4; IN.mx = s === 0 ? 1 : s === 1 ? -1 : .3; IN.my = s === 2 ? -1 : s === 3 ? 1 : .5; IN.run = s === 3 ? 1 : 0; } else { IN.my = Math.cos(e); IN.mx = -Math.sin(e); IN.run = P.stm > 25 && rem > 2 ? 1 : 0; }
  }
  const y0 = P.pos.y, h0 = P.hp; g.step(dt); t += dt; if (Math.floor(t/2)!==Math.floor((t-dt)/2)) (globalThis.MM??=[]).push([+t.toFixed(0),+P.pos.x.toFixed(1),+P.pos.y.toFixed(1),+P.pos.z.toFixed(1)]); if (++i % 24 === 0) await g.wait(); if (!B && P.hp < h0 - 25) { falls.push(`${at()}（体力 ${h0.toFixed(0)}→${P.hp.toFixed(0)}）`); say('大きく落ちた', `体力 ${h0.toFixed(0)}→${P.hp.toFixed(0)}`); } if (!B && !P.dead && P.hp < 100) P.hp = Math.min(100, P.hp + dt * 4); // 瓶のぶん
  while (k < SM.length && SM[k][1]()) say('○ ' + SM[k++][0]);
}
if (!ng && falls.length) ng = `導きどおりに歩いて、大きく落ちた ${falls.join('、')}`; if (ng) console.log(`× ${fmt(t)} ${SM[k]?.[0] ?? ''} の前で止まった：${ng} @${at()}`); console.log(ng ? '【通らない】' : '通った', `${SM.length}のうち ${k}　遊んだ時間 ${fmt(t)}　かかった時間 ${((Date.now() - T0) / 1000).toFixed(0)}秒${er.size ? '　誤り ' + [...er].slice(0, 3).join(' ｜ ') : ''}`); if (opt('kiroku')) writeFileSync(opt('kiroku'), JSON.stringify({LOG,MM})); process.exit(ng || er.size ? 1 : 0);
