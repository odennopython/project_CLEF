import json,sys
a,b=[json.load(open(f'lc_{v}.json')) for v in 'ab']
print(len(a),len(b)); s=[[0]*5,[0]*5]
for k in a:
    if k in b:
        for i in range(5): s[0][i]+=a[k][i]; s[1][i]+=b[k][i]
print(s)
v=[k for k in a if k.startswith(('v_','mura'))]; print('村',[sum(a[k][i] for k in v) for i in range(5)],[sum(b[k][i] for k in v) for i in range(5)])
for k in sorted(a,key=lambda k:-abs(b[k][1]-a[k][1]))[:14]+[k for k in a if k.startswith(('face_','cliff_','stack_a','v_osa','v_azukari'))]: print(k,a[k],b[k])
