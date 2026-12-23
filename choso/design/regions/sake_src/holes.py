"""holes.py 地方 box：空の所を出す（walk_density と同じ数え方を取り込んで、点を全部出す）"""
import sys,re
t=open('/home/user/project_CLEF/choso/tools/walk_density.py').read()
a=t.index('ANY=False\nfor r in ONLY:'); t=t[:a]+'''
r=ONLY[0]
for T_ in(0,1):
    q=np.vstack(RP); m=inbox(q[:,0],q[:,1])&(at(H,q[:,0],q[:,1])>at(wl[T_],q[:,0],q[:,1])-.9)&(rid(q[:,0],q[:,1])==ALL.index(r)); q=q[m]; y=at(H,q[:,0],q[:,1]); i,j=look(q[:,0],q[:,1],y,8,3,T_); n=uq(i,tid[j],len(q)); i2,j2=look(q[:,0],q[:,1],y,20,12,T_); n2=uq(i2,tid[j2],len(q)); print('引満'[T_],'道 点',len(q),'8m空',[(round(a),round(b),round(float(c))) for (a,b),c,k in zip(q,y,n) if k==0]); print('  20mで少ない',[(round(a),round(b),int(k)) for (a,b),k in zip(q,n2) if k<9])
    x,z=FLD[T_]; q=rid(x,z)==ALL.index(r); x,z=x[q],z[q]; i,j=look(x,z,at(H,x,z),20,12,T_); n=uq(i,tid[j],len(x)); print('  野 空',[(round(float(a)),round(float(b))) for a,b,k in zip(x,z,n) if k==0])
    for nm,S_,R,up,mn in(('上の階',FL,8,3,1),('屋内',RM,4,4,3)):
        S_=[f for f in S_ if pt[f[3]][7]==r and inbox(f[0],f[1])[0]]; a=np.array(S_); i,j=look(a[:,0],a[:,1],a[:,2],R,up,T_,a[:,3].astype(int)); u=uq(i,tid[j],len(a)); print('  ',nm,len(a),sorted({(V[pt[f[3]][9]]['id'],pt[f[3]][5],round(f[2]-float(at(H,f[0],f[1])[0]),1),int(k)) for f,k in zip(S_,u) if k<mn}))
Q=np.vstack(RP); Q=Q[inbox(Q[:,0],Q[:,1])]; c=collections.Counter(); mx=collections.defaultdict(int); wh=collections.defaultdict(list)
for T_ in(0,1):
    i,j=look(Q[:,0],Q[:,1],at(H,Q[:,0],Q[:,1]),40,60,T_); u=np.unique(i.astype('i8')*10**7+tid[j]); ii=u//10**7; ff=np.array([famof[int(v)] for v in u%10**7])
    for a in range(len(Q)):
        k=collections.Counter(mi[f] for f in ff[ii==a] if not ROW.match(fam(mi[f])))
        for f,n_ in k.items():
            mx[f]=max(mx[f],n_)
            if n_>6: c[str(f)]+=1; wh[str(f)].append((round(Q[a][0]),round(Q[a][1])))
for f in list(wh)[:6]: print(f,wh[f][:10])
print('並びすぎ（点の数・最大の数）',[(f,n_,mx[f]) for f,n_ in c.most_common(20)],'全',len(Q)); print('種類ごと最大',dict(sorted(((str(k),v) for k,v in mx.items()),key=lambda q:-q[1])))
'''
exec(compile(t,'h','exec'))
