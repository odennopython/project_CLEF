#!/usr/bin/env python3
# 打たれた音・止めの重さ・弾かれた火花・足の跳び（弾かれの直し 3afa206 の後に当てる）。--me で大石段の目も。kasane.py <choso の道> [--me] [--tameshi]。一つでも元の文が合わなければ、何も書かない
import sys, os
C = os.path.abspath(sys.argv[1]); T = {}
def sub(f, a, b, n=1):
    p = os.path.join(C, f); t = T.get(p) or open(p, encoding='utf-8').read(); c = t.count(a)
    if c != n: sys.exit(f'止まりました：{f} に {c} 箇所（{n} のはず）: {a[:110]}')
    T[p] = t.replace(a, b)
G, K, M, O = 'game/js/game.js', 'game/js/kara.js', 'game/js/moves.js', 'game/js/anim/motion.js'
# ---- 弾かれた時の火花：一段目は大きく、刃の逸れた側へ。二段目から先（削る）は、前の大きさ
sub(K, "  ctx.FX.burst?.(at, 18, 6, [6, 3.6, 1.6, 1], .038, .42, { g: -12 });", "  const mae = P.body?.tip && P.pb ? v().copy(P.body.tip).sub(P.pb).setY(0) : v(), yoko = P.c?.next && !HAJIME.test(P.cn) || ctx.T < (f.suji ?? -9); if (mae.lengthSq() < 1e-6) mae.set(Math.sin(P.face), 0, Math.cos(P.face)); mae.normalize().setY(.55).normalize(); /* 刃の進む側の、少し上へ */ if (yoko) ctx.FX.burst?.(at, 14, 6, [6, 3.6, 1.6, 1], .038, .42, { g: -12, d: mae }); else ctx.FX.burst?.(at, 26, 7, [6, 3.6, 1.6, 1], .058, .5, { g: -11, d: mae });")
# ---- 2 打たれた音：相手の得物で四つに分ける（斬られた時は今まで通り）
if 1:
 sub(G, "  A.hurt({ big: ps >= 60 }); hap(ps >= 60 ? 'down' : 'hurt'); R.fx.hurt = 1; const d =", "  A.hurt({ big: ps >= 60, u: uchi(foes.find(f => f.pos === from), ps) }); hap(ps >= 60 ? 'down' : 'hurt'); R.fx.hurt = 1; const d =")
 sub(G, "function hurtMe(dm, ps, from, big_) {", """// 何に打たれたか：kamu 噛む・爪、tsuku 突く、ishi 石や氷の体、katamari 錨・鎚・大男。空なら斬られた音
const KEMONO = /hound|wolf|crab|kani|crawler|flea|worm|ray$|eel|same$|gull|heron|bat$|toad|frog|goat|boar|bull|mare|beast|bird|cormorant|kawauso|funamushi|slug|spider|owl|seal|snake|gulper|leech|potocto|mosquito|finch|reedhands|rootman|rat/, ISHI = /statue|husk|obsidian|slag|snowdrift|pillar|cliffeater|golem|_iwa/, OMO = /giant|oldrek|hammer|sledger|smith|founder|ringer|bell(?!ows)|anchor|ikari|captain|tusker/;
const uchi = (f, ps) => !f ? '' : f.uchi ?? (KEMONO.test(f.kind) ? 'kamu' : ISHI.test(f.kind) ? 'ishi' : /pike|thrust|tsuki|stab|^pk_(?!sweep)/.test(f.cn) || f.kind === 'spear' && !/sweep/.test(f.cn) ? 'tsuku' : OMO.test(f.kind) || ps >= 60 && f.boss ? 'katamari' : '');
function hurtMe(dm, ps, from, big_) {""")
 sub('game/js/audio.js', "this.play(`impact/${o.mat ?? 'flesh'}_${o.w ?? 'axe'}`, { dB: 1, pri: 9, self: 1, r: .9 }); this.play('breath/hurt'", "const U = UCHI[o.u]; if (!U) this.play(`impact/${o.mat ?? 'flesh'}_${o.w ?? 'axe'}`, { dB: 1, pri: 9, self: 1, r: .9 }); else for (const [n, q] of U) this.play(n, { pri: 6, self: 1, ...q }); this.play('breath/hurt'")
 sub('game/js/audio.js', "const KINDS = {", """// 打たれた音の四つ（芯と、もう一枚）。斬られた音は impact/flesh_axe のまま
const UCHI = { kamu: [['impact/flesh_dagger', { pri: 9, dB: 0, r: 1.3 }], ['koka/kuda_kara', { dB: 9, r: .62 }]], tsuku: [['impact/flesh_spear', { pri: 9, dB: 0, r: 1.32 }], ['impact/metal_dagger', { dB: -4, r: 1.1 }], ['impact/suck', { dB: 1, r: 1.25 }]], ishi: [['impact/stone_hammer', { pri: 9, dB: 5, r: .78 }], ['koka/kuda_ishi', { dB: 6, r: .7, delay: .02 }]], katamari: [['impact/metal_anchor', { pri: 9, dB: 0, r: .66 }], ['impact/slam', { dB: 0, r: .85 }]] };
const KINDS = {""")
# ---- 3 止めに、相手の重さを入れる
if 1:
 sub(G, "f.hs = Math.max(f.hs ?? 0, W_[1]); {", "const om = omoi(f); f.hs = Math.max(f.hs ?? 0, W_[1] * om); {")
 sub(G, "stopMe(W_[0]); kick(0, yoko(d), W_[3]);", "stopMe(W_[0] + clamp((om - 1) * .05, 0, .02)); kick(0, yoko(d), W_[3]);")
 sub(G, "const omosa = hv =>", "// 相手の重さ（foes.js の MASS）：犬 .8、人 1、騎士・像・大男 1.3、主 1.5。相手の側の止めに掛ける\nconst omoi = f => { const m = f.mass ?? EXT.mass?.[f.kind] ?? clamp((f.h ?? 1.8) / 1.8, .6, 3); return f.boss ? OMOI_NUSHI : m >= 1.45 ? 1.3 : m <= .75 ? .8 : 1; }, OMOI_NUSHI = 1.5;\nconst omosa = hv =>")
 sub(G, "EXT.foes = { ...f.FOES };", "EXT.foes = { ...f.FOES }; EXT.mass = f.MASS;")
