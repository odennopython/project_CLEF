"""目の前の細かい目：python3 hoso.py <js フォルダ>。繰り返しで貼る部品（石積み・岩・氷…）と地形に、近い所（部品 9m・地形 8m まで）だけ、細かい目を1枚重ねる。走査の絵の部品には、前から同じ物が在る。新しい絵は使わない"""
import sys,os,shutil
J=sys.argv[1].rstrip('/'); O={}
def ed(f,rs):
    s=O.get(f) or open(f'{J}/{f}').read()
    for a,b in rs:
        if s.count(a)!=1: raise SystemExit(f'当たらない {f} {s.count(a)}か所：{a[:120]}')
        s=s.replace(a,b)
    O[f]=s
ed('engine.js',[("          gNm=normalize(vNM*(oN+dn*nb)); }","""          vec3 dv=vec3(0.); float dw=(1.-smoothstep(4.,9.,dist))*step(m0.w,.5)*step(-1.5,m2.w); if(dw>.01){ vec3 a3=abs(wN); int ax=a3.y>max(a3.x,a3.z)?1:a3.x>a3.z?0:2; float ds=max(m2.y,m0.y*2.6),dl=m2.x; vec2 q=(ax==1?vFogW.xz:ax==0?vFogW.zy:vFogW.xy)*ds, dx=(ax==1?pX.xz:ax==0?pX.zy:pX.xy)*ds, dy=(ax==1?pY.xz:ax==0?pY.zy:pY.xy)*ds; float v=dot(textureGrad(tC,vec3(q,dl),dx,dy).rgb,l3)/max(dot(textureLod(tC,vec3(q,dl),6.).rgb,l3),.01); kc*=mix(1.,clamp(v,.55,1.5)/.988,dw*.75); vec2 e=(textureGrad(tN,vec3(q,dl),dx,dy).rg*2.-1.)*dw*1.; dv=ax==1?vec3(e.x,0.,-e.y):ax==0?vec3(0.,e.y,e.x):vec3(e.x,e.y,0.); } // 目の前だけ：絵の1画素が画面の数画素に伸びる所を、細かい目で埋める
          gNm=normalize(vNM*(oN+dn*nb)+mat3(viewMatrix)*dv); }""")])
ed('terrain.js',[("        // 遠い斜面：細かい目は平均されて","""        // 足もと：絵の1画素が画面の数画素に伸びる近さでは、細かい目（崖は岩、ほかは割れ目の無い石）を重ねる。明るさは絵全体の平均で割るので、平均は変わらない
        { float dw=(1.-smoothstep(3.5,8.,dist))*smoothstep(.02,.22,abs(k-.5))*(k>.5?1.:smoothstep(.02,.22,abs(pv-.5))); /* 材と向きの替わり目では消えて、筋を出さない */ if(dw>.01){ bool cl=k>.5, ro=pv>.5; float dl=cl?${L('rock')}.:ro?${L('stone')}.:float(DM[r]), ds=cl?.83:ro?.97:DS[r].x; vec2 q=(cl?(px?vW.zy:vW.xy):vW.xz)*ds, ex=(cl?(px?dX.zy:dX.xy):dX.xz)*ds, ey=(cl?(px?dY.zy:dY.xy):dY.xz)*ds; // 絵を9cmほどに均した物で割り、細かいむらだけを取り出す（大きなむらと平均の明るさは変えない）
          float v=dot(textureGrad(tC,vec3(q,dl),ex,ey).rgb,vec3(.3,.6,.1))/max(dot(textureLod(tC,vec3(q,dl),6.).rgb,vec3(.3,.6,.1)),.004); v=clamp(cl||ro?v:pow(v,DS[r].y),.55,1.5)/(cl?0.989:ro?0.997:DS[r].z); c*=mix(1.,v,dw*(cl||ro?.8:DS[r].w)); tn.rg+=(textureGrad(tN,vec3(q,dl),ex,ey).rg-.5)*dw*(cl||ro?1.1:1.3); } }
        // 遠い斜面：細かい目は平均されて""")])
ed('terrain.js',[("const vec4 PR[7]=${v4(PR)};","const vec4 PR[7]=${v4(PR)}; const int DM[7]=${ints(DM)}; const vec4 DS[7]=${v4(DS)};"),
("//      覆いの始まりの高さ, 幅, 崖の始まり(法線y), 覆いの量\n","// 足もとの細かい目（近い所だけ）：地方ごとの材と、[1mあたりの繰り返し, むらの強め方, 平均を1に戻す割り数, 濃さ]\nconst DM = ['salt', 'mud', 'turf', 'blacksand', 'mud', 'snow', 'blacksand'], DS = [[1.05, 1, .981, .8], [.9, 1, .972, .7], [1.05, 1, .951, .75], [.95, 1.4, .983, .85], [.9, 1, .972, .7], [1.1, 3, 1.017, .9], [1.15, 1.4, .983, .75]];\n//      覆いの始まりの高さ, 幅, 崖の始まり(法線y), 覆いの量\n")])
for f,s in O.items(): open(f'{J}/{f}.t','w').write(s); shutil.copymode(f'{J}/{f}',f'{J}/{f}.t'); os.replace(f'{J}/{f}.t',f'{J}/{f}')
print('当てた')
