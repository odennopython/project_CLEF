import re,sys
for k in sys.argv[1:]:
    try:
        g=lambda f:dict(re.findall(r'^(\S+) .*?幕まで ([\d.]+)',open(f).read(),re.M))
        a,b=g(f'k15_wa{k}.log'),g(f'q15_wa{k}.log');K=[x for x in a if x in b];d=sorted(round(float(a[x])-float(b[x]),1) for x in K);n=len(d);print(k,[(x,a[x],b[x]) for x in K],d,'中央',(d[(n-1)//2]+d[n//2])/2)
    except Exception as e: print(k,e)
