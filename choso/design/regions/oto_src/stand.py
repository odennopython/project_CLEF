"""体の無い敵と主の代わり。書き出し：python3 stand.py → game/js/stand.js（本物の体が FOES に入れば、game.js は自動でそちらを使う）"""
import json,glob,sys,os,collections
H=os.path.dirname(os.path.abspath(__file__)); R=H+'/../../..'; sys.path.insert(0,H); from real_foes import kinds
W=[1.7,1.7,1.65]; BK=[.38,.36,.36]; HOT=[1.05,.85,.74]; ICE=[1.15,1.35,1.55]; SALT=[1.7,1.65,1.5]; ASH=[1.25,1.2,1.15]; MOSS=[.88,.97,.76]; GRN=[.8,1.15,.95]; RED=[1.02,.7,.62]; GLS=[.8,1.2,1.35]; BRZ=[1.2,.95,.55]
# 無い敵：代わりの体, 大きさ, 色, hp倍, dmg倍
N=dict(
 anemone=('tubeworm',.95,RED),ashi_sao=('spear',1.12),bearer=('backpullers',1.0),beggar=('mourner',.92,ASH),bellback=('ashi_tsubo',1.1,BRZ),bellowsman=('giant',.92,HOT,.8),bogboar=('ashi_kawauso',1.15,MOSS,1.4),bogmother=('giant',1.05,MOSS),
 boneflower=('reedhands',1.1,RED),bonesnake=('chainworm',1.1,W),brinefly=('funamushi',1.1,BK),captain=('elite',1.05,ICE,1.3),chandelier=('cagebird',1.15,BRZ,1.3),chestcrab=('crabhelm',1.15,BRZ,1.6),choirtriad=('monk',.95,W),coralknight=('chamberknight',.96,RED),
 crabrider=('kani',1.15,RED,1.5),cranespider=('rimeweaver',1.3,BK,1.6),divingman=('knight',1.12,BRZ,1.3),drummer=('ringer',.92,RED),dryman=('ashghoul',.92,SALT),dugout=('netter',1.05,MOSS),echoray=('drifter',.92,BK),flatray=('sandfin',.92,SALT),
 founder=('hammerer',1.08,HOT),glasswing=('cinderfly',1.0,GLS),gulper=('chainworm',1.05,BK),harpooner=('netter',1.08,ICE),hunter=('archer',.96,MOSS),icewyrm=('sandfin',1.25,ICE,1.4),inkpool=('slug',1.05,BK),ironbull=('cindergoat',1.3,HOT,1.8,1.2),
 kilnwalker=('slagcrab',1.3,HOT,1.6),kneeler=('giant',1.2,W),krill=('lurelight',.92,GLS),kuro_futamochi=('knight',1.0,BK),kuro_hachi=('cinderfly',1.1,GLS),kuro_hinawa=('axe',.94,RED,.8,1.2),kuro_katawaku=('ashi_tsubo',1.12,ASH),kuro_rokkaku=('saltstatue',1.15,BK,1.3),
 kuro_tako=('cormorant',1.05,ASH),kuro_warekane=('saltcrab',1.1,BRZ),kusari=('reedknight',.95,BK),lamphermit=('slagcrab',1.05,SALT),lovers=('icehusk',1.12,ICE,1.3),marshmare=('tiderider',1.0,W),mosquito=('cinderfly',1.1,BK),noble=('reedknight',.96,W),
 oarchain=('nagare',1.0,ICE),obsidian=('reedknight',.92,BK),owl=('heron',.98,W),pikewall=('spear',1.1,ASH,1.2),pillarmonk=('monk',1.15,SALT,1.4),rakeman=('netter',1.04,SALT),ratflood=('funamushi',1.15,ASH),ribwalker=('rimeweaver',1.3,W,1.8),
 rigger=('archer',.92,ASH),rimetree=('rootman',.92,ICE),ropepair=('backpullers',.98,BRZ),royalivy=('reedhands',1.15,MOSS),salteater=('tickroller',1.15,SALT,1.4),saltlick=('cindergoat',.92,SALT),saltworm=('sandfin',1.05,SALT),same=('sandfin',.95,BK),
 shroud=('reedhands',1.15,ICE,1.4),slagblob=('ashi_doro',1.0,HOT),sledger=('tiderider',.95,SALT),smelterarms=('chamberknight',1.05,HOT),smithpair=('backpullers',1.06,HOT),snowdrift=('fogtoad',1.15,W),sporecap=('potocto',.95,MOSS),stilt=('heron',1.08,MOSS),
 taxman=('elite',.94,BK,.8),tsuribi=('lurelight',1.0,BK),tusker=('tickroller',1.3,ICE,1.8),vane=('bonegull',1.1,SALT),waterrunner=('rimeweaver',.95,MOSS),wheelrider=('tiderider',1.08,HOT),widow=('mourner',1.0,SALT))
