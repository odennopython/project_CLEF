# 拠点へ、仕掛けと敵を書き足す（index.json と design/regions/shima.json の両方に同じ物）。二度回しても同じ。python sekkei.py [--dake kani,oto] <json>…
import json,sys,os,math
H=os.path.dirname(os.path.abspath(__file__));P=json.load(open(H+'/kani_michi.json'));OT=(-1019.0,1942.0,-math.pi/2)
def kani(s,rel):
    m={'id':'shima_kani','type':'kanikan','a':0,'michi':[rel(p) for p in P['michi']],'nagare':[[rel(p) for p in l] for l in P['nagare']],'oka':rel(P['oka']),'ase':rel(P['ase']),'oka2':rel(P['oka2'])}
    m['x'],m['z']=m['michi'][0][:2]
    return m,[{'k':'kani_hito','x':m['x'],'z':m['z'],'a':0,'tide':'low','role':'海へ送られた漁師。蟹に毎晩、浜へ運び戻される','who':{'id':'shima_kani','see':'布の柱','who':'沖の漁師','name':'〔仮〕'}}]
def oto(s,rel):
    x,z=rel(OT[:2]);a=round(OT[2],4);c,q=math.cos(a),math.sin(a);at=lambda lx,lz:(round(x+lx*c+lz*q,2),round(z-lx*q+lz*c,2));px,pz=at(0,-2.5);R=['蔵の弟。塩を掻く鋤','蔵の叔父。戸の楔を打つ槌','蔵の兄。薪割りの斧']
    F=[{'k':'oto_hito','ban':i,'x':px,'z':pz,'a':a,'tide':'low','role':R[i],'when':'!laid:shima_oto'} for i in range(3)]+[{'k':'oto_hito','ban':3,'x':px,'z':pz,'a':a,'tide':'low','role':'塩蔵の主人。海が引いたのを、音で知ろうとしている','who':{'id':'shima_oto','see':'戸を打つもの','who':'塩蔵の主人','name':'〔仮〕'}}]
    return {'id':'shima_oto','type':'ooto','x':x,'z':z,'a':a},F
def ie(s,rel):
    m={'id':'shima_ie','type':'tsuriie','x':0,'z':0,'a':0,'y':84.0,'tooi':300,'tsuna':[[-1164,104.6,1929],[-1132,103.9,1927],[-1163.5,98.6,1937],[-1129.5,102.6,1937.5]],'mizu':[-1146.6,1933.6],'hasami':[-1152.9,81.0,1933.6,.27]}
    return m,[{'k':'ie_hito','x':-.2,'z':.07,'a':3.14,'y':23.1,'role':'綱職人の弟子。桶が海へ届くのを待っている','who':{'id':'shima_ie','see':'桶を降ろすもの','who':'綱職人の弟子','name':'〔仮〕'}}]
def hashi(s,rel):
    m={'id':'shima_hashigo','type':'hashigo','x':0,'z':0,'a':0,'tooi':420,'hashi':0}
    return m,[{'k':'hashi_hito','x':.1,'z':.3,'a':3.14,'y':44,'tide':'low','role':'段々畑の大工。先に行った者は空に居ると信じて、足の下の段を、頭の上へ継いでいる','who':{'id':'shima_hashigo','see':'空を継ぐもの','who':'段々畑の大工','name':'〔仮〕'}}]
def hata(s,rel):
    m={'id':'shima_hata','type':'kagamihata','x':0,'z':0,'a':0,'tooi':420,'umi':-1.5708,'ito':[-17.5,1.5]}
    return m,[{'k':'hata_hito','x':-3,'z':5,'a':-1.57,'role':'海へ出た娘を、岸の全部から見張るため、畑に鏡を植えた父。目は見えない','who':{'id':'shima_hata','see':'光に見られる畑','who':'鏡を植えた父','name':'〔仮〕'}}]
