import json
r=json.load(open("/tmp/claude-0/s/678062605581/scratchpad/shinsa/ha_12.json"))["⑧ カメラ-90°"];sw=[s[4] for s in r["切り替わった所"]]
b=max(sw,key=lambda n:(sum(n-9<=m<n+51 for m in sw),-n));print("%d,%d,6"%(max(1,b-9),max(1,b-9)+54))
