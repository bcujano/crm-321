# 16 · Diseño vectorial (Marketing) · piezas de anuncio

> Herramienta del CRM grande, no de Academy: vive en **Marketing → Diseño vectorial** (`/marketing/vectorial`). Academy la usa desde la ficha del curso → pestaña de anuncios → «Crear anuncio con el precio y las fechas de hoy» (`/marketing/vectorial?curso=<id>`). Creada el 2026-10-05 por pedido de Byron: *«que el sistema grande tenga la habilidad de generar vectoriales, y ese conocimiento de diseño debes dejarlo para que el sistema use en la generación de contenido con IA»*.

## 0 · Actualización 2026-10-06 (pedido de Byron)
- **Sirve para todo lo que se publicita:** cursos de Academy, propiedades (`properties`), administración Airbnb (`propiedades_admin`), productos y servicios del Catálogo 321 (`catalogo_321`). Código: `src/lib/marketing/base-anuncio.ts` (`listarFuentes()` y `baseAnuncio(fuente, id)`; el curso delega en `lib/academy/anuncio-vectorial.ts`). API: `GET ?fuentes=1` y `GET ?fuente=<curso|propiedad|airbnb|catalogo>&id=<id>`; `POST proponer` acepta `fuente` y `fuente_id`. La pantalla tiene un selector agrupado y una tira de fotos de la galería de cada fuente. Para sumar otra fuente: una rama en `baseAnuncio` y otra en `listarFuentes`.
- **Estilos = los 10 de las landings** (`src/lib/vectorial/estilos.ts`, mismos ids que `ESTILOS_LANDING`): paleta, tipografía (Anton, Cormorant, IBM Plex, Space Grotesk, Bricolage, Courier Prime + Caveat, JetBrains Mono, Newsreader, Fraunces, Inter), decoración propia (círculos, aurora, filetes dorados, rejilla, bloques con sombra dura, papel con cinta, terminal, filetes de tinta, suizo, hojas) y forma del botón. Casilla «usar el acento de mi marca». Sin estilo → colores de la marca (`lookDeMarca`). Los logos se eligen por fondo claro u oscuro (`logo_url` / `logo_oscuro_url`).
- **Foco de la foto** (`datos.foco`): `arriba` (personas) o `centro` (edificios, productos). Los cursos usan `arriba`; el resto, `centro`.
- **Marca de la empresa** (INMO, catálogo): hoy en constante `MARCA_EMPRESA` de `base-anuncio.ts` (con `MARCA_NOMBRE` opcional). **Pendiente:** moverla a configuración editable para que otra empresa la cambie sin tocar código.
- **Error resuelto en el camino:** `toPathData` de opentype.js genera `NaN` con ciertos decimales y cortaba el texto (visible en botones). Los trazados se serializan a mano (`aD()` en `texto.ts`). No volver a `toPathData`.
- Pruebas nuevas: `scripts/vectorial-estilos.mts` (una pieza del Taller en los 10 estilos) y `scripts/vectorial-fuentes.mts` (una pieza de cada fuente real).

## 1 · Qué hace
Arma piezas de anuncio listas para Meta con plantillas: **SVG editable** (el texto está convertido a trazados, así se ve igual en Illustrator, Canva o Meta sin instalar tipografías) y **PNG** (lo que Meta acepta). Sin IA en el dibujo: es código determinista. 4 plantillas × 3 formatos.

| Plantilla | Para qué | Regla propia |
|---|---|---|
| `oferta` | Curso o producto con foto, precio, fecha y botón | La foto va sola arriba: **nunca letras sobre la foto** |
| `titular` | Una promesa con tipografía enorme | — |
| `cifra` | Un número que impacta | **Exige fuente**: sin `fuente_dato` no se genera (reglas C y F) |
| `lista` | Hasta 4 beneficios numerados | — |

Formatos (`lib/vectorial/tipos.ts`): cuadrado 1080×1080, vertical 1080×1350 (feed 4:5), historia 1080×1920 (zonas seguras de 270 px arriba y abajo = 14 %).

