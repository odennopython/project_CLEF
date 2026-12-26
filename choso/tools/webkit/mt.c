#define _GNU_SOURCE
#include <dlfcn.h>
#include <execinfo.h>
#include <pthread.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <stdint.h>
#include <malloc.h>
#include <sys/mman.h>
#include <errno.h>
// 生きている確保を、呼び元ごとに数える。4KB 未満は 1/64 の標本
static void*(*rm)(size_t);static void(*rf)(void*);static void*(*rr)(void*,size_t);static void*(*rc)(size_t,size_t);static int(*rp)(void**,size_t,size_t);static void*(*ra)(size_t,size_t);
static __thread int in;static int on=-1;static pthread_mutex_t L=PTHREAD_MUTEX_INITIALIZER;
#define NS 65536
#define NP (1<<21)
#define D 14
typedef struct{uint64_t h;long live,cnt,peak;void*f[D];int n;}St;static St*st;typedef struct{void*p;uint32_t s;uint32_t sz64;long sz;}Pt;static Pt*pt;static long tot,big;
static void dump(int s){ (void)s;char n[64];sprintf(n,"/dev/shm/mt.%d.txt",getpid());int o=in;in=1;FILE*f=fopen(n,"w");if(f){fprintf(f,"TOTAL %ld\n",tot);for(int i=0;i<NS;i++)if(st[i].h&&st[i].live>200000){fprintf(f,"%ld %ld",st[i].live,st[i].cnt);for(int k=0;k<st[i].n;k++){Dl_info d;if(dladdr(st[i].f[k],&d))fprintf(f,"\t%s+%lx@%s",d.dli_sname?d.dli_sname:"?",(long)((char*)st[i].f[k]-(char*)d.dli_fbase),d.dli_fname?strrchr(d.dli_fname,'/')?strrchr(d.dli_fname,'/')+1:d.dli_fname:"");else fprintf(f,"\tjit");}fprintf(f,"\n");}fclose(f);}in=o;}
static void init(void){if(rm)return;in=1;rm=dlsym(RTLD_NEXT,"malloc");rf=dlsym(RTLD_NEXT,"free");rr=dlsym(RTLD_NEXT,"realloc");rc=dlsym(RTLD_NEXT,"calloc");rp=dlsym(RTLD_NEXT,"posix_memalign");ra=dlsym(RTLD_NEXT,"aligned_alloc");char c[64]={0};FILE*f=fopen("/proc/self/comm","r");if(f){fgets(c,63,f);fclose(f);}on=strstr(c,"WebKitWebPro")!=0;if(on){st=mmap(0,sizeof(St)*NS,3,MAP_PRIVATE|MAP_ANONYMOUS|MAP_NORESERVE,-1,0);pt=mmap(0,sizeof(Pt)*NP,3,MAP_PRIVATE|MAP_ANONYMOUS|MAP_NORESERVE,-1,0);void*w[4];backtrace(w,4);signal(SIGURG,dump);}in=0;}
static uint32_t hp(void*p){uint64_t x=(uint64_t)p>>4;x*=0x9E3779B97F4A7C15ull;return x>>43;}
static void add(void*p,size_t z){if(!p||in||on!=1)return;long w=z;if(z<4096){if(hp(p)&63)return;w=(long)z*64;}in=1;void*b[D+3];int n=backtrace(b,D+3)-2;if(n<1)n=1;if(n>D)n=D;uint64_t h=1469598103934665603ull;for(int i=0;i<n;i++)h=(h^(uint64_t)b[i+2])*1099511628211ull;if(!h)h=1;pthread_mutex_lock(&L);uint32_t i=h%NS,k=0;while(st[i].h&&st[i].h!=h&&k++<NS)i=(i+1)%NS;if(!st[i].h){st[i].h=h;st[i].n=n;memcpy(st[i].f,b+2,n*sizeof(void*));}st[i].live+=w;st[i].cnt++;tot+=w;uint32_t j=hp(p)&(NP-1);while(pt[j].p&&pt[j].p!=(void*)1)j=(j+1)&(NP-1);pt[j].p=p;pt[j].s=i;pt[j].sz=w;pthread_mutex_unlock(&L);in=0;}
static void del(void*p){if(!p||on!=1||in)return;pthread_mutex_lock(&L);uint32_t j=hp(p)&(NP-1);int k=0;while(pt[j].p&&k++<4096){if(pt[j].p==p){st[pt[j].s].live-=pt[j].sz;st[pt[j].s].cnt--;tot-=pt[j].sz;pt[j].p=(void*)1;break;}j=(j+1)&(NP-1);}pthread_mutex_unlock(&L);}
static char bb[65536];static size_t bo;
void*malloc(size_t z){if(!rm){if(in){void*p=bb+bo;bo+=(z+15)&~15;return p;}init();}void*p=rm(z);add(p,z);return p;}
void free(void*p){if((char*)p>=bb&&(char*)p<bb+sizeof bb)return;if(!rm)init();del(p);rf(p);}
void*calloc(size_t a,size_t b){if(!rc){if(in){void*p=bb+bo;bo+=(a*b+15)&~15;return p;}init();}void*p=rc(a,b);add(p,a*b);return p;}
void*realloc(void*q,size_t z){if(!rr)init();if((char*)q>=bb&&(char*)q<bb+sizeof bb){void*p=malloc(z);memcpy(p,q,z);return p;}del(q);void*p=rr(q,z);add(p,z);return p;}
int posix_memalign(void**o,size_t a,size_t z){if(!rp)init();int r=rp(o,a,z);if(!r)add(*o,z);return r;}
void*aligned_alloc(size_t a,size_t z){if(!ra)init();void*p=ra(a,z);add(p,z);return p;}
void*memalign(size_t a,size_t z){void*p=0;if(posix_memalign(&p,a,z))return 0;return p;}
