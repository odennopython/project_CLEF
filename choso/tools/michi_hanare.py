"""光の筋と石畳の筋の隔たり：python3 tools/michi_hanare.py <michi.bin> <ISHI=.12 で焼いた物> <path.u8（2561x2561 の道の図）> [隔たり m]
会う順（docs/100 §8）に、前の主の所から次の主の所まで、光の筋を辿る。石畳を強く好む筋から離れる所を並べる"""
import gzip,sys,math
D=[(1,0),(-1,0),(0,1),(0,-1),(1,1),(1,-1),(-1,1),(-1,-1)];N=512;T=N*N;IDS=['shio_lighthouse','ashi_miya','oto_naien','kuro_tatara','sake_tei','shimo_fleet','最後の鐘','船','oto_mizuban','shima_mura']
def yomu(f):
    b=gzip.decompress(open(f,'rb').read());K=b[2];F=[bytearray(T) for _ in range(K)];o=4
    for i in range(T):
        for k in range(K):
            v=b[o];o+=1;F[k][i]=F[k-1][i] if v==0 else ((F[k][i-1] if i%N else 8) if v==1 else v-2)
    return F,b[o:o+T]
def suji(F,k,x,z):
    i,j=round((x+2555)/10),round((z+2555)/10);P=[(i*10-2555,j*10-2555)]
    for _ in range(1500):
        c=F[k][j*N+i]
        if c>7:break
        i+=D[c][0];j+=D[c][1];P.append((i*10-2555,j*10-2555))
    return P
if __name__=='__main__':
    A,_=yomu(sys.argv[1]);B,_=yomu(sys.argv[2]);pa=open(sys.argv[3],'rb').read();G=float(sys.argv[4]) if len(sys.argv)>4 else 60
    nagasa=lambda P:sum(math.dist(P[i],P[i+1]) for i in range(len(P)-1))
    def isi(p,r=12):
        a,b=round((p[0]+2560)/2),round((p[1]+2560)/2);R=r//2
        return any(pa[(b+v)*2561+a+u]>90 for v in range(-R,R+1,2) for u in range(-R,R+1,2) if 0<=a+u<2561 and 0<=b+v<2561)
    for n,k,s in [('塩（塩門から）','shio_lighthouse',(-991,1538)),('葦','ashi_miya',(-1149,1700)),('溺れ都','oto_mizuban',(-2060,811)),('喉','sake_tei',(-130,188)),('灰','kuro_tatara',(160,-650)),('塩（灰から）','shio_lighthouse',(1789,183)),('雪','shimo_fleet',(790,2100))]:
        P=suji(A,IDS.index(k),*s);Q=suji(B,IDS.index(k),*s);print(f"## {n}　光 {nagasa(P):.0f}m（石畳の上 {100*sum(map(isi,P))/len(P):.0f}%）　石畳の筋 {nagasa(Q):.0f}m（{100*sum(map(isi,Q))/len(Q):.0f}%）")
        cur=None
        for q in Q+[None]:
            d=min(math.dist(q,p) for p in P) if q else 0
            if q and d>=G: cur=cur or [q,q,0,0]; cur[1]=q; cur[2]=max(cur[2],d); cur[3]+=isi(q)
            elif cur:
                L=math.dist(cur[0],cur[1])
                if cur[3]>=3: print(f"  石畳 {cur[0]} → {cur[1]}　最大 {cur[2]:.0f}m 離れる　光に会わない石畳 約{cur[3]*11}m")
                cur=None
