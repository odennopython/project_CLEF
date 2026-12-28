"""潮の動き・打ち寄せる波・焚き火・泡の岩窟：録音から → out/mizu.mp3"""
import json,glob,numpy as np
from yomu import rd
from fushi import pack,SR
from shita import f,spd,N,W
J=json.load(open('../r42b/o4/assets/audio/index.json')); c=J['clips']; _p={}
def old(n): d=c[n]; p=d['p']; x=_p.setdefault(p,rd(f'../r42b/o4/assets/audio/{p}.mp3',SR,1)[:,0]); return [x[a*1152+1105:(a+k)*1152+1105] for a,k,_ in d['v']],[v[2] for v in d['v']]
def rms(y): return float(np.sqrt(np.sort(y**2)[-len(y)//3:].mean()))
R=np.random.default_rng(3); G={}
for n in ('amb/tide_rise','amb/tide_fall'):
    o,s=old(n); L=s[0]; m=int(L*SR); a=f(rd('og/02_River_High_Flow.mp3')[SR*60:SR*60+m+SR],hp=50)[:m].mean(1); b=f(rd('og/05_Ocean_Surf_Chuburna.mp3')[SR*200:SR*200+m+SR],hp=45)[:m].mean(1); t=np.arange(m)/m; e=np.interp(t,[0,.25,.6,1],[0,.75,1,0]) if 'rise' in n else np.interp(t,[0,.12,.45,1],[0,1,.6,0]); y=(a/rms(a)*np.interp(t,[0,1],[.5,1] if 'rise' in n else [1,.4])+b/rms(b)*.9)*e**1.3; G[n]=[(y/rms(y)*min(rms(o[0])*.4,.05)).astype(np.float32)]; print(n,round(L,1),'前の大きさ',round(20*np.log10(rms(o[0])),1),'今',round(20*np.log10(rms(G[n][0])),1))
o,s=old('water/wave'); t=np.median([rms(x) for x in o]); G['water/wave']=[]
for i,w in enumerate(W): y=f(spd(w,.82+.04*(i%3)),hp=50).mean(1); k=int(.12*SR); y[:k]*=np.linspace(0,1,k); k=int(.5*SR); y[-k:]*=np.linspace(1,0,k); G['water/wave'].append(y/rms(y)*t*.7)
o,s=old('world/fire'); t=np.median([rms(x) for x in o]); x=f(rd('og/fire.wav'),hp=60).mean(1); G['world/fire']=[]
for i in range(4): L=int(s[i%len(s)]*SR); a=int((2+6*i)*SR); y=x[a:a+L].copy(); k=int(.8*SR); y[:k]*=np.sin(np.linspace(0,np.pi/2,k)); y[-k:]*=np.cos(np.linspace(0,np.pi/2,k)); G['world/fire'].append(y/rms(y)*t)
P,C={},{}; pack('mizu',G,P,C); print({k:round(20*np.log10(rms(v[0])),1) for k,v in G.items()}); json.dump(dict(packs=P,clips=C),open('clips_mizu.json','w'))
