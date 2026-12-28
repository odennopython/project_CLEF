"""足音と、当たりの音：本人が録った録音だけで作り直す。泥・スライム・泡・計算の粒は使わない → out/nama.mp3"""
import json,glob,numpy as np
from scipy.signal import butter,sosfilt,find_peaks
from yomu import rd
from fushi import pack,SR
from ashi import cut,lvl
O='../sound/oga/'; R=np.random.default_rng(7); q=lambda y:float(np.sqrt(np.sort(y**2)[-min(len(y),4800):].mean()))+1e-9
def f(x,hp=0,lp=0):
    if hp: x=sosfilt(butter(2,hp,'hp',fs=SR,output='sos'),x)
    if lp: x=sosfilt(butter(2,lp,'lp',fs=SR,output='sos'),x)
    return x.astype(np.float32)
def ps(x,st): r=2**(st/12); return np.interp(np.arange(0,len(x)-1,r),np.arange(len(x)),x).astype(np.float32)
def one(p,hp=60): x=f(rd(p,SR,1)[:,0],hp); e=np.convolve(abs(x),np.ones(96)/96,'same'); i=int(np.argmax(e>.12*e.max())); return x[max(0,i-int(.004*SR)):].copy()
def fade(x,L,tail): x=x[:int(L*SR)].copy(); k=min(len(x),int(tail*SR)); x[-k:]*=np.linspace(1,0,k)**2; k=int(.002*SR); x[:k]*=np.linspace(0,1,k); return x
def to(y,t): y=y*t/q(y); m=abs(y).max(); return (np.tanh(y/.8)*.8 if m>.8 else y).astype(np.float32)
m2=lambda x,lp: f(f(x,0,lp),0,lp) # 高い粒を丸める
def lay(*P): n=max(len(x)+int(d*SR) for x,g,d in P); y=np.zeros(n,np.float32); [y.__setitem__(slice(int(d*SR),int(d*SR)+len(x)),y[int(d*SR):int(d*SR)+len(x)]+x/(abs(x).max()+1e-9)*10**(g/20)) for x,g,d in P]; return y
G={}
if __name__=='__main__':
    sand=cut('og/10_Footsteps_On_Sand.mp3',160,24); mori=cut('og/11_Footsteps_In_Forest.mp3',130,24)
    G['step/salt']=[to(m2(ps(x,-1.5),2300),lvl('step/salt')*.72) for x in sand[12:22]]; G['step/gravel']=[to(m2(ps(x,-3),2300),lvl('step/gravel')*.75) for x in sand[2:12]]; G['step/mud']=[to(f(ps(x,-4),0,2200),lvl('step/mud')*.75) for x in sand[14:24]]
    G['step/grass']=[to(f(lay((f(x,0,3200),0,0),(f(ps(sand[i],-3),0,2500),-3,0)),0,3600),lvl('step/grass')*.85) for i,x in enumerate(mori[:12])]; G['step/sand']=[to(m2(ps(x,-.5),2600),lvl('step/sand')*.8) for x in sand[:12]]
    st=[]
    fs=[y for y in (one(p,80) for p in sorted(glob.glob(O+'footsteps-0/*.ogg'))) if len(y)>.15*SR]; print('石',[round(len(y)/SR,2) for y in fs]); G['step/stone']=[to(f(fade(ps(fs[i%len(fs)],[0,-1.2,.9][i//len(fs)%3]),.28,.18),0,3600),lvl('step/stone')) for i in range(12)]
    sn=[one(p,80) for p in sorted(glob.glob(O+'4-dry*/**/*.flac',recursive=True))+sorted(glob.glob(O+'9-wet*/**/*.flac',recursive=True))]; G['step/snow']=[to(m2(fade(x,.55,.2),2800),lvl('step/snow')*.8) for x in sn]
    sp=[one(O+f'water-splash-and-sand-footsteps/splash{i}_0.wav',120) for i in (1,2)]; G['step/wade']=[to(f(fade(ps(sp[i%2],[-2,0,-4,1.5,-3,-1][i]),.8,.4),0,5200),lvl('step/wade')*.7) for i in range(6)]
    # 当たり：工房の鈍い槌（重さ）＋乾いた当たり（芯）＋刃物を動かした音（斬れ）
    W=O+'68-workshop-sounds/workshop/workshop/workshop - low hammering.wav'; x=f(rd(W,SR,1)[:,0],45); e=np.convolve(abs(x),np.ones(240)/240,'same')[::240]; pk,_=find_peaks(e,distance=60,height=np.percentile(e,97)); ham=[]
    for p in sorted(pk,key=lambda p:-e[p])[2:14]: a=max(0,p-20); b=a+int(np.argmax(e[a:p+1]>.3*e[p])); ham.append(fade(x[b*240-96:b*240+int(.35*SR)],.34,.25))
    hit=[one(p) for p in sorted(glob.glob(O+'75-cc0*/**/bfh1_hit_*',recursive=True))]; kn=[one(p,700) for p in sorted(glob.glob(O+'20-sword*/sword_-*/**/*.ogg',recursive=True))+sorted(glob.glob(O+'50-rpg*/**/OGG/knifeSlice*.ogg',recursive=True))]; print('槌',len(ham),'当たり',len(hit),'刃',len(kn))
    J=json.load(open('../r42b/o4/assets/audio/index.json')); arm=rd('../r42b/o4/assets/audio/arms.mp3',SR,1)[:,0]; al=lambda n:float(np.median([q(arm[a*1152+1105:(a+k)*1152]) for a,k,_ in J['clips'][n]['v']]))
    for w,(s,ha) in dict(dagger=(5,1),curved=(3,1),straight=(1,1),spear=(2,.8),whip=(6,.5),axe=(-3,.5),great=(-4,.7),hammer=(-6,.1),anchor=(-8,.1),colossal=(-9,.35)).items():
        L=[]; h=np.clip((6-s)/16,0,1)
        for i in range(4):
            a=ham[(i*3+int(h*7))%len(ham)]; b=hit[(i*2+int(h*5))%len(hit)]; c=kn[(i*3+int(ha*4))%len(kn)]; P=[(f(ps(a,s*.4+2),170,5200),-1,.004),(f(fade(ps(b,s*.4),.22,.14),260,8000),-1,.002),(f(ps(a,-8-2*h),0,260),-15+6*h,.004)]
            if ha>.2: P.append((fade(f(ps(c,s*.5),1800),.10+.07*h,.07),-9+7*ha,0))
            L.append(to(fade(lay(*P),.36+.2*h,.2),al('impact/flesh_'+w)))
        G['impact/flesh_'+w]=L
    G['impact/crit']=[to(fade(lay((f(ps(ham[1],-3),120,4500),0,.01),(f(ps(ham[1],-12),0,240),-6,.01),(fade(ps(hit[3],-4),.3,.2),-1,.01),(fade(f(ps(kn[0],-3),1200),.3,.2),-5,0)),.7,.4),al('impact/crit'))]
    G['impact/crit_out']=[to(fade(f(ps(one(O+f'fantasy-weapons-and-apparel-sfx-library/weapons-apparel/sfx/knife-unsheathe-0{k}.wav'),-3),500),.6,.3),al('impact/crit_out')) for k in (2,3)]
    cl=[one(p,250) for p in sorted(glob.glob(O+'20-sword*/sword_clash*/*.ogg'))]; F9=O+'fantasy-weapons-and-apparel-sfx-library/weapons-apparel/sfx/'; vk=sorted([one(p,250) for p in glob.glob(F9+'sword-knife-clash-*.wav')],key=len); print('打ち合い',[round(len(y)/SR,2) for y in cl],len(vk),round(len(vk[-1])/SR,2))
    G['guard/parry']=[to(fade(lay((ps(cl[i],1),0,.002),(ps(vk[28+i],0),-6,0),(f(ps(ham[i],0),200,3000),-10,.002)),1.3,.9),al('guard/parry')) for i in range(4)]
    G['guard/deflect']=[to(fade(ps(vk[20+i],1),.7,.5),al('guard/deflect')) for i in range(4)]
    G['guard/metal']=[to(fade(lay((ps(cl[4+i],-4),0,.002),(f(ps(ham[i],2),150,4000),-2,0)),.6,.45),al('guard/metal')) for i in range(5)]
    G['guard/break']=[to(fade(lay((ps(cl[i],-7),0,.004),(f(ps(ham[i+1],-3),100,4000),0,0),(ps(vk[24+i],-6),-6,.05)),1.2,.8),al('guard/break')) for i in range(3)]
    bt=[one(p,60) for p in sorted(glob.glob(F9+'boots-leather-step-*.wav'))]; jp=[one(p,50) for p in sorted(glob.glob(F9+'boots-leather-jump-*.wav'))]; print('靴',len(bt),len(jp))
    G['step/land']=[to(fade(lay((ps(jp[i%len(jp)],-3),0,0),(f(ps(ham[i],0),120,4500),-4,.004)),.4,.25),lvl('step/land')) for i in range(4)]
    wh=[one(p,70) for p in sorted(glob.glob(O+'75-cc0*/**/*wood_hit*',recursive=True))]; G['step/wood']=[to(fade(lay((ps(bt[i%len(bt)],-2),0,0),(f(ps(wh[i%len(wh)],-5),0,1600),-5,.003)),.34,.2),lvl('step/wood')) for i in range(10)]
    # 振り：竹の棒を振った録音だけ。計算の風と、刃をこする音は重ねない
    sw={k:one(p,110) for p in glob.glob(O+'swish-bamboo*/**/swosh-*',recursive=True) for k in [int(p.split('swosh-')[1][:2])]}; ks=[sw[k] for k in (3,5,7,8,10,11,12,14,15,16,17,18,20,22,24,26,13) if k in sw]; print('振り',len(ks))
    for w,(st,ln) in dict(dagger=(4,.20),curved=(1.5,.26),straight=(0,.30),spear=(1,.28),whip=(3,.28),axe=(-3,.36),great=(-4,.42),hammer=(-6,.42),anchor=(-8,.52),colossal=(-9,.56)).items():
        G['swing/'+w]=[to(f(fade(lay((f(ps(ks[(i*3+int(ln*10))%len(ks)],st+1+.6*i),260),0,0),(f(ps(ks[(i*5+2)%len(ks)],st+6),500),-3,.01)),ln*1.5,ln*.8),0,6500),al('swing/'+w)*1.05) for i in range(4)]
    rk=[one(p,80) for p in sorted(glob.glob(O+'75-cc0*/**/*rock_hit*',recursive=True))]; print('石',len(rk))
    for w,(s,ha) in dict(dagger=(4,1),curved=(2,1),straight=(1,1),spear=(2,.8),whip=(5,.5),axe=(-2,.6),great=(-3,.7),hammer=(-5,.1),anchor=(-6,.1),colossal=(-7,.3)).items():
        G['impact/stone_'+w]=[to(fade(lay((f(ps(rk[i%len(rk)],s*.5-(i//len(rk))),0,5000),0,.002),(f(ps(ham[(i*3+2)%len(ham)],s*.4),100,3500),-3,.004),(fade(ps(vk[18+i],s*.6),.16,.13),-14+9*ha,0)),.42,.28),al('impact/stone_'+w)) for i in range(4)]
    G['impact/slam']=[to(fade(lay((f(ps(ham[i],-5),40,3000),0,0),(f(ps(ham[i+1],-12),0,400),-3,.004),(f(ps(rk[i%len(rk)],-7),0,2600),-3,.006)),.9,.6),al('impact/slam')) for i in range(4)]
    G['impact/stagger']=[to(fade(lay((ps(cl[8],-8),0,0),(f(ps(ham[2],-4),60,3000),-1,.006)),1.1,.8),al('impact/stagger'))]
    # 残す物は、元の束から同じ形で移す（読む束を一つにする）
    from collections import defaultdict
    B={}; keep=['step/iron','world/arrow_by','world/arrow_hit','world/bow_draw','world/bow_loose','water/plunge','water/splash','work/keys','guard/wood']+[f'impact/{m}_{w}' for m in ('metal','wood') for w in ('dagger','curved','straight','spear','whip','axe','great','hammer','anchor','colossal')]
    for n in keep:
        if n in G: continue
        c=J['clips'][n]; x=B.setdefault(c['p'],rd(f"../r42b/o4/assets/audio/{c['p']}.mp3",SR,1)[:,0]) if c['p'] not in B else B[c['p']]; G[n]=[x[a*1152+1105:a*1152+1105+int(L*SR)].copy() for a,k,L in c['v']]
    P,C={},{}; pack('nama',G,P,C); json.dump(dict(packs=P,clips=C),open('clips_nama.json','w'))
