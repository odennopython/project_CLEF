# three の中を割る（束ねた後の all.js）
p='oj/js/all.js'; s=open(p,encoding='utf8').read(); n=0
def r(a,b):
    global s,n
    c=s.count(a)
    if c!=1: print('×',c,a[:70]); return
    s=s.replace(a,b); n+=1
i=s.index('this.render=function(scene2,camera2)') if 'this.render=function(scene2,camera2)' in s else s.index('WebGLRenderer.render'[:0] or 'projectObject(')
import re
m=re.search(r'projectObject\((\w+),(\w+),0,_this\.sortObjects\)',s); print(m and m.group(0))
if m: s=s[:m.start()]+"TK('三:始め'),"+m.group(0)+",TK('三:並べる')"+s[m.end():]
m=re.search(r'shadowMap\.render\((\w+),(\w+),(\w+)\)',s); print(m and m.group(0))
if m: s=s[:m.start()]+m.group(0)+",TK('三:影')"+s[m.end():]
open(p,'w',encoding='utf8').write(s)