# ---- 足：技や転がりから歩きへ移る時、宙の足が1コマで着く所へ飛んでいた（25〜50cm）。離れていれば、一歩で運ぶ
sub(O, "if (on) { m.on = true; m.px = hx; m.pz = hz; m.pw = hw; m.land = 1; m.gl = null; } }", "if (on) { const tb = S.ck || m.wx === undefined ? 0 : Math.hypot(hx - m.wx, hz - m.wz); if (tb > Math.max(.10, 5 * dt) && tb < 1.5) { m.st = { t: 0, T: clamp(.10 + tb * .22, .12, .22), x: m.wx, z: m.wz, w: m.ww, h: .05 }; hx = m.wx; hz = m.wz; hw = m.ww; m.ex = hx - wx; m.ez = hz - wz; up = Math.max(up, .015); } else { m.on = true; m.px = hx; m.pz = hz; m.pw = hw; m.land = 1; } m.gl = null; } }")
sub(O, "       if (!on && f.c && f.t < .12 && FLY[pick?.[0]]) up =", "       if (m.st && f.c && f.t < .12 && FLY[pick?.[0]]) on = false; /* 踏み替えの途中で転がったら、足はそのまま床を離れる */\n       if (!on && f.c && f.t < .12 && FLY[pick?.[0]]) up =")
# ---- 体が触れ合うと「間合い」が負になり、近い技（near: 0）まで選べず、壁ぎわの敵がずっと手を出さなかった
for f in ('game/js/foes.js', 'game/js/creatures.js'): sub(f, "g = (near(f, P) - f.r - P.r) / REL(f), bh", "g = Math.max(0, near(f, P) - f.r - P.r) / REL(f), bh")
if '--tameshi' in sys.argv: print('全部の文が合う', len(T), 'ファイル'); sys.exit(0)
for p, t in T.items():
    q = p + '.tmp8'; open(q, 'w', encoding='utf-8').write(t); os.replace(q, p)
print('書いた', *[os.path.relpath(p, C) for p in T])
