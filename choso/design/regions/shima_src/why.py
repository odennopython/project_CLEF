"""tools/walk_density.py の中身を借りて、不合格の場所を一つずつ名指しする（合否は変えない）"""
import sys,os,io,contextlib
T=os.path.abspath(os.path.dirname(os.path.abspath(__file__))+'/../../../tools/walk_density.py'); G={'__file__':T,'__name__':'x'}; sys.argv=[T,'--only','shima']
with contextlib.redirect_stdout(io.StringIO()):
    try: exec(compile(open(T).read(),T,'exec'),G)
    except SystemExit: pass
globals().update({k:v for k,v in G.items() if not k.startswith('__')})
c_=lambda x,z:f'({x+1150:.0f},{z-1960:.0f})'
print({k:(round(res['shima'][k],2)) for k in GATE if k in res['shima']})
S=D['shima']['sites']; by=collections.defaultdict(set); far=collections.Counter()
for i in np.where(P['r']=='shima')[0]:
    if cnt[i] and P['near'][i]: by[P['s'][i]].add(int(tid[i]) if P['row'][i] else -int(i)-1)
    elif not P['near'][i]: far[P['s'][i]]+=1
print('拠点の数えた部品(半径外)',{s['id'][6:]:(len(by[s['id']]),far[s['id']]) for s in S})
for t in(0,1):
    F_=[f for f in RM if pt[f[3]][7]=='shima']; a=np.array(F_); i,j=look(a[:,0],a[:,1],a[:,2],4,4,t,a[:,3].astype(int)); n_=uq(i,tid[j],len(a)); print('部屋',['引','満'][t],[(V[P['v'][int(q[3])]]['id'],str(P['m'][int(q[3])]),int(k)) for q,k in zip(a,n_) if k<3])
import itertools
bad=[];mv=[i for i,v in enumerate(V) if v['r']=='shima' and V[i]['ok']]
for i,j in cKDTree([(V[i]['x'],V[i]['z']) for i in mv]).query_pairs(25):
    A_,B_=V[mv[i]],V[mv[j]]; a,b=[collections.Counter(P['f'][q] for q in v['ok']) for v in(A_,B_)]; cs=sum(a[f]*b[f] for f in a)/math.sqrt(sum(v*v for v in a.values())*sum(v*v for v in b.values())); top=[max(v['ok'],key=lambda q:P['top'][q]-P['y'][q]) for v in(A_,B_)]; h_=[P['top'][q]-P['y'][q] for q in top]
    if cs>.7: bad.append((A_['id'],B_['id'],'似',float(round(cs,2))))
    elif P['f'][top[0]]==P['f'][top[1]] and abs(h_[0]-h_[1])<.2*max(h_): bad.append((A_['id'],B_['id'],str(P['f'][top[0]]),*map(float,(round(h_[0],1),round(h_[1],1)))))
print('同じ調子',len(bad),*bad,sep='\n  ')
fi={int(famof[int(t)]):str(f) for t,f in zip(tid,P['f'])}; mo=collections.defaultdict(list)
for t in(0,1):
    L=np.vstack([q[(rid(q[:,0],q[:,1])==ALL.index('shima'))&(at(H,q[:,0],q[:,1])>at(wl[t],q[:,0],q[:,1])-.9)] for q in RP]); y=at(H,L[:,0],L[:,1]); i,j=look(L[:,0],L[:,1],y,40,60,t); u=np.unique(i.astype('i8')*10**7+tid[j])
    for (k,f_),c in collections.Counter((int(v//10**7),famof[int(v%10**7)]) for v in u).items():
        if c>6 and not ROW.match(fi[f_]): mo[fi[f_]].append((c,c_(*L[k]),'引満'[t]))
print('並びすぎ'); [print('  ',k,len(v),sorted(v,reverse=True)[:5]) for k,v in sorted(mo.items(),key=lambda q:-len(q[1]))]
for t in(0,1):
    x,z=FLD[t]; q=rid(x,z)==ALL.index('shima'); x,z=x[q],z[q]; i,j=look(x,z,at(H,x,z),20,12,t); n_=uq(i,tid[j],len(x)); print('野の空き','引満'[t],len(x),[c_(a,b) for a,b in zip(x[n_==0],z[n_==0])])
print('道ごと（悪い方の潮）')
nm=[('路',k) for k in RB]; ps=[(q['id'],pts(q)) for q in D['shima']['paths']]
for id_,X in ps+[(k,np.array(p,float)[:,:2]) for k,p in RB.items()]:
    c=np.r_[0,np.cumsum(np.hypot(*np.diff(X,axis=0).T))]; u=np.arange(0,c[-1]+1e-6,10.); q=np.c_[np.interp(u,c,X[:,0]),np.interp(u,c,X[:,1])]; q=q[rid(q[:,0],q[:,1])==ALL.index('shima')]
    if not len(q): continue
    y=at(H,q[:,0],q[:,1]); i,j=look(q[:,0],q[:,1],y,8,3,0); a=uq(i,tid[j],len(q)); i,j=look(q[:,0],q[:,1],y,20,12,0); b=uq(i,tid[j],len(q)); print('  ',id_,len(q),'8m空',round(float((a==0).mean()),2),'20m中央',float(np.median(b)),'8m空の所',[c_(*w) for w in q[a==0]],'薄い',[c_(*w)+f'={int(n_)}' for w,n_ in zip(q,b) if n_<9])
print('数えられない場面',*[(v['s']+'/'+v['id'],v['bad']) for v in V if v['r']=='shima' and v['bad']],sep='\n  ')
