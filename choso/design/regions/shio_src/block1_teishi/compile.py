"""手書きの場面（*.txt）を地方ファイルへ組み込む。 python compile.py [出力 json]  既定は ../../shio.json（元は base.json）
書式： @拠点 種類 名前 x z | hook | idea | 引き潮 | 満ち潮 | story   （@=id は今ある拠点の置き換え）  M 体験の種類
 #場面 x z r | who | what | line
 部品 dx dz 向き度 倍 [沈み rx rz]； ；  ! は寝かせる・伏せる・立てる。 G dx dz 高さの差 r e（地面）
 F 種 x z 向き 役 姿 潮   I id 種 名 文 x z [値]   L x z 高さ 半径   （座標は世界）"""
import json,math,sys,os,re,glob,random
import numpy as np
HERE=os.path.dirname(os.path.abspath(__file__));R=HERE+'/../../../../';PI=math.pi
AB=dict(cr='crates',ca='cart',bo='boat',nr='net_rack',lp='lantern_post',pw='pew',co='coffin',gr='grave',bn='bones',bf='banner',ba='barricade',cf='campfire',to='torch',cn='cairn',te='tent',we='well',cp='chain_post',la='log_a',lb='log_b',sa='stump_a',sb='stump_b',ra='roots_a',b1='branch_1',b2='branch_2',b3='branch_3',sl='slab_a',A='boulder_a',B='boulder_b',C='boulder_c',D='boulder_d',E='boulder_e',sr='shorerock_a',je='jetty',bw='boardwalk',rh='reedhut',ho='house',rr='roof_ruin',st='stub',pi='pier',cl='column_fallen',su='statue',fo='fountain',gy='gantry',cu='crucible',sg='slag',xa='coral_a',xb='coral_b',sp='salt_pillar',wr='whale_rib',ws='whale_skull',wk='wreck',hk='hulk',an='anchor',GA='giant_anchor',dr='door',dl='door_leaf',sh='shrine',gt='gate',wa='wallb',wl='wall',ss='ship_broken',tr='tree_a',tq='tree_b',tz='tree_c',pn='pine_dead',wi='willow',mg='mangrove',ta='stairs',ls='ledge_stairs',rt='root_arch',ar='archb',tw='tower',bt='butt_tower',cw='citywall_ruin',ba2='basalt',sk='stack_a')
for i in range(1,8):AB[f'g{i}']=f'greyrock_{i}'
for i in range(1,7):AB[f'm{i}']=f'mossrock_{i}'
K=json.load(open(R+'design/kit.json'))['modules']
Z=np.load(R+'build/world.npz')['h']
def H(x,z):
    u,v=(x+2560)/2,(z+2560)/2;i,j=int(u),int(v);a,b=u-i,v-j;A_,B_,C_,D_=Z[j,i],Z[j,i+1],Z[j+1,i],Z[j+1,i+1];return float(A_+(B_-A_)*a+(C_-A_)*b if a+b<1 else D_+(C_-D_)*(1-a)+(B_-D_)*(1-b))
def flip(m,s,q):
    """! の置き方：伏せる舟、寝かせる戸板、立てる丸太と枝"""
    if m=='boat':return dict(rz=PI+q[2],sink=-1.28*s+q[0]+.1,rx=q[1])
    if m=='door_leaf':return dict(rx=PI/2+q[1],sink=q[0]-.2*s,rz=q[2])
    if m=='log_a':return dict(rz=PI/2-.03+q[2],sink=-1.1*s+q[0],rx=q[1])       # 半分より上を出す
    if m.startswith('branch'):return dict(rx=-1.42+q[1],sink=-.3*s+q[0],rz=q[2])
    raise SystemExit('! が使えない '+m)
