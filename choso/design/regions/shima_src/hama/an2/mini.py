"""下見（重い処理なし）：python mini.py 出力.jpg  遊ぶカメラに近い高さ（足もと+1.9m、後ろ3.2m）で、筋に沿って描く"""
import sys,os,ctypes,subprocess; import suna as Sn; from hama import *
so='/tmp/claude-0/s/678062605581/scratchpad/outer/mini.so'; LIB=ctypes.CDLL(so); PF=lambda a:a.ctypes.data_as(ctypes.POINTER(ctypes.c_float)); SUN=np.array([.656,.375,-.656]); SUN/=np.linalg.norm(SUN)
LC=lambda n:{'suna_kawaki':(.62,.55,.42),'suna_shimeri':(.36,.31,.24),'suna_kata':(.55,.49,.38),'suna_kai':(.72,.68,.60),'suna_kuro':(.16,.13,.10),'timber_grey':(.42,.40,.36),'timber':(.40,.29,.19),'timber_tar':(.15,.12,.10),'iron':(.2,.12,.08),'bark':(.22,.17,.11)}.get(n,(.1,.1,.1))
def lit(T,col,ao=1.):
    n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9; s=np.clip(n@SUN,0,1)[:,None]; return (col*(s*np.array([1.18,1.02,.80])+(.55+.45*n[:,1:2])*np.array([.40,.46,.54])*np.reshape(ao,(-1,1)))).astype('f4')
V=np.stack([X,H,Z],-1)[::2,::2].astype('f4'); a,b,c,dd=V[:-1,:-1],V[:-1,1:],V[1:,:-1],V[1:,1:]; T0=np.concatenate([np.stack([a,c,b],2).reshape(-1,3,3),np.stack([b,c,dd],2).reshape(-1,3,3)]); w_=WET[::2,::2][:-1,:-1].ravel()/255; w_=np.r_[w_,w_][:,None]; C0=lit(T0,np.array([.58,.51,.39])*(1-.6*w_)); TT=[T0];CC=[C0]
gh=np.arange(-160,161,3.); XX,ZZ=np.meshgrid(gh,gh+80); W0=np.stack([XX,wh(XX,ZZ)-.6,ZZ],-1).astype('f4'); a,b,c,dd=W0[:-1,:-1],W0[:-1,1:],W0[1:,:-1],W0[1:,1:]; T1=np.concatenate([np.stack([a,c,b],2).reshape(-1,3,3),np.stack([b,c,dd],2).reshape(-1,3,3)]); TT.insert(0,T1); CC.insert(0,lit(T1,np.array([.40,.38,.28]))); CUL=len(T0)+len(T1)
for M in Sn.MO.values():
    P=np.concatenate(M.P); A=np.concatenate(M.A)
    for m,L_ in M.I.items(): I=np.concatenate(L_); t=P[I]; TT.append(t.astype('f4')); CC.append(lit(t,np.array(LC(m)),A[I].mean(1)))
T=np.ascontiguousarray(np.concatenate(TT).reshape(-1,9).astype('f4')); C=np.ascontiguousarray(np.concatenate(CC).astype('f4'))
def shot(e,t,W=960,HH=443,fov=52):
    yaw=math.atan2(t[0]-e[0],t[2]-e[2]); pit=math.atan2(t[1]-e[1],math.hypot(t[0]-e[0],t[2]-e[2])); cam=np.array([*e,yaw,pit,math.radians(fov),.3],'f4'); zb=np.zeros((HH,W),'f4'); im=np.zeros((HH,W,3),'f4'); LIB.tris(PF(T),PF(C),ctypes.c_long(len(T)),ctypes.c_long(CUL),PF(cam),W,HH,PF(zb),PF(im)); im=np.where((zb<=0)[...,None],np.array([.66,.74,.82]),im); return Image.fromarray((np.clip(im,0,1)**.7*255).astype('u1')),float((zb<=0).mean())
if __name__=='__main__':
    ST_=[1,6,11,16,21,26,31,36,41,46,51,56,60,63]; im=Image.new('RGB',(1920,443*7)); F=ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf',20)
    for n,v in enumerate(ST_):
        k=int(np.searchsorted(u,ub+v)); kb=int(np.searchsorted(u,max(0,ub+v-3.2))); ka=int(np.searchsorted(u,min(u[-1],ub+v+5))); e=(q[kb,0],q[k,2]+1.95,q[kb,1]); s_,sk=shot(e,(q[ka,0],q[ka,2]+1.5,q[ka,1])); im.paste(s_,(n%2*960,n//2*443)); ImageDraw.Draw(im).text((n%2*960+8,n//2*443+6),f'v={v} 空{sk*100:.0f}%',fill=(255,60,0),font=F)
    im.save(sys.argv[1],quality=85)
