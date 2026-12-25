#include "common.h"
// textura de espuma repetible (celdas + ruido)
#define S 512
static F tn(F x,F y,int p,int s){int i=floorf(x),j=floorf(y);F u=sm(x-i),v=sm(y-j);
 #define H(a,b) h3((((a)%p)+p)%p,(((b)%p)+p)%p,s)
 return lerp(lerp(H(i,j),H(i+1,j),u),lerp(H(i,j+1),H(i+1,j+1),u),v);}
static F wor(F x,F y,int p,int s){int i=floorf(x),j=floorf(y);F a=9,b=9;for(int m=-1;m<2;m++)for(int n=-1;n<2;n++){F cx=i+n+H(i+n,j+m),dy;int q=((j+m)%p+p)%p,r=((i+n)%p+p)%p;dy=j+m+h3(q,r,s+7);F d=hypotf(cx-x,dy-y);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}
int main(){unsigned char*o=malloc(S*S*4);
 #pragma omp parallel for
 for(int y=0;y<S;y++)for(int x=0;x<S;x++){F u=x/(F)S,v=y/(F)S;F wx=0,wy=0,n=0,a=.5;for(int k=0,p=4;k<6;k++,p*=2,a*=.5f){n+=a*tn(u*p,v*p,p,k);wx+=a*tn(u*p,v*p,p,k+20);wy+=a*tn(u*p,v*p,p,k+40);}
  F U=u+.10f*(wx-.5f),V=v+.10f*(wy-.5f);F c=0;c+=.55f*(1-ss(0,.34f,wor(U*9,V*9,9,1)));c+=.38f*(1-ss(0,.35f,wor(U*21,V*21,21,2)));c+=.25f*(1-ss(0,.4f,wor(U*47,V*47,47,3)));
  F f=cl(c*.75f*(.35f+1.3f*n)+(n-.5f)*.75f,0,1);o[(y*S+x)*4]=255*f;o[(y*S+x)*4+1]=255*cl(n,0,1);o[(y*S+x)*4+2]=255*cl(wx,0,1);o[(y*S+x)*4+3]=255;}
 pam("foam.rgba",o,S,S);}
