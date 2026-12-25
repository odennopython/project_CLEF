"""mech.js へ、目印の仕掛け（大天秤・吊り物・釣瓶・遠くの音）の口を足す。先に入っている物は飛ばす。二度回しても同じ。 python js_tenbin.py <game/js>"""
import sys,os,re
f=sys.argv[1]+'/mech.js';s=s0=open(f,encoding='utf-8').read();K=dict(ootenbin=('tenbin',19),tsuri=('tsuri',6),tsurube=('tsurube',3),naru=('naru',1),mawaru=('mawaru',5))
def R(p,b,t):
    n=len(re.findall(p,t));assert n==1,(p,n);return re.sub(p,lambda m:b(m),t)
new=[k for k in K if f"/mech/{K[k][0]}.js" not in s]
if new:
    s=R(r"import \{ act, maker,",lambda m:''.join(f"import {{ {k} }} from './mech/{K[k][0]}.js';\n" for k in new)+m[0],s)
    s=R(r"\bact, hitsugi, nokosu\b(?=[^;}]*\n\};)",lambda m:m[0]+', '+', '.join(new),s)
    s=R(r"const RAD = \{ ",lambda m:m[0]+''.join(f'{k}: {K[k][1]}, ' for k in new),s)
if '+d.tooi || 0' not in s: s=R(r"Math\.min\(230, R \+ 75\)",lambda m:m[0]+', ...s.mech.map(d => +d.tooi || 0)',s)
if 'M.d.tooi' not in s: s=R(r"dist\(P, M\.x, M\.z\) < 170 \+ Math\.max\(M\.r, M\.w, M\.l\)",lambda m:'dist(P, M.x, M.z) < (+M.d.tooi || 170 + Math.max(M.r, M.w, M.l)) && !(M.d.tooi && W.far?.find(T => M.x >= T.x && M.x < T.x + 256 && M.z >= T.z && M.z < T.z + 256)?.far?.on)',s)
if s!=s0: open(f+'.t','w',encoding='utf-8').write(s);os.replace(f+'.t',f);print('仕掛けの口を足した',new)
