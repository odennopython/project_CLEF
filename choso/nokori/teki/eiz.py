import re,os
t=[0]*4
for i in range(1,17):
    s=open(f'/tmp/claude-0/s/678062605581/scratchpad/foes/ei{i}.log').read(); m=re.search(r'相手 (\d+)・試した数 (\d+)・行き止まり (\d+)・60秒を超えた (\d+)',s)
    if '動いていない' in s: print(i,'例外あり')
    if not m: print(i,'結果なし'); continue
    t=[a+int(x) for a,x in zip(t,m.groups())]
print('相手・試した数・行き止まり・60秒超え',t)
