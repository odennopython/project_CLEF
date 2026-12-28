"""砂と草の足音：録音から一歩ずつ切り出す → out/ashi.mp3"""
import json,numpy as np
from scipy.signal import butter,sosfilt,find_peaks
from yomu import rd
from fushi import pack,SR
OLD=json.load(open('../r42b/o4/assets/audio/index.json')); body=rd('../r42b/o4/assets/audio/body.mp3',SR,1)[:,0]
def lvl(n): L=[]; [L.append(np.sqrt((body[f*1152+1105:(f+k)*1152]**2).max()) if 0 else float(np.sqrt(np.sort(body[f*1152:(f+k)*1152]**2)[-4800:].mean()))) for f,k,_ in OLD['clips'][n]['v'] if OLD['clips'][n]['p']=='body']; return np.median(L)
def cut(f,hp,n):
    x=rd(f,SR,1)[:,0]; x=sosfilt(butter(3,hp,'hp',fs=SR,output='sos'),x).astype(np.float32); e=np.sqrt(np.convolve(x**2,np.ones(480)/480,'same')[::240]); fl=np.percentile(e,15); pk,_=find_peaks(e,distance=70,height=np.percentile(e,80)); r=[]
    for p in pk:
        a=max(0,p-24); w=e[a:p+1]; b=a+int(np.argmax(w>.35*e[p])); i=b*240-int(.004*SR); y=x[i:i+int(.42*SR)].copy()
        if i<0 or len(y)<int(.42*SR): continue
        k=int(.004*SR); y[:k]*=np.linspace(0,1,k); k=int(.17*SR); y[-k:]*=np.linspace(1,0,k)**2; r.append((e[p]/fl,i,y))
    r.sort(key=lambda q:-q[0]); m=r[len(r)//8:len(r)//8+n]; print(f,len(pk),'歩',[round(20*np.log10(float(q[0]))) for q in m]); return [q[2] for q in m]
G={}
for n,f,hp in (('step/sand','og/10_Footsteps_On_Sand.mp3',160),('step/grass','og/11_Footsteps_In_Forest.mp3',130)):
    L=cut(f,hp,12); t=lvl(n); o=[]
    for y in L: q=float(np.sqrt(np.sort(y**2)[-4800:].mean())); y=y*t/q; m=abs(y).max(); o.append(np.tanh(y/.7)*.7 if m>.8 else y)
    G[n]=o; print(n,round(20*np.log10(t),1))
if __name__=='__main__':
    P,C={},{}; pack('ashi',G,P,C); json.dump(dict(packs=P,clips=C),open('clips_ashi.json','w'))
