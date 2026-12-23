"""王都・黒砂の場面の書き方（fill.py の Scene への橋渡し）。局所の座標 (u, v 前)、場面ごとに左右が入れ替わる。
同じ種類が二度目に置かれた時は、品の文を繰り返さず、名だけの残響にする"""
import math,zlib,fill as F
import json,os,glob,inspect
PI=math.pi; LURE={}; MORE={}
R_=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); POOL={}
def pool(reg):
    """まだ世界のどこにも置かれていない、その土地の武具（段の低い順）。名と文は design/arsenal の物"""
    if reg in POOL: return POOL[reg]
    used={i['name'] for f in glob.glob(R_+'/design/regions/*.json') if not f.endswith('_ume.json') for q in json.load(open(f)).get('sites',[]) for i in q.get('items',[])}; L=[]
    for f,k in(('weapons','weapon'),('charms','charm')): L.append([(k,i) for i in sorted(json.load(open(f'{R_}/design/arsenal/{f}.json'))['items'],key=lambda i:i.get('tier',2)) if i.get('region')==reg and i['name'] not in used])
    o=[]
    while any(L):   # 武器・防具・お守りを交互に
        for q in L: q and o.append(q.pop(0))
    POOL[reg]=o; return o
MID='mid' in inspect.signature(F.scene).parameters
LK=dict(top=dict(relief=(6,200)),edge=dict(steep=(.06,1)),foot=dict(steep=(.04,.8)),road=dict(road=(3,75)),shore=dict(water=(2,70)),steep=dict(slope=(30,58)))
def scene(id,reg,story,verb,gain,r=13,sl=(0,.45),face='path',likes=(),**o):
    k=dict(slope=tuple(math.degrees(math.atan(q)) for q in sl))
    for q in likes: k.update(LK.get(q,{}))
    k.update(o)
    mid=k.pop('mid',None); back=k.pop('back',1)
    if mid and MID: k['mid']=mid
    def w(fn):
        def run(s):
            t=T(s,face,id); t.reg=reg; t.mid=mid; t.back=back; t.need(all(math.hypot(s.x-a,s.z-b)>q+6+r*.7 for a,b,q in HASHI),'吊り橋の口'); D=t.dan(reg,r); fn(t); D and t.dan_fuchi(*D); t.prize(); L=getattr(t,'span',None); L and t.need(all(abs(t.h(0,k*(L[0]/2+1))-L[1])<.4 for k in(-1,1)),'橋の台を後の整地が崩した')
            if mid: t.trail(reg,mid*.8)
            else: t.close(reg)
            import okhata; W=s.W; okhata.tatenaosu(s.B,s.L,lambda b:b['Y'],lambda b,v:b.update(Y=float(v)),lambda x,z:float(W.H(s.x+x,s.z+z)))
        F.scene(id,r=r,lure=LURE[id],story=story,do=verb,gain=gain,**k)(run); return fn
    return w
