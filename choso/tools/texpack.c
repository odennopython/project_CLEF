/* 端末の中で画像を圧縮する小さな変換器（ASTC 4x4 と EAC RG11）。
   clang --target=wasm32 -O3 -msimd128 -ffast-math -nostdlib -Wl,--no-entry -Wl,--export-all -Wl,--initial-memory=33554432 -Wl,--max-memory=268435456 -o ../game/assets/texpack.wasm texpack.c */
typedef unsigned char u8; typedef unsigned int u32; typedef unsigned long long u64;
extern u8 __heap_base; u8*heap(void){return (u8*)(((u32)&__heap_base+15)&~15u);}
static float sq(float x){return __builtin_sqrtf(x);}
/* 半分に縮める。srgb なら明るさを二乗で近似して平均する */
void half(const u8*s,int w,int h,u8*d,int srgb){int W=w/2,H=h/2;for(int y=0;y<H;y++)for(int x=0;x<W;x++){const u8*a=s+(y*2*w+x*2)*4,*b=a+w*4;u8*o=d+(y*W+x)*4;for(int c=0;c<4;c++){if(srgb&&c<3){float m=(float)a[c]*a[c]+(float)a[c+4]*a[c+4]+(float)b[c]*b[c]+(float)b[c+4]*b[c+4];o[c]=(u8)(sq(m*.25f)+.5f);}else o[c]=(a[c]+a[c+4]+b[c]+b[c+4]+2)>>2;}}}
static void blk(const u8*s,int w,int h,int bx,int by,u8*o){for(int y=0;y<4;y++)for(int x=0;x<4;x++){int X=bx*4+x,Y=by*4+y;if(X>=w)X=w-1;if(Y>=h)Y=h-1;const u8*p=s+(Y*w+X)*4;u8*q=o+(y*4+x)*4;q[0]=p[0];q[1]=p[1];q[2]=p[2];q[3]=p[3];}}
static inline u8 cl(float x){return x<0?0:x>255?255:(u8)(x+.5f);}
void astc(const u8*s,int w,int h,u8*out){int bw=(w+3)/4,bh=(h+3)/4;for(int by=0;by<bh;by++)for(int bx=0;bx<bw;bx++){u8 b[64];blk(s,w,h,bx,by,b);float P[3][16],m[3]={0};for(int i=0;i<16;i++)for(int c=0;c<3;c++){P[c][i]=b[i*4+c];m[c]+=b[i*4+c];}for(int c=0;c<3;c++){m[c]/=16;for(int i=0;i<16;i++)P[c][i]-=m[c];}
 float C[6]={0};for(int i=0;i<16;i++){C[0]+=P[0][i]*P[0][i];C[1]+=P[0][i]*P[1][i];C[2]+=P[0][i]*P[2][i];C[3]+=P[1][i]*P[1][i];C[4]+=P[1][i]*P[2][i];C[5]+=P[2][i]*P[2][i];}
 float v[3]={C[0]+C[1]+C[2]+1e-3f,C[1]+C[3]+C[4]+1e-3f,C[2]+C[4]+C[5]+1e-3f};for(int k=0;k<5;k++){float x=C[0]*v[0]+C[1]*v[1]+C[2]*v[2],y=C[1]*v[0]+C[3]*v[1]+C[4]*v[2],z=C[2]*v[0]+C[4]*v[1]+C[5]*v[2],l=x*x+y*y+z*z;if(l<1e-6f)break;l=1/sq(l);v[0]=x*l;v[1]=y*l;v[2]=z*l;}
 {float l=v[0]*v[0]+v[1]*v[1]+v[2]*v[2];l=1/sq(l+1e-9f);for(int c=0;c<3;c++)v[c]*=l;}if(v[0]+v[1]+v[2]<0)for(int c=0;c<3;c++)v[c]=-v[c];
 float t[16],lo=1e9f,hi=-1e9f;for(int i=0;i<16;i++){t[i]=P[0][i]*v[0]+P[1][i]*v[1]+P[2][i]*v[2];if(t[i]<lo)lo=t[i];if(t[i]>hi)hi=t[i];}
 float e0[3],e1[3];for(int c=0;c<3;c++){e0[c]=m[c]+v[c]*lo;e1[c]=m[c]+v[c]*hi;}
 int q[16];u8 E0[3],E1[3];for(int it=0;it<2;it++){for(int c=0;c<3;c++){E0[c]=cl(e0[c]);E1[c]=cl(e1[c]);}float d[3],l=0;for(int c=0;c<3;c++){d[c]=(float)E1[c]-E0[c];l+=d[c]*d[c];}l=l>0?7.f/l:0;for(int i=0;i<16;i++){float x=((b[i*4]-E0[0])*d[0]+(b[i*4+1]-E0[1])*d[1]+(b[i*4+2]-E0[2])*d[2])*l;int k=(int)(x+.5f);q[i]=k<0?0:k>7?7:k;}
  if(it)break;/* 最小二乗で端点を詰める */float aa=0,ab=0,bb=0,x0[3]={0},x1[3]={0};for(int i=0;i<16;i++){float w1=q[i]/7.f,w0=1-w1;aa+=w0*w0;ab+=w0*w1;bb+=w1*w1;for(int c=0;c<3;c++){x0[c]+=w0*b[i*4+c];x1[c]+=w1*b[i*4+c];}}float D=aa*bb-ab*ab;if(D<1e-4f)break;D=1/D;for(int c=0;c<3;c++){e0[c]=(x0[c]*bb-x1[c]*ab)*D;e1[c]=(x1[c]*aa-x0[c]*ab)*D;}}
 if(E0[0]+E0[1]+E0[2]>E1[0]+E1[1]+E1[2]){for(int c=0;c<3;c++){u8 z=E0[c];E0[c]=E1[c];E1[c]=z;}for(int i=0;i<16;i++)q[i]=7-q[i];}
 u64 L=0x53|(8ull<<13),Hh=0;u8 ev[6]={E0[0],E1[0],E0[1],E1[1],E0[2],E1[2]};int p=17;for(int i=0;i<6;i++,p+=8){if(p<64){L|=(u64)ev[i]<<p;if(p>56)Hh|=(u64)ev[i]>>(64-p);}else Hh|=(u64)ev[i]<<(p-64);}
 for(int i=0;i<16;i++)for(int k=0;k<3;k++)if(q[i]>>k&1){int z=127-(i*3+k);Hh|=1ull<<(z-64);}
 u8*o=out+(by*bw+bx)*16;for(int i=0;i<8;i++){o[i]=L>>(i*8);o[8+i]=Hh>>(i*8);}}}
