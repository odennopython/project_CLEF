#include <math.h>
#include <stdlib.h>
#include <string.h>
// 山道を探す：頂から、いちばん近い道まで。状態は（目, 向き）。勾配に上限、折り返しに手間、横の傾きに削る手間を掛ける
typedef struct{float c;int s;}Nd; static Nd*hp;static int hn,hc;
static void push(float c,int s){ if(hn==hc){hc=hc?hc*2:1<<16;hp=realloc(hp,hc*sizeof(Nd));} int i=hn++; while(i){int p=(i-1)/2; if(hp[p].c<=c)break; hp[i]=hp[p]; i=p;} hp[i].c=c;hp[i].s=s; }
static Nd pop(){ Nd r=hp[0],e=hp[--hn]; int i=0; for(;;){int k=2*i+1; if(k>=hn)break; if(k+1<hn&&hp[k+1].c<hp[k].c)k++; if(hp[k].c>=e.c)break; hp[i]=hp[k]; i=k;} hp[i]=e; return r; }
static int DX[64],DZ[64],ND=0; static float DL[64],DA[64];
static int gcd(int a,int b){ a=abs(a);b=abs(b); while(b){int t=a%b;a=b;b=t;} return a; }
// h 高さ, s 横の傾き, bad 通れない(1)/手間(0..), goal 1=道, w 幅, st 目の大きさ, x0,z0 頂, gmax 勾配の上限。out に目の並び（頂→道）。戻り値：長さ
int trail(const float*h,const float*s,const float*pen,const unsigned char*goal,int n,float st,int sx,int sz,int win,float gmax,float cmax,int*out,int omax,float*cost){
  if(!ND) for(int a=-4;a<=4;a++)for(int b=-4;b<=4;b++) if((a||b)&&gcd(a,b)==1){ DX[ND]=a;DZ[ND]=b;DL[ND]=sqrtf(a*a+b*b);DA[ND]=atan2f(b,a);ND++; }
  int x0=sx-win<4?4:sx-win,x1=sx+win>n-5?n-5:sx+win,z0=sz-win<4?4:sz-win,z1=sz+win>n-5?n-5:sz+win,W=x1-x0+1,H=z1-z0+1; long N=(long)W*H*ND; float*D=malloc(N*4); int*P=malloc(N*4); for(long i=0;i<N;i++)D[i]=1e18f,P[i]=-1; hn=0;
  for(int d=0;d<ND;d++){ int k=((sz-z0)*W+sx-x0)*ND+d; D[k]=0; push(0,k); } int end=-1;
  while(hn){ Nd e=pop(); if(e.c>D[e.s]) continue; if(e.c>cmax)break; int d=e.s%ND,c=e.s/ND,x=c%W+x0,z=c/W+z0; if(goal[z*n+x]){end=e.s;break;} float hh=h[z*n+x];
    for(int q=0;q<ND;q++){ int X=x+DX[q],Z=z+DZ[q]; if(X<x0||X>x1||Z<z0||Z>z1)continue; int j=Z*n+X; if(pen[j]>90)continue; float l=DL[q]*st,g=fabsf(h[j]-hh)/l; if(g>gmax)continue; float mx=0,ps=0; int m=(int)(DL[q]+.5f); int ok=1; for(int t=1;t<m;t++){ int a=(int)lrintf(x+DX[q]*(float)t/m),b=(int)lrintf(z+DZ[q]*(float)t/m),i=b*n+a; if(pen[i]>90){ok=0;break;} float y=hh+(h[j]-hh)*t/m,v=fabsf(h[i]-y); if(v>mx)mx=v; } if(!ok||mx>5.f)continue;
      float da=fabsf(DA[q]-DA[d]); if(da>M_PI)da=2*M_PI-da; float turn=c==(sz-z0)*W+sx-x0?0:da>1.75f?26.f:da>.8f?7.f:da*3.f; ps=s[j]; float nc=e.c+l*(1+.7f*(g/.24f)*(g/.24f)+.75f*ps+pen[j])+turn+mx*3; int k=((Z-z0)*W+X-x0)*ND+q; if(nc<D[k]){D[k]=nc;P[k]=e.s;push(nc,k);} } }
  int m=0; if(end>=0){ *cost=D[end]; for(int k=end;k>=0&&m<omax;k=P[k]){ int c=k/ND; out[m++]=(c/W+z0)*n+c%W+x0; } } free(D);free(P); return m; }
