# 潮を変えても、近くの拠点の敵が入れ替わらない → 入れ替える：python3 ushio.py <choso>（game.js だけ。二度当てても同じ）
#  敵を置くか決めるのは、拠点が起きた一度だけ。引き潮で来て鐘を打っても、満ち潮の主（水鏡の二人ほか）が現れず、200m 離れるか跪き直すまで庭は空だった
import sys, os
C = sys.argv[1]; q = C + '/game/js/game.js'; t = open(q).read()
a = "for (const [d, s] of near2) { wake(s, force && d < 30); } near2.length = 0;"; b = a + " shioKae();"
c = "function sitesTick(force) {"; d = """// 潮が替わったら、起きている拠点の「引き潮だけ・満ち潮だけ」の敵を入れ替える。戦っている者と、近くで目に入っている者は、そのまま（離れるか目を外した時に片づく）
const SK = { hi: undefined, on: 0 }; function shioKae() {
  const hi = W.tideTo > 1; if (SK.hi !== hi) { SK.on = SK.hi === undefined ? 0 : 1; SK.hi = hi; SK.ok = null; } if (!SK.on) return; let nokori = 0;
  for (const [id, L] of live) { const s = W.sites.find(s => s.id === id); (s?.foes ?? []).forEach((d, i) => { if (!d.tide) return; const key = id + '#' + i, f = L.find(f => f.key === key), D = Math.hypot(s.x + d.x - P.pos.x, s.z + d.z - P.pos.z); if ((d.tide === 'high') !== hi) { if (!f || f.dead) return; if (f.aggro || f === boss || f === lock || D < 40 && onScreen(f)) nokori = 1; else unmake(f); } else if (!f && !SK.ok?.has(key)) { if (D < 9) nokori = 1; else { (SK.ok ??= new Set()).add(key); if (!CR.wait.some(e => e.s === s && e.i === i)) CR.wait.push({ s, d, i, L, x: s.x + d.x, z: s.z + d.z }); } } }); }
  if (!nokori) { SK.on = 0; SK.ok = null; }
}
""" + c
if 'shioKae' not in t:
    for x in (a, c):
        if t.count(x) != 1: sys.exit(f'当たらない（{t.count(x)}）。何も書いていない')
    t = t.replace(a, b).replace(c, d)
    open(q + '.t', 'w').write(t); os.replace(q + '.t', q)
print('当てた', q)
