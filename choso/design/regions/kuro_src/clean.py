# 散らしのうち、敵・道具・鐘・扉・人の立つ所に掛かる物を外す
import json,math,numpy as np; from scipy.spatial import cKDTree
C='/home/user/project_CLEF/choso'; R=json.load(open(C+'/design/regions/kuro.json')); K=json.load(open(C+'/design/kit.json'))['modules']
P=[(s['x'],s['z']) for s in R['sites']]+[(s['x']+q['x'],s['z']+q['z']) for s in R['sites'] for q in s['foes']+s['items']+s['gates']+([s['bell']] if s.get('bell') else [])]; T=cKDTree(np.array(P)); keep=[]
for v in R['scatter']:
    k=K.get(v[0]); r=(max(k['size'][0],k['size'][2])/2 if k else 1.5)*v[4]*.8
    if T.query([v[1],v[2]])[0]>r+1.6: keep.append(v)
print(len(R['scatter']),'→',len(keep)); R['scatter']=keep; json.dump(R,open(C+'/design/regions/kuro.json','w'),ensure_ascii=False,separators=(',',':'))
