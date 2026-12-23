"""自分で仮に付けた敵を、図鑑（design/bestiary.json）の種類へ。場所ごとの指定が先、無ければ既定"""
DEF=dict(oto_suikatsugi='gutterbeast',oto_shasei='inkpool',oto_teshoku='mourner',oto_kagomori='chainworm',oto_somete='laundress',oto_katsugite='bearer',oto_bunrei='taxman',oto_niwashi='royalivy',oto_shumoku='bellback',oto_tomori='mourner',oto_okeinu='lanternhound',oto_ishiku='crabhelm',oto_tsuji='ringer',oto_menya='noble')
AT={ # 場所: {仮の名か既存の名: [順に使う種類]}
's1':dict(oto_suikatsugi=['bellback']),'s3':dict(spear=['pikewall'],oto_okeinu=['ratflood','lanternhound'],oto_bunrei=['beggar']),'s4':dict(oto_okeinu=['ratflood']),'s5':dict(oto_suikatsugi=['laundress']),'s6':dict(archer=['gutterbeast']),
'w1':dict(oto_okeinu=['lanternhound']),'w3':dict(oto_somete=['laundress','laundress']),'w6':dict(knight=['pikewall']),
'e1h':dict(spear=['pikewall']),'e2':dict(oto_kagomori=['cranespider'],axe=['axe','axe']),'e5':dict(oto_kagomori=['gutterbeast']),'e7':dict(oto_kagomori=['headsman']),'e10':dict(oto_suikatsugi=['beggar']),'ex':dict(oto_okeinu=['lanternhound']),'e11':dict(oto_teshoku=['lanternhound']),
'c1':dict(archer=['cagebird']),'c2':dict(axe=['beggar','axe']),'c3':dict(oto_tomori=['choirtriad']),'c7':dict(knight=['lanternhound']),
'm1':dict(monk=['cagebird']),'m4':dict(knight=['taxman','knight']),'m5':dict(archer=['gutterbeast'],axe=['axe','beggar','axe']),'m6':dict(oto_okeinu=['ratflood']),
'k1':dict(knight=['noble'],spear=['spear']),'k5':dict(archer=['bellback']),'k6':dict(spear=['chainworm','spear']),'k7':dict(archer=['cagebird'],knight=['noble']),'kl':dict(oto_kagomori=['beggar']),'k9':dict(axe=['ringer']),'kn':dict(archer=['gutterbeast']),
'q1':dict(knight=['noble','noble','noble'],monk=['choirtriad']),'q3':dict(oto_niwashi=['royalivy'],archer=['cagebird']),'q4':dict(oto_teshoku=['chandelier','lanternhound'],archer=['chandelier'],knight=['noble','knight']),'q5':dict(oto_niwashi=['cagebird']),'q7':dict(knight=['pikewall']),
'n_foundry':dict(oto_okeinu=['chainworm'],oto_ishiku=['axe']),'n_quarry':dict(oto_ishiku=['cranespider','axe'],oto_okeinu=['lanternhound']),'n_court':dict(knight=['noble'],spear=['pikewall']),'n_garden':dict(oto_teshoku=['cagebird']),'n_crypt':dict(oto_tomori=['choirtriad','mourner']),
'n_cistern':dict(oto_suikatsugi=['gutterbeast','ratflood'],diver=['chainworm']),'n_granary':dict(oto_okeinu=['ratflood','ratflood','lanternhound']),'n_prison':dict(oto_tsuji=['ringer']),'n_shipyard':dict(oto_ishiku=['cranespider'],diver=['funamushi']),'n_hospice':dict(monk=['choirtriad'],oto_teshoku=['mourner','ringer']),
'n_kennel':dict(oto_okeinu=['lanternhound']),'n_haulway':dict(oto_ishiku=['axe','bearer']),'n_mudhut':dict(diver=['funamushi'],monk=['mourner']),'n_masoncamp':dict(oto_ishiku=['headsman','axe']),'n_ropecliff':dict(oto_teshoku=['cagebird']),'n_dormitory':dict(monk=['choirtriad','choirtriad']),
'n_quarantine':dict(oto_teshoku=['mourner']),'n_ferry':dict(diver=['funamushi']),'n_reedcut':dict(oto_niwashi=['spear'],diver=['funamushi']),'n_starstair':dict(knight=['noble']),'n_hives':dict(archer=['cagebird']),'n_aviary':dict(oto_niwashi=['cagebird','royalivy'],oto_teshoku=['cagebird']),'n_ropewalk':dict(oto_kagomori=['chainworm','cranespider']),
'n_mudmarket':dict(diver=['funamushi'],archer=['cagebird']),'n_boatgraves':dict(oto_tomori=['bonegull']),'n_oldlight':dict(diver=['funamushi'],oto_tomori=['mourner']),'n_customs':dict(oto_kagomori=['chainworm']),'n_scribes':dict(oto_shasei=['beggar']),'n_dryfish':dict(knight=['crabhelm','knight']),'n_singingsand':dict(diver=['bonegull']),
'n_sluicehouse':dict(diver=['funamushi'],oto_suikatsugi=['gutterbeast','bellback']),'n_vines':dict(oto_okeinu=['ratflood']),'n_flags':dict(axe=['pikewall']),'n_saltstation':dict(oto_kagomori=['chainworm']),'n_shanty':dict(oto_bunrei=['beggar']),'n_nightmarket':dict(oto_teshoku=['lanternhound','mourner']),'n_sunkpier':dict(diver=['funamushi','crabhelm']),
'n_armorfield':dict(knight=['crabhelm','knight'],oto_niwashi=['royalivy']),'n_waterguild':dict(oto_suikatsugi=['gutterbeast']),'n_windbreak':dict(archer=['ringer']),'n_paddy':dict(oto_somete=['laundress','mourner']),
'x_queue':dict(axe=['beggar','beggar','beggar']),'x_rinse':dict(monk=['choirtriad']),'x_wheels':dict(hound=['lanternhound','hound']),'x_bend':dict(archer=['gutterbeast']),'x_front':dict(archer=['noble'],spear=['spear','spear','taxman']),'x_orchard':dict(elite=['royalivy']),'x_intake':dict(axe=['chainworm']),'x_salt':dict(axe=['laundress'])}
def mapk(k,site,cnt):
    L=AT.get(site,{}).get(k); n=cnt.get((site,k),0); cnt[site,k]=n+1
    if L: return L[min(n,len(L)-1)]
    return DEF.get(k,k)
