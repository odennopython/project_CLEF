# 衝突した所の違いだけを見せる：shoto.py <file>
import sys,difflib
s=open(sys.argv[1]).read();p=0;n=0
while True:
    i=s.find('<<<<<<<',p)
    if i<0:break
    j=s.index('=======\n',i);k=s.index('>>>>>>>',j);p=k;n+=1
    A=s[i:j].split('\n')[1:-1];B=s[j:k].split('\n')[1:-1]
    print('---',n,len(A),len(B))
    for q in range(max(len(A),len(B))):
        x=A[q] if q<len(A) else '';y=B[q] if q<len(B) else ''
        if x!=y:
            for t,a,b,c,d in difflib.SequenceMatcher(None,x,y,autojunk=False).get_opcodes():
                if t!='equal':print(q,t,repr(x[max(0,a-25):b+15])[:400],'=>',repr(y[max(0,c-25):d+15])[:400])
