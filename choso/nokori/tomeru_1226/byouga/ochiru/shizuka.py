import json,sys
L=json.load(open(sys.argv[1])); run=[]; tot=0
for q in L+[[0,0,0,1,1,0]]:
    if q[3]==0 and q[4]==0: run.append(q); tot+=1
    else:
        if len(run)>=3: print(len(run),'秒',run[0][:3],'→',run[-1][:3],'向き',run[len(run)//2][5])
        run=[]
print('計',tot,'/',len(L))
