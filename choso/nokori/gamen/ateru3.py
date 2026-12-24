#!/usr/bin/env python3
"""画面の部品③：題名と待つ画・鐘の選択・整える・止める・一つを選ぶ板・釦の大きさ・拾った時の札。
使い方：python3 ateru3.py <game の道> [--write] [--out=別の道]。一つでも当たらなければ何も書かない。"""
import sys, os, json, re, shutil
H=os.path.dirname(os.path.abspath(__file__)); G=sys.argv[1]; W='--write' in sys.argv; OUT=next((a[6:] for a in sys.argv if a.startswith('--out=')),G); P={'index.html':[],'js/game.js':[]}
def r(f,a,b): P[f].append((a,b))
i,g='index.html','js/game.js'; D=json.load(open(H+'/tool/daiji.json'))['chouso']; CSS=open(H+'/tool/daimei.css').read().strip()
# ---- 前の見た目を外す ----
r(i,'#menu{position:fixed;left:calc(24px + var(--sl));top:50%;transform:translateY(-50%);width:min(330px,calc(var(--vw)*82));max-height:calc(var(--vh)*92);overflow:auto;opacity:0;pointer-events:none;transition:opacity .4s;background:linear-gradient(90deg,#0b0e10e0,#0b0e10a8 70%,#0b0e1000);padding:14px 18px;touch-action:pan-y}','#menu{position:fixed;opacity:0;pointer-events:none}')
r(i,'#menu button{display:block;width:100%;min-height:46px;text-align:left;background:none;border:0;border-top:1px solid #d9d4c72e;color:inherit;font:inherit;padding:7px 2px}#menu button b{display:block;font-weight:400;font-size:16px}#menu button span{font-size:13px;color:#a7a294}#menu button:disabled{opacity:.42}#menu button:active{background:#d9d4c718}','#menu button{text-align:left;background:none;border:0;color:inherit;font:inherit}#menu button b{font-weight:400}')
r(i,'#title h1{font-weight:400;font-size:clamp(66px,calc(var(--vw)*17),132px);letter-spacing:.16em;text-indent:.16em;line-height:1;margin:0 0 calc(var(--vh)*2.6);color:#e9e3d3;text-shadow:0 2px 34px #000a}','')
r(i,'#tset,#new{font-size:14px!important;color:#a7a294!important}','')
r(i,'#load b{font-weight:400;font-size:clamp(58px,calc(var(--vw)*13),104px);letter-spacing:.16em;text-indent:.16em;line-height:1.1;color:transparent;background:linear-gradient(0deg,#dcd5c4 0,#dcd5c4 calc(var(--w) - 2%),#8fb0b4 var(--w),#d9d4c71c calc(var(--w) + .6%));-webkit-background-clip:text;background-clip:text}#load #msg{font-size:13px;color:#a7a294;letter-spacing:.24em}','')
r(i,'</style><script type="importmap">',CSS+'\n</style><script type="importmap">')
r(i,'<div id="title"><h1>潮葬</h1><button id="go">始める</button><button id="tset">整える</button><button id="new">最初から</button></div>','<div id="title"><button id="go">始める</button><div class="tb"><button id="tset">整える</button><button id="new">最初から</button></div></div>')
r(i,'<div id="load"><b>潮葬</b><span id="msg">潮を待つ</span><div><div id="bar"></div></div></div>',f'<div id="load"><span id="msg">潮を待つ</span><div><div id="bar"></div></div></div><h1 id="dai" aria-label="潮葬"><svg viewBox="0 0 2120 1000" aria-hidden="true"><defs><path id="dj" d="{D[0]}{D[1]}"/><clipPath id="dk"><use href="#dj"/></clipPath></defs><use class="ka" href="#dj"/><g clip-path="url(#dk)"><g class="mi"><rect x="-60" width="2240" height="1200"/><rect class="sw" x="-60" y="-14" width="2240" height="20"/></g></g></svg></h1>')
# ---- 釦を大きくした時、札と名が追う ----
r(i,'#tip.sita{top:auto;left:auto;right:calc((170px + 58px*var(--k) + var(--sr))/var(--tz))','#tip.sita{top:auto;left:auto;right:calc((92px + 136px*var(--k) + var(--sr))/var(--tz))')
r(i,'.mirror #tip.sita{right:auto;left:calc((170px + 58px*var(--k) + var(--sl))/var(--tz))}','.mirror #tip.sita{right:auto;left:calc((92px + 136px*var(--k) + var(--sl))/var(--tz))}')
r(i,'#bMap,#bPa,#bGe{scale:min(var(--k),1.2);transform-origin:100% 0}.mirror #bMap,.mirror #bPa,.mirror #bGe{transform-origin:0 0}','#bMap,#bPa,#bGe{scale:min(var(--k),1.1)}')
r(g,"l = m ? 262 : 66, q = VW() - (m ? 66 : 262);","K = 220 + 42 * O_('btn'), l = m ? K : 66, q = VW() - (m ? 66 : K);")
# ---- 待つ画：水の高さで伝える ----
r(g,"$('load').style.setProperty('--w', (k * 100).toFixed(1) + '%');","$('dai').style.setProperty('--m', (100 - k * 100).toFixed(1) + '%');")
r(g,"$('held').className = 'on'; safeSave(); save(); };","$('held').className = 'on'; document.body.classList.add('held'); safeSave(); save(); };")
r(g,"last = performance.now(); $('held').className = '';","last = performance.now(); $('held').className = ''; document.body.classList.remove('held');")
# ---- 拾った時：名と一言の二行、4秒 ----
r(g,"tip(d.name + (kotoba ? '\\n' + kotoba : ''), 6); save();","tip(d.name + (kotoba ? '\\n' + kotoba.split('\\n')[0] : ''), 4); save();")
# ---- 鐘のもと・整える（板は mado.js） ----
# 跪いて休む間は、目を少し寄せて左へ流し、主人公を墨の無い右の明るい側に置く
r(g,"const bd = lock === boss && boss ? 1.5 : 0, D = (","cam.kn = (cam.kn ?? 0) + ((mode === 'rest' ? 1 : 0) - (cam.kn ?? 0)) * damp(3.2, dt); const bd = lock === boss && boss ? 1.5 : 0, D = (")
r(g,"* (1 - it * .5), f = new V3(P.pos.x,","* (1 - it * .5 - cam.kn * .14), f = new V3(P.pos.x,")
r(g,"((lock ? Math.sign(cam.pick || 1) : 1) - (cam.sg ?? 1)) * damp(4.5, dt))),","((lock ? Math.sign(cam.pick || 1) : 1) - (cam.sg ?? 1)) * damp(4.5, dt)) + cam.kn * 2.9),")
r(g,"import { Kizu, naka } from './kizu.js';","import { Kizu, naka } from './kizu.js';\nimport { kane, totonoe } from './mado.js';")
# 始める時：題字の水が引き切ってから、棒と釦が出る。目覚めから始まる時は、起き上がるまで出さない（触れば、見えなくても効く）
r(g,"$('title').className = ''; document.body.classList.add('playing'); IN.last = T;","$('title').className = ''; { const b = document.body.classList; b.add('playing', 'hajime'); setTimeout(() => b.remove('hajime'), S.inv ? 1200 : 5200); } IN.last = T;")
bad=0; res={}
for f,L in P.items():
    s=open(f'{G}/{f}',encoding='utf-8').read()
    for a,b in L:
        n=s.count(a)
        if n!=1: bad+=1; print(f'当たらない（{n}か所）{f}: {a[:110]!r}'); continue
        s=s.replace(a,b)
    res[f]=s
