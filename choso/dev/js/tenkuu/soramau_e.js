// 空守が降りて来る時の、床を走る影（輪の形の体なので、真ん中が抜けている）。板一枚・描く命令一つ
import { THREE } from '../engine.js';
import { sugu } from '../aizu.js';
export { THREE };
export const sugu9 = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), sugu(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { a: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform float a; void main(){ float r=length(u*vec2(1.,1.)), w=smoothstep(.98,.70,r)*mix(.55,1.,smoothstep(.18,.42,r)), t=smoothstep(.10,.04,abs(abs(u.x)-.62+u.y*.18))*smoothstep(1.,.7,abs(u.y)); float s=max(w,t)*a; if(s<.01) discard; gl_FragColor=vec4(.030,.034,.050,s); }' }))); m.frustumCulled = false; m.renderOrder = 6; m.visible = false; return m; };
