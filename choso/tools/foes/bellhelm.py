"""割れた小鐘を伏せた兜（堰板持ちがかぶる）"""
from parts import *
ST=dict(pad=.0150,roll=.0040,etch=[.0095],lames=4,seed=501,big=1.22,globe=.030,wide=1.05,rope=520,hoops=5,tass=.205,wing=.062,flute=0)
def bell_helm(K,st):
    hd={'head':1.}; sd=st['seed']+900; zc=V(0,0,.010)
    pr=[(.143,1.592),(.138,1.602),(.1235,1.627),(.1135,1.662),(.1085,1.720),(.1065,1.780),(.1015,1.828),(.087,1.866),(.060,1.892),(.026,1.904),(.004,1.906)]
    el=lambda a:.0085*g(a/D2,7)                                                    # 前の稜
    slit=lambda a,y:(np.abs(y-1.752-.010*np.cos(a*2))<.0068)&(np.abs(a/D2)<48)&(np.abs(a/D2)>4)
    def msk(u,v): 
        a=((u*2-1)*180)*D2; y=np.interp(v,vs,ys); m=slit(a,y)
        for i in range(4):
            for j in range(2): m|=((np.abs(np.abs(a/D2)-13-7*i)/1.35)**4+(np.abs(y-1.695+.020*j)/.0066)**4)<1
        return m
    p=np.array(pr); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; L/=L[-1]; vs,ys=L,p[:,1]
    def dp(u,v,S,T_,X):
        a=np.arctan2(X[...,0],X[...,2]-.010); y=X[...,1]; h=dents(sd,.0009,12,seedn=16)(u,v,S,T_,X)
        for y0,k,w_ in((1.612,.0030,.0035),(1.622,.0022,.0025),(1.846,.0024,.0028)): h=h+k*g(y-y0,w_)
        h=h+.0045*ss(.0165,.0125,np.abs(y-1.752-.010*np.cos(a*2)))*ss(54,50,np.abs(a/D2))                 # 目の隙間を囲む補強
        for q in(60,180,-60): h=h+.0032*ss(.011,.0085,np.abs(((a/D2-q+180)%360-180))*D2*.108)*ss(1.632,1.64,y)*ss(1.885,1.87,y)   # 縦の帯
        return h-.006*msk(u,v)
    d=lathe(K,'helm','steel',pr,zc,hd,nu=31,nv=15,ov=1.13,mod=lambda a,v,r,y:r+el(a)*ss(1.60,1.64,y)*ss(1.90,1.85,y),roll=dict(v0=st['roll']*1.15),disp=dp,mask=(msk,'dark'),rope=0,t=.0024,dens=1.7,res=.0010)
    def riv(az,y): 
        u=(az/360+.5)%1; v=np.interp(y,ys,vs); q,n=surf(d,np.array(u),np.array(v),.0035); bump_add(d,*dome(q,n,.0042,.0028,flat=.3),'brass')