# 主：代わりの体, 大きさ, 色
B=dict(
 ashi_amembo=('rimeweaver',1.8,MOSS),ashi_daki=('rootman',1.5,MOSS),ashi_doro=('ashi_doro',1.9,BK),ashi_fue=('giant',1.3,W),ashi_fukurou=('archer',1.3,ASH),ashi_futakubi=('cormorant',1.9,BK),ashi_futamimi=('backpullers',1.25,GRN),ashi_gama=('fogtoad',1.9,MOSS),ashi_hiuchi=('hammerer',1.25,HOT),
 ashi_kabashira=('cinderfly',1.9,BK),ashi_kakashi=('ashi_tsubo',1.3,ASH),ashi_kama=('reedknight',1.4,RED),ashi_kame=('tickroller',1.9,MOSS),ashi_kawa=('tiderider',1.3,MOSS),ashi_kiri=('drifter',1.9,W),ashi_kuchi=('knight',1.35,BK),ashi_manegoe=('mourner',1.35,GRN),ashi_moe=('emberbird',1.9,HOT),
 ashi_moguri=('potocto',1.7,GRN),ashi_mukade=('chainworm',1.8,MOSS),ashi_nakigo=('saltstatue',1.9,ASH),ashi_nure=('frostwolf',1.8,GRN),ashi_orusu=('giant',1.5,GRN),ashi_sagi=('heron',1.7,ASH),ashi_shizumi=('netter',1.45,MOSS),ashi_tenbin=('elite',1.4,BRZ),ashi_tsuna=('headsman',1.25,ASH),
 ashi_tsunoshika=('cindergoat',1.9,MOSS),ashi_ukihitsugi=('handcrawler',1.6,ASH),ashi_unagi=('eelbell',1.6,BK),ashi_yaso=('monk',1.4,BK),
 kuro_dora=('ashi_tsubo',1.8,BRZ),kuro_futakuchi=('backpullers',1.3,HOT),kuro_hachinosu=('cinderfly',1.9,GLS),kuro_haizakura=('rootman',1.4,HOT),kuro_hakari=('elite',1.4,BK),kuro_hatanushi=('cormorant',1.9,ASH),kuro_hien=('tiderider',1.35,ASH),kuro_hinowa=('ama',1.35,HOT),
 kuro_homura=('hound',1.9,HOT),kuro_kagura=('giant',1.25,BRZ),kuro_kamegame=('tickroller',1.9,HOT),kuro_kanatoko=('handcrawler',1.6,BK),kuro_kataware=('icehusk',1.4,BRZ),kuro_kyokaku=('kani',1.9,BK),kuro_nozoki=('laundress',1.35,BK),kuro_okamado=('slagcrab',1.9,HOT),kuro_omohiki=('chainworm',1.9,BRZ),
 kuro_omoto=('cindergoat',1.9,HOT),kuro_rokkaku=('sumi',1.75,BK),kuro_sakai=('giant',1.4,BK),kuro_saku=('spear',1.3,RED),kuro_shiranui=('lurelight',1.7,HOT),kuro_sunabashiri=('sandfin',1.9,BK),kuro_susutobi=('emberbird',1.9,BK),kuro_tozuna=('netter',1.5,BRZ),kuro_tsurara=('knight',1.35,ICE),
 kuro_yadori=('saltcrab',1.8,BRZ),kuro_yamawari=('headsman',1.3,BK),kuro_yashiro=('archer',1.35,ASH),kuro_yuge=('mourner',1.35,W),
 oto_dokumi=('ama',1.4,GRN),oto_funadaiku=('sumi',1.6,BRZ),oto_hakarite=('elite',1.35,BRZ),oto_hanjite=('chamberknight',1.4,BK),oto_hikoku=('nagare',1.45,ASH),oto_honeban=('tickroller',1.9,W),oto_hyoro=('fogtoad',1.9,ASH),oto_igatamori=('ashi_tsubo',1.7,BRZ),oto_ishikudaki=('knight',1.6,ASH),
 oto_kamaban=('hammerer',1.55,GRN),oto_kokumori=('giant',1.25,BRZ),oto_kuroko=('mourner',1.3,BK),oto_menzoroe=('reedknight',1.35,W),oto_migakare=('saltstatue',1.8,GLS),oto_minamo=('rimeweaver',1.7,BK),oto_mizukagami=('knight',1.3,GLS),oto_mizukatsugi=('giant',1.35,GRN),oto_mizuyari=('rootman',1.25,MOSS),
 oto_narisokone=('saltcrab',1.7,BRZ),oto_nayose=('chainworm',1.8,W),oto_netsugyou=('gutterbeast',1.8,HOT),oto_rouban=('elite',1.6,BK),oto_sakasa=('ashghoul',1.6,ASH),oto_senshu=('drifter',1.8,BRZ),oto_shironuno=('laundress',1.4,W),oto_shitahime=('cagebird',1.8,W),oto_shujin=('backpullers',1.35,BK),
 oto_sokosarai=('handcrawler',1.7,MOSS),oto_tsuchimori=('headsman',1.45,BK),
 sake_agito=('sumi',1.3,RED),sake_chochin=('lurelight',1.9,GLS),sake_hige=('potocto',1.35,BK),sake_horiko=('holeseal',1.6,ASH),sake_ikari=('elite',1.25,BRZ),sake_kagetsuru=('cormorant',1.9,BK),sake_karaoi=('tickroller',1.8,RED),sake_katahou=('nagare',1.35,W),sake_kudaki=('kani',1.5,RED),
 sake_kurageko=('belljelly',1.4,W),sake_machi=('handcrawler',1.4,GLS),sake_matagi=('giant',1.6,ASH),sake_mizuban=('headsman',1.25,GRN),sake_mokuzu=('mourner',1.3,MOSS),sake_muna=('frostwolf',1.6,RED),sake_nagoriou=('axe',1.4,BRZ),sake_namazu=('sandfin',1.9,MOSS),sake_naori=('ama',1.3,RED),
 sake_sekimori=('giant',1.25,GRN),sake_sencho=('elite',1.45,W),sake_sentou=('spear',1.3,BRZ),sake_surechigai=('knight',1.25,BK),sake_tachio=('chainworm',1.7,GLS),sake_teru=('laundress',1.35,BRZ),sake_uke=('chamberknight',1.35,BRZ),sake_umibotoke=('ashi_doro',1.9,SALT),sake_uro=('hammerer',1.5,BK),
 sake_usuhiki=('backpullers',1.4,ASH),sake_uzunomi=('diver',1.5,GLS),
 shimo_fukuro=('heron',1.5,W),shimo_gakutai=('ringer',1.45,RED),shimo_hashiramori=('rimeweaver',1.7,ICE),shimo_honui=('handcrawler',1.5,W),shimo_hoshi=('monk',1.35,BK),shimo_kadomori=('knight',1.35,ICE),shimo_kagee=('ashghoul',1.4,BK),shimo_kibasagashi=('frostwolf',1.9,ICE),shimo_kizuchi=('sumi',1.5,ASH),
 shimo_kurobi=('rootman',1.25,BK),shimo_kurotama=('tickroller',1.7,BK),shimo_kyuninme=('axe',1.35,ICE),shimo_motozuna=('chainworm',1.8,ASH),shimo_mukaibi=('sandfin',1.9,ICE),shimo_nemurigi=('saltstatue',1.9,ICE),shimo_nokiba=('giant',1.25,ICE),shimo_nuite=('chainworm',1.6,ICE),shimo_nukumori=('fogtoad',1.8,ICE),
 shimo_okurizutsu=('archer',1.3,BK),shimo_ooana=('holeseal',1.9,BK),shimo_oshite=('giant',1.4,BK),shimo_shigure=('elite',1.5,ICE),shimo_takiura=('laundress',1.5,ICE),shimo_toketa=('gutterbeast',1.7,W),shimo_tomori=('cormorant',1.9,W),shimo_udegi=('reedhands',1.9,BK),shimo_yomi=('belljelly',1.8,ICE),
 shimo_yukizumi=('giant',1.6,W),shimo_zou=('backpullers',1.3,ICE),
 shio_anchorite=('headsman',1.25,SALT),shio_bellgiant=('giant',1.5,BRZ),shio_captain=('elite',1.8,BK),shio_choir=('monk',1.4,W),shio_coffinlord=('backpullers',1.5,BK),shio_cragcrab=('saltcrab',1.9,ASH),shio_ferryman=('spear',1.45,ASH),shio_gatekeeper=('knight',1.6,BK),shio_gullking=('bonegull',1.9,ASH),
 shio_heron=('heron',1.8,W),shio_houndmaster=('hound',1.7,SALT),shio_kilnmaster=('hammerer',1.4,HOT),shio_lampbearer=('ringer',1.6,HOT),shio_lancer=('tiderider',1.5,SALT),shio_melt=('slug',1.9,SALT),shio_mirage=('cinderfly',1.8,SALT),shio_netmother=('sumi',1.6,SALT),shio_raker=('netter',1.45,SALT),
 shio_ribwarden=('handcrawler',1.5,W),shio_saltbull=('cindergoat',1.9,SALT),shio_salteater=('tickroller',1.9,SALT),shio_sandray=('sandfin',1.6,ASH),shio_scribe=('ashghoul',1.45,W),shio_spoonman=('axe',1.4,SALT),shio_stiltpair=('heron',1.4,BRZ),shio_toller=('elite',1.4,SALT),
 shio_twins=('saltstatue',1.45,SALT),shio_whalecaller=('mourner',1.5,BK))
