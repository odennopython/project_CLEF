# ateru21：鐘の無い主の手前の、先に倒れた者たちの石（ateru20 の後に当てる。js/saki.js も置く）
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tool')); from atemono import Ate
a=Ate(); r=a.r; G='js/game.js'; K='js/kitae.js'; H='index.html'
r(K,"export const kaeri = (S, b, mizu) => { const t = S.tsumi;","export const kaeri = (S, b, mizu) => { const s = S.saki; if (yoshi(s?.slice(0, 4)) && !(mizu?.(s[0], s[1], s[2]) > .9)) return { x: s[0], y: s[1], z: s[2], a: s[3], tsumi: 0, saki: 1 }; /* 主と戦う間の、先に倒れた者たちの石。自分の積み石は、崩さず残る */ const t = S.tsumi;")
# 主と会った時・離れた時・勝った時
r(G,"function saisen(f) { const D","function saisen(f) { const q = (f.boss || f.chief) && SKI?.SAKI[f.bid]; if (q) { if (S.kari) modosu(); S.saki = [...q.slice(0, 4), f.bid, q[4], q[5]]; save(); return; } /* 鐘の無い主：手前の石が、仮の戻り所（docs/41 §11） */ const D")
r(G,"function modosu() { const k = S.kari;","function modosu() { if (S.saki) { S.saki = null; save(); } const k = S.kari;")
r(G,"if (S.kari && !boss && !P.dead && Math.hypot(P.pos.x - S.kari[2], P.pos.z - S.kari[3]) > 130) modosu();","{ const k = S.kari ? [S.kari[2], S.kari[3]] : S.saki ? [S.saki[5], S.saki[6]] : null; if (k && !boss && !P.dead && Math.hypot(P.pos.x - k[0], P.pos.z - k[1]) > 130) modosu(); }")
r(G,"A.bell(1); shake = .15; if (!S.bells.includes(b.id)) S.bells.push(b.id); S.kari = null;","A.bell(1); shake = .15; if (!S.bells.includes(b.id)) S.bells.push(b.id); S.kari = S.saki = null;")
r(G,"tipT = 0; S.kari = null; S.bell = id;","tipT = 0; S.kari = S.saki = null; S.bell = id;")
r(G,"if (TRIAL) S.horse = 1; S.kari = null; S.bell = b.id;","if (TRIAL) S.horse = 1; S.kari = S.saki = null; S.bell = b.id;")
# 主の多くは startFight を通らない（game.js の chief）。気づいた主が32m以内に居たら、会ったとみなす
r(G,"{ sitesTick(); itemsTick();","{ sitesTick(); itemsTick(); { const c = !P.dead && SKI && foes.find(f => f.chief && !f.dead && f.aggro && S.saki?.[4] !== f.bid && SKI.SAKI[f.bid] && near(f, P) < 32); if (c) saisen(c); }")
r(G,"if (!S.slain.includes(f.bid)) S.slain.push(f.bid); save(); chiefBar(null);","if (!S.slain.includes(f.bid)) S.slain.push(f.bid); if (S.saki?.[4] === f.bid) modosu(); save(); chiefBar(null);")
# 倒れた時の画の一行：鐘へ戻る。初めの一度だけ、読む間を待つ
r(G,"if ((deadT > 2.1 || (deadT > .9 && IN.last > T - deadT + .5)) && !busy) {","if (S.saki && deadT > .8 && !busy) $('bKane').className = 'on'; if ((deadT > (S.saki && !S.osh?.kaneG ? 5 : 2.1) || (deadT > .9 && IN.last > T - deadT + .5)) && !busy) { if (S.saki) (S.osh ??= {}).kaneG = 1;")
r(G,"async function respawn() { const shinda = P.dead;","async function respawn() { const shinda = P.dead; $('bKane').className = ''; if (P.kane) { P.kane = 0; if (shinda) modosu(); }")
r(G,"if (S.kari) oshie('kane',","if (b.saki) oshie('saki', '先に倒れた者たちの石が、起こしてくれた\\n勝つか離れれば、鐘に戻る', 8); if (S.kari) oshie('kane',")
r(G,"btn('bMap', () => { }, mapKey);","btn('bMap', () => { }, mapKey); btn('bKane', () => { if (P.dead) { P.kane = 1; IN.last = T; } });")
# 物を読む・回す
r(G,"let tsumiM = null;","let SKI = null, tsumiM = null;")
r(G,"HN?.tick(dt); if (GD)","HN?.tick(dt); SKI?.tick(dt); if (GD)")
r(G,"if (TRIAL) import('./yubi.js')","import('./saki.js').then(m => { SKI = new m.Saki({ scene: R.scene, mat: triMat('rock', .6, { tint: [.50, .50, .47], bump: 1 }), W, P, S, A }); SKI.SAKI = m.SAKI; }).catch(e => console.warn('先の石なし', e.message)); if (TRIAL) import('./yubi.js')")
r(G,"g = window.__g = { get AT() { return AT; },","g = window.__g = { get SKI() { return SKI; }, get AT() { return AT; },")
# 札：左右の真ん中、下。当たりは 44点より大きく。左右入れ替え・字の大きさは札の決まりのまま
r(H,'<button id="use"></button>','<button id="bKane">鐘へ戻る</button><button id="use"></button>')
r(H,"#big.dead.on{animation:bd2 1.3s .75s both}","#bKane{position:fixed;left:50%;bottom:calc((26px + var(--sb))/var(--tz));transform:translateX(-50%);min-width:150px;min-height:52px;padding:10px 28px;border:0;background:none;color:var(--shio);font:inherit;font-size:18px;letter-spacing:.14em;text-indent:.14em;text-shadow:var(--kage);opacity:0;visibility:hidden;pointer-events:none;touch-action:none;z-index:4}#bKane.on{opacity:.86;visibility:visible;pointer-events:auto;transition:opacity .5s}#bKane.dn{opacity:1;transform:translateX(-50%) scale(.96)}#big.dead.on{animation:bd2 1.3s .75s both}")
a.owari('ateru21')
