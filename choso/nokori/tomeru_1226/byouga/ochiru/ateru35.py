# オーナーの頼み（docs/55）：注視の指差し・潮の自動・倒し直しは十分の一・敵を強く・主の強さで曲を変える
import sys,re; D=sys.argv[1]
def R(f,L):
    s=open(D+'/'+f,encoding='utf8').read()
    for a,b,*n in L: assert s.count(a)==(n[0] if n else 1),(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(D+'/'+f,'w',encoding='utf8').write(s)
R('game.js',[
# 1. 敵に触れて注視
("  const btn = (id, dn, upf) => {","""  // 敵に触れると注視、もう一度触れると外れる。指をほとんど動かさずに離した時だけ
  { const TP = new Map(); c.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' && mode === 'play') TP.set(e.pointerId, [ex(e), ey(e), e.timeStamp, 0]); }); c.addEventListener('pointermove', e => { const q = TP.get(e.pointerId); if (q) q[3] = Math.max(q[3], Math.hypot(ex(e) - q[0], ey(e) - q[1])); }); const up = e => { const q = TP.get(e.pointerId); TP.delete(e.pointerId); if (q && e.type === 'pointerup' && q[3] < 14 && e.timeStamp - q[2] < 320 && mode === 'play' && !P.dead) fureru(q[0], q[1]); }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); }
  const btn = (id, dn, upf) => {"""),
("function toggle() {","""// 触れた点に一番近い敵。体の画の上での大きさぶんは、広く受ける
function fureru(x, y) { const v = new V3(), h = new V3(); let b = null, bs = 1; for (const f of foes) { if (f.dead || f.hid || near(P, f) > 45 || !f.body?.root?.visible) continue; f.body.wp('chest', v); f.body.wp('head', h); v.project(R.cam); h.project(R.cam); if (v.z > 1) continue; const X = (v.x * .5 + .5) * VW(), Y = (-v.y * .5 + .5) * VH(), r = Math.max(46, Math.hypot((h.x - v.x) * VW(), (h.y - v.y) * VH()) * 1.1), s = Math.hypot(X - x, Y - y) / r; if (s < bs && inSight(f)) bs = s, b = f; } if (!b) return; if (lock === b) { lock = null; cam.man = T; hap('step'); return; } lock = b; cam.man = -9; cam.gone = 0; IN.fx = 0; A.tone(860, 850, .05, .03); vib(6); }
function toggle() {"""),
("near(P, lock) > 26)","near(P, lock) > (O_('kan') ? 26 : 42))"),
# 2. 潮：大きな鐘の操作をやめる。要る所では、世界が動かす
(", ...(W.tideTo < 1 && !S.bells.some(i => i !== b.id) ? {} : { s2: OW?.lock ? '' : W.tideTo < 1 ? '鐘を鳴らす　満潮へ' : '鐘を鳴らす　干潮へ', f2: () => toll(b) }) /* 一つ目の鐘で満たすと、行く道の干潟が沈んで溺れる */ }"," }"),
("k === 'tide' ? (v === 'high') === (W.tideTo > 1) :","k === 'tide' ? true :"),
("(d.tide && (d.tide === 'high') !== (W.tideTo > 1))","!shioOk(s, d)"),
("if ((d.tide === 'high') !== hi) {","if (!shioOk(s, d)) {"),
("const SK = { hi: undefined, on: 0 };","""// 潮で分かれていた敵：主が二人居る所は、一人目を倒した後に二人目。双騎士だけは、水の満ちた庭に出る
function shioOk(s, d) { if (d.tide !== 'high') return true; if (d.k === 'boss_oto_mizukagami') return W.tideTo > 1; const nu = k => k.startsWith('boss'), o = s.foes.filter(q => q !== d && q.tide === 'low' && nu(q.k) === nu(d.k)); return nu(d.k) ? o.every(q => S.slain.includes(q.k)) : !o.length; }
// 水位は遊び手に動かさせない。双騎士の庭と、裂け目の船着き場では、近づけば世界の側が満たす。離れれば引く。昇降の小鐘で動かした分も、離れれば戻る
const US = { t: 0, x: 0, z: 0 }; function shio(v) { if ((S.tide ? 1 : 0) === v) return; S.tide = v; EXT.arms?.tideTurned(); W.tideTo = v ? HIGH : LOW; US.x = P.pos.x; US.z = P.pos.z; }
function ushio(dt) { if ((US.t -= dt) > 0 || OW?.lock || boss || P.dead || !GD) return; US.t = .5; const p = P.pos, H = Math.hypot, niwa = !S.slain.includes('boss_oto_mizukagami') && H(p.x + 58, p.z - 194) < 150, fune = H(p.x - 162, p.z + 627) < 24; if (!S.tide) { if ((niwa || fune) && GD.next(p)?.utsu) shio(1); } else if (GD.szI && !niwa && !fune || H(p.x - US.x, p.z - US.z) > 170 && !niwa) { GD.szI = 0; shio(0); } }
const SK = { hi: undefined, on: 0 };"""),
("  if (mode === 'play') { makeOne();","  if (mode === 'play') { ushio(dt); makeOne();"),
# 3. 同じ敵を倒し直した名残は、十分の一
("if (!f.naoshi) gain(f.echo);","if (!f.naoshi) gain(yo(f));"),
("function gain(n) {","""// 初めて倒した時だけ満額。鐘で起き上がった同じ敵は十分の一（稼ぎより、まだ見ぬ所へ）。誰を倒したかは、拠点ごとの印の束で持つ
const h9 = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0).toString(36); };
function yo(f) { if (f.sasu) return Math.ceil(f.echo * .3); if (f.boss || f.chief || !f.key) return f.echo; const i = f.key.lastIndexOf('#'), k = h9(f.key.slice(0, i)), n = 1 << +f.key.slice(i + 1) % 30, K = S.ko ??= {}; if (K[k] & n) return Math.max(1, Math.round(f.echo * .1)); K[k] = (K[k] ?? 0) | n; return f.echo; }
function gain(n) {"""),
# 4. 敵を強く。土地の段ごとの倍率は、この表だけで決まる
("level: s => 1 + ((s?.level ?? 1) - 1) * .28","level: s => TSUYO[clamp(Math.round(s?.level ?? 1), 1, 5) - 1], seme: f => f.sm9 ??= SEME[clamp(Math.round((f.def?.site ?? f.site)?.level ?? 1), 1, 5) - 1], nin: s => (s?.level ?? 1) >= 3 ? 3 : 2"),
("lv = 1 + ((d.site?.level ?? 1) - 1) * .28;","lv = ctx.level(d.site);"),
("function mkSoldier(d) {","const TSUYO = [1.35, 1.9, 2.7, 3.7, 4.8], SEME = [1.25, 1.4, 1.55, 1.7, 1.85]; // 体力（傷は 1＋(倍−1)×.7）と、攻めの間の速さ\nfunction mkSoldier(d) {"),
("else if (f.aggro) { f.turn(a, 5, dt); f.cd -= dt;","else if (f.aggro) { f.turn(a, 5, dt); f.cd -= dt * ctx.seme(f);"),
("  if (f.dead || kasuri(f)) return; KG?.ataru(f);","  if (f.dead || kasuri(f)) return; if (!f.aggro && !f.boss && !f.chief && !f.who && P.c?.hit && Math.abs(wrap(angTo(f, P) - f.face)) > 1.75) { dm *= 2.2; hv = 1; ps *= 1.6; } /* 気づかれる前の、背中からの一太刀 */ KG?.ataru(f);"),
("if (P.c === M.drink || P.rdr) dm *= 1.15;","if (P.c === M.drink || P.rdr) dm *= 1.15; if (foes.find(f => f.pos === from)?.bid === 'boss_oldrek') dm *= 1.25;"),
(" if (f.boss) { f.bid = d.k; f.arena = f.arena ?? arenaOf(s); }"," if (f.who && !f.boss && !f.chief) { const L = clamp(Math.round(s?.level ?? 1), 1, 5), b = 1 + (L - 1) * .28; f.max = f.hp = Math.round(f.max * b / TSUYO[L - 1]); f.dmg = 1 + (b - 1) * .7; f.sm9 = 1; } /* 名のある人の場面は、体力の数で演出が組んである */ if (f.boss) { f.bid = d.k; f.arena = f.arena ?? arenaOf(s); }"),
# 5. 曲：主の強さの段
("function startFight(f) { boss = f; A.bossK = f.bid;","const nanD = f => f.bid === 'boss_saigo' ? 5 : GOALS9.includes(f.bid) || f.bid === 'boss_oldrek' ? 4 : clamp(Math.round(f.site?.level ?? 1), 1, 4) - 1 || 1; // 曲の段：1 小さな主 2 迷宮の主 3 嶺の主 4 大きな主 5 最後\nfunction startFight(f) { boss = f; A.bossK = f.bid; A.bossD = nanD(f);"),
("e.className = 'on'; A.bossK = f.bid; A.fight = 1;","e.className = 'on'; A.bossK = f.bid; A.bossD = nanD(f); A.fight = 1;"),
])
s=open(D+'/game.js',encoding='utf8').read(); i=s.index("import { Owari } from './owari.js';"); s=s[:i]+"import { BIDS as GOALS9 } from './owari.js';\n"+s[i:]
s=re.sub(r"(const SKEY = 'choso\.v2', S = Object\.assign\(.*?loadSafe\(SKEY\)\));",r"\1; S.tide = 0;",s,count=1); assert "S.tide = 0; const save" in s or "S.tide = 0;" in s; open(D+'/game.js','w',encoding='utf8').write(s)
R('michishirube.js',[("['水鏡の双騎士は満潮に現れる', '鐘を鳴らして船を上げろ', 'もう一度鳴らして船に乗れ', '鐘を鳴らして潮を引かせろ']","['庭に水が満ちていく', '船が上がって来る', '小鐘で動く船', '水が引いていく']")])
R('foes.js',[("else { f.cd -= dt; r = null; if (f.cd <= 0 && !P.dead && !f.fleeing","else { f.cd -= dt * (ctx.seme?.(f) ?? 1); r = null; if (f.cd <= 0 && !P.dead && !f.fleeing"),("f.def?.site?.yose?.atk ?? 2)","f.def?.site?.yose?.atk ?? ctx.nin?.(f.def?.site) ?? 2)"),("f.beams.forEach(b => b.visible = false); f.cd -= dt;","f.beams.forEach(b => b.visible = false); f.cd -= dt * (ctx.seme?.(f) ?? 1);"),
("f.max = f.hp = Math.round(o.hp * lv); f.pz = f.poise = o.pz;","f.max = f.hp = Math.round(o.hp * lv * (o.boss ? .85 : 1)); f.pz = f.poise = o.pz * (o.boss ? 1 : 1 + (lv - 1) * .3);")])
R('creatures.js',[("f.max = f.hp = Math.round(o.hp * lv); f.pz = f.poise = o.pz;","f.max = f.hp = Math.round(o.hp * lv * (o.boss ? .85 : 1)); f.pz = f.poise = o.pz * (o.boss ? 1 : 1 + (lv - 1) * .3);"),("else { f.cd -= dt; const N8","else { f.cd -= dt * (ctx.seme?.(f) ?? 1); const N8")])
R('lords.js',[("if (f.c) r = run(f, dt, ctx); else { f.cd -= dt; if (P.dead)","if (f.c) r = run(f, dt, ctx); else { f.cd -= dt * (ctx.seme?.(f) ?? 1); if (P.dead)")])
R('watashi.js',[("hi = W.tideTo > 1, up = hi && !this.hi; this.hi = hi;","up = !!this.ys9; this.ys9 = 0;"),("yasumi() { this.x.S.kunda = 0; }","yasumi() { this.x.S.kunda = 0; this.ys9 = 1; }"),("'満潮ごとの漂着物'","'休息ごとの漂着物'")])
R('audio.js',[
("const DAMARU = { boss_ashi_orusu: 1 };","const DAMARU = {}, DANK = { 1: ['d1a', 'd1b', 'd1c'], 2: ['d2a', 'd2b', 'd2c'], 3: ['d3a', 'd3b', 'd3c'] };"),
("w = [k, 'nushi_' + this.region, R, 'boss_oldrek'].find(n => T[n + '_p1']);","dn = DANK[Math.min(3, this.bossD ?? 1)], w = [k, dn[hash(k) % dn.length], R, 'boss_oldrek'].find(n => T[n + '_p1']); /* 本人の曲が無い主は、強さの段の曲から。同じ主はいつも同じ曲 */"),
("return ph > 1 && w === k && T[k + '_p2'] ? k + '_p2' : w + '_p1';","return ph > 1 && T[w + '_p2'] ? w + '_p2' : w + '_p1';"),
("const n = this.bossTrack(this.fight), b = x.boss ?? x.foes?.find(f => f.chief && !f.dead && f.bid === this.bossK);","const b = x.boss ?? x.foes?.find(f => f.chief && !f.dead && f.bid === this.bossK), n = this.bossTrack(this.fight > 1 || b && b.max && b.hp < b.max * .5 ? 2 : 1); /* 半分を切ると、曲も上がる */"),
("if (n) this._hitori(n, b && b.max ? b.hp / b.max : 1, this.fight);","if (n) this._hitori(n, b && b.max ? b.hp / b.max : 1, /_p2$/.test(n) ? 2 : 1);"),
])