ADD={}
def parse(f):
    S=[];s=v=None
    for n,l in enumerate(open(f),1):
        l=l.strip()
        if not l or l[0]=='%':continue
        try:
            if l[0]=='@':
                h,*r=[q.strip() for q in l[1:].split('|')];p=h.split()
                if p[0][0]=='+':p=[p[0],'x','x','0','0']
                s=dict(id=p[0],kind=p[1],name=' '.join(p[2:-2]),x=float(p[-2]),z=float(p[-1]),meta=r,vig=[],build=[],ground=[],foes=[],items=[],lights=[],mod=[],src=os.path.basename(f));S.append(s)
            elif l[:2]=='#+':v=ADD[l[2:].strip()]          # 前に書いた場面へ部品を足す
            elif l[0]=='#':
                h,who,what,line=[q.strip() for q in l[1:].split('|')];p=h.split();v=dict(id=p[0],x=float(p[1]),z=float(p[2]),r=float(p[3]),who=who,what=what,line=line);s['vig'].append(v);ADD[p[0]]=v
            elif l.startswith('M '):s['mod']=l[2:].split(',')
            else:
                for c in l.split(';'):
                    c=c.strip();p=c.split()
                    if not p:continue
                    if p[0]=='G':x,z,dy,r,e=map(float,p[1:6]);s['ground'].append((v['x']+x,v['z']+z,dy,r,e))
                    elif p[0]=='F':s['foes'].append(dict(k=p[1],x=float(p[2]),z=float(p[3]),a=float(p[4]),role=p[5],pose=p[6] if len(p)>6 else 'idle',**({'tide':p[7]} if len(p)>7 else {})))
                    elif p[0]=='I':
                        if p[2]=='echo':s['items'].append(dict(id=p[1],kind='echo',value=int(p[4]),x=float(p[5]),z=float(p[6])));continue
                        j=next(i for i in range(4,len(p)) if re.fullmatch(r'-?[\d.]+',p[i]) and re.fullmatch(r'-?[\d.]+',p[i+1]))
                        if 1:
                            q=dict(id=p[1],kind=p[2],name=p[3],text=' '.join(p[4:j]),x=float(p[j]),z=float(p[j+1]));s['items'].append(q)
                            if len(p)>j+2:q['stat']=p[j+2]
                    elif p[0]=='L':s['lights'].append(dict(x=float(p[1]),z=float(p[2]),y=float(p[3]),r=float(p[4]),c=[1,.62,.3]))
                    else:
                        m=p[0];up=m.endswith('!');m=AB[m.rstrip('!')];d=[float(q) for q in p[1:]];x,z,a,sc=d[:4];q=(d[4:]+[0,0,0])[:3] if len(d)>4 else [.08*sc if not up else 0,0,0]
                        o=dict(m=m,c=p[0],r0=q,wx=v['x']+x,wz=v['z']+z,a=math.radians(a),s=sc,v=v['id'])
                        o.update(flip(m,sc,q) if up else dict(sink=q[0],rx=q[1],rz=q[2]));s['build'].append(o)
        except Exception as e:raise SystemExit(f'{f}:{n} {e!r} {l[:90]}')
    return S
def sub(m,s,i,b):
    """大きな建物を縮めた代わりの部品を、人の寸法の部品が出来た時に差し替える（design/kit_requests/shio.json）"""
    has=lambda k:K.get(k,{}).get('built');pick=lambda L:next((q for q in L[i%len(L):]+L if has(q)),None);n=None
    up=abs(b.get('rz',0))>1.2 or abs(b.get('rx',0))>1.2
    if m=='fountain' and s<=.5:n=pick(['bowl_stack'] if s<=.24 else ['jar_a','jar_b'] if s<=.32 else ['tub_a'])
    elif m=='log_a' and up:n=pick(['stake_c','stake_a'] if s<=.5 else ['stake_a','stake_b'] if s<=.8 else ['stake_b'])
    elif m in('branch_1','branch_2','branch_3') and up:n=pick(['stake_c'])
    elif m=='door_leaf' and up and s<=.7:n=pick(['plank_a'])
    elif m in('wall','wallb') and s<=.25:n=pick(['dry_wall_a','dry_wall_b'])
    elif m in('stairs',) and s<=.35:n=pick(['step_stone'])
    elif m=='house' and s<=.85:n=pick(['hut_salt'])
    elif m=='salt_pillar' and s<=.45:n=pick(['salt_heap'])
    elif m=='crates' and s<=.5:n=pick(['box_small','basket_a'])
    elif m=='shrine' and s<=.85:n=pick(['stand_a'])
    if not n:return m,s
    if up:b.pop('rx',None);b.pop('rz',None);b['sink']=.25
    return n,round(random.Random(f'{i}{n}').uniform(.92,1.12),2)
