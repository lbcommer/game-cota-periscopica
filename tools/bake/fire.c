#include "common.h"
// bola de fuego: fluido 3D (advección MacCormack, flotabilidad, vorticidad, presión)
#define NX 144
#define NY 176
#define NZ 128
#define TW 256
#define COLS 8
#define ROWS 8
#define SX NX
#define SXY (NX*NY)
#define ID(x,y,z) ((size_t)(z)*SXY+(size_t)(y)*SX+(x))
#define N ((size_t)NX*NY*NZ)
static F*nw(){return calloc(N,4);}
static inline F sam(const F*q,F x,F y,F z,F*mn,F*mx){x=cl(x,0,NX-1.001f);y=cl(y,0,NY-1.001f);z=cl(z,0,NZ-1.001f);int i=x,j=y,k=z;F u=x-i,v=y-j,w=z-k;size_t o=ID(i,j,k);
 F a=q[o],b=q[o+1],c=q[o+SX],d=q[o+SX+1],e=q[o+SXY],f=q[o+SXY+1],g=q[o+SXY+SX],h=q[o+SXY+SX+1];
 if(mn){*mn=fminf(fminf(fminf(a,b),fminf(c,d)),fminf(fminf(e,f),fminf(g,h)));*mx=fmaxf(fmaxf(fmaxf(a,b),fmaxf(c,d)),fmaxf(fmaxf(e,f),fmaxf(g,h)));}
 return lerp(lerp(lerp(a,b,u),lerp(c,d,u),v),lerp(lerp(e,f,u),lerp(g,h,u),v),w);}
F*U,*V,*W,*T,*D,*A1,*A2,*P,*P2,*Dv,*cx,*cy,*cz,*cm;
static void adv(F**q,F*u,F*v,F*w,F dt,int mc){
 #pragma omp parallel for
 for(int z=0;z<NZ;z++)for(int y=0;y<NY;y++)for(int x=0;x<NX;x++){size_t i=ID(x,y,z);A1[i]=sam(*q,x-dt*u[i],y-dt*v[i],z-dt*w[i],0,0);}
 if(mc){
 #pragma omp parallel for
 for(int z=0;z<NZ;z++)for(int y=0;y<NY;y++)for(int x=0;x<NX;x++){size_t i=ID(x,y,z);F b=sam(A1,x+dt*u[i],y+dt*v[i],z+dt*w[i],0,0),mn,mx;sam(*q,x-dt*u[i],y-dt*v[i],z-dt*w[i],&mn,&mx);A2[i]=cl(A1[i]+.5f*((*q)[i]-b),mn,mx);}
 F*t=*q;*q=A2;A2=t;}else{F*t=*q;*q=A1;A1=t;}}
