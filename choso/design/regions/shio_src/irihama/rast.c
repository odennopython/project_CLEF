// 小さな描画器：三角形と高さの格子を、深さつきで描く（下見用）
#include <math.h>
#include <string.h>
static float ex,ey,ez,cy,sy,cp,sp,F_;static int W,H;static float*O,*D;static float fogk;
void cam(float x,float y,float z,float yaw,float pit,float fov,int w,int h,float*o,float*d,float fk){ex=x;ey=y;ez=z;cy=cosf(yaw);sy=sinf(yaw);cp=cosf(pit);sp=sinf(pit);F_=1/tanf(fov*.5f);W=w;H=h;O=o;D=d;fogk=fk;
 for(int j=0;j<h;j++){float t=((float)j/h*2-1)*-1/F_; float e=atanf(t)+pit; float k=e<0?0:e>.8f?1:e/.8f; for(int i=0;i<w;i++){float*q=o+(j*w+i)*3;q[0]=.80f-.36f*k;q[1]=.80f-.26f*k;q[2]=.80f-.12f*k;d[j*w+i]=1e9f;}}}
static void tri(const float*a,const float*b,const float*c,const float*col){const float*P[3]={a,b,c};float V[8][3];int n=0;float T[3][3];
 for(int i=0;i<3;i++){float x=P[i][0]-ex,y=P[i][1]-ey,z=P[i][2]-ez;float f=x*sy+z*cy,r=-x*cy+z*sy;float u=y*cp-f*sp,g=f*cp+y*sp;T[i][0]=r;T[i][1]=u;T[i][2]=g;}
 for(int i=0;i<3;i++){float*A=T[i],*B=T[(i+1)%3];const float N=.25f;int ia=A[2]>N,ib=B[2]>N;if(ia){memcpy(V[n++],A,12);}if(ia!=ib){float t=(N-A[2])/(B[2]-A[2]);for(int k=0;k<3;k++)V[n][k]=A[k]+(B[k]-A[k])*t;n++;}}
 if(n<3)return;float X[8],Y[8],Q[8];float as=(float)W/H;for(int i=0;i<n;i++){Q[i]=1/V[i][2];X[i]=(V[i][0]*F_*Q[i]/as*.5f+.5f)*W;Y[i]=(.5f-V[i][1]*F_*Q[i]*.5f)*H;}
 for(int k=1;k+1<n;k++){float x0=X[0],y0=Y[0],x1=X[k],y1=Y[k],x2=X[k+1],y2=Y[k+1];float A=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);if(fabsf(A)<1e-6f)continue;
  int a0=(int)floorf(fminf(x0,fminf(x1,x2))),a1=(int)ceilf(fmaxf(x0,fmaxf(x1,x2))),b0=(int)floorf(fminf(y0,fminf(y1,y2))),b1=(int)ceilf(fmaxf(y0,fmaxf(y1,y2)));if(a0<0)a0=0;if(b0<0)b0=0;if(a1>W)a1=W;if(b1>H)b1=H;
  for(int j=b0;j<b1;j++)for(int i=a0;i<a1;i++){float px=i+.5f,py=j+.5f;float u=((x1-px)*(y2-py)-(x2-px)*(y1-py))/A,v=((x2-px)*(y0-py)-(x0-px)*(y2-py))/A,w=1-u-v;if(u<-1e-5f||v<-1e-5f||w<-1e-5f)continue;float q=u*Q[0]+v*Q[k]+w*Q[k+1],d=1/q;int m=j*W+i;if(d<D[m]){D[m]=d;float f=1-expf(-d*fogk);O[m*3]=col[0]*(1-f)+.80f*f;O[m*3+1]=col[1]*(1-f)+.79f*f;O[m*3+2]=col[2]*(1-f)+.77f*f;}}}}
void tris(const float*v,const float*c,int n){for(int i=0;i<n;i++)tri(v+i*9,v+i*9+3,v+i*9+6,c+i*3);}
void grid(const float*h,const float*col,const unsigned char*skip,int nz,int nx,float ox,float oz,float st,float rmax){for(int j=0;j<nz-1;j++)for(int i=0;i<nx-1;i++){int k=j*nx+i;if(skip&&skip[k])continue;float x=ox+i*st,z=oz+j*st;float dx=x-ex,dz=z-ez;if(dx*dx+dz*dz>rmax*rmax)continue;float g=dx*sy+dz*cy;if(g<-3*st-2)continue;float a[3]={x,h[k],z},b[3]={x+st,h[k+1],z},c[3]={x,h[k+nx],z+st},d[3]={x+st,h[k+nx+1],z+st};tri(a,c,b,col+k*3);tri(b,c,d,col+k*3);}}
// 目から点への見通し：1=見える
int sees(const float*h,int nz,int nx,float ox,float oz,float st,float x0,float y0,float z0,float x1,float y1,float z1){float L=hypotf(x1-x0,z1-z0);for(float s=2;s<L-3;s+=st*.7f){float t=s/L;float gx=(x0+(x1-x0)*t-ox)/st,gz=(z0+(z1-z0)*t-oz)/st;int i=gx,j=gz;if(i<0||j<0||i>nx-2||j>nz-2)continue;float u=gx-i,v=gz-j;const float*p=h+j*nx+i;float y=p[0]*(1-u)*(1-v)+p[1]*u*(1-v)+p[nx]*(1-u)*v+p[nx+1]*u*v;if(y>y0+(y1-y0)*t)return 0;}return 1;}
