# 当たりの手応え（docs/40-omosa.md §9）：python3 kasane.py <choso> [--tameshi]
import sys
C = sys.argv[1]; DRY = '--tameshi' in sys.argv; bad = 0; S = {}
def kae(f, a, b, n=1):
    global bad; t = S.setdefault(f, open(f'{C}/game/js/{f}').read())
    if t.count(a) != n: print(f'× {f}：文が {t.count(a)} 個（要るのは {n}）：{a[:70]}'); bad = 1; return
    S[f] = t.replace(a, b)
if 'export function nkOsu' in open(f'{C}/game/js/ukemi.js').read(): print('もう当たっている'); sys.exit(1)
S['ukemi.js'] = open(f'{C}/game/js/ukemi.js').read().rstrip('\n') + '''
// ---------- のけぞりの上乗せ（docs/40 §9）：崩れない相手・受けた相手も、打たれたその1コマ目から、刃の進む側へ体が折れる ----------
// 見た目だけ。技の進みと刃の当たりを決め終えた後で骨を傾け、次のコマの頭で足もとの傾きを戻す（nkModosu）。止めの間は折れたまま固まり、解けたら揺れ戻る
const NA = new THREE.Vector3(), NQ = new THREE.Quaternion(), NP = new THREE.Quaternion(), UP_ = [.05, .075, .10], OR_ = [.17, .26, .36], KUBI = [.15, .24, .34];
/** 打たれた時に一度。d 遊び手から相手への向き、sv 刃の進む向き、lv 三段、g 強さ（受けた時は .8） */
export function nkOsu(f, d, sv, lv, g = 1) {
  if (!f.body?.b) return; const l = hypot(d.x, d.z) || 1, dx = d.x / l, dz = d.z / l, dn = min(1, max(0, -sv.y - .35) * 1.6), up = max(0, sv.y - .4); const x = sv.x * .9 + dx * .5, z = sv.z * .9 + dz * .5, q = hypot(x, z) || 1; /* 打ち下ろしは、崩れない相手なら頭が下へ折れる（bx,bz）。ひるむ相手は、ひるみの姿と同じ向きへ */
  f.nk = { x: x / q, z: z / q, bx: x / q * (1 - dn) - dx * dn, bz: z / q * (1 - dn) - dz * dn, lv, g: g * (f.boss ? .75 : 1) * (1 + up * .3), k: f.nk ? f.nk.k * .4 : 0, v: 0, w: 2 * PI * 2.5 / Math.sqrt(max(.8, min(1.6, f.sc ?? 1))) };
}
const NAMAE = [['spine', .4], ['chest', .6], ['thorax', .6], ['neck', 0], ['head', 0]];
export function nkNokoru(f, dt) {
  const n = f.nk; if (!n) return; const o = f.body?.root; if (!o || !(dt > 0)) return;
  if (f.hs > 0) { n.k += (1 - n.k) * (1 - Math.exp(-dt / .016)); n.v = 0; } else { const s = max(1, Math.ceil(dt / .009)), h = dt / s; for (let i = 0; i < s; i++) { n.v += (-n.w * n.w * n.k - .62 * n.w * n.v) * h; n.k += n.v * h; } if (abs(n.k) < .012 && abs(n.v) < .2) { f.nk = null; return; } }
  const c = f.c, g = n.g * n.k * (f.dead ? .35 : c?.uke || c?.shi || f.open ? .45 : c?.hit || c?.shoot || c?.cast ? .5 /* 技の間は半分：揺れるが、止まらない */ : 1), B = f.body.b, own = c?.uke || c?.shi; if (own) NA.set(n.z, 0, -n.x); else NA.set(n.bz, 0, -n.bx).normalize();
  for (const [b, r] of NAMAE) { const j = B[b]; if (!j?.parent) continue; const a = g * (r ? OR_[n.lv] * r : KUBI[n.lv] * .5); j.parent.getWorldQuaternion(NP); j.quaternion.premultiply(NP).premultiply(NQ.setFromAxisAngle(NA, a)).premultiply(NP.invert()); }
  if (!f.dead) { o.quaternion.premultiply(NQ.setFromAxisAngle(NA, g * UP_[n.lv])); n.r = 1; } o.updateMatrixWorld(true);
}
export function nkModosu(f) { if (f.nk?.r || f.nr) { const r = f.body?.root?.rotation; if (r) r.x = r.z = 0; f.nr = f.nk ? 1 : 0; } }
'''
if "from 'three'" not in S['ukemi.js']: S['ukemi.js'] = S['ukemi.js'].replace("import { clip, pose, K } from './char.js';", "import * as THREE from 'three'; import { clip, pose, K } from './char.js';", 1)
G = 'game.js'
for n in ('nkOsu', 'nkNokoru', 'nkModosu', 'nkIkusa', 'nkSaigo'):
    if n in open(f'{C}/game/js/{G}').read(): print(f'× game.js に {n} が既にある'); sys.exit(1)
