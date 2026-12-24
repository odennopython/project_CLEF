import sys,glob;sys.path.insert(0,'/home/user/project_CLEF/choso/tools/review');sys.dont_write_bytecode=True
import koware as K,numpy as np
from scipy import ndimage as N
SC='/tmp/claude-0/s/678062605581/scratchpad/'
for f in [SC+'r19/shikake/zip.jpg',SC+'r19/shikake/dune.jpg']+sorted(glob.glob(SC+'shinsa/g12/*.jpg'))+sorted(glob.glob(SC+'shinsa/g7/*.jpg')):
    a=K.rd(f);y=(a*np.array([.299,.587,.114])).sum(2); fl=N.maximum_filter(y,5)-N.minimum_filter(y,5); r=[]
    for t in(8,14,20): r.append(K.ookii(N.binary_opening((fl<4.5)&(y<t),iterations=2)))
    w=[K.ookii(N.binary_opening((fl<4.5)&(y>t),iterations=2)) for t in(240,249)]
    print(f.split('/')[-1],round(float(y.min()),1),'黒',r,'白',w,flush=True)
