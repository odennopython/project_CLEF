# 録音の曲・下地・鐘・ピアノを、組んだ形の assets/audio へ（固い繋がりの元を壊さないよう、消してから置く）
import json,os,shutil,sys,glob
O=sys.argv[1]+'/assets/audio'; N='/tmp/claude-0/s/678062605581/scratchpad/on'; J=json.load(open(O+'/index.json')); q=json.load(open(N+'/clips_pf.json')); J['packs'].update(q['packs']); J['clips'].update(q['clips']); 
for q9 in ('ashi','mizu','nama','kyou'): a=json.load(open(N+f'/clips_{q9}.json')); J['packs'].update(a['packs']); J['clips'].update(a['clips'])
J['beds'].update(json.load(open(N+'/beds.json')))
T=json.load(open(N+'/music.json'))['tracks']
for f in glob.glob(O+'/m/*'): os.remove(f)
for i,t in T.items(): f=t['layers']['a']['f']; shutil.copy(f'{N}/out/{f}',f'{O}/{f}')
for f in glob.glob(N+'/out/*.mp3'): p=O+'/'+os.path.basename(f); os.path.exists(p) and os.remove(p); shutil.copy(f,p)
for n,d in (('index.json',J),('music.json',dict(tracks=T))): os.remove(O+'/'+n); json.dump(d,open(O+'/'+n,'w'),ensure_ascii=False,separators=(',',':'))
print('音',len(T),'曲',round(sum(os.path.getsize(f) for f in glob.glob(O+'/**/*.mp3',recursive=True))/1e6,1),'MB')

# 足した武器の形・絵・石の材
A=sys.argv[1]+'/assets/arsenal'; B='/tmp/claude-0/s/678062605581/scratchpad/buki'; T=json.load(open(B+'/tasu.json')); from PIL import Image
for i in T:
    for a,b in ((f'{B}/w/{i}.bin',f'{A}/w/{i}.bin'),(f'{B}/i/{i}.webp',f'{A}/i/{i}.webp')): os.path.exists(b) and os.remove(b); shutil.copy(a,b)
for k in 'dn':
    q=f'{A}/m/stone_{k}.webp'
    if not os.path.exists(q): Image.open(f'/home/user/project_CLEF/choso/game/assets/arsenal/mat/stone_{k}.webp').resize((256,256),Image.LANCZOS).save(q,quality=88,method=6)
print('武器',len(T))
for k in ('zou.bin','zou.json'): # 巨大な石像
    q=f'{sys.argv[1]}/assets/{k}'; os.path.exists(q) and os.remove(q); shutil.copy(f'/tmp/claude-0/s/678062605581/scratchpad/omoi/zou/{k}',q)