import re
m = re.search(r"import \{ ([^}]*\bmark\b[^}]*) \} from './ukemi.js'", open(f'{C}/game/js/{G}').read())
if not m: print('× game.js：ukemi.js の読み込みが見つからない'); sys.exit(1)
kae(G, m.group(0), f"import {{ {m.group(1)}, nkOsu, nkNokoru, nkModosu }} from './ukemi.js'")
# 打たれた時：素で当たった時と、受けられた時
kae(G, "const d = new V3(f.pos.x - P.pos.x, .1, f.pos.z - P.pos.z).normalize(), lv = omosa(hv), W_ = TOME[lv]; mark(f, P.c?.hit || mount?.riding ? susumu(d) : d, d, lv, T);", "const d = new V3(f.pos.x - P.pos.x, .1, f.pos.z - P.pos.z).normalize(), lv = omosa(hv), W_ = TOME[lv]; { const sv = P.c?.hit || mount?.riding ? susumu(d) : d; mark(f, sv, d, lv, T); nkOsu(f, d, sv, lv); }")
kae(G, "f.hp -= dm; f.aggro = 1; f.shown = T; f.hs = Math.max(f.hs ?? 0, .033);", "f.hp -= dm; f.aggro = 1; f.shown = T; { const d = new V3(f.pos.x - P.pos.x, 0, f.pos.z - P.pos.z).normalize(); nkOsu(f, d, susumu(d), omosa(hv), .8); } f.hs = Math.max(f.hs ?? 0, .05);")
kae(G, "for (const f of foes) { f.body.uf.value *= Math.exp(-14 * dt); if (f.dead) { f.dt += dt; { const od = own(f);", "for (const f of foes) { nkModosu(f); f.body.uf.value *= Math.exp(-14 * dt); if (f.dead) { f.dt += dt; { let od = own(f); if (f.yuk > 0 && !(f.hs > 0)) { f.yuk -= rd; od *= .38; }")
kae(G, "f.anim(od); } furue(f);", "f.anim(od); } furue(f); nkNokoru(f, rd);")
kae(G, "soldier(f, fd); furue(f);", "soldier(f, fd); furue(f); nkNokoru(f, rd);")
# 争いの最後の一体：三体以上の争い・名のある者・大きな相手だけ、止めが長く、音が一瞬引き、体がゆっくり崩れ始める。一人の雑兵は、止めを少し長くするだけ。主人公は遅くしない
kae(G, "f.dead = 1; f.dt = 0; f.open = 0; f.hp = 0;", "if (!f.boss && !f.chief && !f.laid) { nkIkusa.n = T - nkIkusa.t < 45 ? nkIkusa.n + 1 : 1; nkIkusa.t = T; if (!foes.some(o => o !== f && !o.dead && !o.hid && o.aggro && near(o, P) < 24)) { const n = nkIkusa.n; nkIkusa.n = 0; if (f.hs > 0 && P.c?.hit) nkSaigo(f, n >= 3 || f.who || omoi(f) > 1); } } f.dead = 1; f.dt = 0; f.open = 0; f.hp = 0;")
kae(G, "function killFoe(f) {", "const nkIkusa = { n: 0, t: -99 }; // 一つの争いで倒した数\nfunction nkSaigo(f, big_) { if (f.nk) f.mage = { x: f.nk.x, y: (f.uk?.dy ?? 0) * .3, z: f.nk.z, k: big_ ? 1.4 : 1 }; /* 飛び散りの向き（kizu.js が読む） */ if (!big_) { f.hs = Math.max(f.hs, .117); stopMe(.067); return; } f.hs = Math.max(f.hs, .2); f.yuk = .22; stopMe(.117); if (f.uk) f.uk.lv = Math.max(1, f.uk.lv); if (f.tome) { f.tome.am = .045; f.tome.of = f.hs; } if (f.nk) f.nk.g *= 1.3; cam.hk = Math.max(cam.hk ?? 0, .075); A.dip?.(-9, .2, .8); }\nfunction killFoe(f) {")
# 止めの間に回避を押したら、止めを切って先へ進める（回避が止めの分だけ遅れない）
kae(G, "const pd = own(P);", "if (P.hs > 0 && P.q?.k === 'roll' && P.c?.hit) P.hs = 0; const pd = own(P);")
if bad: print('何も書いていない'); sys.exit(1)
if not DRY:
    for f, t in S.items(): open(f'{C}/game/js/{f}', 'w').write(t)
print('文は全部合う' if DRY else '書いた')
