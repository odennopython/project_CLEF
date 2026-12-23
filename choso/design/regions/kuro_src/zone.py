# 迷宮ごとの歩ける範囲を 0.5m 格子で塗る（扉は閉）。部屋・主・扉の表と裏が、外からどう届くか
import json,math,sys,numpy as np
from sim import *; import fix
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components,breadth_first_order
from scipy.sparse import csr_matrix
KIT=fix.KIT
def zone(sim,s,S,openg=(),tide=None,R=None,img=None):
    R=R or min(s['r']+30,150); n=int(4*R)+1; xs=s['x']-R+np.arange(n)*.5; zs=s['z']-R+np.arange(n)*.5; X,Z=np.meshgrid(xs,zs); G=sim.at(np.c_[X.ravel(),Z.ravel()]).reshape(n,n); gy,gx=np.gradient(G,.5); sl=np.hypot(gx,gy); w={'low':-.55,'high':2.75,None:-.55}[tide]; free=(G>w-1.3)&(sl<1.31); pt=np.full((n,n),-1e9)
    near=[t for t in S if math.hypot(t['x']-s['x'],t['z']-s['z'])<R*1.4+t['r']]
    def rc(cx,cz,r): return slice(max(0,int((cz-r-zs[0])*2)),min(n,int((cz+r-zs[0])*2)+2)),slice(max(0,int((cx-r-xs[0])*2)),min(n,int((cx+r-xs[0])*2)+2))
    C=[]
    for t in near:
        cy=sim.H(t['x'],t['z'])
        for b in t['build']:
            if b.get('tide') and tide and b['tide']!=tide: continue
            k=KIT.get(b['m'],{}); sc=b.get('s',1); x,z=t['x']+b['x'],t['z']+b['z']; y=(cy+b['y'] if 'y' in b else sim.H(x,z))-b.get('sink',0); ca,sa=math.cos(b['a']),math.sin(b['a'])
            for p in k.get('plat') or []:
                px,pz=p['x']*sc,p['z']*sc; cx,cz=x+px*ca+pz*sa,z-px*sa+pz*ca; a=b['a']+p.get('a',0); q=rc(cx,cz,(p['w']+p['l'])*sc)
                if pt[q].size==0: continue
                dx,dz=X[q]-cx,Z[q]-cz; u=dx*math.cos(a)-dz*math.sin(a); v=dx*math.sin(a)+dz*math.cos(a); m=(np.abs(u)<p['w']*sc)&(np.abs(v)<p['l']*sc); yy=y+(p['y0']+(p['y1']-p['y0'])*(v+p['l']*sc)/(2*p['l']*sc))*sc; pt[q]=np.where(m,np.maximum(pt[q],yy),pt[q])
        C+=[c for c in fix.cols(t,sim) if not(c[8] and tide and c[8]!=tide)]
    op=pt>-1e8; on=np.zeros((n,n),bool)
    for c in C:
        q=rc(c[0],c[1],c[3]+c[4]+c[5]+.6)
        if G[q].size==0: continue
        dx,dz=X[q]-c[0],Z[q]-c[1]
        if c[3]: m=np.hypot(dx,dz)<c[3]+.3
        else: m=(np.abs(dx*math.cos(c[2])-dz*math.sin(c[2]))<c[4]+.3)&(np.abs(dx*math.sin(c[2])+dz*math.cos(c[2]))<c[5]+.3)
        on[q]|=m&(c[6]>G[q]+.55)&(c[7]<G[q]+1.6); op[q]&=~(m&(c[6]>pt[q]+.55)&(c[7]<pt[q]+1.6))
    free&=~on
    for g in s['gates']:
        if g['id'] in openg: continue
        cx,cz=s['x']+g['x'],s['z']+g['z']; q=rc(cx,cz,g['w']+1); dx,dz=X[q]-cx,Z[q]-cz; m=(np.abs(dx*math.cos(g['a'])-dz*math.sin(g['a']))<g['w']/2+.35)&(np.abs(dx*math.sin(g['a'])+dz*math.cos(g['a']))<.45); free[q]&=~m; op[q]&=~(m&(np.abs(pt[q]-G[q])<2.5))
    N=n*n; I=np.arange(N).reshape(n,n); a=[];b=[]
    for A,B in((np.s_[:,:-1],np.s_[:,1:]),(np.s_[:-1],np.s_[1:])):
        for P,Q in((A,B),(B,A)):
            m=free[P]&free[Q]; a.append(I[P][m]);b.append(I[Q][m]); m=op[P]&op[Q]&(np.abs(pt[P]-pt[Q])<.55); a.append(I[P][m]+N);b.append(I[Q][m]+N)
            d=pt[P]-G[Q]; m=op[P]&free[Q]&(d>-.7); a.append(I[P][m]+N);b.append(I[Q][m]); m=op[P]&free[Q]&(np.abs(d)<.7); a.append(I[Q][m]);b.append(I[P][m]+N)
    a=np.concatenate(a);b=np.concatenate(b); e=np.zeros((n,n),bool); e[0]=e[-1]=e[:,0]=e[:,-1]=True; sd=I[e&free]; a=np.r_[a,np.full(len(sd),2*N)];b=np.r_[b,sd]; M=csr_matrix((np.ones(len(a),'i1'),(a,b)),shape=(2*N+1,2*N+1)); r=np.zeros(2*N+1,bool); r[breadth_first_order(M,2*N,return_predecessors=False)]=True; rf=r[:N].reshape(n,n); rp=r[N:2*N].reshape(n,n); got=rf|rp
    def ok(x,z,rad=1.5): i,j=int((z-zs[0])*2+.5),int((x-xs[0])*2+.5); k=int(rad*2); return bool(got[max(0,i-k):i+k+1,max(0,j-k):j+k+1].any())
    if img=='dbg': return dict(op=op,pt=pt,rp=rp,rf=rf,G=G,free=free,xs=xs,zs=zs,C=C)
    if img:
        from PIL import Image; im=np.zeros((n,n,3),'u1'); im[free]=[90,60,60]; im[op]=[120,120,60]; im[rf]=[70,150,80]; im[rp]=[120,220,90]; im[on]=[40,40,60]; Image.fromarray(im).resize((n*2,n*2)).save(img)
    return ok
