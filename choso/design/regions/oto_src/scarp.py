"""段の崖を切り立たせる：等高線に沿って下側を平らに削る矩形の列"""
from layout import *
from scipy.ndimage import gaussian_filter
def rdp(P,eps):
    if len(P)<3: return P
    a,b=P[0],P[-1]; d=b-a; n=np.hypot(*d); q=np.abs(d[0]*(P[:,1]-a[1])-d[1]*(P[:,0]-a[0]))/n if n>1e-6 else np.hypot(*(P-a).T); i=int(q.argmax())
    return np.vstack([rdp(P[:i+1],eps)[:-1],rdp(P[i:],eps)]) if q[i]>eps else np.vstack([a,b])
def rings(t):
    from skimage.measure import find_contours
    f=gaussian_filter(t.h,2); out=[]
    for lv in(49,81,114.5,147):
        for c in find_contours(f,lv):
            p=np.c_[c[:,1]*ST+X0,c[:,0]*ST+Z0]
            if len(p)<120 or np.hypot(*(p[0]-p[-1]))>5: continue
            if np.hypot(p[:,0]+60,p[:,1]-60).max()>640: continue
            k=len(p)//2; q=np.vstack([rdp(p[:k+1],2.6)[:-1],rdp(p[k:],2.6)]); R=[q[0]]
            for a,b in zip(q[:-1],q[1:]):
                m=max(1,int(np.ceil(np.hypot(*(b-a))/34))); R+=[a+(b-a)*i/m for i in range(1,m+1)]
            out.append((lv,np.array(R)))
    return out
def scarps(t):
    out=[]
    for lv,p in rings(t):
        ar=.5*np.sum(p[:-1,0]*p[1:,1]-p[1:,0]*p[:-1,1])
        for a,b in zip(p[:-1],p[1:]):
            d=b-a; L=np.hypot(*d)
            if L<1: continue
            d/=L; n=np.array([d[1],-d[0]])*(1 if ar>0 else -1) # 外向き
            m=(a+b)/2
            if t.at(*(m+n*8))[0]>t.at(*(m-n*8))[0]: n=-n
            D=20; q=m+n*np.array([[14],[17],[20],[23]]); y=float(np.min(t.at(q[:,0],q[:,1]))); k=[lv-49 for _ in 'a'][0]
            y=max(y,{49:36,81:62,114.5:95,147:130}[lv]); c=m+n*D/2; an=math.atan2(-d[1],d[0]); out.append(dict(x=c[0],z=c[1],a=an,rect=[L/2+1.5,D/2],y=y,e=2))
            q=m-n*np.array([[14],[17],[20]]); y2=float(np.median(t.at(q[:,0],q[:,1]))); y2=max({49:60,81:92,114.5:128,147:156}[lv],min(y2,{49:66,81:100,114.5:135,147:158.7}[lv])); c=m-n*7.5; out.append(dict(x=c[0],z=c[1],a=an,rect=[L/2+1.0,7.0],y=y2,e=2,up=1))
    return out
