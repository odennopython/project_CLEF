"""野のピアノの短い節（ゼルダの決まり：輪にせず、薄く、順も間もばらばら）と、本物の鐘。→ out/pf_<土地>.mp3, out/kane.mp3 と clips.json"""
import json,subprocess,os,numpy as np
from yomu import rd
from kumu import feat,H,SR,FR
SRC=dict(shima=[('maz17_4',0,70),('noc27_1',0,60),('maz17_4',70,150),('pre15',0,40),('d959_2',0,60)],shio=[('pre15',0,75),('pre13',0,60)],ashi=[('noc27_1',0,80),('pre6',0,100)],oto=[('d958_2',0,90),('pre13',60,167)],kuro=[('d784_1',0,45),('d784_1',70,200)],sake=[('d845_1',0,60),('d959_2',60,190)],shimo=[('d784_2',0,120),('d959_2',0,70)])
def enc(x,out,kb=96):
    subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar','48000','-ac','1','-i','-','-c:a','libmp3lame','-b:a',f'{kb}k','-reservoir','0','-write_xing','0','-id3v2_version','0','-compression_level','2','-f','mp3',out],input=np.clip(x,-1,1).astype(np.float32).tobytes(),check=True); return os.path.getsize(out)
_f={}
def fushi(n,a,b,m=4):
    x,S,on=_f[n] if n in _f else _f.setdefault(n,feat(n)); r=SR/H; mo=x.mean(1); e=np.sqrt(np.convolve(mo**2,np.ones(H*4)/(H*4),'same')[::H]+1e-12)[:len(S)]; db=20*np.log10(e); pk=[i for i in range(4,len(S)-4) if on[i]>=on[max(0,i-7):i+8].max() and on[i]>.45]; pk=np.array(pk)
    C=[]  # 節の頭＝直前が静まっていて、間の空いた打点
    for i in pk:
        t=i/r
        if t<a or t>b-7: continue
        pr=pk[pk<i]; gap=(i-pr[-1])/r if len(pr) else 3; dip=db[i+4:i+14].max()-db[max(0,i-9):i-1].min() if i>9 else 20
        C.append((min(gap,2.5)*4+min(dip,18)*.6,i))
    o=[]
    for s,i in sorted(C,reverse=True):
        t=i/r; best=None
        for j in pk[(pk>i+6.5*r)&(pk<i+14*r)]: # 終わり＝次の節の頭の直前。静まっている所ほど良い
            q=db[max(0,j-9):j-1].min(); g=(j-pk[pk<j][-1])/r; w=-q+4*min(g,2.5)
            if best is None or w>best[0]: best=(w,j/r)
        if not best: continue
        z=best[1]-.02
        if any(t<b2 and z>a2 for a2,b2 in o): continue
        nn=((pk>i)&(pk<z*r)).sum()/(z-t)
        if nn>3.4: continue
        o.append((t,z))
        if len(o)>=m: break
    R=[]
    for t,z in sorted(o):
        y=mo[int((t-.012)*SR):int(z*SR)].copy(); y[:int(.01*SR)]*=np.linspace(0,1,int(.01*SR)); k=int(min(1.8,(z-t)*.22)*SR); y[-k:]*=np.linspace(1,0,k)**1.6; y*=10**((-24-20*np.log10(np.sqrt((y**2).mean())))/20); y*=min(1,.8/abs(y).max()); R.append(y); print('  ',n,round(t,1),'〜',round(z,1))
    return R
def pack(name,groups,packs,clips):
    buf=[np.zeros(FR*4,np.float32)]; f=4; sec=0
    for k,L in groups.items():
        v=[]
        for y in L: nf=-(-len(y)//FR); buf.append(np.pad(y.astype(np.float32),(0,(nf+4)*FR-len(y)))); v.append([f,nf,round(len(y)/SR,3)]); f+=nf+4; sec+=len(y)/SR
        clips[k]=dict(p=name,v=v)
    b=enc(np.concatenate(buf),f'out/{name}.mp3'); packs[name]=dict(fb=288,bytes=b,sec=round(sec,1)); print(name,packs[name],{k:len(v) for k,v in groups.items()})
def kane():
    G,F={},[]
    for n,hz in (('1-C0',273.4),('3-D0',325.6),('5-F0',365.4),('8-G0',424.5),('11-B0',510.1),('17-f1',729.),('25-c2',1141.),('33-a2',1817.4),('44-g3',3396.6)):
        x=rd(f'src/be_{n}.wav',SR,1)[:,0]; i=int(np.argmax(abs(x)>.02*abs(x).max())); y=x[max(0,i-20):i+int((6.5 if hz<600 else 4.5 if hz<1500 else 2.6)*SR)].copy(); k=int(.5*SR); y[-k:]*=np.linspace(1,0,k)**2; y*=.8/abs(y).max(); G['kane/'+n]=[y]; F.append(['kane/'+n,hz])
    return G,F
if __name__=='__main__':
    os.makedirs('out',exist_ok=True); P,C={}, {}
    for rg,L in SRC.items(): pack('pf_'+rg,{'pf/'+rg:[y for q in L for y in fushi(*q)]},P,C)
    g,F=kane(); pack('kane',g,P,C)
    json.dump(dict(packs=P,clips=C,kane=F),open('clips_pf.json','w'))
