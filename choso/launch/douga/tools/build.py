import subprocess as sp,os,glob
S='/tmp/claude-0/s/447169378063/scratchpad/';os.chdir(S)
# 場面, 頭を捨てる秒, 長さ, 文字(板,出る,消える)
T=[('d_mori',.6,4.8,('a',.5,3.6)),('c_kabe',0,2.1,('c',.15,2.0)),('i_shio',0,2.4,('d',.15,2.2)),('g_toudai',0,2.4,None),('a_yama',.6,2.2,None),('e_miyako',0,1.1,None),('f_yuki',0,1.9,('f',.1,1.85)),('h_owari',.4,5.0,('h',1.7,4.7))]
def build(m,out):
    W,H=(1280,720) if m=='h' else (1080,1920); inp=[];fc=[];n=0;lab=[]
    for k,(d,ss,L,c) in enumerate(T):
        inp+=['-framerate','30','-start_number',str(int(ss*30)),'-t',str(L),'-i',f'hd/f_{d}/%04d.jpg'];v=n;n+=1
        g='unsharp=5:5:.35' if m=='h' else 'crop=576:720:290:0,scale=1080:1350:flags=lanczos,unsharp=5:5:.35,pad=1080:1920:0:285:color=0x0b0e10'
        fc.append(f'[{v}:v]{g},format=yuv420p,setsar=1[b{k}]');cur=f'b{k}'
        if m=='v': inp+=['-loop','1','-t',str(L),'-i','ov/v_logo.png'];fc.append(f'[{cur}][{n}:v]overlay=shortest=1[l{k}]');cur=f'l{k}';n+=1
        if c:
            o,a,z=c;inp+=['-loop','1','-framerate','30','-t',str(L),'-i',f'ov/{m}_{o}.png'];fc.append(f'[{n}:v]format=rgba,fade=in:st={a}:d=0.25:alpha=1,fade=out:st={z-.25}:d=0.25:alpha=1[t{k}];[{cur}][t{k}]overlay=shortest=1[c{k}]');cur=f'c{k}';n+=1
        lab.append(cur)
    last=sorted(glob.glob('hd/f_h_owari/*.jpg'))[-1];E=3.0
    inp+=['-loop','1','-framerate','30','-t',str(E),'-i',last];g='scale=1280:720' if m=='h' else 'crop=576:720:290:0,scale=1080:1350,pad=1080:1920:0:285:color=0x0b0e10'
    fc.append(f'[{n}:v]{g},gblur=sigma=30,eq=brightness=-.22:saturation=.8,format=yuv420p,setsar=1[e0]');n+=1
    inp+=['-loop','1','-framerate','30','-t',str(E),'-i',f'ov/{m}_z.png'];fc.append(f'[{n}:v]format=rgba,fade=in:st=0.1:d=0.5:alpha=1[ez];[e0][ez]overlay=shortest=1[e1]');n+=1;lab.append('e1')
    tot=sum(t[2] for t in T)+E
    fc.append(''.join(f'[{x}]fps=30,setpts=PTS-STARTPTS[s{i}];' for i,x in enumerate(lab))+''.join(f'[s{i}]' for i in range(len(lab)))+f'concat=n={len(lab)}:v=1[v0];[v0]fade=out:st={tot-.5}:d=0.5[v]')
    inp+=['-ss','45','-t',str(tot),'-i','hon.mp3','-stream_loop','-1','-i','kaze.mp3']
    fc.append(f'[{n}:a]afade=in:d=0.4,volume=1.5dB[m];[{n+1}:a]atrim=0:{tot},volume=-13dB[w];[m][w]amix=2:normalize=0,alimiter=limit=.89,afade=out:st={tot-1.6}:d=1.6[a]')
    sp.run(['ffmpeg','-y','-hide_banner','-loglevel','error',*inp,'-filter_complex',';'.join(fc),'-map','[v]','-map','[a]','-t',str(tot),'-c:v','libx264','-crf','18','-preset','medium','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart',out],check=True);print(out,tot,os.path.getsize(out)//1024,'KB')
import sys
for m in sys.argv[1:] or ['h','v']: build(m,f'drovvn_{"yoko" if m=="h" else "tate"}.mp4')
