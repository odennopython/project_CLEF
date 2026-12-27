# 名を替える（moji/na.py、docs/47-na.md）
import sys,re,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../moji')); sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import na; D=sys.argv[1]
rd=lambda f: open(D+'/'+f,encoding='utf8').read()
def wr(f,s): open(D+'/'+f,'w',encoding='utf8').write(s)
def r(f,L):
    s=rd(f)
    for a,b,*n in L: assert s.count(a)==(n[0] if n else 1),(f,s.count(a),a); s=s.replace(a,b)
    wr(f,s)
N=na.NUSHI
r('lords.js',[("'渡し守ヤソ'","'%s'"%N['boss_ashi_yaso']),("'水鏡の双騎士'","'%s'"%N['boss_oto_mizukagami']),("'炉抱きのカグラ'","'%s'"%N['boss_kuro_kagura']),("'底荷のウロ'","'%s'"%N['boss_sake_uro']),("'帰らずのシグレ'","'%s'"%N['boss_shimo_shigure']),("'鐘聴きのオルス'","'%s'"%N['boss_ashi_orusu'])])
r('itsutsu.js',[("'首傾げのホウ'","'%s'"%N['boss_ashi_fukurou']),("'型抱きのモリ'","'%s'"%N['boss_oto_igatamori']),("'髪長のモクヨ'","'%s'"%N['boss_sake_mokuzu']),("'足裏のサキガケ'","'%s'"%N['boss_shimo_zou'])])
r('sao.js',[("'客待ちのサオ'","'%s'"%N['boss_shio_ferryman'])]); r('creatures_beasts.js',[("'砂呑みのハサ'","'%s'"%N['boss_kuro_kyokaku'])]); r('creatures.js',[("'鐘負い蟹'","'%s'"%N['boss_ashi_kaneo']),("'臼背負い'","'%s'"%N['boss_ashi_usu'])])
r('foes.js',[("'消えずの灯 ハルヴァン'","'%s'"%N['boss_salt'])])
for f in ('oldrek.js','game.js'): r(f,[("'錨の司教オルドレク'","'%s'"%N['boss_oldrek']),("'錨の司教、潮へ還る'","'国沈めの司教、潮へ還る'")])
s=rd('stand.js')
for k,v in {**{'boss_'+k:v for k,v in na.KATAKI.items()},**N}.items():
    s,n=re.subn(r'(\b%s: \{[^\n]*?\bname: ")[^"]*'%k,lambda m: m.group(1)+v,s)
    if n!=1 and k[5:] in na.KATAKI: print('代わりの体に無い',k,n)
wr('stand.js',s)
g=rd('guide.js'); i=g.index('export const GOALS'); j=g.index('\n',i); L=g[i:j]
for a,b in (('消えずの灯 ハルヴァン','boss_salt'),('鐘聴きのオルス','boss_ashi_orusu'),('水鏡の双騎士','boss_oto_mizukagami'),('炉抱きのカグラ','boss_kuro_kagura'),('底荷のウロ','boss_sake_uro'),('帰らずのシグレ','boss_shimo_shigure')): assert L.count(a)==1; L=L.replace(a,N[b])
wr('guide.js',g[:i]+L+g[j:])
for f in ('guide.js','map.js','kitae.js','owari.js','michishirube.js','game.js'):
    s=rd(f); n=0
    for a,b in na.CHI.items(): n+=len(re.findall(r"(?<=['・])%s(?=['・])"%a,s)); s=re.sub(r"(?<=['・])%s(?=['・])"%a,b,s)
    wr(f,s); print(f,n,end=' ')
r('watashi.js',[("na: '船着き場'","na: '舟着き場'")]) if 0 else None
print()
