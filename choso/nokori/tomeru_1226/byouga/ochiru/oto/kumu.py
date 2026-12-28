"""本物の演奏の録音（Musopen、権利放棄）から、場面ごとの曲を切り出して継ぐ。python kumu.py 出す先のaudio [曲名…]
継ぎ目：両側の和音・音量・打点が一番似ている所を探し、0.5秒の交差で渡す。大きさの差は、ゆっくり動く音量で縮める"""
import sys,os,json,subprocess,numpy as np
from concurrent.futures import ProcessPoolExecutor as X
from scipy.ndimage import gaussian_filter1d as G
from yomu import rd
SR=48000; FR=1152; H=512
L=lambda src,segs,**o: dict(src=src,segs=segs,loop=True,**o)
O=lambda src,a,b,**o: dict(src=src,segs=[(a,b)],loop=False,**o)
K={
'title':L('suk',[(0,232)],lv=-21), 'rest':L('d959_2',[(0,158)],lv=-25,ch=1),
'boss_oldrek_p1':L('br1_1',[(0,37),(109,138),(171,268)],A=109), 'boss_oldrek_p2':L('br1_1',[(461,519),(581,667)]), 'boss_oldrek_end':O('br1_1',880,909,lv=-24),
'boss_salt_p1':L('coriolan',[(0,77),(92,148)]), 'boss_salt_p2':L('coriolan',[(129,181),(322,368),(402,448)]), 'boss_salt_end':O('coriolan',460,499,lv=-25),
'boss_ashi_yaso_p1':L('op80_1',[(0,148)]), 'boss_ashi_yaso_p2':L('op80_4',[(223,371)]), 'boss_ashi_yaso_end':O('op80_3',454,486,lv=-25),
'boss_oto_mizukagami_p1':L('pat1',[(197,228),(541,607)],A=541), 'boss_oto_mizukagami_p2':L('pat1',[(684,830)]), 'boss_oto_mizukagami_end':O('pat1',1016,1051,lv=-25),
'boss_kuro_kagura_p1':L('tragic',[(0,118)]), 'boss_kuro_kagura_p2':L('br4_4',[(368,520)]), 'boss_kuro_kagura_end':O('br4_2',643,674,lv=-25),
'boss_sake_uro_p1':L('br3_4',[(43,179)]), 'boss_sake_uro_p2':L('br3_4',[(241,409)]), 'boss_sake_uro_end':O('br3_4',552,586,lv=-25),
'boss_shimo_shigure_p1':L('scot1',[(63,130),(222,268)]), 'boss_shimo_shigure_p2':L('scot1',[(312,352),(722,798)]), 'boss_shimo_shigure_end':O('scot1',814,846,lv=-25),
'mura_haha_p1':L('aase',[(0,148)],lv=-22), 'mura_haha_p2':L('suk',[(258,342)]), 'mura_haha_end':O('aase',238,274,lv=-26),
'mura_chichi_p1':L('eroica2',[(0,140)],lv=-22), 'mura_chichi_p2':L('eroica2',[(361,399),(481,564)]), 'mura_chichi_end':O('eroica2',893,929,lv=-26),
'nushi_shima_p1':L('hebrides',[(199,247),(579,666)]), 'nushi_shio_p1':L('egmont',[(156,235),(321,394)]), 'nushi_ashi_p1':L('k421_1',[(0,117)]), 'nushi_oto_p1':L('br4_1',[(623,752)]), 'nushi_kuro_p1':L('br4_4',[(0,157)]), 'nushi_sake_p1':L('pat4',[(164,284)]), 'nushi_shimo_p1':L('tragic',[(211,345)]),
'death':O('pat4',594,619,lv=-24), 'victory':O('br4_2',0,27,lv=-21),
'shima_field':O('hebrides',0,68,lv=-24), 'shio_field':O('steppes',0,74,lv=-25), 'ashi_field':O('pat1',0,66,lv=-25), 'oto_field':O('easter',0,62,lv=-25), 'kuro_field':O('br1_4',0,60,lv=-24), 'sake_field':O('k465_1',0,96,lv=-25), 'shimo_field':O('scot1',0,60,lv=-24)}
_m={}
def feat(n):
    x=rd('src/'+n+'.mp3') if os.path.exists('src/'+n+'.mp3') else rd('src/'+n+'.m4a'); m=x.mean(1); W=4096; k=(len(m)-W)//H; S=np.empty((k,108),np.float32); f=np.fft.rfftfreq(W,1/SR); w=np.hanning(W).astype(np.float32); c=55*2**(np.arange(108)/18); B=np.exp(-.5*((np.log2(np.maximum(f,1))[None]-np.log2(c)[:,None])*18/.7)**2).astype(np.float32)
    for i in range(0,k,2000): j=np.arange(i,min(k,i+2000)); S[j]=np.log1p(np.abs(np.fft.rfft(np.stack([m[q*H:q*H+W] for q in j])*w,axis=1))@B.T)
    on=np.maximum(0,np.diff(S,axis=0,prepend=S[:1])).sum(1); return x,S,on/ (np.median(on)*3+1e-9)
