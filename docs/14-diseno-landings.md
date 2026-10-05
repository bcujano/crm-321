# 14 · Diseño de landings de cursos (guía operativa)

> **Leer antes de tocar `LandingCurso.tsx` o cualquier pieza de venta de Academy.** Investigación del 2026-10-04 + decisiones de Byron.
> Fuentes con nivel de confianza distinto: las cifras de blogs de proveedores son orientativas, no verdades. Lo que importa es el patrón, no el número exacto.

## 1 · Decisiones de Byron (mandan sobre todo lo demás)
- **Ningún texto sobre la foto del hero.** Ni degradado con nombre, ni «Speaker», ni leyenda. La foto va limpia.
- **Los datos primordiales (fecha, duración) van en piezas flotantes jerárquicas, cerca del centro de la foto, no pegadas a los bordes.**
- Reglas del producto en `CLAUDE.md` (A–I) siguen vigentes: términos con ayuda, lecturas, ningún número escrito por IA, UI en español con tildes.
- Evitar el 6 % de recargo en botones; el recargo se explica en la pantalla de pago (ya hecho).
- Estilo «Kraft» sin «como el flyer». El sistema es replicable: nada de nombres de empresa en el código.

## 2 · Lo que dice la investigación (patrones que se repiten)
1. **El hero responde 3 preguntas en 3 segundos:** ¿es para mí?, ¿qué gano?, ¿puedo confiar? → titular (6–12 palabras, **transformación, no tema**), subtítulo (15–25 palabras), **un** CTA principal, foto/video.
2. **Titular = resultado.** «Aprende a comunicarte con la IA para vender más» > «Taller de prompting». (Un caso citado: +127 % cambiando tema por resultado; tómese como orientativo.)
3. **Rostro humano real > stock.** Páginas con fotos auténticas puntúan más en confianza. El speaker real es nuestro mejor activo: nunca ilustrarlo.
4. **Texto sobre imagen = riesgo de legibilidad** (contraste mínimo WCAG 4.5:1; NN/g y Smashing lo desaconsejan salvo con capa sólida). Solución nuestra: foto limpia + texto fuera de la foto.
5. **CTA:** botón de ≥48 px de alto, verbo de acción, color de máximo contraste de la página, repetido: hero → tras la prueba social → barra fija en móvil. Más del 60 % del tráfico pagado es móvil.
6. **CTA fijo en móvil:** en pruebas A/B publicadas sube la conversión móvil entre 3 % y 25 % (rango amplio; depende del sitio). Debe aparecer cuando el hero sale de pantalla (ya lo hacemos).
7. **Urgencia solo si es real.** Contadores con fecha verdadera rinden (9–40 % citado); los falsos destruyen confianza. Nuestro contador usa el cierre real de cada etapa de precio: mantenerlo así.
8. **Escalera de precios visible** (lanzamiento → preventa → normal) con la vigente destacada y las vencidas tachadas.
9. **Orden de secciones que repiten Kajabi/Thinkific/Teachable y las auditorías de creadores:** hero → datos clave → resultados (qué lograrás) → para quién es → temario/curriculum → speaker (credenciales) → prueba social/galería → precio y bono/garantía → FAQ → cierre con CTA. Las auditorías evalúan: especificidad del H1, encuadre del temario, prueba social, texto del CTA, urgencia, flujo móvil, coincidencia con el público y señales de garantía/reembolso.
10. **Foto de héroe recortada para vertical:** una panorámica se vuelve una franja ilegible en el móvil; usar 4:5.
11. **Peso:** imágenes < 1 MB (WebP), el hero con `fetchPriority="high"`, el resto `loading="lazy"`.

## 2b · Evidencia directa: tres páginas reales medidas en el navegador (2026-10-04)
**MasterClass (clase de Gordon Ramsay)** · hero partido 50/50 en escritorio:
- Izquierda: foto del instructor a sangre completa, **limpia, sin una sola letra encima**, mirando a cámara.
- Derecha (panel oscuro): título grande, una línea de promesa, metadato «20 lecciones · 3 h 54 min · Ver tráiler» y una **tarjeta de compra**: avatares (prueba social), «Obtén esta clase y 200+ más», **botón rosa de ancho completo** y letra pequeña con precio y garantía («30 días de devolución»).
- Conclusión: **los datos primordiales no flotan sobre la foto: viven en un panel ordenado junto a ella**, con el CTA como único color fuerte. Debajo, secciones de 32 px: habilidades, prueba social (historias de miembros), preguntas frecuentes.

**Maven (curso de cohorte de $4.200)** · hero solo de texto (sin foto):
- Etiqueta «Curso», título serif de 40 px, **valoración 4,7 (949)**, «Destacado en…», instructores con **una línea de credencial** y CTA secundario «Ver temario».
- **Barra fija inferior permanente: precio + chip amarillo «faltan 6 días para inscribirse» + fechas (10 oct–21 nov) + botón verde «Inscribirme»**. Es el equivalente a nuestros datos primordiales: precio, urgencia real y fechas **juntos, siempre visibles**.
- Orden de la página: hero → qué aprenderás → instructores (bio larga) → para quién es → qué incluye → temario → reseñas de alumnos → recursos gratis → calendario → testimonios (muchos) → «¿Vale la pena?» → preguntas frecuentes. H2 de 24 px, H3 de 18 px.

