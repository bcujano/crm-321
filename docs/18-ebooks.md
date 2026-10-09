# 18 · Ebooks de Academy · 4 niveles (aprobados por Byron el 2026-10-06)

> Pedido de Byron: Academy debe poder crear ebooks «súper pro», de básicos a premium, con portada y todo lo que hace valioso a un ebook. **Cada curso que se crea puede generar su ebook del nivel que se elija**, para entregarlo como **material gratuito al inicio o al final** del curso, o como **producto final** para Hotmart, Amazon, etc. Se usa la habilidad vectorial (`16-diseno-vectorial.md`) para la portada y los gráficos.

## Niveles
| Nivel | Nombre | Qué incluye | IA | Estado |
|---|---|---|---|---|
| 1 | Básico | Portada tipográfica vectorial, índice con páginas reales, un capítulo por módulo (objetivos, temas, práctica), sobre el autor, siguiente paso | No ($0) | **Hecho** |
| 2 | Estándar | Todo lo anterior + portada con foto (sin letras encima), bienvenida y cierre, por capítulo: idea clave, resumen, lista de verificación y reflexión; encabezados y recuadros del estilo elegido | Sí (modelo económico, ≈ $0,004 por ebook de 5 capítulos) | **Hecho** |
| 3 | Pro | + por capítulo: recorrido del curso y 3 cifras (conteos reales de la malla), proceso en pasos, comparación sin/con el método, ejercicio con renglones, plantilla imprimible; glosario | Sí (≈ $0,009 por ebook de 5 capítulos) | **Hecho** (2026-10-07) |
| 4 | Premium | + portadilla, página legal, «Cómo usar», apertura de cada capítulo, bonos (tarjeta de ideas clave y plan de acción, armados con lo que ya dice el curso), página de autor con foto, contraportada; **5 archivos**: PDF de lectura, **PDF 6×9 in para Amazon KDP** (sin portada, márgenes 0,625 in), **EPUB 3**, portada 2:3 de 1600×2400 y **mockup 1080×1080 para anuncios** | Sí (≈ $0,009) | **Hecho** (2026-10-07) |

## Cómo funciona
- **Pestaña «Ebooks»** en cada curso (`components/academy/TabEbooks.tsx`): elige nivel y estilo (los 10 de las landings), ve el costo de IA **antes** de generar (se manda `max_usd` y el servidor se niega si el costo real superaría lo aceptado), genera, abre/copia el enlace y marca «material gratis al inicio / al final» (`contenido.ebook_entrega`).
- **API** `GET|POST /api/academy/cursos/[id]/ebook` (administradores y facilitadores del curso).
- **Motor** `src/lib/ebook/`: `contenido.ts` (datos del curso: malla, landing, speaker, marca), `redactar.ts` (IA solo desde el nivel 2; reglas: usa solo lo que dice el curso, sin cifras, precios ni promesas; descarta lo que traiga montos; costo en `ia_uso` como `academy_ebook`), `pdf.ts` (pdfkit: tipografías TTF incrustadas, texto seleccionable, portada del generador vectorial a sangre, índice con páginas reales, recuadros, casillas y botones con enlace a WhatsApp con la referencia `ACA-<curso>`), `index.ts` (orquesta, sube a Storage `academy-medios/ebooks/…` y registra en `academy_medios` con `tipo='documento'`, `uso='ebook'`; aparece también en la Biblioteca).
- **Portada**: plantilla nueva `portada` y formato `ebook` (1080×1620, 2:3) del generador de Marketing; el nivel 1 usa la plantilla `titular`.
- **Tamaño de página** 400×600 pt (2:3), cómodo en celular. Para Amazon KDP (6×9 in, márgenes y sangrado) se hará en el nivel 4.

## Pendiente
1. Nivel 4: falta la **cubierta completa para KDP en tapa blanda** (portada + lomo + contraportada con el ancho según páginas); hoy se entrega la portada 2:3 y el PDF interior. Verificar EPUB en Kindle Previewer y Apple Books.
2. ~~Entrega automática~~ **Hecha**: el agente da el enlace dentro de la conversación si la inscripción está confirmada (inicio) o el curso terminó (fin).
3. ~~Ficha de venta~~ **Hecha** (pestaña Ebooks: título, subtítulo, descripción, 7 palabras clave, categorías y lista para publicar; ≈ $0,002). El precio lo decide la persona.
4. ~~Un ebook por curso gratis~~ **Hecho** (23, nivel Estándar, entrega «al terminar»; `scripts/academy-banco/ebooks-banco.mts`).
5. Verificar el PDF en lectores reales (Kindle, Apple Books) y a 390 px en el celular.

## Pruebas
`scripts/ebook-prueba.mts [1|2] [estilo]` genera los PDFs del Taller en `tmp-ebook/` (el nivel 2 gasta ≈ $0,004 de IA). Para ver las páginas: PyMuPDF (`pymupdf`) y PIL.

**Archivos del nivel Premium**: PDF de lectura, PDF KDP 6×9 in, **cubierta completa KDP** (ancho = 2×6 in + lomo páginas×0,002252 in + sangrado), EPUB 3, portada 2:3 y mockup 1080×1080.

## Autor, logo y vista previa (2026-10-09)
- **Autor**: por defecto el facilitador del curso (`academy_facilitadores`: nombre, cargo, biografía y foto); opciones: la marca de la academia o un autor personalizado. **Logo**: el de Configuración → Marca (claro para fondos claros, blanco para oscuros) o uno propio del ebook. **Solo el superadmin** pone autores personalizados y logos propios (`/api/academy/logo` y `accion: 'config'` lo exigen); admin y operador eligen facilitador o marca y el logo es el del sistema.
- **Vista previa** (pestaña Ebooks de cada curso): portada y PDF de lectura tal como saldrían, sin IA ni archivos; el texto de IA aparece como ejemplo hasta pedir el **borrador** (se paga una vez y queda en `contenido.ebook_redaccion`, válido mientras no cambie la malla). «Generar el definitivo» reutiliza el borrador (costo 0).
