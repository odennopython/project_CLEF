import sys; sys.path.insert(0,'/home/user/project_CLEF/choso/tools/review')
import jikki as J, numpy as np
from PIL import Image
D='/tmp/claude-0/s/678062605581/scratchpad/ga/'
F={'前・2倍1.0':('mae/mura_risou.png',1.5),'前・2倍0.5':('mae/mura_hiku.png',3),'前・1.5倍0.5':('mae/mura_karui.png',4),'後・2倍1.0':('ato/mura_ato.png',1.5),'後・2倍0.85':('ato/mura_ato85.png',1.5/.85)}
A={k:J.rd(D+f) for k,(f,p) in F.items()}; print({k:a.shape for k,a in A.items()})
Yv={k:J.Y(a) for k,a in A.items()}; r=Yv['前・2倍1.0']; o=Yv['後・2倍1.0']
# 同じ瞬間の画か：粗い帯の相関と、ずれ
def same(a,b):
    x,y=J.band(a,4),J.band(b,4); return float((x*y).sum()/np.sqrt((x*x).sum()*(y*y).sum())),float(a.mean()-b.mean())
for k in Yv: print(k,'前2倍1.0との粗い相関 %.3f 明るさの差 %.1f'%same(Yv[k],r),'| 後2倍1.0との %.3f %.1f'%same(Yv[k],o))
for k,(f,p) in F.items():
    a=Yv[k]; e=[float(np.sqrt((J.band(a,i)**2).mean())) for i in range(4)]
    print(k,'帯の強さ（1〜2・2〜4・4〜8・8〜16画素）',[round(v,2) for v in e],'網点 %.2f%%'%J.amime(a,p),'色の段 %.2f%%'%J.dan(a),flush=True)
for n,ref,ks in(('前・2倍1.0 を相手に',r,['前・2倍0.5','前・1.5倍0.5','後・2倍1.0','後・2倍0.85']),('後・2倍1.0 を相手に',o,['後・2倍0.85'])):
    for k in ks: 
        z=J.hakaru(A[k],A['前・2倍1.0'] if ref is r else A['後・2倍1.0'],F[k][1]); print(n,k,{a:z[a] for a in('忠実さ','細かさ','偽の細かさ','質感の忠実さ','縁の忠実さ','縁の偽物','縁の輪')},flush=True)
c=(1050,350,420,300)
M=Image.new('RGB',(420*2*3,300*2*2))
for i,(k,(f,p)) in enumerate(F.items()): M.paste(Image.open(D+f).convert('RGB').crop((c[0],c[1],c[0]+c[2],c[1]+c[3])).resize((840,600),Image.NEAREST),(i%3*840,i//3*600))
M.save('/tmp/claude-0/s/678062605581/scratchpad/shinsa/ga1.png')
