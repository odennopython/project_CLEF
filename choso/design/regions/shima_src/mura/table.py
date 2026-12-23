"""部品班・住人班へ：家ごとの寸法・向き・戸の表 → houses.json と docs/regions/mura-houses.md"""
import sys,os,json; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from land import *; import boxes as B
ROOF={'gable':'切妻','hip':'寄せ棟','shed':'片流れ（局所 +x へ下る）','lean':'下屋','ruin':'屋根なし・梁だけ','tower':'石の塔屋'}; ST_={'父の家':'庭側：外から釘／沢側：内から塞ぐ','抜けた若者の家':'開いたまま','宿':'開く','鐘直しの鍛冶':'仕事場は開く','燻し小屋':'開く','網小屋':'前が無い','舟小屋':'前が無い'}
out=[]; T=[]
for k,b in HOUSES.items():
    bl=[]
    for q in b['blocks']:
        cx,cz,a,w,d=blk(b,q); e,r=heights(q); bl.append(dict(x=round(cx+CX,3),z=round(cz+CZ,3),a=round(a,4),w=w,d=d,floors=q[5],eave=round(b['y']+e,2),ridge=round(b['y']+r,2),roof=q[6]))
    ds=[]
    for D,o in B.DOORS(k,b):
        u=D[0]*b['fw']/2 if D[0] else o; v=D[1]*b['fd']/2 if D[1] else o; c,s=math.cos(b['a']),math.sin(b['a']); fa=b['a']+math.atan2(D[0],D[1]); ds.append(dict(x=round(b['x']+u*c+v*s+CX,3),z=round(b['z']-u*s+v*c+CZ,3),a=round(fa,4)))
    e=dict(name=k,no=b['no'],y=b['y'],style=b['style'],state=ST_.get(k,'内から釘'),blocks=bl,doors=ds); out.append(e)
    for i,q in enumerate(bl): T.append(f"| {b['no'] if i==0 else ''} | {k if i==0 else '　└ 続き'} | {q['x']:.2f}, {q['z']:.2f} | {q['a']:.3f} | {q['w']}×{q['d']} | {b['y'] if i==0 else ''} | {q['floors']} | {q['eave']} / {q['ridge']} | {ROOF[q['roof']]} | "+('・'.join(f"({d_['x']:.2f}, {d_['z']:.2f}) 向き{d_['a']:.2f}" for d_ in ds) if i==0 else '')+f" | {e['state'] if i==0 else ''} |")
J=dict(note=['世界座標。a はラジアンで y 軸まわり（World の a と同じ。局所 +z の向き = (sin a, cos a)）。w=局所x の幅、d=局所z の奥行（棟は局所z の向き）','戸の a は、戸の外を向く','lane は中心線 [x,z,高さ,幅]'],houses=out,lanes={k:[[round(p[0]+CX,2),round(p[1]+CZ,2),p[2],p[3]] for p in v] for k,v in LANES.items()},walls=[dict(name=w[0],a=[round(w[1]+CX,2),round(w[2]+CZ,2)],b=[round(w[3]+CX,2),round(w[4]+CZ,2)],h=w[5],t=w[6]) for w in WALLS],bridges=[dict(name=w[0],a=[round(w[1]+CX,2),round(w[2]+CZ,2)],b=[round(w[3]+CX,2),round(w[4]+CZ,2)],w=w[5],y=w[6]) for w in BRIDGES],well=[WELL[0]+CX,WELL[1]+CZ],father=[FATHER[0]+CX,FATHER[1]+CZ,18.5],mast=[MAST[0]+CX,MAST[1]+CZ,MAST[2],MAST[3]])
json.dump(J,open(os.path.dirname(os.path.abspath(__file__))+'/houses.json','w'),ensure_ascii=False,indent=1)
open(ROOT+'/docs/regions/mura-houses.md','w').write('# 忘れ村 — 家ごとの寸法と向き（部品班・住人班へ）\n\n機械で読む物は `design/regions/shima_src/mura/houses.json`（家・道の中心線・塀・橋・井戸・父の立つ所）。この表は `table.py` が書き出す。\n\n- 世界座標。向きはラジアン（局所 +z の向き = (sin a, cos a)）。幅は局所 x、奥行は局所 z で、**棟は奥行きの向き**。戸の向きは、戸の外を向く。\n- 一階2.5m、屋根45度。床の高さは仕上がりの床。\n- **8（魚を干す女）だけは高床**：床16.0の下に、道と同じ13.5の舟の物置。戸へは南の壁に沿う外階段で上がる（長さ3.2m・幅1.1m・西から東へ2.5m登り、戸の前に1.8×1.2mの踊り場）。道の向かい側、段の外の縁から1.9m離して、長さ4.9m・高さ2.5mの干し棚を立てる。この1.9mは守ること（刃が壁で止まる幅）。\n\n| 番 | 家 | 中心 x, z | 向き | 幅×奥行 | 床 | 階 | 軒／棟の高さ | 屋根 | 戸 | 戸の状態 |\n|---|---|---|---|---|---|---|---|---|---|---|\n'+'\n'.join(T)+'\n')
print(len(out),'軒')
