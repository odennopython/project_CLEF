"""物の理由の点検（docs/28 §7）。始まりの島の、船→村→聖堂の道から40m以内（草木は島の全部）。理由を一語で答えられない物を外す。
水＝流れ・潮が運んだ／土＝崖から落ちた・掘った／塩＝塩が固めた・珊瑚／日・風＝向きで決まる／人＝誰かの場面に属する。"""
import json,math,collections,numpy as np
CX,CZ=-1150,1960
ROUTE=[(-25.4,237.5),(-5,235.6),(13,231),(17,224),(14.6,217.2),(-.6,212.6),(-4.6,206.6),(1.2,197.4),(3,176),(2,150),(2,112),(-6,80),(-13.4,50),(-9.6,35.6),(-8.1,24),(0,20),(11.9,20),(12,8.8),(12.4,-6.2),(8.6,5.2),(12,-12),(43,-21),(51,-50),(26,-66),(0,-66)]
PLANT=('tree','stump_','roots_','branch_','pine_','willow','mangrove','root_arch'); WOOD=('log_','driftwood'); CORAL=('coral_',); ROCK=('greyrock','mossrock','boulder','shorerock','rock1','rock2','rock3','slab_a','rubble_small')
KEEP=[('tree_c',38.4,-72,'風：頂で、海からの風に一方へ傾いた一本。鐘楼を見る人の目印')]
FIX=('arch','wall','grave','column','roof_ruin','statue','wreck','ship_','stub','pier','boardwalk','plank_path','stakes_row','cairn','chain_','lantern_post','torch','offering_grave','reedhut','banner','anchor','giant_anchor','coffin')   # 参道・聖堂・沈んだ船・送りの場所そのもの
def dist(x,z):
    d=9e9
    for (a,b),(c,e) in zip(ROUTE,ROUTE[1:]): t=max(0,min(1,((x-a)*(c-a)+(z-b)*(e-b))/((c-a)**2+(e-b)**2))); d=min(d,math.hypot(x-a-(c-a)*t,z-b-(e-b)*t))
    return d
def teire(R,ROOT):
    H=np.load(ROOT+'/build/world.npz')['h']; at=lambda x,z:float(H[int(round((z+CZ+2560)/2)),int(round((x+CX+2560)/2))]); steep=lambda x,z,r:max(abs(at(x+i,z+j)-at(x,z))/math.hypot(i,j) for i in(-r,-r/2,0,r/2,r) for j in(-r,-r/2,0,r/2,r) if i or j)>.9
    why=collections.Counter(); out=collections.Counter(); vg=[(s['x']+v['x']-CX,s['z']+v['z']-CZ,v.get('r',6)+2,v['who']+'：'+v['what']) for s in R['sites'] for v in s.get('vignettes',[])]
    for s in R['sites']:
        if s['id']=='shima_mura': continue
        k_=[]
        for q in s['build']:
            m=q['m']; x,z=s['x']+q['x']-CX,s['z']+q['z']-CZ; w=None
            if q.get('fune') or q.get('kumi') or m.startswith(('v_','mura_')): k_.append(q); continue
            kp=[t[3] for t in KEEP if t[0]==m and math.hypot(t[1]-x,t[2]-z)<2]
            if kp: w=kp[0]
            elif m.startswith(PLANT): w=None
            elif dist(x,z)>40: k_.append(q); continue
            elif m.startswith(WOOD): w='水：流木' if at(x,z)<3.3 else ('人' if any(math.hypot(x-a,z-b)<r for a,b,r,_ in vg) else None)
            elif m.startswith(CORAL): w='塩：潮の届く所の珊瑚' if at(x,z)<2.8 else None
            elif m.startswith(ROCK): w='土：崖から落ちた' if steep(x,z,16) else ('水：流れの縁に残った' if at(x,z)<.5 else ('人' if q.get('y') is not None else None))
            elif any(math.hypot(x-a,z-b)<r for a,b,r,_ in vg): w='人'
            elif m.startswith(FIX): w='人：参道と送りの場所そのもの'
            if w: why[w.split('：')[0]]+=1; k_.append(q)
            else: out[m]+=1
        s['build']=k_
    n0=len(R['scatter']); R['scatter']=[q for q in R['scatter'] if not str(q[0]).startswith(('tree','branch_','stump_','roots_'))]
    return why,out,n0-len(R['scatter'])
if __name__=='__main__':
    import sys; R=json.load(open(sys.argv[1]+'/design/regions/shima.json')); w,o,n=teire(R,'/home/user/project_CLEF/choso'); print('残した理由',dict(w)); print('外した',sum(o.values()),dict(o.most_common())); print('撒いた草木',n)