# 品：[拠点, id, 名, 種, x, y(拠点の地面から。None は地面), z, 条件, 言葉, pick.json の place]
SHINA={'kani':['shima_flat','shima_kani_omori','漁師の錘','charm',-1186.5,None,2168.0,'laid:shima_kani','腰に巻いて、底へ降りるための錘。蟹が運んで来なかった、ただ一つの物。',['c','omori']],
 'oto':['shima_hondo','shima_oto_iki','塩壺の息','charm',-1009.6,.5,1941.2,None,'塩に埋めた空の壺。栓を抜くと、閉じた日の空気が出る。',['c','nagaiki']],
 'hata':['shima_hata','shima_hata_kushi','沖を向いた手鏡','material',-1318.0,None,1931.0,'laid:shima_hata','光の道の足もとに、伏せて置かれていた。裏に、髪が一本はさまっている。',['stone',3]],
 'hashi':['shima_hashigo','shima_hashi_kugi','抜かずに済んだ釘','material',-1181.6,None,1785.6,None,'棚の木箱の底に、七本だけ真っ直ぐなまま。梯子が短くなるのを、待っていた。',['stone',3]],
 'ie':['shima_tsuriie','shima_ie_hari','綱をなう針','charm',-1151.6,20.0,1934.2,'laid:shima_ie','骨の針。目に、海まで届かなかった綱の端が通ったまま。',['c','hobari']]}
NEW={'shima_hata':{'id':'shima_hata','name':'こちらを見る畑','kind':'secret','x':-1243.0,'z':1903.0,'r':30,'level':1,'foes':[],'items':[],'mech':[]},'shima_hashigo':{'id':'shima_hashigo','name':'継ぎ足す梯子','kind':'secret','x':-1180.0,'z':1746.0,'r':16,'level':1,'foes':[],'items':[],'mech':[]},'shima_tsuriie':{'id':'shima_tsuriie','name':'吊り家','kind':'secret','x':-1148.0,'z':1934.0,'r':12,'level':1,'foes':[],'items':[],'mech':[]}}
MECH={'kani':('shima_flat',kani),'oto':('shima_hondo',oto),'ie':('shima_tsuriie',ie),'hashi':('shima_hashigo',hashi),'hata':('shima_hata',hata)}
def kaku(sites,which):
    n=0
    for k in which:
        sid=MECH[k][0]
        if sid in NEW and not any(s['id']==sid for s in sites):
            q=json.loads(json.dumps(NEW[sid])); t=next(s for s in sites if s['id']=='shima_mura')
            if 'region' in t: q['region']=t['region']; q['y']={'shima_tsuriie':61.0,'shima_hashigo':-1.4,'shima_hata':9.0}[sid]
            sites.append(q)
    for s in sites:
        for k in which:
            sid,f=MECH[k]
            if s['id']!=sid: continue
            rel=lambda p:[round(p[0]-s['x'],2),round(p[1]-s['z'],2)]+list(p[2:]); m,F=f(s,rel); L=s.setdefault('mech',[]); L[:]=[x for x in L if x.get('id')!=m['id']]+[m]
            G=s.setdefault('foes',[]); ks={x['k'] for x in F}; G[:]=[x for x in G if x['k'] not in ks]+F; n+=1
            _,i,nm,kd,x,y,z,wh,tx,_p=SHINA[k]; it={'id':i,'kind':kd,'name':nm,'x':round(x-s['x'],2),'z':round(z-s['z'],2),'text':tx}
            if y is not None: it['y']=y
            if wh: it['when']=wh
            I=s.setdefault('items',[]); I[:]=[q for q in I if q['id']!=i]+[it]
    return n
if __name__=='__main__':
    A=sys.argv[1:]; w=list(MECH)
    if A and A[0]=='--dake': w=A[1].split(','); A=A[2:]
    for p in A:
        if p.endswith('pick.json'): # 品の対応
            j=json.load(open(p,encoding='utf8')); [j['place'].__setitem__(SHINA[k][1],SHINA[k][9]) for k in w]; t=json.dumps(j,ensure_ascii=False,separators=(',',':')); open(p+'.tm','w',encoding='utf8').write(t); os.replace(p+'.tm',p); print('書いた',p); continue
        if p.endswith('pick.py'):
            t=open(p,encoding='utf8').read(); i=t.index('START={')+7
            for k in w:
                if "'"+SHINA[k][1]+"'" not in t: t=t[:i]+repr(SHINA[k][1])+':'+repr(tuple(SHINA[k][9]))+','+t[i:]
            compile(t,p,'exec'); open(p+'.tm','w',encoding='utf8').write(t); os.replace(p+'.tm',p); print('書いた',p); continue
        j=json.load(open(p,encoding='utf8')); n=kaku(j['sites'],w); assert n==len(w),(p,n); t=json.dumps(j,ensure_ascii=False,separators=(',',':')); open(p+'.tm','w',encoding='utf8').write(t); os.replace(p+'.tm',p); print('書いた',p,w)
