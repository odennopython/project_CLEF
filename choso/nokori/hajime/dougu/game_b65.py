"""game.js へ当てる行（B65）：python3 game_b65.py <game.js>"""
import sys,os
f=sys.argv[1]; s=open(f).read()
def r(a,b):
    global s
    if s.count(a)!=1: raise SystemExit(f'当たらない {s.count(a)}か所：{a[:120]}')
    s=s.replace(a,b)
r("import { Guide, GOALS } from './guide.js';\n","import { Guide, GOALS } from './guide.js';\nimport * as ATO from './ato.js';\n")
r("  bloom() { for (const id in S.laid ?? {}) { const [x, z, t] = S.laid[id], m = Math.max(0, (Date.now() - t) / 6e4), r = 3 + 27 * Math.min(1, m / 10) ** .7 + 30 * clamp((m - 10) / 170, 0, 1), k = .25 + .75 * Math.min(1, m / 8); W.bury?.(id, x, z, r, k); } },","  bloom() { ATO.bloom(S, W); }, // 輪の大きさと速さは ato.js（人は 60m まで、大きな主は 300m あまり）")
r("if (S.laid && T - (WHO.bt ?? -99) > 10) {","if (S.laid && T - (WHO.bt ?? -99) > ATO.every(S)) {")
r("  if (f.chief) { slow = .5; if (!S.slain.includes(f.bid)) S.slain.push(f.bid); save();","  if ((f.chief || f.boss) && (!f.who || f.laid)) { ATO.laid(S, f.bid, f.arena && ATO.LORD[f.bid] && !f.who ? f.arena : f.pos); after(3.4, () => { WHO.bt = T; WHO.bloom(); }); } // 主が鎮まった所から、土地が生き返る（docs/28 §2）。葬れる主（who のある主）は、葬った時だけ。力で倒しても、土地は変わらない（27 §3）\n  if (f.chief) { slow = .5; if (!S.slain.includes(f.bid)) S.slain.push(f.bid); save();")
r("  if (!W.sites) legacy(W); ","  if (!W.sites) legacy(W); ATO.mukashi(S, W.sites); WHO.bloom(); ")
r("(S.laid ??= {})[id] = [Math.round(f.x * 10) / 10","(S.laid ??= {})[id] ??= [Math.round(f.x * 10) / 10") # 主は killFoe で大きな輪を先に書いてある
open(f+'.t','w').write(s); os.replace(f+'.t',f); print('当てた',f)
