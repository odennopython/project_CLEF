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
if(st==1&&g.mode=='play'){st=2;const [x,z]=[%s];g.S.slain.push('boss_oldrek');g.R.adapt=()=>{};g.R.half=0;g.P.pos.set(x,g.W.ground(x,z,999)+.1,z);g.W.fit?.(x,z);setInterval(()=>{g.P.hp=100;g.P.safe=9;g.P.stm=100;g.IN.my=1;g.IN.run=1;g.IN.mx=Math.sin(performance.now()/2500)*.5},30);
const R=g.R,rf=R.render;window.RT=[];R.render=function(...a){const t=performance.now();rf.apply(this,a);RT.push(performance.now()-t)};setTimeout(()=>{window.NF=0;if(window.AC)for(const k in AC)AC[k]=0;RT.length=0;R.kz.j.length=0;R.kz.d.length=0},%d);setTimeout(()=>{const q=(L,p)=>{const s=[...L].sort((a,b)=>a-b);return (s[s.length*p|0]??0).toFixed(1)};P('コマ '+R.kz.j.length+' 全計算 '+q(R.kz.j,.5)+' / '+q(R.kz.j,.9)+' / '+q(R.kz.j,.99)+'　うち描く側の命令 '+q(RT,.5)+' / '+q(RT,.9)+'　間隔 '+q(R.kz.d,.5)+' 飛頂 '+!!g.R.r.getContext().getExtension('WEBGL_provoking_vertex')+' 束描き '+!!g.R.r.getContext().getExtension('WEBGL_multi_draw'));if(window.AC){const n=R.kz.j.length;P(Object.entries(AC).sort((a,b)=>b[1]-a[1]).map(e=>e[0]+' '+(e[1]/n).toFixed(2)).join('｜'))}P('終')},%d)}},200);"""%(xz,int(secs*(float(sys.argv[5]) if len(sys.argv)>5 else .4)*1000),secs*1000)
m.add_script(WebKit2.UserScript.new(js,WebKit2.UserContentInjectedFrames.ALL_FRAMES,WebKit2.UserScriptInjectionTime.START,None,None))
def msg(_,r):
    s=r.get_js_value().to_string(); print('%3ds'%(time.time()-t0),s[:900],flush=True)
    if s=='終': Gtk.main_quit()
m.connect('script-message-received::log',msg)
w=Gtk.Window(); w.set_default_size(852,393); import shutil; v=WebKit2.WebView(user_content_manager=m,web_context=WebKit2.WebContext.new_ephemeral()); s=v.get_settings(); s.set_enable_webgl(True); s.set_hardware_acceleration_policy(WebKit2.HardwareAccelerationPolicy.ALWAYS); w.add(v); w.show_all(); v.load_uri('http://127.0.0.1:%d/'%port); GLib.timeout_add_seconds(secs+75,Gtk.main_quit); Gtk.main()
