# CLAUDE.md

Cota periscópica: juego de submarinos en 3D para navegador, pensado para móvil y tablet. Diez misiones basadas en hundimientos reales. Se publica con GitHub Pages en <https://lbcommer.github.io/game-cota-periscopica/>.

## Ejecutar y comprobar

No hay compilación, dependencias ni tests automáticos. `python3 -m http.server 8000` y abrir <http://localhost:8000> (como archivo no funciona: son módulos ES).

Para comprobar cambios con Playwright:

- Definir `globalThis.MANUAL=1` antes de cargar (`addInitScript`): para el bucle, y el tiempo avanza solo con `GAME.tick(dt)`. Es mucho más rápido y repetible con WebGL por software.
- Esperar a `globalThis.READY`. Después, `GAME.act('start',0)` empieza una misión, `GAME.sim` es la simulación y `GAME.act('st','map')` pasa a la carta, que evita pintar en 3D.
- Para forzar un final: `GAME.sim.end('win')` y unos 2 s de `tick`.
- Mirar siempre vertical (390×664), ventana baja de ordenador (750×340, sin `hasTouch` ni `isMobile`) y tablet en las dos posiciones: la disposición cambia en `layout()` de `js/ui.js`.

## Arquitectura

- `js/sim.js`: reglas y física, sin gráficos ni DOM. Avisa de lo que pasa con sucesos (`emit`) que `onEvent` de `js/main.js` convierte en mensajes, sonido y efectos.
- `js/missions.js`: datos de las misiones. Metros y grados; norte = +x, este = +z. `PARTS` son las pestañas de la pantalla de misiones. Opcionales: `bottom` (fondo), `shore` (costa al norte), `ice`, `fog` (niebla que avanza), `radar` (los escoltas nos descubren aunque haya niebla), `scatter` (cada barco a su rumbo) y `late` (escolta que llega tras la alarma o, con `done`, al cumplir el objetivo).
- `js/main.js`: arranque, bucle, entrada y pantallas de texto. Los botones llevan `data-a="acción:valor"` y todos pasan por `act()`.
- `js/ui.js`: mandos, retículo y carta en canvas 2D.
- `js/world.js` (escena exterior), `ocean.js`, `sky.js`, `ships.js`, `fx.js`, `post.js`, `room.js` (sala de control).
- `js/audio.js`: todo el sonido es sintetizado; no hay archivos de audio.
- `js/rotate.js`: en móvil solo se juega en vertical. En apaisado, `turn()` de `js/main.js` pausa, tapa el juego con `#rot` y `tick` no avanza. Las tablets quedan fuera, y por eso el manifiesto no lleva `orientation`.
- `js/save.js`, `js/share.js`, `js/install.js`: progreso, compartir y pantalla de inicio.
- `lib/`: three.js incluido en el repositorio. No se edita.
- `tools/bake/`: código en C que genera las texturas `.webp` de `assets/`.

## Versión

- `js/version.js` es el único sitio con el número; el menú lo muestra en pequeño (`v1.1.0`).
- Cada cambio que llegue al jugador sube la versión y añade su entrada en `CHANGELOG.md`, en el mismo commit: el último número para arreglos, el del medio para novedades y el primero para cambios grandes. Los cambios solo de documentación o herramientas no la suben.

## Progreso guardado

- Clave `cota-periscopica` de `localStorage`. `done[id]={x}` es misión cumplida (`x:1` en experto) y `sunk[id]` es objetivo hundido sin haber escapado.
- Se guarda en el suceso `objective` si nadie persigue al submarino, y si no en `over` con victoria. No dejarlo para la pantalla final: llega al menos 28 s después y el jugador puede haber salido.
- Los `id` de las misiones están en las partidas guardadas: no cambiarlos. No quitar compatibilidad con partidas antiguas.

## Peculiaridades de iOS

- La app de la pantalla de inicio tiene un almacenamiento distinto del de Safari. El progreso pasa en la dirección (`?p=`), que solo se pone mientras se ven las instrucciones y solo se lee en la app instalada.
- Por eso en iOS **no** se enlaza el manifiesto (script de `index.html`): su `start_url` sustituiría a esa dirección.
- iOS no permite instalar con un botón; solo se pueden enseñar los pasos. En Android se usa `beforeinstallprompt`.
- `navigator.share` exige un toque reciente: la lámina se prepara al abrir la pantalla, no al pulsar.
- La foto de la lámina se copia del canvas WebGL en la misma tarea que lo pinta; más tarde saldría negra.

## Convenciones

- Textos, comentarios y mensajes de commit en español. Textos del juego breves, de tú y sobrios: son hechos reales con muertos, sin triunfalismo.
- JavaScript sin dependencias, en módulos ES y con estilo compacto. Rutas relativas, porque el juego vive en una subcarpeta.
- Las etiquetas `og:` de `index.html` llevan la dirección pública completa. Si cambia el dominio, hay que actualizarlas (y el `id` del manifiesto).
- El rendimiento en móvil manda: evitar trabajo por fotograma y archivos grandes.
