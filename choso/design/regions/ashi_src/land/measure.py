"""18地点と道ごとの 囲まれ・空（check.py と同じ式）。外の野まで含めた地面と、屋根・葦・葦垣の上で測る"""
import re; s=open('twenty.py').read(); exec(s[:s.index("G=lambda a,b,q=F")]); from stations2 import ST; import json
def eye(p,y):
    n_=0;sk=0
    for a in np.arange(72)*np.pi/36:
        r=np.arange(1,121,.5); a_,b_=p[0]+r*np.sin(a),p[1]+r*np.cos(a); k=(a_>-1759)&(a_<-1261)&(b_>831)&(b_<1261); q=T[((b_[k]-830)*2).astype(int),((a_[k]+1760)*2).astype(int)]; r=r[k]; n_+=(q[r<=15]>y-1.1).any(); e=np.degrees(np.arctan2(q-y,r)).max(initial=-5); sk+=np.clip((25-max(e,0))/50,0,1)
    return n_/72,sk/72
o={}
for v in ST: a,b=eye((v[3][0],v[3][2]),v[3][1]); o[v[0]]=(round(b*100),round(a*100)); print(v[0],v[1],'空%d%% 囲まれ%d%%'%o[v[0]])
g=lambda a,b:float(F[int((b-830)*2),int((a+1760)*2)]); W_=[]
for s_ in np.arange(8,WL.len-6,4): p=WL.at(s_)[0]; W_.append(eye(p,g(*p)+1.6))
W_=np.array(W_); print('割れ目 空 中央%.0f%% 最大%.0f%%　囲まれ 中央%.0f%% 最小%.0f%%　空15%%以下の長さ %.0fm / %.0fm'%(np.median(W_[:,1])*100,W_[:,1].max()*100,np.median(W_[:,0])*100,W_[:,0].min()*100,4*(W_[:,1]<=.15).sum(),WL.len)); o['cleft']=[float(np.median(W_[:,1])*100),float(W_[:,1].max()*100),float(np.median(W_[:,0])*100),float(4*(W_[:,1]<=.15).sum()),float(WL.len)]
# 高低と緩さ：0.5mの元から2m格子
h=F[::4,::4]; gz,gx=np.gradient(h,2.); sl=np.degrees(np.arctan(np.hypot(gx,gz))); land=h>-.55; r=[np.ptp(np.maximum(h[i:i+50,j:j+50],-.55)) for i in range(0,h.shape[0]-49,10) for j in range(0,h.shape[1]-49,10)]
inn=np.zeros(h.shape,bool); inn[65:216,100:251]=1; o['rel']=[float(np.median(r)),float(min(r)),float((sl<5)[land].mean()*100),float((sl<5)[land&inn].mean()*100)]
rb=[np.ptp(np.maximum(h[i:i+50,j:j+50],-.55)) for i in range(65,167,10) for j in range(100,202,10)]; o['relin']=[float(np.median(rb)),float(min(rb))]; K=np.load('full.npz')['K'][::4,::4]; o['flat8']=float(((sl<5)&land&(K==8)).sum()/((sl<5)&land).sum()*100)
print(o['rel'],o['relin'],'5度未満のうち田畑',o['flat8']); json.dump(o,open('measure.json','w'))
