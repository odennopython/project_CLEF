"""いま本当に出せる敵の種類（MK・FOES・素材）を game から読み、出ない敵を数える"""
import re,os,json,collections,glob
R=os.path.dirname(os.path.abspath(__file__))+'/../../..'
def kinds():
    t='\n'.join(open(f'{R}/game/js/{f}').read() for f in('creatures.js','creatures_beasts.js','creatures_jobs.js')); A=lambda k: os.path.exists(f'{R}/game/assets/chars/{k}.json'); D=set()
    P=[(m.start(),m[1]) for m in re.finditer(r"\bdef\('([a-z_0-9]+)'",t)]+[(len(t),'')]
    for (i,n),(e,_) in zip(P[:-1],P[1:]):
        b=t[i:e]; q=b.find('make'); a=re.search(r"asset: *(null|'([a-z_0-9]+)')",b[:q if q>0 else 300]); k=a[2] if a else 'c_'+n
        if k is None or A(k): D.add(n)
    for f in glob.glob(f'{R}/game/js/*.js'):
        for m in re.finditer(r"FOES\.([a-z_0-9]+) *=",open(f).read()): D.add(m[1])
    for k in('knight','archer','monk','diver','giant','icehusk','saltstatue','nagare','laundress','boss_salt'):
        if A(k): D.add(k)
    return D|{'axe','spear','elite','boss_oldrek','hound','resident'}
if __name__=='__main__':
    D=kinds(); print(len(D),sorted(D)); T=[0,0,0,0]
    for p in sorted(glob.glob(f'{R}/design/regions/*.json')):
        J=json.load(open(p)); F=[f for s in J['sites'] for f in s.get('foes',[])]; b=[f for f in F if f['k'].startswith('boss')]; n=[f for f in F if not f['k'].startswith('boss')]; x=[f for f in n if f['k'] not in D]; y=[f for f in b if f['k'] not in D]; T[0]+=len(n);T[1]+=len(x);T[2]+=len(b);T[3]+=len(y)
        em=sum(1 for s in J['sites'] if s.get('foes') and not any(f['k'] in D for f in s['foes'])); print(J['id'],'敵',len(n),'出ない',len(x),'主',len(b),'出ない',len(y),'誰も出ない拠点',em,collections.Counter(f['k'] for f in x).most_common(6))
    print('計 敵',T[0],'出ない',T[1],'主',T[2],'出ない',T[3])
