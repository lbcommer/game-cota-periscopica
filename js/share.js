// Compartir logros: lámina dibujada en un canvas y menú nativo de compartir, con enlaces directos donde no exista.
export const URL_=new URL('./',location.href).href;const HOST=URL_.replace(/^https?:\/\/|\/$/g,'');
const W=1080,H=1350,CX=W/2,CY=478,R=400,INK='#e9dfc6',DIM='#aea486',GOLD='#d8c08a';
let bg=null;const back=()=>bg??=new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>{bg=null;r(null);};i.src='assets/share.jpg';});
// Foto por el periscopio. Hay que llamarla en la misma tarea que ha pintado el canvas WebGL
export function photo(cv,view,L){const k=cv.width/L.w,c=document.createElement('canvas'),d=Math.min(2*R,Math.round(2*view.R*k));c.width=c.height=d;c.getContext('2d').drawImage(cv,(view.cx-view.R)*k,(view.cy-view.R)*k,2*view.R*k,2*view.R*k,0,0,d,d);return c;}
function fit(g,t,y,size,max,col,wt=600){do g.font=`${wt} ${size}px BC, sans-serif`;while(g.measureText(t).width>max&&(size-=2)>20);g.fillStyle=col;g.fillText(t,CX,y);}
// o: {title, sub, stats:[[rótulo, valor]], img}
export async function card(o){const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),img=o.img||await back();
  const f=g.createLinearGradient(0,0,0,H);f.addColorStop(0,'#1b211f');f.addColorStop(1,'#07090a');g.fillStyle=f;g.fillRect(0,0,W,H);
  g.save();g.beginPath();g.arc(CX,CY,R,0,7);g.fillStyle='#0a1f29';g.fill();g.clip();if(img){const s=Math.min(img.width,img.height);g.drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,CX-R,CY-R,2*R,2*R);}
  const v=g.createRadialGradient(CX,CY,R*.62,CX,CY,R);v.addColorStop(0,'#0000');v.addColorStop(1,'#000c');g.fillStyle=v;g.fillRect(CX-R,CY-R,2*R,2*R);
  g.strokeStyle='#e9dfc680';g.lineWidth=2;g.beginPath();for(const s of[-1,1]){g.moveTo(CX+s*30,CY);g.lineTo(CX+s*R*.93,CY);g.moveTo(CX,CY+s*30);g.lineTo(CX,CY+s*R*.75);for(let i=1;i<7;i++){const q=s*i*R/7.5,t=i%2?7:14;g.moveTo(CX+q,CY-t);g.lineTo(CX+q,CY+t);}}g.stroke();g.restore();
  g.lineWidth=8;g.strokeStyle='#000';g.beginPath();g.arc(CX,CY,R+3,0,7);g.stroke();g.lineWidth=5;g.strokeStyle=GOLD;g.beginPath();g.arc(CX,CY,R+9,0,7);g.stroke();
  g.textAlign='center';g.textBaseline='alphabetic';fit(g,o.title,988,88,W-100,INK);fit(g,o.sub,1040,38,W-100,DIM);
  const n=o.stats.length,w=Math.min(330,(W-100)/n);o.stats.forEach(([a,b],i)=>{const x=CX+(i-(n-1)/2)*w;g.font='600 30px BC, sans-serif';g.fillStyle=DIM;g.fillText(a,x,1112);g.font='600 58px BC, sans-serif';g.fillStyle=INK;g.fillText(b,x,1168);});
  g.fillStyle='#6d5a33';g.fillRect(50,1208,W-100,2);fit(g,'Cota periscópica',1268,52,W-100,GOLD);fit(g,HOST,1312,32,W-100,DIM);
  const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.9));return b&&new File([b],'cota-periscopica.jpg',{type:'image/jpeg'});}
// 'ok' compartido o cancelado; 'no' si hay que enseñar los enlaces. El enlace va en el texto: con imagen, varias apps descartan el campo url
export async function send(file,text){if(!navigator.share)return'no';const full=`${text}\n${URL_}`;try{const d={files:[file],text:full};await navigator.share(file&&navigator.canShare?.(d)?d:{text,url:URL_});return'ok';}catch(e){return e?.name=='AbortError'?'ok':'no';}}
export async function copy(t){try{await navigator.clipboard.writeText(t);return true;}catch{return false;}}
export function links(file,text){const t=encodeURIComponent(text),u=encodeURIComponent(URL_),a=(h,n,x='target="_blank" rel="noopener"')=>`<a class="b" href="${h}" ${x}>${n}</a>`;
  return a(`https://wa.me/?text=${t}%20${u}`,'WhatsApp')+a(`https://t.me/share/url?url=${u}&text=${t}`,'Telegram')+a(`https://x.com/intent/post?text=${t}&url=${u}`,'X')+(file?a(URL.createObjectURL(file),'Guardar imagen','download="cota-periscopica.jpg"'):'')+'<button class="b" data-a="copy">Copiar texto</button>';}
