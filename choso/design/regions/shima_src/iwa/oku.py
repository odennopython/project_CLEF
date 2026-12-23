"""区間⑧⑨の置き物 → ../bin/iwa.json（世界座標）。全部に、なぜここに在るかを書く。y は L座標の世界の高さ"""
import os,sys,json,math; import numpy as np; from scipy.ndimage import map_coordinates as mc
HERE=os.path.dirname(os.path.abspath(__file__)); TMP=os.environ.get('IWA_TMP','/tmp/claude-0/s/678062605581/scratchpad/iwa'); sys.path.insert(0,HERE); P=math.pi
import tochi as T; g=lambda x,z:float(mc(np.where(T.W>0,T.B*(1-T.W)+T.H*T.W,T.B),[[(z-T.Z0)*2],[(x-T.X0)*2]],order=1)[0])
B=[];F=[];LI=[];LT=[];IT=[];OUT=[]
def b(m,x,z,a=0.,y=None,s=1,sink=0,**k): q=dict(m=m,x=round(-1150+x,3),z=round(1960+z,3),y=round((g(x,z) if y is None else y)-sink,3),a=round(a,3)); q.update({'s':s} if s!=1 else {}); q.update(k); B.append(q)
def lf(k,x,z,**q): LI.append(dict(k=k,x=round(-1150+x,3),z=round(1960+z,3),**q))
def lt(x,z,y,r=8,c=(1,.55,.22)): LT.append(dict(x=round(-1150+x,3),z=round(1960+z,3),y=round(y,2),r=r,c=list(c)))
def it(i,kind,name,x,z,text,**q): IT.append(dict(id='iwa_'+i,kind=kind,name=name,x=round(-1150+x,3),z=round(1960+z,3),text=text,**q))
out=lambda site,m,x,z,r=1.:OUT.append(dict(site=site,m=m,x=round(-1150+x,2),z=round(1960+z,2),r=r))
# ==== ⑨ 扉：体験版の終わり。右の一枚だけが、内へ 26cm ずれている
out('shima_cathedral','wallb',6.4,-68.8,1.5); out('shima_cathedral','wall',11.6,-68.8,1.5); out('shima_mura','mura_kago',51.,-38.,3)
YD=105.2; b('iwa_waku',0,-70.6,0,YD); b('iwa_tobira_l',-4.4,-70.9,0,YD); b('iwa_tobira_r',4.4,-70.9,-.06,YD)
lt(.3,-72.6,YD+2.2,13,(1.,.80,.46)); lt(.25,-70.2,YD+.6,6,(1.,.80,.46))   # 隙間から、内の灯が細く
lf('flow',.2,-70.2,pts=[[round(-1150+x,2),round(1960+z,2)] for x,z in((.2,-70.2),(.1,-68),(.5,-65.6),(1.0,-63.4),(1.7,-61.6))],w=.7,deep=.05)
xl=lambda z:float(1.8+4.4*(z+64)/89.3)
for z,top,h in((-60.0,101.8,10.6),(-50.4,90.8,12.4),(-37.0,77.6,12.8)): lf('fall',xl(z),z,a=0,top=top,h=h,w=1.1)
lf('flow',xl(-59),-59,pts=[[round(-1150+xl(z),2),round(1960+z,2)] for z in(-59,-56,-53,-50.8)],w=1.,deep=.08); lf('flow',xl(-49),-49,pts=[[round(-1150+xl(z),2),round(1960+z,2)] for z in(-49.4,-46,-42,-37.6)],w=1.1,deep=.08)
# 扉を向いて膝をついたまま、塩になった列。扉へ近いほど、削れて小さい。戸に手を当てた先頭だけが、まだ人の形
ROW=[(20.6,-57.6,'saltman_b'),(17.8,-57.9,'saltman_c'),(16.4,-53.2,'saltman_c'),(13.6,-54.6,'saltman_c'),(11.6,-49.6,'saltman_b'),(7.4,-51.6,'saltman_c'),(11.6,-57.4,'saltman_c'),(6.4,-55.6,'saltman_b'),(11.4,-60.8,'saltman_c')]
for i,(x,z,m) in enumerate(ROW): b(m,x,z,math.atan2(0-x,-69-z)+.12*math.sin(i*2.3),s=round(1.02-.035*i,2),sink=.05+.03*i)
b('saltman_b',-1.3,-69.6,P,YD,s=1.05); b('kutsu_2',2.5,-66.6,.2,YD); b('shoe_row',5.2,-64.9,.35,YD); b('candles',3.1,-69.3,.4,YD); b('prayer_strips',-5.4,-67.2,.1,YD)
for x,z,a in((23.8,-56.2,.7),(14.6,-47.2,.2),(5.9,-49.4,-.4)): b('lantern_ground',x,z,a); lt(x,z,g(x,z)+.42,6)
for x,z,a,s in((24.9,-58.6,.5,1.),(9.6,-47.2,.62,.9)): b('rubble_wall',x,z,a,s=s,sink=.12)
b('column_fallen',20.8,-67.2,1.45,sink=.25); b('bell_split',-6.9,-62.6,.8,s=1.1,sink=.15)   # 下ろした鐘。扉の前で割れて、持ち出せなかった
for x,z,h,a in((26.8,-53.0,3.4,.5),(12.2,-43.6,3.0,.62)): y=g(x,z); b('tsue',x,z,a,y+.0,s=2.2); lf('flag',x,z,y=2.6,w=1.5,h=.8,a=.56,c=[.45,.42,.36])   # 畝の頭にだけ、まだ風がある
# ==== ⑧ 折り返しの見返し台
b('iwa_dai',8.7,6.35,0,38.80); b('kutsu_2',8.55,7.55,0,38.82); b('offering_grave',10.35,4.5,2.2); b('stick_2',7.15,6.9,.2,38.8,s=1.7); lf('flag',7.15,6.9,y=2.2,w=1.3,h=.7,a=.5,c=[.52,.48,.40]); lf('flag',10.3,9.2,y=1.2,w=.8,h=.35,a=.5,c=[.5,.46,.4])
b('lantern_ground',10.5,5.9,.3); lt(10.5,5.9,g(10.5,5.9)+.42,7)
# 段の直し跡：欠けた段に当てた石と、渡した板。登る人が、自分で直しながら登った
KS=json.load(open(HERE+'/dan.json')) if os.path.exists(HERE+'/dan.json') else []
for n,x,z,y,a in KS: b(n,x,z,a,y)
# 棚の番（敵の班の perch）。一人目は、登った者の数だけ石を積む。二人目は、昇降籠の綱を結んではほどく
b('cairn',19.55,.75,.4,s=.8,sink=.05); b('cairn',20.3,-2.0,1.4,s=.55); b('greyrock_4',18.5,-2.4,.8,s=.7)
PERCH=lambda x,z,a,job,role:F.append(dict(k='resident',x=round(-1150+x,3),z=round(1960+z,3),y=round(g(x,z),2),a=round(a,3),perch=1,job=job,role=role))
w=lambda x,z:[round(-1150+x,3),round(1960+z,3)]
PERCH(18.9,.0,-P/2,dict(k='cairn',at=w(19.55,.75)+[.7]),'棚の番 一：石を積む者。下を通る者にも、積む石を投げる')
PERCH(43.9,-26.8,P/2,dict(k='net',at=w(43.9,-26.8)+[P/2,1.42]),'棚の番 二：綱の番。昇降籠の綱を結んではほどく')
b('rope_rack',42.9,-27.6,.8); b('rope_coil',44.6,-28.0,.3); b('bedroll',43.0,-25.6,1.4)
# 昇降籠の跡。道の外の縁に立てる（前の物は、箱が道をふさいでいた）
b('iwa_kago',51.65,-38.2,.0,74.2)
# ==== 見つけて嬉しい棚
b('bedroll',11.5,4.3,.2); b('pack',12.3,5.5,.9); it('tana1','lore','数え紐',12.0,5.0,'結び目は四十一。最後の一つは、結びかけ。')
b('shrine_small',30.6,-10.7,P); b('candles',30.2,-11.4,.3); lt(30.6,-11.0,64.2,5); it('kubomi','echo','岩室の灯銭',30.9,-11.6,'残響 240',value=240)
b('hay',52.8,-41.6,.4,s=.6); b('bone_beast',52.4,-40.4,1.2,s=.5); it('su','echo','鳥の巣の銀',52.8,-41.6,'残響 380',value=380)
b('crate_open',xl(-44)+1.7,-44.6,.6); b('bell_small',xl(-44)-1.4,-42.8,.3); it('taki','lore','鐘の舌',xl(-44)+.6,-43.2,'扉の中の鐘の物。外して、ここへ隠した者が居る。')
b('kutsu',36.9,-13.6,1.); it('ue','echo','落ちなかった荷',37.4,-14.0,'残響 300',value=300)
if __name__=='__main__':
    J=dict(out=OUT,add={'shima_mura':dict(build=B,foes=F,life=LI,lights=LT,items=IT)}); f=HERE+'/../bin/iwa.json' if '--bin' in sys.argv else TMP+'/iwa.json'; json.dump(J,open(f,'w'),ensure_ascii=False,indent=0); print(len(B),'置き物',len(F),'敵',len(LI),'動く物',len(LT),'灯',len(IT),'拾い物')
