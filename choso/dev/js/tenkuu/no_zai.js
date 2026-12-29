// 野の部品の材：都の石の材（ishi.js）に、点ごとの上塗りの色と灯りを足す。iro.a：0＝元の色、100＝上塗り、128 より上＝光る
import { ishi } from './ishi.js';
export function noZai() {
  const m = ishi(), f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 iro; varying vec4 vIr;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vIr=iro;');
    const a = 'diffuseColor.rgb=kc;'; if (!s.fragmentShader.includes(a)) return console.warn('野の材：色を入れる所が無い');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vIr;').replace(a, `if(vIr.a>.01){ vec3 ic=vIr.rgb/max(vIr.a>.99?1.:1.,.01); ic*=ic; float lm=dot(kc4.rgb,vec3(.33)), l0=dot(textureLod(tC,tu,7.).rgb,vec3(.33)), de=clamp(lm/max(l0,.02),.35,1.9), n1=vn(w9.xz*.9+w9.y*.7), n2=vn(vec2(w9.x+w9.z,w9.y)*4.7); kc=ic*mix(1.,de,vM==22?0.:vM==17?.30:vM==13?.35:.75)*(.74+.34*n1+.18*n2); kc=mix(kc,kc*vec3(.62,.56,.50),(1.-vK.x)*(1.-vK.x)*.6); gR=clamp(gR,.55,1.); gM=vM==9?.55:vM==3?.85:0.; if(vM==22){ gR=.10+.18*n2; gM=0.; { float fr=pow(1.-clamp(abs(dot(normalize(cameraPosition-w9),normalize(cross(dFdx(w9),dFdy(w9))))),0.,1.),2.5); kc*=(.42+.55*n1)*(1.+.9*fr); } /* 硝子と氷：面は滑らかで、縁ほど明るい */ gE=vec3(0.); } if(vIr.a>.503){ gE=ic*(vIr.a-.5)*2.*(1.3+.5*sin(gt*1.1+w9.x*.7+w9.z*.9)); kc*=.4; } }
        diffuseColor.rgb=kc;`); }; m.customProgramCacheKey = () => 'tkno3'; return m;
}
