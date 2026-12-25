"""mech.js へ大天秤の口を足す（島の班の tenbin.js・nori.js を使う）。 python js_tenbin.py <game/js>"""
import sys,os
f=sys.argv[1]+'/mech.js';s=open(f,encoding='utf-8').read()
if 'ootenbin' not in s:
    for a,b in(("import { act, maker,","import { ootenbin } from './mech/tenbin.js';\nimport { tsuri } from './mech/tsuri.js';\nimport { tsurube } from './mech/tsurube.js';\nimport { act, maker,"),("oneway: hand.oneway, act,","oneway: hand.oneway, ootenbin, tsuri, tsurube, act,"),("const RAD = { ","const RAD = { ootenbin: 19, tsuri: 6, tsurube: 3, "),("R: Math.max(138, Math.min(230, R + 75))","R: Math.max(138, Math.min(230, R + 75), ...s.mech.map(d => +d.tooi || 0))"),("dist(P, M.x, M.z) < 170 + Math.max(M.r, M.w, M.l)","dist(P, M.x, M.z) < (+M.d.tooi || 170 + Math.max(M.r, M.w, M.l))")): assert s.count(a)==1,a;s=s.replace(a,b)
    open(f+'.t','w',encoding='utf-8').write(s);os.replace(f+'.t',f);print('天秤の口')
