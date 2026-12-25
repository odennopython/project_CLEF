"""忘れ鐘の穴の石積みの下の縁：T21 の fine.bin で、札の変わった節だけを書き直す"""
import sys,zlib,numpy as np;sys.path.insert(0,'/tmp/claude-0/s/678062605581/scratchpad/tomo/saka')
from fine_yomi import F;from soroeru import soroeru;from fine_kaku import pack
S='/tmp/claude-0/s/678062605581/scratchpad/tomo/';p=sys.argv[1];f=F(p);M=f.M.copy();a=np.load(S+'wasure/fine_mae.npz');b_=np.load(S+'wasure/fine/sake_wasure.npz');assert np.nanmax(abs(a['h']-b_['h']))<1e-6;n=[0,0]
for j,i in zip(*np.nonzero(((a['kind']==5)|(b_['kind']==5)|(b_['kind']==6))&(b_['kind']!=10))):
    c=1 if b_['kind'][j,i]==5 else 7;u=round((float(b_['x0'])+i*.5+2560)*2);v=round((float(b_['z0'])+j*.5+2560)*2)
    for tx in{u//64,(u-1)//64}:
        for tz in{v//64,(v-1)//64}:
            k=f.ix.get((tx,tz))
            if k is not None and 0<=u-tx*64<=64 and 0<=v-tz*64<=64: M[k,v-tz*64,u-tx*64]=M[k,v-tz*64,u-tx*64]&192|c;n[c==7]+=1
O,r=soroeru(f.t.astype(int),f.H,M);d=(O!=M);print('石積み・岩',n,'そろえで変わる節（全体）',int(d.sum()),r);O=M if '--sono' in sys.argv else O
b=bytearray(zlib.decompress(open(p,'rb').read(),-15));k=len(f.t);o=4+k*2+2*k*4225;b[o:o+k*4225]=O.astype(np.uint8).tobytes();open(sys.argv[2],'wb').write(pack(bytes(b)))
