import re,glob,sys
for f in sorted(glob.glob('shimo_?.txt')+glob.glob('sake_?.txt')):
    for b in re.split(r'\n(?=@)',open(f).read()):
        for m in re.finditer(r"rooms\('([^']*)',\s*'([^']*)'",b):
            if '並び' in b: pass
            A={}
            for q in m[1].split(';'):
                c=[v.strip() for v in q.split(',')]
                if len(c)>=8: A[c[0]]=[float(v) for v in c[2:7]]
            n=b[:14].split('|')[0]
            for q in m[2].split(';'):
                q=q.split(); 
                if not q: continue
                a,c=q[0].split('-'); t=(q+[''])[1]
                if t in('float','drop','vent','free') or t.startswith('skin'): continue
                a_,b_=A[a],A[c]; gx=abs(a_[0]-b_[0])-a_[2]-b_[2]; gz=abs(a_[1]-b_[1])-a_[3]-b_[3]; i=1 if gx>=gz else 0
                ov=min(a_[i]+a_[2+i],b_[i]+b_[2+i])-max(a_[i]-a_[2+i],b_[i]-b_[2+i]); dy=abs(a_[4]-b_[4]); g=max(gx,gz)
                if ov<3.4: print(n,q[0],'重なり',round(ov,1),'x方向' if i else 'z方向')
                if dy>.05 and dy*9/4-.4>g+4.5: print(n,q[0],'段が入らない',g,dy)
            K=list(A)
            for i,a in enumerate(K):
                for c in K[i+1:]:
                    p,r=A[a],A[c]; gx=abs(p[0]-r[0])-p[2]-r[2]; gz=abs(p[1]-r[1])-p[3]-r[3]
                    if max(gx,gz)<.4: print(n,a,c,'部屋が重なる',gx,gz)
