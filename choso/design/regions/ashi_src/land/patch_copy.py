"""boxes.py <写し> kit の後に使う：箱の形・当たり・足場だけを差し替える（世界は焼き直さない）。 patch_copy.py <写しの根>"""
import sys,json
W=sys.argv[1].rstrip('/')+'/'; p=W+'game/assets/world/index.json'; I=json.loads(open(p).read().replace('NaN','1')); K=json.load(open(W+'design/kit.json'))['modules']
a={k for k in I['kit'] if k.startswith('kuchi_')}; b={k for k in K if k.startswith('kuchi_')}
if a!=b: print('顔ぶれの差',sorted(a^b))
for k in a&b: q=K[k]['bbox']; I['kit'][k].update(col=K[k]['col'],plat=K[k]['plat'],size=q,r=round(sum(v*v for v in q)**.5/2,2))
json.dump(I,open(p,'w'),ensure_ascii=False,separators=(',',':'))