# 関数まるごとの取り替え（行の頭から次の関数の頭まで）
def fn(s,start,end,new):
    global bad
    a,b=s.find(start),s.find(end)
    if s.count(start)!=1 or b<a: bad+=1; print('関数が見つからない',start); return s
    return s[:a]+new+s[b:]
MENU="""function menu() {
  const m = $('menu'), c = cost(), ok = S.echo >= c, go = (t, f) => ({ t, f }), stand = () => { m.className = ''; m.dataset.k = ''; mode = 'play'; P.c = null; P.cn = ''; P.bl = .5; };
  const ato = (k, f) => { const a = f(); S.lv[k]++; const b = f(); S.lv[k]--; return [a, b]; }; /* 上げた後の値は、いまの式から出す */
  const row = (k, t, na, f) => { const [a, b] = ato(k, f); return { t, lv: S.lv[k], na, a, b, off: !ok, f: () => { S.echo -= c; S.lv[k]++; P.hp = maxHp(); P.stm = maxSt(); A.clang(.5); hud(); save(); menu(); } }; };
  kane(m, { name: bell().name, echo: S.echo, cost: c, tatsu: stand, rows: [row('hp', '命を継ぐ', '生命', () => Math.round(maxHp())), row('st', '息を継ぐ', '持久', () => Math.round(maxSt())), row('at', '刃を継ぐ', '一撃', () => Math.round(dmgK() * 100))],
    yuku: [S.bells.length > 1 && go('渡る', travel), TRIAL && go('地図', () => tour(menu)), EXT.gear && go('武具', gearKey), go('整える', () => settings(menu))].filter(Boolean) });
}
"""
SETT="""function settings(back) {
  const m = $('menu'), of = k => { const [, t, ...v] = SET.find(q => q[0] === k); const jun = ['look', 'acc', 'follow', 'dist', 'btn', 'shake', 'vol', 'text'].includes(k) ? [...v].sort((a, b) => a[0] - b[0]) : v; /* 段のある物は、小さい方から並べる */ return { t, v: jun, now: v.some(x => x[0] === O_(k)) ? O_(k) : v[0][0], set: x => { (S.set ??= {})[k] = x; save(); applySet(); } }; }, g = (t, K, miru, more) => ({ t, miru, rows: () => [...K.map(of), ...(more?.() ?? [])] });
  const mae = () => { let o = 0; try { o = +localStorage.getItem('choso.oldT') || 0; } catch { } if (!(mode === 'title' && o && Date.now() - o < 2592e6 && localStorage.getItem(SKEY + '.old'))) return []; const d = new Date(o); return [{ t: '前の続き', text: `${d.getMonth() + 1}月${d.getDate()}日に消した続きに戻す`, f: () => { try { for (const k of [SKEY, 'choso.arms.v1']) { const v = localStorage.getItem(k + '.old'); if (v) localStorage.setItem(k, v); localStorage.removeItem(k + '.old'); localStorage.removeItem(k + '.b'); } localStorage.removeItem('choso.oldT'); } catch { } location.reload(); } }]; };
  const ima = () => [...(R?.rt ? [{ t: 'いまの画', text: `出す ${R.oW}×${R.oH}　描く ${R.rt.width}×${R.rt.height}　${R.half ? '30枚に整え' : '60枚'}${LITE ? '　軽い設定' : ''}${R.tier < 2 ? '　陰を省略' : ''}` }] : []), ...($('lt') ? [{ t: '読み込み', text: $('lt').textContent.replace(/^読み込み /, '') }] : [])];
  totonoe(m, { back, gumi: [g('視点', ['look', 'acc', 'inv', 'follow', 'dist', 'auto', 'shake']), g('指', ['btn', 'mirror', 'vis', 'run', 'uke', 'grace'], 1), g('画', ['ga', 'fps'], 0, ima), g('音と字', ['vol', 'mute', 'text'], 0, mae)] });
}
"""
if g in res:
    s=res[g]; s=fn(s,'function menu() {','function applySet() {',MENU); s=fn(s,'function settings(back) {','// 体験版だけ：どの土地へも',SETT); res[g]=s
    m=re.search(r"const SET = \[\[.*\]\];",s); ks=set(re.findall(r"\['(\w+)', '",m[0])); used=set(re.findall(r"'(\w+)'",' '.join(re.findall(r"g\('[^']+', \[([^\]]*)\]",SETT))))
    if ks!=used: bad+=1; print('整えるの項目が合わない',ks^used)
if bad: print(f'{bad}件が合わない。何も書いていない'); sys.exit(1)
print('全部当たる：',{f:len(L) for f,L in P.items()},'＋関数2つ＋js/mado.js')
if W:
    for f,s in res.items(): os.makedirs(os.path.dirname(f'{OUT}/{f}') or '.',exist_ok=True); open(f'{OUT}/{f}','w',encoding='utf-8').write(s)
    os.makedirs(OUT+'/js',exist_ok=True); shutil.copy(H+'/tool/mado.js',OUT+'/js/mado.js'); print('書いた：',OUT)
