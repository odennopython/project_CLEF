# 本編の js へ、気になる物の名を書き足す。目印が一つに決まらなければ何も書かずに止まる。もう入っている物は飛ばす。 python ate_js.py <js の道> [kani,oto,ie,hashi,hata]
import sys,os,re
D=sys.argv[1]; W=(sys.argv[2] if len(sys.argv)>2 else 'kani,oto,ie').split(',')
#  名：(mech の型, ファイル, 半径, 説明)
T={'kani':('kanikan','kani',6,'蟹の担ぐ棺の漁師'),'oto':('ooto','oto',9,'砂の大戸の家族'),'ie':('tsuriie','ie',7,'吊り家の弟子'),'hashi':('hashigo','hashigo',14,'継ぎ足す梯子の大工'),'hata':('kagamihata','hata',30,'鏡を植えた父')}
def one(s,a,b,f):
    if s.count(a)!=1: sys.exit(f'元が変わっている：{f} の目印「{a[:60]}」が {s.count(a)} 個（何も書いていない）')
    return s.replace(a,b)
S={n:open(f'{D}/{n}',encoding='utf8').read() for n in('mech.js','foes.js','game.js')}; m,f,g=S['mech.js'],S['foes.js'],S['game.js']
for k in W:
    ty,fi,r,se=T[k]
    if f"mech/{fi}.js'" not in m:
        L=re.findall(r"^import .* from '\./mech/[^\n]*\n",m,re.M)
        if not L: sys.exit('mech.js の import が見つからない')
        m=one(m,L[-1],L[-1]+f"import {{ {ty} }} from './mech/{fi}.js';\n",'mech.js'); m=one(m,'act, hitsugi, nokosu',f'act, hitsugi, nokosu, {ty}','mech.js'); m=one(m,'const RAD = { ',f'const RAD = {{ {ty}: {r}, ','mech.js')
    if f"mech/{fi}.js'" not in f:
        L=re.findall(r"^import [^\n]*\n",f,re.M); f=one(f,L[-1],L[-1]+f"import {{ install as {k}_ }} from './mech/{fi}.js'; // {se}\n",'foes.js'); f=one(f,'roku(HITO_)',f'roku(HITO_), {k}_(HITO_)','foes.js')
if 'd.tooi' not in m: m=one(m,'Math.min(230, R + 75)','Math.min(230, R + 75), ...s.mech.map(d => +d.tooi || 0) /* tooi：この仕掛けだけ、遠く（m）から動かして描く */','mech.js')
if 'M.d.tooi' not in m: m=one(m,'dist(P, M.x, M.z) < 170 + Math.max(M.r, M.w, M.l)','dist(P, M.x, M.z) < (+M.d.tooi || 170 + Math.max(M.r, M.w, M.l))','mech.js')
# 動く物の上で閉じた時：仕掛けの側が、岸の足場を続きの場所として書いておく（hozon.js）
if 'dai9' not in g: g=one(g,'&& !mount?.riding) S.at = [','&& !mount?.riding) S.at = P.dai9 > T - .5 ? P.ki9 : [','game.js')
for n,s in(('mech.js',m),('foes.js',f),('game.js',g)):
    if s!=S[n]: open(D+'/'+n+'.tm','w',encoding='utf8').write(s); os.replace(D+'/'+n+'.tm',D+'/'+n)
print('js：書き足した',','.join(W))
