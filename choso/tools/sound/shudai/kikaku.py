# 譜面の点検：強拍で和音の外に居る音、対旋律との半音のぶつかり
from shudai import *
N='C C# D Eb E F F# G Ab A Bb B'.split()
for k,d in T.items():
    for n in 'AB':
        L,_=mel(d[n]); C,_=chd(d[n+'c']); o=[]
        for b,dd,p in L:
            c=next(c for c in C if c[0]<=b<c[0]+c[1])
            if p%12 not in c[4] and (dd>=1.5): iv=(p-c[2])%12; o.append(f"{b:g}拍 {N[p%12]}/{N[c[2]]} 根から{iv}")
        print(k,n,'最高',max(x[2] for x in L),'最低',min(x[2] for x in L),'｜'.join(o))
    A,_=mel(d['A']); V=mel(d['ctr'])[0]
    print('  対旋律のぶつかり',[ (b,N[p%12],N[q%12]) for b,dd,p in A for b2,d2,q in V if b2<=b<b2+d2 and dd>=1 and abs(p-q)%12 in (1,11)])
