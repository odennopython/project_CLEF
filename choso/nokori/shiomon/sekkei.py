"""塩門と水鏡の南の石段を、設計（design/）へ書く。次の焼き（sashikae.py）が、この便で置いた物を消さないように。 python sekkei.py <choso の道（写し）>
  design/regions/shio_mon.json   塩門の峠・待つ石の八人・釜屋の三人（置き物は全部ここ）
  design/regions/shio*.json      ここに重なる前の場面三つを外す・一望の腰掛けの仕掛けを外す
  design/regions/oto.json        oto_naien の build へ、対の石段の四つ
  design/kit.json                部品の当たり・立つ面・大きさ・質感      design/fine/ 細かい地面二枚"""
import sys,os,json,math,glob,shutil,io,contextlib
D=os.path.abspath(sys.argv[1]);W=D+'/game/assets/world/index.json';H=os.path.dirname(os.path.abspath(__file__));sys.argv=['x',H+'/../'+os.environ.get('TT','T16')+'/game'];sys.path.insert(0,H)
with contextlib.redirect_stdout(io.StringIO()): import hako as HK
IX=json.load(open(H+'/../'+os.environ.get('TT','T16')+'/game/assets/world/index.json'));SI={s['id']:s for s in IX['sites']};r2=lambda v,n=3:round(float(v),n)
def write(p,o,ind=None): t=p+'.t';json.dump(o,open(t,'w'),ensure_ascii=False,**(dict(indent=ind) if ind else dict(separators=(',',':'))));os.replace(t,p)
# 一、塩門
BUN=os.environ.get('BUN','AB')
s0=SI.get('shio_shiomon') or dict(id='x',x=0.,z=0.,y=0.);y0=s0['y'];import tochi as TC;yr=float(TC.at(s0['x'],s0['z'],HK.HF)) if 'B' in BUN else 0.;B=[]
for n,x,y,z,a,s,rx,rz,fl,_ in HK.A:
    if n.startswith(('oto_mina_','sake_wasure','shimo_koori')) or (n in('pew','cairn') and math.hypot(x+812,z-1556)<12) or n in('crates_tateru','tsue') or (n in{v[0] for v in HK.Y12B} and math.hypot(x-HK.Y12[0],z-HK.Y12[1])<5): continue
    b=dict(m=n,x=r2(x-s0['x']),z=r2(z-s0['z']),a=r2(a,4),y=r2(y-yr))
    for k,v,d in(('s',s,1.),('rx',rx,0.),('rz',rz,0.)):
        if abs(v-d)>1e-6: b[k]=r2(v,4)
    B.append(b)
sites=[];Ls=[];out=[];keshi=ben=0
if 'B' in BUN:
    L=[l for l in __import__('life16').tomoshi()]      # [x,y,z,r,g,b,半径,…] 世界の座標 → 拠点から、地面から
    Ls=[dict(x=r2(l[0]-s0['x'],2),z=r2(l[2]-s0['z'],2),y=r2(l[1]-float(TC.at(l[0],l[2],HK.HF)),2),c=l[3:6],r=l[6],**({'a':l[7]} if len(l)>7 else {})) for l in L]
    sites=[dict({k:v for k,v in s0.items() if k not in('y','region')},build=B,lights=Ls)]
    for i in [q for q in SI if q=='shiomon_retsu' or q in {s['id'] for s in json.load(open('/tmp/claude-0/s/678062605581/scratchpad/foes/si/watasu/okiba.json'))}]: sites.append({k:v for k,v in SI[i].items() if k not in('region','y')})
    write(D+'/design/regions/shio_mon.json',dict(id='shio',note='塩門の峠：潮の畑 → 天秤 → 茨の壁 → 樋 → 釜屋 → 秤屋 → 塩蔵 → 舟。形は nokori/shiomon（tochi.py・kit/・hako.py）が作る',sites=sites))
    # 二、重なる前の場面
    NAI=json.load(open(H+'/nai.json')) if os.path.exists(H+'/nai.json') else [];keshi=0;DEL={'shio_m_saltmen','ume_shio_y36','ume_shio_y246'};out=[];ben=0
    for f in sorted(glob.glob(D+'/design/regions/shio*.json')):
        if f.endswith('shio_mon.json'): continue
        raw=open(f).read();g=json.loads(raw);n=len(g['sites']);out+=[s['id'] for s in g['sites'] if s['id'] in DEL];g['sites']=[s for s in g['sites'] if s['id'] not in DEL];c=0
        for s in g['sites']:
            if s['id']=='ume_shio_y12': s['x'],s['z']=HK.Y12;c=1
            if s['id']=='iwa_shio_124':
                s['build']=[b_ for b_ in s['build'] if b_['m'] not in('scarecrow_net','clothes_small')];c=1
                for i_ in s['items']: i_['x'],i_['z']=-2.,.7
            q_=[b_ for b_ in s.get('build',[]) if any(b_['m']==n and abs(s['x']+b_.get('x',0)-x)<.35 and abs(s['z']+b_.get('z',0)-z_)<.35 for n,x,z_ in NAI)]
            if q_: s['build']=[b_ for b_ in s['build'] if b_ not in q_];c=1;keshi+=len(q_)
            if s['id']=='shio_first_look':
                s['build']=[dict(m=n,x=x,z=z_,a=a) for n,x,z_,a in HK.HAJIME];c=1;ben=1;s['story']='長椅子は二脚。一脚は原を、もう一脚は茨の壁の裏を向く。壁の立つ前、そこには沖が見えた'
                for i_ in s['items']: i_['x'],i_['z']=HK.HAJI_I
                for b_ in s['beats']:
                    if 'もう一脚' in b_.get('see',''): b_['see']='もう一脚の椅子は、茨の壁の裏を、膝がつくほどの近さで向いている'
        q_=[v for v in g.get('scatter',[]) if any(abs(v[1]-x)<.35 and abs(v[2]-z_)<.35 for n,x,z_ in NAI)]
        if q_: g['scatter']=[v for v in g['scatter'] if v not in q_];c=1;keshi+=len(q_)
        if len(g['sites'])!=n or c: write(f,g,1 if raw[:4].count('\n') else None)
    assert set(out)|DEL==DEL and (len(out)==3 or not out),out
