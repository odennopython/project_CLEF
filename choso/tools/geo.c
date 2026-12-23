// 大地の彫り：水滴の浸食・崩れ・下見の描画。gcc -O3 -march=native -ffast-math -shared -fPIC -o build/geo.so tools/geo.c -lm
#include <math.h>
#include <stdlib.h>
#include <string.h>
typedef unsigned int u32; static u32 rs; static inline float rn(){ rs^=rs<<13; rs^=rs>>17; rs^=rs<<5; return (rs>>8)*(1.f/16777216.f); }
// h: n*n（m単位）, k: 削れやすさ 0..1（0 は触らない）, cell: 格子の幅
void erode(float*h,const float*k,int n,float cell,int drops,int seed){
  rs=seed|1; int R=2; float w[25]; float s=0; int c=0; for(int j=-R;j<=R;j++)for(int i=-R;i<=R;i++){ float d=sqrtf(i*i+j*j); w[c]=d<=R+.3f?R+.6f-d:0; s+=w[c++]; } for(c=0;c<25;c++) w[c]/=s;
  for(int q=0;q<drops;q++){ float x=3+rn()*(n-7),y=3+rn()*(n-7); if(k[(int)y*n+(int)x]<=.01f) continue; float dx=0,dy=0,v=1,wa=1,sd=0;
    for(int t=0;t<90;t++){ int ix=x,iy=y; if(ix<3||iy<3||ix>n-5||iy>n-5) break; float u=x-ix,z=y-iy; float*p=h+iy*n+ix; float a=p[0],b=p[1],e=p[n],f=p[n+1]; float gx=((b-a)*(1-z)+(f-e)*z)/cell, gy=((e-a)*(1-u)+(f-b)*u)/cell, h0=a*(1-u)*(1-z)+b*u*(1-z)+e*(1-u)*z+f*u*z;
      dx=dx*.12f-gx*.88f; dy=dy*.12f-gy*.88f; float l=sqrtf(dx*dx+dy*dy); if(l<1e-5f) break; dx/=l; dy/=l; float nx=x+dx,ny=y+dy; int jx=nx,jy=ny; if(jx<3||jy<3||jx>n-5||jy>n-5) break; float U=nx-jx,Z=ny-jy; float*q2=h+jy*n+jx; float h1=q2[0]*(1-U)*(1-Z)+q2[1]*U*(1-Z)+q2[n]*(1-U)*Z+q2[n+1]*U*Z; float dh=h1-h0, cap=fmaxf(-dh/cell,.02f)*v*wa*3.2f; float K=k[iy*n+ix];
      if(sd>cap||dh>0){ float dp=dh>0?fminf(dh,sd):(sd-cap)*.25f; sd-=dp; p[0]+=dp*(1-u)*(1-z); p[1]+=dp*u*(1-z); p[n]+=dp*(1-u)*z; p[n+1]+=dp*u*z; }
      else { float er=fminf((cap-sd)*.22f,-dh*.8f)*K; c=0; for(int j=-R;j<=R;j++)for(int i=-R;i<=R;i++) p[j*n+i]-=er*w[c++]; sd+=er; }
      v=sqrtf(fmaxf(v*v-dh*1.6f,.05f)); if(v>4) v=4; wa*=.985f; x=nx; y=ny; } } }
// 崩れ：lim（格子ごとの、隣との高さの差の上限 m）を超えた分を落とす
void slump(float*h,const float*lim,int n,int it){ for(int t=0;t<it;t++){ for(int a=0;a<2;a++){ int d=a?n:1; for(int j=1;j<n-1;j++)for(int i=1;i<n-1;i++){ float*p=h+j*n+i; float g=p[0]-p[d],m=lim[j*n+i]; if(g>m){ float q=(g-m)*.24f; p[0]-=q; p[d]+=q; } else if(g<-m){ float q=(-g-m)*.24f; p[0]+=q; p[d]-=q; } } } } }
// 下見：高さの場を透視で描く。col: n*n*3
void view(const float*h,const float*col,int n,float cell,float ox,float oz,float ex,float ey,float ez,float yaw,float pit,float fov,int W,int H,float sea,float*out){
  float tf=tanf(fov*.5f),cy=cosf(yaw),sy=sinf(yaw); for(int X=0;X<W;X++){ float sx=((X+.5f)/W*2-1)*tf*W/H; float rx=sy+cy*sx*-1, rz=cy+sy*sx; int top=H; float dist=1.2f; float l=1; // 列ごとに手前から奥へ
    while(dist<4200&&top>0){ float px=ex+rx*dist,pz=ez+rz*dist; float gx=(px-ox)/cell,gz=(pz-oz)/cell; if(gx<1||gz<1||gx>n-3||gz>n-3) break; int i=gx,j=gz; float u=gx-i,v=gz-j; const float*p=h+j*n+i; float y=p[0]*(1-u)*(1-v)+p[1]*u*(1-v)+p[n]*(1-u)*v+p[n+1]*u*v; int wt=y<sea; if(wt) y=sea; float s=((y-ey)/dist-tanf(pit))/tf; int Y=(int)((1-(s*.5f+.5f))*H); if(Y<0)Y=0; if(Y<top){ const float*c=col+((int)(gz+.5f)*n+(int)(gx+.5f))*3; float f=1-expf(-dist*.00055f); float C[3]={c[0],c[1],c[2]}; if(wt){C[0]=.16f;C[1]=.24f;C[2]=.29f;} for(int q=Y;q<top;q++){ float*o=out+(q*W+X)*3; o[0]=C[0]*(1-f)+.80f*f; o[1]=C[1]*(1-f)+.80f*f; o[2]=C[2]*(1-f)+.80f*f; } top=Y; } dist+=fmaxf(.4f,dist*.0035f); } 
    for(int q=0;q<top;q++){ float*o=out+(q*W+X)*3; float t=(float)q/H; o[0]=.42f+.40f*t; o[1]=.52f+.30f*t; o[2]=.64f+.18f*t; } } }
