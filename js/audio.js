// Todo el sonido se sintetiza con Web Audio: motores, mar, alarma, torpedos, ASDIC, hélices, cargas y crujidos del casco.
const cl=(x,a,b)=>x<a?a:x>b?b:x;
export class Sound{
  constructor(){this.on=true;this.ctx=null;}
  // iOS calla Web Audio con el iPhone en silencio salvo que la página se declare de reproducción
  session(){try{if(navigator.audioSession)navigator.audioSession.type=this.on?'playback':'auto';}catch{}}
  start(){this.session();if(this.ctx){if(this.ctx.state!='running')this.ctx.resume?.()?.catch?.(()=>{});return;}const A=globalThis.AudioContext||globalThis.webkitAudioContext;if(!A)return;let c;try{c=this.ctx=new A();}catch{return;}
    this.master=c.createGain();this.master.gain.value=this.on?.9:0;const cp=c.createDynamicsCompressor();cp.threshold.value=-14;cp.ratio.value=5;cp.attack.value=.004;cp.release.value=.3;this.master.connect(cp);cp.connect(c.destination);
    // "agua": lo exterior pasa por aquí y se apaga al sumergirse
    this.out=c.createBiquadFilter();this.out.type='lowpass';this.out.frequency.value=9000;this.out.connect(this.master);
    const n=c.sampleRate*3,mk=f=>{const b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);f(d);return b;};this.white=mk(d=>{for(let i=0;i<n;i++)d[i]=Math.random()*2-1;});this.brown=mk(d=>{let y=0;for(let i=0;i<n;i++){y=(y+.02*(Math.random()*2-1))/1.02;d[i]=y*3.5;}for(let i=0;i<4000;i++){const k=i/4000;d[i]=d[i]*k+d[n-4000+i]*(1-k);}});
    // reverberación metálica del interior
    const ir=c.createBuffer(2,c.sampleRate*1.6,c.sampleRate);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<d.length;i++){const t=i/c.sampleRate;d[i]=(Math.random()*2-1)*Math.exp(-t*4.2)*(1+.6*Math.sin(t*1300+ch))*.5;}}this.rev=c.createConvolver();this.rev.buffer=ir;const rg=c.createGain();rg.gain.value=.5;this.rev.connect(rg);rg.connect(this.master);
    this.loops();if(c.state!='running')c.resume?.()?.catch?.(()=>{});}
  toggle(v){this.on=v;this.session();if(this.master)this.master.gain.setTargetAtTime(v?.9:0,this.ctx.currentTime,.05);}
  noise(buf,dest,f,q,type='bandpass',loop=true){const c=this.ctx,s=c.createBufferSource();s.buffer=buf;s.loop=loop;const b=c.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const g=c.createGain();g.gain.value=0;s.connect(b);b.connect(g);g.connect(dest);s.start(0,Math.random()*2);return{s,b,g};}
  osc(type,f,dest,g0=0){const c=this.ctx,o=c.createOscillator();o.type=type;o.frequency.value=f;const g=c.createGain();g.gain.value=g0;o.connect(g);g.connect(dest);o.start();return{o,g};}
  loops(){const c=this.ctx;this.sea=this.noise(this.white,this.out,520,.5);this.sea2=this.noise(this.brown,this.out,240,.4,'lowpass');this.wind=this.noise(this.white,this.out,900,2.2);this.under=this.noise(this.brown,this.master,130,.5,'lowpass');
    // diésel: ruido grave con golpeteo de cilindros
    this.dz=this.noise(this.brown,this.master,170,.8,'lowpass');this.dzm=c.createGain();this.dz.g.disconnect();this.dz.g.connect(this.dzm);this.dzm.connect(this.master);this.dl=this.osc('sawtooth',8,this.dzm.gain,.45);this.dz2=this.osc('triangle',56,this.dzm,0);
    // motores eléctricos: zumbido fino
    this.e1=this.osc('sawtooth',110,c.createGain(),0);const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=420;this.e1.g.disconnect();this.e1.g.connect(f);f.connect(this.master);this.e2=this.osc('sine',331,this.master,0);this.e3=this.osc('sine',662,this.master,0);
    // hélices del escolta
    this.sc=this.noise(this.white,this.master,340,.9);this.scp=c.createStereoPanner?c.createStereoPanner():c.createGain();this.scm=c.createGain();this.scm.gain.value=.4;this.sc.g.disconnect();this.sc.g.connect(this.scm);this.scm.connect(this.scp);this.scp.connect(this.master);this.scl=this.osc('sine',4,this.scm.gain,.55);this.scr=this.noise(this.brown,this.scp,90,.8,'lowpass');
    // mercante lejano
    this.mr=this.noise(this.brown,this.master,110,1,'lowpass');this.mrm=c.createGain();this.mr.g.disconnect();this.mr.g.connect(this.mrm);this.mrm.connect(this.master);this.mrl=this.osc('sine',1.6,this.mrm.gain,.7);
    // torpedo en marcha, agua que entra, periscopio
    this.tp=this.osc('sawtooth',420,c.createGain(),0);const tf=c.createBiquadFilter();tf.type='bandpass';tf.frequency.value=900;tf.Q.value=4;this.tp.g.disconnect();this.tp.g.connect(tf);tf.connect(this.master);this.tpn=this.noise(this.white,this.master,2400,3);this.lk=this.noise(this.white,this.master,3200,.6);this.pm=this.osc('sawtooth',90,c.createGain(),0);const pf=c.createBiquadFilter();pf.type='lowpass';pf.frequency.value=700;this.pm.g.disconnect();this.pm.g.connect(pf);pf.connect(this.master);}
  set(p,v,t=.25){p.setTargetAtTime(v,this.ctx.currentTime,t);}
  // estado continuo
  update(sim,view,dt){if(!this.ctx)return;const S=(p,v,t)=>this.set(p,v,t);const cin=!sim;if(cin){S(this.sea.g.gain,.10+.05*Math.sin(this.ctx.currentTime*.5));S(this.sea2.g.gain,.5);S(this.wind.g.gain,.014);S(this.out.frequency,9000);S(this.dz.g.gain,.35);S(this.dz2.g.gain,.03);for(const k of['e1','e2','e3','tp','pm'])S(this[k].g.gain,0);for(const k of['sc','scr','mr','tpn','lk','under'])S(this[k].g.gain,0);return;}
    const s=sim.s,kn=s.v/.5144,sf=s.depth<5,T=this.ctx.currentTime;const ext=view=='bridge'?1:view=='peri'?.5:.25;const u=cl(s.depth/14,0,1);
    S(this.out.frequency,sf?(view=='bridge'?9000:1400):Math.max(200,900-s.depth*8));S(this.sea.g.gain,(sf?.16:.05*(1-Math.min(1,s.depth/40)))*ext*(1+.4*Math.sin(T*.55)));S(this.sea2.g.gain,(sf?.5:.3*(1-Math.min(1,s.depth/60)))*ext);S(this.wind.g.gain,view=='bridge'?.03+.012*Math.sin(T*.9):0);S(this.under.g.gain,sf?0:.22+.12*u);
    S(this.dz.g.gain,sf&&kn>.5?.20+kn*.022:0);S(this.dz2.g.gain,sf&&kn>.5?.05:0);S(this.dl.o.frequency,4+kn*.62);S(this.dz2.o.frequency,40+kn*2.4);
    const e=!sf&&kn>.3?(s.silent?.16:.35+kn*.12):0;S(this.e1.g.gain,.045*e);S(this.e1.o.frequency,58+kn*17,.8);S(this.e2.g.gain,.012*e);S(this.e2.o.frequency,190+kn*46,.8);S(this.e3.g.gain,.006*e);S(this.e3.o.frequency,382+kn*92,.8);
    // escolta más cercano
    let n=null,nr=1e9,m=null,mr=1e9;for(const k of sim.ships){if(k.state=='sunk')continue;const{r}=sim.rel(k);if(k.ai&&k.state=='ok'){if(r<nr){nr=r;n=k;}}else if(k.sp>1&&r<mr){mr=r;m=k;}}
    const hear=sf?.25:s.scope>.5?.6:1;if(n){const d=Math.hypot(nr,s.depth),g=cl(1-d/3200,0,1)**2.2*hear,k=n.sp/.5144;S(this.sc.g.gain,g*.42*cl(k/14,.35,1.4));S(this.scr.g.gain,g*.9);S(this.sc.b.frequency,240+k*13);S(this.scl.o.frequency,2+k*.26);if(this.scp.pan){const rel=sim.rel(n).b-s.hd;S(this.scp.pan,cl(Math.sin(rel)*.85,-1,1));}}else{S(this.sc.g.gain,0);S(this.scr.g.gain,0);}
    if(m){const g=cl(1-mr/4200,0,1)**2*hear;S(this.mr.g.gain,g*.75);S(this.mrl.o.frequency,1+m.sp*.16);}else S(this.mr.g.gain,0);
    const q=sim.torps.filter(p=>!p.end).pop();if(q){const g=Math.exp(-q.run/650);S(this.tp.g.gain,.05*g);S(this.tp.o.frequency,520-120*Math.min(1,q.run/900));S(this.tpn.g.gain,.025*g);}else{S(this.tp.g.gain,0);S(this.tpn.g.gain,0);}
    S(this.lk.g.gain,s.leaks?.035+.018*s.leaks:s.flood>5?.006:0);S(this.pm.g.gain,Math.abs(s.oScope-s.scope)>.03&&!sf?.035:0,.05);S(this.pm.o.frequency,s.oScope?104:88,.2);
    // cronómetro durante la carrera del torpedo
    if(q&&q.eta){const sec=Math.floor(sim.t);if(sec!=this.sec){this.sec=sec;this.click(2600,.03);}}}
  env(g,a,pk,d,t0=0){const t=this.ctx.currentTime+t0;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,pk),t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);return t+a+d;}
  tone(f,type,pk,a,d,{t0=0,f2,dest,rev=0}={}){const c=this.ctx,o=c.createOscillator(),g=c.createGain();o.type=type;const t=c.currentTime+t0;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+a+d);o.connect(g);g.connect(dest||this.master);if(rev){const r=c.createGain();r.gain.value=rev;g.connect(r);r.connect(this.rev);}const e=this.env(g,a,pk,d,t0);o.start(t);o.stop(e+.05);return{o,g};}
  burst(buf,f,q,type,pk,a,d,{t0=0,f2,rev=0,dest}={}){const c=this.ctx,s=c.createBufferSource();s.buffer=buf;s.loop=true;const b=c.createBiquadFilter();b.type=type;b.Q.value=q;const t=c.currentTime+t0;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+a+d);const g=c.createGain();s.connect(b);b.connect(g);g.connect(dest||this.master);if(rev){const r=c.createGain();r.gain.value=rev;g.connect(r);r.connect(this.rev);}const e=this.env(g,a,pk,d,t0);s.start(t,Math.random()*2);s.stop(e+.05);}
  click(f=1800,g=.05){this.burst(this.white,f,6,'bandpass',g*3,.002,.03);}
  ui(){if(this.ctx)this.click(1500,.045);}
  bell(n=9,gap=.17){for(let i=0;i<n;i++)for(const[f,g,d]of[[1180,.10,.35],[2210,.07,.22],[3170,.05,.16],[4630,.025,.1]])this.tone(f*(1+.002*(i%2)),'sine',g,.002,d,{t0:i*gap,rev:.35});}
  gong(){for(const[f,g]of[[233,.16],[311,.08],[587,.05],[932,.03]])this.tone(f,'sine',g,.004,1.6,{rev:.4});}
  creak(k=.5){const f=70+Math.random()*130,n=1+(Math.random()*3|0);for(let i=0;i<n;i++){const t0=i*(.25+Math.random()*.3),d=.5+Math.random()*1.1;const c=this.ctx,o=c.createOscillator(),m=c.createOscillator(),mg=c.createGain(),g=c.createGain(),b=c.createBiquadFilter();o.type='sawtooth';m.type='square';const t=c.currentTime+t0;o.frequency.setValueAtTime(f,t);o.frequency.linearRampToValueAtTime(f*(Math.random()<.5?1.5:.7),t+d);m.frequency.setValueAtTime(11+Math.random()*24,t);mg.gain.value=f*.5;m.connect(mg);mg.connect(o.frequency);b.type='bandpass';b.frequency.value=380+Math.random()*700;b.Q.value=7;o.connect(b);b.connect(g);const r=c.createGain();r.gain.value=.8;g.connect(this.master);g.connect(r);r.connect(this.rev);const e=this.env(g,.08,.45+.75*k,d,t0);o.start(t);m.start(t);o.stop(e+.1);m.stop(e+.1);}}
  boom(k,d0=0){ // carga de profundidad: chasquido, golpe y temblor
    this.click(3800,.05*k+.02);const t0=.09+d0;this.burst(this.white,2600,.7,'lowpass',.9*k,.002,.16,{t0,f2:300,rev:.5*k});this.burst(this.brown,260,.6,'lowpass',2.6*k,.006,1.5+k,{t0,f2:48,rev:.4*k});this.tone(74,'sine',.9*k,.004,.9,{t0,f2:26});this.burst(this.brown,150,.5,'lowpass',1.0*k,.3,3.5,{t0:t0+.15});
    if(k>.45){for(let i=0;i<9;i++)this.burst(this.white,1800+Math.random()*4200,9,'bandpass',.25*k*Math.random(),.002,.05+Math.random()*.1,{t0:t0+.1+Math.random()*.7,rev:.3});for(let i=0;i<4;i++)this.tone(300+Math.random()*900,'triangle',.05*k,.003,.4,{t0:t0+.05+Math.random()*.3,rev:.6});}}
  event(e,sim,view){if(!this.ctx)return;const s=sim?.s,sf=s&&s.depth<5;switch(e.type){
    case'alarm':this.bell(16,.13);this.burst(this.white,900,.7,'bandpass',.35,.8,5.5,{t0:1.2,f2:260,rev:.2});break;
    case'dive':this.burst(this.white,1500,.5,'bandpass',.30,.6,5,{f2:220,rev:.2});this.burst(this.brown,320,.6,'lowpass',1.1,1.2,5);break;
    case'surface':this.burst(this.white,2200,.5,'bandpass',.32,.3,3.4,{rev:.2});this.burst(this.brown,600,.5,'lowpass',1.1,.4,3);break;
    case'battle':this.gong();setTimeout(()=>this.ctx&&this.gong(),900);break;
    case'fire':this.burst(this.white,1700,.8,'bandpass',.5,.01,1.1,{f2:320,rev:.4});this.tone(95,'sine',.8,.006,.5,{f2:38,rev:.3});this.burst(this.brown,400,.6,'lowpass',1.6,.02,1.4,{t0:.05});break;
    case'hit':{const r=sim.rel(e.ship).r,dl=Math.min(2.2,r/(sf?340:1500)),g=cl(1.25-r/3500,.35,1.1);this.tone(60,'sine',.8*g,.01,1.6,{t0:dl,f2:24,rev:.4});this.burst(this.brown,480,.5,'lowpass',2.4*g,.01,3.2,{t0:dl,f2:60,rev:.5});this.burst(this.white,900,.6,'lowpass',.35*g,.01,1.2,{t0:dl,f2:200});break;}
    case'sinking':for(let i=0;i<5;i++)setTimeout(()=>this.ctx&&this.creak(.75),2500+i*2300+Math.random()*900);this.burst(this.brown,260,.6,'lowpass',.9,3,14,{t0:3,f2:90,rev:.4});break;
    case'magazine':this.tone(46,'sine',1,.01,3.5,{f2:18,t0:.8});this.burst(this.brown,700,.5,'lowpass',3.4,.01,6,{t0:.8,f2:50,rev:.5});break;
    case'dud':this.tone(260,'triangle',.22,.003,.5,{rev:.7});break;
    case'ping':{const g=cl(1-e.r/2600,0,1)**1.5*(sf?.1:1);const f=1480;this.tone(f,'sine',.42*g+.008,.008,.16,{rev:.9});this.tone(f*1.003,'sine',.20*g,.02,1.5,{rev:1,t0:.05});if(e.r<900)this.tone(f*.997,'sine',.09*g,.01,.4,{t0:Math.min(.6,e.r/750),rev:.6});break;}
    case'splash':{const r=Math.hypot(e.x-s.x,e.z-s.z);if(!sf)this.burst(this.white,700,.9,'lowpass',.35*cl(1-r/900,0,1),.01,.45,{f2:220,rev:.3});break;}
    case'dc':{const k=cl(1.15-e.d/330,.05,1);this.boom(k,Math.min(.5,e.d/1500));break;}
    case'gun':{const r=sim.rel(e.ship).r;this.burst(this.brown,900,.5,'lowpass',3.2*cl(1-r/6000,.1,1)*(sf?1:.35),.004,.9,{t0:r/900,f2:80,rev:.2});break;}
    case'shell':if(e.hit)this.boom(.95);else this.burst(this.white,600,.6,'lowpass',.35,.01,.9,{t0:.6});break;
    case'ram':this.boom(1);for(let i=0;i<4;i++)this.creak(1);break;
    case'creak':this.creak(e.k);break;
    case'leak':this.burst(this.white,3000,.7,'bandpass',.35,.02,1.8,{rev:.3});break;
    case'loaded':this.burst(this.white,900,3,'bandpass',.18,.004,.12,{rev:.6});this.tone(190,'triangle',.14,.004,.25,{t0:.12,rev:.6});break;
    case'crush':this.boom(1);for(let i=0;i<8;i++)this.creak(1);break;}}
}