int main(){U=nw();V=nw();W=nw();T=nw();D=nw();A1=nw();A2=nw();P=nw();P2=nw();Dv=nw();cx=nw();cy=nw();cz=nw();cm=nw();
 F*L=nw(),*R=nw(),*Tp=nw(); unsigned char*out=calloc((size_t)TW*COLS*TW*ROWS,4);
 F X0=NX/2,Y0=11,Z0=NZ/2;
 #pragma omp parallel for
 for(int z=0;z<NZ;z++)for(int y=0;y<NY;y++)for(int x=0;x<NX;x++){F a=x-X0,b=(y-Y0),c=z-Z0;F n=fbm(x*.11f,y*.11f,z*.11f,4);F r=sqrtf(a*a+b*b+c*c)+n*11;if(r<13){size_t i=ID(x,y,z);T[i]=1.5f;D[i]=.7f;}}
 int fr=0;F dt=1;
 for(int s=0;fr<64;s++){
  F src=s<7?1.f:0.f; F feed=expf(-s/26.f);
  // fuente: expansión inicial y combustible que sigue ardiendo
  #pragma omp parallel for
  for(int z=2;z<NZ-2;z++)for(int y=1;y<NY-2;y++)for(int x=2;x<NX-2;x++){size_t i=ID(x,y,z);
   if(y<16){F a=x-X0,c=z-Z0;F r=sqrtf(a*a+c*c)+6*noise(x*.16f,y*.16f+s*.3f,z*.16f);if(r<13&&s>3){F q=feed*.55f*(1-r/13);T[i]=fmaxf(T[i],1.35f*q+.0f);D[i]=fminf(D[i]+q*.35f,1.2f);}}
   F t=T[i]; V[i]+=dt*(.115f*t-.012f*D[i]*(1-t)); 
   F cool=(.010f+.028f*t*t)*dt; F dT=fminf(t,cool);T[i]=t-dT; if(t>.05f)D[i]=fminf(D[i]+dT*.75f,1.6f); D[i]*=.9985f; U[i]+=.0022f*D[i];}
  #pragma omp parallel for
  for(int z=1;z<NZ-1;z++)for(int y=1;y<NY-1;y++)for(int x=1;x<NX-1;x++){size_t i=ID(x,y,z);F a=.5f*(W[i+SX]-W[i-SX]-V[i+SXY]+V[i-SXY]),b=.5f*(U[i+SXY]-U[i-SXY]-W[i+1]+W[i-1]),c=.5f*(V[i+1]-V[i-1]-U[i+SX]+U[i-SX]);cx[i]=a;cy[i]=b;cz[i]=c;cm[i]=sqrtf(a*a+b*b+c*c);}
  #pragma omp parallel for
  for(int z=2;z<NZ-2;z++)for(int y=2;y<NY-2;y++)for(int x=2;x<NX-2;x++){size_t i=ID(x,y,z);F a=cm[i+1]-cm[i-1],b=cm[i+SX]-cm[i-SX],c=cm[i+SXY]-cm[i-SXY],m=1/sqrtf(a*a+b*b+c*c+1e-6f);a*=m;b*=m;c*=m;F e=.20f*fminf(D[i]+T[i],1);U[i]+=e*(b*cz[i]-c*cy[i]);V[i]+=e*(c*cx[i]-a*cz[i]);W[i]+=e*(a*cy[i]-b*cx[i]);}
  #pragma omp parallel for
  for(int z=1;z<NZ-1;z++)for(int y=1;y<NY-1;y++)for(int x=1;x<NX-1;x++){size_t i=ID(x,y,z);F ex=src*fmaxf(0,T[i]-.5f)*.42f+ (T[i]>.6f?.02f:0);Dv[i]=.5f*(U[i+1]-U[i-1]+V[i+SX]-V[i-SX]+W[i+SXY]-W[i-SXY])-ex;}
  for(int k=0;k<44;k++){
   #pragma omp parallel for
   for(int z=1;z<NZ-1;z++)for(int y=1;y<NY-1;y++){size_t o=ID(0,y,z);const F*p=P+o,*d=Dv+o;F*q=P2+o; const F*dn=y==1?p:p-SX; for(int x=1;x<NX-1;x++)q[x]=(p[x-1]+p[x+1]+p[x+SX]+dn[x]+p[x+SXY]+p[x-SXY]-d[x])*(1/6.f);}
   F*t=P;P=P2;P2=t;}
  #pragma omp parallel for
  for(int z=1;z<NZ-1;z++)for(int y=1;y<NY-1;y++)for(int x=1;x<NX-1;x++){size_t i=ID(x,y,z);U[i]-=.5f*(P[i+1]-P[i-1]);V[i]-=.5f*(P[i+SX]-P[i-SX]);W[i]-=.5f*(P[i+SXY]-P[i-SXY]);if(y<2&&V[i]<0)V[i]=0;}
  memcpy(cx,U,N*4);memcpy(cy,V,N*4);memcpy(cz,W,N*4);
  adv(&T,cx,cy,cz,dt,1);adv(&D,cx,cy,cz,dt,1);adv(&U,cx,cy,cz,dt,1);adv(&V,cx,cy,cz,dt,1);adv(&W,cx,cy,cz,dt,1);
  int want=(int)(1+fr*1.0f+fr*fr*.022f); if(s<want)continue;
  #pragma omp parallel for collapse(2)
  for(int z=0;z<NZ;z++)for(int y=0;y<NY;y++){size_t o=ID(0,y,z);F q=0;for(int x=0;x<NX;x++){L[o+x]=q;q+=D[o+x];}q=0;for(int x=NX-1;x>=0;x--){R[o+x]=q;q+=D[o+x];}}
  #pragma omp parallel for
  for(int z=0;z<NZ;z++)for(int x=0;x<NX;x++){F q=0;for(int y=NY-1;y>=0;y--){size_t i=ID(x,y,z);Tp[i]=q;q+=D[i];}}
  int ox=(fr%COLS)*TW,oy=(fr/COLS)*TW;F sg=.42f,H=NY; // cuadrado de lado NY
  #pragma omp parallel for
  for(int v=0;v<TW;v++)for(int u=0;u<TW;u++){F gx=((u+.5f)/TW-.5f)*H+NX/2-.5f,gy=(1-(v+.5f)/TW)*H-.5f;unsigned char*o=out+((size_t)(oy+v)*TW*COLS+ox+u)*4;if(gx<0||gx>NX-1)continue;
   F Tr=1,cr=0,cb=0,em=0;for(F z=NZ-2;z>=1&&Tr>.004f;z-=.5f){F d=sam(D,gx,gy,z,0,0),t=sam(T,gx,gy,z,0,0);if(d<.004f&&t<.02f)continue;
    F al=1-expf(-sg*.5f*(d+t*.5f)),w=Tr*al;
    #define TT(q) (.7f*expf(-sg*.35f*(q))+.3f*expf(-sg*.06f*(q)))
    F tp=TT(sam(Tp,gx,gy,z,0,0));cr+=w*(.6f*TT(sam(R,gx,gy,z,0,0))+.4f*tp);cb+=w*(.6f*TT(sam(L,gx,gy,z,0,0))+.4f*tp);em+=w*t;Tr*=1-al;}
   F A=1-Tr,iA=A>1e-3f?1/A:0;F eg=ss(0,.08f,gx/NX)*ss(0,.08f,1-gx/NX)*ss(0,.12f,(v+.5f)/TW);
   o[0]=255*cl(cr*iA,0,1);o[1]=255*cl(cb*iA,0,1);o[2]=255*cl(em*iA/1.4f,0,1);o[3]=255*cl(A*eg,0,1);}
  if(fr%8==0)fprintf(stderr,"fr%d s%d\n",fr,s);fr++;}
 pam("fire.rgba",out,TW*COLS,TW*ROWS);}
