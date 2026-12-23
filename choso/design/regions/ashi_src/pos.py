import numpy as np, json
from scipy.ndimage import label
from scipy.spatial import cKDTree
R='/home/user/project_CLEF/choso'
w=np.load(R+'/build/world.npz'); H2=w['h']; h=H2[::4,::4]; reg=w['reg'][::4,::4].argmax(-1); lo=w['low']; lo=np.kron(lo,np.ones((1,1)))[:641,:641]; 
np.save('h0.npy',H2); 
g=np.hypot(*np.gradient(H2,2))[::4,::4]; walk=(h>lo-.6)&(g<1.0)&(reg==1); I,J=np.nonzero(walk); P=np.c_[J*8-2560.,I*8-2560.]
rng=np.random.default_rng(4); N=192; FIX=np.array([[-2050.,500.]]); C=np.vstack([FIX,P[rng.choice(len(P),N-1,replace=False)]])
for it in range(30):
    d,k=cKDTree(C).query(P); s=np.bincount(k,minlength=N)
    for q in range(1,N):
        m=k==q
        if m.any(): C[q]=P[m][np.argmin(((P[m]-P[m].mean(0))**2).sum(1))]
    if it%7==6 and it<24: C[1+int(np.argmin(s[1:]))]=P[d.argmax()]
d,k=cKDTree(C).query(P); print(N,np.median(d).round(),np.percentile(d,95).round(),d.max().round())
o=np.lexsort((C[:,0],np.round(C[:,1]/130))); C=C[o]; np.save('C.npy',C)
rd=json.load(open(R+'/build/roads.json'))['roads']; RP=np.vstack([np.array(v)[:,:2] for v in rd.values()]); rt=cKDTree(RP)
ix=lambda x,z:(int(round((z+2560)/2)),int(round((x+2560)/2)))
for n,(x,z) in enumerate(C):
    i,j=ix(x,z); W=H2[i-8:i+9,j-8:j+9]; B=H2[max(0,i-32):i+33,max(0,j-32):j+33]
    print(n,int(x),int(z),'h%.1f'%H2[i,j],'近%.1f~%.1f'%(W.min(),W.max()),'広%.0f~%.0f 沈%d%%'%(B.min(),B.max(),(B<1.4).mean()*100),'道%d'%rt.query([x,z])[0])
from PIL import Image,ImageDraw
im=Image.open('../ashi_map.png'); im=im.resize((im.width*2,im.height*2)); dr=ImageDraw.Draw(im)
for n,(x,z) in enumerate(C): u,v=(x+2560),(z+1400); dr.ellipse([u-4,v-4,u+4,v+4],fill=(255,255,255)); dr.text((u+5,v-6),str(n),fill=(255,255,0),font_size=22)
im.crop((160,120,1760,1560)).save('p1.png'); im.crop((160,1400,1760,2960)).save('p2.png')
