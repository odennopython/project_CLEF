import json,math
P=[['v_ibara_mon',0,0,0,0]]+[[n,x,0,0,a] for n,x,a in(('v_ibara_a',-7,0),('v_ibara_b',-14,0),('v_ibara_c',7,0),('v_ibara_a',14,math.pi),('v_ibara_owari',21,0))]
def v(eye,look,**k): return dict(put=P,ground=0,eye=eye,look=look,**k)
json.dump([v([1.6,2.3,14.5],[-.4,3.6,0]),v([-9,2.3,-19],[4,6,0]),v([22,3,-11],[21.5,4.5,0]),v([-1.,2.2,-5.6],[-3.6,2.0,-2])],open('ba.json','w'))
