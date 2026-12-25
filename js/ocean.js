import * as THREE from 'three';
const N=128;
function gauss(r){let u=0;while(!u)u=r();return Math.sqrt(-2*Math.log(u))*Math.cos(6.2831853*r());}
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const rev=new Uint16Array(N),CW=new Float32Array(N/2),SW=new Float32Array(N/2);
for(let i=0;i<N;i++){let r=0;for(let b=0;b<7;b++)if(i>>b&1)r|=1<<(6-b);rev[i]=r;}
for(let i=0;i<N/2;i++){CW[i]=Math.cos(2*Math.PI*i/N);SW[i]=Math.sin(2*Math.PI*i/N);}
const TB=new Float32Array(5120);for(let i=0;i<5120;i++)TB[i]=Math.sin(i*2*Math.PI/4096);
const tr=new Float32Array(N),ti=new Float32Array(N);
function f1(re,im,o,st){for(let i=0;i<N;i++){const j=o+rev[i]*st;tr[i]=re[j];ti[i]=im[j];}
  for(let s=1;s<N;s<<=1){const k=N/(s<<1);for(let i=0;i<N;i+=s<<1)for(let j=0;j<s;j++){const c=CW[j*k],q=SW[j*k],a=i+j,b=a+s,x=tr[b]*c-ti[b]*q,y=tr[b]*q+ti[b]*c;tr[b]=tr[a]-x;ti[b]=ti[a]-y;tr[a]+=x;ti[a]+=y;}}
  for(let i=0;i<N;i++){const j=o+i*st;re[j]=tr[i];im[j]=ti[i];}}
