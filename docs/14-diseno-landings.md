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

## 2c · Caso Juan Osorio («Juan Ads», @juan_adss) · medido el 2026-10-04
Quién es: 452 mil seguidores en Instagram, «+6.800 negocios usan mi IA», fundador de **SaleADS.ai** (SaaS de anuncios con IA), **Adschool Agency** (agencia, «+30 millones USD generados») y «Mi Academia» / mentorías. Su negocio es una **escalera**: contenido gratis → clase en vivo gratis + grupo de WhatsApp → producto barato (SaaS por suscripción) → agencia/mentoría de alto valor.

**1. Link en la bio (`bio.saleads.co`)**: 5 tarjetas, de más a menos importante: (1) *Reserva tu lugar en la clase en vivo* (fecha, hora, «gratis», «el acceso llega por WhatsApp»), (2) *Reclama mis regalos gratis* (+30 guías, prompts y skills por WhatsApp = imán de leads), (3) *Entra a SaleADS ahora* (producto), (4) dudas, (5) soporte. Foto redonda con halo y «Disponible», tipografía dorada sobre negro, tarjetas de 476 px de ancho y 100–140 px de alto.

**2. Landing de la clase gratis (`saleads.co/black-friday-o`)**, 5.237 px de alto, **5 repeticiones del mismo CTA**:
- Hero partido: izquierda titular largo de **27 px** (promesa concreta: «Cómo crear TODA TU ESTRATEGIA de Black Friday con anuncios con IA usando Claude y SaleADS»), chips «GRATIS · 100 % EN VIVO», **formulario de 2 campos (nombre, correo) ya en el hero**, botón rojo de ancho completo de 61 px («¡QUIERO MI LUGAR GRATIS!»), micro-texto «te llevamos al grupo privado de WhatsApp» y chip con **fecha y hora**. Derecha: **su foto señalando a la cámara**, recortada, con elementos de interfaz flotando detrás (no texto sobre su cara).
- Franja de cinta con «CLASE 100 % EN VIVO · SOLO GRUPO PRIVADO».
- **Cuenta regresiva** (días/horas/min/seg) + tarjeta «ACCESO VIP · ADMITE 1».
- «Así funciona» en **3 pasos** (regístrate, entra al grupo privado, entra a la clase).
- **«Para quién es / para quién NO es»** con criterios duros (invierte ≥200 USD en anuncios, producto validado, factura 4–10 mil USD/mes): **filtra a propósito, igual que nuestro filtro de nivel**. Lo que no es para ti va con ✕.
- **Pérdida, no ganancia:** «Esperar a noviembre te cuesta cuatro cosas» (4 mini-tarjetas).
- Resultados de clientes con capturas, bio de Juan (H2 de 35 px) y CTA final.

**3. SaleADS.ai**: H1 de 61 px «A 52 segundos de… más ventas», dolores con **cifras** («14 h/semana perdidas», «$24K gasto anual en agencias»), planes visibles y **botón flotante de WhatsApp** («¿Dudas sobre los planes?»). **4. Adschool Agency**: hero oscuro con él a la izquierda y titular «99 % estrategia, lo demás es presupuesto», 5 CTA a WhatsApp, garantía («protegemos tu dinero»).

**Lo replicable para AiUDA Academy (ordenado por impacto):**
1. **Clase gratis en vivo (imán) → grupo de WhatsApp → taller de pago.** Es su motor. Para nosotros: una clase gratis de 45–60 min («Tu primer prompt que vende») que alimenta el Taller de $65 y la consultoría. El grupo de WhatsApp ya encaja con nuestro agente y enrutador.
2. **Formulario corto en el hero** (nombre + correo/WhatsApp); el diagnóstico va **después**, no antes.
3. **«Para quién es / para quién no es»** explícito (ya filtramos por nivel: mostrarlo en la landing antes del formulario ahorra clics y gasto de anuncios).
4. **Sección «esperar te cuesta…»** (pérdida) + **cuenta regresiva** ya existente.
5. **«Así funciona» en 3 pasos** y **CTA repetido ~5 veces**.
6. **Foto del speaker recortada señalando a cámara**, sin texto encima de la cara (coincide con lo que pidió Byron).
7. Bio link propio de AiUDA con tarjetas jerarquizadas (clase gratis, regalos por WhatsApp, taller).

**Límite honesto:** son capturas de su embudo público, no sus números. «+30 M USD» y «+6.800 negocios» son afirmaciones suyas sin verificar. Su ventaja principal es una **audiencia de 452 mil personas**; lo que copiamos es la estructura, no el resultado.

