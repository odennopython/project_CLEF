#!/usr/bin/env python3
# 弾かれても手が進む・打たれた音の四つ分け・止めの重さ・大石段の目。kasane.py <choso の道> [--oto] [--tome] [--me] [--tameshi]。印が無ければ、弾かれの直しと足の擦りだけ。一つでも元の文が合わなければ、何も書かない
import sys, os
C = os.path.abspath(sys.argv[1]); T = {}
def sub(f, a, b, n=1):
    p = os.path.join(C, f); t = T.get(p) or open(p, encoding='utf-8').read(); c = t.count(a)
    if c != n: sys.exit(f'止まりました：{f} に {c} 箇所（{n} のはず）: {a[:110]}')
    T[p] = t.replace(a, b)
G, K, M, O = 'game/js/game.js', 'game/js/kara.js', 'game/js/moves.js', 'game/js/anim/motion.js'
# ---- 1 弾かれ：次の一振りは、連撃の先の段から
sub(G, "P.c?.next && P.t < P.c.len ? P.c.next : 'l1'; swing(n);", "P.cn === 'wall' && P.wn ? P.wn : P.c?.next && P.t < P.c.len ? P.c.next : 'l1'; P.wn = ''; swing(n);")
sub(M, "{ free: .42, esc: .22, cost: 0 }),", "{ free: .25, esc: .22, cost: 0 }), // 次の一振りは、跳ねた刃がいちばん引けた所（0.25秒）から出る")
# 殻：連撃の一段目だけが弾かれる。刃は殻の上を滑って抜け、その先から二段目が出る。二段目から先は、弾かれずに殻を削る
sub(K, "if (P.c?.hit && !P.c.heavy) f.rec8 = 1; return { ...r, dm: r.dm * k, ps: 0, blocked: 1 };", "const sk = P.c?.next && !HAJIME.test(P.cn) || ctx.T < (f.suji ?? -9); if (P.c?.hit && !P.c.heavy && !sk) { f.rec8 = 1; f.suji = ctx.T + (USUI[f.kind] ?? 0); } return { ...r, dm: r.dm * (sk ? CRUST.kezu : k), ps: 0, blocked: 1 };")
sub(K, "if (P.c?.hit && !P.dead) P.play('wall'); };", "if (P.c?.hit && !P.dead) { const n = P.c.next; P.hjL = 1; P.play('wall'); P.wn = n ?? ''; } };\nconst HAJIME = /^(l1|ra|rl|bk)$/; // 連撃の始めの一振り\nconst USUI = { mura_chichi: 3, mura_haha: 3, mura_kan: 3 }; // 殻の薄い人：一度弾いた所に筋が入り、この秒の間は弾かずに削れる。初めの一振りは、誰でも弾く")
sub(K, "export const CRUST = { hard: .4, gap: 1.6, crit: .6 };", "export const CRUST = { hard: .4, kezu: .23, gap: 1.6, crit: .6 }; // kezu：二段目から先で削る割合。手が早く回る分を引き、隙を待たずに斬り続けた時の傷の量は前と同じ")
sub(O, "return [S.prevCn === 'l2' ? 'wallL' : 'wall', false];", "return [f.hjL || S.prevCn === 'l2' ? 'wallL' : 'wall', false];")
# 壁：相手に当たった後と、相手が目の前に見えている時は、壁をかすめて火花だけ。それ以外は今まで通り弾かれ、次は縦に振る段から
sub(G, "  const at = a.clone().lerp(b, k), me = u === P; u.fl.wall = 1;", "  const at = a.clone().lerp(b, k), me = u === P; if (me && (u.hitSet.size || foes.some(f => !f.dead && !f.hid && near(u, f) < f.r + a.distanceTo(b) + 1.1 && Math.abs(wrap(angTo(u, f) - u.face)) < 1.25 && mieru(f)))) { if (!u.fl.kasu) { u.fl.kasu = 1; const z = KZ.zai(at); KZ.wall(at, b.clone().sub(a).normalize(), z, 12); A.hit(.5, { p: at, mat: z === 'ki' ? 'wood' : z === 'tetsu' ? 'metal' : 'stone', w: A.arm, n: 1 }); } return 0; } u.fl.wall = 1;")
sub(G, "// 刃が壁に当たる：", "// 主人公の胸から、相手の胸か頭が見えているか（壁の向こうの相手には、かすめた刃も届かない）\nconst mieru = f => { const e = new V3(P.pos.x, P.pos.y + 1.25, P.pos.z), h = f.h ?? 1.8; return W.ray(e, new V3(f.pos.x, f.pos.y + h * .62, f.pos.z), .02) > .93 || W.ray(e, new V3(f.pos.x, f.pos.y + h * .9, f.pos.z), .02) > .93; };\n// 刃が壁に当たる：")
sub(G, "if (r && !u.boss) u.play(me ? 'wall' : 's_wall');", "if (r && !u.boss) { const a1 = u.c?.next, z1 = M[a1]?.next, n = !a1 || a1 === 'l1' ? 'l1' : z1 && z1 !== 'l1' ? z1 : a1; /* 横の払いが止まる所では、次は締め（縦の打ち下ろし）から */ if (me) u.hjL = 0; u.play(me ? 'wall' : 's_wall'); if (me) u.wn = n; }")
sub(G, "P.strike(foes.filter(f => !f.hid), on ? (f, h) => {", "P.strike(foes.filter(f => !f.hid && !(P.fl.kasu && !mieru(f))), on ? (f, h) => {")
# ---- 2 打たれた音：相手の得物で四つに分ける（斬られた時は今まで通り）。--oto を付けた時だけ
if '--oto' in sys.argv:
 sub(G, "  A.hurt({ big: ps >= 60 }); hap(ps >= 60 ? 'down' : 'hurt'); R.fx.hurt = 1; const d =", "  A.hurt({ big: ps >= 60, u: uchi(foes.find(f => f.pos === from), ps) }); hap(ps >= 60 ? 'down' : 'hurt'); R.fx.hurt = 1; const d =")
 sub(G, "function hurtMe(dm, ps, from, big_) {", """// 何に打たれたか：kamu 噛む・爪、tsuku 突く、ishi 石や氷の体、katamari 錨・鎚・大男。空なら斬られた音
const KEMONO = /hound|wolf|crab|kani|crawler|flea|worm|ray$|eel|same$|gull|heron|bat$|toad|frog|goat|boar|bull|mare|beast|bird|cormorant|kawauso|funamushi|slug|spider|owl|seal|snake|gulper|leech|potocto|mosquito|finch|reedhands|rootman|rat/, ISHI = /statue|husk|obsidian|slag|snowdrift|pillar|cliffeater|golem|_iwa/, OMO = /giant|oldrek|hammer|sledger|smith|founder|ringer|bell(?!ows)|anchor|ikari|captain|tusker/;
const uchi = (f, ps) => !f ? '' : f.uchi ?? (KEMONO.test(f.kind) ? 'kamu' : ISHI.test(f.kind) ? 'ishi' : /pike|thrust|tsuki|stab|^pk_(?!sweep)/.test(f.cn) || f.kind === 'spear' && !/sweep/.test(f.cn) ? 'tsuku' : OMO.test(f.kind) || ps >= 60 && f.boss ? 'katamari' : '');
function hurtMe(dm, ps, from, big_) {""")
 sub('game/js/audio.js', "this.play(`impact/${o.mat ?? 'flesh'}_${o.w ?? 'axe'}`, { dB: 1, pri: 9, self: 1, r: .9 }); this.play('breath/hurt'", "const U = UCHI[o.u]; if (!U) this.play(`impact/${o.mat ?? 'flesh'}_${o.w ?? 'axe'}`, { dB: 1, pri: 9, self: 1, r: .9 }); else for (const [n, q] of U) this.play(n, { pri: 6, self: 1, ...q }); this.play('breath/hurt'")
 sub('game/js/audio.js', "const KINDS = {", """// 打たれた音の四つ（芯と、もう一枚）。斬られた音は impact/flesh_axe のまま
const UCHI = { kamu: [['impact/flesh_dagger', { pri: 9, dB: 0, r: 1.3 }], ['koka/kuda_kara', { dB: 9, r: .62 }]], tsuku: [['impact/flesh_spear', { pri: 9, dB: 0, r: 1.32 }], ['impact/metal_dagger', { dB: -4, r: 1.1 }], ['impact/suck', { dB: 1, r: 1.25 }]], ishi: [['impact/stone_hammer', { pri: 9, dB: 5, r: .78 }], ['koka/kuda_ishi', { dB: 6, r: .7, delay: .02 }]], katamari: [['impact/metal_anchor', { pri: 9, dB: 0, r: .66 }], ['impact/slam', { dB: 0, r: .85 }]] };
const KINDS = {""")
# ---- 3 止めに、相手の重さを入れる。--tome を付けた時だけ
if '--tome' in sys.argv:
 sub(G, "f.hs = Math.max(f.hs ?? 0, W_[1]); {", "const om = omoi(f); f.hs = Math.max(f.hs ?? 0, W_[1] * om); {")
 sub(G, "stopMe(W_[0]); kick(0, yoko(d), W_[3]);", "stopMe(W_[0] + clamp((om - 1) * .05, 0, .02)); kick(0, yoko(d), W_[3]);")
 sub(G, "const omosa = hv =>", "// 相手の重さ（foes.js の MASS）：犬 .8、人 1、騎士・像・大男 1.3、主 1.5。相手の側の止めに掛ける\nconst omoi = f => { const m = f.mass ?? EXT.mass?.[f.kind] ?? clamp((f.h ?? 1.8) / 1.8, .6, 3); return f.boss ? OMOI_NUSHI : m >= 1.45 ? 1.3 : m <= .75 ? .8 : 1; }, OMOI_NUSHI = 1.5;\nconst omosa = hv =>")
 sub(G, "EXT.foes = { ...f.FOES };", "EXT.foes = { ...f.FOES }; EXT.mass = f.MASS;")
