#!/usr/bin/env python3
"""画面の部品④：武具・拾い物・地図・鐘の札。ateru3・ateru4 が入った本編に当てる。使い方は同じ。"""
import sys, os
H=os.path.dirname(os.path.abspath(__file__)); G=sys.argv[1]; W='--write' in sys.argv; OUT=next((a[6:] for a in sys.argv if a.startswith('--out=')),G); rd=lambda n:open(f'{H}/tool/{n}',encoding='utf-8').read()
bad=0; res={}
def cut(s,a,b,new,why):
    global bad
    i,j=s.find(a),s.find(b)
    if s.count(a)!=1 or j<i or i<0: bad+=1; print('見つからない',why); return s
    return s[:i]+new+s[j:]
def r(s,a,b):
    global bad
    if s.count(a)!=1: bad+=1; print(f'当たらない（{s.count(a)}か所）',a[:100]); return s
    return s.replace(a,b)
s=open(f'{G}/js/gear.js',encoding='utf-8').read()
s=cut(s,'#gear{position:fixed;inset:0;',"const button = (id, label, path)",rd('bugu.css').strip()+'\n','武具の見た目'); s=cut(s,'/** 装備の画面。閉じると back を呼ぶ */','/** 棒の長さを、伸びた分だけ伸ばす */',rd('bugu.js').strip()+'\n','武具の画面'); res['js/gear.js']=s
m=open(f'{G}/js/map.js',encoding='utf-8').read(); F="${FF}"
m=r(m,"let base = null;","const FF = '\"Hiragino Mincho ProN\",\"Yu Mincho\",\"Noto Serif CJK JP\",\"Noto Serif JP\",serif'; // canvas の素の serif は、端末で角ばった書体になる事がある\nlet base = null;")
m=r(m,'<button id="mapgo">ここへ渡る</button>','<button id="mapgo">ここへ渡る</button>'); m=r(m,'<button id="mapx" aria-label="閉じる">閉じる</button>','<button id="mapx">戻る</button>')
m=r(m,"x.font = '15px serif'; x.textAlign","x.font = '17px ' + FF; x.textAlign"); m=r(m,"x.font = '400 19px serif'; x.lineWidth = 4;","x.font = '400 23px ' + FF; x.letterSpacing = '5px'; x.lineWidth = 5;")
m=r(m,"x.fillText(nm, X(q[0]), Y(q[1])); }","x.fillText(nm, X(q[0]), Y(q[1])); x.letterSpacing = '0px'; }")
m=r(m,"x.font = '14px serif'; x.lineWidth = 3.5;","x.font = '16px ' + FF; x.lineWidth = 4;"); m=r(m,"x.font = (on ? '15px' : '12px') + ' serif'; x.lineWidth = 3;","x.font = (on ? '18px ' : '15px ') + FF; x.lineWidth = 4;")
# 地の端を墨で締める（字の載る上と下を暗く）
m=r(m,"x.fillStyle = '#1a140c22'; x.fillRect(0, 0, w, h);","x.fillStyle = '#1a140c22'; x.fillRect(0, 0, w, h); for (const [a, b] of [[0, 84], [h, h - 110]]) { const g = x.createLinearGradient(0, a, 0, b); g.addColorStop(0, '#080b0dd0'); g.addColorStop(1, '#080b0d00'); x.fillStyle = g; x.fillRect(0, Math.min(a, b), w, Math.abs(a - b)); }")
m=r(m,"textContent = `葬るべき主　${(o.goals ?? []).filter(g => o.done(g)).length}／${(o.goals ?? []).length}` + (o.next ? `　いちばん近いのは　${o.next.reg}　${o.next.name}` : '')","textContent = `葬った主　${(o.goals ?? []).filter(g => o.done(g)).length}／${(o.goals ?? []).length}` + (o.next ? `　　いちばん近いのは　${o.next.reg}　${o.next.name}` : '')")
# 名は、会った主だけ。会う前は中の抜けた菱形と土地だけ。見たまま → 仕事や間柄 → 本当の名、と知るほど変わる（WHO と同じ）
m=r(m,"for (const g of o.goals ?? []) { const u = X(g.x), v = Y(g.z), d = o.done(g);","""// 名は画面の端で切らさない：印が外に在る物と、上の一行に掛かる物は書かない。左右は中へ寄せる
    const fuda = (t, u, v, y) => { if (!t || u < 0 || u > w || v < 0 || v > h || y < 56 || y > h - 8) return; const n = x.measureText(t).width / 2 + 8; u = Math.max(n, Math.min(w - n, u)); x.strokeText(t, u, y); x.fillText(t, u, y); };
    for (const g of o.goals ?? []) { const u = X(g.x), v = Y(g.z), d = o.done(g), na = o.na ? o.na(g) : g.name;""")
