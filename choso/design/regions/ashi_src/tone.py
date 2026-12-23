import re,sys
ROOMDBG=1
# 道具の判定を借りて、同じ調子の組を書き出す
t=open('/home/user/project_CLEF/choso/tools/walk_density.py').read()
t=t.replace("t2.append(cs>.7 or","print('調子',V[g[i]]['id'],V[g[j]]['id'],round(cs,2),P['m'][ta[0]],P['m'][ta[1]],[round(float(v),1) for v in hh]) if (cs>.7 or P['f'][ta[0]]==P['f'][ta[1]] and abs(hh[0]-hh[1])<.2*max(hh)) else 0; t2.append(cs>.7 or")
t=t.replace("os.path.dirname(os.path.abspath(__file__))+'/..'","'.'").replace("B_=[(v,i)","print('不合格',V and [(v['id'],v['bad']) for v in V if v['bad'] and v['r'] in ONLY and inbox(v['x'],v['z'])[0]]);print({k:round(v,3) for k,v in res['ashi'].items() if isinstance(v,float)},fails);sys.exit()\nB_=[(v,i)")
t=t.replace("o[nm]=float((uq(i,tid[j],len(a))<mn).mean())","n_=uq(i,tid[j],len(a)); o[nm]=float((n_<mn).mean()); print('部屋',t,[(str(P['m'][int(q[3])]),str(P['s'][int(q[3])]),round(q[0]),round(q[1]),int(c)) for q,c in zip(a,n_) if c<mn],len(a)) if nm=='room_empty' else 0")
exec(compile(t,'wd','exec'))
