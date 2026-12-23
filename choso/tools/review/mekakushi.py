#!/usr/bin/env python3
"""便の採点の目隠し：今の版・前の版・わざと悪くした画を混ぜ、名前を伏せて並べる。
使い方：python tools/review/mekakushi.py <今の便の番号> <前の便の番号> <置き場> [--waru 悪くする数] [--mae 混ぜる前の版の数]
  置き場/NN.jpg（852x393、左上に番号）・一覧_n.jpg（6枚ずつ）・質問.md ／ 鍵は 置き場_kagi.json（採点を書き終えるまで開かない）
悪くした画の作り方は毎回でたらめに一つ：物の少ない地面を一面に貼る／光を平らにする／遠くの霞を消して切り抜きにする／岩や壁の目を縦に引き伸ばす
限界：カメラの距離が前の版と違う便では、版の違いが距離で見抜けてしまう。その便は、作った経緯を知らない別の採点役に渡すこと"""
import sys,os,json,random,glob
Q='''# 採点のお願い

この置き場にある画だけを見て採点してください。ほかの場所のファイルや文書は開かないでください。作り手の説明は無く、あなたの目が基準です。
画は、三人称の刃の戦いの遊び（スマホの横画面）を、主人公の後ろのカメラで撮った物です。01〜{N}.jpg が一枚の画、連続_1〜{M}.jpg が0.2秒おきの12コマです。一覧_*.jpg は同じ画を6枚ずつ並べた物です。
**中には、わざと悪くした画が混ざっています。**ほめる必要はありません。点に迷ったら低い方を付けてください。

## 一枚の画（01〜{N}）：次の10個に1〜5を付ける
1＝作り直し　2＝目に付く欠陥　3＝市販の小品並み　4＝記憶に残る　5＝この一枚で遊びたくなる
| 印 | 問い | 1 の姿 | 3 の姿 | 5 の姿 |
|---|---|---|---|---|
| C1 | 土地に見えるか | 平らな板に物 | 起伏はあるが、水と岩の筋が無い | 水がどう流れ、どこが崩れたか言える |
| C2 | 物がそこに生えているか | 浮く・刺さる | 接しているだけ | 根もとに時間が溜まっている |
| C3 | 主役が一つか | 目が迷う | 言われれば分かる | 一秒で目が行き、次に行く先も分かる |
| C4 | 遠さ | 切り抜き | 霞んでいる | 何km先か、体で分かる |
| C5 | 光 | 一様 | 明暗はある | 光が行き先と気配を語る |
| C6 | 素材 | 引き伸ばし・のっぺり | 近くで崩れる | 触った感じが浮かぶ |
| C7 | 語り | 何も分からない | 人が居たと分かる | 誰が、最後に何をしたか想像できる |
| C8 | 行きたいか | どこへも | 道なりに | 三か所以上を指せて、行けそうに見える |
| C10 | 見た事があるか | どこかの既製品 | 整っているが借り物 | この世界でしか見ない |
| C11 | ここから20秒以内に、何をしに行くか言えるか | 何も無い | 一つ言える | 三つ言えて迷う |

## 一枚ごとの、もう一つの問い：行ってみたいと思う物を指せるか
画の中で「あそこへ行ってみたい」と思う物の名前を、見えた言葉で書いてください（例：右奥の丘の上の壊れた塔）。最大三つ、行きたい順に。それぞれに、画のどの辺りかと、なぜ行きたいかを短く。
**無ければ空にしてください。**「奥の山」「草地」のように、どこにでもある物は書かないでください。何か分からない影も書かないでください。

## 連続画（連続_1〜{M}）
C9 動いているか：1＝静止画　3＝草だけ揺れる　5＝風・水・布・煙・敵が一つの息で動く

## 返し方
`答え.json` をこの置き場に書いてください。形：
{"01":{"点":{"C1":2,"C2":3,…,"C11":1},"根拠":{"C1":"左下の地面。同じ板の模様が続く",…},"行きたい物":[{"名":"右奥の丘の上の壊れた塔","どこ":"右上","なぜ":"煙が出ている"}],"壊れ":"主人公が見えない、など。無ければ空","悪くした画だと思うか":false},…,"連続_1":{"点":{"C9":3},"根拠":{"C9":"…"}}}
- 根拠は「画のどの辺りの、何を見てそう付けたか」。書けない点は付けない（その印を抜く）。
- 同じ場所の画が二枚ある事があります。それぞれ別に付けてください。
'''
from PIL import Image,ImageDraw,ImageEnhance,ImageFilter,ImageOps
now,prev,out=sys.argv[1:4]; nb=int(sys.argv[sys.argv.index('--waru')+1]) if '--waru' in sys.argv else 4; H=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../docs/stage/'); V=json.load(open(H+'views.json')); ids=[v['id'] for v in V['画'] if v.get('便',1) and not v.get('確認')]+[v['id'] for v in V['世界']]; PIC=lambda b,i:next((f for f in(f'{H}bin{b}/{i}.jpg',f'/tmp/claude-0/s/678062605581/scratchpad/shinsa/g{b}/{i}.jpg') if os.path.exists(f)),None); YB=json.load(open('/tmp/claude-0/s/678062605581/scratchpad/shinsa/yobi8.json')) if '--yobi' in sys.argv else []; ids+=[v['id'] for v in YB]; ids=[i for i in ids if '--only' not in sys.argv or i in sys.argv[sys.argv.index('--only')+1].split(',')]; nm=int(sys.argv[sys.argv.index('--mae')+1]) if '--mae' in sys.argv else 10; R=random.Random(int.from_bytes(os.urandom(4),'big')); L=[]
def warui(im):
    w,h=im.size; e=max(1,round(w/852)); z=lambda v:v*e; k=R.choice(['地面を貼る','光を平らに','霞を消す','引き伸ばす'])
    if k=='地面を貼る':
        t=im.crop((w//2+z(80),h-z(90),w//2+z(240),h-z(10))); q=im.copy(); [q.paste(t if (x//z(160)+y//z(80))%2 else ImageOps.mirror(t),(x,y)) for y in range(h*45//100,h,z(80)) for x in range(0,w,z(160))]; m=Image.new('L',(w,h),0); dm=ImageDraw.Draw(m); dm.rectangle((0,h*56//100,w,h),fill=225); dm.rounded_rectangle((z(325),z(120),z(435),h-z(20)),z(40),fill=0); return Image.composite(q,im,m.filter(ImageFilter.GaussianBlur(z(9)))),k
    if k=='光を平らに': return ImageEnhance.Color(Image.blend(im,ImageOps.autocontrast(ImageOps.equalize(im)).point(lambda v:90+v*70//255),.62)).enhance(.75),k
    if k=='霞を消す':
        q=ImageEnhance.Contrast(im).enhance(1.9); m=Image.new('L',(w,h),0); ImageDraw.Draw(m).rectangle((0,0,w,h*48//100),fill=255); return Image.composite(q,im,m.filter(ImageFilter.GaussianBlur(z(6)))),k
    a=R.choice([0,w-z(300)]); t=im.crop((a,h//3,a+z(300),h//3+z(34))).resize((z(300),h*3//4),Image.BICUBIC); q=im.copy(); q.paste(t,(a,h//5)); m=Image.new('L',(w,h),0); ImageDraw.Draw(m).rectangle((a-z(20) if a==0 else a+z(20),h//4,a+z(280) if a==0 else w+z(20),h*7//8),fill=255); return Image.composite(q,im,m.filter(ImageFilter.GaussianBlur(z(14)))),k
for b,tag in((now,'今'),(prev,'前')):
    for i in (ids if tag=='今' else R.sample([i for i in ids if PIC(b,i)],min(nm,len([i for i in ids if PIC(b,i)])))):
        f=PIC(b,i)
        if f: L.append((i,tag,'',Image.open(f).convert('RGB')))
for i,t,_,im in R.sample([q for q in L if q[1]=='今'],min(nb,sum(q[1]=='今' for q in L))): q,k=warui(im); L.append((i,'悪',k,q))
R.shuffle(L); os.makedirs(out,exist_ok=True); [os.remove(f) for f in glob.glob(out+'/*.jpg')]; key={}; S=[]
for n,(i,t,k,im) in enumerate(L,1):
    im=im if im.size==(1704,786) else im.resize((852,393)); d=ImageDraw.Draw(im); d.rectangle((0,0,34,18),fill=(0,0,0)); d.text((5,3),f'{n:02d}',fill=(255,255,255)); im.save(f'{out}/{n:02d}.jpg',quality=88); key[f'{n:02d}']=[i,t,k]; S.append(im)
for a in range(0,len(S),6):
    M=Image.new('RGB',(852*2+6,393*3+12)); [M.paste(im.resize((852,393)),((j%2)*858,(j//2)*399)) for j,im in enumerate(S[a:a+6])]; M.save(f'{out}/一覧_{a//6:02d}.jpg',quality=84)
def SEQ(b,v):
    f=f'{H}bin{b}/連続_{v}.jpg'
    if os.path.exists(f): return Image.open(f).convert('RGB').resize((1720,600))
    F=sorted(glob.glob(f'/tmp/claude-0/s/678062605581/scratchpad/shinsa/g{b}/{v}_[0-9][0-9].jpg'))
    if len(F)<8: return None
    M=Image.new('RGB',(1720,600)); [M.paste(Image.open(g).resize((426,196)),((n%4)*430,(n//4)*200)) for n,g in enumerate(F[:12])]; return M
q=[(v,b,SEQ(b,v)) for b in(now,prev) for v in('③a','⑤b')]; q=[x for x in q if x[2]]; R.shuffle(q)
for n,(v,b,im) in enumerate(q,1): im.save(f'{out}/連続_{n}.jpg',quality=90); key[f'連続_{n}']=[v,'今' if b==now else '前','']
open(out+'/質問.md','w').write(Q.replace('{N}',str(len(L))).replace('{M}',str(len(q))))
json.dump(key,open(out.rstrip('/')+'_kagi.json','w'),ensure_ascii=False,indent=0); print(len(L),'枚',out)