## 2d · Seis diseños propios (2026-10-05): «como si los hubiera hecho otro diseñador»
Byron: los estilos no pueden ser el mismo diseño con otros colores. Cada uno es **otro archivo, otra estructura, otra tipografía y otra experiencia**, con la misma funcionalidad (inscripción, diagnóstico, pago, Pixel, barra fija). Código: `src/components/academy/landing/<Estilo>.tsx`; piezas comunes y paleta de barra/pie en `landing/comun.tsx`; se cargan por estilo (`next/dynamic`), y las fuentes de cada diseño no se precargan.
| Estilo | Concepto | Tipografía | Lo que lo hace único |
|---|---|---|---|
| Alta conversión | Embudo Juan Osorio / SaleADS | Anton + Inter | Formulario en el hero, cinta de urgencia, contador grande, cinta que corre, «¿Te pasa esto?» (dolores del diagnóstico), 3 pasos, sí/no, «esperar te cuesta» con precios reales, cifras, WhatsApp flotante, CTA ×5 |
| Lujo | MasterClass | Cormorant Garamond | Foto a sangre + panel negro de compra, filetes dorados, numerales romanos, programa como carta, inversión en tabla |
| Corporativo | Propuesta ejecutiva (Maven) | IBM Plex Sans | Navegación por anclas, ficha técnica en el hero, facilitador en una línea, banda panorámica, programa en tabla, planes por etapa, FAQ a 2 columnas |
| Aurora | Lanzamiento tecnológico | Space Grotesk | Navegación flotante, hero centrado con titular en degradado, foto en «ventana» con cifras a los lados, bento, ruta de aprendizaje con nodos, precio luminoso |
| Vibrante | Pop de redes | Bricolage Grotesque | Bordes gruesos y sombra dura, collage polaroid, cinta, chat de WhatsApp con dolores, stickers de módulos, precio como entrada «admite 1» |
| Kraft | Cuaderno de taller | Anton + Caveat + Courier Prime | Papel con textura, cinta adhesiva, datos a máquina de escribir, flecha a mano hacia el botón, notas adhesivas (campo «notas»), programa en hoja rayada, credencial con cordón, precio como etiqueta colgante, fichas de preguntas |
| Tecnológico | Consola / IDE | JetBrains Mono | Hero como terminal con el comando, foto en panel de vista previa, logros como pruebas que pasan, programa como árbol de archivos, `whoami` en JSON, precio como salida de comando |
| Editorial | Revista impresa | Newsreader + Inter | Cabecera con edición, titular a todo el ancho, firma, foto con pie, recuadro «Ficha», letra capital y columnas, cifras editoriales, índice «En este programa», preguntas como entrevista |
| Minimalista | Diseño suizo | Inter | Retícula de 12 columnas, secciones numeradas con etiqueta a la izquierda, cifras enormes, filetes finos, un solo acento |
| Sereno | Lectura tranquila | Fraunces | Una columna de 680 px, foto como lámina con pie, índice, contador en palabras, «¿es para ti?» en prosa, hoja SVG como separador |
Los **10 estilos** son ya diseños propios (el diseño antiguo de `LandingCurso.tsx` solo queda como respaldo si un estilo no existe). Reglas que se mantienen en todos: ninguna letra sobre la foto; textos y números salen de los datos del curso (sin frases del tema escritas en el código); botones ≥ 48 px; barra fija con la paleta del diseño. Ver un estilo sobre un curso publicado: solo en el servidor local seguro (`?estilo=<id>`). Capturas: Playwright (el panel integrado a veces no pinta).

## 3 · Jerarquía visual (regla de trabajo)
- Una sola cosa grande por pantalla (el titular), una sola cosa de color (el CTA). Lo demás, en gris/neutro.
- **Píldoras flotantes: máximo 2.** Principal = fecha (acento, tamaño mayor); secundaria = «9 h · 3 sesiones» (cristal, pequeña). Solapadas ~15 % sobre la foto, **sin tapar la cara**, animación lenta (≥6 s) y respetando `prefers-reduced-motion`. En móvil, debajo de la foto.
- Escala de espacio: 4/8/12/16/24/32/48/64. Márgenes laterales de 16–20 px en móvil. Nada de elementos que se solapen con texto.
- Un solo color de acento; sin degradados agresivos, sin emojis como viñetas, sin orbes de «IA» (anti-slop).
- No repetir información: lo que dice una píldora no se repite en la franja de datos.

## 4 · Fotos por sección
Cada sección usa su foto (portada, speaker, cierre, galería). Lo vacío toma automáticamente otra foto de la biblioteca del speaker (`a/[slug]/page.tsx`). **Requiere SQL 045** aplicado. No repetir una imagen en la misma página.

## 5 · Gráficos vectoriales (SVG): criterio

> **Hecho el 2026-10-05:** el generador de anuncios vectoriales existe (Marketing → Diseño vectorial); ver [`16-diseno-vectorial.md`](16-diseno-vectorial.md).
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

## 8 · Nota 2026-10-05 (sesión 2)
Sin cambios de diseño esta sesión. Pendiente: «todo premium» en el resto de pantallas del CRM (HANDOFF B-10) y retiro del cuerpo antiguo de `LandingCurso.tsx` (exige capturas de los 10 estilos a 1440 y 390).

## Jerarquía del precio (Byron, 2026-10-09)
En las landings el precio **más grande** es el de **efectivo o transferencia** (la entrada); el valor **con tarjeta** va más pequeño y se muestra el ahorro («Ahorras $X pagando en efectivo o transferencia · con tarjeta $Y»). Aplica a los 10 estilos, al tachado, a la escalera de etapas y a los botones con precio. La función de cobro con tarjeta (`totalTarjeta`) no cambió.

## Prueba suave de titulares (2026-10-09)
`landing.hero_titulos` (hasta 3 alternativas). Sticky por visitante (cookie de 30 días), elección al azar la primera vez, registro en la Actividad al inscribirse y parámetro `titular_variante` en ViewContent/Lead. Sin servidor extra ni IA. Con pocas inscripciones no concluye: hacen falta ~100–200.
