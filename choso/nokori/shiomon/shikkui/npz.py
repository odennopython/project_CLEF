import sys,json,numpy as np
A,pre=sys.argv[1:3]
K=json.load(open(A+'/kit.json'))
for n in sys.argv[3:]:
    e=K[n];b=open(f"{A}/{e['f']}",'rb').read();v,i,o=e['v'],e['i'],e['o'];np.savez(f'/tmp/claude-0/s/678062605581/scratchpad/tomo/shiomon/kit/kitc/tmp_{pre}_{n}.npz',P=np.frombuffer(b,'<f4',v*3,o).reshape(-1,3),N=np.frombuffer(b,'i1',v*4,o+v*12).reshape(-1,4),U=np.frombuffer(b,'<u2',v*2,o+v*16).reshape(-1,2),I=np.frombuffer(b,'<u2',i,o+v*20).astype('u4'),g=json.dumps(e['g']))
