# 作っていない目に見せる組を作る：naraberu.py <焼いた png の所> <地上の chizu> <出す所> [種]　字も印も無い絵だけ。切り抜きは場所を種で選び、名を伏せる（答えは kotae.json）
import sys,os,random,json
from PIL import Image
S,G,O=sys.argv[1:4]; R=random.Random(int(sys.argv[4]) if len(sys.argv)>4 else 1); os.makedirs(O,exist_ok=True); rgb=lambda p: Image.open(p).convert('RGB')
def kage(im,s): k=Image.open(S+'/kage.png').resize((int(5120*s),int(480*s))); im.paste(k.convert('RGB'),(0,0),k.split()[3]); return im
z=Image.new('RGB',(1024,1600)); g=kage(rgb(G+'/all.webp'),.2); z.paste(rgb(S+'/all.png'),(0,0)); z.paste(g,(0,576)); z.save(O+'/A.png')
def chijou(lv,j,i): return rgb(f'{G}/{lv}/{j}_{i}.webp')
def sora(lv,j,i): return rgb(f'{S}/{lv}/{j}_{i}.png')
m=Image.new('RGB',(4096,2048)); b=Image.new('RGB',(4096,1024))
for i in range(4): b.paste(chijou(0,0,i),(i*1024,0)); m.paste(sora(0,1,i),(i*1024,0))
m.paste(kage(b,.8),(0,1024)); m.crop((700,300,3300,1800)).resize((1733,1000),Image.LANCZOS).save(O+'/B.png'); m.crop((1100,700,2500,1500)).save(O+'/C.png')
K=[]; so=[(1,1),(1,2),(1,5),(2,2),(2,3),(2,5),(2,6),(3,1),(3,2),(3,5),(3,6),(4,2),(4,4),(4,5)]; ch=[(j,i) for j in range(8) for i in range(1,7)]
for w,L,n in (('s',so,8),('g',ch,8)):
    for j,i in R.sample(L,n): x,y=R.randrange(0,1024-560),R.randrange(0,1024-560); K.append((w,j,i,(sora if w=='s' else chijou)(1,j,i).crop((x,y,x+560,y+560))))
R.shuffle(K)
for q in range(4):
    c=Image.new('RGB',(1140,1140),(20,20,20)); [c.paste(k[3],(e%2*580,e//2*580)) for e,k in enumerate(K[q*4:q*4+4])]; c.save(f'{O}/D{q+1}.png')
json.dump([k[:3] for k in K],open(O+'/../kotae_'+os.path.basename(O)+'.json','w'))