AGE3={'oto_mina_fuchi','oto_mina_heri_w','oto_mina_heri_e'}      # hako.py が原点を 3m 上げる縁の石
MN=json.load(open(H+'/../naien/kitc/meta.json'))['part'];MW=json.load(open(H+'/../wasure/kitc/meta.json'))['part'];MK=json.load(open(H+'/../kita/kitc/meta.json'));MJ_=MK['mat'];MK=MK['part']
if 'A' in BUN:
    # 三、水鏡の南
    p=D+'/design/regions/oto.json';raw=open(p).read();g=json.loads(raw);s=next(s for s in g['sites'] if s['id']=='oto_naien');s['build']=[b for b in s['build'] if not b['m'].startswith('oto_mina_')]+[dict(m=n,x=0,z=0,a=0,y=3 if n in AGE3 else 0) for n in MN];s['build']=[b for b in s['build'] if b['m']!='tsue']+[dict(m='tsue',x=r2(x_-s['x']),z=r2(z_-s['z']),a=0.0,sink=.02,rz=rz_) for x_,z_,rz_ in HK.TSUE];s['life']=[l_ for l_ in s.get('life',[]) if l_ not in HK.FUKIAGE]+HK.FUKIAGE;write(p,g,1 if raw[:4].count('\n') else None)
    p=D+'/design/regions/sake.json';raw=open(p).read();g=json.loads(raw);s=next(s for s in g['sites'] if s['id']=='sake_himegaki');s['build']=[b for b in s['build'] if b['m']!='sake_wasure_dan']+[dict(m='sake_wasure_dan',x=1.,z=-3.,a=0,y=0)];write(p,g,1 if raw[:4].count('\n') else None)
    p=D+'/design/regions/shimo.json';raw=open(p).read();g=json.loads(raw);s=next(s for s in g['sites'] if s['id']=='shimo_tomoshi');y9=SI['shimo_tomoshi']['y'];s['build']=[b for b in s['build'] if b['m']!='shimo_koori_dan']+[dict(m='shimo_koori_dan',x=r2(-446-s['x']),z=r2(-1880-s['z']),a=0,y=r2(297-y9))];write(p,g,1 if raw[:4].count('\n') else None)
    import oboreru16
    for q in('kuro','shimo','ashi_shikake_ume','ashi'): p=f'{D}/design/regions/{q}.json';raw=open(p).read();g=json.loads(raw);oboreru16.naosu(g['sites']) and write(p,g,1 if raw[:4].count('\n') else None)
# 四、部品の表
p=D+'/design/kit.json';raw=open(p).read();K=json.loads(raw);MJ=json.load(open(H+'/kit/kitc/meta.json'));AP={**MN,**MW,**MK}
if 'B' not in BUN: MJ=dict(part={},mat={})
if 'A' not in BUN: MN,MW,MK,MJ_={},{},{},{}
A={**MJ['part'],**MN,**MW,**MK}
for n in ({a[0] for a in HK.A} if 'B' in BUN else set())|set(MJ['part'])|set(MN)|set(MW)|set(MK):
    if n in A: K['modules'][n]={k:A[n][k] for k in('size','desc','col','plat')}
    if n in AGE3: K['modules'][n]['col']=[dict(c,h=round(c['h']-3,3),b=round(c['b']-3,3)) for c in A[n]['col']]
    elif n not in K['modules'] and n in HK.MD: q=IX['kit'][n];K['modules'][n]=dict(size=q['size'],desc='塩門の仮の形',col=q['col'],plat=q['plat'])
if 'A' in BUN: K['modules']['crates_tateru']={**K['modules']['crates'],'plat':[dict(x=-.35,z=-.1,a=0,w=.62,l=.42,y0=1.3,y1=1.3)],'desc':'木箱の山。天面に立てる（東の渡しの桟橋）'}
K['materials'].update({**MJ['mat'],**MJ_});write(p,K,1 if raw[:4].count('\n') else None)
for f in(['shio_shiomon'] if 'B' in BUN else [])+(['oto_minami','sake_wasure','kuro_kamazoko','shimo_kita_hoshimi','shimo_kita_narabi','shimo_kita_seiza','sake_tei_noriba'] if 'A' in BUN else []): shutil.copy(f'{H}/fine/{f}.npz',D+'/design/fine/')
print('書いた：塩門の置き物',len(B),'灯',len(Ls),'拠点',[s['id'] for s in sites],'外した場面',out,'道や家の下に来て外した物',keshi,'腰掛け',ben,'部品',len(A))
