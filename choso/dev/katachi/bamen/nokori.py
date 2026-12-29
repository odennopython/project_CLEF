#!/usr/bin/env python3
"""直した後の検査（docs/81 §8）：nokori.py <組み立てた形> <zensu の出力> <shita の出力>　形の底が地面（石像・奇物も含む）から 25cm 超離れている物を、訳ごとに数える"""
import json,base64,sys,re,numpy as np
from collections import Counter
G=sys.argv[1]+'/assets/'; J=json.load(open(sys.argv[2])); Q=json.load(open(sys.argv[3])); F=lambda a,t: np.frombuffer(base64.b64decode(a),t); kj=json.load(open(G+'world/k.json')); ev=json.load(open(G+'env.json')); K=J['kinds']
lo=np.array([(kj[k]['lo'][1] if k in kj and 'lo' in kj[k] else ev[k]['z'][1] if k in ev and 'z' in ev[k] else 0) for k in K]); d=F(J['d'],'<f4').reshape(-1,8); s=F(J['s'],'<f4'); k=d[:,0].astype(int); nm=np.array(K)[k]; y=d[:,3]; g=np.maximum(d[:,4],d[:,6]); f=F(Q['f'],'u1'); w=F(Q['w'],'<f4'); r=np.array(J['r'])[k]*s
so=y+lo[k]*s-g; uki=so>.25; mizu=(w>g+.1)&(so+g<w+.8); yuka=(f&2)>0; ita=(f&4)>0; kake=np.array([bool(re.match(r'(bell|banner|lantern|rope|chain|flag|cage|net_wall|sus_|gake_|v_|mura_)',a)) for a in K])[k]
rest=uki.copy(); print('全部',len(k),'底が25cm超離れる',uki.sum())
for n,q in(('水に浮く・水の上',mizu),('床・板道の上',yuka),('ほかの物の上',ita),('吊る・掛ける・渡す物と建物の部品',kake),('屋内',(f&1)>0),('作り込んだ升',d[:,7]>0)): print('　',n,(rest&q).sum()); rest&=~q
print('　訳の付かない物',rest.sum(),'小物',(rest&(r<2.6)).sum(),Counter(nm[rest]).most_common(40)); i=np.where(rest)[0]; [print('　　',nm[j],d[j,1:3].round(1),'底',so[j].round(2),'大きさ',r[j].round(1)) for j in i[np.argsort(-so[i])][:int(sys.argv[4]) if len(sys.argv)>4 else 25]]
