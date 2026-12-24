import json,struct,zlib,numpy as np,os,math,sys
A='/home/user/project_CLEF/choso/game/assets/'; d=json.load(open(A+'world/index.json')); kinds=d['kinds']; kit=d['kit']; mats=d['materials']; KJ=json.load(open(A+'kit.json'))
b=open(A+'world/inst.bin','rb').read()
raw=zlib.decompress(b,-15)
open('/dev/null','w')
NT=20; 
# 送りの形は worker が並べ直すので、まず大きさから当てる
n=(len(raw)-0)
print('inst raw',len(raw),d.get('yr'),d.get('yb'),list(d)[:40])
off=np.frombuffer(raw[:1604],'<u4'); rec=np.frombuffer(raw[1604:],dtype=[('x','<u2'),('z','<u2'),('y','<u2'),('s','<u2'),('q','<i2',4),('k','<u2'),('t','u1'),('f','u1')])
t=np.repeat(np.arange(400),np.diff(off)); X=(t%20)*256-2560+rec['x']/65535*256; Z=(t//20)*256-2560+rec['z']/65535*256; S=rec['s']/8192
r=np.array([kit.get(k,{}).get('r',1.5) for k in kinds])[rec['k']]*S
st=[s for s in d['sites'] if s.get('start')][0]; px,pz=st['x']+st['start']['x'],st['z']+st['start']['z']; print('start',px,pz)
sz={k:os.path.getsize(A+f'world/k/{k}.bin') if os.path.exists(A+f'world/k/{k}.bin') else 0 for k in kinds}
def tex(ks):
    T=set()
    for k in ks:
        for m in ([x[0] for x in KJ[k]['g']] if k in KJ and KJ[k].get('g') else [KJ.get(k,{}).get('mat')]):
            c=mats.get(m or '',{}); 
            if c.get('uvtex'): T.add(c['uvtex']); T.add(c.get('detail','rock'))
            else: T.add(c.get('tex',m))
    T.discard(None); s=0
    for q in T:
        for e in 'cn':
            f=A+f'tex/{q}_{e}.webp'
            if os.path.exists(f): s+=os.path.getsize(f)
    return len(T),s/1e6
def rep(px,pz,label):
    D=np.maximum(0,np.hypot(X-px,Z-pz)-r)
    tx=np.maximum(np.maximum(((t%20)*256-2560)-px,px-((t%20)*256-2560)-256),0); tz=np.maximum(np.maximum(((t//20)*256-2560)-pz,pz-((t//20)*256-2560)-256),0)
    for n,m in [('今(ます140m)',np.hypot(tx,tz)<140),('45m',D<45),('30m',D<30),('45m+大きい.15',(D<45)|((r/np.maximum(D,1)>.15)&(D<400))),('45m+大きい.25',(D<45)|((r/np.maximum(D,1)>.25)&(D<400))),('150m',D<150)]:
        ks=[kinds[i] for i in np.unique(rec['k'][m])]; print(label,n,len(ks),'種 %.1fMB'%(sum(sz[k] for k in ks)/1e6),'絵 %d種 %.1fMB'%tex(ks))
rep(px,pz,'始まり'); rep(-1143,1984,'村')
