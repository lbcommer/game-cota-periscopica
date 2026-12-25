import * as THREE from 'three';
const V=`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`;
export class Post{
  constructor(r,w,h,samples=4){w|=0;h|=0;this.r=r;this.scene=new THREE.Scene();this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.q.frustumCulled=false;this.scene.add(this.q);
    const rt=(a,b,o={})=>new THREE.WebGLRenderTarget(Math.max(2,a|0),Math.max(2,b|0),{type:THREE.HalfFloatType,depthBuffer:false,...o});
    this.main=rt(w,h,{depthBuffer:true,samples});this.b=[4,8,16,32].map(k=>[rt(w/k,h/k),rt(w/k,h/k)]);
    this.down=new THREE.ShaderMaterial({depthTest:false,uniforms:{t:{value:null},p:{value:new THREE.Vector2()},th:{value:0}},vertexShader:V,fragmentShader:`varying vec2 u;uniform sampler2D t;uniform vec2 p;uniform float th;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i&1,i>>1)*2.-1.;c+=min(texture2D(t,u+o*p).rgb,vec3(30.));}c*=.25;float l=max(c.r,max(c.g,c.b));if(th>0.)c*=smoothstep(th*.6,th*1.8,l);gl_FragColor=vec4(c,1.);}`});
    this.blur=new THREE.ShaderMaterial({depthTest:false,uniforms:{t:{value:null},p:{value:new THREE.Vector2()}},vertexShader:V,fragmentShader:`varying vec2 u;uniform sampler2D t;uniform vec2 p;void main(){vec3 c=texture2D(t,u).rgb*.227;float w[4];w[0]=.1945;w[1]=.1216;w[2]=.054;w[3]=.0162;for(int i=0;i<4;i++){vec2 o=p*float(i+1);c+=(texture2D(t,u+o).rgb+texture2D(t,u-o).rgb)*w[i];}gl_FragColor=vec4(c,1.);}`});
    this.comp=new THREE.ShaderMaterial({depthTest:false,uniforms:{t:{value:null},b0:{value:null},b1:{value:null},b2:{value:null},b3:{value:null},uExp:{value:1},uBloom:{value:.06},uRes:{value:new THREE.Vector2(w,h)},uC:{value:new THREE.Vector3(.5,.5,.5)},uPeri:{value:0},uWet:{value:0},uWash:{value:0},uDark:{value:0},uSea:{value:new THREE.Color(.02,.06,.07)},uT:{value:0},uGrain:{value:.03},uTint:{value:new THREE.Vector3(1,1,1)},uSat:{value:1},uCon:{value:1},uGlass:{value:new THREE.Color(.012,.016,.018)}},vertexShader:V,
    fragmentShader:`varying vec2 u;uniform sampler2D t,b0,b1,b2,b3;uniform float uExp,uBloom,uPeri,uWet,uWash,uDark,uT,uGrain,uSat,uCon;uniform vec2 uRes;uniform vec3 uC,uTint,uGlass,uSea;
float h(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
vec3 aces(vec3 v){v=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081;v=a/b;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.);}
vec3 dropL(vec2 p,float sc,float dens){vec2 g=p*sc,id=floor(g);vec3 o=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 i=id+vec2(x,y);float r=h(i+7.);if(r>dens)continue;vec2 c=i+.5+(vec2(h(i),h(i+3.))-.5)*.7;float R=.12+.30*pow(h(i+11.),2.);vec2 d=(g-c)/R;d.y*=.86+.1*h(i+5.);d.x*=1.+.25*(h(i+9.)-.5)+.12*d.y;float l=dot(d,d);if(l<1.){float e=sqrt(1.-l);o=vec3(d*(1.15-e*.55),smoothstep(0.,.35,e));}}return o;}
vec3 S(vec2 q,float bl){vec3 c=texture2D(t,q).rgb;if(bl>.0){vec3 k=c;for(int i=0;i<10;i++){float a=float(i)*2.4;float r=sqrt(float(i)+.5)*bl/uRes.y*1.1;k+=texture2D(t,q+vec2(cos(a)*uRes.y/uRes.x,sin(a))*r).rgb;}c=k/11.;}return c;}
void main(){vec2 asp=vec2(uRes.x/uRes.y,1.);vec2 p=(u-uC.xy)*asp/uC.z;float r=length(p);vec2 q=u;float bl=0.;vec3 dr=vec3(0.);
 if(uPeri>.5){if(r>1.02){gl_FragColor=vec4(0.,0.,0.,1.);return;}
  q=uC.xy+p*(1.+.022*r*r-.018)*uC.z/asp;
  bl=3.2*smoothstep(.72,1.,r);
  if(uWet>0.){float ew=smoothstep(.38,.75,r);dr=dropL(p+3.,3.1,.34*uWet)*ew;vec3 d2=dropL(p+9.,8.5,.30*uWet)*(.35+.65*ew);if(dr.z<.01)dr=d2;float run=h(vec2(floor(p.x*26.),2.));float rx=(fract(p.x*26.)-.5);float len=h(vec2(floor(p.x*26.),5.));if(run>1.-.10*uWet&&p.y<len*1.2-.3&&dr.z<.01){float wd=.22*(1.-smoothstep(-.9,.9,p.y)*.4);if(abs(rx)<wd)dr=vec3(rx/wd*.7,0.,.55);}
   q-=dr.xy*dr.z*.105*uC.z/asp*vec2(1.,1.);bl=max(bl,dr.z*4.);
   float film=smoothstep(.45,.8,h(floor(p*0.+1.)))*0.;}
 }
 float ca=uPeri>.5?.0016*r*r+dr.z*.002:.0003;vec2 cd=(q-uC.xy)*ca;
 vec3 c;c.g=S(q,bl).g;c.r=S(q+cd,bl).r;c.b=S(q-cd,bl).b;
 vec3 bm=texture2D(b0,q).rgb*.34+texture2D(b1,q).rgb*.28+texture2D(b2,q).rgb*.22+texture2D(b3,q).rgb*.16;c+=bm*uBloom*4.;
 if(dr.z>0.){c*=1.-.24*smoothstep(.5,1.05,length(dr.xy));c+=bm*dr.z*.25+.5*texture2D(b3,vec2(.5,.8)).rgb*dr.z*smoothstep(.45,.0,length(dr.xy-vec2(-.32,.38)))*.6;}
 if(uWash>0.){vec2 wq=p*2.2+vec2(sin(uT*1.7+p.y*3.)*.25,uT*.55);float wn=h(floor(wq*9.))*.04;float lvl=uWash*2.6-1.3;float edge=smoothstep(.22,-.22,p.y-lvl+.10*sin(p.x*5.+uT*3.)+.05*sin(p.x*13.-uT*5.));vec3 sea=uSea*(1.15+.55*p.y)+uSea*.5*(sin(p.x*4.+uT)*sin(p.y*3.-uT*.7))*.25+wn*uSea;c=mix(c,mix(sea,bm*.35+sea*.7,.35),edge*.97);c+=edge*(1.-edge)*uSea*5.;}
 c*=uExp*(1.-uDark);
 if(uPeri>.5){float v=1.-.42*smoothstep(.45,1.,r);c*=v;c=c*.975+uGlass*.8;float ed=smoothstep(1.,.985,r);c*=ed;c+=vec3(.05,.045,.035)*smoothstep(.012,0.,abs(r-.992))*(.4+.6*max(0.,p.y+.3*p.x))*.35;}
 else{vec2 z=(u-.5)*1.15;c*=1.-.55*dot(z,z);}
 c*=uTint;float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,uSat);
 c=aces(c*1.35);c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),uCon-1.);
 c+=(h(u*uRes+fract(uT)*71.)-.5)*uGrain*(1.-.5*l);gl_FragColor=vec4(c,1.);}`});}
  resize(w,h){w|=0;h|=0;this.main.setSize(w,h);this.b.forEach((b,i)=>{const k=4<<i;b.forEach(t=>t.setSize(Math.max(2,w/k|0),Math.max(2,h/k|0)));});this.comp.uniforms.uRes.value.set(w,h);}
  pass(m,rt){this.q.material=m;this.r.setRenderTarget(rt);this.r.render(this.scene,this.cam);}
  render(){let src=this.main.texture;let W=this.main.width,H=this.main.height;this.b.forEach((b,i)=>{this.down.uniforms.t.value=src;this.down.uniforms.p.value.set(1/W,1/H);this.down.uniforms.th.value=i?0:this.th??1.1;this.pass(this.down,b[0]);W=b[0].width;H=b[0].height;for(const [a,c,x,y] of[[b[0],b[1],1.3/W,0],[b[1],b[0],0,1.3/H]]){this.blur.uniforms.t.value=a.texture;this.blur.uniforms.p.value.set(x,y);this.pass(this.blur,c);}src=b[0].texture;});
    const c=this.comp.uniforms;c.t.value=this.main.texture;[c.b0,c.b1,c.b2,c.b3].forEach((k,i)=>k.value=this.b[i][0].texture);this.pass(this.comp,null);}
}
