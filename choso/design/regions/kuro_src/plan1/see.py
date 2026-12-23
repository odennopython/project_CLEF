"""箱での下見：区画を本番の大地に埋め、建物・煙突を棟高の箱として立てて描く。python see.py 出力.jpg "x,z,向き,目の高さ,上下" …"""
import sys; from land import *
sys.path.insert(0,C+'/tools'); import massif
w=np.load(C+'/build/world.npz')['h']; cx,cz,R=1490.,910.,700.; g=np.arange(-R,R+.5,1.); GX,GZ=np.meshgrid(g+cx,g+cz); H1=nd.map_coordinates(w,[(GZ+2560)/2,(GX+2560)/2],order=1).astype('f4'); S=solid(True); m=(GX>=X0)&(GX<=X1)&(GZ>=Z0)&(GZ<=Z1); H1[m]=nd.map_coordinates(S,[(GZ[m]-Z0)/ST,(GX[m]-X0)/ST],order=0)
V=[(lambda v:(v[0]-cx,v[1]-cz,*v[2:]))([float(t) for t in a.split(',')]) for a in sys.argv[2:]]; massif.shots(H1,V,sys.argv[1],1.,R,col=(.52,.47,.42))
