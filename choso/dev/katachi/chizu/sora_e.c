// 三角を、南から斜めに見下ろした向きで升へ塗る（sora.py が ctypes で呼ぶ）。奥行きの鍵は高さ
// t：三角ごとに x,y,z×3・材・種、b：足もとの高さ（4m、w×h、左上 bx,bz）、ue/sg＝上と下の起こし方、カゲ＝1 なら影の形（右下へ倒す）
#include <math.h>
static float fb(const float*b,int w,int h,float bx,float bz,float x,float z){ float u=(x-bx)/4,v=(z-bz)/4; if(u<0)u=0; if(v<0)v=0; if(u>w-1.01f)u=w-1.01f; if(v>h-1.01f)v=h-1.01f; int i=(int)u,j=(int)v; u-=i; v-=j; const float*p=b+j*w+i; return (p[0]*(1-u)+p[1]*u)*(1-v)+(p[w]*(1-u)+p[w+1]*u)*v; }
void nuru(const float*t,long n,const float*b,int bw,int bh,float bx,float bz,float S,float ox,float oy,int W,int H,float ue,float ma,float sg,int kage,float*Y,float*D,signed char*N,unsigned char*M,unsigned short*K){
 for(long q=0;q<n;q++){ const float*a=t+q*11; float U[3],V[3],E[3]; int s=0; float lo=1e9,hi=-1e9;
  for(int e=0;e<3;e++){ float x=a[e*3],y=a[e*3+1],z=a[e*3+2]; U[e]=(x+2560)*S-ox; V[e]=(z+2320)*S-oy; if(V[e]<lo)lo=V[e]; if(V[e]>hi)hi=V[e]; }
  if(hi<-240*S||lo>H+240*S) continue; { float l=fminf(U[0],fminf(U[1],U[2])),r=fmaxf(U[0],fmaxf(U[1],U[2])); if(r<-40*S||l>W+40*S) continue; }
  float ax=a[3]-a[0],ay=a[4]-a[1],az=a[5]-a[2],cx=a[6]-a[0],cy=a[7]-a[1],cz=a[8]-a[2],nx=ay*cz-az*cy,ny=az*cx-ax*cz,nz=ax*cy-ay*cx,l=sqrtf(nx*nx+ny*ny+nz*nz); if(l<1e-6) continue; nx/=l; ny/=l; nz/=l;
  if(ny<0&&!kage){ if(nz+ny*.4<0){ nx=-nx;ny=-ny;nz=-nz; } }
  for(int e=0;e<3;e++){ float d=a[e*3+1]-fb(b,bw,bh,bx,bz,a[e*3],a[e*3+2]); E[e]=d; if(kage){ float k=d>0?fminf(d,34):0; U[e]+=k*.42f*S; V[e]+=k*.20f*S; } else V[e]-=S*(d>0?ma*(1-expf(-ue*d/ma)):sg*d); }
  int x0=(int)ceilf(fminf(U[0],fminf(U[1],U[2]))-.5f),x1=(int)floorf(fmaxf(U[0],fmaxf(U[1],U[2]))-.5f),y0=(int)ceilf(fminf(V[0],fminf(V[1],V[2]))-.5f),y1=(int)floorf(fmaxf(V[0],fmaxf(V[1],V[2]))-.5f); if(x0<0)x0=0; if(y0<0)y0=0; if(x1>=W)x1=W-1; if(y1>=H)y1=H-1; if(x0>x1||y0>y1) continue;
  float ar=(U[1]-U[0])*(V[2]-V[0])-(U[2]-U[0])*(V[1]-V[0]); if(fabsf(ar)<1e-7f) continue; ar=1/ar;
  for(int j=y0;j<=y1;j++) for(int i=x0;i<=x1;i++){ float px=i+.5f,py=j+.5f,w1=((px-U[0])*(V[2]-V[0])-(U[2]-U[0])*(py-V[0]))*ar,w2=((U[1]-U[0])*(py-V[0])-(px-U[0])*(V[1]-V[0]))*ar,w0=1-w1-w2; if(w0<-1e-5f||w1<-1e-5f||w2<-1e-5f) continue; float y=w0*a[1]+w1*a[4]+w2*a[7]; long o=(long)j*W+i; if(y<=Y[o]) continue; Y[o]=y; D[o]=w0*E[0]+w1*E[1]+w2*E[2]; if(kage) continue; N[o*3]=(signed char)(nx*127); N[o*3+1]=(signed char)(ny*127); N[o*3+2]=(signed char)(nz*127); M[o]=(unsigned char)a[9]; K[o]=(unsigned short)a[10]; }
 } }
