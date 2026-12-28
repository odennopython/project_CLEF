import numpy as np, sys, subprocess
from PIL import Image, ImageDraw
from scipy.signal import stft
def rd(k): r=subprocess.run(['ffmpeg','-v','error','-i',f'out/{k}.mp3','-f','f32le','-ac','1','-ar','24000','-'],capture_output=True).stdout; return np.frombuffer(r,np.float32)
if __name__!="__main__": sys.argv=[""]
W,H=1500,190; L=sys.argv[1:]; o=Image.new('RGB',(W,H*max(1,len(L)))); d=ImageDraw.Draw(o)
for i,k in enumerate(L):
    x=rd(k); f,t,Z=stft(x,24000,nperseg=4096,noverlap=3072); S=20*np.log10(np.abs(Z)+1e-6)
    y=np.geomspace(55,8000,H-10); I=np.array([S[np.argmin(abs(f-q))] for q in y[::-1]]); I=np.clip((I+95)/70,0,1); im=Image.fromarray((I*255).astype(np.uint8)).resize((W,H-10)); o.paste(Image.merge('RGB',(im,im.point(lambda v:v*.75),im.point(lambda v:v*.5))),(0,i*H))
    n=len(x)//300; e=[20*np.log10(np.sqrt((x[j*n:(j+1)*n]**2).mean())+1e-6) for j in range(300)]; P=[(j*W/300,i*H+H-10-(max(-60,v)+60)/60*(H-12)) for j,v in enumerate(e)]; d.line(P,fill=(90,220,255),width=2); d.text((6,i*H+4),f'{k} {len(x)/24000:.0f}s',fill=(255,255,255))
if L: o.save('mieru.png')