// 歩いて届く所：W.move と同じ決まり（登り 1.25 まで、下りはどこでも）を2mの目で広げる。lim は登れる傾き
void reach(const float*h,const unsigned char*from,int n,float st,float lim,float low,unsigned char*out){ int*q=malloc(sizeof(int)*n*n),a=0,b=0; memset(out,0,n*n); for(int i=0;i<n*n;i++) if(from[i]){out[i]=1;q[b++]=i;} while(a<b){ int c=q[a++],x=c%n,z=c/n; for(int d=0;d<8;d++){ int X=x+"\0\1\2\0\2\0\1\2"[d]-1,Z=z+"\0\0\0\1\1\2\2\2"[d]-1; if(X<0||Z<0||X>=n||Z>=n)continue; int k=Z*n+X; if(out[k]||h[k]<low)continue; float l=(X!=x&&Z!=z?1.4142f:1.f)*st; if(h[k]-h[c]>lim*l||h[c]-h[k]>lim*l)continue; out[k]=1;q[b++]=k; } } free(q); }
// 本編の W.move と同じ決まりで、目印の列をたどる人。傾き 1.25 を超える登りは止まり、東西・南北へ分けて滑る。stop に止められた秒と場所
static float G_(const float*h,int n,float x,float z){ x=(x+2560)*.5f;z=(z+2560)*.5f; int i=(int)x,j=(int)z; float a=x-i,b=z-j; const float*p=h+(long)j*n+i; return a+b<1?p[0]+(p[1]-p[0])*a+(p[n]-p[0])*b:p[n+1]+(p[n]-p[n+1])*(1-a)+(p[1]-p[n+1])*(1-b); }
static int st_(const float*h,int n,float*p,float ax,float az){ float d=sqrtf(ax*ax+az*az),u=G_(h,n,p[0]+ax,p[1]+az)-G_(h,n,p[0],p[1]); if(u>d*1.25f+.02f)return 0; p[0]+=ax;p[1]+=az; return 1; }
int walk(const float*h,int n,const float*q,int m,float v,float off,float*stop,float*where){ float p[2],t=0; int i=1; *stop=0; where[0]=where[1]=0; float ws=0; float Q[2]; for(int k=0;k<1;k++){p[0]=q[0];p[1]=q[1];} float stuck=0;
  while(i<m){ int a=i>0?i-1:0,b=i+1<m?i+1:m-1; float dx=q[b*2]-q[a*2],dz=q[b*2+1]-q[a*2+1],l=sqrtf(dx*dx+dz*dz)+1e-6f; Q[0]=q[i*2]-dz/l*off;Q[1]=q[i*2+1]+dx/l*off; dx=Q[0]-p[0];dz=Q[1]-p[1]; float D=sqrtf(dx*dx+dz*dz); if(D<.8f){i++;stuck=0;continue;} float o0=p[0],o1=p[1],s=v/30; if(!st_(h,n,p,dx/D*s,dz/D*s)){st_(h,n,p,dx/D*s,0);st_(h,n,p,0,dz/D*s);} t+=1.f/30; float mv=hypotf(p[0]-o0,p[1]-o1); if(mv<s*.35f){*stop+=1.f/30;stuck+=1.f/30;} if(stuck>4){where[0]=p[0];where[1]=p[1];return i;} if(t>m*8.f)return i; } return m; }
