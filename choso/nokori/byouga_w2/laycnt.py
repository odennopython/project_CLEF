import json,struct,zlib,collections
C='/home/user/project_CLEF/choso/game/assets/world/'
d=json.load(open(C+'index.json')); K=d['kinds']; k_=json.load(open(C+'k.json')); MT=d['materials']
b=zlib.decompress(open(C+'inst.bin','rb').read(),-15); off=struct.unpack('<401I',b[:1604])
P=[]
for t in range(400):
    for i in range(off[t],off[t+1]):
        o=1604+i*20; x,z=struct.unpack_from('<2H',b,o); k=struct.unpack_from('<H',b,o+16)[0]; P.append((t%20*256-2560+x/65535*256+1150,t//20*256-2560+z/65535*256-1960,k))
kit=json.load(open('/home/user/project_CLEF/choso/game/assets/kit.json'))
def mats(n):
    e=k_.get(n) or {}
    if 'g' in e: return [g[0] for g in e['g']]
    e=kit.get(n) or {}; return [g[0] for g in e.get('g') or []] or ([e['mat']] if 'mat' in e else [])
for nm,cx,cz in (('船',-25,237),('浜',2,150),('村',0,20),('岩',26,-65)):
    for R in (120,200,400):
        S=collections.defaultdict(lambda:1e9); B=collections.Counter()
        for x,z,k in P:
            D=((x-cx)**2+(z-cz)**2)**.5; r=d['kit'].get(K[k],{}).get('r',2)
            if D<min(R,max(55,r*95)):
                for m in mats(K[k]):
                    q=MT.get(m,{})
                    if q.get('uvtex'): S[q['uvtex']]=min(S[q['uvtex']],D); B[q.get('detail','rock')]+=1
                    else: B[q.get('tex',m)]+=1
        print(nm,R,'走査',len(S),'土台',len(B),sorted(B))
    print(sorted((round(v),k) for k,v in S.items()))