HP={'giant':430,'reedhands':84,'headsman':520,'rootman':380,'hammerer':265,'eelbell':260,'chamberknight':270,'tiderider':230,'lurelight':210,'backpullers':190,'sandfin':190,'elite':190,'drifter':176,'handcrawler':175,'holeseal':168,'slagcrab':165,'ashi_doro':165,'saltcrab':150,'gutterbeast':150,'tubeworm':150,'reedknight':140,'fogtoad':138,'ashi_tsubo':135,'rimeweaver':132,'cindergoat':130,'knight':130,'mourner':128,'cliffeater':126,'slug':120,'belljelly':120,'tickroller':118,'kani':118,'netter':118,'chainworm':118,'heron':112,'sumi':112,'icehusk':108,'potocto':96,'monk':96,'saltstatue':96,'ashghoul':96,'ama':92,'diver':84,'frostwolf':82,'cormorant':74,'cagebird':72,'axe':72,'laundress':70,'spear':64,'ringer':62,'nagare':62,'emberbird':60,'archer':58,'bonegull':52,'hound':46,'cinderfly':40}
if __name__=='__main__':
    D=kinds(); BS={}; use=collections.defaultdict(collections.Counter); need=set(); reg={}
    for p in glob.glob(R+'/design/bosses/*.json'):
        j=json.load(open(p)); L=j if isinstance(j,list) else j.get('bosses') or list(j.values()); BS.update({b['id']:b['name'] for b in L if isinstance(b,dict) and b.get('id')})
    for p in glob.glob(R+'/design/regions/*.json'):
        J=json.load(open(p))
        for s in J.get('sites',[]):
            for f in s.get('foes',[]):
                if f['k'] not in D and not f['k'].startswith('mura_'): need.add(f['k']); reg.setdefault(f['k'],J['id']); use[J['id']][f['k']]+=1
    out={}; bad=[]
    for k,v in N.items():
        if k in D: continue
        e=dict(k=v[0],sc=v[1],dmg=v[4] if len(v)>4 else 1,hp=v[3] if len(v)>3 else 1)
        if len(v)>2: e['tint']=v[2]
        out[k]=e
    for k,v in B.items():
        i='boss_'+k
        if i in D: continue
        want=1150+260*(v[1]-1.25)/.65; out[i]=dict(k=v[0],sc=v[1],dmg=round(1.15+.35*(v[1]-1.25)/.65,2),hp=round(min(14,max(3,want/HP[v[0]])),1),tint=v[2],boss=1,name=BS.get(i,k))
        if i.endswith(('ashi_kuchi','kuro_hakari')): out[i].update(hp=13 if i.endswith('ashi_kuchi') else 10.5,pz=1.5)  # 避ける機械で 28〜31 秒と短すぎた二人（docs/119 §17）
    bad+=['代わりが無い '+k for k in need if k not in out]+[f'{k}：体が無い {e["k"]}' for k,e in out.items() if e['k'] not in D]
    for r in use:
        c=collections.Counter(); bs=collections.Counter()
        for k,n in use[r].items():
            if k in out: (bs if k.startswith('boss') else c)[out[k]['k']]+=n
        t=sum(c.values()); w=[(k,round(100*n/t)) for k,n in c.most_common(3)]; print(r,'代わる敵',t,'多い体',w,'主',sum(bs.values()),'重なる体',[(k,n) for k,n in bs.items() if n>1])
        two=[(out[a]['k'],out[a]['sc'],out[a]['tint']) for a in use[r] if a.startswith('boss') and a in out]; bad+=[f'{r} 主の見た目が同じ {x}' for i,x in enumerate(two) if x in two[:i]]
    print('表',len(out),'要る',len(need),'問題',bad)
    if bad: sys.exit(1)
    js='// 体の無い敵と主の代わり（自動で書き出す。直す所は design/regions/oto_src/stand.py）。本物の体が FOES に入れば、game.js はそちらを使う\n// k 代わりの体 ／ sc 大きさ ／ dmg・hp 倍率 ／ tint 色 ／ 主は boss と元の名\nexport const STAND = {\n'+'\n'.join('  '+k+': '+json.dumps(e,ensure_ascii=False).replace('"k"','k').replace('"sc"','sc').replace('"dmg"','dmg').replace('"hp"','hp').replace('"tint"','tint').replace('"boss"','boss').replace('"name"','name')+',' for k,e in out.items())+'\n};\n'
    open(R+'/game/js/.stand.tmp','w').write(js); os.replace(R+'/game/js/.stand.tmp',R+'/game/js/stand.js'); print('書いた')
