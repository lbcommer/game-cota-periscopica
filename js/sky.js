import * as THREE from 'three';
export const NOISE=/*glsl*/`
float h21(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p,int o){float s=0.,a=.5;for(int i=0;i<8;i++){if(i>=o)break;s+=a*vn(p);p=mat2(1.62,1.18,-1.18,1.62)*p+3.1;a*=.5;}return s;}
`;
export const SKYU=()=>({uSun:{value:new THREE.Vector3(0,1,0)},uSunC:{value:new THREE.Color()},uZen:{value:new THREE.Color()},uHor:{value:new THREE.Color()},uWarm:{value:new THREE.Color()},uCD:{value:new THREE.Color()},uCL:{value:new THREE.Color()},uCov:{value:.6},uSoft:{value:.3},uNight:{value:0},uSeed:{value:0},uMoon:{value:0},uGnd:{value:0},uAur:{value:0}});
export const SKY=NOISE+/*glsl*/`
uniform vec3 uSun,uSunC,uZen,uHor,uWarm,uCD,uCL;uniform float uCov,uSoft,uNight,uSeed,uMoon,uGnd,uAur;
vec4 cloudL(vec3 d,float sc,float cov,float sd){
  float y=max(d.y,0.)+.035;vec2 p=d.xz/y*sc+sd;
  vec2 w=vec2(vn(p*.7+9.),vn(p*.7+31.));p+=w*.9;
  float n=fbm(p,7);vec2 sd2=normalize(uSun.xz+1e-4)*.22;
  float n2=fbm(p+sd2,4);
  float a=smoothstep(1.-cov,1.-cov+uSoft,n);
  float lit=clamp(.42+(n-n2)*2.1+(1.-a)*.35,0.,1.);
  return vec4(vec3(lit),a);
}
float bankN(float A,float y){float s=uSeed;float f=fbm(vec2(A*26.,y*62.)+s,6);return A>2.6?mix(f,fbm(vec2((A-6.283185)*26.,y*62.)+s,6),smoothstep(2.6,3.1415,A)):f;}
float gCloud=0.;
vec3 skyCol(vec3 d,bool full){
  float y=max(d.y,0.);
  float mu=max(dot(d,uSun),0.);
  float az=max(dot(normalize(d.xz+1e-5),normalize(uSun.xz+1e-5)),0.);
  vec3 c=mix(uHor,uZen,1.-exp(-y*4.2));
  c=mix(c,uWarm,exp(-y*7.)*pow(az,5.)*.85);
  vec3 glow=uSunC*(.030*pow(mu,6.)+.10*pow(mu,48.)+.35*pow(mu,420.));
  c+=glow;
  if(uNight>0.){vec2 g=vec2(atan(d.z,d.x)*170.,d.y*190.);vec2 id=floor(g);float r=h21(id+uSeed);vec2 o=fract(g)-.5-(vec2(h21(id+3.),h21(id+8.))-.5)*.7;
    c+=uNight*step(.965,r)*vec3(.8,.9,1.)*exp(-dot(o,o)*260.)*(.2+2.*pow(h21(id+5.),6.))*smoothstep(.04,.2,y);}
  if(uAur>0.){float a=atan(d.z,d.x);float w=fbm(vec2(a*2.2+uSeed,1.),4)*.5;float e=y-.10-w*.35;float ray=.45+.75*fbm(vec2(a*34.,y*2.),4);float cu=smoothstep(0.,.03,e)*exp(-max(e,0.)*5.5)*ray*smoothstep(-.5,.75,cos(a));c+=uAur*cu*mix(vec3(.018,.085,.040),vec3(.035,.02,.06),smoothstep(.0,.45,e));}
  float disc=0.;
#ifndef PANO
  if(uMoon>0.){ // luna
    vec3 r=normalize(cross(uSun,vec3(0,1,0))),u=cross(r,uSun);vec2 q=vec2(dot(d,r),dot(d,u))/.0062;float rr=dot(q,q);
    if(dot(d,uSun)>0.){disc=1.-smoothstep(.93,1.04,rr);c=mix(c,uSunC*uMoon*(.55+.6*smoothstep(.25,.75,fbm(q*2.1+5.,5))),disc);}
  }else{disc=smoothstep(.999978,.999986,dot(d,uSun));c+=uSunC*(disc*7.+.9*pow(mu,3500.));}
#endif
  // cúmulos bajos sobre el horizonte
  float A=atan(d.z,d.x);
  float bt=fbm(vec2(cos(A),sin(A))*5.+uSeed,5);
  float hh=(bt-.33)*.22*uCov;
  float bn=bankN(A,y);
  float ba=smoothstep(0.,.030,hh-y+(bn-.5)*.075);
  float bs=clamp(.35+(y/max(hh,.01))*.65+(bn-.5)*1.1,0.,1.);
  vec3 bank=mix(uCD,uCL,bs*.75)+uSunC*pow(mu,14.)*.10;
  bank=mix(bank,mix(uHor,uWarm,pow(az,4.)*.8),.38);
  c=mix(c,bank,ba*.82*smoothstep(.0,.006,y));
  vec4 k=cloudL(d,.55,uCov,uSeed);
  vec3 cc=mix(uCD,uCL,k.x)+uSunC*(pow(mu,10.)*.12+pow(mu,90.)*.5)*(1.-k.a*.75);
  float hz=exp(-y*9.);
  cc=mix(cc,mix(uHor,uWarm,pow(az,5.)*.8),hz*.72);
  c=mix(c,cc,k.a*(1.-hz*.25)*.96);gCloud=max(k.a,ba);
  if(full){vec4 k2=cloudL(d.zyx*vec3(1,1.6,1),1.5,uCov*.92,uSeed+17.);
   vec3 c2=mix(uCD*.85,uCL,k2.x);c2=mix(c2,mix(uHor,uWarm,pow(az,5.)*.7),hz*.7);c=mix(c,c2,k2.a*.38);}
  // bruma del horizonte
  c=mix(c,mix(uHor,uWarm,pow(az,5.)*.85)*.96,exp(-y*55.)*.75);
  return max(c,0.);
}`;
// El cielo se calcula una vez por misión en un panorama (más resolución cerca del horizonte); así el móvil solo lee una textura.
export class Sky{
  constructor(renderer,W=4096,H=1024){
    this.u=SKYU();this.r=renderer;W=Math.min(W,renderer.capabilities.maxTextureSize);
    this.pano=new THREE.WebGLRenderTarget(W,H,{type:THREE.HalfFloatType,depthBuffer:false,wrapS:THREE.RepeatWrapping,generateMipmaps:false});
    this.pmat=new THREE.ShaderMaterial({uniforms:this.u,defines:{PANO:1},depthTest:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:SKY+`varying vec2 u;void main(){float a=(u.x-.5)*6.2831853,e=u.y*u.y*1.5707963;vec3 c=skyCol(vec3(cos(a)*cos(e),sin(e),sin(a)*cos(e)),true);gl_FragColor=vec4(c,gCloud);}`});
    this.ps=new THREE.Scene();const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),this.pmat);q.frustumCulled=false;this.ps.add(q);this.pc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
    const vs='varying vec3 vD;void main(){vD=(modelMatrix*vec4(position,0.)).xyz;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*vD,1.);gl_Position=p.xyww;}';
    this.u2={...this.u,tP:{value:this.pano.texture},uW:{value:W}};
    this.mat=new THREE.ShaderMaterial({uniforms:this.u2,side:THREE.BackSide,depthWrite:false,depthTest:false,vertexShader:vs,fragmentShader:NOISE+`uniform sampler2D tP;uniform vec3 uSun,uSunC;uniform float uMoon,uW;varying vec3 vD;void main(){vec3 d=normalize(vD);float a=atan(d.z,d.x)/6.2831853+.5,e=sqrt(max(asin(clamp(d.y,-1.,1.)),0.)/1.5707963);vec4 c=texture2D(tP,vec2(a,e));
      if(uMoon>0.){vec3 r=normalize(cross(uSun,vec3(0,1,0))),up=cross(r,uSun);vec2 q=vec2(dot(d,r),dot(d,up))/.0062;float rr=dot(q,q);if(dot(d,uSun)>0.&&rr<1.2)c.rgb=mix(c.rgb,uSunC*uMoon*(.55+.6*smoothstep(.25,.75,fbm(q*2.1+5.,4))),(1.-smoothstep(.93,1.04,rr))*(1.-c.a*.9));}
      else{float mu=max(dot(d,uSun),0.);c.rgb+=uSunC*(smoothstep(.999978,.999986,mu)*7.+.9*pow(mu,3500.))*(1.-c.a*.85);}
      gl_FragColor=vec4(c.rgb,1.);}`});
    this.mesh=new THREE.Mesh(new THREE.SphereGeometry(10,48,32),this.mat);this.mesh.frustumCulled=false;this.mesh.renderOrder=-10;
    this.cmat=new THREE.ShaderMaterial({uniforms:this.u,side:THREE.BackSide,depthWrite:false,depthTest:false,vertexShader:vs,fragmentShader:SKY+`varying vec3 vD;void main(){vec3 d=normalize(vD);vec3 c=skyCol(d,true);if(uGnd>0.)c=mix(c,(uZen*.35+uHor*.12)*vec3(.75,.95,1.),smoothstep(-.01,-.16,d.y));gl_FragColor=vec4(c,1.);}`});
    this.cs=new THREE.Scene();const cm=new THREE.Mesh(this.mesh.geometry,this.cmat);cm.frustumCulled=false;this.cs.add(cm);
    this.cubeRT=new THREE.WebGLCubeRenderTarget(192,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});this.cc=new THREE.CubeCamera(.1,100,this.cubeRT);this.pm=new THREE.PMREMGenerator(renderer);
  }
  bake(){const r=this.r;r.setRenderTarget(this.pano);r.render(this.ps,this.pc);r.setRenderTarget(null);this.u.uGnd.value=1;this.cc.update(r,this.cs);this.u.uGnd.value=0;const old=this.envRT;this.envRT=this.pm.fromCubemap(this.cubeRT.texture);old?.dispose();return this.envRT.texture;}
}
