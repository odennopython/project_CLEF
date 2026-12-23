import re
def ed(f,vid,*r):
    t=open(f).read();i=re.search('^#'+re.escape(vid)+r'[ \n]',t,re.M).start();m=re.search(r'^[#@%]',t[i+1:],re.M);j=i+1+m.start() if m else len(t);b=t[i:j]
    for a,c in r:
        assert a in b,(vid,a);b=b.replace(a,c,1)
    open(f,'w').write(t[:i]+b+t[j:])