HASHI=[(q['x'],q['z'],q.get('r',24)) for f in glob.glob(R_+'/design/regions/*_hashi_ume.json') for q in json.load(open(f)).get('sites',[])]   # 山の班の吊り橋。両端 6m は空ける
NAGAI={'log_a','log_b','column_fallen','driftwood_a','rope_line','plank_path','rope_span','chain_span'}
KIT=json.load(open(R_+'/design/kit.json'))['modules']
class T:
    def __init__(t,s,face,id): t.s=s; t.id=id; s.face({'path':s.road if s.droad<90 else s.next,'down':s.down,'up':s.up}[face]); t.mir=1 if s.rng.random()<.5 else -1; t.x,t.z=s.x,s.z; t.lv=getattr(s,'lv',2); t.y0=s.W.H(s.x,s.z); t.r=s.rng; t.first=s.i==0; t.n_=0
    def u(t,u): return -t.mir*u
    def a(t,a): return t.mir*a
    def rel(t,u,v): x,z=t.s.w(t.u(u),v); return [round(x-t.x,2),round(z-t.z,2)]
    def ang(t,a): return round((t.s.a+t.a(a))%(2*PI),3)
    def j(t,k): return float(t.r.uniform(-k,k))
    def ch(t,*a): return a[int(t.r.integers(len(a)))]
    def yes(t,k=.5): return t.r.random()<k
    def h(t,u,v): return t.s.H(t.u(u),v)
    def need(t,ok,why='土地が合わない'):
        if not ok: raise F.Fail(why)
    def add(t,m,u,v,a=0.,sc=1.,sink=0.,rx=0.,rz=0.,y=None,j=.12,keep=0,flat=.42,wet=0):
        S=t.s.W.size.get(m,[1,1,1]); Y=None if y is None else y-t.h(u,v)
        if max(S[0],S[2])*sc>6 and m in t.s.W.col:   # 大きな物は、下を道が横切らないか 1.5m ごとに見る
            x,z=t.s.w(t.u(u),v); A=t.s.a+t.a(a); c,q=math.cos(A),math.sin(A); hx,hz=S[0]*sc*.45,S[2]*sc*.45; na,nb=int(hx/1.5)+1,int(hz/1.5)+1
            if any(t.s.W.path[t.s.W.ij(x+i/na*hx*c+j/nb*hz*q,z-i/na*hx*q+j/nb*hz*c)]>.25 for i in range(-na,na+1) for j in range(-nb,nb+1)):
                if keep: raise F.Fail('道の上 '+m)
                return None
        if m in NAGAI and y is None and not rx and not rz:   # 丸太や綱のような長い物は、坂に沿わせて寝かせる（端が浮かない）
            W=t.s.W; x,z=t.s.w(t.u(u),v); A=t.s.a+t.a(a); k=max(S[0],S[2])*sc*.4; q=S[2]>=S[0]; dx,dz=(math.sin(A),math.cos(A)) if q else (math.cos(A),-math.sin(A)); dh=W.H(x+dx*k,z+dz*k)-W.H(x-dx*k,z-dz*k)
            if .1<abs(dh)<k*1.1: g=math.atan2(dh,2*k); mid=(W.H(x+dx*k,z+dz*k)+W.H(x-dx*k,z-dz*k))/2-W.H(x,z); return t.s.put(m,t.u(u),v,a=t.a(a),s=sc,sink=sink+.04,rx=-g if q else 0,rz=0 if q else g,y=min(mid,0.),must=keep)
        return t.s.put(m,t.u(u),v,a=t.a(a+t.j(j)),s=sc,sink=sink,rx=rx,rz=rz*t.mir,y=Y,must=keep,tol=max(.35,(flat-.10)*S[1]*sc),wet=wet)
    def row(t,m,u0,v0,u1,v1,n,a=0.,sc=1.,js=.12,skip=.12,ja=.15,**k):
        for i in range(n):
            if t.r.random()<skip: continue
            q=i/max(1,n-1); t.add(m if isinstance(m,str) else t.ch(*m),u0+(u1-u0)*q+t.j(.25),v0+(v1-v0)*q+t.j(.25),a+t.j(ja),sc*(1+t.j(js)),**k)
    def litter(t,ms,u,v,r,n,sc=1.):
        for _ in range(n): q=t.r.uniform(0,6.28); d=r*math.sqrt(t.r.random()); t.add(t.ch(*ms),u+math.cos(q)*d,v+math.sin(q)*d,t.r.uniform(0,6.28),sc*(1+t.j(.15)),j=0)
    def foe(t,k,u,v,a=0.,role='',y=None,path=None,**o):
        if path: o['path']=[t.rel(*p[:2]) for p in path]
        return t.s.foe(k,t.u(u),v,a=t.a(a),role=role,y=None if y is None else y-t.h(u,v),**o)
    def job(t,k,u,v,a=0.,path=None,who='axe',role='',perch=0,prop=None,fire=None,**o):
        J=dict(k=k)
        if k in('dig','hammer','water','haul','bellows','cairn','net','saw','caulk','patrol','dryfish','clothes'): who='resident'
        if path: u,v=path[0][:2]
        e={}
        if perch: e['perch']=1
        if prop: e['prop']=prop
        p=t.s.foe(who,t.u(u),v,a=t.a(a),role=role or k,job=J,**e)
        if p is None: return None
        f=t.s.F_[-1]; f['a']=t.ang(a)
        if path:
            dirs=k in('water','haul'); J['path']=[t.rel(*q[:2])+([t.ang(q[2])] if dirs and len(q)>2 else list(q[2:])) for q in path]
        else: J['at']=[f['x'],f['z'],t.ang(a)]
        if fire: J['fire']=t.rel(*fire[:2])+list(fire[2:])
        J.update(o); return f
    def march(t,P,n,who=('axe','axe','spear'),lamp=1,gap=1.9,role='列'):
        i=f'{t.s.id}r{len(t.s.F_)}'
        for q in range(n):
            if q==0: t.job('march',0,0,path=P,who='resident' if lamp else who[0],id=i,prop='lantern' if lamp else None,role=role+'の先頭',**({'snd':'keys'} if lamp else {}))
            else: t.job('march',0,0,path=P,who=t.ch(*who) if q<n-1 else 'spear',back=round(gap*q+t.j(.3),2),role=role,**{'with':i})
    def item(t,u,v,val=0,name='残響',text=None,kind='echo',y=None):
        """初めて置く時だけ、物の文を付ける（lore）。二度目からは、同じ種類の別の名の残響"""
        val=int(round((val or 90)*(1+.45*(t.lv-1))/10)*10); t.n_+=1; Y=None if y is None else y+t.y0-t.h(u,v)
        if t.first and text: t.s.item('echo',name,t.u(u),v,val,y=Y); t.s.I[-1]['text']=text
        else: L=MORE.get(t.id) or [name]; t.s.item('echo',name if t.first else L[(t.s.i-1)%len(L)],t.u(u),v,val+10*(t.s.i%4),y=Y)
    def life(t,k,u,v,/,**o):
        if 'to' in o: o['x2'],o['z2']=t.rel(*o.pop('to'))
        if 'pts' in o: o['pts']=[t.rel(*q) for q in o['pts']]
        if 'a' in o: o['a']=t.a(o['a'])
        if k=='smoke': h=o.get('h',9); o['s']=round(max(o.get('s',.7),h/9),2)      # 煙の玉は16個。高さの1/9 より細いと玉が離れて、近く（130m以内）で見えない（便2の画で確かめた）
        if k=='flag':   # 旗には必ず竿を立てる（宙に浮いた布にしない）。逆光で真っ赤に光るので、色は沈める
            c=o.get('c',[.4,.35,.28]); g=sum(c)/3; o['c']=[round((g+(q-g)*.5)*.62,3) for q in c]; y,hh=o.get('y',4.),o.get('h',1.6); x,z=t.s.w(t.u(u),v); x-=t.s.x; z-=t.s.z
            t.s.B[:]=[b for b in t.s.B if not(b['m']=='mooring_post' and math.hypot(b['x']-x,b['z']-z)<.5)]
            if y<=6.8: t.s.put('beacon_mark',t.u(u),v,a=t.j(3),s=round((y+.3)/4.5,2),y=-.12)
            else: t.s.put('beacon_mark',t.u(u),v,a=t.j(3),s=round((hh+1.1)/4.5,2),y=y-hh-.8)
        w=o.pop('v',None); t.s.life(k,t.u(u),v,**o)
        if w is not None: t.s.L[-1]['v']=w
    def mech(t,k,u,v,/,**o):
        if 'p' in o: o['p']=[t.rel(*q[:2])+list(q[2:]) for q in o['p']]
        if 'dir' in o: u0,v0=t.rel(0,0); u1,v1=t.rel(*o['dir']); o['dir']=[round(u1-u0,3),round(v1-v0,3)]
        o={q:w for q,w in o.items() if w is not None}; t.s.mech(k,t.u(u),v,**o)
    def light(t,u,v,y,r=8,c=(1,.52,.2)): t.s.light(t.u(u),v,y,r=r,c=c)
    def shelf(t,r): t.s.shelf(r)
    def ground(t,k,u,v,r,h=0.,e=None):
        if k=='flat' and h>8: t.ground(k,u,v,r,h/2,e); h-=h/2     # 一度の盛りは10mまでなので、二度に分ける
        t.s.ground(k,t.u(u),v,r,h,e)
    # ---- 仕上げ：場面の背に、その土地の物で囲いを作り、次の目当てへ向けて跡を伸ばす（ばら撒きにしない）
    def close(t,reg):
        s=t.s; W=s.W; sol=getattr(F,'body',lambda k:k)
        near={sol(k) for x,z,k in W.F if math.hypot(x-s.x,z-s.z)<120}; mine={sol(q['k']) for q in s.F_}; t.need(not(mine-near-{'soldier'}) or len(near|mine)<=3,'主役の体が枠に入らない')   # 主役を別の体に替えて話を壊さない
        R=max([math.hypot(q['x'],q['z']) for q in s.B] or [6]); R=min(max(R*.9,7.5),15)
        low=t.takasa()<(2.8 if reg=='oto' else 5.5); k=(s.n*5+s.i*3)%8      # 頭の低い場面だけ、背に高い物を立てる（増やし過ぎると、どこも目当てだらけになる）
        if low: k=dict(oto=(3,4,8,9),kuro=(1,8,9,1))[reg][(s.n+s.i)%4]
        if s.slope<=27 and (t.back or low): getattr(t,'b_'+reg)(k,R,t.r.uniform)
        t.trail(reg,R)
    def trail(t,reg,R):
        """次の目当てへ：落とした物・足跡の先に、小さな塚か灯"""
        s=t.s
        T_={'oto':['kutsu','oke_broken','bones','wan','tenbin','stone_carry','clothes','kutsu_k','rope_tangle'],'kuro':['greyrock_3','oke_broken','bones','shovel','lamp_broken','kutsu_2','slag','wedge','cloth_burnt']}[reg]; g=float(t.r.uniform(3.6,5.2)); w=float(t.r.uniform(0,6)); m=int(t.r.integers(5,8)); o=[T_[i] for i in t.r.permutation(len(T_))[:4]]
        for i in range(m):
            d=R+2+i*g; b=s.next+math.sin(i*.9+w)*2.2/max(d,1); u,v=t.loc(s.x+math.sin(b)*d,s.z+math.cos(b)*d); q=o[i%len(o)]; s.put(q,u,v,a=t.j(3),s=.45 if q=='slag' else 1.)
        d=R+2+m*g; u,v=t.loc(s.x+math.sin(s.next)*d,s.z+math.cos(s.next)*d); s.put(t.ch('cairn','grave_plank','sign_post') if reg=='oto' else t.ch('cairn','grave_ringstone','stakes_row'),u,v,a=t.j(.6),s=.9)
    def loc(t,x,z):
        """世界の座標 → fill の (u,v)"""
        s=t.s; c,q=math.cos(s.a),math.sin(s.a); dx,dz=x-s.x,z-s.z; return -dx*c+dz*q,dx*q+dz*c
    # ---- 背の囲い（地方ごとに八通り。置かれた順に変わる）。弧の上の点 at(角, 半径) に、+z が場面の内を向くように置く
    def at(t,m,b,R,a=0.,sc=1.,tol=.9,**k): s=t.s; w=s.a+PI+b; u,v=t.loc(s.x+math.sin(w)*R,s.z+math.cos(w)*R); return s.put(m,u,v,a=b+a+t.j(.1),s=sc,tol=tol,**k)
    def line(t,m,b,R,n,sp,turn=0.,sc=(1,1.2),skip=.1,a=0.,**k):
        """背の点から、横一列に n 個（turn で斜めに）"""
        s=t.s; w=s.a+PI+b; x0,z0=s.x+math.sin(w)*R,s.z+math.cos(w)*R; h=w+PI/2+turn
        for i in range(n):
            if t.r.random()<skip: continue
            d=(i-(n-1)/2)*sp; u,v=t.loc(x0+math.sin(h)*d,z0+math.cos(h)*d); s.put(m if isinstance(m,str) else t.ch(*m),u+t.j(.12),v+t.j(.12),a=h+PI/2-s.a+a+t.j(.07),s=float(t.r.uniform(*sc)),tol=.9,**k)
    def b_oto(t,k,R,U):
        c=U(-.4,.4)
        if k==0:
            g=int(t.r.integers(4))
            for i in range(4): i==g or t.at(t.ch('wall_dry','wall_dry','rubble_wall'),c+(i-1.5)*3.3/R,R,sc=U(1,1.35))
            t.at('wall_dry_end',c+2.6*3.3/R,R,sc=1.1); t.at('mossrock_3',c-2.4*3.3/R,R+1)
        elif k==1: t.line(['v_ishi_2','v_ishi_2_b'],c,R,3,3.,skip=0); t.at('v_ishi_2_fall',c+.42,R-1.2,1.2); t.line('v_ishi_1',c-.55,R-2.4,2,3.,turn=1.5,skip=0); t.at('v_broken_3',c-.1,R+2.8)     # 家の土台の角
        elif k==2: t.line('v_gutter_2',c,R,7,2.,a=PI/2,sc=(1,1),skip=0,turn=.25); t.line('v_gutter_lid_2',c,R,3,2.4,a=PI/2,sc=(1,1),skip=.3,turn=.25); t.at('mossrock_1',c+.5,R+1.4); t.at('sluice_board',c-.62,R-.4,PI/2)     # 涸れた溝
        elif k==3: t.line('stub',c,R+1,S_(t,3,4),4.2,sc=(.6,1.05),skip=0); t.at('column_fallen',c+.75,R,.8,U(.5,.7)); t.at('rubble_small',c,R)      # 柱の並び
        elif k==4: t.at(t.ch('tree_a','tree_b'),c,R+1,sc=U(.85,1.15)); t.at('stump_a',c+.4,R,sc=1.2); t.at('roots_a',c-.35,R,sc=1.1); t.at('log_b',c+.8,R-1,1.2); t.at('mossrock_4',c-.7,R+.6)
        elif k==5: t.line(['v_ishi_1','v_ishi_1_b'],c,R,4,3.,skip=.05); t.at('v_step_18',c+.05,R-1.1,0); t.line('v_ishi_1_s',c,R+3.2,3,4.,skip=.2); t.at('stump_b',c-.5,R+2)      # 二枚の段と石段
        elif k==6: t.line(['fence_wattle','fence_wattle','fence_drift'],c,R,5,2.4,skip=.15,sc=(1,1.15),turn=.2); t.at('gate_garden',c+.75,R-1,.4); t.at('hay',c-.4,R-1.4,sc=1.6); t.at('peat_stack',c+.3,R+1.4)
        elif k==8: t.at('pier_broken',c,R+1,U(-.4,.4),U(.85,1.1)); t.at('column_fallen',c+.6,R+.4,.7,.6); t.at('rubble_small',c-.3,R-.6,sc=1.2); t.at('slab_a',c+.25,R-1.2)      # 水道の折れた橋脚
        elif k==9: t.at('pine_dead',c,R+1,U(-3,3),U(.5,.62)); t.at('stump_a',c-.4,R,sc=1.1); t.at('tree_b',c+.6,R+1.4,U(-3,3),.7); t.at('log_b',c+.3,R-1,1.1,.6)
        else: t.at('boulder_a',c,R+1,sc=U(1.7,2.5)); t.at('boulder_c',c+.45,R,sc=U(1.2,1.8)); t.at('mossrock_1',c-.4,R,sc=1.4); t.at('boulder_d',c+.75,R-.6,sc=1.2); t.at('branch_1',c-.1,R-1.4)
    def b_kuro(t,k,R,U):
        c=U(-.4,.4)
        if k==0: [t.at(t.ch('boulder_d','boulder_a','slab_a'),c+(i-2)*3.9/R,R+t.j(.8),sc=U(1.1,2.1)) for i in range(5) if t.r.random()<.85]
        elif k==1: t.at('basalt',c,R+3,sc=U(.8,1.15)); t.at('basalt',c+.7,R+2,1.,U(.5,.7)); [t.at('boulder_e',c+U(-.5,.5),R-1,U(-3,3),U(.7,1.2)) for _ in range(3)]
        elif k==2: t.line('slag',c,R+1,3,4.6,turn=.4,sc=(.7,1.1),skip=0); t.at('handcart_tipped',c-.5,R-1,1.); t.at('greyrock_6',c+.6,R-1); t.at('oke_broken',c+.1,R-1.6)      # 流れて固まった滓
        elif k==3: t.line('log_a',c,R,8,1.9,a=PI/2,sc=(.4,.44),skip=.06,turn=.15); t.line('plank_single',c,R-.55,5,2.2,a=PI/2,sc=(1,1),turn=.15); t.line('plank_single',c,R+.55,5,2.2,a=PI/2,sc=(1,1),turn=.15); t.at('wheel_k',c+.8,R-1.4,.5)      # 鉱車の軌道
        elif k==4: t.s.ground('mound',*t.loc(t.s.x+math.sin(t.s.a+PI+c)*(R+4),t.s.z+math.cos(t.s.a+PI+c)*(R+4)),3.4,-1.5); [t.at('soil_mound',c+(i-1.5)*.42,R+U(-.4,1),U(-3,3),U(1.1,1.7)) for i in range(4)]; t.at('ladder_lean',c,R+1.6,PI); t.at('shovel',c-.3,R-1)      # 試し掘りの穴
        elif k==5: t.line(['stakes_row','stakes_row','fence_drift'],c,R,5,2.4,turn=-.2,skip=.12); t.at('rope_reel',c+.8,R-1,.4); t.at('barrel_burst',c-.7,R-.6,.4)
        elif k==6: t.line('shorerock_a',c,R+1,4,3.7,turn=.2,sc=(.8,1.3),skip=.05); t.at('driftwood_a',c+.5,R-1.4); t.at('boulder_b',c-.7,R,sc=1.4)
        elif k==8: t.at('pine_dead',c,R+1,U(-3,3),U(.5,.62)); t.at('slag',c+.5,R,U(-3,3),.6); t.at('stump_b',c-.4,R); t.at('cloth_burnt',c+.15,R-1.4)     # 熱で立ち枯れた木
        elif k==9: t.at('gantry',c,R+1.4,PI/2,.95); t.at('handcart_tipped',c+.4,R-.8,.8); t.at('rope_tangle',c-.3,R-.6); t.at('slag',c-.75,R+.6,1.,.6)     # 滓を落とした架台
        else: t.line(['rubble_wall','wall_dry_end','rubble_wall'],c,R,4,2.4,sc=(1.1,1.4),skip=.08); t.at('stub',c+.75,R+.6,sc=.9); t.at('crucible',c-.75,R+1.6,2.,.7); t.at('greyrock_2',c+.2,R-1.2)      # 小さな炉跡
    def dan(t,reg,r):
        """王都の平らな所：場面ごと、低い段（1.1・2.1・3.3m）の上へ載せる。どこも段の上か下かになり、縁の石積みが眺めを切る"""
        s=t.s
        if reg!='oto' or t.mid or s.slope>7 or t.r.random()<.25: return
        if any(abs(s.H(math.sin(b)*k,math.cos(b)*k)-t.y0)>2.6 for b in(0,.8,1.6,2.4,3.1,3.9,4.7,5.5) for k in(9,16)): return      # 崖の縁では段を足さない（石積みが宙に出る）
        h=t.ch(1.1,2.1,2.1,3.3); R=min(max(r*.7,7),10.5); U=t.r.uniform; C=[(0.,0.,R)]
        for q in t.ch((-1,1),(-1,),(1,),(-1,1)): C.append((q*R*float(U(.75,1.25)),-R*float(U(.05,.7)),R*float(U(.55,.85))))   # 丸い台でなく、横へ伸びる段に
        y=t.y0+h
        for u,v,q in C: s.ground('flat',u,v,q,y-s.H(u,v),e=2.)
        t.y0=s.W.H(s.x,s.z); return h,C
    def dan_fuchi(t,h,C):
        """段の縁：石積みの続く所、崩れて土が流れた所、草の坂の所。正面だけ石段"""
        m,w,sc=dict([(1.1,(('v_ishi_1','v_ishi_1_b'),3.,1.15)),(2.1,(('v_ishi_2','v_ishi_2_b'),3.,1.1)),(3.3,(('v_ishi_35',),3.05,1.))])[h]; g=t.j(.2); R=C[0][2]; c=float(t.r.uniform(.5,.8))*PI; s=t.s; H=lambda u,v:s.H(u,v)
        st=math.sin(g)*(R+1),math.cos(g)*(R+1); gone=float(t.r.uniform(-1.6,1.6))
        for u0,v0,r in C:
            n=int(r*2*PI/(w*sc))
            for i in range(n):
                b=(i+.5)/n*2*PI-PI; u,v=u0+math.sin(b)*(r+.7),v0+math.cos(b)*(r+.7)
                if abs(b)>c or any(math.hypot(u-a,v-e)<q+1.2 for a,e,q in C if (a,e,q)!=(u0,v0,r)) or math.hypot(u-st[0],v-st[1])<2.7: continue
                if H(u+(u-u0)*.12,v+(v-v0)*.12)<t.y0-h-1.6: continue
                if abs(b-gone)<.28: t.s.put('rubble_small',u*1.08,v*1.08,a=-b,s=1.3,tol=3.); continue
                t.s.put(t.ch(*m),u,v,a=-b+t.j(.03),s=sc,y=t.y0-h-.12*sc-H(u,v),tol=9.)
        t.kaidan(-t.mir*st[0]*R/(R+1),st[1]*R/(R+1),-t.mir*g,t.y0,max(1,round(h)),1.)
    def kaidan(t,u,v,a,top,n,sc=1.3):
        """石段を n 枚、縁 (u,v) から外 a の向きへ下ろす。top は縁の高さ（世界の高さ）。一枚の上がり 1.0・奥行 1.7（sc 倍）"""
        for q in range(1,n+1): e_=(q*1.7-.4)*sc; t.need(t.h(u+math.sin(a)*e_,v+math.cos(a)*e_)>top-q*sc-1.6,'石段の下が崖')
        d=n*1.7*sc; t.need(t.h(u+math.sin(a)*d,v+math.cos(a)*d)>top-n*sc-1.8,'石段の下が崖')
        for q in range(n):   # 段の下にも土を盛る（横から見て宙に浮かない）
            d=(.85+q*1.7)*sc; x,z=u+math.sin(a)*d,v+math.cos(a)*d; y=top-(q+1)*sc-.12
            if t.h(x,z)<y: t.ground('flat',x,z,1.5*sc,y-t.h(x,z),e=1.5)
        for q in range(n): d=(.85+q*1.7)*sc; t.add('v_step_24',u+math.sin(a)*d,v+math.cos(a)*d,a,sc,y=top-(q+1)*sc+.02,j=0)
    def dai(t,u,v,r,h,e=2.4):
        """場面の芯の高さから h の平らな台を作り、その世界の高さを返す"""
        t.ground('flat',u,v,r,t.y0+h-t.h(u,v),e=e); return t.h(u,v)
    def pour(t,payload,P,lever,drop=2.,**kw):
        """梃子・くさびで転がす／流す（game の mech/burst.js pour）。P は上から下へ。drop m 以上の下りが無い土地では置かず、偽を返す"""
        if t.h(*P[0][:2])-t.h(*P[-1][:2])<drop: return False
        t.s.pour(payload,[(t.u(q[0]),q[1]) for q in P],(t.u(lever[0]),lever[1]),**kw); return True
    def takasa(t):
        """置いた物のうち、痩せていない物の一番高い頭（場面の芯の地面から）"""
        s=t.s; g=s.W.H(s.x,s.z); return max([b['Y']+s.W.size.get(b['m'],[1,1,1])[1]*b.get('s',1)-g for b in s.B if min(s.W.size.get(b['m'],[1,1,1])[0],s.W.size.get(b['m'],[1,1,1])[2])*b.get('s',1)>=.9 and not b['m'].startswith(('v_ishi','v_step'))] or [0])
    def mieru(t,d=45.,eye=2.4):
        """まわり16方向の d m 先から、場面の頭（高さの6割）が地形に隠れずに見える割合"""
        s=t.s; W=s.W; y=W.H(s.x,s.z)+max(t.takasa(),2.)*.6; n=0; k=0
        for i in range(16):
            a=i*PI/8; x,z=s.x+math.sin(a)*d,s.z+math.cos(a)*d
            if max(abs(x),abs(z))>2540: continue
            e=W.H(x,z)+eye; k+=1; n+=all(W.H(s.x+(x-s.x)*u,s.z+(z-s.z)*u)<y+(e-y)*u+.1 for u in(.15,.25,.35,.45,.55,.65,.75,.85,.94))
        return n/max(k,1)
    # ---- 部品の「立てる面」（kit の plat）の上へ置く。場面が左右に入れ替わっても、面から外れない
    def on(t,m,i=0,dx=0.,dz=0.):
        s=t.s; b=next((q for q in reversed(s.B) if q['m']==m),None); t.need(b is not None,'載せる部品が無い '+m); p=KIT[m]['plat'][i]; c,q,k=math.cos(b.get('a',0)),math.sin(b.get('a',0)),b.get('s',1)
        px,pz=p['x']+dx*p.get('w',1),p['z']+dz*p.get('l',1); u,v=t.loc(s.x+b['x']+(px*c+pz*q)*k,s.z+b['z']+(pz*c-px*q)*k); return -t.mir*u,v,b['Y']+max(p['y0'],p['y1'])*k
    def item_on(t,m,i,val,name,text=None,dx=0.,dz=0.): u,v,y=t.on(m,i,dx,dz); t.item(u,v,val,name,text,y=y+.08-t.y0)
    def gear_on(t,m,i,dx=0.,dz=0.): u,v,y=t.on(m,i,dx,dz); t.gear(u,v,y=y+.08-t.y0)
    def foe_on(t,k,m,i,a=0.,role='',dx=0.,dz=0.): u,v,y=t.on(m,i,dx,dz); return t.foe(k,u,v,a,y=y+.04,role=role)
    def hashi(t,L,y):
        """吊り橋（長さ 12・18・25、z 方向）を高さ y に渡す。両端の台がその高さに出来ていない土地では、場面ごとやめる"""
        for q in(L/2+1.,L/2+4): t.need(all(abs(t.h(0,k*q)-y)<.4 for k in(-1,1)),'橋の台が高さに届かない')
        t.need(min(t.h(0,0),t.h(0,L*.2),t.h(0,-L*.2))<y-3,'橋の下が浅い'); t.add(f'sus_bridge_{L}',0,0,0,1.,y=y+.03,j=0,keep=1); t.span=(L,y)
    TSUYOI={'elite','knight','headsman','hammerer','giant','crabhelm','cliffeater','chainworm','gutterbeast','mourner','ringer'}
    def prize(t):
        """良い物ほど、強い者・高い所に：強い者が守る品は鍛え石（武器を打ち直す）、地面から 4m より上の品は貝（息か命が伸びる）。ほかは残響のまま"""
        s=t.s; st=any(f['k'] in t.TSUYOI for f in s.F_); lv=getattr(s,'lv',2)
        for i in s.I:
            if i['kind']!='echo' or 'gear' in i: continue
            hi='Y' in i and i['Y']-s.W.H(s.x+i['x'],s.z+i['z'])>=4
            if not(hi or st): continue
            i.pop('value',0); i.update(kind='charm',gear=[('st','hp')[s.i%2],1]) if hi else i.update(kind='weapon',gear=['stone',1+(lv>=3)])
            if i.get('text','').startswith('残響'): i['text']=''
            break
    def gear(t,u,v,y=None):
        """良い見返り：まだ世界に無い武具を一つ。無くなったら大きめの残響"""
        q=next((q for q in pool(t.reg) if q[1]['id'] not in F.ARMED and q[1]['name'] not in t.s.W.named),None); Y=None if y is None else y+t.y0-t.h(u,v)
        if not q: t.item(u,v,420,'重い打ち石の包み',y=y); i=t.s.I[-1]; i.pop('value',0); i.update(kind='weapon',gear=['stone',3],text='三つ、別々の布に包んである。'); return
        k,i=q; t.s.item(k,i['name'],t.u(u),v,i.get('text',''),y=Y); t.s.I[-1]['arm']=i['id']; t.s.arms.append(i['id'])
    def updraft(t,u,v,r=3,h=25):
        if hasattr(t.s,'updraft'): t.s.updraft(t.u(u),v,r=r,h=h)
        else: t.life('dust',u,v,box=[r*2,8,r*2])
    def top(t,k=-1): return t.s.B[k]['Y']
def S_(t,a,b): return int(t.r.integers(a,b+1))
