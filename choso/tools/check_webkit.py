# Safari と同じ WebKit で、題名まで着くか・落ちないかを見る：xvfb-run -a /usr/bin/python3.12 tools/check_webkit.py <game> <秒> [ポート] [?lite]（3.12 でないと gi が読めない）
import gi,sys,time,threading,http.server,functools,os
gi.require_version('Gtk','3.0');gi.require_version('WebKit2','4.1')
from gi.repository import Gtk,WebKit2,GLib
root,secs=sys.argv[1],int(sys.argv[2]);port=int(sys.argv[3]) if len(sys.argv)>3 else 8391;q=sys.argv[4] if len(sys.argv)>4 else ''
B=[0,0]
class H(http.server.SimpleHTTPRequestHandler):
    protocol_version='HTTP/1.1'
    def __init__(s,*a,**k): super().__init__(*a,directory=root,**k)
    def log_message(s,f,*a):
        if '404' in str(a) and 'arsenal' not in str(a): print('404',a[0],flush=True)
    def copyfile(s,a,b): n=os.fstat(a.fileno()).st_size;B[0]+=n;B[1]+=1;super().copyfile(a,b)
sv=http.server.ThreadingHTTPServer(('127.0.0.1',port),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
t0=time.time();L=lambda *a:print('%3ds'%(time.time()-t0),*a,flush=True)
m=WebKit2.UserContentManager();m.register_script_message_handler('log')
js="""const P=(...a)=>webkit.messageHandlers.log.postMessage(a.map(x=>x&&x.stack?x.message+' '+x.stack.slice(0,300):typeof x=='string'?x:(()=>{try{return JSON.stringify(x)}catch(e){return ''+x}})()).join(' ').slice(0,700));
for(const k of ['error','warn'])console[k]=(...a)=>P(k,...a);addEventListener('error',e=>P('ERR',e.message,e.filename,e.lineno,e.error||''));addEventListener('unhandledrejection',e=>P('REJ',e.reason));
addEventListener('webglcontextlost',e=>P('GL失'),true);const W0=Worker;window.Worker=class extends W0{constructor(u,o){super(u,o);this.addEventListener('error',e=>P('WORKER',''+u,e.message,e.lineno))}};
"""
m.add_script(WebKit2.UserScript(js,0,0,None,None))
m.connect('script-message-received::log',lambda c,r:L(r.get_js_value().to_string()))
w=WebKit2.WebView.new_with_user_content_manager(m);s=w.get_settings();s.set_enable_webgl(True);s.set_hardware_acceleration_policy(WebKit2.HardwareAccelerationPolicy.ALWAYS)
w.connect('web-process-terminated',lambda v,r:L('落ちた',r))
win=Gtk.Window();win.set_default_size(640,296);win.add(w);win.show_all();w.load_uri(f'http://127.0.0.1:{port}/{q}')
def st():
    w.evaluate_javascript("(()=>{const b=document.getElementById('bar'),g=window.__g;return JSON.stringify({bar:b&&b.style.width,msg:document.getElementById('msg')?.textContent,mode:g&&g.mode,t:performance.now()|0})})()",-1,None,None,None,lambda v,r:L(fin(v,r),'%.0fMB %d個'%(B[0]/1e6,B[1])));return True
def fin(v,r):
    try:return v.evaluate_javascript_finish(r).to_string()
    except Exception as e:return 'x '+str(e)[:80]
GLib.timeout_add(5000,st);GLib.timeout_add_seconds(secs,Gtk.main_quit);Gtk.main()
