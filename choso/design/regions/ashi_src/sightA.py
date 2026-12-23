"""海側に何も見えない所へ、沈んだ森の縁（立ち枯れ・残骸・岩）を足す。貪欲法。出力 offshore.json"""
import sys,json; sys.argv=['root/tools/audit_world.py','--only','ashi','--root','root']
_S=open('root/tools/audit_world.py').read(); _i=_S.index("def seen_arcs("); _j=_S.index("if Z is not None and regm is not None and 'nearest_thing_max' in AP:")
pre=_S[:_i].replace("os.path.dirname(os.path.abspath(__file__))+'/..'","'root'"); exec(pre)
fn=_S[_i:_j].replace("out_=np.zeros(len(X))\n","globals().update(HIT=hit,SZ_=sz); out_=np.zeros(len(X))\n"); exec(fn)
G_sl=np.hypot(*np.gradient(h,ST)); w0=(h[::2,::2]>wl[0]-SHALLOW)&(G_sl[::2,::2]<=SLOPE)&reach[0][:n*n].reshape(n,n)&(regm[::2,::2]==1); sp=16; I,J=np.mgrid[sp//2:n:sp,sp//2:n:sp]; k=w0[I,J]; I,J=I[k],J[k]; X,Y=J*CS-HF,I*CS-HF; A=seen_arcs(X,Y,h[::2,::2][I,J]); print('点',len(X),'30度以上',int((A>=30).sum()),'最大',A.max(),flush=True)
np.savez('sight.npz',X=X,Y=Y,hit=HIT,A=A); json.dump({k:float(v) for k,v in SZ_.items()},open('sizes.json','w'))
