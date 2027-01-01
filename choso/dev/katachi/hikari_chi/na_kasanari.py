# 土台の G の名と、各 js の uniforms に置いた同じ名（上書きの疑い）を探す
import re,glob
s=open('js/engine.js').read(); i=s.index('export const G = {'); L=s[i:s.index('\n',i)]; d=0; N=[]
for m in re.finditer(r'[{}\[\]()]|(\b[A-Za-z_]\w*)\s*:',L[len('export const G = '):]):
    t=m.group(0)
    if t in '{[(': d+=1
    elif t in '}])': d-=1
    elif d==1: N.append(m.group(1))
print(len(N),'個')
for f in glob.glob('js/**/*.js',recursive=True):
    t=open(f).read()
    if f.endswith('engine.js'): continue
    for n in N:
        for m in re.finditer(r'\b'+n+r'\s*:\s*(?!G\.|this\.|m\.|R\.|u\.|a\.)\{',t): print(f,n,t[m.start():m.start()+70])
