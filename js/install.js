// Añadir el juego a la pantalla de inicio: aviso nativo donde existe e instrucciones en iOS.
import {pack,unpack} from './save.js';
const ua=navigator.userAgent;
export const ios=/iPhone|iPad|iPod/.test(ua)||(navigator.platform=='MacIntel'&&navigator.maxTouchPoints>1);
const android=/Android/.test(ua);
// Los navegadores dentro de otras apps (Instagram, TikTok…) no pueden añadir a inicio
const inapp=/FBAN|FBAV|Instagram|TikTok|musical_ly|BytedanceWebview|Line\/|Twitter|Snapchat|LinkedInApp|; wv\)/.test(ua)||(ios&&!/Safari\//.test(ua));
export const standalone=()=>navigator.standalone===true||['standalone','fullscreen'].some(m=>matchMedia(`(display-mode:${m})`).matches&&!document.fullscreenElement);
let ev=null,done=false;
export const canInstall=()=>!standalone()&&!done&&(!!ev||ios||android);
export function watch(change){addEventListener('beforeinstallprompt',e=>{e.preventDefault();ev=e;change();});addEventListener('appinstalled',()=>{ev=null;done=true;change();});}
// Devuelve true si el navegador ha mostrado su propio aviso
export async function prompt(){if(!ev)return false;const e=ev;ev=null;try{await e.prompt();done=(await e.userChoice).outcome=='accepted';return true;}catch{return false;}}
// iOS guarda en el icono la dirección que haya en ese momento; solo lleva el progreso mientras se ven las instrucciones
export function carry(on){if(!ios||standalone())return;const p=on&&pack();history.replaceState(null,'',location.pathname+(p?'?p='+p:''));}
export function receive(ids){const p=new URLSearchParams(location.search).get('p');if(p==null)return;if(standalone())unpack(p,ids);history.replaceState(null,'',location.pathname);}
const SHARE='<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Compartir"><path d="M12 15V3M8 6.5 12 2.5l4 4M7 10H5v11h14V10h-2"/></svg>';
export function steps(){
  if(inapp)return{open:true,html:`<p>Estás en el navegador de otra app, y desde aquí no se puede añadir a inicio.</p><ol><li>Copia el enlace.</li><li>Ábrelo en <b>${ios?'Safari':'Chrome'}</b> y vuelve a pulsar «Añadir a inicio».</li></ol>`};
  if(ios)return{html:`<ol><li>Pulsa ${SHARE} <b>Compartir</b> en el navegador. Si no lo ves, está dentro del botón <b>•••</b>.</li><li>Baja por la lista y elige <b>Añadir a pantalla de inicio</b>. Puede estar en «Ver más».</li><li>Pulsa <b>Añadir</b> y abre el juego desde su icono.</li></ol><p>Las misiones que ya has cumplido se copian al icono si lo añades con esta pantalla abierta.</p>`};
  return{html:'<ol><li>Abre el menú del navegador (<b>⋮</b>).</li><li>Elige <b>Añadir a pantalla de inicio</b> o <b>Instalar aplicación</b>.</li><li>Abre el juego desde su icono.</li></ol>'};}
