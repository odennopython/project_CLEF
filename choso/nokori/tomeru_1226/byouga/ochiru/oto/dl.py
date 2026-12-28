import json,urllib.parse,urllib.request,concurrent.futures as F,os,re
B={'M':'MusopenCollectionAsFlac','C':'musopen-chopin','P':'PeabodyEssexMuseum-WesterkerkCarillonSampleLibrary'}
W={'hebrides':('M','HebridesOverture'),'coriolan':('M','CoriolanOverture'),'egmont':('M','EgmontOverture'),'eroica2':('M','Eroica.*-02-'),'steppes':('M','InTheSteppes'),'br1_1':('M','No.1InCMinorOp.68-01'),'br1_4':('M','No.1InCMinorOp.68-04'),'br4_1':('M','EMinorOp.98-01'),'br4_2':('M','EMinorOp.98-02'),'br4_4':('M','EMinorOp.98-04'),'br3_4':('M','FMajorOp.90-04'),'tragic':('M','TragicOverture'),'aase':('M','AasesDeath'),'scot1':('M','No.3InAMinorscottishOp.56-01'),'op80_1':('M','Op.80-01'),'op80_4':('M','Op.80-04'),'op80_3':('M','Op.80-03'),'k421_1':('M','K421-01'),'k465_1':('M','Dissonance-01'),'easter':('M','RussianEaster'),'suk':('M','Suk_Med'),'pat1':('M','tique-01'),'pat4':('M','tique-04'),'vltava':('M','Vltava'),'d959_2':('M','D.959-02'),'d784_1':('M','D.784-01'),'d784_2':('M','D.784-02'),'d958_2':('M','D.958-02'),'d845_1':('M','D.845-01'),'maz17_4':('C','Op. 17 no. 4'),'noc27_1':('C','Op. 27 no. 1'),'pre6':('C','28 no. 6'),'pre13':('C','28 no. 13'),'pre15':('C','28 no. 15')}
for i in '1-C0 1a-C0 2-D0 3-D0 4-E0 5-F0 6-F0 8-G0 11-B0 13-c1 17-f1 21-a1 25-c2 28-e2 33-a2 38-d3 44-g3'.split(): W['be_'+i]=('P','^'+i+r'\.wav$')
os.makedirs('src',exist_ok=True); D={k:json.load(open(v+'.json')) for k,v in B.items()}
def g(kv):
    n,(c,p)=kv; L=[f for f in D[c]['files'] if re.search(p,f['name'])]; L=[f for f in L if f['name'].endswith(('.mp3','.wav'))] or [f for f in L if f['name'].endswith('.ogg')] or [f for f in L if f['name'].endswith('.m4a')]
    if not L: return n,'無い'
    f=L[0]; o='src/'+n+os.path.splitext(f['name'])[1]
    if not os.path.exists(o): urllib.request.urlretrieve(f"https://{D[c]['server']}{D[c]['dir']}/"+urllib.parse.quote(f['name']),o+'.t'); os.rename(o+'.t',o)
    return n,f['name'][-60:],round(os.path.getsize(o)/1e6,1)
with F.ThreadPoolExecutor(8) as ex:
    fs={ex.submit(g,kv):kv[0] for kv in W.items()}
    for x in F.as_completed(fs):
        try: print(*x.result(),flush=True)
        except Exception as e: print(fs[x],'失敗',e,flush=True)
