# 21 · Landings (2026-10-10 / 11)

Mismo sistema y reglas que las landings de Academy (`14-diseno-landings.md`), con los datos de la empresa: **Catálogo 321** (productos y servicios), **Propiedades**, proyectos y landings libres. Se llama simplemente «Landings» (Marketing → Landings). Solo páginas (`/l/<slug>`), nunca subdominios.

## Tres ejes que NO se mezclan
| Eje | Qué decide | Dónde |
|---|---|---|
| **Diseño** (estilo) | Cómo se ve. 10, cada uno de «otro artista» | `src/components/landings/<Diseno>.tsx`, registro en `registro.ts`, lista en `src/lib/landings/disenos.ts` |
| **Ángulo** | Qué se quiere lograr y cómo se cuenta: vender unidades, levantar fondos, presentar un proyecto, vender/arrendar propiedad, servicio, producto | `ANGULOS` en `src/lib/landings/tipos.ts` |
| **Fuente** | De dónde salen los datos (Catálogo 321, Propiedades, escritos a mano) | `src/lib/landings/fuentes.ts` |
Ejemplo: «presentación de proyecto en estilo Minimalista para levantar fondos» o el mismo proyecto «en estilo Lujo para vender unidades».

## Diseños (10)
Editorial · Alta conversión · Minimalista · Lujo · Corporativo · Aurora · Vibrante · Kraft · Tecnológico · Sereno. Cada uno recibe el mismo `KitLanding` (`kit.tsx`: `Formulario`, `Foto`, `Reveal`, `Contador`, `heroRef`, `abrir`, `wa()`) y pone `<SeccionesAngulo>` (`bloques.tsx`) con SU contenedor de sección y SU tema: la estructura de la página es del diseño, el contenido de cada sección de datos se adapta al tema. Las fuentes de los 10 se cargan en `src/app/l/layout.tsx`.

## Ángulos y sus secciones de datos
- `vender_unidades` (botón «reservar»): unidades con precio y disponibilidad, plan de pagos, planos, avance, amenidades, ubicación, equipo, documentos.
- `levantar_fondos` (botón «dossier»): estructura de inversión (ticket mínimo, plazo, uso de fondos), hitos, planos, ubicación, equipo, documentos, **riesgos y aviso legal obligatorios**. No se publica con frases que garanticen rentabilidad o digan «sin riesgo» (`PROHIBIDO_INVERSION`). El aviso base es genérico: revisarlo con un abogado; captar fondos de terceros está regulado.
- `presentar_proyecto`, `propiedad`, `servicio`, `producto`: acción cotizar o visita; secciones según `ANGULOS[x].bloques`.
Todos esos datos los escribe una persona (editor `src/app/marketing/landings/DatosAngulo.tsx`); la IA solo redacta titulares, beneficios, para quién, proceso, preguntas y botón, y un **borrador de riesgos generales** en fondos. Nunca inventa unidades, precios, hitos, cifras ni testimonios.

## Piezas
- SQL 050 (`sql/050_landings.sql`): `landings` (slug, tipo, **angulo**, fuente, estilo, objetivo, textos en `landing` jsonb, token de vista previa) y `landings_metricas` (vistas, clics, envíos por día y titular; función `landing_sumar`). La marca está en `academy_config` clave `marca_landings`.
- `src/lib/landings/`: `tipos.ts`, `fuentes.ts` (`fichaDe`: precio/fotos se leen del origen), `servidor.ts` (slug, vista previa, `verificarPublicacion` por ángulo, datos públicos), `ia.ts` (costo antes; guía por ángulo), `disenos.ts`.
- Público: `/l/<slug>` (`?vp=<token>` vista previa privada que no guarda nada; `?estilo=` y `?titular=n` solo ahí). Formulario → `POST /api/publico/landing` → `upsertLeadByPhone` (UTM y campos del ángulo en Notas «Campo: valor» y Actividad) + evento Lead (CAPI). Vistas/clics: `/api/publico/landing/evento`.
- Admin: Marketing → Landings (`/marketing/landings`).
- **Pixel de Meta: uno solo para todas las landings** (`LANDINGS_PIXEL_ID`; si no está, usa `META_PIXEL_ID`, el de 321). Cada evento lleva `content_ids` = slug, `content_category` = tipo y `titular_variante`, así se separa el rendimiento de cada landing dentro del mismo Pixel. Academy tiene el suyo (`ACADEMY_PIXEL_ID`).

## Referencias revisadas (2026-10-10)
`midudev/mcp-higgsfield-landing` (video que avanza con el scroll entre fotos; reglas «no inventar nada» y marcador de pendientes), `elayadesign/ai-design-skills` (skill de landing: preguntas previas, estructura, copy de conversión y sistema visual centralizado), `oso95/scroll-world` (MIT; recorrido por scroll con video generado: posible mejora para presentar proyectos), guías de EstatePass para preventas (planos con medidas, renders, hitos de obra, credenciales del constructor) y el principio de «una sola fuente de datos» de los skills de materiales para inversionistas. No hay repos abiertos de calidad para preventa; las ideas se aplicaron en los ángulos.

## Pendiente
Video por scroll para proyectos (solo con imágenes de Higgsfield según la regla de Byron; evaluar), calculadora de plan de pagos, mapa propio, dominio (solo páginas, sin subdominios).

## Scroll journey (2026-10-11)

Casilla «Scroll journey» en la pestaña **Landing** del editor (`landing.viaje`). Funciona en los 10 diseños y en cualquier ángulo: el recorrido (2 a 8 fotos con título y texto, solo imágenes) pasa a pantalla completa justo antes de las demás secciones del ángulo, con zoom lento por foto, barra de avance y «Desliza para recorrer». Sin la casilla, el recorrido sigue siendo un bloque dentro de la sección (comportamiento anterior). Con «reducir movimiento» se muestra como lista. Implementación: `Viaje` en `src/components/landings/bloques.tsx` (escena `position: fixed`, porque `sticky` no funciona con el `overflow` del body). Los pasos se editan con `PasosRecorrido` (`DatosAngulo.tsx`), con «Armar con mis fotos». El ejemplo de «Presentar proyecto» ya viene con el viaje activado.

Recursos revisados: scroll-world (oso95, MIT: cámara que vuela por escenas con video; aquí se adapta a imágenes), mcp-higgsfield-landing (midudev: scrub por scroll con GSAP/Lenis, póster de cada clip, `prefers-reduced-motion` → solo imágenes), ai-design-skills (elayadesign: intake + estructura + copy + sistema visual), skills de MengTo (cinematic-scroll-storytelling / scroll-world-storytelling: 5-7 escenas y una acción final). No hay un repo abierto específico de inmobiliario; lo útil es el patrón.

## Nueva landing en 3 pasos y borrar (2026-10-11)

`Nueva` (marketing/landings/page.tsx): 1) origen (Proyecto propio · Producto · Servicio · Propiedad) con buscador y lista con foto/precio/n.º de fotos del Catálogo 321 o Propiedades (`listarFuentes` ahora trae precio, fotos, descripción y ubicación); 2) los 6 ángulos siempre visibles: los que no aplican al origen salen atenuados con el motivo y se sugiere el que corresponde; 3) nombre. Resumen «Así quedará» a la derecha. La lista tiene papelera por fila (una publicada no se borra).
