# Juegos de Seguridad Minera - JRamos

App de estudio para una entrevista técnica de minería, basada en el Reglamento de Seguridad y Salud
Ocupacional en Minería (D.S. 024-2016-EM, edición 2026), con cada pregunta citada a su artículo.
Es una app web instalable (PWA) y **funciona sin internet** una vez cargada.

- **Frente de voladura (simulación):** recorres una labor hasta el frente; los elementos del reglamento
  (manga, ventilador, refugios, sostenimiento, taladros, mecha, etc.) van apareciendo y al tocarlos responden
  una pregunta. Lo que respondes se dibuja en la escena. Tras «Dar la orden de disparo» revisas la labor
  (gases, lavado, desatado, arcos, tiro fallado). 28 estaciones.
- **Semáforo de gases:** ves una lectura (por ejemplo «19.0 % de oxígeno») y decides si cumple. Rondas de 10, con tiempo opcional.
- **Preguntas por tema (91):** gases y ventilación, voladura y explosivos, diseño y sostenimiento, transporte,
  salud ocupacional, accidentes y emergencias, riesgo y controles, gestión y conceptos. Modos Quiz y Flashcards.
- **Repaso rápido:** examen de 10 al azar, conceptos de cajón, todo mezclado y repasar falladas.
- Tu progreso se guarda en el propio celular (no se envía a ningún lado).

## 1. Subirla a GitHub y publicarla como página

1. **Descomprime** el zip en tu computadora (GitHub no descomprime zips al subirlos).
2. En GitHub: **New repository** → nombre, por ejemplo `seguridad-minera` → **Public** → Create.
3. En el repositorio nuevo: **Add file → Upload files** y arrastra **el contenido** de la carpeta
   (`index.html`, `app.js`, `data.js`, `sim-data.js`, `sim.js`, `gas.js`, `styles.css`, `sw.js`, `manifest.webmanifest`, las carpetas `icons` y `screenshots`
   y el archivo `.nojekyll`). Debe quedar `index.html` en la raíz del repositorio, no dentro de otra carpeta.
   Pulsa **Commit changes**.
4. **Settings → Pages → Build and deployment → Source: Deploy from a branch →** rama `main`, carpeta `/ (root)` → **Save**.
5. Espera 1 o 2 minutos. Tu página quedará en:
   `https://TU-USUARIO.github.io/seguridad-minera/`

> Alternativa con terminal (si tienes git): dentro de la carpeta descomprimida ejecuta
> `git init && git add -A && git commit -m "Juegos de Seguridad Minera" && git branch -M main`
> `git remote add origin https://github.com/TU-USUARIO/seguridad-minera.git && git push -u origin main`
> y luego activa Pages como en el paso 4.

## 2. Instalarla en tu Android

1. Abre la dirección de tu página en **Chrome** (con internet) y espera unos segundos.
2. Pulsa **«Instalar en mi celular»** (aparece en la pantalla de inicio) o el menú **⋮ → «Instalar app»**.
   - **Evita «Agregar a la pantalla principal»**: eso solo crea un acceso directo con ícono pobre.
   - Si ya creaste ese acceso directo, quítalo (mantén presionado → Quitar) y vuelve a intentarlo.
3. El ícono amarillo del casco aparecerá en tu menú de aplicaciones. Ábrelo una vez con internet; después funciona en modo avión.
4. ¿No aparece «Instalar app»? En la pantalla de inicio toca **«¿No se instala? Diagnóstico»**: te dice qué falta (por ejemplo, si no se subió la carpeta `icons`).

## Actualizar una versión ya publicada

Sube de nuevo todos los archivos al repositorio (**Add file → Upload files**, sobrescribe los anteriores),
incluida la carpeta `screenshots`. Espera 1 o 2 minutos, abre la página en Chrome y ciérrala y ábrela otra vez
para que el celular descargue la versión nueva.

## 3. Si quieres editar las preguntas

Todo el banco está en `data.js` (la simulación usa esas mismas preguntas: `sim-data.js` solo dice dónde va cada una). Cada pregunta tiene la forma:

```js
{m:'n', t:'gases', q:'Pregunta', o:['Opción correcta','Distractor 1','Distractor 2','Distractor 3'], e:'Explicación', r:'Art. X'}
```

La **primera** opción siempre es la correcta (la app las baraja al mostrarlas). `t` es el tema: gestion, riesgo, emergencia, diseno, gases, salud, voladura o transporte.
Después de editar, cambia `VERSION` en `sw.js` (por ejemplo a `jr-seg-minera-v4`) para que los celulares
que ya la instalaron descarguen la versión nueva.

---
Material de estudio. Las referencias de artículo apuntan al reglamento; ante cualquier duda, consulta el texto oficial vigente.
