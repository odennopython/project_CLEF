# 音の束の中で、鳴らしてから聞こえるまで（ms）。本編の cut と同じ切り方・同じずれの合わせ方
import json,subprocess,numpy as np,sys
B='/home/user/project_CLEF/choso/game/assets/audio/';I=json.load(open(B+'index.json'));SR=48000;FR=1152
def dec(b):
    r=subprocess.run(['ffmpeg','-v','error','-f','mp3','-i','pipe:0','-f','f32le','-ac','1','-ar',str(SR),'pipe:1'],input=b,capture_output=True).stdout
    return np.frombuffer(r,np.float32)
cal=open(B+'cal.mp3','rb').read();x=dec(cal[6*288:16*288]);D=int(np.argmax(abs(x)))-4*FR
print('復号のずれ',D,'標本'); P={}
out={}
for n in sys.argv[1:]:
    d=I['clips'].get(n)
    if not d: print(n,'無い');continue
    u=P.setdefault(d['p'],open(B+d['p']+'.mp3','rb').read());fb=I['packs'][d['p']]['fb'];R=[]
    for f,nf,ln in d['v']:
        a=max(0,f-2);y=dec(u[a*fb:(f+nf+2)*fb]);o=(f-a)*FR+D;y=y[max(0,o):o+int(ln*SR)]
        w=48*2;e=np.sqrt(np.convolve(y*y,np.ones(w)/w,'same'));pk=e.max();R.append((int(np.argmax(e>pk*.2)/48),int(np.argmax(e)/48)))
    print(n.ljust(26),'聞こえ始め',[r[0] for r in R],'山',[r[1] for r in R]);out[n]=[float(np.median([r[0] for r in R])),float(np.median([r[1] for r in R]))]
json.dump(out,open('tachi.json','w'))