def tsugi(S,on,p0,q0,rp=5.,rq=5.):  # 点p から 点q へ飛ぶ、一番似ている組
    r=SR/H; P=[i for i in range(int(max(1,(p0-rp)*r)),int(min(len(S)-2*r,(p0+rp)*r))) if on[i]>=on[max(0,i-6):i+7].max()]; Q=[i for i in range(int(max(1,(q0-rq)*r)),int((q0+rq)*r)) if on[i]>=on[max(0,i-6):i+7].max()] or [int(q0*r)]
    n=int(1.6*r); w=np.hanning(2*n)[:,None]; best=(-9,)
    U={i:(lambda z:(z-z.mean())*w)(S[max(0,i-n):i+n]) if i>=n else None for i in set(P+Q)}
    for p in P:
        a=U.get(p)
        if a is None or len(a)<2*n: continue
        for q in Q:
            b=U.get(q)
            if b is None: z=S[q:q+n]; y=S[p:p+n]; c=((z-z.mean())*(y-y.mean())).sum()/np.sqrt(((z-z.mean())**2).sum()*((y-y.mean())**2).sum()+1e-9)-.02
            elif len(b)<2*n: continue
            else: c=(a*b).sum()/np.sqrt((a*a).sum()*(b*b).sum()+1e-9)
            c+=.03*min(on[p],1.5)+.03*min(on[q],1.5)-.02*abs(S[p:p+20].mean()-S[q:q+20].mean())*4
            if c>best[0]: best=(c,p,q)
    return best[1]*H/SR,best[2]*H/SR,best[0]
