import re,sys,glob
D=sys.argv[1]; F={f:open(f).read() for f in sorted(glob.glob(D+'/*.txt'))}
# 使い方：標準入力に「場面 古い物 新しい物 [倍率] [n番目]」
for l in sys.stdin:
    w=l.split()
    if not w or w[0][0]=='#': continue
    v,a,b=w[:3]; s=w[3] if len(w)>3 else None; nth=int(w[4]) if len(w)>4 else 1; k=0; ok=False
    for f in F:
        out=[];cur=None
        for ln in F[f].split('\n'):
            if ln[:1]=='*': cur=ln[1:].split('|')[0]
            elif ln[:1]=='+': cur=ln[1:].strip()
            elif ln[:1]=='=': cur=None
            if cur==v and ln.startswith('p|') and not ok:
                P=ln[2:].split(';')
                for i,q in enumerate(P):
                    t=q.split()
                    if t and t[0]==a:
                        k+=1
                        if k==nth:
                            t[0]=b; n=[j for j in range(1,len(t)) if not re.match(r'^[yrqk]-?[.\d]',t[j])]
                            if s:
                                while len(n)<4: t.insert(n[-1]+1,'0'); n=[j for j in range(1,len(t)) if not re.match(r'^[yrqk]-?[.\d]',t[j])]
                                t[n[3]]=s
                            P[i]=' '+' '.join(t) if i else ' '.join(t); ok=True; break
                ln='p|'+';'.join(P)
            out.append(ln)
        F[f]='\n'.join(out)
        if ok: break
    if not ok: print('無い',l.strip())
for f in F: open(f,'w').write(F[f])
