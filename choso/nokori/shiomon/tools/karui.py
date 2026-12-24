import sys,os
p='/tmp/claude-0/s/678062605581/scratchpad/tomo/T10/tools/pack_world.py';out=sys.argv[1];s=open(p).read();i=s.index('\n',s.index('nb=len(I);'));j=s.index('# ---- 焼いた影');k=s.index('if not TRY:   # --out');g=s.index('# ---- 道と遮蔽');g2=s.index('# ---- 地方の重みと水域')
t=s[:i]+'\n'+s[j:k]+s[g:g2]+"\nfor n in('fine','height','shade','ground'): open(OUT8+'/'+n+'.bin','wb').write(DONE[n+'.bin'])\n"
os.makedirs(out,exist_ok=True);sys.argv=[p,'--out',out];sys.path.insert(0,os.path.dirname(p));exec(compile(t,p,'exec'),{'__file__':p,'__name__':'__main__','OUT8':out})
