# 竜と歩き灯台の墨絵を、地図の墨絵の束（17・18 番）へ足す
import sys; sys.path.insert(0,'/tmp/claude-0/s/678062605581/scratchpad/omoi/chizu')
import sumi,json,numpy as np; from PIL import Image
N='/tmp/claude-0/s/678062605581/scratchpad/omoi/nana/'
def load(k):
    M=json.load(open(N+k+'.json')); b=open(N+k+'.bin','rb').read(); m=M['L'][1]; return np.frombuffer(b,np.int16,m['n']*3,m['p']).reshape(-1,3)/32767*m['q'],np.frombuffer(b,np.int8,m['n']*4,m['a']).reshape(-1,4)/127,np.frombuffer(b,np.uint16,m['i'],m['x']).reshape(-1,3)
sumi.load=load; p=sumi.O+'chizu/out/sumi.webp'; o=Image.open(p).convert('RGBA')
for i,j in ((17,('ryuu',.75,.55)),(18,('toudai',.35,.08)),(19,('nagi',.6,.10))): r=sumi.draw(j); o.paste(r,(i%7*160,i//7*160))
o.save(p,quality=88,method=6); b=Image.new('RGB',(640,160),(178,160,126)); q=o.crop((480,320,1120,480)); b.paste(q,(0,0),q); b.save(sumi.O+'chizu/t4.png')