# ---- 4 地形が主人公を隠す時（--me を付けた時だけ。画の確かめが済むまでは入れない）
if '--me' in sys.argv:
 sub(G, "cam.un = cam.cf || up - cam.lf > .12 ? 1 : 0;", "cam.un = cam.cf || up - cam.lf > .12 ? 1 : 0; ushiro(at, dir, d, dt);")
 sub(G, "nr = cam.un ? Math.max(n0, d - 1.1) : n0;", "nr = cam.un ? Math.max(n0, d - (cam.mae ?? 1.1)) : n0;")
 sub(G, "function camera(dt) {", """// 主人公のすぐ後ろに崖や土の背が在る時：ふだんは 1.1m 手前までを写さないが、そこに残る土が体を隠す。頭・胸・腰から目の方へ土を探し、その手前まで写さない所を寄せる（体とマントを切らない 0.5m まで）。目が土の上へ出ていても、間の土の背が頭と胸を隠し続ける時は、同じに扱う
function ushiro(at, dir, d, dt) {
  if (P.gl || P.cl) { cam.mt = 0; cam.bk = 0; } else if (T - (cam.st ?? -9) > .08) { cam.st = T; const ex = at.x - dir.x * d, ey = at.y - dir.y * d + cam.lf, ez = at.z - dir.z * d, fu = (x, y, z) => (x - ex) * dir.x + (y - ey) * dir.y + (z - ez) * dir.z; let m = 0, b = 0; for (const h of [1.6, 1.1, .8, .45]) { const x = P.pos.x, y = P.pos.y + h, z = P.pos.z, L = Math.hypot(ex - x, ey - y, ez - z); for (let s = .3; s < L - .15; s += .1) { const u = s / L, X = x + (ex - x) * u, Y = y + (ey - y) * u, Z = z + (ez - z) * u; if (W.raw(X, Z) > Y + .03) { m = Math.max(m, fu(X, Y, Z) + .12); if (h > 1) b++; break; } } } cam.mt = Math.min(m, fu(P.pos.x, P.pos.y + 1.1, P.pos.z) - .42); cam.bk = b > 1 ? (cam.bk ?? 0) + 1 : 0; }
  if (cam.bk > 2) cam.un = 1; cam.mae = (cam.mae ?? 1.1) + (clamp(d - (cam.mt ?? 0), .3, 1.1) - (cam.mae ?? 1.1)) * damp(10, dt);
}
function camera(dt) {""")
# 運んでいる足は、床を擦らない（技の終わりぎわ・弾かれた直後に、床に着いたまま 10〜27cm 滑っていた）
sub(O, "      m.wx = hx; m.wz = hz; m.ww = hw; toM(hx, hz, w2);", "      if (!m.on && Math.hypot(hx - (m.wx ?? hx), hz - (m.wz ?? hz)) > (S.ck || !moving ? .9 : 5) * dt) up = Math.max(up, .022);\n      m.wx = hx; m.wz = hz; m.ww = hw; toM(hx, hz, w2);")
if '--tameshi' in sys.argv: print('全部の文が合う', len(T), 'ファイル'); sys.exit(0)
for p, t in T.items():
    q = p + '.tmp8'; open(q, 'w', encoding='utf-8').write(t); os.replace(q, p)
print('書いた', *[os.path.relpath(p, C) for p in T])
