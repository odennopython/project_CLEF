# 四ツ銘の刀（地に刺さった三口）の墨絵を、20 番へ
import sys; sys.path.insert(0,'/tmp/claude-0/s/678062605581/scratchpad/omoi/chizu')
import sumi,json,numpy as np; from PIL import Image
N='/tmp/claude-0/s/678062605581/scratchpad/omoi/nana/w/'
def load(_):
    P,NN,I=[],[],[]; n0=0
    for k,a,x,s,g in (('noubi',.10,0,1.,3.4),('taruhi',-.42,-.34,.86,3.4),('enrai',.55,.36,.84,3.4)):
        M=json.load(open(N+k+'.json')); b=open(N+k+'.bin','rb').read(); n=M['v']; p=np.frombuffer(b,np.float32,n*3).reshape(-1,3).copy(); q=(np.frombuffer(b,np.int8,n*4,n*20).reshape(-1,4)/127)[:,:3].copy(); i=np.frombuffer(b,np.uint16,M['i'],n*28).reshape(-1,3); cx=p[:,0].copy(); p[:,0]*=g; p[:,2]*=g; p*=s; p[:,1]*=-1; q[:,1]*=-1; p[:,1]-=p[:,1].max(); p[:,1]+=1.15*s
        c,d=np.cos(a),np.sin(a); R=np.array([[c,-d,0],[d,c,0],[0,0,1]]); p=p@R.T+[x,0,0]; q=q@R.T; P.append(p); NN.append(q); I.append(i[:,::-1].astype(int)+n0); n0+=n
    P=np.concatenate(P); P[:,1]-=P[:,1].min(); Q=np.concatenate(NN); return P,np.concatenate([Q,np.ones((len(Q),1))],1),np.concatenate(I)
sumi.load=load; p=sumi.O+'chizu/out/sumi.webp'; o=Image.open(p).convert('RGBA'); i=20; r=sumi.draw(('ya',.35,.05)); o.paste((0,0,0,0),(i%7*160,i//7*160,i%7*160+160,i//7*160+160)); o.paste(r,(i%7*160,i//7*160)); o.save(p,quality=88,method=6); b=Image.new('RGB',(640,160),(178,160,126)); q=o.crop((480,320,1120,480)); b.paste(q,(0,0),q); b.save(sumi.O+'chizu/t4.png')
