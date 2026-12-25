"""焼いた fine.bin へ、札 ishi（design/fine/*.npz）と種類そろえを当てる（tools/fine.py に入れた物と同じ）。 python fine_ishi.py <fine.bin> <design/fine>"""
import sys,glob,zlib,numpy as np
from fine_yomi import F;from soroeru import soroeru;from fine_kaku import pack
f=F(sys.argv[1]);M=f.M.copy();n=0
for p in glob.glob(sys.argv[2]+'/*.npz'):
    z=np.load(p)
    if 'ishi' not in z: continue
    for j,i in zip(*np.nonzero(z['ishi'])):
        a=round((float(z['x0'])+i*.5+2560)*2);b=round((float(z['z0'])+j*.5+2560)*2)
        for tx in{a//64,(a-1)//64}:
            for tz in{b//64,(b-1)//64}:
                k=f.ix.get((tx,tz))
                if k is not None and 0<=a-tx*64<=64 and 0<=b-tz*64<=64: M[k,b-tz*64,a-tx*64]=M[k,b-tz*64,a-tx*64]&192|1;n+=1
O,r=soroeru(f.t.astype(int),f.H,M);b=bytearray(zlib.decompress(open(sys.argv[1],'rb').read(),-15));k=len(f.t);o=4+k*2+2*k*4225;b[o:o+k*4225]=O.astype(np.uint8).tobytes();open(sys.argv[1],'wb').write(pack(bytes(b)));print('種類そろえ：札',n,'石積みへ・岩へ・元の食い違い',r)
