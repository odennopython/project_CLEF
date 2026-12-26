import json,glob,sys
L=[q for f in glob.glob('bk_[0-2].json') for q in json.load(open(f)) if 'walk' in q and q['walk']>1]
import re
KU=lambda k:re.match(r'willow|mangrove|tree_|pine|branch|roots|reed|campfire|bones|log_|coral|stump|hearth|tent|litter',k)
L=[q for q in L if not KU(q['k'])]
W=sum(q['walk'] for q in L); print(len(L),'種 歩いた',int(W),'m 中へ',round(sum(q['inn'] for q in L)/W*100,1),'% 何も無い所で止まった',sum(q['ghost'] for q in L),'/',sum(q['runs'] for q in L))
f=lambda q:q['inn']/max(1,q['runs'])*q['n']
print('中へ入る（一回あたり m × 置いた数）'); [print(' ',q['k'],q['n'],'個 一回',round(q['inn']/max(1,q['runs']),2),'m',q['at']) for q in sorted(L,key=lambda q:-f(q))[:22]]
print('見えない壁'); [print(' ',q['k'],q['n'],'個',q['ghost'],'/',q['runs'],q['gat']) for q in sorted(L,key=lambda q:-q['ghost']/max(1,q['runs'])*q['n'])[:14] if q['ghost']]