def report(sim,s,S,img=None):
    o=[]
    for t in('low','high'):
        ok=zone(sim,s,S,tide=t,img=img and f'{img}_{t}.png'); row=[]
        for q in s.get('spaces',[]): row.append(q['id']+('○' if ok(s['x']+q['x'],s['z']+q['z'],3) else '×'))
        for f in s['foes']:
            if f['k'].startswith('boss'): row.append('主'+('○' if ok(s['x']+f['x'],s['z']+f['z'],3) else '×'))
        for g in s['gates']:
            x,z=s['x']+g['x'],s['z']+g['z']; fr=ok(x+1.8*math.sin(g['a']),z+1.8*math.cos(g['a']),.8); bk=ok(x-1.8*math.sin(g['a']),z-1.8*math.cos(g['a']),.8); row.append(g['id'][-2:]+'表'+'×○'[fr]+'裏'+'×○'[bk]+('鍵' if g['open'][:3]=='key' else ''))
        for i in s['items']:
            if i['kind']=='key': row.append('鍵'+('○' if ok(s['x']+i['x'],s['z']+i['z'],2) else '×'))
        o.append(t+' '+' '.join(row))
    return o
if __name__=='__main__':
    sim=Sim('k.npz'); S=json.load(open(fix.c.ROOT+'/design/regions/kuro.json'))['sites']
    for s in S:
        if s['kind'] in('legacy','dungeon') and (len(sys.argv)<2 or s['id'][5:] in sys.argv[1:]): print(s['id'][5:],*report(sim,s,S,img='z_'+s['id'][5:]),sep='\n  ')
