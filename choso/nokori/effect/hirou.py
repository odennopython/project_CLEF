import json
p='/root/.claude/projects/-home-user-project-CLEF/fd95505b-dddc-57bc-b52b-a9983b76efa2/subagents/agent-ab8050d8c9778bc7a.jsonl'
src=None
for l in open(p):
    if '#define NX 80' not in l: continue
    c=json.loads(l).get('message',{}).get('content')
    if isinstance(c,list):
        for b in c:
            s=b.get('input',{}).get('command','') if b.get('type')=='tool_use' else ''
            if "#define NX 80" in s and 'int main(int ac' in s and src is None:
                src=s.split("cat > nagare.c <<'E'\n")[1].split('\nE\n')[0]
a='c=u;e=v;float*g=w;{float*uu=c;float*vv=e;float*ww=g;float*U'
assert a in src
src=src.replace(a,'{float*uu=u,*vv=v,*ww=w;float*U').replace('memcpy(d==d?q:q,d,0);','').replace('F*(K==1?1:1)','F')
open('nagare.c','w').write(src+'\n')
