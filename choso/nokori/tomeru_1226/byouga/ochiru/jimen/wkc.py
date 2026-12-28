# iPhone と同じ JS の仕組み（WebKit の JavaScriptCore）で、一コマの計算を測る：xvfb-run -a /usr/bin/python3.12 wkj.py <形> x,z <port> <秒>
import gi,sys,time,threading,http.server,os
gi.require_version('Gtk','3.0');gi.require_version('WebKit2','4.1')
from gi.repository import Gtk,WebKit2,GLib
root,xz,port,secs=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4])
class H(http.server.SimpleHTTPRequestHandler):
    protocol_version='HTTP/1.1'
    def __init__(s,*a,**k): super().__init__(*a,directory=root,**k)
    def log_message(s,f,*a): pass
threading.Thread(target=http.server.ThreadingHTTPServer(('127.0.0.1',port),H).serve_forever,daemon=True).start()
t0=time.time(); m=WebKit2.UserContentManager(); m.register_script_message_handler('log')
js="""const P=s=>webkit.messageHandlers.log.postMessage(''+s);addEventListener('error',e=>P('ERR '+e.message+' '+e.lineno));addEventListener('unhandledrejection',e=>P('REJ '+(e.reason?.stack??e.reason)));
{const Q=WebGL2RenderingContext.prototype;window.KARA=0;for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const f=Q[k];Q[k]=function(...a){if(window.KARA)return;return f.apply(this,a)}}}
window.KARA=1;let st=0;setInterval(()=>{const g=window.__g;if(!g)return;if(!st&&g.mode=='title'){st=1;P('題名');g.go();}
if(st==1&&g.mode=='play'){st=2;const [x,z]=[%s];g.S.slain.push('boss_oldrek');g.R.adapt=()=>{};g.R.half=0;g.P.pos.set(x,g.W.ground(x,z,999)+.1,z);g.W.fit?.(x,z);const nap=ms=>new Promise(o=>setTimeout(o,ms));(async()=>{await nap(%d);window.requestAnimationFrame=()=>0;await nap(300);let sd=7;Math.random=()=>(sd=sd*16807%%2147483647)/2147483647;const R=g.R;const X=g.P.pos.x,Z=g.P.pos.z;const go=(dt,N)=>{let a=0,b=0;for(let i=0;i<N;i++){g.P.hp=100;g.P.safe=9;g.P.stm=100;g.IN.my=1;g.IN.run=1;g.IN.mx=Math.sin(i/40)*.5;const t0=performance.now();g.step(dt);const t1=performance.now();R.render(g.P.pos,dt);a+=t1-t0;b+=performance.now()-t1}return [a/N,b/N]};go(1/30,40);const KB=g.KB,W=g.W,me=async(n,f,u)=>{const o=[];for(let k=0;k<2;k++){g.P.pos.set(X,W.ground(X,Z,999)+.1,Z);f&&f();const [a,b]=go(1/30,50);o.push(b.toFixed(1)+'/'+a.toFixed(1));u&&u();await nap(300)}P(n+' '+o.join(' '))};const H=L=>[()=>L.forEach(o=>o&&(o.layers.mask=0)),()=>L.forEach(o=>o&&(o.layers.mask=1))];await me('素');const K9=R.scene.children.filter(o=>o.name==='kibutsu');await me('奇物なし',...H(K9));await me('鎖なし',...H([KB.ks]));await me('浮石魚なし',...H([KB.fu,KB.sk]));await me('灯なし',...H([KB.g,KB.b]));{const t=KB.tick;await me('奇物の計算なし',()=>{KB.tick=()=>{}},()=>{KB.tick=t})}{const k=W.t.kime,t=k&&k.tick;if(k)await me('升なし',()=>{k.tick=()=>{}},()=>{k.tick=t})}await me('地形なし',...H([W.t.mesh]));await me('素2');P('終')})();}},200);"""%(xz,secs*1000)
m.add_script(WebKit2.UserScript.new(js,WebKit2.UserContentInjectedFrames.ALL_FRAMES,WebKit2.UserScriptInjectionTime.START,None,None))
def msg(_,r):
    s=r.get_js_value().to_string(); print('%3ds'%(time.time()-t0),s[:900],flush=True)
    if s=='終': Gtk.main_quit()
m.connect('script-message-received::log',msg)
w=Gtk.Window(); w.set_default_size(852,393); import shutil; v=WebKit2.WebView(user_content_manager=m,web_context=WebKit2.WebContext.new_ephemeral()); s=v.get_settings(); s.set_enable_webgl(True); s.set_hardware_acceleration_policy(WebKit2.HardwareAccelerationPolicy.ALWAYS); w.add(v); w.show_all(); v.load_uri('http://127.0.0.1:%d/'%port); GLib.timeout_add_seconds(secs+75,Gtk.main_quit); Gtk.main()