function ifft(re,im){for(let y=0;y<N;y++)f1(re,im,y*N,1);for(let x=0;x<N;x++)f1(re,im,x,N);}
class Cascade{
  constructor(L,kmin,kmax,seed,wind,A,dry){
    const r=rng(seed),n2=N*N;this.L=L;this.h0r=new Float32Array(n2);this.h0i=new Float32Array(n2);this.kx=new Float32Array(n2);this.kz=new Float32Array(n2);this.w=new Float32Array(n2);
    const dk=2*Math.PI/L,LL=wind.v*wind.v/9.81;let vh=0,vs=0;
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const q=j*N+i,kx=(i<N/2?i:i-N)*dk,kz=(j<N/2?j:j-N)*dk,k=Math.hypot(kx,kz);this.kx[q]=kx;this.kz[q]=kz;this.w[q]=Math.sqrt(9.81*k);
      if(k<1e-6||k<kmin||k>=kmax||i==N/2||j==N/2)continue;const c=(kx*wind.x+kz*wind.z)/k;let P=A*Math.exp(-1/(k*k*LL*LL))/(k**4)*(c*c*.93+.07);if(c<0)P*=.12;
      const a=Math.sqrt(P/2)*dk;this.h0r[q]=gauss(r)*a;this.h0i[q]=gauss(r)*a;vh+=2*P*dk*dk;vs+=2*P*dk*dk*k*k;}
    this.vh=vh;this.vs=vs;if(dry)return;this.ux=new Float32Array(n2);this.uz=new Float32Array(n2);for(let q=0;q<n2;q++){const k=Math.hypot(this.kx[q],this.kz[q])||1;this.ux[q]=this.kx[q]/k;this.uz[q]=this.kz[q]/k;}
    this.b=[0,1,2,3,4,5].map(()=>new Float32Array(n2));this.D=new Uint16Array(n2*4);this.S=new Uint16Array(n2*4);this.foam=new Float32Array(n2);
    const mk=a=>{const t=new THREE.DataTexture(a,N,N,THREE.RGBAFormat,THREE.HalfFloatType);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=16;return t;};
    this.tD=mk(this.D);this.tS=mk(this.S);
  }
  update(t,chop,thr){const[ar,ai,br,bi,cr,ci]=this.b,{h0r,h0i,kx,kz,w}=this;
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const q=j*N+i,m=((N-j)%N)*N+(N-i)%N,ph=(w[q]*t*651.8986469)&4095,c=TB[ph+1024],s=TB[ph];
      const hr=h0r[q]*c+h0i[q]*s+h0r[m]*c+h0i[m]*s, hi=h0i[q]*c-h0r[q]*s-(h0i[m]*c-h0r[m]*s); // h(k)+conj h(-k)
      const ux=this.ux[q],uz=this.uz[q];
      // Dx=-i u h, S = i k h ; empaquetado F=A+iB
      const dxr=ux*hi,dxi=-ux*hr,dzr=uz*hi,dzi=-uz*hr,sxr=-kx[q]*hi,sxi=kx[q]*hr,szr=-kz[q]*hi,szi=kz[q]*hr;
      ar[q]=hr-dxi;ai[q]=hi+dxr;br[q]=dzr-sxi;bi[q]=dzi+sxr;cr[q]=szr;ci[q]=szi;}
    ifft(ar,ai);ifft(br,bi);ifft(cr,ci);
    const H=THREE.DataUtils.toHalfFloat,D=this.D,S=this.S,e=N/this.L/2,one=H(1);
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const q=j*N+i,r=j*N+(i+1)%N,l=j*N+(i+N-1)%N,u=((j+1)%N)*N+i,d=((j+N-1)%N)*N+i;
      const jxx=1+chop*(ai[r]-ai[l])*e,jzz=1+chop*(br[u]-br[d])*e,jxz=chop*(ai[u]-ai[d])*e,J=jxx*jzz-jxz*jxz;
      this.foam[q]=Math.max(this.foam[q]*.965,Math.min(1,Math.max(0,(thr-J)*2.2)));
      const o=q*4;D[o]=H(ai[q]*chop);D[o+1]=H(ar[q]);D[o+2]=H(br[q]*chop);D[o+3]=one;S[o]=H(bi[q]);S[o+1]=H(cr[q]);S[o+2]=H(this.foam[q]);S[o+3]=one;}
    this.tD.needsUpdate=this.tS.needsUpdate=true;}
  height(x,z){const f=v=>((v%1)+1)%1,u=f(x/this.L)*N,v=f(z/this.L)*N,i=u|0,j=v|0,a=u-i,b=v-j,h=this.b[0],g=(x,y)=>h[(y%N)*N+x%N];return (g(i,j)*(1-a)+g(i+1,j)*a)*(1-b)+(g(i,j+1)*(1-a)+g(i+1,j+1)*a)*b;}
}
export const FOG=/*glsl*/`
uniform samplerCube uEnv;uniform float uVis;
vec3 hazeCol(vec3 d){return textureLod(uEnv,normalize(vec3(d.x,max(d.y,0.)+.012,d.z)),2.).rgb;}
vec3 haze(vec3 c,vec3 d,float dist){return mix(c,hazeCol(d),1.-exp(-pow(dist/uVis,1.25)));}
`;
export const CURV=1/(2*7.4e6);
export class Ocean{
  constructor({wind,hs,seed=1,foamTex,rows=640,cols=360,foamAmt=1}){
    const L0=260,L1=31;this.u={};this.setSea(wind,hs,seed);
    Object.assign(this.u,{tD0:{value:this.c0.tD},tS0:{value:this.c0.tS},tD1:{value:this.c1.tD},tS1:{value:this.c1.tS},uL:{value:new THREE.Vector2(L0,L1)},tFoam:{value:foamTex},
      uCam:{value:new THREE.Vector3()},uAz:{value:0},uFov:{value:1},uNF:{value:new THREE.Vector2(2,26000)},uRows:{value:rows},uCols:{value:cols},uEnv:{value:null},uVis:{value:9000},
      uSunD:{value:new THREE.Vector3()},uSunI:{value:new THREE.Color()},uAmb:{value:new THREE.Color()},uDeep:{value:new THREE.Color(.004,.018,.024)},uScat:{value:new THREE.Color(.02,.085,.08)},
      uVar:{value:this.c0.vs+this.c1.vs},uHs:{value:hs},uT:{value:0},uFv:{value:.6},tRef:{value:null},uRefVP:{value:new THREE.Matrix4()},uRefOn:{value:0},uFoamA:{value:foamAmt},uWind:{value:new THREE.Vector2(this.wind.x,this.wind.z)},
      uShip:{value:Array.from({length:8},()=>new THREE.Vector4())},uShip2:{value:Array.from({length:8},()=>new THREE.Vector4())},uTrk:{value:Array.from({length:4},()=>new THREE.Vector4())},uTrkA:{value:new THREE.Vector4()},uBoom:{value:new THREE.Vector4()},uOil:{value:new THREE.Vector4()},uFire:{value:new THREE.Vector4()},uFireC:{value:new THREE.Color()}});
    const g=this.grid(rows,cols);
    this.mat=null;/*;j<=rows;j++)for(let i=0;i<=cols;i++)p.push(i/cols,j/rows,0);
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=j*(cols+1)+i,b=a+cols+1;ix.push(a,b,a+1,a+1,b,b+1);}
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);*/
    this.mat=new THREE.ShaderMaterial({uniforms:this.u,side:THREE.DoubleSide,
    vertexShader:/*glsl*/`
uniform sampler2D tD0,tD1;uniform vec2 uL,uNF;uniform vec3 uCam;uniform float uAz,uFov,uRows,uCols;
varying vec3 vW;varying vec2 vQ;varying float vH;varying float vDist;
void main(){float a=uAz+(position.x-.5)*uFov;float lr=log(uNF.y/uNF.x);float d=uNF.x*exp(lr*position.y);
 vec2 q=uCam.xz+vec2(cos(a),sin(a))*d;float sp=max(d*lr/uRows,d*uFov/uCols);
 float l0=log2(max(sp/(uL.x/128.),1.)),l1=log2(max(sp/(uL.y/128.),1.));
 vec3 D=textureLod(tD0,q/uL.x,l0).xyz+textureLod(tD1,q/uL.y,l1).xyz;
 vec3 w=vec3(q.x,0.,q.y)+D;w.y-=d*d*${CURV.toExponential(6)};vW=w;vQ=q;vH=D.y;vDist=d;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader:/*glsl*/`
precision highp float;
uniform sampler2D tS0,tS1,tFoam,tRef;uniform vec2 uL,uWind;uniform vec3 uCam,uSunD,uSunI,uAmb,uDeep,uScat,uFireC;uniform float uFv,uVar,uHs,uT,uRefOn,uFoamA;uniform mat4 uRefVP;
uniform vec4 uShip[8],uShip2[8],uTrk[4],uTrkA,uBoom,uOil,uFire;
varying vec3 vW;varying vec2 vQ;varying float vH;varying float vDist;
${FOG}
float ft(vec2 p){return texture2D(tFoam,p).r;}
void main(){
 vec3 V=uCam-vW;float dist=length(V);V/=dist;
 vec3 s0=texture2D(tS0,vQ/uL.x).xyz,s1=texture2D(tS1,vQ/uL.y).xyz;
 vec2 q2=mat2(.8,.6,-.6,.8)*vQ;vec2 s2=texture2D(tS1,q2/uL.y*4.7+uT*.01).xy*mat2(.8,.6,-.6,.8);
 float near=exp(-dist/140.);
 vec2 sl=s0.xy+s1.xy*1.05+s2*.55*near;
 float farf=1.-exp(-dist/900.);
 // al rasar, las caras visibles de las olas miran hacia el observador
 vec2 Vh=normalize(V.xz);float sg=sqrt(uVar);
 vec3 N=normalize(vec3(-sl.x,1.,-sl.y));
 N=normalize(N+vec3(Vh.x,0.,Vh.y)*sg*(.25+.65*farf));
 float nv=dot(N,V);if(nv<.03){N=normalize(N+V*(.03-nv));nv=.03;}
 float s2v=mix(.0025,uVar*.5,farf);
 float F=.02+.98*pow(1.-nv,5.*exp(-2.69*sqrt(s2v)))/(1.+22.7*pow(s2v,.75));
 vec3 R=reflect(-V,N);R.y=abs(R.y)+.015;
 vec3 refl=textureLod(uEnv,normalize(R),1.+3.*farf).rgb;
 // reflejo plano de barcos y fuego, corrido en vertical por el oleaje
 if(uRefOn>0.){vec4 rp=uRefVP*vec4(vW.x,0.,vW.z,1.);vec2 ru=rp.xy/rp.w*.5+.5;vec4 acc=vec4(0.);
  float px=N.x*Vh.y-N.z*Vh.x;
  float tl=dot(-sl,Vh);for(int i=0;i<7;i++){float f=float(i)/6.;vec2 u=ru+vec2(px*.09*(.4+f)/uFv*.4,(f*f*sg*.34+max(tl+.02,0.)*.42)/uFv);acc+=texture2D(tRef,u);}
  acc/=7.;acc*=.22+.62*smoothstep(.10,-.05,tl);refl=refl*(1.-acc.a)+acc.rgb;}
 // cuerpo de agua
 float crest=clamp(vH/uHs*1.1+.35,0.,1.4);
 float back=pow(max(dot(V,-normalize(vec3(uSunD.x,0.,uSunD.z)))*-1.*-1.+.0,0.),3.);
 vec3 body=uDeep*uAmb*8.+uScat*(uAmb*.9*crest*crest+uSunI*.05*crest*pow(max(dot(-V.xz,uSunD.xz),0.),4.)*max(.0,1.-N.y+.25));
 vec3 col=mix(body,refl,clamp(F,0.,1.));
 // brillo del sol / luna
 vec3 H=normalize(V+uSunD);float nh=max(dot(N,H),1e-3),a2=mix(.0032,uVar*.55,farf);
 float t2=(1.-nh*nh)/(nh*nh);float D=exp(-t2/a2)/(3.1416*a2*nh*nh*nh*nh);
 float Fs=.02+.98*pow(1.-max(dot(V,H),0.),5.);
 col+=uSunI*min(D*Fs/(4.*max(nv,.16)),60.)*smoothstep(-.02,.05,uSunD.y)*.55;
 // --- espuma ---
 float fj=clamp(s0.z*1.45+s1.z*.35*near,0.,1.)*uFoamA;
 float tx=ft(vQ/17.)*.62+ft(q2/5.3+uT*.004)*.38;
 float str=ft(vec2(dot(vQ,uWind)/75.,dot(vQ,vec2(-uWind.y,uWind.x))/11.));
 float fo=mix(smoothstep(1.02-fj,1.32-fj,tx+.25)*fj,fj*.42,farf);
 fo+=smoothstep(.62,.95,str)*.10*uFoamA*(1.-farf);
 float wake=0.;
 for(int i=0;i<8;i++){vec4 a=uShip[i],b=uShip2[i];if(b.x<1.)continue;vec2 r=vW.xz-a.xy;float l=r.x*a.z+r.y*a.w,w=-r.x*a.w+r.y*a.z;float aw=abs(w);
  float hl=b.x*.5;if(abs(l)>hl*14.||aw>hl*6.)continue;
  float t=clamp(abs(l)/hl,0.,1.);float hw=b.y*.5*(1.-pow(t,l>0.?3.2:6.));
  float sp=b.z/6.;float along=step(abs(l),hl+1.);
  float dh=aw-hw;float n=ft(vec2(l*.05+uT*b.z*.05,w*.05)),n2=ft(vec2(l,w)*.021+.3);
  wake+=along*exp(-max(dh,0.)/(1.0+2.4*sp*(.3+n)))*(.35+.8*n)*(.45+.55*sp);
  float bl=hl*.97-l; // ola de proa
  if(bl>0.){float bw=hw+bl*.20+.5;float wd=.7+bl*.05;wake+=exp(-pow((aw-bw)/wd,2.))*exp(-bl/(26.*sp+4.))*(.55+n)*1.25*sp;
    float fill=smoothstep(bw,bw-1.5,aw)*step(hw,aw+.2)*exp(-bl/(38.*sp+3.));wake+=fill*(n*.9+.15)*sp;}
  float sl2=-hl-l; // estela
  if(sl2>-2.){float ww=b.y*.42+sl2*.045;wake+=smoothstep(ww,ww*.45,aw)*exp(-max(sl2,0.)/(130.*sp+5.))*(.25+1.05*n2)*(.6+.5*sp);
    float kv=abs(aw-(b.y*.4+sl2*.19));wake+=exp(-pow(kv/(1.+sl2*.025),2.))*exp(-sl2/(120.*sp+4.))*n*.5*sp;}
 }
 for(int i=0;i<4;i++){vec4 a=uTrk[i];vec2 ab=a.zw-a.xy;float L=dot(ab,ab);if(L<1.)continue;float h=dot(vW.xz-a.xy,ab)/L;if(h<0.||h>1.)continue;float d=length(vW.xz-a.xy-ab*h);float al=h; // 1=torpedo
  float wd=.55+(1.-al)*3.2;float n=ft(vec2(h*sqrt(L)*.045,d*.12));wake+=uTrkA[i]*exp(-pow(d/wd,2.))*(.35+.75*n)*(.25+.75*al);}
 if(uBoom.z>0.){float r=length(vW.xz-uBoom.xy)/uBoom.z;float n=ft(vW.xz*.03);wake+=uBoom.w*(smoothstep(1.,.5,r+n*.35)*(.55+n)+exp(-pow((r-1.)*7.,2.))*.7*n);}
 float wk=clamp(wake,0.,1.6);float wf=smoothstep(.12,.8,wk*(.45+tx*1.1));
 fo=clamp(fo+wf,0.,1.);
 vec3 foamC=.72*(uAmb+uSunI*(.10+.9*max(dot(N,uSunD),0.)));
 // fuego sobre el agua
 if(uFire.w>0.){vec3 lf=uFire.xyz-vW;float d2=dot(lf,lf);vec3 l=normalize(lf);float at=uFire.w/(d2+400.);foamC+=uFireC*at*max(dot(N,l),.05);
   vec3 h=normalize(V+l);float nh2=max(dot(N,h),0.);col+=uFireC*at*pow(nh2,60.)*1.6*F*4.;}
 col=mix(col,foamC,fo*.92);
 if(uOil.z>0.){float r=length((vW.xz-uOil.xy)*vec2(1.,1.5))/uOil.z+(ft(vW.xz*.012)-.4)*.9;col=mix(col,vec3(.004)*uAmb+refl*F*.8,smoothstep(1.,.6,r)*.6);}
 col=haze(col,-V,dist);
 gl_FragColor=vec4(col,1.);}`});
    this.mesh=new THREE.Mesh(g,this.mat);this.mesh.frustumCulled=false;
  }
  grid(rows,cols){const g=new THREE.BufferGeometry(),n=(rows+1)*(cols+1),p=new Float32Array(n*3),ix=new Uint32Array(rows*cols*6);let k=0;for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){p[k++]=i/cols;p[k++]=j/rows;p[k++]=0;}k=0;for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=j*(cols+1)+i,b=a+cols+1;ix[k++]=a;ix[k++]=b;ix[k++]=a+1;ix[k++]=a+1;ix[k++]=b;ix[k++]=b+1;}
    g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setIndex(new THREE.BufferAttribute(ix,1));return g;}
  setRes(rows,cols){this.mesh.geometry.dispose();this.mesh.geometry=this.grid(rows,cols);this.u.uRows.value=rows;this.u.uCols.value=cols;}
  setSea(wind,hs,seed=5){const W={v:wind.v,x:Math.cos(wind.a),z:Math.sin(wind.a)},L0=260,L1=31,kc=2*Math.PI/L1*2.2;const c=new Cascade(L0,0,kc,seed,W,1,1),A=(hs/4)**2/c.vh;for(const q of[this.c0,this.c1])if(q){q.tD.dispose();q.tS.dispose();}
    this.c0=new Cascade(L0,0,kc,seed,W,A);this.c1=new Cascade(L1,kc,1e9,seed+9,W,A*1.25);this.wind=W;this.hs=hs;const u=this.u;if(u.tD0){u.tD0.value=this.c0.tD;u.tS0.value=this.c0.tS;u.tD1.value=this.c1.tD;u.tS1.value=this.c1.tS;u.uVar.value=this.c0.vs+this.c1.vs;u.uHs.value=hs;u.uWind.value.set(W.x,W.z);}}
  tick(t){this.fl=!this.fl;if(this.fl)this.c0.update(t,-1.15,.62);else this.c1.update(t,-.9,.35);this.u.uT.value=t;}
  update(t){this.c0.update(t,-1.15,.62);this.c1.update(t,-.9,.35);this.u.uT.value=t;}
  h(x,z){return this.c0.height(x,z);}
}
