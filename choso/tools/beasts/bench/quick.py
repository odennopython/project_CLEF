"""種類ごとに四枚（正面・背・顔・技）を並べる指図を作る： quick.py 種類:技:時刻[:技:時刻] … → JSON"""
import sys, json
o = []
for a in sys.argv[1:]:
    q = a.split(':'); k = q[0]; o += [dict(k=k, a=.45, d=4.3, at=[0, .95, 0]), dict(k=k, a=2.7, d=4.3, at=[0, .95, 0], l=1), dict(k=k, a=.5, d=1.25, at='head')]
    for i in range(1, len(q) - 1, 2): o.append(dict(k=k, a=.75, d=4.6, at=[0, .95, .2], m=q[i], t=float(q[i + 1])))
print(json.dumps(o))
