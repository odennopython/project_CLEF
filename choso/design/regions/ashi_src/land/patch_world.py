"""写しの世界へ、街道の点列と、岩を起こさない箱を入れる（本物の world.json はディレクターが直す）"""
import json,sys; R=sys.argv[1]; J=json.load(open('/tmp/claude-0/s/678062605581/scratchpad/ashi/land/r3.json')); F=R+'/design/world.json'; W=json.load(open(F)); r=next(q for q in W['roads'] if q['id']=='r3')
if len(r['p'])<20: i=r['p'].index([-1420,1130]); r['p']=r['p'][:i]+J['p']+r['p'][i+1:]
r['still']=J['still']; B=[-1565,-1255,955,1205]
if B not in W['no_rock']: W['no_rock'].append(B)
json.dump(W,open(F,'w'),ensure_ascii=False,indent=1)
b=R+'/tools/build_world.py'; s=open(b).read()
if 'still' not in s:
    s=s.replace("tidal=None,sway=1.):","tidal=None,sway=1.,still=None):").replace("    an=sway*np.clip(np.sin(np.pi*t)*6,0,1); p[:,0]","    an=sway*np.clip(np.sin(np.pi*t)*6,0,1)\n    if still: an=an*np.clip(np.hypot(np.maximum(np.maximum(still[0]-p[:,0],p[:,0]-still[2]),0),np.maximum(np.maximum(still[1]-p[:,1],p[:,1]-still[3]),0))/60,0,1)\n    p[:,0]",1).replace("carve(r['p'],r['w'],r.get('floor',False))","carve(r['p'],r['w'],r.get('floor',False),still=r.get('still'))",1)
    assert s.count('still')>=5; open(b,'w').write(s)
