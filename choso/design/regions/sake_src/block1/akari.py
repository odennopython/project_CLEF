"""写しの index.json に、葬った後の縁の灯（六十）を足す／戻す。 akari.py <写し> on|off"""
import sys,json,os,boxes as B
f=sys.argv[1]+'/game/assets/world/index.json'; assert '/project_CLEF/' not in os.path.realpath(f); d=json.load(open(f)); k=[[round(x,2),round(y,2),round(z,2),1,.55,.22,36] for x,y,z,_ in B.AKARI]; s={tuple(q[:3]) for q in k}; d['lights']=[l for l in d['lights'] if tuple(l[:3]) not in s]+(k if sys.argv[2]=='on' else []); json.dump(d,open(f,'w'),ensure_ascii=False,separators=(',',':')); print(len(d['lights']))
