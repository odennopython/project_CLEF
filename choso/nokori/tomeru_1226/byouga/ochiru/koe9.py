"""竜と歩き灯台の声：録音（熊・獣・犬の唸り、木の軋み、鉄の扉、巻き上げ機、岩のずれ）を、低くして重ねる → out/kyou.mp3"""
import json,glob,numpy as np
from nama import *
def grab(p,L,k=0): # 大きく鳴っている所から L 秒
    x=f(rd(p,SR,1)[:,0],35); n=int(L*SR); e=np.convolve(x**2,np.ones(2400)/2400,'same')[::480]; w=max(1,int(L*100)); s=np.convolve(e,np.ones(w),'valid') if len(e)>w else np.array([1.]); o=np.argsort(-s); c=[]
    for i in o:
        if all(abs(i-j)>w*.6 for j in c): c.append(i)
        if len(c)>k: break
    a=int(c[min(k,len(c)-1)])*480; return x[a:a+n].copy()
def env(x,at,rl): x=x.copy(); a=int(at*SR); b=int(rl*SR); x[:a]*=np.linspace(0,1,a)[:len(x[:a])]**1.3; b=min(b,len(x)); x[-b:]*=np.linspace(1,0,b)**1.6; return x
def hibi(x,T=1.6,g=.20,sd=1): # 谷に返る響き：向きの違う短い反響を薄く
    r=np.random.default_rng(sd); y=np.concatenate([x,np.zeros(int(T*SR),np.float32)]); o=y.copy()
    for i in range(26): d=int(r.uniform(.05,T)*SR); o[d:]+=f(y,0,1500 if i%2 else 900)[:len(y)-d]*g*np.exp(-d/SR/T*2.6)*r.choice([-1,1])
    return o
B=sorted(glob.glob(O+'bear-growls/bear/**/*.flac',recursive=True)) or sorted(glob.glob(O+'bear-growls/bear/**/*.ogg',recursive=True)); D=sorted(glob.glob(O+'dog-snarl*/**/*.*g',recursive=True)+glob.glob(O+'dog-snarl*/**/*.wav',recursive=True)+glob.glob(O+'dog-snarl*/**/*.flac',recursive=True)); M=O+'cc0-deep-monster-roar/monster_roar.wav'; T=O+'tree-creaking/tree_creak.flac'; I=O+'iron-door/iron_door_0.ogg'; W=sorted(glob.glob(O+'chain-winch-sounds/winch/*.wav')); K=O+'moving-boulder/move_boulder_0.ogg'
print(len(B),len(D),len(W)); G9={}
G9['nushi/ryuu']=[to(hibi(env(lay((env(ps(grab(B[(i*2)%len(B)],1.5,0),-9-i),.10,1.1),0,.06),(env(ps(grab(M,2.2,0),-5+[0,1.5,-1.5][i]),.05,1.0),-2,0),(env(ps(grab(D[(i*3)%len(D)],1.,0),-15),.05,.6),-7,.10),(env(f(ps(grab(K,1.4,i),-9),0,500),.2,.9),-9,.1)),.06,1.4),1.8,.17,i),.20) for i in range(3)]
G9['nushi/toudai']=[to(hibi(env(lay((env(ps(grab(T,1.6,i),-13),.12,1.2),0,0),(env(ps(grab(I,1.2,i%2),-11),.05,.9),-4,.35),(env(ps(grab(W[i%len(W)],1.,0),-14),.10,.7),-9,.1),(env(f(ps(grab(K,1.2,i),-12),0,420),.2,.8),-6,.2)),.10,1.5),2.0,.16,i+7),.17) for i in range(3)]
for k,L in G9.items(): print(k,[round(len(x)/SR,2) for x in L],[round(q(x),3) for x in L])
P,C={},{}; pack('kyou',G9,P,C); json.dump(dict(packs=P,clips=C),open('clips_kyou.json','w'))
