#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <omp.h>
#define F float
static inline unsigned hsh(unsigned a){a^=a>>16;a*=0x7feb352dU;a^=a>>15;a*=0x846ca68bU;a^=a>>16;return a;}
static inline F h3(int x,int y,int z){return (hsh(x*73856093u^hsh(y*19349663u^hsh(z*83492791u)))&0xffffff)/16777215.f;}
static inline F sm(F t){return t*t*t*(t*(t*6-15)+10);}
static inline F lerp(F a,F b,F t){return a+(b-a)*t;}
static inline F noise(F x,F y,F z){int i=floorf(x),j=floorf(y),k=floorf(z);F u=sm(x-i),v=sm(y-j),w=sm(z-k);
 return lerp(lerp(lerp(h3(i,j,k),h3(i+1,j,k),u),lerp(h3(i,j+1,k),h3(i+1,j+1,k),u),v),lerp(lerp(h3(i,j,k+1),h3(i+1,j,k+1),u),lerp(h3(i,j+1,k+1),h3(i+1,j+1,k+1),u),v),w)*2-1;}
static inline F fbm(F x,F y,F z,int o){F s=0,a=.5;for(;o--;){s+=a*noise(x,y,z);x=x*2.03f+7.1f;y=y*2.03f+3.7f;z=z*2.03f+1.3f;a*=.5f;}return s;}
static inline F billow(F x,F y,F z,int o){F s=0,a=.5;for(;o--;){s+=a*(1-fabsf(noise(x,y,z))*2);x=x*2.07f+7.1f;y=y*2.07f+3.7f;z=z*2.07f+1.3f;a*=.5f;}return s;}
static inline F cl(F x,F a,F b){return x<a?a:x>b?b:x;}
static inline F ss(F a,F b,F x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
static unsigned long long rs=88172645463325252ULL;
static inline F rnd(void){rs^=rs<<13;rs^=rs>>7;rs^=rs<<17;return (rs>>40)/16777216.f;}
static inline F gau(void){return sqrtf(-2*logf(rnd()+1e-9f))*cosf(6.2831853f*rnd());}
static void pam(const char*fn,unsigned char*b,int w,int h){FILE*f=fopen(fn,"wb");fwrite(b,1,(size_t)w*h*4,f);fclose(f);}
