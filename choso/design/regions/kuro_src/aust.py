import json,collections
a=json.load(open('ar/build/audit.json'))
for q in a['findings']:
    if q.get('region')=='kuro' and q['check'] not in('未実装のボス',): print(q['severity'],q['check'],q['site'],q['value'],q.get('at'))
for m in a['metrics']:
    if m['scope']=='kuro' and not m['ok']: print('×',m['metric'],m['value'],m['threshold'],m['note'][:80])
    elif m['scope']=='全体' and not m['ok']: print('全体×',m['metric'],m['value'],m['threshold'])
