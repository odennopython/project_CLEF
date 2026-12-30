// 照り返しの場を焼く：点ごとに、まわりから来る光（空・日の当たった面・その跳ね返り）を、球面調和の一次（色ごと）で書く
//  使い方：yaki_ba <三角.bin> <材の色.bin 32×4> <点.bin xyz> <出力> <光線の数> [跳ねる回数=3] [映り込みの点.bin 一辺 出力]
//  三角：float32×9＋材　点：float32×3（都の中の座標）　出力：1点 float32×14＝c0 rgb, x rgb, y rgb, z rgb, 裏を見た割合, 空の見えた割合
//  木の組み立て（build）と当たり（hit）は ../yaki.c と同じ。gcc -O3 -march=native -o yaki_ba yaki_ba.c -lm -lpthread
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <pthread.h>
typedef float f; typedef struct{f x,y,z;}V; typedef struct{V a,e1,e2,n;int m;f E[3];}T; typedef struct{f lo[3],hi[3];int l,r,s,c;}N;
static T*t;static int nt;static N*n;static int nn;static int*ix;static f*cen;static f(*bb)[6];
static f SUN[3]={.656f,.375f,-.656f},SC[3]={5.0f,3.85f,2.6f}; /* 日の色×強さ（sora.js の kae） */
static f AL[32][4]; /* rgb と、自分で光る強さ */
static V sub(V a,V b){V r={a.x-b.x,a.y-b.y,a.z-b.z};return r;} static V cr(V a,V b){V r={a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};return r;} static f dt(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static int build(int s,int c){int k=__sync_fetch_and_add(&nn,1);N*q=&n[k];for(int i=0;i<3;i++){q->lo[i]=1e9;q->hi[i]=-1e9;}f cl[3]={1e9,1e9,1e9},ch[3]={-1e9,-1e9,-1e9};for(int j=s;j<s+c;j++){int i=ix[j];for(int a=0;a<3;a++){if(bb[i][a]<q->lo[a])q->lo[a]=bb[i][a];if(bb[i][a+3]>q->hi[a])q->hi[a]=bb[i][a+3];f v=cen[i*3+a];if(v<cl[a])cl[a]=v;if(v>ch[a])ch[a]=v;}}q->s=s;q->c=c;q->l=-1;if(c<=4)return k;int ax=0;for(int a=1;a<3;a++)if(ch[a]-cl[a]>ch[ax]-cl[ax])ax=a;if(ch[ax]-cl[ax]<1e-5)return k;
 // 表面積で分ける（16区切り）
 enum{B=16};f bl[B][6];int bc[B]={0};for(int b=0;b<B;b++)for(int a=0;a<3;a++){bl[b][a]=1e9;bl[b][a+3]=-1e9;}f sc=B/(ch[ax]-cl[ax]);for(int j=s;j<s+c;j++){int i=ix[j],b=(int)((cen[i*3+ax]-cl[ax])*sc);if(b>=B)b=B-1;bc[b]++;for(int a=0;a<3;a++){if(bb[i][a]<bl[b][a])bl[b][a]=bb[i][a];if(bb[i][a+3]>bl[b][a+3])bl[b][a+3]=bb[i][a+3];}}
 f ra[B];f x[6]={1e9,1e9,1e9,-1e9,-1e9,-1e9};int cc=0;int rc[B];for(int b=B-1;b>0;b--){for(int a=0;a<3;a++){if(bl[b][a]<x[a])x[a]=bl[b][a];if(bl[b][a+3]>x[a+3])x[a+3]=bl[b][a+3];}cc+=bc[b];rc[b]=cc;f d=x[3]-x[0],e=x[4]-x[1],g=x[5]-x[2];ra[b]=cc?(d*e+e*g+g*d)*cc:0;}f best=1e30;int bi=-1;for(int a=0;a<3;a++){x[a]=1e9;x[a+3]=-1e9;}cc=0;for(int b=0;b<B-1;b++){for(int a=0;a<3;a++){if(bl[b][a]<x[a])x[a]=bl[b][a];if(bl[b][a+3]>x[a+3])x[a+3]=bl[b][a+3];}cc+=bc[b];if(!cc||!rc[b+1])continue;f d=x[3]-x[0],e=x[4]-x[1],g=x[5]-x[2],k2=(d*e+e*g+g*d)*cc+ra[b+1];if(k2<best){best=k2;bi=b;}}
 int m=s;if(bi<0){m=s+c/2;}else{int i=s,j=s+c-1;while(i<=j){int b=(int)((cen[ix[i]*3+ax]-cl[ax])*sc);if(b>=B)b=B-1;if(b<=bi)i++;else{int w=ix[i];ix[i]=ix[j];ix[j]=w;j--;}}m=i;}if(m==s||m==s+c)m=s+c/2;int L=build(s,m-s),R=build(m,s+c-m);n[k].l=L;n[k].r=R;return k;}
// 当たる一番近い三角。any：何かに当たれば良い
static int hit(V o,V d,f mx,int any,f*tt){f id[3]={1/(fabsf(d.x)<1e-8f?1e-8f:d.x),1/(fabsf(d.y)<1e-8f?1e-8f:d.y),1/(fabsf(d.z)<1e-8f?1e-8f:d.z)},O[3]={o.x,o.y,o.z};int st[96],sp=0,h=-1;st[sp++]=0;while(sp){N*q=&n[st[--sp]];f a=0,b=mx;for(int i=0;i<3;i++){f u=(q->lo[i]-O[i])*id[i],v=(q->hi[i]-O[i])*id[i];if(u>v){f w=u;u=v;v=w;}if(u>a)a=u;if(v<b)b=v;}if(a>b)continue;if(q->l<0){for(int j=q->s;j<q->s+q->c;j++){T*g=&t[ix[j]];V p=cr(d,g->e2);f D=dt(g->e1,p);if(fabsf(D)<1e-9f)continue;f iv=1/D;V s=sub(o,g->a);f u=dt(s,p)*iv;if(u<0||u>1)continue;V Q=cr(s,g->e1);f v=dt(d,Q)*iv;if(v<0||u+v>1)continue;f w=dt(g->e2,Q)*iv;if(w>1e-3f&&w<mx){mx=w;h=ix[j];if(any)return h;}}}else{f dd=n[q->l].lo[0]+n[q->l].hi[0]-n[q->r].lo[0]-n[q->r].hi[0],de=n[q->l].lo[2]+n[q->l].hi[2]-n[q->r].lo[2]-n[q->r].hi[2];if(dd*d.x+de*d.z>0){st[sp++]=q->l;st[sp++]=q->r;}else{st[sp++]=q->r;st[sp++]=q->l;}}}*tt=mx;return h;}

static f rd(unsigned*s){*s^=*s<<13;*s^=*s>>17;*s^=*s<<5;return (*s>>8)*(1.f/16777216.f);}
static f mx(f a,f b){return a>b?a:b;} static f mix(f a,f b,f k){return a+(b-a)*k;}
/** 空の色：engine.js の atmos の都の枝と同じ式。地平より下は雲の海 */
static void sora(V d,f*o){f hl=sqrtf(d.x*d.x+d.z*d.z)+1e-5f,sl=sqrtf(SUN[0]*SUN[0]+SUN[2]*SUN[2]),k=(d.x*SUN[0]+d.z*SUN[2])/(hl*sl)*.5f+.5f,k2=k*k,s=mx(0,d.x*SUN[0]+d.y*SUN[1]+d.z*SUN[2]),y=mx(d.y,0);
 static const f h0[3]={.50f,.40f,.40f},h1[3]={1.10f,.72f,.36f},h2[3]={.55f,.30f,.10f},m0[3]={.20f,.25f,.38f},m1[3]={.40f,.36f,.36f},z0[3]={.050f,.092f,.185f},g0[3]={1.f,.66f,.32f},u0[3]={.62f,.53f,.47f};
 f a=1-expf(-y*5.2f),b=1-expf(-y*y*3.4f-y*.55f),g=powf(s,6)*.16f+powf(s,22)*.40f;for(int i=0;i<3;i++){f h=mix(h0[i],h1[i],k2)+h2[i]*s*s*s,m=mix(m0[i],m1[i],k2);o[i]=mix(mix(h,m,a),z0[i],b)+g0[i]*g;{ /* 雲：空の四割。日の側ほど明るく暖かい */static const f k0[3]={.52f,.53f,.58f},k1[3]={1.05f,.90f,.74f};f c=.42f*(1-expf(-y*9.f));o[i]=mix(o[i],mix(k0[i],k1[i],k2),c);}if(d.y<0){f w=d.y<-.25f?1:-d.y*4;o[i]=mix(o[i],u0[i]*(.55f+.45f*k2),w);}}}
static int NR,NP,MODE,KOI=0;static f(*PT)[3];static f(*OUT)[14];static volatile int cur;
/** 面から出る光（色ごと） */
/** 色硝子（材 6）は塞がない：向こう側の光を、色を付けて弱く通す。三枚まで */
/*  大聖堂の中では、内側に重なる焼き絵の硝子（22）も同じ。よその 22 は、灯の映る窓のまま */
#define GARASU 6
static int suke(int k){int m=t[k].m&31;f*e=cen+k*3L;return m==GARASU||(m==22&&((e[0]<-190&&e[0]>-420&&fabsf(e[2])<60&&e[1]>50)/* 大聖堂 */||(fabsf(e[0])<50&&e[2]>-1115&&e[2]<-1005&&e[1]>66)/* 玉座の間 */||(e[0]>-324&&e[0]<-276&&e[2]>-257&&e[2]<-205&&e[1]>40)/* 王の廟 */));}
static void deru0(int h,V p,V d,f*o,int dep);
static void deru(int h,V p,V d,f*o){deru0(h,p,d,o,0);}
static void deru0(int h,V p,V d,f*o,int dep){T*g=&t[h];f*a=AL[g->m&31];if(suke(h)){static const f Ki[3]={.66f,.58f,.60f};V c={p.x+d.x*.03f,p.y+d.y*.03f,p.z+d.z*.03f};f w;int k=dep<3?hit(c,d,400,0,&w):0;if(dep>=3){o[0]=o[1]=o[2]=0;return;}if(k<0)sora(d,o);else{V q={c.x+d.x*w,c.y+d.y*w,c.z+d.z*w};deru0(k,q,d,o,dep+1);}int same=k>=0&&suke(k)&&w<.6f;/* 表と裏の二枚は、一枚と数える */for(int i=0;i<3;i++)o[i]=(same?o[i]:o[i]*Ki[i])+.01f;return;}if(a[3]>0){for(int i=0;i<3;i++)o[i]=a[i]*a[3];return;}V N0=g->n;if(dt(N0,d)>0){N0.x=-N0.x;N0.y=-N0.y;N0.z=-N0.z;}V S={SUN[0],SUN[1],SUN[2]};f q=dt(N0,S),w,s=0;if(q>0){V c={p.x+N0.x*.04f,p.y+N0.y*.04f,p.z+N0.z*.04f};int k=hit(c,S,900,1,&w);if(k<0)s=q;else if(suke(k)||hit(c,S,900,0,&w)>=0){/* 日も、色硝子なら弱く通る。塞ぐ物が一つでもあれば陰 */int m9=0,ok=1;f u=0;for(int e=0;e<6;e++){k=hit(c,S,900,0,&w);if(k<0)break;if(!suke(k)){ok=0;break;}if(!m9||w>.6f)m9++;c.x+=S.x*(w+.01f);c.y+=S.y*(w+.01f);c.z+=S.z*(w+.01f);u=w;}(void)u;if(ok)s=q*powf(.60f,m9);}}for(int i=0;i<3;i++)o[i]=a[i]*(1/3.14159265f)*(SC[i]*s+g->E[i]);}
static void hou(int r,int R,f ro,V*d){/* 球の上へ均等に */f z=1-2*(r+.5f)/R,a=r*2.39996323f+ro,q=sqrtf(1-z*z);d->x=q*cosf(a);d->y=z;d->z=q*sinf(a);}
#define TR 24
static f(*NE)[3];
static void*work(void*_){int M=MODE?nt:NP;for(;;){int a=__sync_fetch_and_add(&cur,256);if(a>=M)break;int b=a+256;if(b>M)b=M;for(int i=a;i<b;i++){unsigned s=(unsigned)i*2654435761u+977u*(MODE+1);if(!s)s=1;rd(&s);f ro=rd(&s)*6.2831853f;
  if(MODE){/* 三角の真ん中に集まる光（次の跳ね返りのもと） */T*g=&t[i];V N0=g->n,c={g->a.x+(g->e1.x+g->e2.x)/3+N0.x*.05f,g->a.y+(g->e1.y+g->e2.y)/3+N0.y*.05f,g->a.z+(g->e1.z+g->e2.z)/3+N0.z*.05f};f e[3]={0,0,0};int nb=0;for(int r=0;r<TR;r++){f u=(r+.5f)/TR,q=sqrtf(u),z=sqrtf(1-u),p=r*2.39996323f+ro;V U={fabsf(N0.y)<.9f?0:1,fabsf(N0.y)<.9f?1:0,0},X=cr(U,N0);f l=sqrtf(dt(X,X));X.x/=l;X.y/=l;X.z/=l;V Y=cr(N0,X);f A=q*cosf(p),B=q*sinf(p);V d={X.x*A+Y.x*B+N0.x*z,X.y*A+Y.y*B+N0.y*z,X.z*A+Y.z*B+N0.z*z};f w,o[3];int h=hit(c,d,400,0,&w);if(h<0)sora(d,o);else{if(dt(t[h].n,d)>0&&w<.5f){nb++;continue;}V p2={c.x+d.x*w,c.y+d.y*w,c.z+d.z*w};deru(h,p2,d,o);}for(int k=0;k<3;k++)e[k]+=o[k];}int m=TR-nb;for(int k=0;k<3;k++)NE[i][k]=m>4?e[k]/m*3.14159265f:0;continue;}
  V c={PT[i][0],PT[i][1],PT[i][2]};f*O=OUT[i];int nb=0,ns=0,nr=NR,mata=0;/* 暗い点ほど、光線を増やして焼き直す（128 本のばらつきが、目の慣れで斑になる）。終わりの KOI 個は初めから 16 倍 */if(i>=NP-KOI){nr=NR*16;mata=1;}yari:memset(O,0,56);nb=ns=0;for(int r=0;r<nr;r++){V d;hou(r,nr,ro,&d);f w,o[3];int h=hit(c,d,400,0,&w);if(h<0){sora(d,o);ns++;}else{if(dt(t[h].n,d)>0&&w<40)nb++;V p2={c.x+d.x*w,c.y+d.y*w,c.z+d.z*w};deru(h,p2,d,o);}f D[4]={1,d.x,d.y,d.z};for(int q=0;q<4;q++)for(int k=0;k<3;k++)O[q*3+k]+=o[k]*D[q];}
  /* 受ける光 E(n)＝c0＋c1・n：余弦で重ねた後の値にしておく（c0＝π×平均、c1＝2π×平均(L d)） */for(int k=0;k<3;k++){O[k]*=3.14159265f/nr;for(int q=1;q<4;q++)O[q*3+k]*=2*3.14159265f/nr;}O[12]=(f)nb/nr;O[13]=(f)ns/nr;if(!mata&&O[12]<.22f&&O[1]<.14f){mata=1;nr=NR*4;goto yari;}}}return 0;}
/** 映り込みの絵：八面の折り図 S×S（float rgb＋当たった遠さ）。一画素 16 本 */
static int ES=0,NEE=0;static f(*EP)[3];static f*EO;
static void*ework(void*_){for(;;){int a=__sync_fetch_and_add(&cur,1);if(a>=NEE*ES)break;int q=a/ES,y=a%ES;V c={EP[q][0],EP[q][1],EP[q][2]};for(int x=0;x<ES;x++){f*O=EO+(q*ES*ES+y*ES+x)*4L;O[0]=O[1]=O[2]=O[3]=0;for(int s=0;s<16;s++){f u=(x+(s%4+.5f)/4)/ES*2-1,v=(y+(s/4+.5f)/4)/ES*2-1,h=1-fabsf(u)-fabsf(v),X=u,Z=v;if(h<0){X=(1-fabsf(v))*(u<0?-1:1);Z=(1-fabsf(u))*(v<0?-1:1);}f l=1/sqrtf(X*X+Z*Z+h*h);V d={X*l,h*l,Z*l};f w,o[3];int k=hit(c,d,400,0,&w);if(k<0){sora(d,o);w=400;}else{V p={c.x+d.x*w,c.y+d.y*w,c.z+d.z*w};deru(k,p,d,o);}for(int e=0;e<3;e++)O[e]+=o[e]/16;O[3]+=w/16;}}}return 0;}
static void run(int m){MODE=m;cur=0;pthread_t h[16];int k=4;for(int i=0;i<k;i++)pthread_create(&h[i],0,work,0);for(int i=0;i<k;i++)pthread_join(h[i],0);}
static void*yomu(char*p,long*L){FILE*g=fopen(p,"rb");if(!g){perror(p);exit(1);}fseek(g,0,2);*L=ftell(g);fseek(g,0,0);void*b=malloc(*L);if(fread(b,1,*L,g)!=*L)exit(1);fclose(g);return b;}
int main(int c,char**v){long L;f*B=yomu(v[1],&L);nt=L/40;f*A=yomu(v[2],&L);memcpy(AL,A,sizeof AL);PT=yomu(v[3],&L);NP=L/12;NR=atoi(v[5]);int KK=c>6?atoi(v[6]):3;if(getenv("KOI"))KOI=atoi(getenv("KOI"));t=malloc(sizeof(T)*(long)nt);cen=malloc(nt*12L);bb=malloc(nt*24L);ix=malloc(nt*4L);n=malloc(sizeof(N)*(2L*nt+8));
 {f l=sqrtf(SUN[0]*SUN[0]+SUN[1]*SUN[1]+SUN[2]*SUN[2]);for(int i=0;i<3;i++)SUN[i]/=l;}
 for(int i=0;i<nt;i++){f*p=B+i*10L;V a={p[0],p[1],p[2]},b={p[3],p[4],p[5]},d={p[6],p[7],p[8]};t[i].a=a;t[i].e1=sub(b,a);t[i].e2=sub(d,a);V m=cr(t[i].e1,t[i].e2);f l=sqrtf(dt(m,m));if(l<1e-12f)l=1;m.x/=l;m.y/=l;m.z/=l;t[i].n=m;t[i].m=(int)p[9]&31;t[i].E[0]=t[i].E[1]=t[i].E[2]=0;ix[i]=i;for(int k=0;k<3;k++){f x=p[k],y=p[k+3],z=p[k+6];f lo=x<y?x:y,hi=x>y?x:y;if(z<lo)lo=z;if(z>hi)hi=z;bb[i][k]=lo;bb[i][k+3]=hi;cen[i*3+k]=(lo+hi)/2;}}free(B);build(0,nt);fprintf(stderr,"木 %d\n",nn);
 NE=malloc(nt*12L);for(int b=1;b<=KK-1;b++){run(b);for(int i=0;i<nt;i++)memcpy(t[i].E,NE[i],12);fprintf(stderr,"跳ね %d\n",b);}OUT=malloc(NP*56L);run(0);FILE*g=fopen(v[4],"wb");fwrite(OUT,56,NP,g);fclose(g);if(c>9){EP=yomu(v[7],&L);NEE=L/12;ES=atoi(v[8]);EO=malloc(NEE*(long)ES*ES*16);cur=0;pthread_t h[4];for(int i=0;i<4;i++)pthread_create(&h[i],0,ework,0);for(int i=0;i<4;i++)pthread_join(h[i],0);g=fopen(v[9],"wb");fwrite(EO,16,NEE*(long)ES*ES,g);fclose(g);}return 0;}
