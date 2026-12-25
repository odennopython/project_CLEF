# 濡れた砂の白い帯。水たまりの所が、砂の波で傾いた鏡になり、面の全部が白く光っていた。水の膜は波の谷とむらのある所だけに残し、膜の上は平らに、ほかは粗くする。照り返しは頭打ちでなく、なだらかに抑える。束7の後に当てる。python3 obi.py <js> [膜でない所の強さ .35] [抑えの高さ .25]
import sys,pathlib
p=pathlib.Path(sys.argv[1])/'terrain.js'; s=p.read_text(); K=sys.argv[2] if len(sys.argv)>2 else '.35'; C=sys.argv[3] if len(sys.argv)>3 else '.25'
def r(a,b):
    global s
    if s.count(a)!=1: sys.exit(f'入れる所が {s.count(a)} 個 {a[:80]}')
    s=s.replace(a,b)
r('void lay(vec2 uv,float s,float l,float cut','float gWt,gFm; void lay(vec2 uv,float s,float l,float cut')
r('gA=occ;','gA=occ; gFm=1.; gWt=max(wet,pud);')
r('// 火口の底の熾き','/* 濡れた砂の水の膜：gFm。波の跡の谷と、むらのある所だけ */ if(gWt>.35&&!st&&k<.6&&pv<.5){ float hw=smoothstep(.35,.75,gWt)*(1.-g*.7)*(1.-pv), hm=smoothstep(.36,.86,vn(vW.xz*.83+9.)*.62+vn(vW.xz*3.7)*.22+(1.-namiato(vW.xz))*.30); hm*=1.-smoothstep(.02,.10,fpx)*.5; gFm=mix(1.,hm,hw); gR=max(gR,mix(gR,mix(.50,.26,hm),hw)); gN=normalize(mix(gN,wn,hm*hw*.35)); }\n        // 火口の底の熾き')
r('reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(1.1));','{ float hw=smoothstep(.35,.75,gWt); vec3 s0=min(reflectedLight.directSpecular,vec3(1.1)), s1=reflectedLight.directSpecular*mix(%s,.9,gFm); s1/=1.+dot(s1,vec3(.3,.6,.1))/%s; reflectedLight.directSpecular=mix(s0,s1,hw); }'%(K,C))
p.write_text(s); print('できた 帯')
