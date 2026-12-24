#!/usr/bin/env python3
"""画面の部品②：渡る・死・葬るの間（潮の幕）。ateru3.py の後に当てる。使い方は同じ。"""
import sys, os, shutil
H=os.path.dirname(os.path.abspath(__file__)); G=sys.argv[1]; W='--write' in sys.argv; OUT=next((a[6:] for a in sys.argv if a.startswith('--out=')),G); P={'index.html':[],'js/game.js':[]}
def r(f,a,b): P[f].append((a,b))
i,g='index.html','js/game.js'
r(i,'#big{position:fixed;inset:0;display:grid;place-content:center;text-align:center;opacity:0;pointer-events:none;background:linear-gradient(#0000 32%,#000b 44% 58%,#0000 70%)}#big b{font-weight:400;font-size:clamp(46px,calc(var(--vw)*11),92px);letter-spacing:.34em;text-indent:.34em;color:#d8c08a;line-height:1.2}#big i{font-style:normal;letter-spacing:.2em}#big.dead b{color:#8d2a22}#big.on{animation:bg 5s both}@keyframes bg{0%{opacity:0;transform:scale(.97)}25%,75%{opacity:1}100%{opacity:0;transform:scale(1.03)}}#big.dead.on{animation:bd 1.8s .5s both}@keyframes bd{0%{opacity:0}100%{opacity:1}}','#big{position:fixed;inset:0;display:grid;place-content:center;text-align:center;opacity:0;pointer-events:none}#big b{font-weight:400;line-height:1.2}#big i{font-style:normal}')
r(i,'</style><script type="importmap">',open(H+'/tool/ma.css').read().strip()+'\n</style><script type="importmap">')
r(i,'<div id="fade"></div>','<div id="fade"></div><div id="shio"><b></b><i>まだ、潮の中</i></div>')
# 幕：nakaba＝胸まで、mitsu＝覆う（行き先の名を出せる）、hiku＝引く。動くのは transform だけ
r(g,"function big(a, b, c = '') {","""const maku = { n: 0, y(t, s, ez) { const e = $('shio'); this.n++; if (!e.classList.contains('on')) { e.classList.add('on'); void e.offsetWidth; } e.style.transition = `transform ${s}s ${ez}`; e.style.transform = `translate3d(0,${t},0)`; return e; },
  nakaba(s = 1.5) { this.y('52%', s, 'cubic-bezier(.3,0,.4,1)'); }, mitsu(s = .6, na = '') { const e = this.y('-96px', s, 'cubic-bezier(.45,0,.4,1)'), n = this.n; e.querySelector('b').textContent = na; e.classList.toggle('na', !!na); setTimeout(() => n === this.n && e.classList.add('nagai'), 8000); },
  hiku(s = .9) { const e = this.y('100%', s, 'cubic-bezier(.4,0,.5,1)'), n = this.n; e.classList.remove('na', 'nagai'); setTimeout(() => n === this.n && e.classList.remove('on'), s * 1000 + 60); } };
const JI = { 溺没: 'dekibotsu', 鎮魂: 'chinkon' }; // 塩に食われた字は絵で持つ（元は Shippori Mincho B1、OFL 1.1）
function big(a, b, c = '') {""")
r(g,"h.textContent = a; p.textContent = b; e.append(h, p);","h.textContent = a; if (JI[a]) { for (const [k, n] of [['ji', ''], ['tb', '_t']]) { const m = new Image(); m.className = k; m.alt = ''; m.src = `assets/ui/${JI[a]}${n}.svg`; h.append(m); } } else h.className = 'moji'; p.textContent = b; e.append(h, p);")
r(g,"save(); $('fade').style.opacity = 1; if (mode === 'title') window.__g.go(); document.body.classList.add('playing'); mode = 'wait'; setTimeout(respawn, 700); }","save(); maku.mitsu(.6, b.name); A.bell?.(.5); if (mode === 'title') window.__g.go(); document.body.classList.add('playing'); mode = 'wait'; setTimeout(respawn, 900); }")
r(g,"$('fade').style.opacity = 0;","$('fade').style.opacity = 0; maku.hiku(.9); P.nk = 0;")
r(g,"if (P.dead) { deadT += dt; R.fx.dead = Math.min(1, deadT / 1.6);","if (P.dead) { deadT += dt; R.fx.dead = Math.min(1, deadT / 1.6); if (!P.nk && deadT > .35) { P.nk = 1; maku.nakaba(1.5); }")
r(g,"&& !busy) { busy = true; $('fade').style.opacity = 1; after(.35, respawn); }","&& !busy) { busy = true; maku.mitsu(.34); after(.35, respawn); }")
r(g,"document.body.classList.add('ui');","document.body.classList.add('ui'); setTimeout(() => { for (const n of ['dekibotsu', 'dekibotsu_t', 'chinkon', 'chinkon_t']) new Image().src = `assets/ui/${n}.svg`; }, 20000);")
bad=0; res={}
for f,L in P.items():
    s=open(f'{G}/{f}',encoding='utf-8').read()
    for a,b in L:
        n=s.count(a)
        if n!=1: bad+=1; print(f'当たらない（{n}か所）{f}: {a[:110]!r}'); continue
        s=s.replace(a,b)
    res[f]=s
if bad: print(f'{bad}件が合わない。何も書いていない'); sys.exit(1)
print('全部当たる：',{f:len(L) for f,L in P.items()})
if W:
    for f,s in res.items(): os.makedirs(os.path.dirname(f'{OUT}/{f}') or '.',exist_ok=True); open(f'{OUT}/{f}','w',encoding='utf-8').write(s)
    os.makedirs(OUT+'/assets/ui',exist_ok=True); [shutil.copy(f'{H}/ui4/{n}',f'{OUT}/assets/ui/{n}') for n in os.listdir(H+'/ui4')]; print('書いた：',OUT)