XF=.5
def cut(x,a,b): a,b=int(round(a*SR)),int(round(b*SR)); y=np.zeros((b-a,2),np.float32); s=max(a,0); e=min(b,len(x)); y[s-a:e-a]=x[s:e]; return y
def make(i):
    t=K[i]; x,S,on=feat(t['src']); seg=[list(q) for q in t['segs']]; J=[]
    for k in range(len(seg)-1): p,q,c=tsugi(S,on,seg[k][1],seg[k+1][0]); seg[k][1]=p; seg[k+1][0]=q; J.append((round(p,1),round(q,1),round(c,2)))
    if t['loop']:
        A=t.get('A',seg[0][0]); s=next(k for k,q in enumerate(seg) if q[0]-6<=A<q[1]); lo=max(A,seg[s][0]) if s else A; p,q,c=tsugi(S,on,seg[-1][1]-3,lo+7,8,7.5); seg[-1][1]=p; J.append(('輪',round(p,1),round(q,1),round(c,2)))
    h=int(XF/2*SR); u=np.linspace(0,1,2*h)[:,None]; fi,fo=np.sin(u*np.pi/2),np.cos(u*np.pi/2)
    def join(y,p,q): # y の終わりが p の時、q から先を継ぐ用に、終わりの2hを交差させる
        t0=cut(x,p-XF/2,p+XF/2)*fo+cut(x,q-XF/2,q+XF/2)*fi; return np.concatenate([y[:len(y)-h],t0])
    pre=int(FR*42) if t['loop'] else FR*4; a0=seg[0][0]; y=cut(x,a0,seg[0][1]); at=[0]
    for k in range(1,len(seg)): p,q=seg[k-1][1],seg[k][0]; y=join(y,p,q); at.append((len(y)-h)/SR); y=np.concatenate([y,cut(x,q+XF/2,seg[k][1])])
    if t['loop']:
        y=join(y,p,J[-1][2]); Lp=len(y)-h; IN=at[s]+J[-1][2]-seg[s][0]; y=np.concatenate([cut(x,a0-pre/SR,a0),y[:Lp],(lambda z:z)(np.concatenate([y[Lp:],cut(x,J[-1][2]+XF/2,J[-1][2]+pre/SR+1)]))[:pre]]); n=Lp
        if a0<=0: y[:pre]=0
    else: IN=0; n=len(y); y=np.concatenate([np.zeros((pre,2),np.float32),y,np.zeros((SR//4,2),np.float32)]); g=int(.35*SR) if a0>0 else int(.02*SR); y[pre:pre+g]*=np.linspace(0,1,g)[:,None]**1.5; g=int((3 if i.endswith('field') else 1.2)*SR); y[pre+n-g:pre+n]*=np.linspace(1,0,g)[:,None]**1.5
    lv=t.get('lv',-18.5); e=np.sqrt(G((y**2).mean(1)[::480],150)+1e-10); D=20*np.log10(e+1e-6); body=D[pre//480:(pre+n)//480]; m=10*np.log10((10**(body/10)).mean()); r=.45 if t['loop'] else .35; g=np.clip((m-D)*r,-5,11); g=G(g,200); z=y*10**(np.interp(np.arange(len(y)),np.arange(len(g))*480,g)/20)[:,None].astype(np.float32)
    if t['loop']: # 継ぎ目の両側で、音量の動きも揃える
        z[pre+n-SR:pre+n]*=1
    z*=10**((lv-20*np.log10(np.sqrt((z[pre:pre+n]**2).mean())+1e-9))/20); pk=np.abs(z).max()
    if pk>.89: # 山だけを柔らかく抑える
        env=np.maximum.reduceat(np.abs(z).max(1),np.arange(0,len(z),240)); need=np.minimum(1,.86/np.maximum(env,1e-6)); from scipy.ndimage import minimum_filter1d as mf; need=G(mf(need,9),2); z*=np.interp(np.arange(len(z)),np.arange(len(need))*240+120,need)[:,None]
    ch=t.get('ch',2); kb=t.get('kb',112 if ch==2 else 80); z=(z if ch==2 else z.mean(1,keepdims=True)).astype(np.float32); o=f'{OUT}/m/{i}_a.mp3'
    subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar','48000','-ac',str(ch),'-i','-','-c:a','libmp3lame','-b:a',f'{kb}k','-reservoir','0','-write_xing','0','-id3v2_version','0','-compression_level','2','-f','mp3',o],input=np.clip(z,-1,1).tobytes(),check=True)
    b=os.path.getsize(o); d=dict(sec=round(n/SR,4),loop=t['loop'],layers=dict(a=dict(f=f'm/{i}_a.mp3',fb=kb*3,bytes=b)),pre=round(pre/SR,4))
    if IN: d['in']=round(IN,4)
    return i,d,J,round(float(pk),2)
if __name__=='__main__':
    globals()["OUT"]=sys.argv[1]; os.makedirs(OUT+'/m',exist_ok=True); W=sys.argv[2:] or list(K); T=json.load(open('music.json'))['tracks'] if os.path.exists('music.json') else {}
    with X(3) as ex:
        for i,d,J,pk in ex.map(make,W): T[i]=d; print(i,d['sec'],'輪の頭',d.get('in',0),'山',pk,J,flush=True); json.dump(dict(tracks=T),open('music.json','w'),ensure_ascii=False,separators=(',',':'))
