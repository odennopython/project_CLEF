"""大地の下見（10秒ほど。heavy.sh 不要）：python tools/look_land.py 出力.jpg "x,z,向き,目の高さ,上下" …
向きはラジアン（0=南 +z、3.14=北、1.57=東）。目の高さは地面から m。上下は見上げる角（.1 で少し上）。build/world.npz の今の地形を簡易に描く。"""
import sys,os,numpy as np; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import massif
h=np.load(massif.ROOT+'/build/world.npz')['h'].astype(np.float32); V=[tuple(float(v) for v in a.split(',')) for a in sys.argv[2:]]; massif.shots(h,V,sys.argv[1],2,2560)