PT=dict(axe=1,spear=1.5,archer=2,monk=2,knight=2.5,hound=1,elite=4,giant=4.5,bellback=2,chandelier=2,cagebird=1.5,taxman=1.5,gutterbeast=1.5,choirtriad=2,chainworm=2,pikewall=3,noble=2.5,ratflood=1.5,laundress=1.5,cranespider=4,headsman=4,beggar=.5,lanternhound=1,royalivy=2,palanquin=4.5,inkpool=1.5,bearer=2,mourner=1,ringer=1.5,crabhelm=.5,bonegull=.5,funamushi=1.5,diver=1.5)
# 制服の言葉と北方風の名を、仕事と土地の言葉へ
WORD=[('王妃は鐘に入るのではなく、鐘から降りてくる','歌い手は鐘に入るのではなく、鐘から降りてくる'),('どの影にも同じ姓。王家のものだ','どの影にも同じ姓。丘の館の家の名だ'),('王妃','歌い手'),('歌い手の側','左の側'),('侍女','手燭持ち'),('女官','毒見の係'),('墓守','墓掘り'),('巨人','大男'),('番兵の棚','折れ角の棚'),('番兵','水番'),('騎士','盾番'),('精鋭','腕利き'),('司教','読み手'),('顔彫りのガロ','顔を彫り終えない石工'),('滝裏の一騎','滝の裏で待つ人'),('祈り解きのセド','床の名を直す人'),('戸守りのハル','扉の下を拭く人'),('塔守りの片割れ','止まった塔の当番'),('星指しのメル','同じ星を十二度測った人'),('背向けの見張り','外だけを見る当番'),('籠守り頭ゼド','籠の綱頭'),('稽古のロア','型を写す師匠'),('最後の旗のオルセ','旗を下ろさない家の人'),
('壺負いの刻守り ヴォーム','壺負いの刻番'),('鐘の舌 歌い手イサラ','鐘の舌にされた歌い手'),('槌守り ドグ','槌の下の番人'),('椅子へ注ぐ者 オルム','椅子へ水を注ぐ人'),('天秤の量り手 スカール','天秤の量り手'),('逆さ埋めの墓掘り ニド','逆さ埋めの墓掘り'),('煮釜の火番 カマド','煮釜の火番'),('水鏡の対 レトとレテ','水鏡の縁を守る二人'),('鋳型守 モル','鋳型を抱く人'),('石工頭 バルド','石切り場の親方'),('判じ手 ウルズ','椅子ごと動く判じ手'),('毒味役 サリィ','四つ色の毒味役'),('水やり女 フェン','根の張った水やり'),('骨番 トゥグ','寝台を負う骨番'),('水面の番 アメン','水面の番'),('兵糧番 ブロム','空袋を着た倉番'),('牢番 ゲイル','鍵を着た牢番'),('船大工 ヨルン','八つ道具の船大工'),('進水した船首像 エレ','進水を待つ船首像'),('白布の医師 ハーン','白布の医師')]
def words(s):
    for a,b in WORD: s=s.replace(a,b)
    return s

WORD+= [('戸を背負う囚人','戸の内と外の二人'),('騎乗','乗り')]
