# 強敵の体（assets/nana）と、七挺櫓の得物を、組んだ形へ入れる
import json,os,shutil,sys
O=sys.argv[1]+'/assets'; N='/tmp/claude-0/s/678062605581/scratchpad/omoi/nana/'; A=O+'/arsenal'
def oku(a,b): os.path.exists(b) and os.remove(b); shutil.copy(a,b)
os.makedirs(O+'/nana',exist_ok=True)
os.makedirs(O+'/yoroi/i',exist_ok=True)
import glob
for f in glob.glob(N+'yo/*.bin')+glob.glob(N+'yo/*.json'):
    if os.path.basename(f)!='raw.bin': oku(f,O+'/yoroi/'+os.path.basename(f))
for f in glob.glob(N+'yo/i/*.webp'): oku(f,O+'/yoroi/i/'+os.path.basename(f))
for k in ('ryuu','toudai','nagi'):
    for e in ('bin','json'): oku(f'{N}{k}.{e}',f'{O}/nana/{k}.{e}')
p=A+'/pick.json'; J=json.load(open(p,encoding='utf8')); W=J['weapon']
# id: (名, 種類, 元にする武器, 段, 威力の倍, 癖k, 癖v, 文, 技, 土地, 相性)
D={'sokotsuki':('底着き','anchor','ryuujin',4,1.14,'root',.9,'連撃の最後に敵を拘束'),'katakaji':('片舵','colossal','ookaji',4,1.18,'guardhold',.7,'溜め中、正面からの被ダメージ|-70%'),'hobashira':('折れ帆柱','greatspear','senkan',4,1.12,'ext',.22,'連撃の最後に間合いが延長'),'modorimori':('戻り銛','harpoon','tomoshibi',4,1.16,'pull2',.9,'突き命中時、敵を引き寄せ'),'funagui':('船喰い','greatsword','kanetachi',4,1.16,'leech',9,'与ダメージによる体力回復'),'honui':('帆縫い','spear','makiito',4,1.16,'echo',.45,'攻撃に遅れて二撃目が発生'),'ondo':('音頭','greathammer','houkou',4,1.14,'beat',.6,'振り終わりに合わせた攻撃の威力|+60%'),
 'noubi':('野火','drawblade','oborozuki',5,1.16,'ember',22,'攻撃で敵に着火'),'taruhi':('垂氷','drawblade','oborozuki',5,1.05,'frost',22,'攻撃を重ねると凍結'),'enrai':('遠雷','drawblade','oborozuki',5,1.10,'run',.5,'走り攻撃の威力|+50%'),'hikishio':('引潮','drawblade','oborozuki',5,1.34,'drawwave',1,'溜め攻撃で斬撃を射出')}
KR=sorted({json.dumps([w['class'],w['trait'],w['answers'][0]['text'] if w.get('answers') else ''],ensure_ascii=False) for w in W.values()})
if len(sys.argv)>2: print('\n'.join(KR)); sys.exit()
B={'sokotsuki':'boss_ro1','katakaji':'boss_ro2','hobashira':'boss_ro3','modorimori':'boss_ro4','funagui':'boss_ro5','honui':'boss_ro6','ondo':'boss_ro7','noubi':'boss_ya1','taruhi':'boss_ya2','enrai':'boss_ya3','hikishio':'boss_ya4'}
for i,(na,cl,mo,ti,k,tk,tv,tx) in D.items():
    b=json.loads(json.dumps(W[mo])); assert b['class']==cl,(i,b['class']); m=json.load(open(f'{N}w/{i}.json')); m=m.get('m',m); b.update(id=i,name=na,tier=ti,dmg=round(b['dmg']*k,1),poise=round(b['poise']*k,1),m=m); b.pop('yori',None)
    if tk: b['trait']={'k':tk,'v':tv}; b['answers']=[{'by':'癖','k':tk,'text':tx}]
    W[i]=b; J['boss'][B[i]]=['w',i]; oku(f'{N}w/{i}.bin',f'{A}/w/{i}.bin'); oku(f'{N}i/{i}.webp',f'{A}/i/{i}.webp')
os.remove(p); json.dump(J,open(p,'w',encoding='utf8'),ensure_ascii=False,separators=(',',':')); print('七挺櫓の得物',len(D))
import subprocess; os.path.isdir(sys.argv[1]+'/vendor') and subprocess.run(['python3',N+'kenri.py',sys.argv[1]])
subprocess.run(['python3',N+'hata.py',sys.argv[1]])
