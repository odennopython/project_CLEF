"""D05 の資料：python3 data_d05.py <index.json か shima.json> …　葬れる体を持つ三人へ種類を替え、五人の家の残った一人を戸に付ける"""
import json,os,sys
KIND={'mura_gyofu':'mura_ami','mura_hitsugi':'mura_kan','mura_kagi':'mura_kagi'}
for f in sys.argv[1:]:
    raw=open(f).read(); J=json.loads(raw); s=next(q for q in J['sites'] if q['id']=='shima_mura'); n=0
    for q in s['foes']:
        i=(q.get('who') or {}).get('id')
        if i in KIND and q['k']!=KIND[i]: q['k']=KIND[i]; n+=1
    for d in s['doors']:
        if d.get('gate')=='mura_gonin' and 'who' not in d: d.update(amb=1,who=dict(id='mura_gonin',see='椀を並べるもの',who='五人の家の、残った一人',name='〔仮〕')); n+=1
    out=json.dumps(J,ensure_ascii=False,separators=(',',':')); open(f+'.t','w').write(out+('\n' if raw.endswith('\n') else '')); os.replace(f+'.t',f); print(f,n,'か所')
