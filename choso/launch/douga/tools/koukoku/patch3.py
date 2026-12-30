import re
s=open('pub/all3.js').read()
def r(p,q,n=1):
    global s; s,c=re.subn(p,q,s); assert c==n,(p,c)
r(r'\?400:440\)',r'?1100:1150)'); r(r'rdy&&\(D5>440\|\|',r'rdy&&(D5>1150||'); r(r'\?720:800\)',r'?1900:2000)'); r(r'(if\(d3>)b6\.see\)',r'\1b6.see*3)'); r(r'<48\*q17\?2:d3<135\*q17\?3:4',r'<150*q17?2:d3<420*q17?3:4'); r(r'\.t0\)/400',r'.t0)/1'); r(r'var R02=9\.5,RK=\{iwa:34,ita:34,hone:30,shida:22\}',r'var R02=14,RK={iwa:60,ita:60,hone:52,shida:40}')
s=re.sub(r'rdy=T7\.rdy&&',r'rdy=T7.rdy&&',s)
open('pub/all3p.js','w').write(s); print('ok',len(s))
