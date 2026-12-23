#include <math.h>
#include <stdlib.h>
// 三角形を深さつきで塗る（下見用）。T: n*9 世界座標、C: n*3 光を当てた色
void tris(const float*T,const float*C,long n,long cull,const float*cam,int W,int H,float*zb,float*out){
  float ex=cam[0],ey=cam[1],ez=cam[2],yaw=cam[3],pit=cam[4],tf=tanf(cam[5]*.5f),cy=cosf(yaw),sy=sinf(yaw),cp=cosf(pit),sp=sinf(pit),near=cam[6]>0?cam[6]:.15f;
  for(long k=0;k<n;k++){ const float*t=T+k*9; float v[4][3]; int m=0; float p[3][3]; int in=0;
    for(int i=0;i<3;i++){ float x=t[i*3]-ex,y=t[i*3+1]-ey,z=t[i*3+2]-ez; float f=x*sy+z*cy,r=-x*cy+z*sy; p[i][0]=r; p[i][1]=y*cp-f*sp; p[i][2]=f*cp+y*sp; in+=p[i][2]>near; }
    if(!in) continue; for(int i=0;i<3;i++){ float*a=p[i],*b=p[(i+1)%3]; if(a[2]>near){ v[m][0]=a[0];v[m][1]=a[1];v[m][2]=a[2];m++; } if((a[2]>near)!=(b[2]>near)){ float u=(near-a[2])/(b[2]-a[2]); for(int q=0;q<3;q++) v[m][q]=a[q]+(b[q]-a[q])*u; m++; } }
    float s[4][3]; for(int i=0;i<m;i++){ s[i][0]=(v[i][0]/v[i][2]/(tf*W/H)*.5f+.5f)*W; s[i][1]=(.5f-v[i][1]/v[i][2]/tf*.5f)*H; s[i][2]=1/v[i][2]; }
    for(int q=1;q+1<m;q++){ float*a=s[0],*b=s[q],*c=s[q+1]; float D=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]); if(fabsf(D)<1e-9f||(k>=cull&&D>0)) continue; float x0=fminf(a[0],fminf(b[0],c[0])),x1=fmaxf(a[0],fmaxf(b[0],c[0])),y0=fminf(a[1],fminf(b[1],c[1])),y1=fmaxf(a[1],fmaxf(b[1],c[1])); int X0=x0<0?0:(int)x0,X1=x1>W-1?W-1:(int)x1,Y0=y0<0?0:(int)y0,Y1=y1>H-1?H-1:(int)y1;
      for(int Y=Y0;Y<=Y1;Y++)for(int X=X0;X<=X1;X++){ float px=X+.5f,py=Y+.5f; float w1=((px-a[0])*(c[1]-a[1])-(c[0]-a[0])*(py-a[1]))/D,w2=((b[0]-a[0])*(py-a[1])-(px-a[0])*(b[1]-a[1]))/D; if(w1<0||w2<0||w1+w2>1) continue; float iz=a[2]+(b[2]-a[2])*w1+(c[2]-a[2])*w2; float*z=zb+Y*W+X; if(iz>*z){ *z=iz; float*o=out+(Y*W+X)*3; o[0]=C[k*3];o[1]=C[k*3+1];o[2]=C[k*3+2]; } } } } }