m=r(m,"x.fillStyle = d ? '#7d9a4e' : '#e9b04a'; x.strokeStyle = '#14100a'; x.lineWidth = 2; x.fill(); x.stroke();","x.strokeStyle = '#080b0dd0'; x.lineWidth = na ? 3 : 6; x.stroke(); x.fillStyle = d ? '#cfc9ba' : na ? '#f0c98a' : '#080b0d90'; x.fill(); if (!na) { x.strokeStyle = '#f0c98a'; x.lineWidth = 2; x.stroke(); }")
m=r(m,"x.strokeStyle = '#0b0e10c0'; x.fillStyle = d ? '#b9cf8d' : '#f6dca4'; x.strokeText(d ? '葬った' : g.name, u, v + 27); x.fillText(d ? '葬った' : g.name, u, v + 27); }","x.strokeStyle = '#080b0dd0'; x.fillStyle = d ? '#cfc9ba' : '#f0c98a'; fuda(d ? na + '　葬った' : na, u, v, v + 30); }")
m=r(m,"x.strokeText(b.name, u, v - 15); x.fillText(b.name, u, v - 15); }","fuda(b.name, u, v, v - 18); }")
m=r(m,"const { W, P, S } = o,","const NX = (o.goals ?? []).find(g => g === o.next || g.bid && g.bid === o.next?.bid || g.name === o.next?.name); /* 導きが返す行き先は写しの事があるので、中身で見比べる */ const { W, P, S } = o,")
m=r(m,"${o.next.reg}　${o.next.name}`","${o.next.reg}　${NX && o.na ? o.na(NX) : o.next.name}`")
m=r(m,"let base = null;","""// 地図の主の名簿：会うまでは ''、会った後は頭の上の名と同じ段、葬れば本当の名。前の版の保存（mita が無い）は、相手を知った印か、すぐ近くの鐘を打った事から、会った主を起こす
export function meibo(S, goals, bells, WHO, done) {
  if (!S.mita) { S.mita = {}; const B = bells.filter(b => S.bells?.includes(b.id)); for (const g of goals) if ((S.who?.[g.bid] ?? 0) > 0 || B.some(b => Math.hypot(b.x - g.x, b.z - g.z) < 160)) S.mita[g.bid] = 1; }
  return g => { const k = S.mita[g.bid]; if (done(g) || (S.who?.[g.bid] ?? 0) > 1) return g.name; return !k ? '' : k.id ? WHO.label(k) || g.name : g.name; };
}
let base = null;""")
# 次に行く主の印だけ、輪で囲む（名が無くても、行き先は一目で分かる）
m=r(m,"x.fillStyle = d ? '#cfc9ba' : na ? '#f0c98a' : '#080b0d90'; x.fill();","x.fillStyle = d ? '#cfc9ba' : na ? '#f0c98a' : '#080b0d90'; x.fill(); if (g === NX) { x.beginPath(); x.arc(u, v, 23, 0, 7); x.strokeStyle = '#080b0d90'; x.lineWidth = 4; x.stroke(); x.strokeStyle = '#f0c98ac0'; x.lineWidth = 1.5; x.stroke(); x.beginPath(); x.moveTo(u, v - 15); x.lineTo(u + 9, v); x.lineTo(u, v + 15); x.lineTo(u - 9, v); x.closePath(); }")
res['js/map.js']=m
q=open(f'{G}/js/game.js',encoding='utf-8').read()
q=r(q,"done: g => GD.done(g),","done: g => GD.done(g), na: meibo(S, GD?.goals ?? [], W.bells, WHO, g => GD.done(g)),")
q=r(q,"import { openMap } from './map.js';","import { openMap, meibo } from './map.js';")
q=r(q,"cam.show = { f, t: 1.2 }; bossBar();","cam.show = { f, t: 1.2 }; { const k = f.who; (S.mita ??= {})[f.bid] = k ? { id: k.id, see: k.see, who: k.who, name: k.name } : 1; save(); } /* 会った主だけ、地図に名が出る */ bossBar();")
# 起き上がる前に札を出さない。鐘の札は二段にして短くし、主人公の横の空いた所へ
q=r(q,"function near1() { if (P.dead ||","function near1() { if (T < (P.okT ?? 0) || P.dead ||")
q=r(q,"maku.hiku(.9); P.nk = 0;","maku.hiku(.9); P.nk = 0; P.okT = T + 1.3; $('tip').className = ''; tipT = 0;")
q=r(q,"const aki = (ma = 5) => T > tipT","const aki = (ma = 5) => T > tipT && T > (P.okT ?? 0) + .5")
q=r(q,"function rest(id) { mode = 'rest';","function rest(id) { mode = 'rest'; $('tip').className = ''; tipT = 0;")
q=r(q,"if (nb?.s2) u2.textContent = nb.s2;","if (nb?.s2 && u2.dataset.t !== nb.s2) { const [a, b] = (u2.dataset.t = nb.s2).split('　'); u2.textContent = a; if (b) { const m = document.createElement('small'); m.textContent = b; u2.append(m); } }")
q=r(q,"`calc(${(nb.s2.length * 1.1).toFixed(1)}em + 74px)`","`calc(${(nb.s2.split('　')[0].length * 1.1).toFixed(1)}em + 60px)`")
# 葬りの間は、釦も棒も札も消す
q=r(q,"KO.big = T + 5; kesu($('area'));","KO.big = T + 5; kesu($('area')); if (a === '鎮魂') { const b = document.body.classList; b.add('tomu'); clearTimeout(KO.tm); KO.tm = setTimeout(() => b.remove('tomu'), 5400); }")
res['js/game.js']=q
i=open(f'{G}/index.html',encoding='utf-8').read(); a=i.find('#map button{'); b=i.find('#bMap{width:44px')
if a<0 or b<a: bad+=1; print('地図の見た目が見つからない')
else: i=i[:a]+'''#map button{position:relative;font:inherit;color:var(--shio);background:none;border:0;min-height:52px;padding:0 24px 0 38px;font-size:calc(20px*var(--tz));letter-spacing:.14em;text-shadow:var(--kage)}#map button:before{content:"";position:absolute;left:16px;top:50%;width:7px;height:7px;margin-top:-4px;background:var(--akari);transform:rotate(45deg);transition:transform .16s var(--michi)}#map button:active:before{transform:rotate(45deg) scale(1.7)}#map #mapx{position:absolute;right:calc(46px + var(--sr));bottom:calc(12px + var(--sb))}#mapc{position:absolute;left:calc(12px + var(--sl));bottom:calc(8px + var(--sb));padding:16px 60px 12px 34px;opacity:0;transform:translateY(8px);pointer-events:none;transition:opacity .16s,transform .3s var(--michi);max-width:calc(var(--vw)*62)}.ui #mapc{background:url(assets/ui/sumi.webp) 50%/100% 100%}#mapc.on{opacity:1;transform:none;pointer-events:auto}#mapc b{display:block;font-weight:600;font-size:calc(22px*var(--tz));letter-spacing:.12em;line-height:1.4}#mapc span{display:block;font-size:calc(16px*var(--tz));color:#dcd6c7;margin:0 0 2px;text-shadow:var(--kage)}#mapc button{margin-left:-14px}
#mapn{position:absolute;left:calc(26px + var(--sl));top:calc(14px + var(--st));font-size:calc(17px*min(var(--tz),1.25));letter-spacing:.08em;color:var(--shio);text-shadow:var(--kage);pointer-events:none}
'''+i[b:]; i=r(i,'#use:before,#use2:before{','.tomu .k,.tomu .h,.tomu #use,.tomu #use2,.tomu #tip,.tomu #got{opacity:0!important;transition:opacity .5s}#use2{padding-right:20px!important}#use2 small{display:block;font-size:15px;line-height:17px;letter-spacing:.06em;color:var(--usushio);margin-top:-1px}body:has(#use2.on) #use{padding-right:20px}#use:before,#use2:before{'); res['index.html']=i
if bad: print(f'{bad}件が合わない。何も書いていない'); sys.exit(1)
print('全部当たる：武具・拾い物・地図')
if W:
    for f,s in res.items(): os.makedirs(os.path.dirname(f'{OUT}/{f}') or '.',exist_ok=True); open(f'{OUT}/{f}','w',encoding='utf-8').write(s)
    print('書いた：',OUT)
