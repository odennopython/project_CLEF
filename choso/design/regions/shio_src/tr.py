import big,sys
k=sys.argv[1];s=big.ID[k];ox,oz=s.d['x'],s.d['z'];tide=big.sim.LOW if sys.argv[2]=='low' else big.sim.HIGH
(ex,ez),b=big.CFG[k];S=big.sim.Sim(big.h,[s],(ox+b[0],ox+b[1],oz+b[2],oz+b[3]));S.build(tide,set());S.walk((ox+ex,oz+ez))
for q in sys.argv[3:]:
    x,z=map(float,q.split(','));print(q,S.trace(ox+x,oz+z,ox,oz,step=6))
