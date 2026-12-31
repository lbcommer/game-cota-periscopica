// Simulación pura (sin gráficos): submarino, torpedos, barcos, escoltas y cargas de profundidad.
export const D=Math.PI/180,KN=.5144;
export const wrap=a=>{a%=2*Math.PI;return a>Math.PI?a-2*Math.PI:a<-Math.PI?a+2*Math.PI:a};
const cl=(x,a,b)=>x<a?a:x>b?b:x,hyp=Math.hypot;
export const DIM={freighter:[128,17],tanker:[142,18.5],destroyer:[95,9.2],corvette:[62,10],battleship:[190,29],carrier:[236,26]};
export const TYPE={freighter:'Carguero',tanker:'Petrolero',destroyer:'Destructor',corvette:'Corbeta',battleship:'Acorazado',carrier:'Portaaviones'};
export const MAST={freighter:26,tanker:23,destroyer:27,corvette:21,battleship:42,carrier:38};
const SUBV=[0,2,3.5,5,7.6],SURV=[0,5,9,13,17.5];
export class Sim{
  constructor(m,o={}){this.m=m;this.expert=!!o.expert;let q=(o.seed||Date.now())%2147483646+1;this.r=()=>{q=q*16807%2147483647;return q/2147483647};
    this.t=0;this.ev=[];this.torps=[];this.dcs=[];this.over=null;this.sunk=0;this.fired=0;this.hitsN=0;this.alarm=false;this.done=false;this.doneT=0;this.damageTaken=0;
    const s=m.sub;this.s={x:0,z:0,hd:s.hd*D,depth:s.depth,v:s.depth?2*KN:5*KN,oSp:s.depth?2:1,oHd:s.hd*D,oDepth:s.depth,scope:s.depth?1:0,oScope:s.depth?1:0,scopeOk:true,bat:88,o2:100,hull:100,flood:0,leaks:0,silent:false,crash:false,maxD:0,crush:255+this.r()*35};
    const nT=m.tubes[0]+m.tubes[1];this.tubes=Array.from({length:nT},(_,i)=>({ready:true,aft:i>=m.tubes[0],load:0}));this.reserve=m.reserve;
    this.ships=m.ships.map((p,i)=>this.mk(p,i));this.guide=this.ships.find(k=>k.target);this.q=0;this.track=null;this.man={rng:1500,sp:8,aob:90};this.zigT=150+this.r()*90;this.course=this.guide.hd;this.lateT=null;}
  mk(p,i){const[L,W]=DIM[p.kind];return{id:i,...p,hd:p.hd*D,L,W,sp:p.sp*KN,oSp:p.sp*KN,base:p.sp*KN,hd0:p.hd*D,oHd:p.hd*D,hits:0,need:p.need||1,state:'ok',sink:0,list:0,trim:0,burn:0,sx:p.x,sz:p.z,spot:0,ai:p.escort?{st:'escort',c:0,est:null,ping:this.r()*3,dc:p.kind=='corvette'?40:35,gun:0,hold:0,run:0,phase:this.r()*6}:null,turn:p.kind=='destroyer'||p.kind=='corvette'?2.6:p.kind=='battleship'||p.kind=='carrier'?.75:.9};}
  emit(type,o={}){this.ev.push({type,t:this.t,...o});}
  // niebla de 0 a 1 y alcances de detección con ella: `see` lo que vemos, `surf` y `scope` a qué distancia nos descubren
  get fog(){const f=this.m.fog;return f?cl((this.t-f.from)/f.dur,0,1):0;}
  get vis(){const v=this.m.vis,f=this.m.fog,k=this.fog;if(!k)return v;const o={};for(const q in v)o[q]=v[q]+((f.vis[q]??v[q])-v[q])*k;return o;}
  get surfaced(){return this.s.depth<5;}
  noise(){const s=this.s;if(this.surfaced)return 1;const k=s.v/KN;let n=s.silent?.06+.05*k*k/4:.16+k*k*.022;if(s.leaks&&!s.silent)n+=.15;return cl(n,0,1);}
  rel(sh){const s=this.s,dx=sh.x-s.x,dz=sh.z-s.z;return{r:hyp(dx,dz),b:Math.atan2(dz,dx)};}
  aob(sh){const{b}=this.rel(sh);return wrap(b+Math.PI-sh.hd);} // + estribor, - babor
  canSee(){const s=this.s;return this.surfaced||(s.scope>.8&&s.depth<14.5&&s.scopeOk);}
  // --- órdenes ---
  setDepth(d){const s=this.s,b=this.m.bottom?this.m.bottom-5:300;s.oDepth=cl(d,0,b);if(d>16)s.oScope=0;s.crash=false;}
  crashDive(){const s=this.s;s.crash=this.surfaced;const d=this.m.bottom?this.m.bottom-5:Math.max(80,s.oDepth);s.oDepth=d;s.oScope=0;s.oSp=4;s.silent=false;this.emit('alarm');}
  setScope(u){const s=this.s;if(u&&(s.depth>15||!s.scopeOk))return false;if(!!s.oScope!=!!u){s.oScope=u?1:0;this.emit('scope',{up:u});}return true;}
  setSpeed(i){this.s.oSp=i;if(i>1)this.s.silent=false;}
  setSilent(v){this.s.silent=v;if(v&&this.s.oSp>1)this.s.oSp=1;}
  // --- solución de tiro ---
  observe(sh,dt,mag){if(!sh)return;if(this.track!==sh.id){this.track=sh.id;this.q=0;this.err=[(this.r()-.5)*.5,(this.r()-.5)*.6,(this.r()-.5)*.8];}
    const{r}=this.rel(sh),k=(mag?1/6:1/13)*cl(2600/r,.35,1.3);this.q=cl(this.q+dt*k,0,1);if(Math.abs(wrap(sh.oHd-sh.hd))>.05)this.q=Math.max(.35,this.q-dt*k*1.5);}
  est(sh){const{r,b}=this.rel(sh);if(this.expert){const m=this.man;return{x:this.s.x+Math.cos(b)*m.rng,z:this.s.z+Math.sin(b)*m.rng,hd:wrap(b+Math.PI-m.aob*D),sp:m.sp*KN,r:m.rng};}
    const e=1-this.q,E=this.err||[0,0,0],R=r*(1+E[0]*e);return{x:this.s.x+Math.cos(b)*R,z:this.s.z+Math.sin(b)*R,hd:sh.hd+E[2]*e,sp:sh.sp*(1+E[1]*e),r:R};}
  bow(aft){const s=this.s,k=aft?-32:32;return{x:s.x+Math.cos(s.hd)*k,z:s.z+Math.sin(s.hd)*k,hd:aft?wrap(s.hd+Math.PI):s.hd};}
  solve(T,aft,v=30*KN){const p=this.bow(aft),w=11*D;let g=Math.atan2(T.z-p.z,T.x-p.x),t=0;for(let i=0;i<14;i++){const a=wrap(g-p.hd),sg=Math.sign(a)||1,R=v/w,t0=20/v,ta=Math.abs(a)/w;
      const x0=p.x+Math.cos(p.hd)*20,z0=p.z+Math.sin(p.hd)*20,x1=x0+R*sg*(Math.sin(p.hd+a)-Math.sin(p.hd)),z1=z0-R*sg*(Math.cos(p.hd+a)-Math.cos(p.hd));const T0=t0+ta;
      const X=T.x+Math.cos(T.hd)*T.sp*T0-x1,Z=T.z+Math.sin(T.hd)*T.sp*T0-z1,vx=Math.cos(T.hd)*T.sp,vz=Math.sin(T.hd)*T.sp;const A=vx*vx+vz*vz-v*v,B=2*(X*vx+Z*vz),C=X*X+Z*Z,d=B*B-4*A*C;if(d<0)return null;const u=(-B-Math.sqrt(d))/(2*A);if(u<0)return null;t=T0+u;g=Math.atan2(Z+vz*u,X+vx*u);}
    return{g,t,a:wrap(g-p.hd),run:t*v};}
  pick(sh,tube){ // mejor tubo listo y su solución
    if(!sh)return null;const T=this.est(sh);let best=null;this.tubes.forEach((b,i)=>{if(!b.ready||(tube!=null&&tube!=i))return;const s=this.solve(T,b.aft);if(!s)return;const ok=Math.abs(s.a)<95*D;if(!best||(ok&&!best.ok)||(ok==best.ok&&Math.abs(s.a)<Math.abs(best.a)-1e-3))best={...s,tube:i,ok,far:s.run>5000};});return best;}
  fire(sh,tube){const s=this.s;if(s.depth>22)return'deep';if(!this.tubes.some(t=>t.ready))return'empty';const f=this.pick(sh,tube);if(!f)return'nosol';if(!f.ok)return'angle';if(f.far)return'far';
    const b=this.tubes[f.tube],p=this.bow(b.aft);b.ready=false;b.load=0;this.fired++;const early=/19(39|40)/.test(this.m.date);const tp={id:this.fired,x:p.x,z:p.z,hd:p.hd,g:f.g,v:30*KN,run:0,eta:f.t,t0:this.t,dud:this.expert&&early&&this.r()<.12,tgt:sh?.id,trail:[[p.x,p.z]]};this.torps.push(tp);this.emit('fire',{tube:f.tube,eta:f.t});return'ok';}
  ammo(){return this.reserve+this.tubes.filter(t=>t.ready||t.load>0).length;}
  // --- paso ---
  step(dt){if(this.over)return;while(dt>1e-6){const h=Math.min(dt,.1);this._s(h);dt-=h;if(this.over)return;}}
  _s(dt){this.t+=dt;this.subStep(dt);this.torpStep(dt);for(const k of this.ships)this.shipStep(k,dt);for(const k of this.ships)if(k.ai&&k.state=='ok')this.escStep(k,dt);this.dcStep(dt);this.bump();this.rules(dt);}
  subStep(dt){const s=this.s,m=this.m,sf=this.surfaced;const tv=(sf?SURV:SUBV)[s.oSp]*KN*(s.silent&&!sf?Math.min(1,2/Math.max(2,SUBV[s.oSp])):1)*(s.bat<=0&&!sf?0:1)*(s.flood>70?.6:1);s.v+=(tv-s.v)*(1-Math.exp(-dt/(sf?22:16)));
    const e=wrap(s.oHd-s.hd),rt=(sf?2.4:1.9)*cl(s.v/(1.7),.12,1)*D*dt;s.hd=wrap(s.hd+cl(e,-rt,rt));s.x+=Math.cos(s.hd)*s.v*dt;s.z+=Math.sin(s.hd)*s.v*dt;
    if(m.shore&&s.x>m.shore){s.x=m.shore;s.v*=Math.exp(-dt);if(!this.land){this.land=1;this.emit('msg',{txt:'El arrecife corta el paso. Da la vuelta',k:1});}}else if(this.land&&s.x<m.shore-150)this.land=0;
    const de=s.oDepth-s.depth,up=de<0;let r=(s.crash?1.15:.42+.2*Math.min(s.v,4))*(up?1.0:1);if(s.depth>16&&s.crash)r=1.5;let dd=cl(de*.6,-r,r);dd+=s.flood/100*.55;if(s.flood>85&&dd<0)dd*=.3;const was=s.depth;s.depth=Math.max(0,s.depth+dd*dt);if(was<=5&&s.depth>5)this.emit('dive');if(was>5&&s.depth<=5)this.emit('surface');s.maxD=Math.max(s.maxD,s.depth);
    if(m.bottom&&s.depth>m.bottom-4){s.depth=m.bottom-4;if(!this.gr){this.gr=1;this.emit('msg',{txt:'Tocamos fondo',k:1});}}
    if(s.depth>15.5&&s.oScope){s.oScope=0;}s.scope=cl(s.scope+(s.oScope?1:-1)*dt/3.2,0,1);
    const k=s.v/KN;if(sf){s.bat=Math.min(100,s.bat+dt*.09);s.o2=Math.min(100,s.o2+dt*4);}else{s.bat=Math.max(0,s.bat-dt*(.006+k*k*k*.00034));s.o2=Math.max(0,s.o2-dt*.022);}
    if(s.leaks){s.flood=Math.min(100,s.flood+dt*s.leaks*(.06+s.depth*.0009));s.fix=(s.fix||0)+dt*(s.silent?.6:1);if(s.fix>32){s.fix=0;s.leaks--;this.emit('msg',{txt:s.leaks?'Vía de agua taponada':'Vías de agua controladas'});}}else if(s.flood>0&&!s.silent)s.flood=Math.max(0,s.flood-dt*.35);
    if(s.depth>m.maxD){const o=(s.depth-m.maxD)/30;this.hurt(o*o*.9*dt,null,true);this.crk=(this.crk||0)-dt;if(this.crk<0){this.crk=2+this.r()*3;this.emit('creak',{k:1});if(this.r()<.12)this.addLeak();}}
    else if(s.depth>90){this.crk=(this.crk||5)-dt;if(this.crk<0){this.crk=5+this.r()*14*(160/s.depth);this.emit('creak',{k:s.depth/250});}}
    if(s.depth>s.crush-(100-s.hull)*.35)this.end('crush');
    // recarga
    if(this.reserve>0||this.tubes.some(t=>t.load>0)){if(!s.silent)for(const aft of[false,true]){let c=this.tubes.find(t=>t.aft==aft&&t.load>0);if(!c&&this.reserve>0){c=this.tubes.find(t=>t.aft==aft&&!t.ready);if(c){c.load=1e-6;this.reserve--;}}if(c){c.load+=dt/(aft?95:70);if(c.load>=1){c.load=0;c.ready=true;this.emit('loaded',{tube:this.tubes.indexOf(c)});}}}}}
  addLeak(){const s=this.s;if(s.leaks<5){s.leaks++;this.emit('leak');}}
  hurt(d,why,quiet){const s=this.s;if(d<=0)return;s.hull-=d;this.damageTaken+=d;if(!quiet&&d>5&&this.r()<d/22)this.addLeak();if(s.hull<=0){s.hull=0;this.end(why||'crush');}}
  torpStep(dt){for(const p of this.torps){if(p.end)continue;const px=p.x,pz=p.z;if(p.run>20){const e=wrap(p.g-p.hd),w=11*D*dt;p.hd=wrap(p.hd+cl(e,-w,w));}p.x+=Math.cos(p.hd)*p.v*dt;p.z+=Math.sin(p.hd)*p.v*dt;p.run+=p.v*dt;if(p.run>5000){p.end=1;this.emit('miss',{id:p.id});continue;}
      if((p.tk=(p.tk||0)+dt)>1){p.tk=0;p.trail.push([p.x,p.z]);}
      for(const k of this.ships){if(k.state=='sunk'||(k.sink>.55))continue;const dx=p.x-k.x,dz=p.z-k.z;if(Math.abs(dx)>k.L||Math.abs(dz)>k.L)continue;const c=Math.cos(k.hd),q=Math.sin(k.hd),l=dx*c+dz*q,w=-dx*q+dz*c;if(Math.abs(l)>k.L*.49||Math.abs(w)>k.W*.5*(1-Math.pow(Math.abs(2*l/k.L),3)*.8)+.8)continue;p.end=1;
        if(p.run<250){this.emit('dud',{near:1,x:p.x,z:p.z});break;}if(p.dud){this.emit('dud',{x:p.x,z:p.z});break;}this.hit(k,l/k.L,w>0?1:-1,p);break;}
      if(!p.end&&this.t-p.t0>p.eta+14&&!p.late){p.late=1;this.emit('miss',{id:p.id});}}
    this.torps=this.torps.filter(p=>!p.end||this.t-p.t0<400&&!p.end);}
  hit(k,l,side,p){k.hits++;this.hitsN++;k.hl=l;k.side=side;const dead=k.hits>=k.need&&k.state=='ok';this.emit('hit',{ship:k,l,side,x:p.x,z:p.z,dead});k.trimT=(k.trimT||0)+l*.05;k.listT=(k.listT||0)+side*(.05+this.r()*.05);
    if(k.kind=='tanker'||this.r()<.45||dead)k.burn=Math.min(1,k.burn+.55);
    if(dead){k.state='sinking';k.dur=k.kind=='battleship'||k.kind=='carrier'?95:k.kind=='tanker'?100:75;k.oSp=0;if(k.ai)k.ai.st='dead';if(k.target){this.sunk++;this.emit('sinking',{ship:k});}else this.emit('sinking',{ship:k});}
    else if(k.state=='ok'){k.oSp=k.base*(k.kind=='battleship'?.55:.25);k.crip=1;}
    this.raise(p.sx??this.s.x,p.sz??this.s.z,k);}
  raise(x,z,k){ // el ataque pone en alerta al grupo
    if(!this.alarm){this.alarm=true;this.emit('alert');if(this.m.late&&!this.m.late.done&&this.lateT==null)this.lateT=this.t+this.m.late.after;}
    for(const e of this.ships){if(e.state!='ok')continue;if(e.ai){const a=e.ai;if(a.st=='escort'||a.st=='back'||(a.st=='hunt'&&a.c<.2)){a.st='hunt';a.t=0;const er=420*(1.25-(this.m.skill||.5));a.est={x:x+(this.r()-.5)*2*er,z:z+(this.r()-.5)*2*er,vx:0,vz:0,d:40,t:this.t};}}
      else if(this.m.scatter&&hyp(e.x-x,e.z-z)>4000)continue; // navegan solos: los lejanos no se enteran
      else if(!e.crip&&e.base>0){const away=(this.r()<.5?-1:1)*(25+this.r()*30)*D;e.ev=this.t+220;e.tn=[this.t+15+this.r()*22,wrap((this.m.scatter?e.hd0:this.course)+away)];}}}
  shipStep(k,dt){k.sp+=(k.oSp-k.sp)*(1-Math.exp(-dt/(k.ai?9:35)));if(k.state=='sinking'){k.sink+=dt/k.dur;const p=k.sink;k.trim=(k.trimT||0)*(1+p*1.2)+Math.sign(k.hl||.1)*p*p*.28;k.list=(k.listT||0)*(1+p*3)+Math.sign(k.side||1)*p*p*(k.kind=='battleship'||k.kind=='carrier'?1.35:.35);if(k.magazine&&p>.62&&!k.boom){k.boom=1;this.emit('magazine',{ship:k});}if(p>=1){k.state='sunk';this.emit('sunk',{ship:k});}}
    else if(k.state=='ok'){k.trim+=((k.trimT||0)-k.trim)*dt*.05;k.list+=((k.listT||0)-k.list)*dt*.05;if(k.tn&&this.t>k.tn[0]){k.oHd=k.tn[1];if(!k.crip)k.oSp=k.base*1.12;k.tn=null;}if(k.ev&&this.t>k.ev&&!k.ai){k.ev=0;k.oHd=this.m.scatter?k.hd0:this.course;if(!k.crip)k.oSp=k.base;}}
    const e=wrap(k.oHd-k.hd),w=k.turn*D*dt*cl(k.sp/3,0,1);k.hd=wrap(k.hd+cl(e,-w,w));k.x+=Math.cos(k.hd)*k.sp*dt;k.z+=Math.sin(k.hd)*k.sp*dt;if(this.m.shore)k.x=Math.min(k.x,this.m.shore+100);}
  spotted(k,dt){ // vigías: superficie o periscopio
    const s=this.s,v=this.vis,{r}=this.rel(k);let R=0;if(s.depth<9){const asp=Math.abs(Math.sin(Math.atan2(s.z-k.z,s.x-k.x)-s.hd));R=(this.m.radar&&!k.ai?Math.min(v.surf,v.see*.5):v.surf)*(.55+.45*asp)*(.75+.35*s.v/(8.7));}else if(s.scope>.3&&s.depth<14.5)R=v.scope*(.7+Math.max(0,s.v/KN-2)*.16);
    if(r<R)k.spot+=dt*(1.6-r/R)/(s.depth>9?26:k.ai?9:16);else k.spot=Math.max(0,k.spot-dt*.03);return k.spot>=1;}
  escStep(k,dt){const a=k.ai,s=this.s,{r}=this.rel(k),skill=this.m.skill||.5;a.t=(a.t||0)+dt;
    const see=this.spotted(k,dt);if(see){if(a.st=='escort'||a.st=='back'){this.emit('seen',{ship:k});this.raise(s.x,s.z,k);}a.st=a.st=='attack'?'attack':'hunt';a.est={x:s.x,z:s.z,vx:Math.cos(s.hd)*s.v,vz:Math.sin(s.hd)*s.v,d:Math.max(12,s.depth),t:this.t};a.c=Math.max(a.c,.6);a.t=0;}
    const est=a.est,ex=est?est.x+est.vx*(this.t-est.t):0,ez=est?est.z+est.vz*(this.t-est.t):0;
    // ASDIC y escucha
    a.ping-=dt;if(a.ping<=0){const act=a.st!='escort'&&a.st!='back';a.ping=act?(r<700?1.7:2.9):7;const bear=Math.abs(wrap(Math.atan2(s.z-k.z,s.x-k.x)-k.hd)),kn=k.sp/KN,dead=Math.max(70,s.depth*1.15+30);
      if(act&&r<2600)this.emit('ping',{ship:k,r});
      if(s.depth>7){let p=0;if(r>dead&&r<1500&&bear<115*D&&kn<21){const asp=.45+.55*Math.abs(Math.sin(Math.atan2(s.z-k.z,s.x-k.x)-s.hd));p=(act?.92:.11)*(1.12-r/1500)*asp*(.55+.6*skill)*(s.depth>150?.6:s.depth>90?.8:1);}
        const n=this.noise();if(r<n*2600&&kn<17&&r>dead*.6)p=Math.max(p,(act?.7:.12)*(1-r/(n*2600))*(.5+skill));
        if(this.m.bottom&&s.depth>this.m.bottom-9)p*=.6;
        if(this.r()<p){a.c=Math.min(1,a.c+.34);const er=(10+r*.05)*(1.5-skill),dv=(this.r()-.5)*2;a.est={x:s.x+(this.r()-.5)*2*er,z:s.z+(this.r()-.5)*2*er,vx:Math.cos(s.hd)*s.v*(1+dv*.25),vz:Math.sin(s.hd)*s.v*(1+dv*.25),d:cl(s.depth+(this.r()-.5)*2*(16+s.depth*.22)*(1.5-skill),15,/19(39|40)/.test(this.m.date)?150:170),t:this.t};if(act)this.emit('contact',{ship:k,r});if(!act&&a.c>.6){this.emit('seen',{ship:k,sonar:1});this.raise(s.x,s.z,k);a.st='hunt';a.t=0;}}
        else a.c=Math.max(0,a.c-(r<dead?.05:.13));}}
    if(a.st=='escort'){const g=this.guide&&this.guide.state!='sunk'?this.guide:this.ships.find(q=>!q.ai&&q.state=='ok')||k;const dx=k.sx-this.guide.sx,dz=k.sz-this.guide.sz,rot=this.course-this.guide.oHd0||0;const wv=Math.sin(this.t*.03+a.phase)*160;const c=Math.cos(this.course),q=Math.sin(this.course);const tx=g.x+dx-q*wv+c*280,tz=g.z+dz+c*wv+q*280;const d=hyp(tx-k.x,tz-k.z);k.oHd=Math.atan2(tz-k.z,tx-k.x);k.oSp=cl(g.sp+(d-280)*.03,g.sp*.6,g.sp*1.5+1.5);if(g.state!='ok'&&g.sp<2){a.w=(a.w||a.phase)+dt*.012;k.oHd=Math.atan2(g.z+Math.sin(a.w)*900-k.z,g.x+Math.cos(a.w)*900-k.x);k.oSp=6;}}
    else if(a.st=='hunt'){const d=hyp(ex-k.x,ez-k.z);if(d>700){k.oHd=Math.atan2(ez-k.z,ex-k.x);k.oSp=(k.kind=='corvette'?16:28)*KN;if(d<1300)k.oSp=16*KN;}else{a.w=(a.w??a.phase)+dt*.02;const R=180+a.t*1.7;k.oHd=Math.atan2(ez+Math.sin(a.w)*R-k.z,ex+Math.cos(a.w)*R-k.x);k.oSp=11*KN;}
      if(a.c>.5&&est&&this.t-est.t<8&&s.depth>7&&a.dc>0){a.st='attack';a.t=0;this.emit('attackrun',{ship:k});}
      a.tot=(a.tot||0)+dt;if(a.t>(d>700?500:240)||(a.tot>520&&a.c<.5)){a.st='back';a.c=0;a.tot=0;this.emit('lost',{ship:k});}}
    else if(a.st=='attack'){const sinkT=est.d/3.4,lx=ex+est.vx*sinkT*.8,lz=ez+est.vz*sinkT*.8,d=hyp(lx-k.x,lz-k.z);k.oHd=Math.atan2(lz-k.z,lx-k.x);k.oSp=(d<500?17:14)*KN;if(k.kind=='corvette')k.oSp=15*KN;
      if(d<45||(d<110&&Math.abs(wrap(k.oHd-k.hd))>1.2)){this.drop(k,est.d);a.st='run';a.t=0;}if(a.t>150){a.st='hunt';a.t=0;}}
    else if(a.st=='run'){k.oHd=k.hd;k.oSp=16*KN;if(a.t>38){a.st='hunt';a.t=60;a.c*=.6;}}
    else if(a.st=='back'){a.st='escort';}
    // artillería y embestida
    if(s.depth<8&&r<4500&&(see||k.spot>.6||a.c>.9)){a.gun-=dt;if(a.gun<=0){a.gun=k.kind=='corvette'?7:4.5;const h=this.r()<.20*(1.05-r/4500);this.emit('gun',{ship:k});if(h){this.emit('shell',{x:s.x,z:s.z,hit:1});this.hurt(13+this.r()*12,'gun');}else this.emit('shell',{x:s.x+(this.r()-.5)*r*.09,z:s.z+(this.r()-.5)*r*.09});}}
    if(r<20&&s.depth<11.5){this.emit('ram');if(s.depth<8.5)this.hurt(120,'ram');else if(s.scopeOk){s.scopeOk=false;s.oScope=0;this.hurt(22,'ram');this.emit('msg',{txt:'¡Nos ha pasado por encima! Periscopio destruido',k:2});}}}
  drop(k,d){const a=k.ai,n=Math.min(a.dc,k.kind=='corvette'?6:7),c=Math.cos(k.hd),q=Math.sin(k.hd);a.dc-=n;this.emit('drop',{ship:k});for(let i=0;i<n;i++){const thr=i%3==1?-1:i%3==2?1:0,lag=i*1.1;this.dcs.push({x:k.x-c*k.L*.5+c*k.sp*lag-q*thr*34+(this.r()-.5)*10,z:k.z-q*k.L*.5+q*k.sp*lag+c*thr*34+(this.r()-.5)*10,y:-lag*3.4,set:Math.max(15,d+(i%2?-1:1)*(4+this.r()*9)),v:3.4});}}
  // pasar por debajo de un casco a cota periscópica
  bump(){const s=this.s;for(const k of this.ships){if(k.ai||k.state=='sunk')continue;const dx=s.x-k.x,dz=s.z-k.z,c=Math.cos(k.hd),q=Math.sin(k.hd),l=dx*c+dz*q,w=-dx*q+dz*c,dr=k.L>150?10.5:8.5;if(Math.abs(l)<k.L*.5&&Math.abs(w)<k.W*.5+2){if(s.depth<dr-1){if(this.t-(this.bt||-99)>6){this.bt=this.t;this.emit('ram');this.hurt(s.depth<5?70:38,'ram');}}if(s.depth<dr+5&&s.scope>.3&&s.scopeOk){s.scopeOk=false;s.oScope=0;this.emit('ram');this.hurt(10,'ram');this.emit('msg',{txt:'El casco del barco ha arrancado el periscopio',k:2});}}}}
  dcStep(dt){for(const c of this.dcs){c.y+=c.v*dt;if(c.y>0&&!c.sp){c.sp=1;this.emit('splash',{x:c.x,z:c.z});}if(c.y>=c.set){c.end=1;const s=this.s,dx=c.x-s.x,dz=c.z-s.z,al=cl(dx*Math.cos(s.hd)+dz*Math.sin(s.hd),-30,30),d=hyp(dx-Math.cos(s.hd)*al,dz-Math.sin(s.hd)*al,c.set-s.depth);this.emit('dc',{x:c.x,z:c.z,y:c.set,d});if(d<6)this.hurt(60+this.r()*45,'dc');else if(d<30)this.hurt(38*Math.pow((30-d)/24,1.6),'dc');}}this.dcs=this.dcs.filter(c=>!c.end);}
  hunted(){return this.ships.filter(k=>k.ai&&k.state=='ok'&&['hunt','attack','run'].includes(k.ai.st));}
  rules(dt){const s=this.s,m=this.m;this.zigT-=dt;if(this.zigT<0&&!this.alarm&&this.guide.base>0&&!m.scatter){this.zigT=170+this.r()*160;if(m.ships.length>1){const c=this.guide0??(this.guide0=this.course);this.course=wrap(c+(this.r()-.5)*34*D);for(const k of this.ships)if(!k.ai&&k.state=='ok')k.oHd=this.course;}}
    for(const k of this.ships)if(!k.ai&&k.state=='ok'&&this.spotted(k,dt)&&!this.alarm){this.emit('seen',{ship:k});this.raise(s.x,s.z,k);}
    if(this.lateT!=null&&this.t>this.lateT){this.lateT=null;const l=m.late,b=this.r()*2*Math.PI,x=l.r?s.x+Math.cos(b)*l.r:l.x,z=l.r?s.z+Math.sin(b)*l.r:l.z;const k=this.mk({kind:l.kind,x,z,name:l.name||'destructor',hd:Math.atan2(s.z-z,s.x-x)/D,sp:l.sp||20,escort:true,opt:l.opt||{radar:false,camo:0,g:'#7b8488',seed:4}},this.ships.length);k.ai.st='hunt';k.ai.est={x:s.x+(this.r()-.5)*1200,z:s.z+(this.r()-.5)*1200,vx:0,vz:0,d:20,t:this.t};this.ships.push(k);this.emit('newship',{ship:k,txt:l.txt});}
    if(m.fog&&!this.fogOn&&this.t>m.fog.from){this.fogOn=1;this.emit('msg',{txt:m.fog.txt,k:1});}
    if(!this.done&&this.sunk>=m.need){this.done=true;this.doneT=this.t;if(m.late?.done)this.lateT=this.t+m.late.after;this.emit('objective');}
    if(this.done){const h=this.hunted(),near=this.ships.some(k=>k.ai&&k.state=='ok'&&this.rel(k).r<1400);const pend=this.lateT!=null||this.ships.some(k=>k.state=='sinking'&&k.sink<.97);if(this.t-this.doneT>28&&!h.length&&!pend&&!near)this.end('win');else if(this.t-this.doneT>28&&h.length&&h.every(k=>this.rel(k).r>3800))this.end('win');}
    else{const live=this.torps.some(p=>!p.end);if(this.ammo()==0&&!live)this.end('ammo');const left=this.ships.filter(k=>k.target&&k.state=='ok');// perdidos los que ya no se pueden alcanzar: se acaba si los demás no bastan para cumplir
      const near=left.filter(k=>{const{r,b}=this.rel(k);return!(r>9500||(r>6500&&Math.abs(wrap(k.hd-b))<1.2&&k.sp>4));});if(left.length&&!live&&near.length<m.need-this.sunk)this.end('gone');}
    if(s.flood>=100||(s.bat<=0&&s.o2<=0)){if(!this.blow){this.blow=true;this.emit('msg',{txt:'¡Hay que emerger! Soplando lastres',k:2});}s.oDepth=0;s.crash=false;if(s.flood>95){s.flood=95;s.leaks=0;}s.depth=Math.max(0,s.depth-dt*1.4);if(s.depth<1)this.end(this.ships.some(k=>k.ai&&k.state=='ok'&&this.rel(k).r<6000)?'capture':'crush');}}
  end(r){if(this.over)return;if(r!='win'&&this.done&&r=='gone')return;this.over=r;this.emit('over',{r});}
}
