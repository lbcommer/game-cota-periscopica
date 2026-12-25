import * as THREE from 'three';
import {FOG,CURV} from './ocean.js';
import {NOISE} from './sky.js';
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
// tipos: 0 casco, 1 superestructura, 2 cubierta, 3 metal/oscuro, 4 cristal, 5 lona/madera, 6 luz
export class B{
  constructor(lod=0){this.lod=lod;this.p=[];this.n=[];this.c=[];this.k=[];this.m=new THREE.Matrix4();this.col=new THREE.Color();}
  geo(g,col,kind,M){const h=g.index?g.toNonIndexed():g;if(!h.attributes.normal)h.computeVertexNormals();const P=h.attributes.position,Nn=h.attributes.normal,v=new THREE.Vector3(),nm=new THREE.Matrix3().getNormalMatrix(M);this.col.set(col);
    const flip=M.determinant()<0;for(let i=0;i<P.count;i++){const j=flip?(i-i%3+[0,2,1][i%3]):i;v.fromBufferAttribute(P,j).applyMatrix4(M);this.p.push(v.x,v.y,v.z);v.fromBufferAttribute(Nn,j).applyMatrix3(nm).normalize();this.n.push(v.x,v.y,v.z);this.c.push(this.col.r,this.col.g,this.col.b);this.k.push(kind);}}
  T(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){return new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),new THREE.Vector3(sx,sy,sz));}
  box(x,y,z,l,h,w,col,k=1,ry=0,rz=0,rx=0){this.geo(new THREE.BoxGeometry(l,h,w),col,k,this.T(x,y+h/2,z,rx,ry,rz));}
  cyl(x,y,z,r0,r1,h,col,k=1,seg=16,sx=1,sz=1,rz=0){this.geo(new THREE.CylinderGeometry(r1,r0,h,seg,1),col,k,this.T(x,y+h/2,z,0,0,rz,sx,1,sz));}
  tube(a,b,r,col,k=3,seg=6,r2){const A=new THREE.Vector3(...a),Bb=new THREE.Vector3(...b),d=Bb.clone().sub(A),L=d.length();const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
    this.geo(new THREE.CylinderGeometry(r2??r,r,L,seg,1,seg<5),col,k,new THREE.Matrix4().compose(A.add(Bb).multiplyScalar(.5),q,new THREE.Vector3(1,1,1)));}
  wire(a,b,col='#15171a',r=.035){if(this.lod)return;this.tube(a,b,r,col,3,3);}
  sph(x,y,z,r,col,k=1,sx=1,sy=1,sz=1){this.geo(new THREE.SphereGeometry(r,14,10),col,k,this.T(x,y,z,0,0,0,sx,sy,sz));}
  // casa redondeada (extrusión) para puentes
  house(x,y,z,l,h,w,col,r=.8,k=1,rf=r){const s=new THREE.Shape(),X=l/2,Z=w/2;s.moveTo(-X+r,-Z);s.lineTo(X-rf,-Z);s.quadraticCurveTo(X,-Z,X,-Z+rf);s.lineTo(X,Z-rf);s.quadraticCurveTo(X,Z,X-rf,Z);s.lineTo(-X+r,Z);s.quadraticCurveTo(-X,Z,-X,Z-r);s.lineTo(-X,-Z+r);s.quadraticCurveTo(-X,-Z,-X+r,-Z);
    const g=new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:6});g.rotateX(Math.PI/2);g.translate(0,h,0);this.geo(g,col,k,this.T(x,y,z));}
  rail(pts,h=1.05,col='#8a9094',step=1.8,bars=3){if(this.lod)return;for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),n=Math.max(1,Math.round(L/step));for(let j=0;j<=n;j++){const t=j/n,x=mix(a[0],b[0],t),y=mix(a[1],b[1],t),z=mix(a[2],b[2],t);this.tube([x,y,z],[x,y+h,z],.03,col,1,4);}
    for(let q=1;q<=bars;q++)this.tube([a[0],a[1]+h*q/bars,a[2]],[b[0],b[1]+h*q/bars,b[2]],.022,col,1,3);}}
  windows(x0,x1,y,z,n,w=.55,h=.6,axis='x',s=1,k=4){for(let i=0;i<n;i++){const t=n>1?i/(n-1):.5;if(axis=='x'){const x=mix(x0,x1,t);this.box(x,y,z+s*.02,w+.16,h+.16,.06,'#30363a',1);this.box(x,y+.08,z+s*.05,w,h,.06,'#0b0f12',k);}else{const q=mix(x0,x1,t);this.box(z+s*.02,y,q,.06,h+.16,w+.16,'#30363a',1);this.box(z+s*.05,y+.08,q,.06,h,w,'#0b0f12',k);}}}
  ports(x0,x1,y,z,n,s){if(this.lod)return;for(let i=0;i<n;i++){const x=mix(x0,x1,n>1?i/(n-1):.5),zz=typeof z=='function'?z(x,y):z;const g=new THREE.CylinderGeometry(.24,.24,.12,10);this.geo(g,'#0a0d10',4,this.T(x,y,zz*s,Math.PI/2));const t=new THREE.TorusGeometry(.26,.045,5,12);this.geo(t,'#50565a',1,this.T(x,y,zz*s+s*.05));}}
  boat(x,y,z,l,col='#8b9093'){const w=l*.29,g=new THREE.SphereGeometry(1,14,8,0,Math.PI*2,Math.PI/2,Math.PI/2);this.geo(g,col,5,this.T(x,y+w*.55,z,0,0,0,l/2,w*.55,w/2));this.geo(new THREE.SphereGeometry(1,14,6,0,Math.PI*2,0,Math.PI/2),'#6d6a5c',5,this.T(x,y+w*.55,z,0,0,0,l/2*.98,w*.22,w/2*.98));}
  davits(x,y,z,l,s,col){if(this.lod)return;for(const e of[-1,1]){const X=x+e*l*.36;this.tube([X,y-1.2,z-s*.2],[X,y+2.2,z-s*.1],.09,col,1);this.tube([X,y+2.2,z-s*.1],[X,y+2.75,z+s*.6],.08,col,1);this.wire([X,y+2.7,z+s*.55],[X,y+.9,z+s*.3]);}}
  cowl(x,y,z,h,r,col,ry=0){this.cyl(x,y,z,r*.72,r*.72,h,col,1,10);const g=new THREE.SphereGeometry(r,12,8,0,Math.PI*2,0,Math.PI*.62);this.geo(g,col,1,this.T(x+Math.cos(ry)*r*.25,y+h,z-Math.sin(ry)*r*.25,0,ry,-1.35));this.geo(new THREE.CircleGeometry(r*.9,12),'#1a1412',3,this.T(x+Math.cos(ry)*r*.62,y+h+.02,z-Math.sin(ry)*r*.62,0,ry+Math.PI/2));}
  gun(x,y,z,cal,ang=.06,ry=0,shield=true,col='#7d858a'){const M=this.T(x,y,z,0,ry,0),L=cal*45;const sub=new B();
    sub.cyl(0,0,0,cal*9,cal*7,cal*9,col,1,14);sub.box(-cal*2,cal*8,0,cal*16,cal*5,cal*5,col,1);
    sub.geo(new THREE.CylinderGeometry(cal*.72,cal*1.25,L*.95,12),col,1,sub.T(Math.cos(ang)*L*.5,cal*11+Math.sin(ang)*L*.5,0,0,0,-Math.PI/2+ang));sub.geo(new THREE.CylinderGeometry(cal*1.7,cal*1.9,L*.3,12),col,1,sub.T(Math.cos(ang)*L*.16,cal*11+Math.sin(ang)*L*.16,0,0,0,-Math.PI/2+ang));
    if(shield){sub.geo(new THREE.BoxGeometry(.05,cal*17,cal*21),col,1,sub.T(cal*7,cal*13,0,0,0,.22));for(const s of[-1,1])sub.geo(new THREE.BoxGeometry(cal*17,cal*16,.05),col,1,sub.T(-cal*1.5,cal*12.5,s*cal*10.4,0,0,.0));sub.geo(new THREE.BoxGeometry(cal*14,.05,cal*21),col,1,sub.T(-cal*2,cal*21,0));}
    this.merge(sub,M);}
  oerlikon(x,y,z,ry=0,col='#5d6468'){this.cyl(x,y,z,.35,.2,1,col,1,8);const c=Math.cos(ry),s=-Math.sin(ry);this.tube([x-c*.6,y+1.2,z-s*.6],[x+c*1.7,y+1.75,z+s*1.7],.06,'#22262a',3);this.box(x+c*.3,y+.9,z+s*.3,.05,1.1,1.1,col,1,ry);}
  merge(b,M){const v=new THREE.Vector3(),nm=new THREE.Matrix3().getNormalMatrix(M);for(let i=0;i<b.p.length;i+=3){v.set(b.p[i],b.p[i+1],b.p[i+2]).applyMatrix4(M);this.p.push(v.x,v.y,v.z);v.set(b.n[i],b.n[i+1],b.n[i+2]).applyMatrix3(nm).normalize();this.n.push(v.x,v.y,v.z);this.c.push(b.c[i],b.c[i+1],b.c[i+2]);}for(const k of b.k)this.k.push(k);}
  // casco: curvas de forma en flotación y cubierta
  hull(o){const{L,W,D,draft,top,col,deckCol='#5b5348',bul=1.05}=o;const S=[];const n=this.lod?44:110;for(let i=0;i<=n;i++){let s=i/n;S.push(s);}for(const b of o.breaks||[]){S.push(b-1e-4,b+1e-4);}S.sort((a,b)=>a-b);
    const {bowStart=.74,sternEnd=.24,rake=4,over=4,flare=0,bowP=1.9}=o;
    const half=(s,y)=>{const u=ss(-draft*.2,o.deckRef,y);let wl=1,dk=1;if(s>bowStart){const q=(s-bowStart)/(1-bowStart);wl=1-Math.pow(q,bowP);dk=1-Math.pow(q,bowP+1.3+flare*1.6);}if(s<sternEnd){const q=(sternEnd-s)/sternEnd;wl*=1-Math.pow(q,2.0);dk*=(o.transom?1-.38*Math.pow(q,2.2):Math.sqrt(Math.max(0,1-Math.pow(q,3.6))));}
      let b=mix(wl,dk,Math.pow(u,1+flare));if(y<0)b*=Math.pow(Math.max(0,1-Math.pow(-y/draft,5)),.6);return Math.max(.07/W,b)*W/2;};
    const X=(s,y)=>-L/2+s*L+rake*(y/o.deckRef)*ss(.8,1,s)-over*Math.max(0,y/o.deckRef)*(1-ss(0,.13,s))*(y>0?1:0);
    this.half=half;this.X=X;this.topY=top;this.sOf=x=>(x+L/2)/L;
    const R=22,ys=(s,j)=>{const t=j/R,yt=top(s)+bul*(o.bulF?o.bulF(s):1);return j<6?mix(-draft,0,j/6):mix(0,yt,(j-6)/(R-6));};
    for(const sd of[1,-1]){const pos=[],idx=[];S.forEach((s,i)=>{for(let j=0;j<=R;j++){const y=ys(s,j);pos.push(X(s,y),y,sd*half(s,y));}});const w=R+1;for(let i=0;i<S.length-1;i++)for(let j=0;j<R;j++){const a=i*w+j,b=a+w;sd>0?idx.push(a,b,a+1,a+1,b,b+1):idx.push(a,a+1,b,a+1,b+1,b);}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();this.geo(g,col,0,new THREE.Matrix4());
      // cara interior de la amurada
      const p2=[],i2=[];S.forEach((s,i)=>{const yt=ys(s,R),yd=top(s)-.02;p2.push(X(s,yd),yd,sd*(half(s,yd)-.12),X(s,yt),yt,sd*(half(s,yt)-.12),X(s,yt),yt,sd*half(s,yt));});for(let i=0;i<S.length-1;i++){const a=i*3,b=a+3;for(const k of[0,1])sd>0?i2.push(a+k,a+k+1,b+k,a+k+1,b+k+1,b+k):i2.push(a+k,b+k,a+k+1,a+k+1,b+k,b+k+1);}
      const g2=new THREE.BufferGeometry();g2.setAttribute('position',new THREE.Float32BufferAttribute(p2,3));g2.setIndex(i2);this.geo(g2,o.inCol||col,1,new THREE.Matrix4());}
    const p=[],id=[];S.forEach((s,i)=>{const y=top(s),h=half(s,y)-.05;p.push(X(s,y),y,h,X(s,y),y,-h);});for(let i=0;i<S.length-1;i++){const a=i*2;id.push(a,a+2,a+1,a+1,a+2,a+3);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(id);this.geo(g,deckCol,2,new THREE.Matrix4());
    // popa: tapa
    {const sh=[],ii=[];for(let j=0;j<=R;j++){const y=ys(0,j);sh.push(X(0,y),y,half(0,y),X(0,y),y,-half(0,y));}for(let j=0;j<R;j++){const a=j*2;ii.push(a,a+2,a+1,a+1,a+2,a+3);}const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(sh,3));q.setIndex(ii);this.geo(q,col,0,new THREE.Matrix4());}
  }
  build(mat){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setAttribute('aK',new THREE.Float32BufferAttribute(this.k,1));return g;}
}
export function shipMat(U,o={}){
  const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:0,side:THREE.DoubleSide,envMapIntensity:o.env??1});
  m.onBeforeCompile=s=>{s.uniforms.uEnv=U.uEnv;s.uniforms.uVis=U.uVis;s.uniforms.uRust={value:o.rust??1};s.uniforms.uBoot={value:new THREE.Color(o.boot??'#4a1712')};s.uniforms.uBootY={value:o.bootY??.5};s.uniforms.uCamo={value:o.camo??0};s.uniforms.uSd={value:o.seed??0};s.uniforms.uTopD={value:o.deckRef??5};s.uniforms.uSlots={value:o.slots??0};s.uniforms.uLit={value:o.lit??0};s.uniforms.uPlate={value:o.plate??1};
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aK;varying float vK;varying vec3 vO,vWp,vOn;').replace('#include <begin_vertex>','#include <begin_vertex>\nvK=aK;vO=position;vOn=normal;').replace('#include <project_vertex>',`vWp=(modelMatrix*vec4(transformed,1.)).xyz;vec2 dq=vWp.xz-cameraPosition.xz;vWp.y-=dot(dq,dq)*${CURV.toExponential(6)};vec4 mvPosition=viewMatrix*vec4(vWp,1.);gl_Position=projectionMatrix*mvPosition;`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+NOISE+FOG+`varying float vK;varying vec3 vO,vWp,vOn;uniform float uRust,uBootY,uCamo,uSd,uTopD,uSlots,uLit,uPlate;uniform vec3 uBoot;float gRough=0.,gWet=0.;vec3 gEm=vec3(0.);
float ln(float x,float w){float f=abs(fract(x-.5)-.5),a=fwidth(x);return (1.-smoothstep(w,w+max(a,1e-4),f))*clamp(w/max(a,1e-4)*1.5,0.,1.);}`)
    .replace('#include <color_fragment>',`#include <color_fragment>
{float K=floor(vK+.5);vec3 o=vO;vec2 sd=abs(vOn.z)>abs(vOn.x)?o.xy:o.zy;float up=vOn.y;vec3 c=diffuseColor.rgb;
 float n1=fbm(sd*.35+uSd,4),n2=fbm(sd*vec2(2.2,1.4)+uSd*2.,4);
 if(uCamo>.5&&(K<1.5)&&up<.6){float a=fbm(vec2(o.x*.045,o.y*.09)+3.+uSd,2);float p1=step(.52,a+.10*sin(o.x*.11+o.y*.2)),p2=step(.60,fbm(vec2(o.x*.05,o.y*.05)+19.+uSd,2));c=mix(c,uCamo>1.5?vec3(.115,.15,.17):vec3(.20,.31,.37),p1);c=mix(c,uCamo>1.5?vec3(.05,.065,.08):vec3(.27,.42,.36),p2*(1.-p1));}
 c*=.80+.42*n1;
 if(K<.5){ // casco
  float str=ln(o.y/1.75+.12*sin(o.x*.02),.012),but=ln(o.x/6.2+.5*mod(floor(o.y/1.75),2.),.004);
  c*=1.-.42*uPlate*max(str,but*.8);
  float dent=fbm(vec2(o.x*.9,o.y*.55),3);c*=.93+.14*dent;
  float strk=fbm(vec2(o.x*1.7+uSd,o.y*.10+3.),5),st2=fbm(vec2(o.x*5.,o.y*.22+9.),4);
  float hi=smoothstep(uTopD*1.05,uTopD*.1,o.y);
  float r=smoothstep(.63,.82,strk+.07*(1.-hi)+.05*n2)*(.35+.65*st2)*.9;
  r=max(r,smoothstep(.66,.80,n2)*.5);r=max(r,smoothstep(2.4,.4,o.y)*smoothstep(.44,.72,n2+.1*n1)*.7);
  r=max(r,str*smoothstep(.42,.6,n2)*.9);
  vec3 rc=mix(vec3(.17,.058,.022),vec3(.075,.028,.016),n2);
  c=mix(c,rc,clamp(r*uRust,0.,.92));
  c=mix(c,c*.45+vec3(.012),smoothstep(.55,.75,st2)*.35*uPlate);
  float bt=1.-smoothstep(uBootY-.05,uBootY+.05,o.y);c=mix(c,uBoot*(.55+.7*n2),bt);
  float sl=smoothstep(uBootY+1.5,uBootY,o.y+(n2-.5)*1.2);c=mix(c,vec3(.03,.04,.026),sl*.5);
  gWet=smoothstep(2.6,.2,o.y+(n1-.5)*2.);
  if(uSlots>.5){float yy=o.y-uSlots;float ax=fwidth(o.x)*1.5,ay=fwidth(yy);float w=smoothstep(.10+ay,.10-ay,abs(yy))*smoothstep(.30-ax,.30+ax,abs(fract(o.x*1.3)-.5)*-1.+.5+.12)*step(abs(o.x),27.5);float w2=smoothstep(.07+ay,.07-ay,abs(yy+.36))*smoothstep(.3-ax,.3+ax,.62-abs(fract(o.x*1.3+.5)-.5))*step(abs(o.x+3.),16.);c=mix(c,vec3(.004),max(w,w2)*.93);}
 }else if(K<1.5){float st=fbm(vec2(sd.x*2.3+uSd,sd.y*.35),4);float r=smoothstep(.60,.78,st+.06*n2)*.55;c=mix(c,vec3(.15,.055,.024),r*uRust);c*=.86+.2*st;if(up>.6)c*=.62;}
 else if(K<2.5){float pl=ln(o.z/.24,.06);c*=(.72+.5*fbm(vec2(o.x*.25,floor(o.z/.24)*3.7),3))*(1.-.45*pl*uPlate);c=mix(c,vec3(.10,.05,.03),smoothstep(.55,.75,n1)*.4*uRust);gWet=.5;}
 else if(K>3.5&&K<4.5){gRough=1.;if(uLit>0.&&h21(floor(o.xy*1.3)+uSd)>.55)gEm=vec3(1.,.55,.2)*uLit;}
 diffuseColor.rgb=c;}`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness;if(vK<2.5)roughnessFactor=mix(.70,.40,gWet);if(gRough>.5)roughnessFactor=.08;if(vK>4.5&&vK<5.5)roughnessFactor=.9;')
    .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gEm;')
    .replace('#include <opaque_fragment>',`#include <opaque_fragment>
{vec3 v=vWp-cameraPosition;float d=length(v);gl_FragColor.rgb=haze(gl_FragColor.rgb,v/d,d);}`).replace('#include <tonemapping_fragment>','').replace('#include <colorspace_fragment>','');};
  m.customProgramCacheKey=()=>'ship';return m;}

// ---- Carguero británico de tres islas (tipo Empire/tramp, ~128 m) ----
export function freighter(U,o={}){const b=new B(o.lod),L=128,W=17,gr=o.up??'#787c7a',hl=o.hull??'#33383b',dk='#5a4b3c',bf='#6f5f45';
  const base=4.2,top=s=>base+1.5*Math.pow(ss(.55,1,s),1.5)+.8*Math.pow(1-ss(0,.3,s),2)+(s>.885?2.5:0)+(s<.125?2.4:0)+(s>.40&&s<.615?2.4:0);
  b.hull({L,W,D:12,draft:8,deckRef:7,top,col:hl,deckCol:dk,breaks:[.885,.125,.40,.615],rake:2.6,over:4.6,bul:1.1,bulF:s=>(s>.40&&s<.615)||s<.125?.12:1,inCol:'#6b6a62'});
  const X=s=>-L/2+s*L,Y=s=>top(s);
  // escotillas, cabrias y mástiles
  for(const [s,l] of[[.80,10],[.68,10],[.335,9.5],[.215,9.5]]){const x=X(s),y=Y(s);b.box(x,y,0,l,1.15,6.6,'#4c4a45',1);b.box(x,y+1.15,0,l+.1,.28,6.7,'#4a4a3c',5);for(let i=-3;i<=3;i++)b.box(x+i*l/7.5,y+1.4,0,.16,.1,6.8,'#2c2c28',3);}
  const mast=(s,h,booms)=>{const x=X(s),y=Y(s);b.box(x,y,0,3.2,2.3,6,gr,1);b.cyl(x,y,0,.42,.2,h,bf,1,12);b.box(x,y+h*.62,0,.25,.25,5.2,bf,1);b.cyl(x,y+h*.60,0,.75,.75,.12,bf,1,10);
    for(const [dx,dz,a] of booms){const e=[x+dx*12.5,y+2.3+Math.abs(dx)*a,dz*3.1];b.tube([x+dx*.8,y+2.6,dz*2.1],e,.17,bf,1,8,.1);b.wire(e,[x,y+h*.62,dz*2.2]);b.wire([x+dx*7,y+2.5+a*.55,dz*2.6],[x,y+h*.8,0]);}
    for(const z of[-1,1])for(const d of[-2.2,-.8,.8,2.2])b.wire([x+d,y+.6,z*(W/2-.6)],[x+d*.05,y+h*.84,0]);
    for(const z of[-1.6,1.6])for(const e of[-1,1]){b.cyl(x+e*2.6,y,z*1.5,.3,.3,1,'#2b2d2e',3,8);b.box(x+e*2.6,y+.2,z*1.5,1.1,.9,1.3,'#33373a',3);}
    return [x,y+h,0];};
  const m1=mast(.742,20,[[1,1,5],[1,-1,3.2],[-1,1,4],[-1,-1,6]]),m2=mast(.275,19,[[1,1,4.5],[1,-1,6],[-1,1,3.4],[-1,-1,5]]);
  // puente
  const by=Y(.5),bx=X(.555);
  b.house(bx,by,0,11,2.5,14.4,gr,1);b.house(bx+.3,by+2.5,0,9.6,2.5,12.4,gr,1.2,1,2.2);b.house(bx+.6,by+5,0,7.6,2.5,9.6,'#80807a',1,1,2.4);b.house(bx+.9,by+7.5,0,5,2.35,7.2,'#6b5a42',.6,5,1.8);
  b.box(bx+1.2,by+7.42,0,5.6,.14,W+.4,'#6d655a',2);for(const s of[-1,1]){b.box(bx+3.95,by+7.5,s*6,.1,1.15,5.2,'#7b7f7d',1);b.box(bx+1.2,by+7.5,s*8.55,5.6,1.15,.1,'#7b7f7d',1);b.tube([bx+2.5,by,s*8],[bx+2.5,by+7.4,s*8],.1,gr,1);b.tube([bx-1,by,s*8],[bx-1,by+7.4,s*8],.1,gr,1);}
  b.box(bx+.9,by+9.85,0,6,.12,8.2,'#5b5a52',1);b.rail([[bx-2,by+9.95,-4],[bx+3.8,by+9.95,-4],[bx+3.8,by+9.95,4],[bx-2,by+9.95,4]]);b.box(bx+3.9,by+9.95,0,.06,1.1,8,'#5c5b50',5);b.cyl(bx+2.6,by+9.95,0,.22,.22,1.2,'#7a6a40',3,8);
  b.windows(-2.7,2.7,by+8.35,bx+3.4,7,.62,.75,'z',1);for(const s of[-1,1]){b.windows(bx-.8,bx+1.8,by+8.35,s*3.6,3,.6,.7,'x',s);b.windows(bx-3.4,bx+2,by+6,s*4.8,6,.45,.55,'x',s);b.windows(bx-3.6,bx+2.6,by+3.4,s*6.2,7,.4,.5,'x',s);b.ports(bx-4.5,bx+4,by+1.4,7.2,7,s);}b.windows(-2.6,2.6,by+6,bx+4.42,5,.45,.55,'z',1);b.windows(-3.8,3.8,by+3.4,bx+5.12,6,.42,.5,'z',1);
  for(const y of[2.5,5])b.box(bx,by+y-.05,0,11.5,.12,y>3?13:15.6,'#5e5850',2);
  for(const s of[-1,1]){b.rail([[bx-5.6,by+2.55,s*7.7],[bx+5.6,by+2.55,s*7.7]]);b.rail([[bx-5.6,by+5.05,s*6.4],[bx+3.4,by+5.05,s*6.4]]);}
  // guardacalor y chimenea
  const cx=X(.452);b.house(cx,by,0,13,2.5,11.5,gr,.6);b.house(cx+.4,by+2.5,0,8.5,1.5,6.6,gr,.6);b.cyl(cx+1.6,by+3.9,0,1.75,1.66,9.8,o.fun??'#2b2a28',1,28,1.12,1,.035);b.cyl(cx+1.42,by+12.8,0,1.86,1.86,.35,'#151413',3,28,1.12,1,.035);if(o.band)b.cyl(cx+1.5,by+9.7,0,1.76,1.76,1.6,o.band,1,28,1.12,1,.035);b.tube([cx+3.7,by+4,0],[cx+3.4,by+13.4,0],.13,'#5a4a36',3);
  for(const a of[.6,2.4,3.9,5.6])b.wire([cx+1.4+Math.cos(a)*1.8,by+11.6,Math.sin(a)*1.7],[cx+1.4+Math.cos(a)*6,by+2.6,Math.sin(a)*5.4]);
  for(const [dx,z] of[[4.8,3.6],[4.8,-3.6],[-2.6,3.8],[-2.6,-3.8]])b.cowl(cx+dx,by+2.5,z,3.1,.72,'#74776f',Math.sign(dx)*.2);b.box(cx-3.4,by+2.5,0,4.2,1.1,3.4,'#5f625d',1);
  for(const s of[-1,1]){b.ports(cx-5.6,cx+5.6,by+1.4,5.75,8,s);for(const e of[-3.4,4.4]){b.boat(cx+e,by+3.4,s*7.3,7.6);b.davits(cx+e,by+3.4,s*7.3,7.6,s,'#686c69');}b.rail([[cx-6.4,by+.1,s*8.2],[cx+6.6,by+.1,s*8.2]]);b.box(cx+.5,by+2.42,s*6.8,13.5,.12,2.6,'#5e5850',2);b.oerlikon(bx-3,by+7.5,s*6.6,s*-1.2);b.box(bx-3,by+7.4,s*6.7,3,.12,3,'#5e5850',2);b.cyl(bx-3,by+7.5,s*6.7,1.5,1.5,1,'#6d6f69',1,14);}
  // balsas salvavidas en rampas
  for(const [s,z] of[[.70,1],[.70,-1],[.30,1],[.30,-1]]){const x=X(s),y=Y(s);b.box(x,y+2.6,z*(W/2-.5),3.4,1.1,.5,'#6c5433',5,0,0,z*.35);b.tube([x-1.2,y,z*(W/2-1.4)],[x-1.2,y+4.4,z*(W/2-.2)],.1,'#4d4f4c',1);b.tube([x+1.2,y,z*(W/2-1.4)],[x+1.2,y+4.4,z*(W/2-.2)],.1,'#4d4f4c',1);}
  // popa: caseta, cañón de 4 pulgadas
  const sy=Y(.06),sx=X(.055);b.house(sx+2.5,sy,0,6.5,2.4,8,gr,.8);b.cyl(sx+1,sy+2.4,0,3,3,.18,'#5c5850',2,20);b.gun(sx+1,sy+2.55,0,.102,.12,Math.PI-.12);b.rail([[sx-3.8,sy+.1,3.6],[sx-6.6,sy+.1,2.2],[sx-7.6,sy+.1,0],[sx-6.6,sy+.1,-2.2],[sx-3.8,sy+.1,-3.6]]);b.tube([sx-7.4,sy,0],[sx-8.4,sy+4,0],.05,'#77777a',1);
  if(o.flag!==false){const g=new THREE.PlaneGeometry(1.9,1.1,8,2);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(p.getX(i)*4)*.14);b.geo(g,'#6e1512',5,b.T(sx-9.2,sy+3.3,0,0,.15));}
  // proa: molinete, anclas
  const fy=Y(.93),fx=X(.93);b.box(fx,fy,0,2,1.3,4.4,'#2e3032',3);for(const z of[-1.6,1.6])b.cyl(fx,fy,z,.6,.6,1.4,'#26282a',3,12);b.rail([[X(.89),Y(.89)+1.1,b.half(.89,7)-.3],[X(.9),Y(.9)+1.1,b.half(.9,7)-.3]]);b.tube([X(.985),Y(.985),0],[X(.99)+1,Y(.985)+4.5,0],.07,'#77777a',1);
  for(const s of[-1,1]){const S=.955,y=5.4;const g=new THREE.TorusGeometry(.42,.12,6,14);b.geo(g,'#1a1a1a',3,b.T(b.X(S,y),y,s*(b.half(S,y)+.06),0,s*.28));b.tube([b.X(S,y),y-.1,s*(b.half(S,y)+.12)],[b.X(S,y)-.1,y-1.9,s*(b.half(S,y-1.8)+.22)],.13,'#1e1b19',3);b.box(b.X(S,y)-.1,y-2.2,s*(b.half(S,y-1.9)+.28),1.7,.4,.26,'#1e1b19',3);}
  b.wire(m1,m2);b.wire([m1[0],m1[1]-1,.4],[m2[0],m2[1]-1,.4]);b.wire(m1,[X(.98),Y(.98)+1.5,0]);b.wire(m2,[X(.03),Y(.03)+3,0]);
  // carga en cubierta: cajones y camiones con lona
  if(o.cargo!==false)for(const [s,z,l,h] of[[.80,0,8,2.4],[.335,0,6.5,2.9]]){b.box(X(s),Y(s)+1.45,z,l,h,2.6,'#5e5232',5);b.box(X(s)-.3,Y(s)+1.45,z+3-.6,l*.6,h*.6,1.6,'#4e4a30',5);}
  return{geo:b.build(),mat:x=>shipMat(U,{...{rust:o.rust??1,seed:o.seed??1,deckRef:6,bootY:.35,...o},...x}),info:{L,W,funnel:new THREE.Vector3(cx+1.3,by+13.4,0),name:'freighter'}};}

// ---- Petrolero (~142 m) ----
export function tanker(U,o={}){const b=new B(o.lod),L=142,W=18.5,gr='#70757a',hl=o.hull??'#2c3034';
  const top=s=>2.9+1.7*Math.pow(ss(.6,1,s),1.5)+.6*Math.pow(1-ss(0,.3,s),2)+(s>.90?2.5:0)+(s<.225?2.5:0)+(s>.53&&s<.625?2.4:0);
  b.hull({L,W,draft:9,deckRef:6,top,col:hl,deckCol:'#4a2f28',breaks:[.90,.225,.53,.625],rake:3,over:4,bul:1.1,bulF:s=>s>.90?1:.06,inCol:'#54575a'});
  const X=s=>-L/2+s*L,Y=top;
  const bx=X(.578),by=Y(.578);b.house(bx,by,0,12,2.5,16,gr,1);b.house(bx+.2,by+2.5,0,10.5,2.5,13,gr,1.2,1,2);b.house(bx+.6,by+5,0,7.8,2.5,10,gr,1,1,2.2);b.house(bx+1,by+7.5,0,5,2.4,7.6,gr,.6,1,1.8);b.box(bx+1.2,by+7.42,0,5.6,.14,W+1,'#54504a',2);
  for(const s of[-1,1]){b.box(bx+4,by+7.5,s*6.5,.1,1.15,5.6,gr,1);b.box(bx+1.2,by+7.5,s*9.2,5.6,1.15,.1,gr,1);b.windows(bx-3.6,bx+2,by+6,s*5,6,.45,.55,'x',s);b.windows(bx-4,bx+3,by+3.4,s*6.5,7,.42,.5,'x',s);b.windows(bx-.6,bx+2,by+8.35,s*3.8,3,.6,.7,'x',s);b.ports(bx-4.6,bx+4.6,by+1.4,8,7,s);b.boat(bx-1.5,by+3.6,s*8.2,7.4);b.davits(bx-1.5,by+3.6,s*8.2,7.4,s,gr);b.rail([[bx-6,by+2.55,s*8],[bx+6,by+2.55,s*8]]);b.oerlikon(bx-1,by+7.5,s*7.8,-s);}
  b.windows(-2.9,2.9,by+8.35,bx+3.5,7,.62,.75,'z',1);b.windows(-3,3,by+6,bx+4.52,5,.45,.55,'z',1);b.box(bx+1,by+9.9,0,6,.12,8.4,'#54504a',1);b.rail([[bx-2,by+10,-4],[bx+3.9,by+10,-4],[bx+3.9,by+10,4],[bx-2,by+10,4]]);
  const mast=(x,y,h)=>{b.cyl(x,y,0,.38,.18,h,'#5c5a50',1,10);b.box(x,y+h*.7,0,.2,.2,4.6,'#5c5a50',1);for(const z of[-1,1])for(const d of[-1.6,1.6])b.wire([x+d,y+.3,z*(W/2-.8)],[x,y+h*.85,0]);for(const d of[-1,1]){b.tube([x+d*.6,y+1,0],[x+d*9,y+4.4,2],.14,'#5c5a50',1,8);b.wire([x+d*9,y+4.4,2],[x,y+h*.7,0]);}return[x,y+h,0]};
  const m1=mast(X(.765),Y(.765),19),m2=mast(X(.39),Y(.39),17);b.wire(m1,m2);b.wire(m1,[X(.985),Y(.985)+1.5,0]);b.wire(m2,[X(.16),Y(.16)+14,0]);
  // pasarela y tuberías
  const seg=(a,c)=>{for(const z of[-.8,.8])b.rail([[X(a),7.2,z],[X(c),7.2,z]],1.05,'#7a7f82',2.6,2);b.box((X(a)+X(c))/2,7.1,0,X(c)-X(a),.12,1.7,'#55504a',2);for(let x=X(a);x<X(c);x+=5.2)b.tube([x,3,0],[x,7.1,0],.13,gr,1);};seg(.225,.53);seg(.625,.90);
  for(const z of[-3.2,-2.5,2.6,3.4,4.1])b.tube([X(.235),3.75,z],[X(.88),4,z],.2,'#4b3a34',3,8);
  for(let s=.26;s<.88;s+=.044){if(s>.51&&s<.64)continue;for(const z of[-5.6,5.6]){b.cyl(X(s),Y(s),z,.85,.85,.95,'#5b4038',1,12);b.cyl(X(s)+1.8,Y(s),z*.7,.13,.13,2.4,'#7a7f82',1,6);}}
  // popa con máquinas
  const cx=X(.115),cy=Y(.115);b.house(cx,cy,0,25,2.5,14.6,gr,1.2);b.house(cx+.6,cy+2.5,0,18,2.4,10.4,gr,1);b.house(cx+1,cy+4.9,0,8,1.3,6.4,gr,.6);b.cyl(cx+1.8,cy+6,0,1.9,1.8,8.2,o.fun??'#25272a',1,28,1.2,1,.04);b.cyl(cx+1.6,cy+13.6,0,2,2,.35,'#121212',3,28,1.2,1,.04);if(o.band)b.cyl(cx+1.75,cy+10.8,0,1.92,1.92,1.5,o.band,1,28,1.2,1,.04);
  for(const s of[-1,1]){b.ports(cx-11,cx+11,cy+1.4,7.3,14,s);b.windows(cx-7,cx+8,cy+3.4,s*5.2,9,.42,.5,'x',s);for(const e of[-4.4,5]){b.boat(cx+e,cy+3.6,s*7.6,7.4);b.davits(cx+e,cy+3.6,s*7.6,7.4,s,gr);}b.rail([[cx-12,cy+2.55,s*7.2],[cx+12,cy+2.55,s*7.2]]);b.cowl(cx+7.4,cy+4.9,s*3.6,2.4,.7,gr);b.cowl(cx-4.4,cy+4.9,s*3.6,2.4,.7,gr,Math.PI);}
  b.cyl(cx-9,cy+2.5,0,3,3,.18,'#54504a',2,20);b.gun(cx-9,cy+2.65,0,.102,.1,Math.PI);
  const fx=X(.945),fy=Y(.945);b.box(fx,fy,0,2,1.3,4.4,'#2e3032',3);b.oerlikon(X(.915),fy,0,.1);
  return{geo:b.build(),mat:x=>shipMat(U,{...{rust:.8,seed:o.seed??4,deckRef:5,bootY:.3,...o},...x}),info:{L,W,funnel:new THREE.Vector3(cx+1.4,cy+14.4,0)}};}

// ---- Destructor de escolta británico clase V/W (~95 m) ----
export function destroyer(U,o={}){const b=new B(o.lod),L=95,W=9.2,g=o.g??'#b9c0be',gd=o.g?'#666f73':'#8d9799';
  const top=s=>2.9+1.7*Math.pow(ss(.5,1,s),1.6)+(s>.655?2.35:0);
  b.hull({L,W,draft:3.2,deckRef:5.6,top,col:g,deckCol:'#3d4448',breaks:[.655],rake:2.4,over:1.2,flare:.55,bowStart:.52,sternEnd:.36,bowP:1.55,transom:true,bul:.95,bulF:s=>s>.9?.75:.05});
  const X=s=>-L/2+s*L,Y=top;
  // cañones A y B (superpuestos), X e Y
  const ay=Y(.855);b.gun(X(.855),ay,0,.102,.10,.05);const bf=X(.755),dy=Y(.755);b.house(bf-.5,dy,0,8,2.3,5.6,g,.8,1,2.2);b.gun(bf+1.2,dy+2.35,0,.102,.12,-.04);b.box(bf-.3,dy+2.28,0,8.6,.12,6.2,'#3d4448',2);
  // rompeolas
  for(const s of[-1,1])b.box(X(.81),dy+.1,s*1.8,.08,.9,4,gd,1,s*.5);
  // puente
  const px=X(.685),py=Y(.685);b.house(px,py,0,7.4,2.4,7.2,g,.8,1,1.6);b.house(px+.2,py+2.4,0,6.4,2.3,6.4,g,.8,1,2.2);b.house(px+.3,py+4.7,0,5.4,2.2,5.6,g,.8,1,2.2);b.box(px+.1,py+6.85,0,5.4,.12,8.6,'#3d4448',2);
  for(const s of[-1,1]){b.box(px+.3,py+6.95,s*4.2,4.4,1.15,.08,g,1);b.box(px+2.5,py+6.95,s*3.4,.08,1.15,1.8,g,1);b.windows(px-1.6,px+1.6,py+5.5,s*2.8,4,.5,.55,'x',s);b.ports(px-2.6,px+2.2,py+3.6,3.2,5,s);b.ports(px-3,px+2.5,py+1.3,3.6,5,s);b.cyl(px+1.4,py+7,s*3.5,.35,.35,1.1,gd,1,10);b.oerlikon(px-1.6,py+7,s*3.6,-s*1.1);}
  b.house(px+1.1,py+6.95,0,3.6,1.25,4.8,g,.5,1,1.8);b.windows(-1.9,1.9,py+5.5,px+3.02,6,.5,.55,'z',1);b.cyl(px+.4,py+8,0,.5,.5,1.1,gd,1,12);b.box(px+.4,py+9,0,.5,.5,2.6,gd,1);
  // radar tipo 271 (linterna)
  if(o.radar!==false){b.cyl(px-2.4,py+6.9,0,.9,.9,1.6,gd,1,14);b.cyl(px-2.4,py+8.5,0,.78,.78,1.7,'#5d6b70',4,14);for(let i=0;i<7;i++){const a=i/7*6.283;b.box(px-2.4+Math.cos(a)*.8,py+8.5,Math.sin(a)*.8,.08,1.7,.08,gd,1);}b.cyl(px-2.4,py+10.2,0,.85,.2,.4,gd,1,14);}
  // mástil trípode
  const mx=X(.615),my=Y(.615);const mt=[mx-.4,my+22,0];b.tube([mx,my,0],mt,.24,'#6d7678',1,10,.1);for(const s of[-1,1])b.tube([mx-3,my,s*2],[mx-.3,my+13,0],.13,'#6d7678',1,8);b.box(mx-.3,my+16,0,.16,.16,6.4,'#6d7678',1);b.cyl(mx-.2,my+12.6,0,.75,.75,1.2,g,1,12);for(const s of[-1,1]){b.wire([mx-.3,my+16.1,s*3],[mx-2,my+2,s*3.6]);b.wire([mx-.3,my+16,s*2],[mx-4,my+1,s*3.8]);b.wire([mx,my+14,0],[mx+1,my+.5,s*4.2]);}if(o.radar!==false)for(const y of[0,.55,1.1]){const t=new THREE.TorusGeometry(.62,.03,5,16);b.geo(t,'#6d7678',3,b.T(mt[0],mt[1]-.2+y,0,Math.PI/2));}if(o.radar!==false)for(let i=0;i<4;i++){const a=i*1.571;b.tube([mt[0]+Math.cos(a)*.62,mt[1]-.2,Math.sin(a)*.62],[mt[0]+Math.cos(a)*.62,mt[1]+.9,Math.sin(a)*.62],.03,'#6d7678',3,4);}
  // chimeneas: proa fina y alta, popa ancha
  const f1=X(.575),fy=Y(.575);b.box(f1,fy,0,6,1.6,4.2,g,1);b.cyl(f1+.6,fy+1.5,0,.82,.78,9.2,g,1,22,1.2,1,.04);b.cyl(f1+.3,fy+10.4,0,.9,.9,.5,'#17191a',3,22,1.2,1,.04);const f2=X(.49);b.box(f2,fy,0,8,1.6,4.4,g,1);b.cyl(f2+.4,fy+1.5,0,1.35,1.28,6.6,g,1,24,1.45,1,.04);b.cyl(f2+.2,fy+7.8,0,1.4,1.4,.5,'#17191a',3,24,1.45,1,.04);
  for(const x of[f1-3.2,f2-4.6,f2+3.6])for(const s of[-1,1])b.cowl(x,fy,s*1.9,2.4,.5,g);
  for(const s of[-1,1]){b.boat(X(.53),fy+1.4,s*3.9,6.4,'#8b9493');b.davits(X(.53),fy+1.4,s*3.9,6.4,s,gd);for(let i=0;i<4;i++)b.box(X(.445)-i*1.9,Y(.4),s*3.9,1.5,.9,.5,'#7a5f3a',5);}
  // plataforma AA y tubos lanzatorpedos
  b.cyl(X(.40),Y(.4),0,1.7,1.7,2.1,g,1,16);b.cyl(X(.40),Y(.4)+2.1,0,2.4,2.4,1,g,1,18);b.gun(X(.40),Y(.4)+2.3,0,.04,.7,1.9,false,'#4b5154');
  for(const z of[-1,0,1])b.tube([X(.335)-3.6,Y(.33)+1.5,z*.62],[X(.335)+3.6,Y(.33)+1.5,z*.62],.29,'#6d7678',1,12);b.cyl(X(.335),Y(.33),0,1,1,1.2,gd,1,14);
  const ax=X(.255),ayy=Y(.25);b.house(ax,ayy,0,9.4,2.3,4.6,g,.6);b.gun(ax-1.4,ayy+2.35,0,.102,.12,Math.PI);b.tube([ax+3,ayy+2.3,0],[ax+3,ayy+11,0],.13,'#6d7678',1,8,.07);b.wire([ax+3,ayy+10.8,0],mt);b.wire([ax+3,ayy+10.2,.5],[mt[0],mt[1]-1.5,.6]);
  // cargas de profundidad: raíles y lanzadores
  const dcx=X(.07),dcy=Y(.07);for(const s of[-1,1]){for(let i=0;i<6;i++){b.geo(new THREE.CylinderGeometry(.23,.23,.75,12),'#33383a',3,b.T(dcx-3+i*.62,dcy+.85-i*-.03,s*1.7,Math.PI/2));}for(const e of[-.42,.42]){b.tube([dcx-4.2,dcy+.5,s*1.7+e],[dcx+2,dcy+.75,s*1.7+e],.05,gd,1);b.tube([dcx-4.2,dcy+1.25,s*1.7+e],[dcx+2,dcy+1.4,s*1.7+e],.05,gd,1);}for(const q of[.13,.17]){b.cyl(X(q),dcy,s*3.2,.25,.25,.9,gd,1,10);b.geo(new THREE.CylinderGeometry(.23,.23,.75,12),'#33383a',3,b.T(X(q),dcy+1.4,s*3.45,Math.PI/2+s*.7));}}
  for(const s of[-1,1]){const pts=[];for(const q of[.05,.15,.25,.35,.45,.55,.65])pts.push([X(q),Y(q),s*(b.half(q,Y(q))-.15)]);b.rail(pts,1,'#98a1a2',2.4,2);const p2=[];for(const q of[.66,.74,.82,.89])p2.push([b.X(q,Y(q)),Y(q),s*(b.half(q,Y(q))-.15)]);b.rail(p2,1,'#98a1a2',2.2,2);}
  b.tube([b.X(.99,Y(.99)),Y(.99),0],[b.X(1,Y(1))+.2,Y(.99)+2.8,0],.05,gd,1);b.wire([b.X(1,Y(1)),Y(.99)+2.7,0],mt);
  for(const s of[-1,1]){b.tube([b.X(.935,5),5.1,s*(b.half(.935,5)+.1)],[b.X(.93,3.6),3.7,s*(b.half(.93,3.6)+.16)],.12,'#1f2223',3);b.box(b.X(.93,3.6),3.4,s*(b.half(.93,3.4)+.16),1.2,.3,.2,'#1f2223',3);}
  // gallardete pintado con una "ola" de número genérico omitida; White Ensign pequeño
  const fl=new THREE.PlaneGeometry(1.8,1.05,6,1);b.geo(fl,'#b9b6ae',5,b.T(mt[0]-1.4,mt[1]-3.4,.1,0,.3));
  return{geo:b.build(),mat:x=>shipMat(U,{...{rust:.38,camo:o.camo??1,boot:'#23282a',bootY:.35,seed:o.seed??7,deckRef:5,plate:.75},...x}),info:{L,W,funnel:new THREE.Vector3(f1+.2,fy+11.4,0),funnel2:new THREE.Vector3(f2,fy+8.6,0)}};}

// ---- U-Boot tipo VII C (67 m) ----
export function uboat(U,o={}){const b=new B(o.lod),L=67,W=5.4,g='#5f6869',gd='#33393b';
  const top=s=>1.55+1.0*Math.pow(ss(.55,1,s),1.8)-.55*Math.pow(1-ss(0,.4,s),1.6);
  b.hull({L,W,draft:4.6,deckRef:2.6,top,col:g,deckCol:'#2a2521',rake:3.2,over:.2,bowStart:.42,sternEnd:.46,bowP:1.7,bul:.02});
  // tanques de lastre laterales
  for(const s of[-1,1]){const q=new THREE.SphereGeometry(1,40,16);b.geo(q,g,0,b.T(.5,-1.25,s*1.95,0,0,0,21,1.75,1.15));}
  const X=s=>-L/2+s*L,ty=top(.56),tx=3.2;
  // torre
  const sh=new THREE.Shape();const pt=[[3.1,0],[2.9,.75],[2.2,1.12],[.6,1.28],[-1.4,1.25],[-2.4,1.1]];sh.moveTo(3.15,0);sh.bezierCurveTo(3.1,.8,2.2,1.25,.6,1.3);sh.lineTo(-1.9,1.25);sh.quadraticCurveTo(-2.6,1.2,-2.7,.7);sh.lineTo(-2.7,-.7);sh.quadraticCurveTo(-2.6,-1.2,-1.9,-1.25);sh.lineTo(.6,-1.3);sh.bezierCurveTo(2.2,-1.25,3.1,-.8,3.15,0);
  const eg=new THREE.ExtrudeGeometry(sh,{depth:2.9,bevelEnabled:false,curveSegments:14});eg.rotateX(Math.PI/2);eg.translate(0,2.9,0);b.geo(eg,g,1,b.T(tx,ty,0));
  const rim=new THREE.ExtrudeGeometry(sh,{depth:.12,bevelEnabled:true,bevelSize:.1,bevelThickness:.05,bevelSegments:2,curveSegments:14});rim.rotateX(Math.PI/2);b.geo(rim,gd,1,b.T(tx,ty+2.9,0,0,0,0,1.02,1,1.04));const spl=new THREE.ExtrudeGeometry(sh,{depth:.06,bevelEnabled:true,bevelSize:.16,bevelThickness:.04,bevelSegments:1,curveSegments:14});spl.rotateX(Math.PI/2);b.geo(spl,gd,1,b.T(tx,ty+1.7,0,0,0,0,1.02,1,1.05));
  b.box(tx+.2,ty+2.95,0,4.4,.02,2.1,'#17191a',2);
  // detalle de la torre: rompeaguas, escala, pasamanos, habitáculo de la aguja, salvavidas, vigías
  b.geo(new THREE.SphereGeometry(.62,16,10,0,6.283,0,1.571),g,1,b.T(tx+3.5,ty-.02,0,0,0,0,1.25,1.5,1));for(const s of[-1,1]){for(const y of[.55,1.15])b.tube([tx+1.9,ty+y,s*1.32],[tx-1.9,ty+y,s*1.36],.022,gd,3,5);for(let i=0;i<8;i++)b.tube([tx-1.35,ty+.3+i*.32,s*1.38],[tx-1.0,ty+.3+i*.32,s*1.38],.018,gd,3,4);const t=new THREE.TorusGeometry(.33,.085,8,18,5);b.geo(t,'#6b2a20',5,b.T(tx-2.0,ty+2.35,s*1.33));b.cyl(tx+1.45,ty+2.05,s*1.33,.1,.1,.26,'#30201c',4,10);b.box(tx+1.45,ty+1.98,s*1.33,.3,.07,.26,gd,1);}
  const man=(x,z,ry,cap)=>{const y=ty+2.32;b.cyl(x,y,z,.24,.2,.95,'#23282a',5,10);b.sph(x,y+.98,z,.25,'#23282a',5,.85,.7,1.05);b.sph(x,y+1.26,z,.125,'#8a6a52',5);b.cyl(x,y+1.32,z,.145,.155,.09,cap,5,12);const c=Math.cos(ry),q=-Math.sin(ry);b.box(x+c*.1,y+1.3,z+q*.1,.2,.02,.22,'#0d0e0f',5,ry);b.tube([x-q*.24,y+.92,z+c*.24],[x+c*.26-q*.1,y+1.2,z+q*.26+c*.1],.06,'#23282a',5,6);b.tube([x+q*.24,y+.92,z-c*.24],[x+c*.26+q*.1,y+1.2,z+q*.26-c*.1],.06,'#23282a',5,6);b.tube([x+c*.14,y+1.25,z+q*.14],[x+c*.34,y+1.25,z+q*.34],.055,'#0b0c0d',3,8);};
  man(tx+2.25,-.35,.15,'#c9c6ba');man(tx+.6,.92,-1.3,'#1a1e20');man(tx-1.5,-.82,2.2,'#1a1e20');
  // jardín de invierno + 2 cm Flak
  b.cyl(tx-4.3,ty+1.9,0,1.75,1.75,.12,'#2a2521',2,24);b.cyl(tx-4.3,ty,0,.55,.7,1.95,g,1,12);const rp=[];for(let i=0;i<=12;i++){const a=.72+i/12*4.84;rp.push([tx-4.3+Math.cos(a)*1.75,ty+2,Math.sin(a)*1.7]);}b.rail(rp,1.05,'#4d5557',2,3);b.cyl(tx-4.5,ty+2,0,.3,.18,.9,gd,1,10);b.tube([tx-3.9,ty+3,0],[tx-6.2,ty+3.7,0],.06,'#1b1e20',3);b.box(tx-4.3,ty+2.8,0,.9,.25,.25,'#1b1e20',3);
  // periscopios, UZO, antena
  b.cyl(tx-.2,ty+2.9,0,.17,.17,.7,gd,1,10);b.cyl(tx-.2,ty+3.6,0,.09,.07,1.9,'#4a5052',1,10);b.cyl(tx+.9,ty+2.9,0,.15,.15,.6,gd,1,10);b.cyl(tx+.9,ty+3.5,0,.06,.045,.9,'#4a5052',1,10);b.cyl(tx+1.7,ty+2.9,0,.09,.09,1,gd,1,8);b.box(tx+1.75,ty+3.85,0,.35,.18,.42,'#17191a',3);const df=new THREE.TorusGeometry(.38,.035,6,20);b.geo(df,gd,3,b.T(tx-1.2,ty+3.7,.7,0,1.2));
  // cañón 8,8 cm
  {const gx=X(.665),gy=top(.665),c='#454c4e';b.cyl(gx,gy,0,.62,.62,.12,gd,1,18);b.cyl(gx,gy+.1,0,.46,.27,.85,c,1,14);b.box(gx-.1,gy+.9,0,.7,.5,.62,c,1,0,.05);b.tube([gx-.75,gy+1.2,0],[gx+.9,gy+1.28,0],.15,c,1,12,.13);b.tube([gx+.9,gy+1.28,0],[gx+3.3,gy+1.4,0],.105,c,1,12,.07);b.tube([gx-.1,gy+1.46,0],[gx+1.1,gy+1.52,0],.07,c,1,8);b.box(gx-1.05,gy+1.03,0,.42,.32,.34,'#2b2f31',3);for(const s of[-1,1]){b.tube([gx-.2,gy+.5,s*.45],[gx-.9,gy+1.15,s*.62],.03,'#2b2f31',3,5);b.tube([gx-1.1,gy+.85,s*.6],[gx-.9,gy+1.5,s*.6],.045,'#2b2f31',3,6);const w=new THREE.TorusGeometry(.17,.02,5,14);b.geo(w,'#20262a',3,b.T(gx-.25,gy+1.05,s*.58));}b.box(gx-.3,gy+1.35,.45,.35,.2,.16,'#1b1e20',3);}
  // cortarredes, cables
  b.tube([X(.965),top(.965),0],[X(.99),top(.965)+1.3,0],.05,gd,3);b.wire([X(.985),top(.98)+.9,0],[tx+3,ty+3,0],'#111',.025);for(const s of[-1,1])b.wire([tx-2.7,ty+2.9,s*.7],[X(.03),top(.03)+.3,s*.25],'#111',.025);
  const rs=[];for(const s of[-1,1]){const p=[];for(const q of[.3,.38,.46])p.push([X(q),top(q),s*1.6]);b.rail(p,.9,'#3d4446',2.4,2);}
  return{geo:b.build(),mat:x=>shipMat(U,{...{rust:.45,camo:0,boot:'#1a1d1e',bootY:.15,seed:11,deckRef:2,slots:1.0,plate:.8},...x}),info:{L,W,tower:new THREE.Vector3(tx,ty+3,0)}};}

// ---- Corbeta clase Flower (62 m) ----
export function corvette(U,o={}){const b=new B(o.lod),L=62,W=10,g=o.g??'#7f8b90',gd='#59636a';
  const top=s=>2.0+1.9*Math.pow(ss(.45,1,s),1.5)+.7*Math.pow(1-ss(0,.35,s),2)+(s>.60?2.1:0);
  b.hull({L,W,draft:3.6,deckRef:5,top,col:g,deckCol:'#3f4549',breaks:[.60],rake:2.2,over:2.2,flare:.4,bowStart:.55,sternEnd:.40,bowP:1.7,bul:1,bulF:s=>s>.6?.9:.75});
  const X=s=>-L/2+s*L,Y=top;const gx=X(.80),gy=Y(.80);b.cyl(gx,gy,0,1.9,1.9,1.7,g,1,18);b.cyl(gx,gy+1.7,0,2.6,2.6,.12,'#3f4549',2,20);b.gun(gx,gy+1.8,0,.102,.14,0,true,gd);b.rail([[gx-2.4,gy+1.8,-1],[gx-2.4,gy+1.8,1]],1,gd);
  const px=X(.655),py=Y(.655);b.house(px,py,0,6.4,2.4,7,g,.8,1,1.6);b.house(px+.2,py+2.4,0,5.2,2.3,6,g,.8,1,2);b.box(px+.1,py+4.66,0,5.4,.12,8.6,'#3f4549',2);b.house(px+.4,py+4.75,0,4,1.3,5,g,.6,1,1.6);b.windows(-1.9,1.9,py+3.2,px+2.82,5,.5,.55,'z',1);
  for(const s of[-1,1]){b.box(px+.3,py+4.75,s*4.2,4.4,1.1,.08,g,1);b.windows(px-1.6,px+1.6,py+3.2,s*3,3,.5,.55,'x',s);b.ports(px-2.4,px+2.2,py+1.3,3.5,4,s);b.oerlikon(px-1.4,py+4.8,s*3.5,-s);}
  const mx=X(.735),my=Y(.735);b.tube([mx,my,0],[mx-.3,my+17,0],.2,gd,1,10,.09);b.cyl(mx-.15,my+9.5,0,.7,.7,1.1,g,1,12);b.box(mx-.25,my+12.5,0,.14,.14,4.4,gd,1);for(const s of[-1,1]){b.wire([mx-.2,my+14,0],[mx-3,my+.8,s*4]);b.wire([mx-.2,my+14,0],[mx+2,my+.8,s*3.2]);}
  const cx=X(.44),cy=Y(.44);b.house(cx,cy,0,17,2.2,5.6,g,.8);b.cyl(cx+2.6,cy+2.1,0,1.35,1.28,7,g,1,24,1.2,1,.05);b.cyl(cx+2.3,cy+8.9,0,1.42,1.42,.4,'#17191a',3,24,1.2,1,.05);for(const [d,s]of[[5.6,1],[5.6,-1],[-.6,1],[-.6,-1]])b.cowl(cx+d,cy+2.2,s*2.1,2.3,.55,g);
  for(const s of[-1,1]){b.boat(cx+.4,cy+2.5,s*4.1,5.6);b.davits(cx+.4,cy+2.5,s*4.1,5.6,s,gd);b.box(cx-6,cy+.4,s*4.3,2.6,1.2,.5,'#7a5f3a',5);b.ports(cx-7,cx+7,cy+1.2,2.85,8,s);}
  b.cyl(cx-6.4,cy+2.2,0,1.9,1.9,1.2,g,1,18);b.gun(cx-6.4,cy+2.4,0,.04,.7,2.6,false,'#3f4549');
  const dx=X(.09),dy=Y(.09);for(const s of[-1,1]){for(let i=0;i<5;i++)b.geo(new THREE.CylinderGeometry(.23,.23,.75,10),'#33383a',3,b.T(dx-1.8+i*.62,dy+.9,s*1.8,Math.PI/2));for(const q of[.20,.26]){b.cyl(X(q),Y(q),s*3.6,.25,.25,.9,gd,1,8);b.geo(new THREE.CylinderGeometry(.23,.23,.75,10),'#33383a',3,b.T(X(q),Y(q)+1.35,s*3.8,Math.PI/2+s*.7));}}
  b.box(X(.165),Y(.165),0,2.4,1.5,3,gd,3);
  return{geo:b.build(),mat:x=>shipMat(U,{...{rust:.7,boot:'#3a1a16',bootY:.3,seed:o.seed??7,deckRef:4.4,plate:.8},...x}),info:{L,W,funnel:new THREE.Vector3(cx+2.2,cy+9.4,0)}};}

// ---- Acorazado británico: 0 = clase Queen Elizabeth reconstruido, 1 = Barham / Royal Oak ----
export function battleship(U,o={}){const b=new B(o.lod),v=o.variant||0,L=190,W=29,g=o.g??'#747d82',gd='#555d62',dk='#6a5d48';
  const top=s=>5.6+1.9*Math.pow(ss(.6,1,s),1.7)+.5*Math.pow(1-ss(0,.3,s),2);
  b.hull({L,W,draft:9,deckRef:7,top,col:g,deckCol:dk,rake:3.4,over:3,bowStart:.60,sternEnd:.36,bowP:1.9,bul:.12});
  const X=s=>-L/2+s*L,Y=top;
  // bulges antitorpedo y casamatas
  for(const s of[-1,1]){b.geo(new THREE.SphereGeometry(1,30,12),g,0,b.T(0,-1.2,s*13.2,0,0,0,62,2.8,2.4));for(let i=0;i<6;i++){const x=-14+i*8.2,z=s*(b.half(.5,5.5)-.4);b.box(x,3.6,z,3.4,1.9,1,gd,1);b.tube([x+.5,4.6,z],[x+4.4,4.8,z+s*2.6],.13,'#3b4246',1,8,.09);}}
  const tur=(x,y,ry)=>{const q=new B(o.lod);q.cyl(0,0,0,4.6,4.6,1,g,1,28);const sh=new THREE.Shape();sh.moveTo(4.6,-2.6);sh.lineTo(4.6,2.6);sh.lineTo(1,4.2);sh.lineTo(-4.6,3.8);sh.lineTo(-5.4,2);sh.lineTo(-5.4,-2);sh.lineTo(-4.6,-3.8);sh.lineTo(1,-4.2);const e=new THREE.ExtrudeGeometry(sh,{depth:2.7,bevelEnabled:true,bevelSize:.15,bevelThickness:.2,bevelSegments:1});e.rotateX(Math.PI/2);e.translate(0,3.7,0);q.geo(e,g,1,new THREE.Matrix4());
    for(const z of[-1.3,1.3]){q.tube([3.6,2.4,z],[8.5,2.75,z],.62,g,1,14,.52);q.tube([8.5,2.75,z],[18.4,3.5,z],.5,gd,1,14,.36);}q.box(-3.6,3.9,0,1,.7,9.6,gd,1);b.merge(q,b.T(x,y,0,0,ry,0));};
  tur(X(.80),Y(.80),0);b.cyl(X(.725),Y(.725),0,4.7,4.7,2.9,g,1,28);tur(X(.725),Y(.725)+2.9,0);b.cyl(X(.26),Y(.26),0,4.7,4.7,2.7,g,1,28);tur(X(.26),Y(.26)+2.7,Math.PI);tur(X(.185),Y(.185),Math.PI);
  const px=X(.615),py=Y(.615);b.house(X(.47),py,0,70,2.6,17,g,2,1,3);
  if(v==0){ // torre-puente en bloque
    b.house(px+1,py+2.6,0,13,8,11,g,1.5,1,3);b.house(px+1,py+10.6,0,11,7,9.4,g,1.2,1,2.6);b.house(px+1.4,py+17.6,0,8,3,8,g,1,1,2.4);b.box(px+.6,py+10.5,0,14,.2,15,gd,2);b.box(px+.4,py+17.5,0,12,.2,12,gd,2);b.windows(-3.4,3.4,py+18.6,px+5.46,8,.6,.7,'z',1);for(const y of[4.4,7.4,12.4,15])for(const s of[-1,1])b.ports(px-4,px+6,py+y,y<10?5.5:4.7,6,s);b.cyl(px+1,py+20.6,0,2.1,2.1,1.6,g,1,20);b.box(px+1,py+21.2,0,1,.9,7.4,gd,1);}
  else{ // puente escalonado con trípode pesado
    b.house(px+2,py+2.6,0,11,3,10,g,1.4,1,3);b.house(px+2.4,py+5.6,0,9.4,3,8.6,g,1.2,1,2.6);b.house(px+2.8,py+8.6,0,7.4,2.8,7.4,g,1,1,2.2);b.house(px+3,py+11.4,0,5.4,2.6,6.4,g,1,1,2);b.box(px+2.6,py+8.5,0,9.6,.2,13,gd,2);b.windows(-2.6,2.6,py+12.3,px+5.76,7,.6,.7,'z',1);for(const y of[4,7,10])for(const s of[-1,1])b.ports(px-2,px+6,py+y,y<5?5:y<8?4.3:3.7,5,s);}
  const mx=v?px-3.4:px-4.4,mh=v?33:30;b.tube([mx,py+2.6,0],[mx,py+mh,0],.62,gd,1,14,.4);for(const s of[-1,1])b.tube([mx-6,py+2.6,s*4.4],[mx-.4,py+22,s*.5],.42,gd,1,10);b.house(mx+.6,py+20.6,0,5.6,2.7,6.4,g,1.4);b.house(mx+.4,py+23.3,0,4.4,2.3,5,g,1.2);b.windows(-2,2,py+21.4,mx+3.46,5,.6,.6,'z',1);b.box(mx,py+25.8,0,.9,.8,5.2,gd,1);b.box(mx,py+mh-2,0,.18,.18,11,gd,1);b.tube([mx,py+mh,0],[mx-.4,py+mh+9,0],.2,gd,1,8,.08);
  // chimeneas
  const f1=X(.525);b.house(f1,py+2.6,0,15,3,9,g,1.4);if(v&&o.twin){}b.cyl(f1+.6,py+5.4,0,2.9,2.75,13.5,g,1,32,1.75,1,.01);b.cyl(f1+.5,py+18.7,0,3,3,.8,'#16181a',3,32,1.75,1,.01);b.cyl(f1+.6,py+10,0,2.96,2.96,.3,gd,1,32,1.75,1,.01);
  for(const s of[-1,1])for(let i=0;i<4;i++)b.cowl(X(.40)+i*3.2,py+2.6,s*3.6,2.6,.75,g,Math.PI);
  // secundaria antiaérea, botes, grúas
  for(const s of[-1,1]){for(const q of[.44,.50,.555]){b.cyl(X(q),py+2.6,s*7,2.3,2.3,1.1,g,1,18);b.gun(X(q),py+2.8,s*7,.102,.5,-s*1.2,true,gd);}b.cyl(X(.575),py+7.5,s*5.4,1.8,1.8,1.4,g,1,16);b.gun(X(.575),py+8,s*5.4,.04,.8,-s*1.3,false,'#3b4246');for(let i=0;i<3;i++)b.boat(X(.385)+i*1.5,py+2.8,s*(3+i*2),10.5-i*1.4);b.tube([X(.41),py+2.6,s*3],[X(.36),py+14,s*7.4],.28,gd,1,8,.16);
    const pts=[];for(const q of[.05,.15,.25,.35,.45,.55,.65,.75,.85,.94])pts.push([b.X(q,Y(q)),Y(q),s*(b.half(q,Y(q))-.3)]);b.rail(pts,1.1,'#878f94',4.5,2);b.ports(X(.2),X(.36),4.2,(x,y)=>b.half(b.sOf(x),y)+.05,12,s);b.ports(X(.62),X(.8),4.8,(x,y)=>b.half(b.sOf(x),y)+.05,12,s);}
  const ax=X(.345);b.house(ax,py+2.6,0,8,5,7,g,1.2);b.house(ax,py+7.6,0,5.6,3.4,5.4,g,1);b.cyl(ax,py+11,0,1.6,1.6,1.5,g,1,18);b.box(ax,py+11.5,0,.9,.8,6,gd,1);b.tube([ax+2.8,py+7.6,0],[ax+2.6,py+31,0],.45,gd,1,12,.14);b.box(ax+2.6,py+24,0,.16,.16,8,gd,1);
  b.wire([mx,py+mh+4,0],[ax+2.6,py+30,0]);b.wire([mx,py+mh,0],[X(.97),Y(.97)+.5,0]);b.wire([ax+2.6,py+30,0],[X(.04),Y(.04)+1,0]);for(const s of[-1,1])b.wire([ax+2.6,py+25,0],[ax-6,py+2.6,s*7]);
  for(const s of[-1,1]){b.tube([b.X(.955,6),6,s*(b.half(.955,6)+.1)],[b.X(.95,4),4,s*(b.half(.95,4)+.2)],.22,'#1c1f20',3);b.box(b.X(.95,4),3.3,s*(b.half(.95,3.6)+.3),2.6,.6,.4,'#1c1f20',3);}
  return{geo:b.build(),mat:x=>shipMat(U,{...{rust:.28,boot:'#22181a',bootY:.6,seed:o.seed??5,deckRef:7,plate:.7},...x}),info:{L,W,funnel:new THREE.Vector3(f1+.5,py+19.6,0)}};}

// ---- Portaaviones clase Courageous (240 m) ----
export function carrier(U,o={}){const b=new B(o.lod),L=236,W=26,g='#767f84',gd='#565e63';
  const top=s=>7+2*Math.pow(ss(.65,1,s),1.7);
  b.hull({L,W,draft:8,deckRef:8,top,col:g,deckCol:'#4d5254',rake:4,over:3,bowStart:.60,sternEnd:.34,bowP:1.8,bul:.1});
  const X=s=>-L/2+s*L;
  // hangar cerrado y cubierta de vuelo
  b.house(X(.475),7,0,178,8.2,23.4,g,3,1,6);b.house(X(.42),15.2,0,160,3.6,24.6,g,3,1,7);
  const f=new THREE.Shape();const w=14.6;f.moveTo(X(.045),-9);f.lineTo(X(.09),-w);f.lineTo(X(.74),-w);f.quadraticCurveTo(X(.80),-w+.5,X(.835),-5);f.quadraticCurveTo(X(.845),0,X(.835),5);f.quadraticCurveTo(X(.80),w-.5,X(.74),w);f.lineTo(X(.09),w);f.lineTo(X(.045),9);const e=new THREE.ExtrudeGeometry(f,{depth:.7,bevelEnabled:false,curveSegments:8});e.rotateX(Math.PI/2);e.translate(0,19.5,0);b.geo(e,'#4b5052',1,new THREE.Matrix4());
  b.box(X(.885),9.4,0,22,.3,17,'#4d5254',2);
  for(const s of[-1,1]){for(let i=0;i<26;i++){const x=X(.09)+i*(X(.80)-X(.09))/25;b.box(x,14.4,s*12.6,.35,4.6,.5,gd,1);}for(let i=0;i<9;i++){const x=X(.13)+i*17.5;b.box(x,10,s*11.9,7,1.6,.25,'#23282b',4);b.box(x+7,12.6,s*12.4,5,.9,2.6,gd,1);}b.ports(X(.14),X(.80),5.2,(x,y)=>b.half(b.sOf(x),y)+.05,34,s);for(const q of[.10,.17,.80,.86])b.gun(X(q),q>.7?top(q):12,s*11.8,.12,.25,q>.5?-s*.5:Math.PI+s*.5,true,gd);for(let i=0;i<4;i++)b.boat(X(.26)+i*13,8.6,s*13,9.5);}
  // isla a estribor
  const ix=X(.60),iz=12.4;b.house(ix,19.5,iz,26,3,5,g,1.2,1,2);b.house(ix+7,22.5,iz,10,3.2,4.8,g,1,1,2);b.house(ix+7.4,25.7,iz,8,2.8,4.6,g,1,1,2);b.box(ix+7,25.6,iz,12,.15,7.4,gd,2);b.box(ix+7.4,28.5,iz,9,.15,6.6,gd,2);b.windows(iz-1.7,iz+1.7,26.8,ix+11.46,5,.5,.6,'z',1);b.windows(ix+4.4,ix+10,26.8,iz+2.32,7,.5,.6,'x',1);b.windows(ix+4.4,ix+10,26.8,iz-2.32,7,.5,.6,'x',-1);
  b.cyl(ix-5,22.4,iz,2.5,2.4,13.5,g,1,30,2.3,1,0);b.cyl(ix-5,35.7,iz,2.6,2.6,.8,'#16181a',3,30,2.3,1,0);
  b.tube([ix+5,22.5,iz],[ix+5,47,iz],.45,gd,1,12,.16);for(const s of[-1,1])b.tube([ix+1.6,22.5,iz+s*1.8],[ix+4.8,38,iz],.28,gd,1,8);b.cyl(ix+5,36,iz,1.7,1.7,2,g,1,16);b.box(ix+5,42,iz,.15,.15,7,gd,1);b.wire([ix+5,46,iz],[ix-16,20,iz]);b.wire([ix+5,46,iz],[ix+24,20,iz]);
  // biplanos Swordfish en cubierta
  const sw=(x,z,ry)=>{const q=new B(o.lod),c='#5f6d62';q.tube([-4.6,1.5,0],[3.4,2.1,0],.32,c,5,10,.62);q.box(1.1,1.35,0,1.8,.12,13.6,c,5);q.box(1.4,3.5,0,1.8,.12,13.8,c,5);q.box(-4.6,1.7,0,1.3,.1,4.4,c,5);q.box(-4.7,1.7,0,1.2,1.7,.1,c,5);for(const s of[-5.4,-2,2,5.4])q.tube([1.1,1.4,s],[1.4,3.5,s],.05,'#33383a',3,4);for(const s of[-1,1])q.cyl(1.8,0,s*1,.4,.4,.6,'#1a1c1d',3,10);b.merge(q,b.T(x,19.5,z,0,ry,0));};
  for(let i=0;i<6;i++)sw(X(.12)+Math.floor(i/2)*14,(i%2?5.6:-5.6),0);sw(X(.50),0,0);
  return{geo:b.build(),mat:x=>shipMat(U,{...{rust:.3,boot:'#22181a',bootY:.6,seed:o.seed??3,deckRef:9,plate:.7},...x}),info:{L,W,funnel:new THREE.Vector3(ix-5,36.6,iz)}};}
