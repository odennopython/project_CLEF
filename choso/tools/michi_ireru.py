"""michi.bin の一つの行き先だけを入れ替える：python3 tools/michi_ireru.py <今の michi.bin> <焼き直した michi.bin> <行き先,…> <出す>　足場は焼き直した方"""
import gzip,sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import michi_hanare as M
O,_=M.yomu(sys.argv[1]);A,an=M.yomu(sys.argv[2])
for k in sys.argv[3].split(','): O[M.IDS.index(k)]=A[M.IDS.index(k)]
K=len(O);b=bytearray([77,50,K,1])
for i in range(M.T):
    for k in range(K):
        f=O[k][i];l=O[k][i-1] if i%M.N else 8;b.append(0 if k and f==O[k-1][i] else 1 if f==l else f+2)
b+=an;open(sys.argv[4],'wb').write(gzip.compress(bytes(b),9,mtime=0));print(len(b),os.path.getsize(sys.argv[4]))
