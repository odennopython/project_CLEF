# 波打ち際のもう一手：縁を丸く、薄い所は透けて消える。三段（いま寄せる縁・前の波が残した筋・沖の千切れ）。束15 の後に当てる。python3 awa_b.py <js>
import sys,pathlib
D=pathlib.Path(__file__).parent; p=pathlib.Path(sys.argv[1])/'world.js'; s=p.read_text(); O=(D/'awa.glsl').read_text().strip(); N=(D/'awa2.glsl').read_text().strip()
def r(a,b):
    global s
    if s.count(a)!=1: sys.exit(f'{s.count(a)} 個 {a[:90]}')
    s=s.replace(a,b)
r(O,N)
r("float ed=sd-(.10+.62*vn(w.xz*.9+3.)+.30*vn(w.xz*2.7-7.))*(.62+.38*sin(t*.55+n0*5.))*op, ph=sd*.62+t*.16+n0*1.3,","float A9=(.16+.85*vn(w.xz*.42+3.)+.28*vn(w.xz*1.3-7.))*op, f9=t*.55+n0*2.2, ed=sd-A9*(.62+.38*sin(f9)), ph=sd*.42+t*.10+n0*.9,")
i=s.index("aw=awa(w.xz,ed,pw,t);"); j=s.index(" }\n",i); s=s[:i]+"aw=awa(w.xz,ed,sd-A9*.24,fract(f9/6.2832+.25),ph,pw,t);"+s[j:]
r("fo*.8); al=max(al,fo*.8);","fo*.86); al=max(al,fo*.86);")
p.write_text(s); print('できた 泡の三段')
