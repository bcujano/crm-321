# HANDOFF · Sitio web de 321

> Lo vigente de esta área, lo más nuevo arriba. **Una sesión que trabaja en esta área escribe aquí** (sección nueva arriba,
> con fecha y «LEER si…»), no en `docs/HANDOFF.md`. Reglas entre sesiones: `CLAUDE.md` → «Trabajo entre sesiones».

## §0.24 · 2026-10-30 (noche) — Maqueta v8 y fotos en HD (LEER si tocas fotos del sitio o la maqueta)

- **v8 de `paysage.html`** (revisión de Byron): solo servicios inmobiliarios, desarrollo y cargotectura de lujo (nada de tecnología ni IA);
  tarjetas que giran en «Lo que nadie hace» (color al frente, foto coherente atrás); vuelve el efecto del cursor; entregables = 6
  inmobiliarios; Todo 321 con fondos de color, «Desarrollo inmobiliario» e **iAcademy**. Detalle: doc 40 «v8».
- **Fotos HD:** 18 fotos ampliadas x4 con Real-ESRGAN local en `public/sitio/fotos/hd/` (`scripts/sitio/upscale.py`, ~5 min c/u en CPU,
  modelo ONNX fuera del repo: `imgdesignart/realesrgan-x4-onnx`). La maqueta prueba banco → HD → original.
  `scripts/sitio/fotos-hd.mjs` cambia en el **borrador** del CRM cada foto con versión HD ya desplegada (no publica).
  Comparación: `docs/capturas/hd-antes-despues.jpg`. Una foto que ya venía borrosa (Gas Plaza 02) mejora poco: pedir foto real.
- **Pendiente de Byron:** cifras de la landing Flipping, export de Revit, fotos reales del banco y la decisión de «Publicar».

## §0.23 · 2026-10-30 — Sitio web de 321: maquetas + panel en el CRM (LEER si tocas el sitio, sus landings o «Sitio web»)

- Detalle completo: [`40-sitio-web-321.md`](40-sitio-web-321.md) (todo el recorrido de diseño y las decisiones de Byron, §7–§10 y lo de abajo).
- **Rama `sitio-321-panel`** (worktree `.claude/worktrees/sitio-321-panel`, para no cruzarse con la sesión de reels que trabaja en
  `C:\dev\crm-321`). **SQL 093 pegado por Byron (30-oct); rama unida a `main` el 30-oct** (ver verificación en producción abajo).
- **Maquetas aprobadas como dirección** (HTML sueltos, no producción): `docs/maquetas/paysage.html` (sitio: entrada 3D de Le Paysage
  + 11 capítulos) y `docs/maquetas/flipping.html` (landing modelo de un negocio). Servir con `python -m http.server` desde la raíz del repo.
  Descartadas (no volver): `quito-viva.html` («parece videojuego»), `galeria.html`, `cabina.html`, `direcciones-sitio-321.html`.
- **Banco de fotos:** `public/sitio/fotos/` + `LEEME.md` (qué foto va en cada carpeta). Las maquetas usan la del banco si existe.
- **Panel (fase 0):** CRM → Marketing → **Sitio web** (`/marketing/sitio-web`, solo admin/superadmin), API `/api/sitio`,
  esquema único en `lib/sitio/esquema.ts` (el panel dibuja y el servidor limpia con la misma lista), lecturas en `lib/lecturas-sitio.ts`,
  3 términos nuevos en el glosario. Borrador → «Publicar» (lo publicado solo cambia con ese botón). **SQL 093** (`sql/093_sitio_empresa.sql`)
  crea `sitio_empresa` y siembra el borrador de 321 con el contenido de la maqueta. Pegado: 1 fila (321), 8 negocios, sin publicar; la llave pública recibe 401.
- Verificado: `tsc` y `next build` limpios; `scripts/sitio/prueba-esquema.mts` 7/7 (la semilla pasa la limpieza sin perder nada,
  descarta lo ajeno, rechaza enlaces no https, «qué falta» cuenta bien); en el navegador con sesión temporal (borrada): sin SQL muestra
  «Falta pegar el SQL 093»; con datos simulados, las 12 pestañas se dibujan y «Guardar» manda el cambio. **No verificado:** guardar y
  publicar contra la tabla real.
- **En producción (30-oct, `main`):** `scripts/sitio/prueba-produccion.mjs` **9/9** sin navegador (401 sin sesión, GET con los 8
  negocios, «qué falta», guardar sin perder nada y sin publicar, firma y subida real de foto, foto visible, rechaza no-imagen); usuario
  temporal y foto de prueba borrados. **Sin probar a propósito:** «Publicar» (cambia lo público; lo decide Byron).
  La carpeta principal `C:\dev\crm-321` (sesión de reels) quedó detrás de `main`: debe hacer `git pull` antes de su próximo commit.
- **Reglas de Byron (memoria):** lujo pero cercano, nunca videojuego; el sitio es **solo 321** (Academy solo con cursos inmobiliarios);
  321 es **desarrolladora** (también construye por encargo; el método «primero vendemos, después construimos» es para proyectos propios);
  Cargotectura → `crm.321archlab.com/proyectos`; flipping/split son **servicios** para el inversionista, terrenos **en aportación**;
  corretaje exclusivo 5 % en todos los portales (Plusvalía). Ninguna cifra inventada: honorarios, plazos e inversión mínima los pone Byron.
- **Siguientes pasos:** (1) Byron pega el 093 y revisa el panel; (2) fase 1: el sitio público en `src/app/sitio` leyendo lo publicado
  (rewrite de host de `321archlab.com`), con la maqueta como diseño; (3) una landing por negocio con la plantilla de flipping;
  (4) modelo de Revit (FBX/glTF/IFC) para el 3D y la elevación SVG para «Del plano a la obra».

