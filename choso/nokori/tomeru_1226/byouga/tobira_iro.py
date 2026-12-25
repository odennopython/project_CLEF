# 聖堂の板戸の色。束12 の後に当てる。python3 tobira_iro.py <js>
import sys,pathlib
D=pathlib.Path(sys.argv[1])
# 戸の色：海に浸かっていた古い木。形と絵は同じで、材質の名だけを分ける
p=D/'stream.js'; s=p.read_text(); a="for (const c of idx.kit[n]?.col ?? []) c.b = 0;"
if s.count(a)!=1: sys.exit('戸の当たりの所が無い')
s=s.replace(a,a+" for (const n of ['timber_grey', 'timber_tar', 'timber', 'bronze']) if (idx.materials[n]) idx.materials['tobira_' + n] = { ...idx.materials[n], toki: 1 };"); p.write_text(s)
p=D/'engine.js'; s=p.read_text()
for a,b in (("/^(scan:(cliff|face)|_cliff)/.test(n) ? 1 : 0);","/^(scan:(cliff|face)|_cliff)/.test(n) ? 1 : d.toki ? .3 : 0);"),
 ("  return { has: k => !!j[k], need: one, mats:","  for (const J of [j, pk]) for (const k of ['iwa_tobira_l', 'iwa_tobira_r']) for (const q of J[k]?.g ?? []) if (/^(timber|timber_grey|timber_tar|bronze)$/.test(q[0])) q[0] = 'tobira_' + q[0];\n  return { has: k => !!j[k], need: one, mats:"),
 ("diffuseColor.rgb*=kc*vSC; diffuseColor.rgb*=mix(vec3(1.),vec3(.42,.46,.40),wt)*mix(1.,.75+.45*st,soil*.65);","diffuseColor.rgb*=kc*vSC; diffuseColor.rgb*=mix(vec3(1.),vec3(.42,.46,.40),wt)*mix(1.,.75+.45*st,soil*.65); if(m2.w>.2&&m2.w<.4){ /* 聖堂の戸：長く海に浸かっていた。上は灰がかった古い木、下半分は濡れて暗い。境は板ごとに不揃いで、塩が薄く残る */ float y9=vOP.y+(vn(vec2(vOP.x*2.1+3.,.7))-.5)*2.6+(vn(vec2(vOP.x*8.,vOP.y*.7))-.5)*.8, u9=1.-smoothstep(5.2,7.4,y9), s9=smoothstep(6.3,6.9,y9)*(1.-smoothstep(6.9,8.4,y9))*smoothstep(.45,.8,vn(vec2(vOP.x*19.,vOP.y*2.3))); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,l3))*vec3(.95,1.,1.05),.66)*mix(.50,.21,u9); diffuseColor.rgb+=vec3(.10,.105,.10)*s9; gR=mix(max(gR,.80),max(gR,.50),u9); }")):
    if s.count(a)!=1: sys.exit(str(s.count(a))+' 個 '+a[:60])
    s=s.replace(a,b)
p.write_text(s)
print('できた 戸の色')
