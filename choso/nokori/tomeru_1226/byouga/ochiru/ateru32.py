# 音の作り直し（docs/53）と、言葉の体言止め（docs/52）
import sys; D=sys.argv[1]
def R(f,L):
    s=open(D+'/'+f,encoding='utf8').read()
    for a,b,*n in L: assert s.count(a)==(n[0] if n else 1),(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(D+'/'+f,'w',encoding='utf8').write(s)
A='audio.js'; s=open(D+'/'+A,encoding='utf8').read()
i=s.index('const renderBell ='); j=s.index('\n',s.index('const renderNow ='))
s=s[:i]+'''// 鐘：実在の塔の鐘を一つずつ録った音（CC0、ピーボディ・エセックス博物館が配る西教会の組鐘）。低い鐘は遅く回す＝同じ形の大きな鐘の音になる
const KANE = [['1-C0', 273.4], ['3-D0', 325.6], ['5-F0', 365.4], ['8-G0', 424.5], ['11-B0', 510.1], ['17-f1', 729], ['25-c2', 1141], ['33-a2', 1817.4], ['44-g3', 3396.6]];
let AU = null; const kaneOf = f => { let b = KANE[0]; for (const k of KANE) if (Math.abs(Math.log(f * 1.25 / k[1])) < Math.abs(Math.log(f * 1.25 / b[1]))) b = k; return ['kane/' + b[0], f / b[1]]; };
const renderBell = async (c, s, sec = 9, hard = .6) => { const [n, r] = kaneOf(s.f), A = AU; await A.ready; await A._pack('kane'); const e = await A._get(n, 0); if (!e?.b) return null; const L = Math.min(sec, e.len / r), o = new OfflineAudioContext(1, Math.ceil(L * 32000), 32000), x = o.createBufferSource(), g = o.createGain(), l = o.createBiquadFilter(); x.buffer = e.b; x.playbackRate.value = r; l.type = 'lowpass'; l.frequency.value = hard < .5 ? 1800 : 9000; g.gain.setValueAtTime(1, Math.max(0, L - 1.2)); g.gain.linearRampToValueAtTime(0, L); x.connect(l).connect(g).connect(o.destination); x.start(0, e.off); return o.startRendering(); };'''+s[j:]
open(D+'/'+A,'w',encoding='utf8').write(s)
R(A,[
# 輪の頭：前奏は一度だけ
("if (this.m.loop === false) this.on = false; this.pos = 0; }","if (this.m.loop === false) this.on = false; this.pos = this.m.in ?? 0; /* 前奏は一度だけ */ }"),
("pre: m.pre, loop: m.loop }, out)","pre: m.pre, loop: m.loop, in: m.in }, out)"),
# 鐘
("  constructor() { this.S = new Synth(this);","  constructor() { AU = this; this.S = new Synth(this);"),
("renderBell(this.c, s, Math.min(10, s.t60 * 1.1)).then(b => { e.b ??= b; });","e.w = renderBell(this.c, s, 12).then(b => { if (b) e.b ??= b; else this.bellB.delete(id); });"),
("if (now && !e.b) e.b = renderNow(this.c, s, Math.min(6, s.t60), .6); return e;","return e;"),
("e = this._bellBuf(id, s, 1), c = this.c, t = c.currentTime; const n =","e = this._bellBuf(id, s, 1), c = this.c, t = c.currentTime; if (!e.b) { if (!o.mata) e.w.then(() => this.bell(v, { ...o, mata: 1 })); return; } const n ="),
("n.buffer = await renderBell(c, s, 6, .3);","n.buffer = await renderBell(c, s, 8, .3); if (!n.buffer) return;"),
("""const L = [[.5, 1], [1, .5], [1.0032, .5], [2, .12]].map(([r, a]) => { const x = c.createOscillator(), q = c.createGain(); x.frequency.value = s.f * r; q.gain.value = a; x.connect(q).connect(g); x.start(); return x; });""",
 """const q9 = this._bellOf(o), e9 = this._bellBuf(q9.id, q9.s); if (!e9.b) return; const L = [1].map(() => { const x = c.createBufferSource(), l = c.createBiquadFilter(); x.buffer = e9.b; l.type = 'lowpass'; l.frequency.value = 700; x.connect(l).connect(g); x.start(t, .5); return x; }); /* 打つ前の唸り：鐘の余韻だけを、低く */"""),
("this.hum.gain.setTargetAtTime(.10 * k * k, t, .04);","this.hum.gain.setTargetAtTime(.8 * k * k, t, .04);"),
("this._pack('place'); this._pack('l_tide');","this._pack('kane'); this._pack('mizu'); this._pack('place'); this._pack('l_tide');"),
("['body', 'arms', 'world'].map(","['body', 'ashi', 'arms', 'world'].map("),
("if (mv > .2 && !this.tideOn) { this.tideOn = tv > 0 ? 1 : -1; this.play(","if (mv > .2 && !this.tideOn) { this.tideOn = tv > 0 ? 1 : -1; if (now > (this.tdT ?? 0) && (this.tdT = now + 26)) /* 重いコマで水面が止まって見えるたび、鳴り直して重なっていた */ this.play("),
# 発振音をやめる：tone と noise の呼び出しは、近い録音へ
("noise(...a) { this.S.noise(...a); } tone(...a) { this.S.tone(...a); }",
 """noise(d, f0, f1, g = .1, q = 1, type, w = 0) { if (!this.ok) return; const v = clamp(g / .25, .12, 1.4); if (d > .7) return this.play('amb/gust', { self: 1, v, dB: -3, r: clamp(f0 / 500, .55, 1.7), len: d * 1.6, delay: w, pri: 4 }); this.play(f0 < 500 ? 'koka/ochi_sand' : f0 < 1500 ? 'koka/keri_sand' : 'foley/cloth', { self: 1, v, dB: -6, r: clamp(f0 / 900, .6, 1.5), delay: w, pri: 4 }); }
  // 仕組みに付ける短い音。発振音は使わず、高さと長さから録音を選ぶ：澄んだ音＝小さな鐘、かちり＝刃と木、低い音＝呻き、触れた音＝革
  tone(f, f1 = f, d = .1, g = .05, type, w = 0) { if (!this.ok) return; const v = clamp(g / .05, .1, 1.8), o = { self: 1, v, delay: w, pri: 4 }; if (f >= 480 && d >= .5 || f >= 1000 && d >= .18) { const [n, r] = kaneOf(f); if (!this.packs.kane?.u) { this._pack('kane'); return; } return this.play(n, { ...o, r, dB: -15, len: d * 2.5, j: .004 }); } if (f >= 1000) return this.play('impact/metal_dagger', { ...o, r: clamp(f / 1800, .8, 1.8), dB: -20, len: .07 }); if (f >= 480 && d <= .2) return this.play('foley/leather', { ...o, r: 1.15, dB: -5 }); if (d < .3) return this.play('impact/wood_dagger', { ...o, r: clamp(f / 260, .5, 1.5), dB: -13 }); this.play('amb/moan', { ...o, r: clamp(f / 300, .5, 1.8), dB: -9, len: d * 2 }); }"""),
("  loop(t, f, q, g) { const c = this.c,","  get mu() { return this.A.ok !== false; } // 録音が読める間（読んでいる間も）は、合成は鳴らさない\n  loop(t, f, q, g) { const c = this.c,"),
("type = 'bandpass', w = 0, rv = .25) { const c = this.c; if (!c) return;","type = 'bandpass', w = 0, rv = .25) { const c = this.c; if (!c || this.mu) return;"),
("w = 0, rv = .3, at = .003) { const c = this.c; if (!c) return;","w = 0, rv = .3, at = .003) { const c = this.c; if (!c || this.mu) return;"),
("  music(on, ph) { const c = this.c; if (!c) return; const t","  music(on, ph) { const c = this.c; if (!c || this.mu) return; const t"),
("  amb(h, near, t) { if (!this.wind)","  amb(h, near, t) { if (this.mu) return; if (!this.wind)"),
# 野のピアノ：輪にしない。短い節を、順・間・大きさ・左右をばらばらに
("  bossTrack(ph) {","""  // 野の曲（ゼルダの伝説 BotW の作り手の決まり、CEDEC 2017）：輪の曲は流さず、いつも聞こえるのは環境音だけ。ピアノの短い節を、間を空けて置く
  _fushi(x, now, teki) { const p = 'pf_' + this.region, n = 'pf/' + this.region; if (!this.I.clips[n]) return; if (this.cur || teki || this.fight || x.mode !== 'play' || now < (this.lull ?? 0)) { this.pfT = Math.max(this.pfT ?? 0, now + rnd(9, 16)); return; } this.pfT ??= now + rnd(12, 22); if (now > this.pfT - 9 && !this.packs[p]?.u) this._pack(p); if (now < this.pfT) return; const i = this.lastV[n], a = rnd(0, 6.283), P = x.P.pos, v = this.play(n, { p: { x: P.x + Math.sin(a) * 9, y: P.y + 3, z: P.z + Math.cos(a) * 9 }, ref: 9, max: 60, v: rnd(.5, 1), dB: 3, j: 0, w: 1.5, occ: 0, pri: 7, late: 6 }); const k = this.lastV[n], L = this.I.clips[n].v[k]?.[2] ?? 8; this.pfT = now + L + (Math.random() < .32 ? rnd(1.5, 4) : rnd(13, 36)); return v; }
  bossTrack(ph) {"""),
("if (!id) return; const teki = x.foes?.some(f => f.aggro && !f.dead && Math.hypot(f.pos.x - x.P.pos.x, f.pos.z - x.P.pos.z) < 26);","const teki = x.foes?.some(f => f.aggro && !f.dead && Math.hypot(f.pos.x - x.P.pos.x, f.pos.z - x.P.pos.z) < 26); this._fushi(x, now, teki); if (!id) return;"),
])
# 言葉：体言止め
R('game.js',[
("row('hp', '体力', '倒れにくくなる',","row('hp', '体力', '',"),("row('st', 'スタミナ', '長く動ける',","row('st', 'スタミナ', '',"),("row('at', '攻撃力', '傷が深くなる',","row('at', '攻撃力', '',"),
("{ ...go('装備を替える', gearKey), s: '武器・お守り' }","{ ...go('装備', gearKey), s: '' }"),("{ ...go('移動する', travel), s: S.bells.length > 1 ? `訪れた鐘 ${S.bells.length}か所` : 'ほかの鐘を訪れると使える',","{ ...go('移動', travel), s: '',"),
("s: '戦い方を選ぶ' }","s: '' }"),("s: '名残を納めて、この土地を直す' }","s: '' }"),
("'空中で跳ぶと翼を広げる\\n斬れば落下攻撃'","'空中でジャンプ　滑空\\n空中で攻撃　落下攻撃'"),("'壁に向かって跳べば登れる'","'壁の前でジャンプ　壁登り'"),("'跳ぶ　駆け上がる\\n避ける　手を離す'","'ジャンプ　駆け上がり\\n回避　手放し'"),("'溜めきって放つと技が出る'","'最大まで溜めて攻撃　武器の技'"),("tip('鐘は応えない')","tip('反応なし')"),
("k === 'inside' ? 'こちら側からは開かない' : k === 'tide' ? '水圧で開かない' : '鍵がかかっている'","k === 'inside' ? '反対側から施錠' : k === 'tide' ? '水圧で開閉不可' : '施錠中'"),
])
R('mado.js',[("el('h3', '', Y, '鐘でできること'); for","for"),("r.off ? '不足' : '上げる'","r.off ? '不足' : '強化'"),("`必要な名残 ${o.cost.toLocaleString()}（あと ${n.toLocaleString()}）`","`必要 ${o.cost.toLocaleString()}　不足 ${n.toLocaleString()}`"),("`必要な名残 ${o.cost.toLocaleString()}`","`必要 ${o.cost.toLocaleString()}`"),("el('small', '', t, r.na);","r.na && el('small', '', t, r.na);"),("'所持する名残'","'所持'"),
("#menu .kn h3 small","#menu .ky{padding-top:36px}#menu .kn h3 small")])
R('kamae.js',[("'弾いた相手の隙が長くなる'","'弾き成功時、敵の隙が延長'"),("'回避の消費スタミナが増える'","'回避の消費スタミナ増加'"),("'回避から締めの一撃を出せる'","'回避直後の攻撃が締めの一撃に変化'"),("'受けられなくなる'","'防御不可'"),("'溜めている間は怯まない'","'溜め中、怯み無効'"),("'溜め攻撃の消費スタミナが増える'","'溜め攻撃の消費スタミナ増加'"),("'切っ先で当てると威力が増す'","'切っ先の命中で威力上昇'"),("'懐では威力が落ちる'","'近距離の威力低下'"),("'選べない'","'選択不可'"),("t: '使わない', kiki: '元のまま'","t: 'なし', kiki: '効果なし'")])
R('watashi.js',[("'灯りがともり、遠くからも見える'","'灯台の点灯。遠方からの目印'"),("'休むたび、回復薬を一本多く汲める'","'休息時の回復薬 +1'"),("'一帯の霧が晴れる'","'一帯の霧の消滅'"),("'案山子が近くの敵の方を向く'","'案山子による敵の探知'"),("'満潮のたび、荷が流れ着く'","'満潮ごとの漂着物'"),("'町に水が戻る'","'町の水路の復旧'"),("`修繕する`","`修繕`"),("'名残が足りない'","'名残不足'")])
import re,glob
Z={"'石を積んだ\\n次に倒れたら、ここで目を覚ます'":"'石積み完了\\n次の復活地点'","'立ち止まって避けると受ける\\n引きつければ弾き返す'":"'静止して回避　防御\\n直前で防御　弾き'","'溜めきって放つと技が出る\\n青いゲージは斬るたびに戻る'":"'最大まで溜めて攻撃　武器の技\\n青ゲージ　攻撃で回復'","'煙の上で跳べば舞い上がる'":"'煙の上でジャンプ　上昇'","'避ける釦で、馬から降りる'":"'回避　下馬'","'戦闘中は開けない'":"'戦闘中は使用不可'","'潮が引いた'":"'干潮'","'まだ何も無い'":"'所持品なし'","'馬は、ここへは来ない'":"'馬を呼べない場所'"}
n=0
for f in glob.glob(D+'/*.js')+glob.glob(D+'/mech/*.js'):
    t=open(f,encoding='utf8').read(); u=t
    for a,b in Z.items(): u=u.replace(a,b)
    if u!=t: open(f,'w',encoding='utf8').write(u); n+=1
print('体言止め',n,'本')
