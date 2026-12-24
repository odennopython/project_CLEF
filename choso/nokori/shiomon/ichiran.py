import sys;sys.argv=['x','/tomo/x']
src=open('hako.py').read().split("if __name__=='__main__'")[0];exec(src)
from PIL import Image,ImageDraw,ImageFont
F=lambda s:ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf',s)
COL={WOOD:(150,138,118),THORN:(120,96,62),STONE:(196,190,178),SALT:(238,240,238),DARK:(78,66,54)}
def draw(n,W,H,yaw=.55,pit=.32):
    im=Image.new('RGB',(W,H),(250,249,245));D=ImageDraw.Draw(im);T=[(c,t) for c,L in MD[n].P.items() for t in L];cy,sy,cp,sp=math.cos(yaw),math.sin(yaw),math.cos(pit),math.sin(pit)
    R=lambda p:(p[0]*cy-p[2]*sy,p[1]*cp-(p[0]*sy+p[2]*cy)*sp,p[1]*sp+(p[0]*sy+p[2]*cy)*cp);P=[[R(v) for v in t[:3]] for _,t in T];xs=[v[0] for p in P for v in p];ys=[v[1] for p in P for v in p];k=min((W-24)/(max(xs)-min(xs)),(H-24)/(max(ys)-min(ys)));ox=W/2-(max(xs)+min(xs))/2*k;oy=H/2+(max(ys)+min(ys))/2*k
    man=[(max(xs),0)]
    for (c,t),p in sorted(zip(T,P),key=lambda q:sum(v[2] for v in q[1])):
        nn=R(t[3]);
        if nn[2]<=0: continue
        l=max(0,nn[0]*-.45+nn[1]*.75+nn[2]*.35);D.polygon([(ox+v[0]*k,oy-v[1]*k) for v in p],fill=tuple(int(q*(.42+.6*l)) for q in COL[c]))
    x=14;D.rectangle([x,H-14-1.75*k,x+.5*k,H-14],fill=(170,40,40));return im
L=[('hk_ibara','茨の壁　胴（三通り）','7×5.2×14.9','5','300m〜0.5m','柴の一本ずつと、伝って落ちる塩水。束の向きが段ごとに違う。塩で白く固まった古い束と、黒く濡れた新しい束。上の樋と歩ける板','箱ひとつ（上は歩ける。登れる）','12,000／遠 600'),
('hk_ibara_mon','茨の壁　門','7×5.2×14.9','1','300m〜0.5m','口は幅4.2m・高さ5m（塩の車が通る）。石の柱に車の擦れ、頭の上からも滴る','柱二つ・上の胴','14,000／遠 700'),
('hk_ibara_owari','茨の壁　崩れた端','7×5.2×14→3.6','1','200m〜0.5m','柱だけ残る所、束が滑り落ちた山。上から下りられる段になる','段ごとに四つ','9,000／遠 500'),
('hk_kamaya','釜屋（戦いの場。中が見える）','15.8×12.4×9.4','1','150m〜1m','煙の抜ける二段の屋根。真ん中に釜の台と鉄の平釜（4.2×3.2m）、口に火。床は塩で白い。梁に煤','柱12・台・奥の壁二枚。屋根は抜ける','18,000／遠 1,200'),
('hk_kura','塩蔵（中に入る）','10.6×9.4×4.4','1','80m〜0.5m','岩の切り込みに石の屋根。棚に袋。名札の替わった三つの袋。外の壁に爪の跡','壁五枚・屋根（歩ける）・棚','12,000'),
('hk_ie_a','掘った家の表　三通り','5.8×7.2×3.7','1ずつ','60m〜0.5m','岩を掘った部屋の口。戸口・窓・庇が三軒とも違う。中に、三つの釘の板（二つは沖の側、自分のだけ陸の側）','壁・屋根（歩ける）・寝台','8,000×3'),
('hk_hakari','秤屋と大秤','10.4×11×6.1','1','200m〜0.5m','前へ突き出た6mの腕と皿二つ。腕と皿は動くので、別の部品に分ける（敵が使う）','柱4・奥の壁。腕は当たり無し','10,000＋腕 2,500'),
('hk_toi','木の樋（まっすぐ・口）','4.1×0.8×3','12','60m〜1m','塩の筋、継ぎ目の漏れ、縄の留め','無し','900／600')]
W,H=1500,1500;im=Image.new('RGB',(W,H),(250,249,245));D=ImageDraw.Draw(im);D.text((30,20),'塩門の峠「三つ余った席」　要る部品（便13・B）',font=F(30),fill=(20,20,20));D.text((30,62),'赤い棒は人の背（1.75m）。寸法は 幅×奥行き×高さ（m）。面の数は三角の数の目安。質感は今ある物だけ（timber_grey・thatch・stone・salt・timber_tar）で足りる。',font=F(17),fill=(70,70,70))
def wrap(t,n): return [t[i:i+n] for i in range(0,len(t),n)]
for i,(n,na,sz,ko,mi,ch,at_,me) in enumerate(L):
    x=30+(i%2)*735;y=100+(i//2)*285;D.rectangle([x,y,x+715,y+272],outline=(200,195,185));im.paste(draw(n,300,262),(x+4,y+5));tx=x+312;D.text((tx,y+10),na,font=F(20),fill=(150,30,30));yy=y+40
    for k,v in(('大きさ',sz+'　×'+ko),('見る距離',mi),('近くで見る面',ch),('当たり',at_),('三角',me)):
        D.text((tx,yy),k,font=F(14),fill=(120,110,100))
        for q in wrap(v,19 if k=='近くで見る面' else 19): D.text((tx+92,yy),q,font=F(15),fill=(25,25,25));yy+=20
        yy+=5
y=100+4*285+8
T=['九つ目：待った石。5.6×1×0.12m を二枚。浜の列の足もとの敷石。十一人分の足の窪み。八つには足が在り、真ん中の三人分は空で、水が溜まる。道はこの三人分の真ん中を通る。見る距離 8m〜0.5m。1,500。当たり無し。',
'今ある物で足りる：煙出し（chimney 45m を岩に添わせる）、潮汲みの櫓 shio_yagura、塩の山、塩袋、天秤棒、畑の熊手、潮口、舫い杭、荷車、起重機、薪。',
'体（敵の班へ）：釜焚き・浜子・秤の女と、列の八人（今の塩の人の形を元に、立つ・腰を下ろす・荷に寄りかかるの三通り。近づいて列を乱すまで動かない）。',
'三角の合計は約16万（目安。釜屋と壁が一度に入る所で約10万。70m より遠くは粗い形に替える）。描画の命令は、質感5つにまとめて、部品一つにつき最大5。']
for t in T:
    for j,q in enumerate(wrap(t,82)): D.text((30,y),('・' if j==0 else '　')+q,font=F(17),fill=(30,30,30));y+=25
    y+=5
im.crop((0,0,W,y+20)).save('ichiran.png');print(y)
