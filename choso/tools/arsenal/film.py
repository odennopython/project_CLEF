"""look.mjs が書き出した動きを、体と本物の武器の形で一覧にする（描画は tools/motion/raster.c。画面は要らない）
  RASTER=…/raster.so tools/light.sh python3 tools/arsenal/film.py 入力.json 出力.jpg [枚数] [高さ] [見る向き side|q|cam|front]"""
import sys,os,json,numpy as np,ctypes; H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H+'/../motion'); import sheet; from sheet import L,P_,V,SI,SW,IDX,COL,N,VIEWS; from PIL import Image,ImageDraw,ImageFont
A=H+'/../../game/assets/arsenal/'; PK=json.load(open(A+'pick.json'))['weapon']
MC=np.array([(.80,.80,.79),(.40,.40,.41),(.88,.66,.30),(.46,.32,.20),(.32,.22,.16),(.62,.50,.32),(.88,.82,.66),(.92,.90,.86),(.24,.24,.27),(.60,.80,.90),(.80,.50,.42),(.45,.32,.30),(1,.76,.3),(.16,.42,.42),(.5,.48,.44),(.9,.4,.12)]); G={}
def mesh(i):
    if i not in G: e=PK[i]['m']; b=open(A+f'w/{i}.bin','rb').read(); v=e['v']; am=np.frombuffer(b,np.uint8,v*4,v*24).reshape(v,4); G[i]=(np.frombuffer(b,np.float32,v*3).reshape(v,3),(MC[am[:,0]&15]*(.8+.35*am[:,1:2]/255)).astype(np.float32),np.frombuffer(b,np.uint16,e['i'],v*28).astype(np.int32))
    return G[i]
D=json.load(open(sys.argv[1])); n=int(sys.argv[3]) if len(sys.argv)>3 else 12; h=int(sys.argv[4]) if len(sys.argv)>4 else 150; yaw,pit=VIEWS[sys.argv[5] if len(sys.argv)>5 else 'q']; w=int(h*1.15); im=np.full((len(D)*(h+14),w*n,3),46,np.uint8); Z=np.full(im.shape[:2],-1e9,np.float32); tx=[]
c=lambda a:np.ascontiguousarray(np.array(a,np.float32))
for r,d in enumerate(D):
    F=d['frames']; F=[F[i] for i in np.linspace(max(0,len(F)-1-int(len(F)*.999)),len(F)-1,n).round().astype(int)]
    for k,f in enumerate(F):
        a=np.radians(yaw); p=np.radians(pit); ez=np.array([np.sin(a)*np.cos(p),np.sin(p),np.cos(a)*np.cos(p)]); ex=np.array([np.cos(a),0,-np.sin(a)]); ey=np.cross(ez,ex); C=np.array(f['pos']); s=h/3.1; x0,y0=k*w+w/2,(r+1)*(h+14)-h*.16; cl=(k*w,r*(h+14)+14,(k+1)*w,(r+1)*(h+14)); Lt=ez*.5+ey*.75-ex*.45; Lt/=np.linalg.norm(Lt)
        def T(P,I,col): P=c(P); L.tris(len(I),P_(I),P_(P),P_(c(col)),P_(c(C)),P_(c(ex)),P_(c(ey)),P_(c(ez)),ctypes.c_float(s),ctypes.c_float(x0),ctypes.c_float(y0),*cl,im.shape[1],P_(Z),P_(im),P_(c(Lt)))
        q=C+np.array([[-2,-.01,-2],[2,-.01,-2],[2,-.01,2],[-2,-.01,2]]); T(q,np.array([0,2,1,0,3,2],np.int32),np.full((4,3),.30)); g=np.floor(C[[0,2]])
        for j in range(-1,3): z=g[1]+j; T(np.array([[C[0]-2,.0,z],[C[0]+2,.0,z],[C[0]+2,.0,z+.03],[C[0]-2,.0,z+.03]]),np.array([0,2,1,0,3,2],np.int32),np.full((4,3),.42))
        M=c(f['m']).reshape(21,12); O=np.zeros((N,3),np.float32); L.skin(N,P_(V),P_(SI),P_(SW),P_(M),P_(O)); T(O,IDX,COL)
        W,CC,I=mesh(d['id'])
        for m in f['w']: m=np.array(m).reshape(4,4).T; T(W@m[:3,:3].T+m[:3,3],I,CC*(1.25 if f['hit'] else 1))
        tx.append((k*w+3,r*(h+14)+1,f"{f['cn'] or '-'} {f['ct']:.2f}"+(' *' if f['hit'] else ''),f['hit']))
    tx.append((w*n-190,r*(h+14)+1,d['id']+' '+d['sc'],1))
I=Image.fromarray(im); q=ImageDraw.Draw(I); [q.text((x,y),t,fill=(255,235,150) if hh else (190,190,185)) for x,y,t,hh in tx]; I.save(sys.argv[2],quality=86)
