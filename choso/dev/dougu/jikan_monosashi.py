import re,sys
F=sys.argv[1:];T={}
for f in F:
    L=open('j_%s.txt'%f).read().split('\n');print(f,L[0][:40] if 'コマ' in L[0] else [l for l in L if '中央' in l][:1])
    for l in L:
        m=re.match(r'\s*([\d.]+)\s+([\d.]+)回 (.*)',l)
        if m:T.setdefault(m[3],{})[f]=float(m[1])
ref=lambda f:sum(T.get(k,{}).get(f,0) for k in ['外套','敵 普段 前 遠','人の姿勢','音','try 体の動き'])
print('物差し',*[('%.2f'%ref(f)).rjust(8) for f in F])
for k in ['＝描く全部','r.render','選び','まとめ','世界','pass','外套']:print(k.ljust(10),*[('%.2f'%(T[k].get(f,0)/ref(f))).rjust(8) for f in F])
