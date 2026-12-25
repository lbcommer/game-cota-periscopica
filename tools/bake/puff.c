#include "common.h"
// 16 nubes de humo volumétricas con luz derecha/arriba/izquierda
#define N 160
#define TW 256
int main(){unsigned char*out=calloc(TW*4*TW*4,4);size_t M=(size_t)N*N*N;F*D=malloc(M*4),*L=malloc(M*4),*R=malloc(M*4),*T=malloc(M*4);
 for(int f=0;f<16;f++){F sd=f*13.7f;
 #pragma omp parallel for
 for(int z=0;z<N;z++)for(int y=0;y<N;y++)for(int x=0;x<N;x++){F X=(x+.5f)/N*2-1,Y=(y+.5f)/N*2-1,Z=(z+.5f)/N*2-1;
  F wx=X+.22f*fbm(X*1.7f+sd,Y*1.7f,Z*1.7f,3),wy=Y+.22f*fbm(X*1.7f,Y*1.7f+sd,Z*1.7f+9,3),wz=Z+.22f*fbm(X*1.7f+5,Y*1.7f,Z*1.7f+sd,3);
  F r=sqrtf(wx*wx+wy*wy+wz*wz); F d=.60f-r+.34f*billow(wx*2.3f+sd,wy*2.3f,wz*2.3f,5);
  F e=1-ss(.8f,.98f,sqrtf(X*X+Y*Y)); D[((size_t)z*N+y)*N+x]=cl(d*5.f,0,1)*e;}
 #pragma omp parallel for collapse(2)
 for(int z=0;z<N;z++)for(int y=0;y<N;y++){size_t o=((size_t)z*N+y)*N;F s=0;for(int x=0;x<N;x++){L[o+x]=s;s+=D[o+x];}s=0;for(int x=N-1;x>=0;x--){R[o+x]=s;s+=D[o+x];}}
 #pragma omp parallel for
 for(int z=0;z<N;z++)for(int x=0;x<N;x++){F s=0;for(int y=N-1;y>=0;y--){size_t i=((size_t)z*N+y)*N+x;T[i]=s;s+=D[i];}}
 F sg=.11f;
 #pragma omp parallel for
 for(int v=0;v<TW;v++)for(int u=0;u<TW;u++){F gx=(u+.5f)/TW*N-.5f,gy=(1-(v+.5f)/TW)*N-.5f;int a=cl(gx,0,N-2),b=cl(gy,0,N-2);F fx=cl(gx-a,0,1),fy=cl(gy-b,0,1);F Tr=1,cr=0,cg=0,cb=0;
  #define NX N
  for(int z=N-1;z>=0&&Tr>.004f;z--){size_t i=((size_t)z*N+b)*N+a;
   #define S4(A) ((A[i]*(1-fx)+A[i+1]*fx)*(1-fy)+(A[i+NX]*(1-fx)+A[i+NX+1]*fx)*fy)
   #define TT(q) (.65f*expf(-sg*(q))+.35f*expf(-sg*.2f*(q)))
   F d=S4(D);if(d<1e-4f)continue;F al=1-expf(-sg*1.3f*d),w=Tr*al;cr+=w*TT(S4(R));cg+=w*TT(S4(T));cb+=w*TT(S4(L));Tr*=1-al;}
  F A=1-Tr,iA=A>1e-3f?1/A:0;unsigned char*o=out+(((size_t)((f/4)*TW+v))*TW*4+(f%4)*TW+u)*4;
  o[0]=255*cl(cr*iA,0,1);o[1]=255*cl(cg*iA,0,1);o[2]=255*cl(cb*iA,0,1);o[3]=255*A;}}
 pam("puff.rgba",out,TW*4,TW*4);}
