# WebKit で遊ばせ、頁の処理の記憶を採る：xvfb-run -a /usr/bin/python3.12 wk.py <形> <遊ぶ秒> <port> [?…] [描かない=1]
import os as _o;_o.environ['LD_PRELOAD']='/tmp/claude-0/s/678062605581/scratchpad/omoi/mt.so';_o.environ['Malloc']='1'
import gi,sys,time,threading,http.server,os,glob
gi.require_version('Gtk','3.0');gi.require_version('WebKit2','4.1')
from gi.repository import Gtk,WebKit2,GLib
root,secs,port=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);q=sys.argv[4] if len(sys.argv)>4 else '';kara=len(sys.argv)>5 and sys.argv[5]=='1'
HAKO=os.environ.get('HAKO')
class H(http.server.SimpleHTTPRequestHandler):
    protocol_version='HTTP/1.1'
    def __init__(s,*a,**k): super().__init__(*a,directory=root,**k)
    def log_message(s,f,*a): pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',port),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
t0=time.time();L=lambda *a:print('%3ds'%(time.time()-t0),*a,flush=True)
m=WebKit2.UserContentManager();m.register_script_message_handler('log')
js="""const P=(...a)=>webkit.messageHandlers.log.postMessage(a.map(x=>x&&x.stack?x.message+' '+x.stack.slice(0,300):typeof x=='string'?x:(()=>{try{return JSON.stringify(x)}catch(e){return ''+x}})()).join(' ').slice(0,300));let n9=0;
for(const k of ['error','warn'])console[k]=(...a)=>{if(n9++<14)P(k,...a)};addEventListener('error',e=>P('ERR',e.message,e.filename,e.lineno,e.error||''));addEventListener('unhandledrejection',e=>P('REJ',e.reason));addEventListener('webglcontextlost',e=>P('GL失'),true);
{const Q=WebGL2RenderingContext.prototype;window.KARA=1;for(const k of ['texSubImage2D','texSubImage3D','compressedTexSubImage2D','compressedTexSubImage3D','bufferSubData','drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','drawRangeElements','blitFramebuffer']){const f=Q[k];Q[k]=function(...a){if(window.KARA)return;return f.apply(this,a)}}}
"""
js+="""\n;{const Q=WebGL2RenderingContext.prototype;const a=Q.texStorage2D,b=Q.texStorage3D,c=Q.texImage2D,d=Q.renderbufferStorage,e=Q.renderbufferStorageMultisample,f=Q.compressedTexImage2D;Q.texStorage2D=function(t,l,f,w,h){return a.call(this,t,1,f,f>=0x9270?4:1,f>=0x9270?4:1)};Q.texStorage3D=function(t,l,f,w,h,n){return b.call(this,t,1,f,f>=0x9270?4:1,f>=0x9270?4:1,1)};Q.renderbufferStorage=function(t,f,w,h){return d.call(this,t,f,1,1)};Q.renderbufferStorageMultisample=function(t,s,f,w,h){return e.call(this,t,s,f,1,1)}}\n""";E9=os.environ.get
if E9('NOSH'): js+="""\n;{const Q=WebGL2RenderingContext.prototype,o=Q.shaderSource,c=Q.createShader,T=new WeakMap();Q.createShader=function(t){const s=c.call(this,t);T.set(s,t);return s};Q.shaderSource=function(s,x){return o.call(this,s,T.get(s)==0x8B31?'#version 300 es\\nvoid main(){gl_Position=vec4(0.);}':'#version 300 es\\nprecision highp float;out vec4 c;void main(){c=vec4(1.);}')}}\n"""
if E9('NOAU'): js+="""\n;window.AudioContext=window.webkitAudioContext=undefined;\n"""
js+=open(os.path.dirname(os.path.abspath(__file__))+'/mem_hook.js').read()+"""\n;{window.WAB=0;const O=Worker;window.WL=[];window.Worker=class extends O{constructor(u,o){super(u,o);WL.push([String(u).split('/').pop(),performance.now()|0,1]);this.i9=WL.length-1}terminate(){WL[this.i9][2]=0;super.terminate()}}}"""
m.add_script(WebKit2.UserScript(js,0,0,None,None))
m.connect('script-message-received::log',lambda c,r:L(r.get_js_value().to_string()))
w=WebKit2.WebView.new_with_user_content_manager(m);s=w.get_settings();s.set_enable_webgl(True);s.set_hardware_acceleration_policy(WebKit2.HardwareAccelerationPolicy.ALWAYS)
dead=[0]
def dn(v,r): L('★落ちた',r);dead[0]=1
w.connect('web-process-terminated',dn)
win=Gtk.Window();win.set_default_size(852,393);win.add(w);win.show_all();w.load_uri(f'http://127.0.0.1:{port}/{q}')
me=os.getpid();pk=[0];st={'m':'','go':0,'t':0}
def kids(p):
    try:c=open(f'/proc/{p}/task/{p}/children').read().split()
    except: return []
    return [x for k in c for x in [k]+kids(k)]
