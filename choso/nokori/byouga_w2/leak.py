# 束にする・しないの境と、描く側の境の食い違いを、世界の全部の置き方で数える
import json,struct,zlib,collections
C='/home/user/project_CLEF/choso/game/assets/world/'; d=json.load(open(C+'index.json')); K=d['kinds']; kit=d['kit']; pk=json.load(open(C+'k.json')); kj=json.load(open(C+'../kit.json')); env=json.load(open(C+'../env.json'))
b=zlib.decompress(open(C+'inst.bin','rb').read(),-15); off=struct.unpack('<401I',b[:1604]); cnt=collections.Counter(); mx=collections.defaultdict(float)
for i in range(off[400]):
    o=1604+i*20; k=struct.unpack_from('<H',b,o+16)[0]; s=struct.unpack_from('<H',b,o+6)[0]/8192; cnt[k]+=1; mx[k]=max(mx[k],kit.get(K[k],{}).get('r',1.5)*s)
no=[K[k] for k in cnt if K[k] not in kj and K[k] not in env]; print('種類',len(cnt),'形の無い種類',no[:20],len(no))
print('束に入る半径なのに kit に無い（描かれない）',[K[k] for k in cnt if kit.get(K[k],{}).get('r',9)<2.6 and K[k] not in kj][:20])
print('小さい種類で、拡大して 15.4m を超える',[ (K[k],round(mx[k],1)) for k in cnt if kit.get(K[k],{}).get('r',9)<2.6 and mx[k]>15.4])
print('小さい種類で 向きの箱 ±16m を超える',[ (K[k],round(mx[k],1)) for k in cnt if mx[k]>15.9 and kit.get(K[k],{}).get('r',9)<2.6])
