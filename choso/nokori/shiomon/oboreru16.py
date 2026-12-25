"""溺れ死ぬ敵4人の置き直し（r40 の検査で出た分）。 naosu(sites) は設計にも、焼いた索引にも同じに使う。二度掛けても同じ"""
NAO=[('kuro_minato',(-39,8),dict(x=-36,z=-10,y=4.2)),                                  # 満ち潮に甲板が沈む船の上 → 沖の岩の上
     ('shimo_inori',(-8,0),dict(tide='low')),('shimo_inori',(8,5),dict(tide='low')),     # 満ちると凍る池の底。満ちた時の二人は、池の縁で膝をつく
     ('shikake_ashi_mo',(4.96,-5.49),dict(x=-8,z=-.5,a=1.57)),                          # 引いても 1.6m ある所 → 浅瀬の、水を見渡せる所
     ('ashi_higashi_ferry',(9,2.5),dict(x=9.15,z=.9,y=3.24))]                          # 満ちると 3m の水底 → 桟橋の上の、沈みかけた荷の上                          # 引いても 1.6m ある所 → 浅瀬の、水を見渡せる所
TASU=[('shimo_inori',(-8,0),dict(x=-10.7,z=.6,a=1.75,y=0.,tide='high')),('shimo_inori',(8,5),dict(x=10.7,z=4.6,a=4.6,y=0.,tide='high'))]
NIMOTSU=('ashi_higashi_ferry',dict(m='crates_tateru',x=9.5,z=1.,a=0.0,y=1.94))      # 桟橋の床（1.4m）に載る荷。満ち潮で、天面（2.7m）だけが水の上に出る
def naosu(sites):
    n=0;by={s['id']:s for s in sites}
    for i,(x,z),d in NAO:
        for f in by.get(i,{}).get('foes',[]):
            if abs(f['x']-x)<.05 and abs(f['z']-z)<.05 and any(f.get(k)!=v for k,v in d.items()):
                f.update(d);n+=1
    for i,(x,z),d in TASU:
        s=by.get(i)
        if not s or any(abs(f['x']-d['x'])<.05 and abs(f['z']-d['z'])<.05 for f in s['foes']): continue
        m=next(f for f in s['foes'] if abs(f['x']-x)<.05 and abs(f['z']-z)<.05);s['foes'].append({**m,**d});n+=1
    i,b=NIMOTSU;s=by.get(i)
    if s and 'build' in s and b not in s['build']: s['build'].append(dict(b));n+=1
    return n