def rss():
    r=0
    for k in kids(me):
        try:
            if 'WebKitWebProces' in open(f'/proc/{k}/comm').read(): r=max(r,int([l for l in open(f'/proc/{k}/status') if l.startswith('RssAnon')][0].split()[1])//1024+int([l for l in open(f'/proc/{k}/status') if l.startswith('RssShmem')][0].split()[1])//1024)
        except: pass
    return r
S=[]
import signal
def bun(tag):
    for k in kids(me):
        try:
            if 'WebKitWebProces' in open(f'/proc/{k}/comm').read(): os.kill(int(k),signal.SIGURG);time.sleep(2);os.system(f"cp /dev/shm/mt.{k}.txt /dev/shm/mt_{'t' if '題名' in tag else 'e'}.txt")
        except Exception as e: L('x',e)
def bun0(tag):
    for k in kids(me):
        try:
            if 'WebKitWebProces' not in open(f'/proc/{k}/comm').read(): continue
            T={};n='';sz=0;big=[]
            for l in open(f'/proc/{k}/smaps'):
                p=l.split()
                if len(p)>=5 and '-' in p[0] and ':' in p[3]: n=' '.join(p[5:]) or '(名無し)';a,b=p[0].split('-');sz=(int(b,16)-int(a,16))//1048576;pm=p[1]
                elif l.startswith('Rss:'):
                    r=int(p[1])/1024;key=n if n.startswith('[') else ('(名無し)'+pm+(' 領域%d'%(sz if sz<64 else sz//64*64)) if n=='(名無し)' else n.split('/')[-1]);T[key]=T.get(key,0)+r
            L(tag,'｜'.join(f'{a} {int(b)}' for a,b in sorted(T.items(),key=lambda q:-q[1])[:16]))
        except Exception as e: L('x',e)
def smp():
    r=rss();S.append((time.time()-t0,r,st['m']));return True
def ev(code,f=None): w.evaluate_javascript(code,-1,None,None,None,(lambda v,r:f(fin(v,r))) if f else None)
def fin(v,r):
    try:return v.evaluate_javascript_finish(r).to_string()
    except Exception as e:return 'x '+str(e)[:80]
ow=[0]
def owari():
    if ow[0]: return
    ow[0]=1;L('終わり前',rss());bun('終わり');ev("(()=>{try{const b=$vm.gc.length;for(let i=0;i<3;i++)$vm.gc();return 'gc済 '}catch(e){return 'gc無し '+e.message}})()",lambda x:L(x));GLib.timeout_add(2500,lambda:(L('掃除の後',rss()),ev("(()=>{let n=0;for(const q of WL)n+=q[2];return n+' '+WL.filter(q=>q[2]).map(q=>q[0]).join(' ')})()",lambda x:L('生きた裏方',x)),False)[-1]);GLib.timeout_add(4500,lambda:(Gtk.main_quit(),False)[-1])
def tick():
    def g(x):
        a=(x or '').split('|');st['m']=a[0]
        if a[0]=='title' and not st['go']: st['go']=1;L('題名',rss(),'MB');bun('題名の内訳');ev(('window.KARA=1;' if kara else '')+"setTimeout(()=>{__g.go?__g.go():document.getElementById('go').click()},1500)")
        if a[0]=='play' and not st['t']: st['t']=time.time();L('遊び始め',rss(),'MB');ev("(()=>{const g=__g;setInterval(()=>{g.P.hp=100;g.P.stm=100;g.P.safe=1;g.IN.my=1;g.IN.run=1;g.IN.mx=Math.sin(performance.now()/2600)*.6;if(g.P.cl)g.P.clDrop=1},16)})()")
        if st['t'] and int(time.time()-t0)%10<3: L(x,'｜',rss(),'MB')
        if st['t'] and time.time()-st['t']>secs*.5 and st['go']==1: st['go']=2;L('村へ');ev("(()=>{const g=__g,x=-1150,z=1985;g.P.pos.set(x,g.W.ground(x,z,999)+.1,z);g.W.fit?.(x,z)})()")
        if st['t'] and time.time()-st['t']>secs: owari()
    if dead[0]: Gtk.main_quit();return False
    ev("(()=>{const g=window.__g;return g?g.mode+'|'+[g.P?.pos.x|0,g.P?.pos.z|0,g.R?.r.info.programs.length,g.R?.scale,g.R?.half?30:60,g.R?.r.info.memory.textures,g.R?.r.info.memory.geometries,'GPU',(()=>{const S=m=>[...m.values()].reduce((a,q)=>a+q.s,0)/1048576|0;return [S(MEM.tex),S(MEM.rb),S(MEM.buf)].join('+')})(),'裏',WL.filter(q=>q[2]).length,'圧',g.R?.r.extensions.has('WEBGL_compressed_texture_astc')?1:0].join(' '):''})()",g);return True
GLib.timeout_add(500,smp);GLib.timeout_add(3000,tick);GLib.timeout_add_seconds(secs+75,Gtk.main_quit);Gtk.main()
print('山',max(s[1] for s in S),'MB　終わり',S[-1][1],'落ちた' if dead[0] else '生きている');os._exit(0)
