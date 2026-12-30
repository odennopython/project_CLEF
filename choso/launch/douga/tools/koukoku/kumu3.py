import subprocess as sp,json,os,glob,sys,random,numpy as np
S='/tmp/claude-0/s/447169378063/scratchpad/';os.chdir(S);D=sys.argv[1] if len(sys.argv)>1 else 'r3';FPS=int(sys.argv[2]) if len(sys.argv)>2 else 30;OUT=sys.argv[3] if len(sys.argv)>3 else 'sohan2.mp4';W,H=(1280,720);SR=48000
random.seed(4)
# 場面, 頭を捨てる秒, 長さ, [文字(板,出る,消える)]
T=[('hajime',0,9.5,[('m_1',5.0,8.9)]),('tobu',1.4,2.6,[('m_2',.2,2.5)]),('kyojin',.2,2.5,[]),('ryuu',0,2.6,[('m_3',.3,2.5)]),('miyako',0,3.3,[]),('totsu',0,1.75,[]),('ochi',.3,2.0,[]),('KURO',0,1.3,[]),('hajiki',.75,3.85,[])]
Z=4.0;tot=sum(t[2] for t in T)+Z
inp=[];fc=[];lab=[];n=0
for k,(d,ss,L,cs) in enumerate(T):
    if d=='KURO': inp+=['-f','lavfi','-t',str(L),'-i',f'color=black:s={W}x{H}:r=30'];fc.append(f'[{n}:v]format=yuv420p,setsar=1[b{k}]');cur=f'b{k}';n+=1
    else:
        inp+=['-framerate',str(FPS),'-start_number',str(int(ss*FPS)),'-t',str(L),'-i',f'{D}/{d}/%04d.jpg'];cr='crop=iw*0.86:ih*0.86:0:ih*0.11,' if d=='ryuu' else '';fc.append(f'[{n}:v]{cr}scale={W}:{H}:flags=lanczos,fps=30,format=yuv420p,setsar=1[b{k}]');cur=f'b{k}';n+=1
    for j,(o,a,z) in enumerate(cs):
        inp+=['-loop','1','-framerate','30','-t',str(L),'-i',f'ov/{o}.png'];fc.append(f'[{n}:v]scale={W}:{H},format=rgba,fade=in:st={a}:d=0.8:alpha=1,fade=out:st={z-.5}:d=0.5:alpha=1[t{k}{j}];[{cur}][t{k}{j}]overlay=shortest=1[c{k}{j}]');cur=f'c{k}{j}';n+=1
    lab.append(cur)
inp+=['-f','lavfi','-t',str(Z),'-i',f'color=black:s={W}x{H}:r=30','-loop','1','-framerate','30','-t',str(Z),'-i','ov/m_z.png'];fc.append(f'[{n+1}:v]scale={W}:{H},format=rgba,fade=in:st=0.7:d=0.9:alpha=1[ez];[{n}:v]format=yuv420p,setsar=1[eb];[eb][ez]overlay=shortest=1[e1]');n+=2;lab.append('e1')
fc.append(''.join(f'[{x}]fps=30,setpts=PTS-STARTPTS[q{i}];' for i,x in enumerate(lab))+''.join(f'[q{i}]' for i in range(len(lab)))+f'concat=n={len(lab)}:v=1[v0];[v0]fade=in:st=0:d=0.5,fade=out:st={tot-.7}:d=0.7[v]')
# 音
def dec(f,ss=0,t=None): 
    r=sp.run(['ffmpeg','-loglevel','error','-ss',str(ss),*(['-t',str(t)] if t else []),'-i',f,'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True).stdout;return np.frombuffer(r,np.float32).reshape(-1,2).copy()
IDX=json.load(open('pub/audio/index.json'))['clips'];PK={}
def clip(nm,r=1):
    c=IDX.get(nm); 
    if not c: return None
    p=c['p']
    if p not in PK:
        f=f'pub/audio/{p}.mp3'; PK[p]=dec(f) if os.path.exists(f) else None
    if PK[p] is None: return None
    s,_,d=random.choice(c['v']);x=PK[p][int(s*.024*SR):int((s*.024+d)*SR)]
    if abs(r-1)>.02: i=np.arange(0,len(x)-1,r);x=np.stack([np.interp(i,np.arange(len(x)),x[:,k]) for k in(0,1)],1).astype(np.float32)
    return x
N=int(tot*SR)+SR*3;se=np.zeros((N,2),np.float32);t0=0;ev={}
for d,ss,L,_ in T:
    ev[d]=t0
    f=f'{D}/{d}/se.json'
    if os.path.exists(f):
        for t,nm,dB,r,dist in json.load(open(f)):
            if t<ss or t>ss+L: continue
            dB=dB if isinstance(dB,(int,float)) else 0; g=dB-(11 if nm.startswith(('foley','breath')) else 6 if nm.startswith('step') else 0)-20*np.log10(max(1,(dist or 0)/9))
            if g<-30: continue
            x=clip(nm,r if isinstance(r,(int,float)) else 1)
            if x is None: continue
            i=int((t0+t-ss)*SR);x=x[:N-i];se[i:i+len(x)]+=x*10**(g/20)
    t0+=L
mu=dec('hon.mp3',34,tot);m=np.zeros((N,2),np.float32);m[:len(mu)]=mu[:N]*1.1
tt=np.arange(N)/SR;hit=ev['ochi']+1.17-.3-.0;du=np.interp(tt,[0,.8,hit-.02,hit+.05,ev['hajiki']-.1,ev['hajiki']+.45,tot-Z,tot-1.5,tot],[0,1,1,.06,.05,1.15,1.1,.8,0]);m*=du[:,None]
w=dec('kaze.mp3',0,tot);wi=np.zeros((N,2),np.float32);wi[:len(w)]=w[:N];wg=np.interp(tt,[0,1,9,10,ev['miyako'],ev['miyako']+.4,hit,hit+.1,tot-Z,tot],[.0,.9,.9,1.2,1.1,.4,.3,.5,.3,0]);wi*=wg[:,None]*.6
b=dec('pub/audio/kane.mp3',0,5);i=int((ev['KURO']+.35)*SR);se[i:i+len(b)]+=b[:N-i]*.9
mix=m+wi+se*.85;mix=np.tanh(mix*1.05)[:int(tot*SR)];mix[-int(.8*SR):]*=np.linspace(1,0,int(.8*SR))[:,None]
sp.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ac','2','-ar',str(SR),'-i','-','mix.wav'],input=mix.astype(np.float32).tobytes(),check=True)
inp+=['-i','mix.wav']
sp.run(['ffmpeg','-y','-hide_banner','-loglevel','error',*inp,'-filter_complex',';'.join(fc),'-map','[v]','-map',f'{n}:a','-t',str(tot),'-c:v','libx264','-crf','19','-preset','medium','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart',OUT],check=True);print(OUT,round(tot,1),os.path.getsize(OUT)//1024,'KB',{k:round(v,1) for k,v in ev.items()})
