import json; from sim import *; from view import render
im,D,P=render(860,2460,-1300,1740,.62,20,f='k.npz'); R=json.load(open('/home/user/project_CLEF/choso/design/regions/kuro.json'))
for q in R['scatter']: u,v=P(q[1],q[2]); D.point((u,v),fill=(240,240,240))
C=dict(legacy=(255,60,40),dungeon=(255,120,40),boss=(255,40,120),bell=(255,230,60),field=(120,220,255),camp=(90,170,255),vista=(170,255,170),npc=(255,200,255),secret=(255,255,255))
for s in R['sites']: u,v=P(s['x'],s['z']); r=4 if s['kind'] in('legacy','dungeon','boss') else 3; D.ellipse([u-r,v-r,u+r,v+r],fill=C[s['kind']],outline=(0,0,0))
im.save('ov.png')
