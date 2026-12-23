from belltest import *
s=next(s for s in J['sites'] if s['id']=='oto_r_e6')
print([(q['id'],q['landmark'],q['kind']) for q in J['sites'] if q['id'] in('oto_r_e2','oto_n_rowhouses','oto_x_intake')])
print([(q['id'],round(math.hypot(q['x']-531,q['z']-196)),q['r'],q['kind']) for q in J['sites'] if math.hypot(q['x']-531,q['z']-196)<160])
for z in range(-12,13,3): print(z,[ (x,round(H(531+x,196+z),1),[f[4:] for f,_ in fan(s,531+x,196+z)[0]]) for x in range(-12,13,4)])
s=[q for q in J['sites'] if q['id']=='oto_r_e2'][0]; print([(b['m'],b['x'],b['z'],b.get('y'),b.get('s')) for b in s['build'] if b['m'] in('citygate','tower','gate')], s['x'],s['z'],H(s['x'],s['z']))
