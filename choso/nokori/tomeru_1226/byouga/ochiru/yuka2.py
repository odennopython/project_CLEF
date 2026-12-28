import subprocess,numpy as np,glob,os,sys
from concurrent.futures import ThreadPoolExecutor
from scipy.signal import butter,sosfilt,find_peaks
SR=44100
def go(a):
    f,ss=a; x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-ss',str(ss),'-t','40','-i',f,'-ac','1','-ar','44100','-f','f32le','-'],capture_output=True).stdout,np.float32); x=x/(np.sqrt((x**2).mean())+1e-9)*.05; o=[]
    for lo,hi in ((1500,5000),(5000,15000)):
        y=sosfilt(butter(4,(lo,hi),'band',fs=SR,output='sos'),x); h=88; e=np.abs(y[:len(y)//h*h]).reshape(-1,h).max(1); m=np.median(e)+1e-6; p,_=find_peaks(e,height=max(.004,m*3),distance=4,prominence=max(.003,m*2)); o.append(f'{lo}Hz~ 粒{len(p)/(len(x)/SR):.1f}/秒 {20*np.log10(np.sqrt((y**2).mean())/.05+1e-9):.0f}dB')
    return os.path.basename(f)[:34],ss,*o
L=[(f,10) for f in sorted(glob.glob('ot/assets/audio/bed_*.mp3'))]+[(f'../on/og/{n}',s) for n,s in (('08_Autumn_Forest_Morasko.mp3',20),('08_Autumn_Forest_Morasko.mp3',120),('01_Rainy_Morning_Wyoming.mp3',30),('02_River_High_Flow.mp3',30),('03_Coastal_Rain_Forest_Night.mp3',30),('park_ambience_wind.wav',30),('09_Night_River_Crickets_Frogs.mp3',30))]
with ThreadPoolExecutor(4) as ex:
    for r in ex.map(go,L): print(*r)