static const signed char MD[16][8]={{-3,-6,-9,-15,2,5,8,14},{-3,-7,-10,-13,2,6,9,12},{-2,-5,-8,-13,1,4,7,12},{-2,-4,-6,-13,1,3,5,12},{-3,-6,-8,-12,2,5,7,11},{-3,-7,-9,-11,2,6,8,10},{-4,-7,-8,-11,3,6,7,10},{-3,-5,-8,-11,2,4,7,10},{-2,-6,-8,-10,1,5,7,9},{-2,-5,-8,-10,1,4,7,9},{-2,-4,-8,-10,1,3,7,9},{-2,-5,-7,-10,1,4,6,9},{-3,-4,-7,-10,2,3,6,9},{-1,-2,-3,-10,0,1,2,9},{-4,-6,-8,-9,3,5,7,8},{-3,-5,-7,-9,2,4,6,8}};
#include <wasm_simd128.h>
/* 値は 11bit。7つの表を全部試して、いちばん誤差の小さい物を選ぶ（16点を2本に並べて一度に） */
static void eac1(const short*v,u8*o){v128_t a=wasm_v128_load(v),b=wasm_v128_load(v+8);int lo,hi;{v128_t m=wasm_i16x8_min(a,b),x=wasm_i16x8_max(a,b);m=wasm_i16x8_min(m,wasm_i64x2_shuffle(m,m,1,0));x=wasm_i16x8_max(x,wasm_i64x2_shuffle(x,x,1,0));m=wasm_i16x8_min(m,wasm_i32x4_shuffle(m,m,1,0,3,2));x=wasm_i16x8_max(x,wasm_i32x4_shuffle(x,x,1,0,3,2));m=wasm_i16x8_min(m,wasm_i16x8_shuffle(m,m,1,0,3,2,5,4,7,6));x=wasm_i16x8_max(x,wasm_i16x8_shuffle(x,x,1,0,3,2,5,4,7,6));lo=wasm_i16x8_extract_lane(m,0);hi=wasm_i16x8_extract_lane(x,0);}
 int bb=0,bm=0,bt=0,be=1<<30;static const u8 PT[7]={0,2,4,7,10,13,15};const v128_t Z=wasm_i16x8_splat(0),M=wasm_i16x8_splat(2047);
 for(int q=0;q<7;q++){int t=PT[q],rg=MD[t][7]-MD[t][3];int mu=((hi-lo)+rg*4)/(rg*8);if(mu>15)mu=15;int st=mu?mu*8:1,ba=((lo+hi)/2-(MD[t][7]+MD[t][3])*st/2-4+4)/8;if(ba<0)ba=0;if(ba>255)ba=255;v128_t e0=wasm_i16x8_splat(30000),e1=e0;
  for(int k=0;k<8;k++){v128_t r=wasm_i16x8_min(wasm_i16x8_max(wasm_i16x8_splat((short)(ba*8+4+MD[t][k]*st)),Z),M);e0=wasm_i16x8_min(e0,wasm_i16x8_abs(wasm_i16x8_sub(a,r)));e1=wasm_i16x8_min(e1,wasm_i16x8_abs(wasm_i16x8_sub(b,r)));}
  v128_t s=wasm_i32x4_add(wasm_i32x4_dot_i16x8(e0,e0),wasm_i32x4_dot_i16x8(e1,e1));s=wasm_i32x4_add(s,wasm_i64x2_shuffle(s,s,1,0));int e=wasm_i32x4_extract_lane(s,0)+wasm_i32x4_extract_lane(s,1);if(e<be){be=e;bb=ba;bm=mu;bt=t;if(!e)break;}}
 int st=bm?bm*8:1;v128_t e0=wasm_i16x8_splat(32767),e1=e0,i0=Z,i1=Z;for(int k=0;k<8;k++){v128_t r=wasm_i16x8_min(wasm_i16x8_max(wasm_i16x8_splat((short)(bb*8+4+MD[bt][k]*st)),Z),M),K=wasm_i16x8_splat(k),d=wasm_i16x8_abs(wasm_i16x8_sub(a,r)),c=wasm_i16x8_lt(d,e0);e0=wasm_v128_bitselect(d,e0,c);i0=wasm_v128_bitselect(K,i0,c);d=wasm_i16x8_abs(wasm_i16x8_sub(b,r));c=wasm_i16x8_lt(d,e1);e1=wasm_v128_bitselect(d,e1,c);i1=wasm_v128_bitselect(K,i1,c);}
 u8 S8[16];wasm_v128_store(S8,wasm_u8x16_narrow_i16x8(i0,i1));u64 S=0;for(int x=0;x<4;x++)for(int y=0;y<4;y++)S=S<<3|S8[y*4+x];
 o[0]=bb;o[1]=bm<<4|bt;for(int i=0;i<6;i++)o[2+i]=S>>(40-i*8);}
