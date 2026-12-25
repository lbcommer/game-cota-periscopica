#include "common.h"
// columna de agua: gotas balísticas con arrastre -> volumen -> luz
#define NX 192
#define NY 384
#define NZ 192
#define TW 256
#define TH 512
#define COLS 8
#define ROWS 4
#define NP 5000000
#define NJ 420
int main(){ F S=56.f/NX; // 48 m x 96 m
 F *px=malloc(NP*4),*pz=malloc(NP*4),*vx=malloc(NP*4),*vy=malloc(NP*4),*vz=malloc(NP*4),*kk=malloc(NP*4),*dl=malloc(NP*4);
 F jx[NJ],jy[NJ],jz[NJ],js[NJ],jd[NJ],jw[NJ];
 for(int j=0;j<NJ;j++){F a=rnd()*6.2832f; F th= j<200? fabsf(gau())*.105f : j<330? .06f+fabsf(gau())*.14f : .35f+rnd()*.45f;
  jx[j]=sinf(th)*cosf(a);jz[j]=sinf(th)*sinf(a);jy[j]=cosf(th); js[j]=(j<200?19+powf(rnd(),1.4f)*24: j<330?14+rnd()*17:7+rnd()*8); jd[j]=j<200?rnd()*.7f:rnd()*1.1f; jw[j]=.008f+rnd()*rnd()*.05f;}
 for(int i=0;i<NP;i++){int j=(int)(powf(rnd(),1.15f)*NJ)%NJ; F u=rnd(); F sp=js[j]*(.25f+.75f*powf(u,.6f));
  F w=jw[j]*(1.35f-u); F ox=gau()*w,oy=gau()*w*.4f,oz=gau()*w;
  // grumos: ruido sobre la velocidad para romper los chorros
  F n1=noise(j*3.1f+u*9,ox*40,oz*40),n2=noise(j*5.7f+u*13,oz*40,ox*40+9);
  vx[i]=(jx[j]+ox+n1*.03f)*sp; vy[i]=(jy[j]+oy)*sp*(1+.06f*n2); vz[i]=(jz[j]+oz+n2*.03f)*sp;
  F r=rnd()*3.2f+.3f,a=rnd()*6.2832f; px[i]=r*cosf(a);pz[i]=r*sinf(a);
  kk[i]=.04f+powf(rnd(),3.4f)*1.1f; dl[i]=jd[j]+rnd()*.12f;}
 unsigned char*out=calloc((size_t)TW*COLS*TH*ROWS,4);
 size_t N=(size_t)NX*NY*NZ; F*D=malloc(N*4),*L=malloc(N*4),*R=malloc(N*4),*T=malloc(N*4);
 for(int f=0;f<COLS*ROWS;f++){ F t0=.12f+powf(f/31.f,1.2f)*7.9f; memset(D,0,N*4);
  #pragma omp parallel for schedule(static)
  for(int i=0;i<NP;i++){F t=t0-dl[i];if(t<=0)continue;F k=kk[i],g=9.81f,vt=g/k,e=1-expf(-k*t);
   F x=px[i]+vx[i]/k*e, z=pz[i]+vz[i]/k*e, y=(vy[i]+vt)/k*e-vt*t;
   if(y<0)continue; F tb=k*ss(.3f,4,t)*3.2f; // turbulencia en la niebla
   F qx=x*.11f,qy=y*.11f-t*.12f,qz=z*.11f;
   x+=tb*(noise(qx,qy,qz)+.5f*noise(qx*2.3f,qy*2.3f,qz*2.3f+5))+ .9f*t*k; y+=tb*.6f*noise(qx+31,qy,qz); z+=tb*noise(qx,qy+17,qz);
   F gx=x/S+NX/2,gy=y/S,gz=z/S+NZ/2; int a=gx,b=gy,c=gz; if(gx<1||gy<0||gz<1||a>=NX-2||b>=NY-2||c>=NZ-2)continue;
   F fx=gx-a,fy=gy-b,fz=gz-c; F m=(1.f/(1+.12f*t*t*(.15f+2.2f*k)))*(1-ss(4.8f,8.2f,t0));
   for(int q=0;q<8;q++){size_t id=((size_t)(c+(q>>2))*NY+b+((q>>1)&1))*NX+a+(q&1);F w=((q&1)?fx:1-fx)*((q&2)?fy:1-fy)*((q&4)?fz:1-fz)*m;
    #pragma omp atomic
    D[id]+=w;}}
  F sg=.06f;{ // suavizado ligero
 for(int ax=0;ax<3;ax++){size_t st=ax==0?1:ax==1?NX:(size_t)NX*NY;
#pragma omp parallel for
 for(long i=(long)NX*NY;i<(long)(N-NX*NY);i++)T[i]=.25f*(D[i-st]+D[i+st])+.5f*D[i];F*q=D;D=T;T=q;memset(T,0,NX*NY*4);}} 
  #pragma omp parallel for collapse(2)
  for(int z=0;z<NZ;z++)for(int y=0;y<NY;y++){F*d=D+((size_t)z*NY+y)*NX,*l=L+((size_t)z*NY+y)*NX,*r=R+((size_t)z*NY+y)*NX;F s=0;for(int x=0;x<NX;x++){l[x]=s;s+=d[x];}s=0;for(int x=NX-1;x>=0;x--){r[x]=s;s+=d[x];}}
  #pragma omp parallel for
  for(int z=0;z<NZ;z++)for(int x=0;x<NX;x++){F s=0;for(int y=NY-1;y>=0;y--){size_t i=((size_t)z*NY+y)*NX+x;T[i]=s;s+=D[i];}}
  int ox=(f%COLS)*TW,oy=(f/COLS)*TH;
  #pragma omp parallel for
  for(int v=0;v<TH;v++)for(int u=0;u<TW;u++){F gx=(u+.5f)/TW*NX-.5f,gy=(1-(v+.5f)/TH)*NY-.5f;int a=cl(gx,0,NX-2),b=cl(gy,0,NY-2);F fx=cl(gx-a,0,1),fy=cl(gy-b,0,1);
   F Tr=1,cr=0,cg=0,cb=0;
   for(int z=NZ-1;z>=0&&Tr>.004f;z--){size_t i=((size_t)z*NY+b)*NX+a;
    #define S4(A) ((A[i]*(1-fx)+A[i+1]*fx)*(1-fy)+(A[i+NX]*(1-fx)+A[i+NX+1]*fx)*fy)
    F d=S4(D);if(d<1e-4f)continue;F al=1-expf(-sg*1.5f*d);
    #define TT(q) (.62f*expf(-sg*.55f*(q))+.38f*expf(-sg*.10f*(q)))
    F w=Tr*al;cr+=w*TT(S4(R));cg+=w*TT(S4(T));cb+=w*TT(S4(L));Tr*=1-al;}
   F A=1-Tr; F eg=ss(0,.06f,(u+.5f)/TW)*ss(0,.06f,1-(u+.5f)/TW)*ss(0,.03f,(v+.5f)/TH);
   unsigned char*o=out+(((size_t)(oy+v))*TW*COLS+ox+u)*4; F iA=A>1e-3f?1/A:0;
   o[0]=255*cl(cr*iA,0,1);o[1]=255*cl(cg*iA,0,1);o[2]=255*cl(cb*iA,0,1);o[3]=255*A*eg;}
  fprintf(stderr,"%d ",f);}
 pam("column.rgba",out,TW*COLS,TH*ROWS);}
