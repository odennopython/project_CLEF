#!/usr/bin/env python3
"""言葉の列（一度に一つ、始めの30秒は多くて一つ）。画面の部品①が入った本編への差分。
使い方：python3 ateru2.py <game の道> [--write] [--out=別の道]。一つでも当たらなければ何も書かない。"""
import sys, os
G=sys.argv[1]; W='--write' in sys.argv; OUT=next((a[6:] for a in sys.argv if a.startswith('--out=')),G); P={'index.html':[],'js/game.js':[],'js/gear.js':[]}
def r(f,a,b): P[f].append((a,b))
g='js/game.js'
# 言葉の列：教える言葉と土地の名は、場が空くのを待つ（自分では消えず、次のコマでまた聞かれる）。押した返事（息が切れた・開かない）はすぐ出て、下の言葉を引かせる
r(g,"function tip(s, d = 2.2) {","""// 言葉は一度に一つ（docs/37 §6）。aki()＝いま、教える言葉か土地の名を出して良いか。始めの18秒は無し、30秒までは合わせて一つまで。KO.re＝読み終わる前に、押した返事に引かされた時、もう一度言うための手
const KO = { n: 0, t0: -99, end: -99 }, hajime = () => T - KO.t0, kesu = e => { if (e.className) e.className = ''; };
const aki = (ma = 5) => T > tipT && T - Math.max(tipT, KO.end) > ma && !(hajime() < 18 && !tataku()) && !(hajime() < 30 && KO.n > 0) && !$('got')?.classList.contains('on') && !$('use').classList.contains('on') && !(T < (KO.big ?? -9)) && !P.dead;
function tip(s, d = 2.2) { if (KO.re && T < KO.rt) KO.re(); KO.re = null; KO.n++; kesu($('area')); """)
r(g,"function name(s) { if (area === s) return; area = s;","function name(s) { if (area === s) return; if (hajime() < 18 || !aki(3)) return; area = s;")
r(g,"seen.set(s, T); const e = $('area');","seen.set(s, T); KO.n++; KO.end = T + 5.7; const e = $('area');")
r(g,"|| seen.has(n) && T - seen.get(n) < 1800) return; nm.at = T;","|| seen.has(n) && T - seen.get(n) < 1800 || hajime() < 18 || !aki(3)) return; nm.at = T;")
r(g,"function big(a, b, c = '') {","function big(a, b, c = '') { KO.big = T + 5; kesu($('area')); $('tip').classList.remove('on'); tipT = Math.min(tipT, T); ")
# 始めの一分
r(g,"cam.intro = 6.2; IN.hint = T; }","cam.intro = 6.2; IN.hint = T; KO.t0 = T; KO.n = 0; }")
r(g,"> 4 && calmNow()) { P.gtip = T;","> 4 && calmNow() && aki(1)) { P.gtip = T;")
r(g,"if (!S.climbed && !P.cl.m && calmNow()) {","if (!S.climbed && !P.cl.m && calmNow() && aki(3)) {")
# 順番待ち（oshie）は、場が空くまで待つ。始めの42秒は出さない。読み終わる前に押した返事に引かされたら、列の頭へ戻す
r(g,"if (!MATSU.length || T < tipT + 2 || boss || P.dead || P.cl || P.gl || P.inAir || !calmNow()) return; const [k, t, d] = MATSU.shift(); (S.osh ??= {})[k] = 1; save(); tip(t, d); };","if (!MATSU.length || hajime() < 42 || !aki(5) || boss || P.dead || P.cl || P.gl || P.inAir || tataku() || !calmNow()) return; const q = MATSU.shift(), [k, t, d] = q; (S.osh ??= {})[k] = 1; save(); tip(t, d); KO.rt = T + 4; KO.re = () => { delete S.osh[k]; MATSU.unshift(q); }; };")
r(g,"&& T - (P.utip ?? -99) > 12) { P.utip = T;","&& T - (P.utip ?? -99) > 12 && aki(3)) { P.utip = T;")
r(g,"ma = T > tipT && T - (P.osT ?? -99) > 5;","ma = T - (P.osT ?? -99) > 5 && aki(3);")
r('js/gear.js',"A.ready() && !$('tip').classList.contains('on') &&","A.ready() && C.aki(5) &&")
r(g,"splash, vib, tip, ring,","splash, vib, tip, aki, ring,")
# 主と戦う間は、下の帯をさらに18点上げる（主の名と三行の一塊に見えていた）
r('index.html',".mirror #tip.sita{right:auto;",".sita{--nu:0px}body:has(#boss.on) .sita{--nu:18px}.mirror #tip.sita{right:auto;")
r('index.html',"bottom:calc((14px + 26px*var(--tz) + var(--sb))/var(--tz));max-width","bottom:calc((14px + var(--nu) + 26px*var(--tz) + var(--sb))/var(--tz));max-width")
bad=0; res={}
for f,L in P.items():
    s=open(f'{G}/{f}',encoding='utf-8').read()
    for a,b in L:
        n=s.count(a)
        if n!=1: bad+=1; print(f'当たらない（{n}か所）{f}: {a[:110]!r}'); continue
        s=s.replace(a,b)
    res[f]=s
if bad: print(f'{bad}件が当たらない。何も書いていない'); sys.exit(1)
print('全部当たる：',{f:len(L) for f,L in P.items()})
if W:
    for f,s in res.items(): os.makedirs(os.path.dirname(f'{OUT}/{f}') or '.',exist_ok=True); open(f'{OUT}/{f}','w',encoding='utf-8').write(s)
    print('書いた：',OUT)