/* 4x4 の升の一つの成分を 11bit で取り出す。端の升だけは一つずつ */
static short T11[256];static inline void t11(void){if(!T11[255])for(int i=0;i<256;i++)T11[i]=(i*2047+127)/255;}
static void grab(const u8*s,int w,int h,int bx,int by,int a,short*v){if(bx*4+4<=w&&by*4+4<=h){const u8*p=s+(by*4*w+bx*4)*4+a;for(int y=0;y<4;y++,p+=w*4)for(int x=0;x<4;x++)v[y*4+x]=T11[p[x*4]];return;}for(int y=0;y<4;y++)for(int x=0;x<4;x++){int X=bx*4+x,Y=by*4+y;if(X>=w)X=w-1;if(Y>=h)Y=h-1;v[y*4+x]=(s[(Y*w+X)*4+a]*2047+127)/255;}}
void eac(const u8*s,int w,int h,int a,int c,u8*out){t11();int bw=(w+3)/4,bh=(h+3)/4;for(int by=0;by<bh;by++)for(int bx=0;bx<bw;bx++){short v[16];u8*o=out+(by*bw+bx)*16;grab(s,w,h,bx,by,a,v);eac1(v,o);grab(s,w,h,bx,by,c,v);eac1(v,o+8);}}
void eacr(const u8*s,int w,int h,int a,u8*out){t11();int bw=(w+3)/4,bh=(h+3)/4;for(int by=0;by<bh;by++)for(int bx=0;bx<bw;bx++){short v[16];grab(s,w,h,bx,by,a,v);eac1(v,out+(by*bw+bx)*8);}}
