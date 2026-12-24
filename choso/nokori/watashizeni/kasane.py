#!/usr/bin/env python3
# 渡し銭の六つ・遠間の根もとの直し を入れる。kasane.py <choso の道> [--tameshi]。一つでも元の文が合わなければ、何も書かない
import sys, os
C = os.path.abspath(sys.argv[1]); T = {}
def sub(f, a, b, n=1):
    p = os.path.join(C, f); t = T.get(p) or open(p, encoding='utf-8').read(); c = t.count(a)
    if c != n: sys.exit(f'止まりました：{f} に {c} 箇所（{n} のはず）: {a[:110]}')
    T[p] = t.replace(a, b)
G, A, K, O = 'game/js/game.js', 'game/js/arms.js', 'game/js/kamae.js', 'game/js/ato.js'
# ---- 渡し銭：条件の言葉
sub(O, "k === 'rung' ? !!S.ato?.[id] :", "k === 'rung' ? !!S.ato?.[id] : k === 'watashi' ? !!S.watashi?.[id] :")
sub(O, "(k === 'rung' ? S.ato?.[id] : S.laid?.[id]?.[2])", "(k === 'rung' ? S.ato?.[id] : k === 'watashi' ? S.watashi?.[id] : S.laid?.[id]?.[2])")
sub(O, "／ 'rung:鐘の名' この仕組みで打った後。", "／ 'rung:鐘の名' この仕組みで打った後 ／ 'watashi:鐘' 残響を沈めた後（watashi.js）。")
# ---- 渡し銭：game.js
sub(G, "import { kane, totonoe, erabu } from './mado.js';", "import { kane, totonoe, erabu } from './mado.js';\nimport { Watashi, mada, ban as watashiBan, shizumeru } from './watashi.js';")
sub(G, "let AT = null;", "let WS = null; // 渡し銭（watashi.js）\nlet AT = null;")
sub(G, "AT = new ATO.Ato({ S, save,", "WS = new Watashi({ S, save, ctx, A, hud: () => hud(), flasks: () => flasks(), get W() { return W; }, get P() { return P; }, get AT() { return AT; } }); AT = new ATO.Ato({ S, save,")
sub(G, "if (mode === 'play') { makeOne(); AT?.tick(dt);", "if (mode === 'play') { makeOne(); WS?.tick(dt); AT?.tick(dt);")
sub(G, "function renew() {", "function renew() { WS?.yasumi();")
sub(G, "...fuda(S).map(([t, i]) => go(t, () => kamaeMenu(i))),", "...fuda(S).map(([t, i]) => go(t, () => kamaeMenu(i))), mada(S, bell().id) && go('渡し銭', watashiMenu),")
sub(G, "function applySet() {", """// 渡し銭：沈めたら立ち上がり、変わる所へ一度だけ目が向く（棒か視点に触れたら、すぐ返す）
function watashiMenu() { const id = bell().id; erabu($('menu'), { ...watashiBan(S, id), kime: () => { if (!shizumeru(S, id)) { deny(); return; } save(); hud(); const m = $('menu'); m.className = ''; m.dataset.k = ''; mode = 'play'; P.c = null; P.cn = ''; P.bl = .5; const p = P.pos.clone(), b = bell(); b.sw = .4; A.bell?.(.8); A.play?.('water/plunge', { p, dB: 2 }); ring(new V3(b.x, P.pos.y + .06, b.z), 5, 7, 0); vib(30); cam.show = { f: { pos: WS.me(id) }, t: 7 }; }, back: menu }); }
function applySet() {""")
# ---- 遠間：刃のどこで当てたかを、振った刃の上の割合で見る。短い武器は、手もと 50cm までが根もと
sub(G, "hit = new V3(x, clamp(y, o.pos.y + .5, o.pos.y + o.h), z); break;", "hit = new V3(x, clamp(y, o.pos.y + .5, o.pos.y + o.h), z); hit.u = u; /* 刃のどこか（0 手もと〜1 先） */ break;")
sub(A, "const u = toma(reach);", "const u = toma(at.u ?? reach, L);")
i = "/** 刃のどこで当てたか（0 手もと〜1 先）→ 遠間の構えの倍 */\nexport const toma = r => r > KAZU.saki ? KAZU.sakiBai : r < KAZU.ne ? KAZU.neBai : 1;"
sub(K, i, "/** 刃のどこで当てたか（0 手もと〜1 先）と刃の長さ（m）→ 遠間の構えの倍。根もとは長さの四割五分まで。短い武器でも、手もと 50cm までは根もと（でないと、短い斧はいつも先で当たり、欠点が消える）。先は、手もとから 60cm より遠い所だけ */\nexport const toma = (r, l = 1.1) => { const n = Math.min(.92, Math.max(KAZU.ne, KAZU.neM / l)); return r < n ? KAZU.neBai : r > KAZU.saki && r * l > KAZU.sakiM ? KAZU.sakiBai : 1; };")
sub(K, "ne: .45,", "ne: .45, neM: .5, sakiM: .6,")
if '--tameshi' in sys.argv: print('全部の文が合う', len(T), 'ファイル'); sys.exit(0)
for p, t in T.items():
    q = p + '.tmp8'; open(q, 'w', encoding='utf-8').write(t); os.replace(q, p)
print('書いた', *[os.path.relpath(p, C) for p in T])
