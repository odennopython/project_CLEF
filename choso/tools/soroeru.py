"""細かい地面の種類をそろえる：段の面の上と下の升で種類が違うと、石積みを岩が縦に突き抜けて見える。高さは変えない。
低い石垣と高い崖の両方に掛かる升は、見える面の長い方へ寄せる（崖に一筋だけ石積みが立つのを防ぐ）。
fine.py の Fine.__init__ の最後（崖のタイルを足した後）から呼ぶ形。ここでは焼いた fine.bin へ直に当てる。 python soroeru.py 元.bin 先.bin"""
import sys,zlib,numpy as np
from scipy.ndimage import binary_dilation
HITO=(1,2,3,4,5,8,10,11)      # 人の手の入った地面（1 石積み 2 道 3 石畳 4 畑 5 溝 8 貝殻 10 土間 11 砂）
def soroeru(t,H,M,takai=4.6,hikui=.9):
    """t：[(tx,tz)]、H,M：[n,65,65]。隣のタイルの一列も見る。返り値は新しい M と、変えた升の数"""
    ix={(int(a),int(b)):k for k,(a,b) in enumerate(t)};O=M.copy();n=[0,0,0]
    for k,(a,b) in enumerate(t):
        a,b=int(a),int(b);h=np.full((67,67),np.nan);m=np.zeros((67,67),int);h[1:66,1:66]=H[k];m[1:66,1:66]=M[k]&63
        for da,db,d,s in((-1,0,np.s_[1:66,0],np.s_[:,63]),(1,0,np.s_[1:66,66],np.s_[:,1]),(0,-1,np.s_[0,1:66],np.s_[63,:]),(0,1,np.s_[66,1:66],np.s_[1,:])):
            q=ix.get((a+da,b+db))
            if q is not None: h[d]=H[q][s];m[d]=M[q][s]&63
        I=np.zeros((67,67),bool);W=I.copy();ci=np.zeros((67,67));cw=ci.copy();TK=np.zeros((67,67),bool);hit=np.isin(m,HITO)
        # 石畳や土間の端が岩の升で終わっている所（内側は人の地面で平ら）：端の升も人の地面とみて、下の面を石積みにする
        R7=m==7;hx=np.zeros((67,67),bool)
        for s0,s1 in((np.s_[:-1,:],np.s_[1:,:]),(np.s_[:,:-1],np.s_[:,1:])): p=np.nan_to_num(np.abs(h[s0]-h[s1]),nan=9.)<.45;hx[s0]|=p&hit[s1];hx[s1]|=p&hit[s0]
        hit|=R7&hx
        for s0,s1 in((np.s_[:-1,:],np.s_[1:,:]),(np.s_[:,:-1],np.s_[:,1:])):
            dh=np.abs(h[s0]-h[s1]);f=np.nan_to_num(dh)>=hikui;up=h[s0]>h[s1];hu=np.where(up,hit[s0],hit[s1]);any_=hit[s0]|hit[s1];sand=(m[s0]==11)|(m[s1]==11);n[2]+=int((f&any_&~sand&(m[s0]!=m[s1])).sum())
            i=f&(dh<=takai)&(hu|(m[s0]==1)|(m[s1]==1))&~sand;w=f&any_&~i&~sand;I[s0]|=i;I[s1]|=i;W[s0]|=w;W[s1]|=w;dh=np.nan_to_num(dh);tk=f&(dh>takai);TK[s0]|=tk;TK[s1]|=tk;ci[s0]+=dh*i;ci[s1]+=dh*i;cw[s0]+=dh*w;cw[s1]+=dh*w
        T=I&W;I&=~(T&(cw>ci));W&=~I;c=O[k];q=c&63;i=I[1:66,1:66]&(q!=1);w=W[1:66,1:66]&hit[1:66,1:66]&(q!=7);n[0]+=int(i.sum());n[1]+=int(w.sum());c[i]=(c[i]&192)|1;c[w]=(c[w]&192)|7;O[k]=c;o1=(c&63)==1;o1=binary_dilation(o1,iterations=2);e=o1&TK[1:66,1:66]&((c&63)==0)|o1&TK[1:66,1:66]&((c&63)==6);c[e]=(c[e]&192)|7;n[1]+=int(e.sum());O[k]=c
    # 石垣の裾の、平らなのに岩の升：石積みの下の方へ茶色い染みになって出る。周りの平らな地面の種類へ戻す
    Q=O.copy()
    for k,(a,b) in enumerate(t):
        a,b=int(a),int(b);h=np.full((69,69),np.nan);m=np.full((69,69),-1)
        for da in(-1,0,1):
            for db in(-1,0,1):
                q=ix.get((a+da,b+db))
                if q is None: continue
                x0,x1=max(0,2+da*64),min(69,2+da*64+65);z0,z1=max(0,2+db*64),min(69,2+db*64+65);sl=np.s_[z0-2-db*64:z1-2-db*64,x0-2-da*64:x1-2-da*64];h[z0:z1,x0:x1]=H[q][sl];m[z0:z1,x0:x1]=O[q][sl]&63
        for j,i in zip(*np.nonzero(m[2:67,2:67]==7)):
            v=h[j+1:j+4,i+1:i+4]
            if np.nanmax(np.abs(v-h[j+2,i+2])[[0,1,1,2],[1,0,2,1]])>.45 or not(m[j+1:j+4,i+1:i+4]==1).any(): continue
            w=m[j:j+5,i:i+5][(np.abs(h[j:j+5,i:i+5]-h[j+2,i+2])<.6)&(m[j:j+5,i:i+5]!=7)&(m[j:j+5,i:i+5]!=1)&(m[j:j+5,i:i+5]>=0)];Q[k][j,i]=(Q[k][j,i]&192)|(np.bincount(w).argmax() if len(w) else 0);n[3:]=[(n[3] if len(n)>3 else 0)+1]
    return Q,n
if __name__=='__main__':
    from fine_yomi import F
    f=F(sys.argv[1]);print('高い桁の種類',np.unique(f.M>>6));O,n=soroeru(f.t,f.H,f.M);b=bytearray(zlib.decompress(open(sys.argv[1],'rb').read(),-15));k=len(f.t);o=4+k*2+2*k*4225;b[o:o+k*4225]=O.astype(np.uint8).tobytes();c=zlib.compressobj(9,zlib.DEFLATED,-15);open(sys.argv[2],'wb').write(c.compress(bytes(b))+c.flush());_,n2=soroeru(f.t,f.H,O);print('食い違う面の組',n[2],'→',n2[2],'石積みへ',n[0],'岩へ',n[1])
