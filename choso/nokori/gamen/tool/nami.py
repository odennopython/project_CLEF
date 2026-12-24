# 潮の面：横につながる波の縁。下は暗い水、縁に光の線と、泡の粒
import numpy as np,sys
from PIL import Image
out=sys.argv[1]; N,H,S=768,96,2; x=np.arange(N*S)/(N*S)*2*np.pi; r=np.random.default_rng(3)
w=lambda ks,sd:sum(np.sin(k*x+p)*a for k,p,a in zip(ks,np.random.default_rng(sd).uniform(0,6.28,len(ks)),[1/k**.55 for k in ks]))
h=w([1,2,3,5],2); h=(h-h.min())/(h.max()-h.min()); h2=w([2,3,7,11],5); h2=(h2-h2.min())/(h2.max()-h2.min()); y=np.mgrid[0:H*S,0:N*S][0]/S
top=26+h*17+h2*5; back=12+np.roll(h2,300)*15+np.roll(h,N)*9; d=y-top[None,:]; b=y-back[None,:]; sm=lambda t:np.clip(t,0,1)
A=np.zeros((H*S,N*S)); C=np.zeros((H*S,N*S,3))
def over(a,c):
    global A,C
    n=a+A*(1-a); C[:]=(np.array(c)*a[...,None]+C*(A*(1-a))[...,None])/np.maximum(n,1e-5)[...,None]; A=n
over(sm(b/2)*.50,[20,38,42]); over(np.exp(-((b-1.2)/1.1)**2)*.35*(.4+.6*np.roll(h,200)[None,:]),[150,190,192])
over(sm(d/1.6)*np.clip(.80+d/140,0,.97),[11,20,23]); th=(.5+1.5*np.roll(h2,77)); m1=w([1,2,3],11); m1=np.clip((m1-np.percentile(m1,28))/(np.percentile(m1,80)-np.percentile(m1,28)),0,1)**1.3; m2=w([5,9,14],12); m2=(m2-m2.min())/(m2.max()-m2.min()); th=.25+3.1*(m1*(.35+.65*m2))**1.6   # 光る線：所々で太り、所々で消える
over(np.exp(-(np.maximum(d-.8,-(d-.8)*2.4)/th[None,:]/1.3)**2)*(m1*(.35+.65*m2))[None,:],[226,238,232])
for _ in range(420):
    i=int(r.uniform(0,N*S));
    if r.uniform()>m1[i]*m2[i]*1.1: continue
    yy=(top[i]+2+abs(r.normal())*7)*S; s=r.uniform(.35,1.05)*S; X=np.arange(-5,6); 
    for dx in X:
        for dy in X:
            q=int(yy+dy)
            if dx*dx+dy*dy*2<=s*s and 0<=q<H*S: j=(i+dx)%(N*S); a=.5*r.uniform(.4,1); C[q,j]=C[q,j]*(1-a)+np.array([214,228,222])*a
P=np.dstack([C*A[...,None],A]).reshape(H,S,N,S,4).mean((1,3)); a=P[...,3]; Image.fromarray(np.dstack([P[...,:3]/np.maximum(a,1e-4)[...,None],a*255]).clip(0,255).astype('uint8'),'RGBA').save(out+'/nami.webp',quality=72,alpha_quality=85,method=6)
import os,json; D=json.load(open('tool/daiji.json'))
for k,c in (('dekibotsu','#c9d9d6'),('chinkon','#efe8d8')):
    for n,p in (('',D[k][0]),('_t',D[k][1])): open(f'{out}/{k}{n}.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2120 1000" width="2120" height="1000"><path fill="{c}" d="{p}"/></svg>')
print({f:os.path.getsize(out+'/'+f) for f in os.listdir(out)})
