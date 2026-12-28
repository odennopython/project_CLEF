"""いつも鳴っている下地：計算の雑音をやめ、野外の録音で作る。→ out/bed_*.mp3（前の下地と同じ大きさに揃える）"""
import glob,json,os,subprocess,sys,numpy as np
from scipy.signal import butter,sosfilt,resample_poly
from yomu import rd
SR=48000; R=np.random.default_rng(5); OLD='../r42b/o4/assets/audio/'
def f(x,hp=0,lp=0):
    if hp: x=sosfilt(butter(3,hp,'hp',fs=SR,output='sos'),x,axis=0)
    if lp: x=sosfilt(butter(2,lp,'lp',fs=SR,output='sos'),x,axis=0)
    return x.astype(np.float32)
def nara(x,k=.6,w=2.): # ゆっくりした大きさの揺れを縮める（風で膨らむ所）
    from scipy.ndimage import gaussian_filter1d as G; e=np.sqrt(G((x**2).mean(1)[::480],w*100/2)+1e-12); g=(np.median(e)/e)**k; return x*np.interp(np.arange(len(x)),np.arange(len(g))*480,np.clip(g,.1,6))[:,None].astype(np.float32)
def spd(x,r): n=int(len(x)/r); t=np.arange(n)*r; return np.stack([np.interp(t,np.arange(len(x)),x[:,c]) for c in range(2)],1).astype(np.float32)
def nami(sec,L,iv,r=(.88,1.1),wid=.5): # 波の録音を、重ねながら並べる
    y=np.zeros((int((sec+8)*SR),2),np.float32); t=0; last=-1
    while t<sec:
        i=int(R.integers(len(L))); i=(i+1)%len(L) if i==last else i; last=i; x=spd(L[i],R.uniform(*r)); n=len(x); k=min(n//3,int(.5*SR)); x=x*np.concatenate([np.linspace(0,1,k),np.ones(n-2*k),np.linspace(1,0,k)])[:,None]; p=R.uniform(-wid,wid); x=x*np.array([1-max(0,p),1+min(0,p)])*R.uniform(.55,1.1); a=int(t*SR); y[a:a+n]+=x.astype(np.float32)[:len(y)-a]; t+=n/SR*R.uniform(*iv)
    return y[:int(sec*SR)]
def wa(x,sec): # 短い録音を、でたらめな所から継いで長くする
    y=np.zeros((int(sec*SR)+SR*8,2),np.float32); t=0; X=int(1.2*SR)
    while t<sec*SR: n=int(min(len(x)*.8,R.uniform(7,12)*SR)); a=int(R.integers(0,len(x)-n)); s=x[a:a+n].copy(); u=np.linspace(0,np.pi/2,X)[:,None]; s[:X]*=np.sin(u); s[-X:]*=np.cos(u); y[t:t+n]+=s[:len(y)-t]; t+=n-X
    return y[:int(sec*SR)]
W=[rd(p)/np.abs(rd(p)).max() for p in sorted(glob.glob('og/wave_*'))]; g=lambda n,**o: rd('og/'+n,**o); N=lambda x: x/np.sqrt((x**2).mean())
def mk(n):
    if n=='surf': return N(f(g('05_Ocean_Surf_Chuburna.mp3')[SR*20:SR*110],hp=45))+.5*N(nami(90,W,(.6,1.1)))
    if n=='sea': return f(g('05_Ocean_Surf_Chuburna.mp3')[SR*120:SR*210],hp=40,lp=1900)
    if n=='wind': return f(nara(f(g('park_ambience_wind.wav'),hp=110),.75)[SR*3:SR*93],lp=9000)
    if n=='high': return nara(f(g('storm_arwen_2022.flac'),hp=90,lp=5000),.35)[SR*2:SR*122]
    if n=='hiss': return N(nara(f(g('park_ambience_wind.wav'),hp=700),.6)[SR*60:SR*150])
    if n=='flow': return f(g('02_River_High_Flow.mp3')[SR*20:SR*110],hp=60)
    if n=='marsh': return f(g('08_Autumn_Forest_Morasko.mp3')[SR*20:SR*110],hp=70,lp=7000) # 虫と蛙の録音は、高い粒ばかりで耳に刺さった。風に揺れる林へ
    if n=='deep': return N(f(g('06_Cavern_Waves_Pico.mp3')[SR*10:SR*100],hp=35,lp=7000)) # 地下室の水滴は、弾ける音に聞こえるので外した
    if n=='ember': return N(f(g('07_Fire_After_Rain_Forest.mp3')[SR*10:SR*100],hp=60,lp=9000))+.6*N(f(wa(g('fire.wav'),90),hp=45))
if __name__=='__main__':
    J=json.load(open(OLD+'index.json'))['beds']; o={}
    for n in (sys.argv[1:] or ['surf','sea','wind','high','hiss','flow','marsh','deep','ember']):
        x=mk(n); m=len(x)//1152*1152; x=x[:m]; r=rd(OLD+J[n]['f'],24000)[:24000*60]; lv=np.sqrt((r**2).mean())*dict(surf=.75,sea=.75,flow=.62,wind=.95,high=.95,deep=.65).get(n,1); x=x*(lv/np.sqrt((x**2).mean())); p=np.abs(x).max(); 
        if p>.5: x=np.where(abs(x)>.35,np.sign(x)*(.35+.25*np.tanh((abs(x)-.35)/.25)),x)
        subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar','48000','-ac','2','-i','-','-c:a','libmp3lame','-b:a','96k','-reservoir','0','-write_xing','0','-id3v2_version','0','-compression_level','2','-f','mp3',f'out/bed_{n}.mp3'],input=x.astype(np.float32).tobytes(),check=True)
        b=os.path.getsize(f'out/bed_{n}.mp3'); o[n]={**J[n],'sec':round(m/SR,3),'bytes':b}; print(n,o[n],'大きさ',round(20*np.log10(lv),1),'山',round(float(p),2),flush=True)
    json.dump(o,open('beds.json','w'))
