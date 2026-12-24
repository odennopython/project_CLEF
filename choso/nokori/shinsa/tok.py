import sys,time; sys.path.insert(0,'/home/user/project_CLEF/choso/tools/review')
import jikki as J, numpy as np
r=J.rd('/tmp/claude-0/s/678062605581/scratchpad/shinsa/g12/③a.jpg'); t=J.arasu(r,.35,1); a,b=J.Y(t),J.Y(r)
for n,f in (('edges',lambda:J.edges(b)),('saika',lambda:J.saika(a,b)),('giza',lambda:J.giza(a)),('amime',lambda:J.amime(a,1/.35)),('wa',lambda:J.wa(a,b)),('dan',lambda:J.dan(a))):
    q=time.time(); v=f(); print(n,round(time.time()-q,2),v if n!='edges' else v.mean(),flush=True)
