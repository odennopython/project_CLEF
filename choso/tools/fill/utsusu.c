// 三角を、番号と奥行きだけの画に写す。utsusu.py が gcc で組んで使う。画面（ブラウザ）は使わない
#include <math.h>
#include <stdint.h>
typedef struct{float x,y,z;}V;
static int W,H; static float *Z; static int32_t *ID; static float *SH; static float TX,TY;
static void tri(V a,V b,V c,int id,float sh){
  float ax=(a.x/(a.z*TX)*.5f+.5f)*W,ay=(.5f-a.y/(a.z*TY)*.5f)*H,bx=(b.x/(b.z*TX)*.5f+.5f)*W,by=(.5f-b.y/(b.z*TY)*.5f)*H,cx=(c.x/(c.z*TX)*.5f+.5f)*W,cy=(.5f-c.y/(c.z*TY)*.5f)*H;
  float x0=fminf(ax,fminf(bx,cx)),x1=fmaxf(ax,fmaxf(bx,cx)),y0=fminf(ay,fminf(by,cy)),y1=fmaxf(ay,fmaxf(by,cy)); if(x1<0||y1<0||x0>=W||y0>=H) return;
  int i0=x0<0?0:(int)x0,i1=x1>=W?W-1:(int)x1,j0=y0<0?0:(int)y0,j1=y1>=H?H-1:(int)y1; float d=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay); if(fabsf(d)<1e-9f) return; float ia=1/a.z,ib=1/b.z,ic=1/c.z; d=1/d;
  for(int j=j0;j<=j1;j++)for(int i=i0;i<=i1;i++){ float px=i+.5f,py=j+.5f,v=((px-ax)*(cy-ay)-(cx-ax)*(py-ay))*d,w=((bx-ax)*(py-ay)-(px-ax)*(by-ay))*d,u=1-v-w; if(u<0||v<0||w<0) continue; float q=u*ia+v*ib+w*ic; int k=j*W+i; if(q>Z[k]){Z[k]=q;ID[k]=id;SH[k]=sh;} }
}
static void clip(V a,V b,V c,int id,float sh){ const float n=.12f; V p[3]={a,b,c},o[4]; int m=0; for(int i=0;i<3;i++){ V s=p[i],e=p[(i+1)%3]; if(s.z>=n) o[m++]=s; if((s.z>=n)!=(e.z>=n)){ float t=(n-s.z)/(e.z-s.z); V q={s.x+(e.x-s.x)*t,s.y+(e.y-s.y)*t,n}; o[m++]=q; } } if(m>=3) tri(o[0],o[1],o[2],id,sh); if(m==4) tri(o[0],o[2],o[3],id,sh); }
void begin(int w,int h,float tx,float ty,float*z,int32_t*id,float*s){W=w;H=h;TX=tx;TY=ty;Z=z;ID=id;SH=s;for(int k=0;k<w*h;k++){z[k]=0;id[k]=-1;s[k]=0;}}
// M＝部品→カメラの 3x4（行ごと）。N＝部品→世界の 3x3（陰の計算用）。sun＝光の向き
void mesh(const float*p,const uint16_t*ix,int nt,const float*M,const float*N,const float*sun,int id){
  for(int t=0;t<nt;t++){ V v[3],w[3]; for(int k=0;k<3;k++){ const float*q=p+3*ix[3*t+k]; v[k].x=M[0]*q[0]+M[1]*q[1]+M[2]*q[2]+M[3]; v[k].y=M[4]*q[0]+M[5]*q[1]+M[6]*q[2]+M[7]; v[k].z=M[8]*q[0]+M[9]*q[1]+M[10]*q[2]+M[11]; w[k].x=N[0]*q[0]+N[1]*q[1]+N[2]*q[2]; w[k].y=N[3]*q[0]+N[4]*q[1]+N[5]*q[2]; w[k].z=N[6]*q[0]+N[7]*q[1]+N[8]*q[2]; }
    if(v[0].z<.12f&&v[1].z<.12f&&v[2].z<.12f) continue; V e={w[1].x-w[0].x,w[1].y-w[0].y,w[1].z-w[0].z},f={w[2].x-w[0].x,w[2].y-w[0].y,w[2].z-w[0].z}; float nx=e.y*f.z-e.z*f.y,ny=e.z*f.x-e.x*f.z,nz=e.x*f.y-e.y*f.x,l=sqrtf(nx*nx+ny*ny+nz*nz)+1e-12f,s=(nx*sun[0]+ny*sun[1]+nz*sun[2])/l; clip(v[0],v[1],v[2],id,.45f+.55f*fabsf(s)); }
}
// 高さの表（世界の座標で x0,z0 から st 刻み、nx×nz）
void grid(const float*h,int nx,int nz,float x0,float z0,float st,const float*C,const float*sun,int id){
  #define P(i,j) ({ float X=x0+(i)*st,Y=h[(j)*nx+(i)],Q=z0+(j)*st; V r={C[0]*X+C[1]*Y+C[2]*Q+C[3],C[4]*X+C[5]*Y+C[6]*Q+C[7],C[8]*X+C[9]*Y+C[10]*Q+C[11]}; r; })
  for(int j=0;j<nz-1;j++)for(int i=0;i<nx-1;i++){ if(isnan(h[j*nx+i])||isnan(h[j*nx+i+1])||isnan(h[(j+1)*nx+i])||isnan(h[(j+1)*nx+i+1])) continue; V a=P(i,j),b=P(i+1,j),c=P(i,j+1),d=P(i+1,j+1); if(a.z<.12f&&b.z<.12f&&c.z<.12f&&d.z<.12f) continue; float gx=(h[j*nx+i+1]-h[j*nx+i])/st,gz=(h[(j+1)*nx+i]-h[j*nx+i])/st,l=sqrtf(gx*gx+gz*gz+1),s=(-gx*sun[0]+sun[1]-gz*sun[2])/l; s=.35f+.65f*(s>0?s:0); clip(a,b,c,id,s); clip(b,d,c,id,s); }
}
