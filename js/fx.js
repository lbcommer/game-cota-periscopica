import * as THREE from 'three';
import {FOG,CURV} from './ocean.js';
export class Sprites{ // kind 0 columna/humo (luz dcha/arriba/izq) · 1 fuego
  constructor(U,tex,{cols,rows,kind=0,max=600,anchor=0,inset=0}){this.list=[];this.max=max;this.cols=cols;this.rows=rows;
    const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3));g.setIndex([0,1,2,0,2,3]);
    this.a={};for(const [n,k] of[['iP',3],['iS',4],['iC',4],['iE',2]]){const at=new THREE.InstancedBufferAttribute(new Float32Array(max*k),k);at.setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,at);this.a[n]=at;}
    this.g=g;tex.colorSpace=THREE.NoColorSpace;
    this.u={t:{value:tex},uEnv:U.uEnv,uVis:U.uVis,uSunD:U.uSunD,uSunI:U.uSunI,uAmb:U.uAmb,uFire:U.uFire,uFireC:U.uFireC,uG:{value:new THREE.Vector2(cols,rows)}};
    this.mat=new THREE.ShaderMaterial({uniforms:this.u,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneMinusSrcAlphaFactor,
    vertexShader:`attribute vec3 iP;attribute vec4 iS,iC;attribute vec2 iE;varying vec2 vU,vR;varying vec4 vC;varying vec2 vE;flat varying float vF;varying vec3 vW,vL;uniform vec3 uSunD;
void main(){vec2 q=position.xy;vU=q+.5;float c=cos(iS.z),s=sin(iS.z);q.y+=${anchor.toFixed(3)};q=mat2(c,s,-s,c)*(q*iS.xy);
vec3 f=iP-cameraPosition;f.y=0.;f=normalize(f);vec3 r=normalize(cross(f,vec3(0,1,0)));vec3 w=iP+r*q.x+vec3(0,1,0)*q.y;float d2=dot(w.xz-cameraPosition.xz,w.xz-cameraPosition.xz);w.y-=d2*${CURV.toExponential(6)};
vL=vec3(dot(uSunD,r),uSunD.y,dot(uSunD,-f));vL.xy=mat2(c,-s,s,c)*vL.xy;vW=w;vC=iC;vE=iE;vF=iS.w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader:FOG+`uniform sampler2D t;uniform vec2 uG;uniform vec3 uSunI,uAmb,uFireC;uniform vec4 uFire;varying vec2 vU;varying vec4 vC;varying vec2 vE;flat varying float vF;varying vec3 vW,vL;
vec4 fr(float f){f=clamp(f,0.,uG.x*uG.y-1.);vec2 c=vec2(mod(f,uG.x),floor(f/uG.x));vec2 u=clamp(mix(vec2(${inset.toFixed(3)},0.),vec2(${(1-inset).toFixed(3)},${(1-2*inset).toFixed(3)}),vU),.004,.996);return texture2D(t,vec2((c.x+u.x)/uG.x,1.-(c.y+1.-u.y)/uG.y));}
void main(){float f0=floor(vF),k=fract(vF);vec4 a=fr(f0);if(k>.01){vec4 b=fr(f0+1.);a=mix(a,b,k);}
 float al=a.a*vC.a;if(al<.002)discard;vec3 col;
 ${kind==1?`float lit=a.r*max(vL.x,0.)+a.g*max(-vL.x,0.)+(a.r+a.g)*.5*(max(vL.z,0.)*.8+max(vL.y,0.)*.5);float amb=(a.r+a.g)*.5;
 col=vC.rgb*(uSunI*lit*1.5+uAmb*(.25+1.1*amb));float T=a.b*1.4*vE.x;
 float X=pow(clamp(T*1.25-.05,0.,1.6),2.1);vec3 em=vec3(X*1.35,X*(.27+.42*X),X*X*(.03+.14*X));col+=em*vE.y;`
 :`float m=(a.r+a.g+a.b)/3.;float lit=a.r*max(vL.x,0.)+a.b*max(-vL.x,0.)+a.g*max(vL.y,0.)+m*max(vL.z,0.)+.10*max(-vL.z,0.)*(1.-a.a);
 col=vC.rgb*(uSunI*lit*1.35+uAmb*(.30+.55*a.g+.35*m));
 if(uFire.w>0.){vec3 d=uFire.xyz-vW;float d2=dot(d,d);col+=vC.rgb*uFireC*uFire.w/(d2+900.)*(.25+.75*m)*.8;}
 float T=vE.x*(1.-.6*m);col+=vec3(pow(T,1.2)*1.6,pow(T,2.2)*.75,pow(T,3.6)*.3)*vE.y;`}
 vec3 v=vW-cameraPosition;float d=length(v);v/=d;al*=smoothstep(-1.5,1.,vW.y);
 float h=1.-exp(-pow(d/uVis,1.25));col=mix(col,hazeCol(v),h);gl_FragColor=vec4(col*al,al);}`});
    this.mesh=new THREE.Mesh(g,this.mat);this.mesh.frustumCulled=false;this.mesh.renderOrder=5;}
  add(p){this.list.push(p);return p;}
  flush(cam){const L=this.list,c=cam.position;for(const p of L)p.d=(p.x-c.x)**2+(p.z-c.z)**2+(p.dz||0);L.sort((a,b)=>b.d-a.d);const n=Math.min(L.length,this.max),{iP,iS,iC,iE}=this.a;
    for(let i=0;i<n;i++){const p=L[i];iP.setXYZ(i,p.x,p.y,p.z);iS.setXYZW(i,p.w,p.h??p.w,p.r||0,p.f||0);const k=p.c||[1,1,1];iC.setXYZW(i,k[0],k[1],k[2],p.a??1);iE.setXY(i,p.t||0,p.e||0);}
    for(const k in this.a)this.a[k].needsUpdate=true;this.g.instanceCount=n;}
}
const hs=(n)=>{n=Math.imul(n^(n>>>15),0x2c1b3c6d);n=Math.imul(n^(n>>>12),0x297a2d39);return((n^(n>>>15))>>>0)/4294967296;};
// Penacho continuo: cada partícula se calcula a partir de su edad, sin guardar estado (vale para cualquier aceleración del tiempo).
export function plume(S,t,{x,y,z,vx=0,vz=0,wx,wz,n=26,life=26,w0=2.4,w1=24,rise=12,col=[.1,.095,.09],a=.3,seed=1,heat=0,e=0,pw=.7}){
  const rate=n/life,k0=Math.floor(t*rate);for(let i=0;i<n;i++){const id=k0-i,age=t-id/rate;if(age<0||age>life)continue;const u=age/life,r1=hs(id*31+seed*977),r2=hs(id*57+seed*131+7),r3=hs(id*91+seed*37+3),w=w0+(w1-w0)*Math.pow(u,.75),j=w*.36;
    S.add({x:x+(wx-vx)*age+(r1-.5)*j*2,y:y+rise*Math.pow(u,pw)+(r2-.5)*j*1.2,z:z+(wz-vz)*age+(r3-.5)*j*2,w:w*(1.15+.7*r2),r:(r1-.5)*1.1,f:Math.floor(r3*16),c:col,a:a*Math.pow(1-u,1.1)*Math.min(1,.25+u*14),t:heat*Math.max(0,1-u*6),e});}}
// Llamas vivas en cubierta: lenguas pequeñas, alargadas y rápidas
export function flames(S,t,{x,y,z,w=14,n=14,seed=1,k=1}){for(let i=0;i<n;i++){const ph=hs(i*17+seed*53),life=.55+ph*.6,tt=(t+ph*9)/life,u=tt%1,id=Math.floor(tt),r1=hs(id*13+i*7+seed),r2=hs(id*29+i*3+seed),q=w*(.20+.16*r2)*(1-.35*u);S.add({x:x+(r1-.5)*w*1.1,y:y+q*.5+u*w*(.35+.4*r2),z:z+(r2-.5)*w*.6,w:q,h:q*(1.7+.8*r1),r:(r1-.5)*.5,f:Math.floor(r2*16),c:[.05,.04,.035],a:.8*(1-u)*Math.min(1,u*7+.2),t:(1.35-u*.85)*k,e:1.9});}}
export const rand=hs;
