import subprocess as sp,os,glob,sys
S='/tmp/claude-0/s/447169378063/scratchpad/';os.chdir(S);D,FPS,OUT=(sys.argv[1:]+['r2','15','sohan.mp4'])[:3]
T=[('s1',0,9.4,('n_1',6.0,9.2)),('c_climb',0,1.6,None),('d_leap',.5,2.7,None),('g_tatakai',0,2.0,None),('f_ryuu',0,2.2,None),('h_shizuku',0,2.5,None),('i_yuki',0,3.5,None)]
inp=[];fc=[];lab=[];n=0
for k,(d,ss,L,c) in enumerate(T):
    inp+=['-framerate',FPS,'-start_number',str(int(ss*int(FPS))),'-t',str(L),'-i',f'{D}/{d}/%04d.jpg'];fc.append(f'[{n}:v]scale=1280:720:flags=lanczos,fps=30,format=yuv420p,setsar=1[b{k}]');cur=f'b{k}';n+=1
    if c: inp+=['-loop','1','-framerate','30','-t',str(L),'-i',f'ov/{c[0]}.png'];fc.append(f'[{n}:v]format=rgba,fade=in:st={c[1]}:d=0.7:alpha=1,fade=out:st={c[2]-.3}:d=0.3:alpha=1[t{k}];[{cur}][t{k}]overlay=shortest=1[c{k}]');cur=f'c{k}';n+=1
    lab.append(cur)
E=3.4;inp+=['-loop','1','-framerate','30','-t',str(E),'-i',sorted(glob.glob(f'{D}/h_shizuku/*.jpg'))[-1],'-loop','1','-framerate','30','-t',str(E),'-i','ov/n_z.png']
fc.append(f'[{n}:v]scale=1280:720,gblur=sigma=26,eq=brightness=-.2:saturation=.8,format=yuv420p,setsar=1[e0];[{n+1}:v]format=rgba,fade=in:st=0.2:d=0.7:alpha=1[ez];[e0][ez]overlay=shortest=1[e1]');n+=2;lab.append('e1')
tot=sum(t[2] for t in T)+E
fc.append(''.join(f'[{x}]fps=30,setpts=PTS-STARTPTS[q{i}];' for i,x in enumerate(lab))+''.join(f'[q{i}]' for i in range(len(lab)))+f'concat=n={len(lab)}:v=1[v0];[v0]fade=out:st={tot-.6}:d=0.6[v]')
inp+=['-ss','41.5','-t',str(tot),'-i','hon.mp3','-stream_loop','-1','-i','kaze.mp3'];fc.append(f'[{n}:a]afade=in:d=1.2,volume=1.5dB[m];[{n+1}:a]atrim=0:{tot},volume=-11dB[w];[m][w]amix=2:normalize=0,alimiter=limit=0.89,afade=out:st={tot-1.8}:d=1.8[a]')
sp.run(['ffmpeg','-y','-hide_banner','-loglevel','error',*inp,'-filter_complex',';'.join(fc),'-map','[v]','-map','[a]','-t',str(tot),'-c:v','libx264','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart',OUT],check=True);print(OUT,round(tot,1),os.path.getsize(OUT)//1024,'KB')
