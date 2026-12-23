import sys,time,os
from dsl import *
import sake
KIND.update({'ama':('spear',),'kusari':('axe',),'nagare':('axe',),'tsuribi':('monk',),'same':('diver',),'sumi':('monk',),'kani':('hound',)})
def go(): 
    sake.go(); R=sake.R
    for s in R.sites: s.old=1
    for f in ('sake_a.txt','sake_b.txt','sake_c.txt','sake_d.txt','sake_e.txt','sake_f.txt'):
        if os.path.exists(f): load(R,f,3,'rock1 rock2 rock3')
    return R
if __name__=='__main__':
    t0=time.time(); R=go(); only=sys.argv[1:]; bad=0
    for s in R.sites:
        k=s.id.split('_',1)[1]
        if only and k not in only and not (only[0]=='new' and not hasattr(s,'old')): continue
        try: e,i=check(s)
        except Exception as ex: e,i=[f'例外 {ex}'],{}
        bad+=len(e)
        if e or (only and only[0]!='new'): print(s.id,s.name,'部品',len(s.build),i,'\n    '+'\n    '.join(e) if e else '')
    print('拠点',len(R.sites),'誤り',bad,round(time.time()-t0,1))
    if only and only[0]!='new': 
        for s in R.sites:
            if s.id.split('_',1)[1] in only: draw(s,f"pl_{s.id.split('_',1)[1]}.png")
