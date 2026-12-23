"""見上げる物の一覧：置く候補の地面の高さと、道のどこから見えるかを今の世界の地形（2m）で測る。 python miage.py → miage.json"""
import numpy as np, json, math, os
from scipy.ndimage import map_coordinates
R='/home/user/project_CLEF/choso'; W=np.load(R+'/build/world.npz')['h']; g=lambda x,z:map_coordinates(W,[(np.atleast_1d(z)+2560)/2,(np.atleast_1d(x)+2560)/2],order=1)
RB=json.load(open(R+'/build/roads.json'))['roads']
# 名前, x, z, 物の高さ, 吊り下がる物は上端の高さ
T=dict(sake=[('足場の街',-1050,-735,65,91),('折れた量り',-640,-950,88,None),('大網',410,-762,95,None),('逆さの鐘楼',216,-600,48,None),('水車の梯子',304,-820,80,None),('立ち船',1672,-1036,95,None),('魚の螺旋',760,-690,62,None)],
 shimo=[('凍った満帆',220,-1860,84,None),('滝の宿',1092,-1584,110,None),('氷の滑り橋',280,-1400,58,None),('陸の竜骨',608,-1316,55,None),('継ぎ帆柱',496,-1780,104,None),('息の角',-1150,-1450,70,None),('星の皿',-816,-1844,72,None)])
def los(p,e):
    d=math.hypot(p[0]-e[0],p[2]-e[2]); u=np.linspace(0,1,max(3,int(d/4)))[1:-1]; q=g(e[0]+(p[0]-e[0])*u,e[2]+(p[2]-e[2])*u); r=e[1]+(p[1]-e[1])*u; k=(u*d<max(0,d-25))&(u*d>4); return not (q[k]>r[k]).any()
if __name__=='__main__':
    out={}
    for reg,L in T.items():
        S=[s for s in json.load(open(f'{R}/design/regions/{reg}.json'))['sites'] if s.get('kind') in('bell','dungeon','legacy')]
        for n,x,z,h,top in L:
            y=float(g(x,z)[0]); hi=top or y+h; pts=[(k,p[0],p[1]) for k,P in RB.items() for p in P if math.hypot(p[0]-x,p[1]-z)<1600]; vis=[]
            for k,a,b in pts:
                e=(a,float(g(a,b)[0])+1.7,b); d=math.hypot(a-x,b-z)
                if d>30 and los((x,hi-h*.33,z),e): vis.append((round(d),k,int(a),int(b),round(math.degrees(math.atan2(hi-e[1],d)))))
            bells=[s['name'] for s in S if 60<math.hypot(s['x']-x,s['z']-z)<1500 and los((x,hi-h*.33,z),(s['x'],float(g(s['x'],s['z'])[0])+1.7,s['z']))]
            vis.sort(); out[n]=dict(region=reg,x=x,z=z,ground=round(y),top=round(hi),height=h,road_seen=len(vis),road_all=len(pts),nearest=vis[:1],farthest=vis[-1:],steepest=max(vis,key=lambda v:v[4],default=None),from_sites=bells); print(n,out[n])
    json.dump(out,open(os.path.dirname(os.path.abspath(__file__))+'/miage.json','w'),ensure_ascii=False,indent=1)
