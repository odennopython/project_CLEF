# 主を倒した時、もう起きている拠点の「倒した後だけ出る者」（when）を出す（前は、拠点が一度眠るまで出なかった）
import sys
p=sys.argv[1]+'/game.js'; s=open(p,encoding='utf8').read()
a="if (f.boss) { slow = .5; if (!S.slain.includes(f.bid)) S.slain.push(f.bid); modosu(); save();"; assert s.count(a)==1
s=s.replace(a,a.replace("modosu();","modosu(); ato2();"))
b="function sitesTick(force) {"; assert s.count(b)==1
s=s.replace(b,"function ato2() { for (const [id, L] of live) { const s = W.sites.find(s => s.id === id); (s?.foes ?? []).forEach((d, i) => { if (!d.when || !WHO.ok(d.when) || L.some(f => f.key === id + '#' + i) || CR.wait.some(e => e.s === s && e.i === i)) return; CR.wait.push({ s, d, i, L, x: s.x + d.x, z: s.z + d.z }); }); } } // 主を倒した後だけ出る者\n"+b)
open(p,'w',encoding='utf8').write(s)