**Coursera (curso masivo)** · titular de 4 líneas, instructores con insignia «Top Instructor», **botón azul de ancho completo**, «4.190.254 ya inscritos» (prueba social numérica), nota 4,8 con 93.266 reseñas, «4 módulos» resumidos. Todo en una columna en móvil.

**Patrones que se repiten en las tres (aplicar a Academy):**
1. Foto del instructor **sin texto encima**; el texto va al lado o debajo.
2. **Panel de compra** con precio, urgencia/garantía y un único CTA grande; en móvil se vuelve **barra fija** con precio + fecha límite + botón.
3. Prueba social **numérica** cerca del CTA (inscritos, valoración, número de reseñas) y avatares.
4. Credencial del instructor en **una línea** junto a su nombre en el hero; la bio larga va en su sección.
5. Muchos testimonios, pero **después** del temario; el FAQ al final, con garantía y política de reembolso explícitas.
6. Un solo color fuerte para el CTA (rosa, verde, azul): el resto es neutro.

**Pendiente de verificar:** no pude identificar con certeza a «Juan Ads» (ver HANDOFF); las plantillas de embudo (webinar gratis → low-ticket → alto ticket) que se mencionan en la industria son hipótesis, no están validadas para Academy.

## 3 · Jerarquía visual (regla de trabajo)
- Una sola cosa grande por pantalla (el titular), una sola cosa de color (el CTA). Lo demás, en gris/neutro.
- **Píldoras flotantes: máximo 2.** Principal = fecha (acento, tamaño mayor); secundaria = «9 h · 3 sesiones» (cristal, pequeña). Solapadas ~15 % sobre la foto, **sin tapar la cara**, animación lenta (≥6 s) y respetando `prefers-reduced-motion`. En móvil, debajo de la foto.
- Escala de espacio: 4/8/12/16/24/32/48/64. Márgenes laterales de 16–20 px en móvil. Nada de elementos que se solapen con texto.
- Un solo color de acento; sin degradados agresivos, sin emojis como viñetas, sin orbes de «IA» (anti-slop).
- No repetir información: lo que dice una píldora no se repite en la franja de datos.

## 4 · Fotos por sección
Cada sección usa su foto (portada, speaker, cierre, galería). Lo vacío toma automáticamente otra foto de la biblioteca del speaker (`a/[slug]/page.tsx`). **Requiere SQL 045** aplicado. No repetir una imagen en la misma página.

## 5 · Gráficos vectoriales (SVG): criterio
- **Sí en la landing:** íconos, divisores, patrones de fondo, diagrama del temario («ruta de aprendizaje»), sellos («certificado», «cupo limitado»). Pesan 1–5 KB, se ven nítidos en cualquier pantalla y respetan el color de acento.
- **No para sustituir fotos de personas** (la confianza viene del rostro real).
- **Anuncios:** Meta exige JPG/PNG (1080×1080, 1080×1350, 1080×1920; zonas seguras ~14 % arriba y abajo en Stories/Reels). Un anuncio «vectorial» se diseña como plantilla SVG y se **exporta a PNG** en servidor (p. ej. resvg). Ventaja: 3 formatos × N titulares al instante, texto siempre nítido, marca consistente. Pendiente de construir (ver HANDOFF).

## 6 · Lista de verificación antes de entregar una landing
- [ ] Titular de resultado; un CTA principal; hero sin texto sobre la foto.
- [ ] ≤ 2 píldoras flotantes, jerárquicas, sin tapar la cara; móvil sin desbordes.
- [ ] Contraste ≥ 4.5:1 en todo texto; botones ≥ 48 px.
- [ ] Contador con fecha real; precio vigente destacado; recargo explicado en el pago, no en el botón.
- [ ] Cada sección con su foto; imágenes < 1 MB.
- [ ] Probar en 375 px (móvil) y 1440 px con el navegador integrado, y mirar la captura.
- [ ] Pixel: PageView/ViewContent al cargar; Lead, LeadCalificado, Contact, InitiateCheckout, Purchase con `event_id` compartido.

## 7 · Fuentes consultadas (2026-10-04)
FreshLearn, Heyflow, Shopify Academy, Evoluted (heros que convierten), NN/g «text over images», Smashing «accessible text over images», Conversion Rate Experts (sticky CTA, +25 %), GrowthSuite (contadores), Vecta/ipsnews (SVG vs PNG/WebP), Landing Doctor (auditoría de páginas de creadores), repo `jiji262/claude-design-skill` (principios anti-slop; 200★), `eibrahim/landing-pages-resources` (371★, lista de recursos). Nota: GitHub tiene pocas plantillas de cursos de calidad; lo útil son los principios, no copiar plantillas.
