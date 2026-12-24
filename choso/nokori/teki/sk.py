import numpy as np; C='/tmp/claude-0/s/678062605581/scratchpad/hero/c/'
d=np.load(C+'skel.npz'); b=np.load(C+'body0.npz')['v']; print(b.min(0),b.max(0)); print(d['v'].min(0),d['v'].max(0),d['t'].shape)
for i,n in enumerate(d['names']):
    v=d['v'][d['id']==i]
    if len(v) and any(k in n for k in('skull','femur','tibia','humer','ulna','radius','pelvis','scap','clav','rib','spine','vert','stern','foot','hand','jaw','mand')): print(n,len(v),v.min(0).round(3),v.max(0).round(3))
s=np.load(C+'skskull.npz')['v'],np.load(C+'skull2.npz')['v']; print([ (x.min(0),x.max(0)) for x in s]); j=np.load(C+'jaw.npz')['v']; print(j.min(0),j.max(0)); h=np.load(C+'head1.npz')['v']; print(h.min(0),h.max(0))
