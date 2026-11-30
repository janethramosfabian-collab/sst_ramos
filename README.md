# Juegos de Seguridad Minera - JRamos

Quiz y flashcards (64 preguntas) para preparar una entrevista técnica de minería, basadas en el
Reglamento de Seguridad y Salud Ocupacional en Minería (D.S. 024-2016-EM, edición 2026).
Es una app web instalable (PWA) y **funciona sin internet** una vez cargada.

- **Conceptos de cajón (20):** peligro, riesgo, IPERC, jerarquía de controles, PETS/PETAR/ATS, accidentes, comité, etc.
- **Números clave (44):** oxígeno, aire por persona, ruido, polvo, voladura, polvorines, plazos, distancias, etc.
- Modos: Quiz, Flashcards, Examen rápido (10 al azar) y Repasar falladas.
- Tu progreso se guarda en el propio celular (no se envía a ningún lado).

## 1. Subirla a GitHub y publicarla como página

1. **Descomprime** el zip en tu computadora (GitHub no descomprime zips al subirlos).
2. En GitHub: **New repository** → nombre, por ejemplo `seguridad-minera` → **Public** → Create.
3. En el repositorio nuevo: **Add file → Upload files** y arrastra **el contenido** de la carpeta
   (`index.html`, `app.js`, `data.js`, `styles.css`, `sw.js`, `manifest.webmanifest`, la carpeta `icons`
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

1. Abre la dirección de tu página en **Chrome** (con internet).
2. Espera a ver el texto verde **«Listo para usar sin internet»** en la pantalla de inicio.
3. Pulsa **«Instalar en mi celular»** (si aparece) o el menú **⋮ → Instalar app / Agregar a la pantalla principal**.
4. Abre el ícono **Seg. Minera**. Desde ahí funciona en modo avión.

## 3. Si quieres editar las preguntas

Todo el banco está en `data.js`. Cada pregunta tiene la forma:

```js
{m:'n', q:'Pregunta', o:['Opción correcta','Distractor 1','Distractor 2','Distractor 3'], e:'Explicación', r:'Art. X'}
```

La **primera** opción siempre es la correcta (la app las baraja al mostrarlas).
Después de editar, cambia `VERSION` en `sw.js` (por ejemplo a `jr-seg-minera-v2`) para que los celulares
que ya la instalaron descarguen la versión nueva.

---
Material de estudio. Las referencias de artículo apuntan al reglamento; ante cualquier duda, consulta el texto oficial vigente.
