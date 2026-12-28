// 光背：広間の奥で待つ主の後ろへ落ちる、窓の日の光。遠くの主は暗い石の前の小さな影で、名だけが先に出ていた。光を背に負わせ、入って2秒で「あそこに何か居る」と分かるようにする
//  窓から斜めに落ちる光の幕（主の 2.4m 後ろ）と、足もとの光だまり。近づくほど薄くなり、戦いの邪魔をしない。葬れば消える。力で倒した主の残した物（horinaoshi.js）にも、小さい物を落とす
import { THREE } from './engine.js';
const V = 'varying vec2 q; void main(){ q=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
export class Kouhai {
  /** o.s 大きさ（主の後ろ＝1、残った物＝.42）、o.min 近づいても残す明るさ */
  constructor(scene, time, x, z, floor, o = {}) {
    const S = o.s ?? 1; this.x = x; this.z = z; this.floor = floor; this.s = S; this.min = o.min ?? 0; const u = this.u = { t: time, k: { value: 0 } }, mk = (f, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: V, fragmentShader: `varying vec2 q; uniform float t,k; void main(){ ${f} }` })); m.scale.set(w, h, 1); m.renderOrder = 6; scene.add(m); return m; };
    // 幕：上の窓から斜めに落ちる光の筋だけ。体のまわりを明るませない（近くで、体に靄が纏わって見えるため）
    this.a = mk('float s=q.x-(1.-q.y)*.16, e=smoothstep(1.,.45,abs(q.x))*smoothstep(-1.,-.72,q.y)*smoothstep(1.,.2,q.y), w=smoothstep(.62,.34,abs(s))*(.62+.24*sin(s*11.+t*.10)+.14*sin(s*27.-t*.07)); float a=e*w*(.30+.16*q.y)*k; gl_FragColor=vec4(vec3(1.,.83,.56)*a,1.);', 5.2 * S, 5.4 * S); this.a.position.set(x, -99, z - 2.4 * S);
    this.b = mk('float d=dot(q,q); float a=pow(max(0.,1.-d),1.7)*.42*k; gl_FragColor=vec4(vec3(1.,.80,.52)*a,1.);', 4.6 * S, (S < 1 ? 4.6 : 3.4) * S); this.b.rotation.x = -Math.PI / 2; this.b.position.set(x, -99, z - (S < 1 ? 0 : .6));
  }
  tick(dt, p, on) { if (this.s < 1) this.a.rotation.y = Math.atan2(p.x - this.x, p.z - this.z); /* 物の光は、どこから見ても同じ幅 */ const d = Math.hypot(p.x - this.x, p.z - this.z); if (!this.y && d < 70) { this.y = this.floor(); /* 近くの本物の地面が届いてから測る */ this.a.position.y = this.y + 4.6 * this.s; this.b.position.y = this.y + .06; } const w = on ? Math.min(1, Math.max(this.min, (d - 7) / 16)) : 0, k = this.u.k; k.value += (w - k.value) * Math.min(1, dt * (w > k.value ? 2.2 : 1.1)); this.a.visible = this.b.visible = k.value > .01 && d < 90; }
}
