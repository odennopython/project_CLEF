import glob
F={f:open(f).read() for f in glob.glob('b*/*.txt')}
def vig(site,vid):
    for f,t in F.items():
        i=t.find('@ ashi_'+site+' ')
        if i<0: continue
        j=t.index('\nV '+vid+' ',i)+1; k=t.index('\n ',j)+2; e=t.index('\n',k); return f,j,k,e
    raise KeyError((site,vid))
def sub(site,vid,fn,head=None):
    f,j,k,e=vig(site,vid); t=F[f]; P=[p.strip() for p in t[k:e].split(';')]; P=fn(P); h=t[j:k-2]
    if head:
        n=head(h); assert n!=h,(site,vid,h); h=n
    F[f]=t[:j]+h+'\n '+'; '.join(p for p in P if p)+t[e:]
def drop(site,vid,m,n=1,idx=0):
    def g(P):
        I=[i for i,p in enumerate(P) if p.split()[0]==m]; assert len(I)>=idx+n,(site,vid); return [p for i,p in enumerate(P) if i not in I[idx:idx+n]]
    sub(site,vid,g)
def add(site,vid,*q): sub(site,vid,lambda P:P+list(q))
def rep(site,vid,a,b):
    def g(P): 
        assert a in P,(site,vid,a,P); return [b if p==a else p for p in P]
    sub(site,vid,g)
def head(site,vid,a,b): sub(site,vid,lambda P:P,lambda h:h.replace(a,b))
def new(site,t):
    for f in F:
        i=F[f].find('@ ashi_'+site+' ')
        if i<0: continue
        j=F[f].index('\nF ',i); g=F[f].find('\nG ',i,j); j=g if g>0 else j; F[f]=F[f][:j]+'\n'+t.strip('\n')+F[f][j:]
def save():
    for f,t in F.items(): open(f,'w').write(t)
