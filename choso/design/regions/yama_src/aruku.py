"""刻んだ山道を、本編と同じ決まりで全部歩く（登りと下り、左右に 0.8m ずらして）。詰まる所を出す"""
from yama import *; import pickle; O='/tmp/claude-0/s/678062605581/scratchpad/outer/'; D=np.load(O+'yama.npz'); h=np.ascontiguousarray(D['h'].astype(F)); T=[t for t in pickle.load(open(O+'yama_T.pkl','rb')) if t['p'] is not None]; bad=[]; tot=0; st_=ctypes.c_float(); wh=np.zeros(2,F)
for t in T:
    q=t['q'][::2]
    for rv in(0,1):
        Q=np.ascontiguousarray((q[::-1] if rv else q).astype(F))
        for off in(-.8,0,.8):
            for v in(1.6,5.):
                m=C.walk(PF(h),N,PF(Q),len(Q),fl(v),fl(off),ctypes.byref(st_),PF(wh)); tot+=1
                if m<len(Q): bad.append((t['reg'],t.get('sid'),rv,off,v,np.round(wh).tolist(),round(m/len(Q),2)))
import collections; print('ずれごと',collections.Counter(b[3] for b in bad),'速さ',collections.Counter(b[4] for b in bad),'下り/上り',collections.Counter(b[2] for b in bad)); print('歩いた',tot,'詰まった',len(bad),collections.Counter(b[1] or '頂' for b in bad).most_common(12)); u=collections.Counter(tuple(b[5]) for b in bad); print(len(u),'か所',u.most_common(12)); pickle.dump(bad,open(O+'yama_bad.pkl','wb'))
rd=np.ascontiguousarray((D['path']>.35).astype(np.uint8)); mv=np.load(HERE+'/moto.npz'); L=sites(); r0=np.zeros((N,N),np.uint8); r1=r0.copy(); 
for lim in(.7,1.2):
    C.reach(PF(np.ascontiguousarray(mv['h'])),PB(np.ascontiguousarray((mv['path']>.35).astype(np.uint8))),N,fl(ST),fl(lim),fl(-60),PB(r0)); C.reach(PF(h),PB(rd),N,fl(ST),fl(lim),fl(-60),PB(r1)); land=h>.8; M=D['M']>.5; at_=lambda r:np.mean([r[int((z+H0)/2),int((x+H0)/2)] for *_,x,z,_r in L]); print('傾き',lim,'までで道から歩ける：陸 %.0f%%→%.0f%%　山 %.0f%%→%.0f%%　拠点 %.0f%%→%.0f%%'%tuple(100*v for v in(r0[land].mean(),r1[land].mean(),r0[M].mean(),r1[M].mean(),at_(r0),at_(r1))))