## 2 · Dónde está
- Motor: `src/lib/vectorial/` — `texto.ts` (texto → trazados con opentype.js, composición letra por letra con kerning acotado; el maquetador de opentype.js no soporta las ligaduras de Inter), `plantillas.ts` (las 4 plantillas y la «pila» que achica todo en bloque si no cabe), `color.ts` (contraste WCAG, puro: también lo usa el navegador), `imagen.ts` (logo y foto incrustados; las fotos se reducen a 1080 px JPEG con `sharp`; solo `https` público o `public/`), `index.ts` (`componer()` y `aPng()` con `@resvg/resvg-js`), `fuentes/` (Inter, Fraunces y Space Grotesk, TTF con licencia OFL).
- API: `src/app/api/marketing/vectorial/route.ts` — `GET ?info=1`, `GET ?curso=<id>`, `POST {accion:'componer'|'proponer'}`. Acepta sesión de INMO o de Academy.
- Pantalla: `src/app/marketing/vectorial/page.tsx` (vista previa en vivo, descarga PNG, SVG o los 3 formatos, lecturas en `lib/lecturas-vectorial.ts`, ayudas en `lib/glosario.ts`: `pieza_vectorial`, `zona_segura`, `contraste_texto`, `fuente_cifra`, `propuesta_ia`).
- Prellenado desde Academy: `src/lib/academy/anuncio-vectorial.ts` (marca de `academy_config.marca`, etapa de precio vigente, precio publicado, precio anterior, fecha corta, lugar, foto del hero —**no** el flyer—, cuenta regresiva). **Todo sale de la base.** Cuando se unifique el precio publicado (HANDOFF B-2) hay que cambiar `publicado()` en ese archivo por la función única.
- Empaquetado: `next.config.ts` (`@resvg/resvg-js` externo y `outputFileTracingIncludes` para tipografías y logos).
- Pruebas: `scripts/vectorial-prueba.mts` (ejemplos) y `scripts/vectorial-curso.mts` (con el Taller real, solo lectura). Salen a `tmp-vectorial/` (ignorada por git).

## 3 · El conocimiento de diseño para la IA
`src/lib/vectorial/conocimiento.ts` es **la única fuente** de las 12 reglas (una idea por pieza, jerarquía de tres niveles, titular ≤ 9 palabras, contraste ≥ 4,5, sin texto sobre foto, zonas seguras, un botón con verbo y destino, números reales con fuente, precio publicado = tarjeta y efectivo = descuento, vectorial y PNG 1080, variantes 3×, español con tildes).
- `REGLAS_DISENO` → lo lee la pantalla.
- `promptDiseno()` → bloque de texto que **toda IA del sistema que proponga piezas debe incluir en su mensaje de sistema**. Hoy lo usa `lib/vectorial/ia.ts` (`proponerTextos`: 3 propuestas de titular/subtítulo/etiqueta/botón/puntos, ≈ $0,0006 con `gpt-4.1-mini`, registrado en `ia_uso` como `marketing_vectorial`, con tope mensual). **Pendiente de enganchar:** el motor de contenido del repo hermano `postpro-321` (Python en Railway) y el generador de contenido IA de Marketing (`/api/contenido-ia`), que deben consumir estas reglas (hoy no están en este repo).
- La IA **solo redacta**: si devuelve montos (`$`, USD, %) o «recargo», el texto se descarta y se avisa. Precios, fechas y días los pone el sistema.

## 4 · Cómo agregar una plantilla o un formato
1. Formato: una línea en `FORMATOS` (`tipos.ts`) con medidas y zonas seguras.
2. Plantilla: función en `plantillas.ts` con la firma `({ f, m, d, logo, foto }) => string`, registrada en `DIBUJAR`, y su entrada en `PLANTILLAS` (`tipos.ts`). Usar `pila()` para apilar elementos (achica en bloque si no caben) y `bloque()` para texto (achica antes que cortar).
3. Si la plantilla impone una regla, validarla dentro (como `cifra` con su fuente) y anotarla en la tabla de arriba.
4. Probar con `scripts/vectorial-prueba.mts`, mirar los PNG a tamaño real y subir los cambios a `post-` etiqueta.

## 5 · Límites conocidos
- Sin ligaduras tipográficas ni interletraje (letter-spacing); el texto se compone letra por letra.
- Tres tipografías (Moderna/Inter, Editorial/Fraunces, Tecnológica/Space Grotesk). Agregar otra = copiar su TTF a `fuentes/` y registrarla en `texto.ts`.
- Foto: se recorta anclada arriba (los rostros suelen estar arriba). Si un día hace falta otro foco, agregar un campo `foco` a `DatosAnuncio`.
- Falta (ideas para después): carrusel de varias láminas, video, guardar piezas generadas en el CRM (hoy se descargan), logo propio de INMO/321 como marca predefinida.

## Marca editable, piezas guardadas y carrusel (2026-10-08)
- **Marca de la empresa**: se edita en Marketing → Diseño vectorial → Marca → «Guardar como marca de la empresa» (clave `marca_empresa` en `academy_config`; ya no está escrita en el código). La usan las fuentes propiedad, Airbnb y catálogo.
- **Guardar en mi biblioteca**: PNG + SVG en el almacenamiento (`marketing/piezas/…`) con un índice JSON (las 200 últimas); la pantalla muestra las últimas.
- **Carrusel**: una lámina por línea (`titular | subtítulo`), misma marca y estilo, numeradas «1/N», botón en la última; formatos cuadrado y vertical; se descargan las láminas o se guardan.
- Las reglas de diseño (`lib/vectorial/conocimiento.ts`) también llegan al motor de contenido (`scripts/exportar-diseno-motor.mts` → `postpro-321/motor/skills/diseno-piezas.md`), a `post-pro` y al diseñador de cursos.
