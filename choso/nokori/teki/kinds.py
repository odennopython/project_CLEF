import re,json,collections
src=''.join(open('game/js/'+f).read() for f in('creatures.js','creatures_beasts.js','creatures_jobs.js')); K=set(re.findall(r"\bdef\('([a-z_0-9]+)'",src)); K|=set(re.findall(r"FOES\.([a-z_0-9]+) = ",src)); 
import glob
for f in glob.glob('game/js/**/*.js',recursive=True):
    t=open(f).read(); K|=set(re.findall(r"\bdef\('([a-z_0-9]+)', \{",t)); K|=set(re.findall(r"FOES\['?([a-z_0-9]+)'?\] = \{",t))
K|={'knight','archer','monk','diver','giant','icehusk','saltstatue','nagare','laundress','resident','axe','spear','elite','boss_oldrek','boss_salt','mura_chichi','mura_haha','mura_ami','mura_kan','mura_kagi'}
print(sorted(K))
i=json.load(open('game/assets/world/index.json')); c=collections.Counter(); m=collections.Counter()
for s in i['sites']:
    for f in s.get('foes',[]): c[f['k']]+=1; m[f['k']]+=f['k'] not in K
print('全',sum(c.values()),'まだ無い',sum(m.values())); print([(k,n) for k,n in m.most_common() if n and not k.startswith('boss')]); print('無いボス',sum(n for k,n in m.items() if k.startswith('boss')))
import sys; sys.path.insert(0,'tools'); import deai
print('deai で無い種類',{k for r in deai.REG.values() for L in r.values() if isinstance(L,list) for k in L}-K)
