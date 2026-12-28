import subprocess,numpy as np,sys,glob,os
from concurrent.futures import ProcessPoolExecutor as X
SR=48000
def rd(f,sr=SR,ch=2): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac',str(ch),'-ar',str(sr),'-'],capture_output=True).stdout,np.float32).reshape(-1,ch)
def prof(f):
    x=rd(f,12000,1)[:,0]; n=512; w=np.hanning(1024); k=(len(x)-1024)//n; S=np.abs(np.fft.rfft(np.lib.stride_tricks.sliding_window_view(x,1024)[::n]*w,axis=1)); L=np.log1p(200*S/ (S.max()+1e-9)); fl=np.maximum(0,np.diff(L,axis=0)).sum(1); fr=np.fft.rfftfreq(1024,1/12000); e=(S**2).sum(1); r=12000/n; o=[]
    b=int(10*r); th=np.median(fl)*2.2
    for i in range(0,len(S)-b//2,b):
        s=slice(i,i+b); p=fl[s]; on=((p[1:-1]>p[:-2])&(p[1:-1]>=p[2:])&(p[1:-1]>th)).sum()/10; db=10*np.log10(e[s].mean()+1e-12); o.append((db,on,(S[s]*fr).sum()/S[s].sum()))
    m=max(q[0] for q in o); return os.path.basename(f)[:-4],len(x)/12000,' '.join(f'{q[0]-m:.0f}' for q in o)
if __name__=='__main__':
    with X(8) as ex:
        for n,s,p in ex.map(prof,[f for f in sorted(glob.glob('src/*.*')) if '/be_' not in f]): print(n,round(s),'|',p)
