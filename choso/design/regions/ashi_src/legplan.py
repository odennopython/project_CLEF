import sys; sys.argv=['x','miya','seki','kata']
s=open('plan.py').read().replace("R=40; px=400","R=dict(miya=140,seki=66,kata=62)[k]; px=800").replace("*404","*804").replace("W=5","W=3").replace("min(v,14)","min(v,20)").replace("bossplans","legplans")
s=s.replace("    q.text((4,4)","    for w in s.get('spaces',[]): u,v=U(w['x'],w['z']); q.text((u-5,v-8),w['id'],fill=(255,255,255),font_size=20,stroke_width=2,stroke_fill=(0,0,0))\n    for g_ in s['gates']: u,v=U(g_['x'],g_['z']); q.ellipse([u-5,v-5,u+5,v+5],fill=(255,0,255))\n    q.text((4,4)")
exec(s)
