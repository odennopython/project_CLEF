"""便へ載せる物を ../bin/hama.json に書く（世界座標）。python tsumi.py"""
from hama import *; import json
HERE=os.path.dirname(os.path.abspath(__file__)); W_=lambda x,z:(round(x+CX,3),round(z+CZ,3)); SB=(3.,205.); SF=(4.,122.)
def P(m,x,z,a=0.,s=None,y=None,**k): X_,Z_=W_(x,z); return dict(m=m,x=X_,z=Z_,a=round(a,3),**({'s':s} if s else {}),**({'y':round(y,3)} if y is not None else {}),**k)
at5=lambda v:int(np.searchsorted(u,ub+v)); hd=lambda v:math.atan2(TG[at5(v),0],TG[at5(v),1])
def side(v,s,r): k=at5(v); return q[k,:2]+NR[k]*(q[k,3]/2+r)*(1 if s else -1)
B=[dict(b) for b in json.load(open(HERE+'/suna.json'))]
# 窪みの墓掘り：崩れた壁から、棺を引き出している。遊び手へ背を向ける
DV,DS=39.5,0; dx_,dz_=side(DV,DS,-.05); da=math.atan2(-NR[at5(DV)][0]*-1*(-1 if DS else 1)*-1,0) if 0 else math.atan2(*( (NR[at5(DV)]*(1 if DS else -1))*.75+TG[at5(DV)]*.66)); c1=side(41.6,0,.25); B+=[P('coffin_open',c1[0],c1[1],hd(41.6)+.25,.9),P('soil_mound',*side(37.6,0,.45),1.1,.9),P('lantern_ground',*side(41.0,0,-.75),.4)]
L1=side(41.0,0,-.75)
FO=[dict(k='resident',x=W_(dx_,dz_)[0],z=W_(dx_,dz_)[1],a=round(da,3),job=dict(k='dig',at=[round(dx_-SB[0]+math.sin(da)*.75,3),round(dz_-SB[1]+math.cos(da)*.75,3),round(da,3)]),role='砂の壁から棺を引き出す墓掘り。背中',who=dict(id='hama_hori',see='砂を掘るもの',who='墓掘り',name='〔仮〕'))]
INS=[]
for v in np.arange(1.5,uc-ub-3,4.5): k=at5(v); INS.append(dict(x=W_(*q[k,:2])[0],z=W_(*q[k,:2])[1],w=round(float(q[k,3]+7.4),2),d=5.6,a=round(hd(v),3),k='dirt'))
L_=[dict(x=W_(*L1)[0],z=W_(*L1)[1],y=round(at(H,*L1)+.45,2),c=[1,.55,.25],r=7)]
fl_=lambda x,z:(round(x-SF[0],3),round(z-SF[1],3))
def res(x,z,a,job,ax,az,role,i,see,who): X_,Z_=fl_(x,z); A_,B_=fl_(ax,az); return dict(k='resident',x=X_,z=Z_,a=a,job=dict(k=job,at=[A_,B_,a]+([1.42] if job=='net' else [])),role=role,tide='low',who=dict(id=i,see=see,who=who,name='〔仮〕'))
FF=[res(2.2,149.6,-2.45,'caulk',2.2,149.6,'子どもの丈の小舟を詰め続ける父。舟は棺になる。沖に背を向けない','hama_chichi','舟を詰めるもの','子の父'),
    res(-13.6,130.6,.35,'net',-13.6,130.6,'網を結ぶ手。遊び手の来る方を向く','hama_ami','網を結ぶもの','網の手'),
    res(6.1,112.6,3.0,'saw',6.1,112.6,'板を棺の長さに切る人夫','hama_ita','板を切るもの','棺の人夫'),
    res(10.6,99.6,1.75,'caulk',10.6,99.6,'蓋の合わせ目を詰める人夫','hama_futa','継ぎ目を詰めるもの','棺の人夫'),
    res(23.1,152.8,1.2,'saw',23.1,152.8,'自分の乗っていた船を剥がす水夫','hama_suifu','船を剥がすもの','水夫'),
    dict(k='saltstatue',a=3.1,role='参道の脇で村を向いて固まった巡礼の列。五つの内、一つだけ影の向きが違う',x=-12.1,z=-2.1,ft=1)]
ST0=W_(-18.9,236.84)
J=dict(out=[],add=dict(shima_beach=dict(build=B,foes=FO,lights=L_,inside=INS)),set=dict(shima_beach=dict(start=dict(x=ST0[0],z=ST0[1],a=round(math.atan2(TG[40,0],TG[40,1]),3),tide=1.95)),shima_flat=dict(foes=FF)))
os.makedirs(HERE+'/../bin',exist_ok=True); json.dump(J,open(HERE+'/../bin/hama.json','w'),ensure_ascii=False,indent=1); print('便',len(B),'物','墓掘り',np.round([dx_,dz_,da],2),'始まり',ST0)
