// En móvil se juega en vertical. Las tablets y el ordenador admiten las dos posiciones.
// Se mira la pantalla y no la ventana: una tablet pequeña con las barras del navegador se queda en unos 470 px de alto
const phone=()=>Math.min(screen.width,screen.height)<500&&matchMedia('(pointer:coarse)').matches;
// Con la pantalla partida, la ventana puede ser más ancha que alta con el móvil en vertical: por eso el ancho mínimo
export const sideways=()=>innerWidth>innerHeight&&innerWidth>=500&&phone();
// Solo funciona en Android a pantalla completa o instalado; en los demás casos falla sin consecuencias y queda el aviso
export function lock(){if(phone())try{screen.orientation?.lock?.('portrait')?.catch(()=>{});}catch{}}
