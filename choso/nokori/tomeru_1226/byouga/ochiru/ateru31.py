# オーナーの頼み：滑空の息・翼の色・歩く速さ・鐘の画面（docs/51）
import sys; D=sys.argv[1]
def R(f,L):
    s=open(D+'/'+f,encoding='utf8').read()
    for a,b,*n in L: assert s.count(a)==(n[0] if n else 1),(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(D+'/'+f,'w',encoding='utf8').write(s)
# 1. 歩く速さ：走り 6.1→5.2、小走り 4.25→3.6。動作の替わり目も合わせる
R('anim/move.js',[("(run ? 6.1 : speed(d.m))","(run ? 5.2 : speed(d.m))",2),(".9 + 3.35 * clamp(",".9 + 2.7 * clamp("),("clamp(v0 / 6.1, .6, 1)","clamp(v0 / 5.2, .6, 1)"),("P.sp > 5 ? 9 : 16","P.sp > 4.4 ? 9 : 16"),("min: 3.6, ang","min: 3.1, ang")])
R('anim/motion.js',[("a = [1.3, 2.2, 4.0, 5.9]; /* 小走り（4.2m/s）は小走りの動作だけ、走り（6.1m/s）は走りの動作だけで見せる */","a = [1.3, 2.0, 3.4, 5.0]; /* 小走り（3.6m/s）は小走りの動作だけ、走り（5.2m/s）は走りの動作だけで見せる */"),("big = want > 4.6;","big = want > 4.1;")])
R('game.js',[("P.sp > 5","P.sp > 4.4")])
# 2. 滑空の息：満タンで約10秒 → 約18秒
R('glide.js',[("n = n.map(q => q / l); const ribs","n = n.map(q => -q / l); /* 表は下向きの巻き。逆だと裏が日なたになる */ const ribs"),("cost0: 5, cost: 9.2,","cost0: 4, cost: 5.3,"),("（満タン100で約10秒）","（満タン100で約18秒）"),
# 3. 翼の色：形はそのまま。鮮やかな深紅・骨色・金の縫いをやめ、着古した外套と同じ布、流木の骨、麻縄に
("vec3 so=mix(vec3(.128,.0125,.0118),vec3(.060,.0085,.0095),smoothstep(.25,1.,V+.25*(n1-.5)))*(.80+.32*fo*hd), ur=vec3(.250,.222,.178)*(.78+.26*fo*hd)*mix(1.,.80,smoothstep(.6,1.,V)); c=mix(ur,so,up);",
 "vec3 so=mix(vec3(.054,.032,.027),vec3(.035,.024,.021),smoothstep(.25,1.,V+.4*(n1-.5)))*(.78+.34*fo*hd), ur=vec3(.080,.064,.049)*(.76+.28*fo*hd)*mix(1.,.62,smoothstep(.45,1.,V+.3*(n1-.5))); so=mix(so,vec3(.088,.070,.056),clamp(.50*smoothstep(.45,.0,V)+(n1-.5)*.7+.22*rb-.10,0.,.55)); /* 日に焼けた肩とひだの山 */ c=mix(ur,so,up); { vec2 a9=vec2(vQ.x-.92,vQ.y+1.18), b9=vec2(vQ.x+.55,vQ.y+1.62); a9=vec2(a9.x*.96-a9.y*.28,a9.x*.28+a9.y*.96); vec2 d9=min(vec2(.17,.13)-abs(a9),vec2(9.)), e9=vec2(.12,.16)-abs(b9); float k9=max(min(d9.x,d9.y),min(e9.x,e9.y)), on9=step(0.,k9); c=mix(c,mix(vec3(.070,.056,.040),vec3(.050,.032,.026),n2),on9*.85); c*=1.-.5*on9*smoothstep(.020,.004,abs(k9-.012))*step(.4,fract((vQ.x+vQ.y)*22.)); } /* 当て布と、粗い縫い目 */ { float s9=smoothstep(.10,.0,abs(V-.80-.10*(n1-.5)*2.)); c=mix(c,vec3(.200,.188,.165),s9*.22*n2*1.6); } /* 潮の跡 */"),
("float hem=smoothstep(.962,.970,V)*step(U,.995), pi=smoothstep(.925,.930,V)*smoothstep(.945,.940,V); c=mix(c,vec3(.160,.104,.036)*(.5+.8*step(.45,fract(vQ.x*34.))),hem*.92); c=mix(c,vec3(.150,.100,.038),pi*.7*up);",
 "if(V>.955+.045*vn(vec2(U*41.,3.))-.030*step(.72,vn(vec2(U*13.,7.)))&&U<.985) discard; /* 擦り切れた裾 */ float hem=smoothstep(.90,.97,V); c*=1.-.38*hem;"),
("rg=mix(.80,.50,hem); thru=.40*mix(.3,1.,smoothstep(.0,.2,rb)); }","rg=.90; thru=.12*mix(.3,1.,smoothstep(.0,.2,rb)); }"),
("c=mix(vec3(.30,.262,.205),vec3(.155,.122,.085),smoothstep(.3,.8,n1+g*.3))*(.8+.35*g); rg=.42+.2*g;","c=mix(vec3(.105,.082,.060),vec3(.050,.038,.028),smoothstep(.3,.8,n1+g*.3))*(.75+.45*g); rg=.78+.15*g; /* 流木 */"),
("c=mix(vec3(.115,.020,.016),vec3(.035,.010,.009),smoothstep(.75,1.,w))*(.7+.6*n2);","c=mix(vec3(.105,.082,.052),vec3(.030,.022,.014),smoothstep(.75,1.,w))*(.7+.6*n2); /* 麻縄 */"),
])
# 4. 鐘の画面：いつでも同じ形で出す。左にレベルアップ、右に装備など
R('game.js',[
("KO.sugu = !tsukau().some(Boolean); after(.6, () => { if (mode !== 'rest') return; if (!KO.sugu) menu(); else after(1.5, tatsuA); }); }","KO.sugu = 0; after(.6, () => { if (mode === 'rest') menu(); }); }"),
("rows: !tsugu ? [] : [row(","rows: [row("),
("row('hp', '体力', '',","row('hp', '体力', '倒れにくくなる',"),("row('st', 'スタミナ', '',","row('st', 'スタミナ', '長く動ける',"),("row('at', '攻撃力', '',","row('at', '攻撃力', '傷が深くなる',"),
("yuku: [wataru && { ...go('移動', travel), s: '' }, TRIAL && go('地図', () => tour(menu)), bugu && go('装備', gearKey), ...(kama ? fuda(S) : []).map(([t, i]) => go(t, () => kamaeMenu(i))), mada(S, bell().id) && go('修繕', watashiMenu), go('設定', () => settings(menu))].filter(Boolean) }); Object.assign(m.querySelector('.yuku')?.style ?? {}, { gap: '6px 20px', flexWrap: 'wrap' });","yuku: [EXT.gear && { ...go('装備を替える', gearKey), s: '武器・お守り' }, { ...go('移動する', travel), s: S.bells.length > 1 ? `訪れた鐘 ${S.bells.length}か所` : 'ほかの鐘を訪れると使える', off: S.bells.length < 2 }, ...(kama ? fuda(S) : []).map(([t, i]) => ({ ...go(t, () => kamaeMenu(i)), s: '戦い方を選ぶ' })), mada(S, bell().id) && { ...go('修繕', watashiMenu), s: '名残を納めて、この土地を直す' }, { ...go('設定', () => settings(menu)), s: '' }].filter(Boolean) });"),
])
s=open(D+'/mado.js',encoding='utf8').read(); i=s.index("export function kane(m, o) {"); j=s.index("let tab = 0;",i)
s=s[:i]+'''export function kane(m, o) {
  kasane(m, 'kane'); m.classList.add('hiroi'); const p = document.createElement('p'); p.append('所持する名残'); el('b', '', p, o.echo.toLocaleString()); atama(m, o.name, p); const W = el('div', 'kn', m), L = el('div', 'kl', W), Y = el('div', 'ky', W);
  { const h = el('h3', '', L, 'レベルアップ'), n = o.cost - o.echo; el('small', n > 0 ? 'ta0' : '', h, n > 0 ? `必要な名残 ${o.cost.toLocaleString()}（あと ${n.toLocaleString()}）` : `必要な名残 ${o.cost.toLocaleString()}`); }
  for (const r of o.rows) { const b = el('button', 'r kr', L), t = el('div', 'kt', b); el('b', '', t, r.t); el('small', '', t, r.na); el('i', '', b, 'Lv ' + (r.lv + 1)); const s = el('span', '', b, r.a + ' → '); el('em', '', s, r.b); el('u', '', b, r.off ? '不足' : '上げる'); b.disabled = !!r.off; b.onclick = r.f; }
  el('h3', '', Y, '鐘でできること'); for (const q of o.yuku) { const b = el('button', 'kb', Y); el('b', '', b, q.t); if (q.s) el('small', '', b, q.s); b.disabled = !!q.off; b.onclick = q.f; } const t = kotoba(el('button', 'tatsu', m), '立ち上がる'); t.onclick = o.tatsu;
}
'''+s[j:]
a="#menu.mi .ml{margin-bottom:54px}"; assert s.count(a)==1
s=s.replace(a,"#menu[data-k=kane]{width:calc(var(--vw)*100/var(--tz));padding-right:calc((26px + var(--sr))/var(--tz))}#menu[data-k=kane]:before{right:0;background:linear-gradient(90deg,#080b0df2,#080b0de6 60%,#080b0dbf)}#menu .kn{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:0 30px;flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;scrollbar-width:none;margin:8px -12px 0;padding:0 12px 58px}#menu .kn h3{margin:4px 0 2px;font-weight:600;font-size:18px;letter-spacing:.12em;color:var(--shio);display:flex;align-items:baseline;gap:14px;white-space:nowrap}#menu .kn h3 small{font-size:13px;letter-spacing:.02em;font-weight:400;color:var(--usushio)}#menu .kn h3 .ta0{color:#c9a27a}#menu .kr{min-height:60px;gap:12px}#menu .kr .kt{flex:1;min-width:0;text-align:left;white-space:nowrap}#menu .kr .kt b,#menu .kb b{display:block;font-size:18px}#menu .kr .kt small,#menu .kb small{display:block;margin:1px 0 0;font-size:12.5px;letter-spacing:.01em;color:var(--usushio);white-space:normal;line-height:1.3;overflow:hidden;text-overflow:ellipsis}#menu .kr i{font-style:normal;font-size:14px;color:var(--usushio);min-width:3em}#menu .kr span{margin:0;min-width:5.4em;text-align:right}#menu .kr u{text-decoration:none;font-size:14px;letter-spacing:.06em;padding:6px 12px;border:1px solid var(--akari);color:var(--akari);border-radius:3px}#menu .kr:disabled u{border-color:#5a574e;color:#8b877b}#menu .kb{display:block;width:100%;text-align:left;min-height:52px;padding:6px 14px;margin:6px 0 0;background:#ffffff0d;border-left:2px solid var(--akari)}#menu .kb:active{background:#ffffff22}#menu .kb:disabled{opacity:.45;border-color:#5a574e}#menu.on .kn b{font-weight:400}"+a)
open(D+'/mado.js','w',encoding='utf8').write(s)
