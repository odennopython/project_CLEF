exec(open('sight.py').read().split('Q=[')[0])
for r in('w5','w3','w4','w6','w2','w1'): print(r,{k:ROOM[r][k] for k in('x','z','y','hw','hl','a')})
for r in ('w3','w4','w6','w2'):
  for dy in(1,3,5):
    ok=[(lx,lz) for lx in range(-34,35,4) for lz in range(-18,19,3) if los(P3('w5',lx,lz),P3(r,0,0,dy)) is None]; print(r,dy,len(ok),ok[:8])
