"""石段を横切って立っていた土留め・低い塀を、段の所だけ段の高さまで下げる（形と当たり）。 python dodome.py → nk1/kit/*.bin・col.json"""
s=open('/tmp/claude-0/s/678062605581/scratchpad/tomo/saka/old/soba.py').read();import sys,os
H0='/tmp/claude-0/s/678062605581/scratchpad/tomo/saka';G0='/home/user/project_CLEF/choso/game';s=s[:s.index("OUT={};tot=0")].replace("os.path.dirname(os.path.abspath(__file__))",'H0');sys.argv=['x',G0];exec(s)
import uki_yuka
RC=[]
for q in np.flatnonzero((x>B[0])&(x<B[2])&(z>B[1])&(z<B[3])):
    n=kn[r['k'][q]]
    if not n.startswith('v_dan_'): continue
    Q,C,k,ar=mesh(n);qq=r['q'][q].astype(float);P=Q@Ro.from_quat(qq/np.linalg.norm(qq)).as_matrix().T*(r['s'][q]/8192)+[x[q],y[q],z[q]];so_=np.argsort(C,kind='stable');P=P[so_];cut=np.searchsorted(C[so_],np.arange(k+1))
    for c in range(k):
        p=P[cut[c]:cut[c+1]]
        if len(p)<12 or np.ptp(p,0).max()<.5 or np.ptp(p[:,1])<.1: continue
        ce=p.mean(0)[[0,2]];h=p[:,[0,2]]-ce;w_,v_=np.linalg.eigh(h.T@h);L_=v_[:,1];D_=v_[:,0];a=h@L_;b_=h@D_;RC.append((ce,L_,D_,a.min(),a.max(),b_.min(),b_.max(),float(p[:,1].max()),n))
def dan(X,Z,m):
    """その点を覆う段の、いちばん低い上面（無ければ inf）と石段の名"""
    o=(1e9,'')
    for c,L_,D_,a0,a1,b0,b1,t_,n in RC:
        d=np.array([X,Z])-c
        if abs(d[0])>2.5 or abs(d[1])>2.5: continue
        u=d@L_;v=d@D_
        if a0-m<=u<=a1+m and b0-m<=v<=b1+m: o=min(o,(t_,n))
    return o
NM=['v_dodome_00','v_dodome_02','v_dodome_03','v_dodome_05','v_dodome_09'];buf={};CO={};os.makedirs(H0+'/nk1/kit',exist_ok=True)
for n in NM:
    e=K[n];f=e['f'];qi=np.flatnonzero(r['k']==kn.index(n));assert len(qi)==1;q=int(qi[0]);qq=r['q'][q].astype(float);qq/=np.linalg.norm(qq);R_=Ro.from_quat(qq).as_matrix();sc=r['s'][q]/8192;o=np.array([x[q],y[q],z[q]]);src=H0+'/nk0/'+f;b=buf.setdefault(f,bytearray(open(src if os.path.exists(src) else G0+'/assets/'+f,'rb').read()))
    P=np.frombuffer(bytes(b[e['o']:e['o']+e['v']*12]),'<f4').reshape(-1,3).copy();W=P@R_.T*sc+o;c=0;mx=0
    for i in range(len(W)):
        t_,_=dan(W[i,0],W[i,2],.10)
        if W[i,1]>t_-.10 and W[i,1]<t_+2.2: mx=max(mx,W[i,1]-t_);W[i,1]=t_-.10;c+=1
    P=((W-o)/sc)@R_;b[e['o']:e['o']+e['v']*12]=P.astype('<f4').tobytes()
    ang=float(Ro.from_matrix(R_).as_euler('yxz')[0]);new=[];ch=0
    for co in IX['kit'][n]['col']:
        if 'w' not in co: new.append(co);continue
        a=co.get('a',0);ca,sa=np.cos(a),np.sin(a);m=max(1,int(np.ceil(co['w']/.2)));pc=[]
        for j in range(m):
            u=-co['w']+(2*j+1)*co['w']/m;t_=1e9
            for v in(-co['l'],0,co['l']):
                for du in(-co['w']/m*.9,0,co['w']/m*.9):
                    lx=co['x']+(u+du)*ca+v*sa;lz=co['z']-(u+du)*sa+v*ca;w_=R_@np.array([lx,0,lz])*sc+o;t_=min(t_,dan(w_[0],w_[2],.32)[0])      # 体の半径の分も空ける
            top=(co['h']+0)*sc+o[1];h_=co['h']
            if t_<1e8 and top>t_-.35 and top<t_+2.4: h_=round((t_-.35-o[1])/sc,3);ch+=1
            if h_>co.get('b',-9)+.05: pc.append([u,co['w']/m,h_])
        k_=[]
        for u,w,h_ in pc:
            if k_ and abs(k_[-1][2]-h_)<1e-6 and abs(k_[-1][0]+k_[-1][1]-(u-w))<1e-4: a0=k_[-1][0]-k_[-1][1];a1=u+w;k_[-1]=[(a0+a1)/2,(a1-a0)/2,h_]
            else: k_.append([u,w,h_])
        for u,w,h_ in k_: new.append({**co,'x':round(co['x']+u*ca,3),'z':round(co['z']-u*sa,3),'w':round(w,3),'h':h_})
    CO[n]=new;print(n,'頂点',e['v'],'下げた',c,'最も高く出ていた',round(mx,2),'当たり',len(IX['kit'][n]['col']),'→',len(new),'下げた片',ch,IX['kit'][n]['col'][0],IX['kit'][n].get('plat'))
for f,b in buf.items(): open(H0+'/nk1/'+f,'wb').write(b)
json.dump(CO,open(H0+'/col.json','w'))
