import sys; from zone import *
sim=Sim('k.npz'); S=json.load(open(fix.c.ROOT+'/design/regions/kuro.json'))['sites']; s=next(q for q in S if q['id']=='kuro_'+sys.argv[1]); d=zone(sim,s,S,tide='low',img='dbg')
x0,z0,x1,z1=map(float,sys.argv[2:6]); n=int(max(abs(x1-x0),abs(z1-z0)))+1
for t in np.linspace(0,1,n):
    x,z=s['x']+x0+(x1-x0)*t,s['z']+z0+(z1-z0)*t; i,j=int((z-d['zs'][0])*2+.5),int((x-d['xs'][0])*2+.5); bl=[c[9] for c in d['C'] if fix.hit([c],x,z,d['pt'][i,j] if d['pt'][i,j]>-1e8 else d['G'][i,j],.3)]
    print('%.1f,%.1f'%(x-s['x'],z-s['z']),'G%.1f'%d['G'][i,j],'pt%.1f'%d['pt'][i,j] if d['pt'][i,j]>-1e8 else '-','op' if d['op'][i,j] else '','RP' if d['rp'][i,j] else '','RF' if d['rf'][i,j] else '',bl)
