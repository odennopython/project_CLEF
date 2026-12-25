"""石段の端の下を、部品でなく地面で支える。段の底より地面が低い所の升（0.5m）を、段の底の 5cm 下まで上げる。 python jimen.py → jimen.json（世界の升と高さ）
上げるのは 5m まで。それより深い所（崖に張り出した段）は、壁から持ち出した石のままにする"""
import sys,json,numpy as np
H0='/tmp/claude-0/s/678062605581/scratchpad/tomo/saka';s=open(H0+'/soba_v1.py').read();s=s[:s.index("sys.path.insert(0,H0+'/../shiomon/kit')")].replace("os.path.dirname(os.path.abspath(__file__))",'H0');sys.argv=['x','/home/user/project_CLEF/choso/game'];exec(s)
F_=[(np.array(ce)[[0,2]],L_,D_,e,lb,bot,n) for na,n,BL,o,q in ZEN for ce,L_,D_,e,lb,bot,gy in BL];FK=[];up={};fukai=0
# すでに土留めの石積み（v_dodome_*・v_hei_*・家の壁）が前に立っている所は、上げない
KP=[]
for q in np.flatnonzero((x>-1192)&(x<-1108)&(z>1928)&(z<2030)):
    n=kn[r['k'][q]]
    if n.startswith(('v_dodome','v_hei','v_hitsugi','v_chichi','v_gonin','v_kagi','v_kaji','v_azukari','v_nuu','v_wakamono','v_gyofu','v_ami','v_funa','v_ibushi','v_hosu')) and n in K and 'yane' not in n:
        Q,C,k,ar=mesh(n);qq=r['q'][q].astype(float);KP.append(Q@Ro.from_quat(qq/np.linalg.norm(qq)).as_matrix().T*(r['s'][q]/8192)+[x[q],y[q],z[q]])
KP=np.concatenate(KP);KT=cKDTree(KP[:,[0,2]]);n0=len(F_);F2=[]
for v_ in F_:
    c,L_,D_,e,lb,bot,n=v_;m_=c+L_*e+D_*(lb[0]+lb[1])/2;g=float(gr(m_[:1]+L_[:1]*.14,m_[1:]+L_[1:]*.14)[0]);i_=KT.query_ball_point(c+L_*(e*.6+.1),.55);p_=KP[i_] if i_ else np.zeros((0,3));d_=p_[:,[0,2]]-c;w_=(d_@L_>-.1)&(d_@L_<e+.45)&(np.abs(d_@D_-(lb[0]+lb[1])/2)<(lb[1]-lb[0])/2+.05);yy=p_[w_,1];b_=np.arange(g+.1,bot-.1,.2)
    if len(b_) and np.mean([((yy>=u)&(yy<u+.2)).any() for u in b_])>=.65: continue
    F2.append(v_)
print('支えの要る端',n0,'うち前に石積みが在る',n0-len(F2));F_=F2
n1=len(F_)      # 段の石そのものの下（真ん中に穴が在ると、見えている段を足が突き抜ける）
for q in np.flatnonzero((x>B[0])&(x<B[2])&(z>B[1])&(z<B[3])):
    n=kn[r['k'][q]]
    if not n.startswith('v_dan_'): continue
    Q,C,k,ar=mesh(n);qq=r['q'][q].astype(float);P=Q@Ro.from_quat(qq/np.linalg.norm(qq)).as_matrix().T*(r['s'][q]/8192)+[x[q],y[q],z[q]];so_=np.argsort(C,kind='stable');P=P[so_];C_=C[so_];cut=np.searchsorted(C_,np.arange(k+1))
    for c in range(k):
        p=P[cut[c]:cut[c+1]]
        if len(p)<12 or np.ptp(p,0).max()<.5 or np.ptp(p[:,1])<.1: continue
        ce=p.mean(0);h=p[:,[0,2]]-ce[[0,2]];w_,v_=np.linalg.eigh(h.T@h);L_=v_[:,1];D_=v_[:,0];a=h@L_;b_=h@D_;m=(a.min()+a.max())/2;F_.append((ce[[0,2]]+L_*m,L_,D_,(a.max()-a.min())/2-.42+.02,(b_.min(),b_.max()),np.quantile(p[:,1],.04),n))
print('段の石',len(F_)-n1)
xs2=np.arange(-1192,-1107.9,.5);zs2=np.arange(1928,2030.1,.5)
for X in xs2:
    for Z in zs2:
        p=np.array([X,Z]);w=[]
        for iF,(c,L_,D_,e,lb,bot,n) in enumerate(F_):
            d=p-c
            if abs(d[0])>1.6 or abs(d[1])>1.6: continue
            t=d@D_;l=d@L_
            if (lb[0]-.3<=t<=lb[1]+.3 if iF<n1 else lb[0]-.12<=t<=lb[1]+.12) and (-.1<=l<e+.42 if iF<n1 else abs(l)<e+.42): w.append((1/(.05+max(0,abs(t-(lb[0]+lb[1])/2)-.05)+max(0,l-e)*.5),bot-.05,n))
        if not w: continue
        W_=np.array([v[0] for v in w]);y1=float((W_*[v[1] for v in w]).sum()/W_.sum());g=float(gr(np.array([X]),np.array([Z]))[0])
        if y1-g>5: fukai+=1;FK.append((X,Z,round(y1-g,1),w[0][2]))
        elif y1-g>.1: up[(X,Z)]=(round(y1,3),round(g,3),w[0][2])
print('深い',FK);print('上げる升',len(up),'深くて残す',fukai,'上げ幅',np.percentile([a-b for a,b,_ in up.values()],[10,50,90,100]).round(2))
json.dump([[x,z,a,b,n] for (x,z),(a,b,n) in up.items()],open(H0+'/jimen.json','w'))
# 上げた地面に埋まる物：部品ごとに、前は出ていて後は埋まる表面の割合
H1=H.copy()
for (x_,z_),(a,b,_) in up.items(): H1[int(round((z_-zs[0])*2)),int(round((x_-xs[0])*2))]=a
def gr1(px,pz):
    global H
    h=H;H=H1
    try: return gr(px,pz)
    finally: H=h
KI=[]
ux=np.array([k[0] for k in up]);uz=np.array([k[1] for k in up])
for q in np.flatnonzero((x>-1192)&(x<-1108)&(z>1928)&(z<2030)):
    n=kn[r['k'][q]]
    if n not in K or np.hypot(ux-x[q],uz-z[q]).min()>K[n]['r']*r['s'][q]/8192+1 or n.startswith('v_dan_'): continue
    Q,C,k,ar=mesh(n);qq=r['q'][q].astype(float);P=Q@Ro.from_quat(qq/np.linalg.norm(qq)).as_matrix().T*(r['s'][q]/8192)+[x[q],y[q],z[q]];a=P[:,1]>gr(P[:,0],P[:,2])+.01;b=P[:,1]>gr1(P[:,0],P[:,2]);m_=(a&~b)
    if n.startswith('v_kiwa_') and m_.sum()/max(1,a.sum())>.08: KI.append([int(q),n,round(float(np.median((gr1(P[a,0],P[a,2])-gr(P[a,0],P[a,2])))),3)]);print('  上げる',KI[-1]);continue
    if m_.sum()/max(1,a.sum())>.02: print(n,int(q),'新しく埋まる',round(float(m_.sum()/a.sum()),2),P[m_].mean(0).round(1))

json.dump(KI,open(H0+'/kiwa.json','w'))
