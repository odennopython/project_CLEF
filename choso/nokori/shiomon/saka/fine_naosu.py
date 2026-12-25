"""tools/fine.py の最後で、段の面の上と下の種類をそろえる（soroeru.py を呼ぶ）。二度回しても同じ。 python fine_naosu.py <choso の道>"""
import sys,os,shutil
H=os.path.dirname(os.path.abspath(__file__));R=sys.argv[1]+'/tools/';p=R+'fine.py';s=open(p,encoding='utf8').read()
a="        if self.t: log('細かい地面'"
b="        if self.t:      # 段の面の上と下の升で種類が違うと、石積みを岩が縦に突き抜けて見える\n            for f in sorted(glob.glob(os.environ.get('FINE_DIR',root+'/design/fine')+'/*.npz')):      # 札 ishi の升は石積み\n                z=np.load(f)\n                if 'ishi' not in z: continue\n                for j,i in zip(*np.nonzero(z['ishi'])):\n                    a=round((float(z['x0'])+i*.5+H0)*2); b=round((float(z['z0'])+j*.5+H0)*2)\n                    for tx in {a//64,(a-1)//64}:\n                        for tz in {b//64,(b-1)//64}:\n                            if (tx,tz) in self.t and 0<=a-tx*64<=64 and 0<=b-tz*64<=64: self.M[self.t.index((tx,tz))][b-tz*64,a-tx*64]=1\n            import soroeru; M_,n_=soroeru.soroeru(self.t,self.HQ,np.stack(self.M)); self.M=list(M_); log('段の面の種類をそろえた 石積みへ',n_[0],'岩へ',n_[1])\n"
if b not in s:
    assert s.count(a)==1; s=s.replace(a,b+a); compile(s,p,'exec'); open(p+'.tmp','w',encoding='utf8').write(s); os.replace(p+'.tmp',p); print('書いた',p)
shutil.copy(H+'/soroeru.py',R+'soroeru.py')
