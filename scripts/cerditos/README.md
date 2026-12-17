# Los tres cerditos

La web usa los perfiles precalculados de Blender en `cerditos-profiles.js`. Three.js genera las figuras, las articula y dibuja la camisa de Tito en memoria. Para ejecutar el cuento basta con las dependencias habituales del proyecto. La versión nueva del lobo se selecciona con `bookId: 'cerditos'`.

## Regenerar los modelos y la lámina

Con Blender 4.5 y las dependencias de Node instaladas, ejecutar desde la raíz del repositorio. El estudio inicia una escena limpia dentro del proceso en segundo plano.

```sh
blender -b --factory-startup --python-exit-code 1 -P scripts/cerditos/perfiles.py
node scripts/cerditos/reparto.mjs
blender -b --factory-startup --python-exit-code 1 -P scripts/cerditos/estudio.py
blender -b --factory-startup --python-exit-code 1 -P scripts/cerditos/saludo.py
npm run check
```

El primer comando solo hace falta para modificar las secciones de las formas en `perfiles.py`. Los dos siguientes exportan las mallas de las cuatro figuras antes de fusionarlas y crean `Los-tres-cerditos.blend` y `Los-tres-cerditos.png` en `output/cerditos/`. En macOS se puede usar `/Applications/Blender.app/Contents/MacOS/Blender` como ejecutable.

El archivo de Blender incluye una colección por personaje, pivotes, materiales, cámara y luces de estudio. La animación interactiva se ejecuta en `stage.js`. El paso opcional de `saludo.py` añade un saludo editable de cinco segundos al archivo de Blender y genera `Saludo.mp4`. La escena de estudio utiliza iluminación propia. Los cambios manuales en esa escena se deben trasladar al código para que aparezcan en la web.
