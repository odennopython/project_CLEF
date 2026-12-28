import json,subprocess,numpy as np,os
from scipy.signal import butter,sosfilt,find_peaks
A='ot/assets/audio'; J=json.load(open(A+'/index.json')); C=J['clips']; P=J['packs']; D=1105; SR=48000; out={}
print({k:P[k] for k in ('body','arms','ashi')})
cache={}
def pk(p):
    if p not in cache:
        r=subprocess.run(['ffmpeg','-v','error','-i',f'{A}/{p}.mp3','-ac','1','-ar','48000','-f','f32le','-'],capture_output=True).stdout; cache[p]=np.frombuffer(r,np.float32)
    return cache[p]
hp=butter(4,900,'highpass',fs=SR,output='sos')
for n,c in C.items():
    x=pk(c['p']); R=[]
    for f0,nf,sec in c['v']:
        s=x[f0*1152:f0*1152+int((sec+.05)*SR)]
        if len(s)<2000: continue
        y=np.abs(sosfilt(hp,s)); h=int(SR*.002); e=y[:len(y)//h*h].reshape(-1,h).mean(1); e=np.convolve(e,np.ones(3)/3,'same'); m=e.max()+1e-9
        pe,_=find_peaks(e,height=m*.12,prominence=m*.10,distance=4); w=np.abs(np.fft.rfft(s*np.hanning(len(s))))**2; fr=np.fft.rfftfreq(len(s),1/SR); cen=(w*fr).sum()/(w.sum()+1e-12)
        R.append((len(pe),len(pe)/max(sec,.1),cen,20*np.log10(np.sqrt((s**2).mean())+1e-9)))
    if R: out[n]=[round(float(v),1) for v in np.mean(R,0)]
json.dump(out,open('bichi.json','w'))
g={}
for n,v in out.items(): g.setdefault(n.split('/')[0],[]).append((v[1],n.split('/')[1],v[0],int(v[2]),v[3]))
for k in ('step','impact','swing','guard','koka','foley','water','amb','world','breath'): print('==',k,' '.join(f'{a}:{r:.0f}/s({int(c)}Hz)' for r,a,b,c,d in sorted(g[k],reverse=True)))
