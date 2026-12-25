// Progreso y ajustes, guardados en localStorage. `done` son misiones cumplidas; `sunk`, objetivo hundido pero sin escapar.
const KEY='cota-periscopica';
const read=()=>{try{const v=JSON.parse(localStorage.getItem(KEY));return v&&typeof v=='object'?v:{};}catch{return{};}};
const merge=(a,b)=>{for(const k in b||{})a[k]={x:Math.max(a[k]?.x||0,b[k]?.x||0)};return a;};
const old=read();
export const save={snd:true,expert:false,q:null,...old,done:merge({},old.done),sunk:{...old.sunk}};
export let stored=true;
// Antes de escribir se suma lo que haya guardado otra pestaña, para no borrar misiones
export function store(){const o=read();merge(save.done,o.done);save.sunk={...o.sunk,...save.sunk};try{localStorage.setItem(KEY,JSON.stringify(save));stored=true;}catch{stored=false;}}
export function complete(id,expert){merge(save.done,{[id]:{x:expert?1:0}});store();try{navigator.storage?.persist?.()?.catch?.(()=>{});}catch{}}
export function sunk(id){save.sunk[id]=1;store();}
// En iOS la app de la pantalla de inicio no ve el localStorage de Safari: el progreso viaja en la dirección (?p=aylesbury.royaloak-x)
export const pack=()=>Object.entries(save.done).map(([k,v])=>k+(v.x?'-x':'')).join('.');
export function unpack(txt,ids){const d={};for(const t of(txt||'').split('.')){const[id,x]=t.split('-');if(ids.includes(id))d[id]={x:x=='x'?1:0};}if(Object.keys(d).length){merge(save.done,d);store();}}
