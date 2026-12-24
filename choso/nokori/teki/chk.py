import sys; sys.path.insert(0,'/home/user/project_CLEF/choso/tools/foes'); from parts import *; import pv
K=load(*[f[:-4] for f in sorted(os.listdir(WORK)) if f.startswith(sys.argv[1]+'_')])
for d in K.p:
    q=d['lq']; o=pv.tomesh('x',d['lv'],q); n=int((3+(q[:,2]!=q[:,3])).sum())
    if len(o.data.loops)!=n: print(d['name'],len(q),n-len(o.data.loops), 'dup',len(q)-len({tuple(sorted(set(x))) for x in q.tolist()}),'degen',sum(len(set(x))<3 for x in q.tolist()), 'uniq<4 non-tri',sum(len(set(x))==3 and x[2]!=x[3] for x in q.tolist()))