ALT={'la!':[('b1!',2.3),('b3!',2.8)],'b2!':[('b1!',.85),('b3!',1.3),('la!',.45)],'b1!':[('b3!',1.3)],'la':[('lb',.68),('b1',1.9),('b2',2.2)],'sl':[('D',.85),('m3',.6),('g6',1.05),('m5',.85),('g4',1.4),('g1',1.3)],'D':[('sl',1.1),('m1',.8),('m4',.9),('g7',1.4)],'cr':[('co',.95)],'co':[('cr',.95)],'fo':[('cu',.9)],'xb':[('xa',.95)],'xa':[('xb',.95)],'b2':[('b1',.8),('b3',1.2)],'b3':[('b1',.7),('b2',.9)],'b1':[('b2',1.2)],'cn':[('st',.45)],'g2':[('g4',1.3),('g7',1.1)],'g5':[('g3',1.3),('g1',.9)],'g3':[('g5',.8),('g4',.9)]}
def load():
    """swap.json：同じ材と役の別の形へ差し替えて、一望に同じ物が並ばないようにする（場面と種類ごとに一つ）"""
    SW=json.load(open(HERE+'/swap.json')) if os.path.exists(HERE+'/swap.json') else {}
    S=[]
    for f in sorted(glob.glob(HERE+'/*.txt')):
        for s in parse(f):
            if s['id'][0]=='+':
                q=next(q for q in S if q['id'].lstrip('=')==s['id'][1:])
                for k in('vig','build','ground','foes','items','lights'):q[k]+=s[k]
            else:S.append(s)
    for s in S:
        for b in s['build']:
            w=SW.get(b['v'],{}).get(b['c'])
            if w:
                c,k=ALT[b['c']][w-1];m=AB[c.rstrip('!')];sc=round(b['s']*k,2);b.update(m=m,s=sc)
                if c.endswith('!'):q=(0,b['r0'][1],b['r0'][2]);b.update(dict(rx=0,rz=0));b.update(flip(m,sc,q))
                elif b['c'] in('sl','D','xb','fo','cr','co','la','b2'):b['sink']=b['sink'] if b['sink']<-.2 else round(.08*sc,3)
    return S
def build(out,base=None):
    D=json.load(open(base or HERE+'/base.json'));ID={q['id']:q for q in D['sites']};seen=set();N=[]
    if 1:
        for s in load():
            old=s['id'].startswith('=');id='shio_'+s['id'].lstrip('=');X,Zc=s['x'],s['z']
            for v in s['vig']:
                assert v['id'] not in seen,'場面の id が重なる '+v['id'];seen.add(v['id'])
            rel=lambda o:dict(o,x=round(o['x']-X,2),z=round(o['z']-Zc,2))
            B=[];keep=[]
            if old:
                q=ID[id];X,Zc=q['x'],q['z'];o=q;keep=s.get('keep',[])
            else:
                o=dict(id=id,name=s['name'],kind=s['kind'],x=X,z=Zc,r=20,level=1,patterns=['LP-12','LP-21'],avoids=['AP-07','AP-35'],landmark=None,est_min=2,ground=[],build=[],foes=[],items=[],gates=[],lights=[]);D['sites'].append(o);ID[id]=o
            m=s['meta']
            if m:o.update(hook=m[0],idea=m[1],tide=dict(low=m[2],high=m[3]),story=m[4])
            if s['mod']:o['mod']=s['mod']
            boss=[f_ for f_ in o['foes'] if f_['k'].startswith('boss')]
            for n_,b in enumerate(s['build']):
                b['m'],b['s']=sub(b['m'],b['s'],n_,b)
                e=dict(m=b['m'],x=round(b['wx']-X,2),z=round(b['wz']-Zc,2),a=round(b['a']%(2*PI),3),v=b['v'])
                if b['s']!=1:e['s']=b['s']
                for k in('sink','rx','rz'):
                    if abs(b.get(k) or 0)>.004:e[k]=round(b[k],3)
                B.append(e)
            o['build']=B;o['ground']=(o['ground'] if old else [])+[dict(x=round(x-X,1),z=round(z-Zc,1),y=round(H(x,z)+dy,2),abs=True,r=r,e=e) for x,z,dy,r,e in s['ground']]
            if s['foes']:o['foes']=boss+[rel(f_) for f_ in s['foes']]
            if s['items']:o['items']=[dict(rel(i),id=id+'_'+i['id']) for i in s['items']]
            if s['lights']:o['lights']=[rel(l) for l in s['lights']]
            o['vignettes']=[dict(v,x=round(v['x']-X,2),z=round(v['z']-Zc,2)) for v in s['vig']]
            o['r']=round(max([14]+[math.hypot(b['x'],b['z'])+2 for b in B]),0);o['ground_y']=round(H(X,Zc),2);N.append(id)
    BX=np.array([(o['x']+b['x'],o['z']+b['z']) for i in N for o in[ID[i]] for b in o['build']]);sc=D.get('scatter',[]);D['scatter']=[q for q in sc if np.hypot(BX[:,0]-q[1],BX[:,1]-q[2]).min()>2.2+K.get(q[0],{}).get('size',[2])[0]*.4*q[4]]
    json.dump({k:v for k,v in D.items()},open(out,'w'),ensure_ascii=False,separators=(',',':'));print('拠点',len(N),'場面',len(seen),'部品',len(BX),'散らし',len(sc),'→',len(D['scatter']));return D,N
if __name__=='__main__':build(sys.argv[1] if len(sys.argv)>1 else HERE+'/../../shio.json')
