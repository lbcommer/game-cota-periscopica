# Cota periscópica

Juego de navegador para móvil y tablet: mandas un submarino alemán de la Segunda Guerra Mundial en diez misiones basadas en hundimientos reales (Aylesbury, Norness, Royal Oak, convoy SC 7, Courageous, Barham, los petroleros de Aruba, convoy PQ 17, Eagle y convoy ONS 5).

## Jugar en local

No necesita compilación. Hay que servir la carpeta por HTTP (abrir `index.html` como archivo no funciona):

```sh
python3 -m http.server 8000
```

Después abre <http://localhost:8000>.

## Estructura

- `index.html`, `css/`: página e interfaz.
- `js/sim.js`, `js/missions.js`: simulación y misiones.
- `js/world.js`, `js/ocean.js`, `js/sky.js`, `js/ships.js`, `js/fx.js`, `js/post.js`, `js/room.js`: gráficos.
- `js/audio.js`: sonido sintetizado con Web Audio.
- `js/ui.js`, `js/main.js`: interfaz, controles y bucle del juego.
- `js/rotate.js`: posición vertical en móvil.
- `js/version.js`, `CHANGELOG.md`: número de versión y cambios de cada una.
- `js/save.js`: progreso y ajustes en `localStorage`.
- `js/share.js`: lámina de logros y menú de compartir.
- `js/install.js`, `manifest.webmanifest`: añadir el juego a la pantalla de inicio.
- `assets/`: texturas de explosiones, humo y espuma, e imágenes para compartir.
- `tools/bake/`: código que genera esas texturas (`sh tools/bake/build.sh`).

## Licencias de terceros

- [three.js](https://threejs.org), licencia MIT (`lib/three-LICENSE.txt`).
- Tipografía Barlow Condensed, SIL Open Font License (`fonts/LICENSE-BarlowCondensed.txt`).
