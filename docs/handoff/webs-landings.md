# HANDOFF · Webs y landings

> Área: landings y páginas de venta de 321 (no de Academy). Dueña de `src/app/aportantes/` y `src/components/aportantes/`.
> Cargotectura (`/cargotectura`) y el sitio de 321 tienen su propia área: solo se tocan cuando esa área lo pide.
> Reporta a dirección general (`handoff/direccion-general.md`). Regla 12 de `CLAUDE.md`: no se le pregunta nada a Byron.

## §13 · 2026-11-27 — EN ESPERA (orden de dirección)

Dirección (Byron, 26-nov): «aliados NO es prioridad ahora; solo lo que trae dinero ya». Aliados queda **congelado** como está en §11 y §12:
sin botón «Pagado», sin más cambios ni despliegues de este tema. Los «Para dirección» de §11 y §12 quedan en pausa. La sesión espera el
próximo encargo de dirección.

## §12 · 2026-11-27 — Ventas → Aliados en el CRM (`/leads/aliados`, solo administradores)

Byron: «avancemos con lo nuestro». Con la 119 pegada, el punto 5 de §11 (pantalla de aliados) se hizo.
- Pantalla `src/app/leads/aliados/page.tsx` (menú Ventas → Aliados, solo administradores). Arriba: aliados, clientes referidos, con contrato,
  comisión lista para pagar y por habilitar. Lecturas (`lib/lecturas-aliados.ts`). Cada aliado se despliega con sus clientes: etapa, contrato,
  lo que pagó el cliente, comisión y sus dos mitades, estado. Se cambia el estado del aliado (Nuevo, Activo, Pausado) y hay botón de WhatsApp.
- Cálculo (`lib/aliados-comision.ts`, 5 pruebas). Regla C, sin estimar:
  - **Contrato firmado** = cotización ACEPTADA más reciente del cliente (total con IVA de la opción recomendada). Sin ella: «Sin dato».
  - **Pagó el cliente** = sus cobros pagados en el CRM. Una transferencia que no se registró como cobro no se cuenta.
  - 1.ª mitad lista cuando el cliente lleva pagado el 50 % del contrato; 2.ª cuando llega al 80 % (50 + 30). Umbrales en `aliados-programa.json`.
- `GET/PATCH /api/aliados` (con `clienteDe(auth)`). Glosario: `aliado`, `comision_aliado`, `mitad_comision_aliado`.
- No probado con sesión real (sin llaves aquí). Falta: abrirla con la prueba de §11.6 y ver que el cliente «Prueba…» aparezca bajo su aliado.

**Para dirección**
1. «Lista para pagar» no sabe si ya se le pagó al aliado: no hay registro de pagos a aliados. Si Byron lo quiere, se agrega un botón «Pagado»
   con fecha (necesita una migración corta).
2. Si el contrato real no es la cotización aceptada (descuentos, otra opción), la comisión sale de la cotización: hay que corregirla ahí.

## §11 · 2026-11-26 — Landing de aliados (`/aliados`) · LISTA PARA REVISIÓN (sin enlazar, `noindex`)

Encargo de dirección con el «dale» de Byron (26-nov): programa para inmobiliarias, corredores, lotizadoras y arquitectos de Quito y valles
que traen clientes. Reglas aprobadas (docs/handoff/comercial.md 23 y 26-nov): 3 % del contrato firmado, IVA incluido, en dos mitades (al
pagar el cliente el 50 % de inicio y al pagar el 30 %); sin inicio no hay comisión; un aliado por cliente, el primero que lo registra en el CRM.

**Entregado**
- `sql/119_aliados.sql` (subida a `main`, **la pega Byron**): tabla `aliados` (nombre, empresa, tipo, teléfono único en formato 593…, correo,
  estado, origen, utm) y `leads.aliado_id` + `leads.aliado_at`. Con el cierre multiempresa.
- Reglas como datos: `src/data/aliados-programa.json` (porcentaje, IVA, las dos mitades, tipos de aliado, qué busca el cliente, mensaje de WhatsApp).
- `src/lib/aliados.ts` + `POST /api/publico/aliados` (registro del aliado) y `POST /api/publico/aliados/referido` (cliente referido). Límite de
  pedidos, trampa para robots y consentimiento, igual que aportantes.
  - El aliado va a la tabla `aliados`, **no como lead**: así no le llega el seguimiento de ventas. Si ya estaba, solo se completan datos que falten.
  - El aliado se identifica con su WhatsApp registrado (sin usuario ni clave).
  - Cliente nuevo → lead con fuente `referido`, Notas «Origen: Aliado · nombre (empresa)» y «Qué busca», `aliado_id` ligado y nota en Actividad.
  - Cliente que ya estaba en el CRM → no se asigna ni se toca el lead; queda nota en su Actividad («el aliado X intentó registrarlo»). Al aliado
    se le dice «ya estaba en contacto con 321» (o «ya lo habías registrado tú» si es suyo).
  - Sin la migración 119: el registro responde «aún no está abierto, escríbenos por WhatsApp» y avisa del error. **La página depende de la 119.**
- Página `src/app/aliados/` (mismo lenguaje que /aportantes): portada «Trae un cliente. Gana el 3 %» con las dos mitades llenándose, cinta,
  cómo ganas (3 pasos + las dos reglas), qué puedes referir (enlaces a /cargotectura y /aportantes), registro del aliado, registro del cliente
  (el WhatsApp del aliado se llena solo tras registrarse), 9 preguntas, cierre con WhatsApp 593963970078 (pasa por el `<Embudo>`: registra al
  aliado y abre el chat). Cada término (comisión, IVA incluido, pago de inicio, 30 %, «el primero que lo registra») abre su explicación de 4 líneas.
  Sin montos de ejemplo: solo porcentajes del contrato.
- `/aliados` agregado a páginas públicas (`AppShell`) y a la medición de visitas (`PAGINAS_MEDIDAS`). No está en el sitemap.
- Pruebas: `src/app/api/publico/aliados/aliados.test.ts` (11, base simulada). Revisión en 390 y 1440 px con los registros simulados: sin
  desborde horizontal ni errores; capturas revisadas.

**Para dirección**
1. ~~Pegar `sql/119_aliados.sql` en Supabase~~ **Hecho: Byron la pegó el 2026-11-26.**
2. **Acuerdo escrito de aliado:** la pregunta «¿Hay un contrato de aliado?» responde que las reglas van por escrito en un acuerdo que el aliado
   revisa antes de cobrar su primera comisión. Ese acuerdo no existe aún: hace falta el texto (abogado de Byron). Recomendación: redactarlo con
   las reglas de esta página antes de publicar.
3. **Cómo se paga y factura:** «IVA incluido» implica que el aliado factura con IVA. La página no dice cómo ni a quién factura ni en qué
   plazo se paga cada mitad tras el pago del cliente. Recomendación: definirlo en el acuerdo y agregarlo a las preguntas.
4. **¿Qué pasa con la 1.ª mitad si el cliente se cae después del inicio?** La página no lo dice (solo «cada mitad se paga después del pago del
   cliente que le corresponde»). Decisión de Byron.
5. **Lista de aliados en el CRM:** hoy se ven en Supabase (tabla `aliados`) y en cada lead (`aliado_id`, Notas). No hay pantalla del CRM para ver
   aliados y sus comisiones; si se quiere, es un encargo aparte.
6. Prueba real: con la 119 pegada, registrar un aliado y un cliente con «Prueba…» en el nombre y borrar ambos (yo no tengo llaves de Supabase).
7. «Dale» para publicar: quitar `robots` del `layout.tsx` y agregarla al sitemap.

## §1 · 2026-11-25 — Landing de aportantes de terreno (`/aportantes`) · LISTA PARA REVISIÓN (no publicada)

Encargo de Byron: «quiero empezar por una landing para aportantes de terreno. Debe ser scrolljourney tipo /cargotectura».

**Qué se estudió (no se vuelve a investigar):**
- `/cargotectura` = `page.tsx` (servidor: precios vivos) + `Pagina.tsx` (cliente: GSAP + Lenis cargados a demanda, portada de 720 vh
  con animación pegada, `ComoTrabajamos` pegada con SVG que avanza con el scroll, cursor propio, `prefers-reduced-motion` → versión quieta)
  + `layout.tsx` (fuente Bricolage, JSON-LD, `<Embudo>`).
- Medición y captación están TODAS en `components/proyectos/Embudo.tsx`: Pixel (PageView + ViewContent), rastreo en `pagina_sesiones`
  (`lib/pagina/rastreo.ts`, slug en `PAGINAS_MEDIDAS`), UTM/fbclid/ad_id guardados en localStorage, y **intercepta todo enlace
  `https://wa.me/`**: la primera vez abre un formulario (nombre + WhatsApp + consentimiento), manda `POST /api/publico/cargotectura`
  (lead por teléfono con UTM, `anuncio_id`, pieza, evento Lead por CAPI con el mismo `event_id` del Pixel) y abre WhatsApp con el
  mensaje. El `ctwa_clid` solo existe en anuncios que abren WhatsApp directo; en la web se mide con UTM/fbclid/ad_id.
- La palabra clave solo se detecta si el mensaje es la palabra con saludo (`lib/palabras-whatsapp.ts`): el mensaje de la landing es
  «Hola, POTENCIAL» (palabra `POTENCIAL`, familia `aporte_terreno`, ya en `src/data/palabras-whatsapp-321.json`).

**Decisión de diseño:** el Embudo se generaliza con propiedades (por defecto sigue siendo el de cargotectura, sin cambios para ella) en
vez de copiarlo. El endpoint de aportantes es propio (`/api/publico/aportantes`) porque las notas, la clasificación y el evento son otros.

**Para dirección** (lo que falta aprobar; se completa al cerrar el tramo)

## Entregado (2026-11-25)
- **Ruta `/aportantes`** (`src/app/aportantes/`: `layout.tsx` con metadatos y `<Embudo>`, `page.tsx`, `Pagina.tsx`; recorrido por scroll en
  `src/components/aportantes/Recorrido.tsx`). Pública (`AppShell.tsx`), **sin enlazar y con `robots: noindex`** en el `layout.tsx` hasta el «dale»
  (al publicar: quitar `robots`, agregar al `sitemap.ts` y enlazar). Los anuncios actuales siguen yendo a WhatsApp; para mandarlos a la landing
  usar `?utm_source=...&utm_campaign=...&utm_content=<código de pieza o id de anuncio>`.
- **Secciones:** portada (promesa + CTA) → «¿Te suena?» (3 situaciones) → recorrido pegado de 5 pasos que avanza con el scroll (terreno hoy, revisión,
  alianza, 321 construye, tres formas de participar) → qué recibe el dueño (tres salidas, sin cifras) → la revisión sin costo (videollamada de 20 min) →
  «¿Tu terreno califica?» (sí / todavía no) → «Quién está detrás» (datos de Byron, de `EMPRESA`; sin fotos ni obras de cargotectura) → 7 preguntas frecuentes (con JSON-LD) → cierre. Botón fijo en celular (se esconde en el recorrido y el cierre).
- **Datos, no código:** requisitos (200 m², Quito y los valles, escrituras, 20 min, tres salidas) en `src/data/aportantes-requisitos.json` con su fuente.
- **Captación:** `Embudo` generalizado con props (por defecto sigue idéntico para cargotectura); campos opcionales «dónde está» y «m²». Endpoint propio
  `POST /api/publico/aportantes` (lead por teléfono, `servicio_detalle` «Aportante de terreno…» que el clasificador manda a `aporte_terreno`, notas
  «Campo: valor», `anuncio_id`/pieza por UTM, Lead por CAPI con el `event_id` del Pixel; contactos de prueba no avisan a Meta). Mensaje de WhatsApp:
  «Hola, POTENCIAL». Medición: slug `aportantes` en `PAGINAS_MEDIDAS` (`/api/pagina/medicion?slug=aportantes`). Pixel: el mismo de landings.
- **Probado:** `tsc` sin errores propios; servidor local + Playwright a 390 px (x2) y 1440 px: 5 pasos del recorrido avanzan, 0 px de desborde,
  consola sin errores, formulario envía `{mensaje:"Hola, POTENCIAL", config:{zona,m2}, utm…}` (API interceptada: no se creó ninguna persona, regla J).
  Capturas en `docs/capturas/aportantes/`. **No pude correr `next build`**: el entorno bloquea la descarga de `xlsx` (cdn.sheetjs.com); lo corre la revisión automática.
- **No probado contra la base real** (sin llaves): la ruta `/api/publico/aportantes` compila pero su escritura al CRM debe verse con una prueba
  controlada (nombre «prueba») en un entorno con llaves.
- Duplicación aceptada: el endpoint copia el patrón del de cargotectura (notas y clasificación distintas); si aparece una tercera landing, extraer un manejador común.

## Para dirección
1. **«Dale» para publicar `/aportantes`** (hoy sin enlazar y noindex). Recomendación: Sí, tras mirar las capturas.
2. **Frase del fideicomiso:** no se usó. La página dice que cómo queda protegido el aporte «se define por escrito» y que puede revisarlo su abogado.
   Si Byron confirma «siempre con fideicomiso» (lo dijo para las tres salidas el 12-nov), se agrega a las preguntas.
3. **Revisión en Quito vs. valles:** la página dice que en Quito se revisa con la normativa del Municipio y en los valles «lo conversamos en la llamada». Confirmar.
4. **Videollamada de 20 min** y «sin costo»: tomados del encargo y de la oferta POTENCIAL; confirmar que la oferta está aprobada en Líneas y ofertas.
5. **Fotos de terrenos:** hoy solo hay ilustraciones (Byron, 2026-11-25: «no tiene nada que ver con cargotectura, solo quiero el estilo, animación, scrolljourney»; se quitaron las obras y el enlace a /cargotectura). Si Byron quiere fotos de terreno/Byron en la portada, hay que sacarlas del banco de material.
6. **Anuncios:** decidir si la pauta de $2/día pasa a mandar a la landing (ADS) o sigue directo a WhatsApp; la landing ya acepta UTM.

**Regla de esta área (Byron, 25-nov):** /aportantes no mezcla contenido de cargotectura; de ella solo se toma el estilo, la animación y el recorrido por scroll.

## §2 · 2026-11-25 (tarde) — Portada de acción y letras gigantes (Byron: «no me mata… letras gigantes, aspiración, dinero, logro… lava cerebros»)

**Guion de la portada** (`components/aportantes/Portada.tsx`, escena pegada de 720 vh; todo se dibuja desde el progreso `p` del scroll, como la portada de cargotectura).
Regla: la aspiración va en imagen y palabra, **sin cifras ni promesa de ganancia** (reglas C/F y riesgo legal).
| Acto | p | Palabra gigante | Escena |
|---|---|---|---|
| 1 · El dolor | 0–.22 | **PARADO.** (sube letra por letra, luego se cae) · «Años pagando predial por un lote vacío.» | Noche, lote gris con maleza y letrero; monedas que se van del lote |
| 2 · El giro | .22–.42 | **¿Y SI TRABAJARA?** | Cielo oscuro → ámbar; la maleza y el letrero desaparecen |
| 3 · La obra | .42–.62 | **PROYECTO** · «321 lo diseña, lo tramita y lo construye.» | Sale el sol, la grúa y el edificio sube piso por piso |
| 4 · El logro | .62–.83 | **TU PARTE.** · «Unidades terminadas, un porcentaje de las ventas, o las dos.» | Se encienden las luces; el dueño levanta los brazos y la plata llega a él |
| 5 · El cierre | .83–1 | **SOCIO.** · «Tú pones el terreno. Nosotros, todo lo demás.» | Día pleno; aparece el botón de WhatsApp |
Además: franja de palabras gigantes que corre; **manifiesto** pegado que se enciende palabra por palabra (`Manifiesto.tsx`: «Tu terreno no está
parado. Está esperando a la persona que lo ponga a trabajar. Esa persona puedes ser tú.»); titulares en mayúscula gigante («Un terreno parado es
dinero quieto», «Tu terreno puede pagarte», «Antes de venderlo barato, mira lo que cabe»). Con «reducir movimiento» se muestra la portada quieta.
Probado a 390 y 1440 px (Playwright, API interceptada): sin errores de consola ni desborde. Capturas: `docs/capturas/aportantes/v2/`.
**Pendiente de Byron:** «Tu terreno puede pagarte» y «dinero quieto» son frases de aspiración sin cifra; si le parecen fuertes, se cambian en `Pagina.tsx`.

## §3 · 2026-11-25 (noche) — Portada isométrica «lava» y «TERRENO BOTADO» (Byron: «en lugar de parado, terreno botado… más profesional, más elementos… revisa #obra… debe ser vendedor… dale»)

- **Referencia leída en el código** (`pagina/cine/Cinematico.tsx` → sección `obra`; la URL no se pudo abrir desde el entorno): plano isométrico que se arma con
  el scroll, Anton en mayúsculas, degradado `.pp-lava`, lima `#d4ff3a`, noche `#07090d`, caqui `#e9e7df` con curvas de nivel, etiquetas en mono.
- **Cambio de palabra:** «PARADO» → **«TERRENO BOTADO.»** en toda la página (portada, manifiesto, titulares, recorrido, metadatos).
- **Portada v3** (`Portada.tsx`, 820 vh, 5 actos con contador «0N / 05 · ACTO»): isométrico propio (losa del lote con maleza, cerca, monedas de predial que se
  van → retiros en línea lava → árboles → plataforma y 8 pisos que suben → luces que se encienden y rótulo «321» en el techo → grúa → pila de monedas y
  monedas que viajan del edificio a «TU PARTE» → la cámara se abre y aparece la ciudad con autos, de día y luego de noche). Etiquetas técnicas con línea
  guía (LOTE · SIN USO, RETIROS Y NORMA, ESTRUCTURA, OBRA TERMINADA, TU PARTE). Letras Anton gigantes en lava que fluye; «SOCIO.» en lima. Cortes de fondo
  noche → caqui con curvas de nivel → noche. La primera palabra entra sola al cargar (no arranca vacía).
- **Resto de la página** en la misma paleta: Anton, botones `.pp-lava`, secciones oscuras en noche, manifiesto con acento lima.
- Probado a 390 y 1440 px: 0 errores de consola, 0 px de desborde. Capturas: `docs/capturas/aportantes/v3/`. Con «reducir movimiento» queda la portada quieta.
- Nota: las cifras siguen fuera (sin $ ni %); las monedas son decorativas.

## §4 · 2026-11-25 (noche, 2) — Página informativa «a prueba de tontos», precalificación con el catastro y primer video (Byron)

**Pedido de Byron:** textos («¿TERRENO BOTADO?», «¿Y SI TRABAJARA PARA TI?»), que no se pierdan los textos sobre la animación, fideicomiso desde el principio,
«un terreno botado es dinero perdido», la sección de 5 pasos con menos vacío, que la página explique TODO con popups animados (la reunión será solo para firmar),
videos con HyperFrames/Remotion, precalificar el terreno automáticamente con la consulta de predios del CRM (siempre registrar), sección CBR. Byron con fotos de obra,
y que la página venda el aporte para que él solo cierre.

**Hecho (en `main`):**
- **Portada:** «¿TERRENO BOTADO?» y «¿Y SI TRABAJARA PARA TI?»; velo detrás de las letras y líneas de apoyo en cápsula oscura (legibles sobre el edificio y la ciudad);
  «Con fideicomiso» fijo en la cabecera y en el cierre («Todo, dentro de un fideicomiso»). El botón final y todos los botones principales llevan a la precalificación (`#califica`).
- **Estructura de venta** (`Pagina.tsx`): portada → manifiesto → «Un terreno botado es dinero perdido» → **«Tu aporte va dentro de un fideicomiso»** (franja grande con popup) →
  **vender / construir solo / aportar** (comparación sin cifras y con su «qué cuidar») → recorrido de 5 pasos (ahora con «Qué pasa / Tú haces» y enlace a su explicación) →
  **«Todo lo que necesitas saber»** (8 tarjetas con animación) → **CBR. Byron Cujano** (retrato + 3 fotos de obra de `public/pagina/byroncujano/`) → «La reunión es solo para firmar» (5 pasos) →
  **precalificación** → 15 preguntas (con enlaces que abren su explicación) → cierre.
- **Popups animados** (`components/aportantes/Explicador.tsx` + datos en `src/data/aportantes-explicaciones.ts`): motor de escenas (actores que se mueven y se conectan, avance solo,
  pausa, anterior/siguiente, flechas del teclado, Esc). 8 explicaciones: fideicomiso, cómo recibes tu parte, quién pone qué, qué se puede construir, papeles, camino a la firma,
  dónde está el número de predio, terreno con construcción. `<Saber id="…">` abre cualquiera desde el texto. Si una trae `video`, se ve el video.
- **Precalificación automática** (`components/aportantes/Precalifica.tsx` → `POST /api/publico/aportantes/precalificar`): consulta el catastro del Municipio con la misma herramienta del CRM
  (`consultarPredio`, $0, sin IA), precalifica (`lib/aportantes-precalificacion.ts`) y **siempre registra al dueño en el CRM** (`lib/aportantes-lead.ts`: nº de predio/clave, lo que escribió,
  coordenadas, parroquia, tamaño, zonificación, pisos, uso, veredicto y motivos en Notas «Campo: valor»; Actividad con el detalle; temperatura caliente/tibio/fría; Lead o LeadCalificado a Meta por CAPI).
  **Califica** → botón «Agendar por WhatsApp» (reunión, videollamada o visita). **En revisión** (falta dato, no se ubicó, uso rural o riesgos) → lo mira el equipo, sin botón de reunión.
  **No califica** → motivo claro, sin reunión. Al visitante nunca le llega propietario ni avalúo. Umbrales en `src/data/aportantes-requisitos.json` → `precalificacion`.
- **Prueba controlada del registro** (sin base real, no hay llaves aquí): `src/app/api/publico/aportantes/aportantes.test.ts` (7 pruebas) + `aportantes-precalificacion.test.ts` (8): comprueban qué se manda a
  registrar (predio, coordenadas, veredicto, temperatura), que no-califica y revisión igual se registran, que sin consentimiento no se registra nada y que no se filtra propietario/avalúo. Suite completa: 927 pruebas ok
  (la única suite que falla es `estimacion.test.ts` por el paquete `xlsx`, que este entorno no puede descargar).
- **Primer video** (`scripts/videos-aportantes/fideicomiso/`, HyperFrames): 42 s, 1920×1080, `check` 0 errores, renderizado (2,6 MB). Ver `scripts/videos-aportantes/LEEME.md`. **Los MP4 no van a git.**
- Capturas: `docs/capturas/aportantes/v4/`. Probado a 390 y 1440 px: 0 errores de consola, 0 px de desborde, los 3 veredictos con API simulada.

**Para dirección** (lo que falta; todo con mi recomendación)
1. **Prueba con la base real:** pedir a una persona con llaves (`.env.local`) que corra el servidor local y envíe la precalificación con nombre «Prueba …» y un número de predio real; el lead debe aparecer con las notas de arriba. Recomiendo hacerlo antes de publicar.
2. **Regla de «apto»:** m² mínimo 200 (Byron, 25-nov; antes 600) y zona más **pisos permitidos ≥ 2 (propuesta mía, sin confirmar)**; sin dato del catastro nunca se rechaza. Confirmar el 2.
3. **Seguimiento automático de los «no califica»:** hoy todo lead nuevo entra a la secuencia automática de seguimiento; los fríos (no califica) también. Decidir si se excluyen.
4. **Textos legales del fideicomiso** (popup y franja): explicación general y siempre «lo revisa tu abogado». Falta que Byron los confirme con su abogado, y también la lista de papeles (escrituras, certificado de gravámenes, predial al día, cédulas) y «propuesta por escrito / revisión de abogado» como pasos del proceso.
5. **Fotos de Byron:** uso el retrato de la calle y tres fotos de obra; confirmar cuáles quiere y los pies de foto.
6. **Videos:** falta subir los MP4 a Storage (necesita llaves) y renderizar los otros 7 (misma plantilla). Mientras tanto los popups muestran la animación propia. Voz: no se puso (regla de Byron: nada de locución de robot).
7. **Publicar `/aportantes`:** sigue sin enlazar y con `noindex`; falta el «dale» de Byron.

## §5 · 2026-11-25 — PUBLICADA con el «dale» de Byron
`/aportantes` sin `noindex` y en el sitemap. URL: https://crm.321archlab.com/aportantes. Siguen abiertos los puntos 1–6 de «Para dirección» del §4 (sobre todo la prueba con la base real y los textos legales del fideicomiso).

**Cambio (Byron, 2026-11-25): el tamaño mínimo del terreno es 200 m², no 600.** Está en un solo lugar (`src/data/aportantes-requisitos.json` → `m2_minimo` y `precalificacion.m2_minimo`); toda la página y la precalificación lo leen de ahí. Cambiado también en el agente de WhatsApp (`agente-prompt.ts`) y en el mensaje del filtro de 24 h (`filtro-24h.ts`). **Siguen diciendo 600 m² los creativos de pauta de aportantes** (imágenes y textos en `scripts/anuncios/321-aportantes/`, ya publicados o en borrador en Meta): los rehace el área de anuncios.

## §6 · 2026-11-25 (madrugada) — Videos explicativos con voz, «levantamos los fondos», bordes y arreglo del scroll (Byron)

**Pedidos:** «manda todos los videos», «con voz y todo», «debe ser un video explicativo», «esas animaciones no me gustan», agregar que 321 valida el
proyecto, levanta fondos (sobre todo), crédito bancario, fuerza de ventas y estrategias comerciales; «no quiero bordes descuidados»; «al salir de una
explicación se cuelga el sitio»; razón social «321 Soluciones Inmobiliarias S.A.S.».

- **Arreglo del cuelgue:** el popup tocaba `body.style.overflow` y al cerrarse borraba el `overflow-x: clip` del que dependen las escenas pegadas.
  Ahora el bloqueo detiene Lenis (`src/lib/aportantes-scroll.ts`). Probado: tras cerrar, `overflow-x` sigue en `clip` y el scroll avanza (celular y escritorio).
- **Videos (9, con voz):** `scripts/videos-aportantes/` (ver su `LEEME.md`). Mundo isométrico como la portada, voz Kokoro en español, subtítulos,
  cámara automática. `check` sin errores en los 9. La voz se midió (−16,7 LUFS) pero **no se escuchó**: la transcripción de control necesita un
  servidor bloqueado en este entorno.
- **Popups:** fuera las animaciones de íconos. Cada popup muestra su video (si `NEXT_PUBLIC_APORTANTES_VIDEOS_URL` está puesta) y debajo los pasos
  numerados en texto. Nueva explicación **«Cómo financiamos el proyecto: fondos, crédito y ventas»**.
- **Contenido:** sección nueva «Del resto nos encargamos nosotros» con «Levantamos los fondos» destacado (abre su video) + validar, crédito bancario,
  fuerza de ventas y estrategia comercial; comparación, recorrido (paso 4), portada (acto 3), quién pone qué y preguntas («¿Tengo que poner dinero?»).
- **Bordes:** el dibujo del recorrido ya no deja franjas blancas (marco 4:3 exacto, `slice`) y los radios quedaron unificados (tarjetas 28 px, paneles 36 px).
- **Razón social:** `EMPRESA.razonSocial` (`NEXT_PUBLIC_EMPRESA_RAZON_SOCIAL`, por defecto «321 Soluciones Inmobiliarias S.A.S.») en el cargo de Byron y el pie.

**Para dirección**
1. **Subir los 9 MP4** a una carpeta pública (Storage o R2; aquí no hay llaves) y poner su URL en `NEXT_PUBLIC_APORTANTES_VIDEOS_URL` en Vercel.
   Mientras tanto los popups muestran los pasos en texto.
2. **Voz:** es sintética (Kokoro, voz masculina «Alex» en español). Si Byron quiere su propia voz o la voz del motor (Gemini), se cambia en `generar.mjs`
   y se vuelve a generar. Confirmar si se dice «tres dos uno» o «trescientos veintiuno».
3. **«Tú no pones el dinero de la construcción»** (sección de fondos): sale del pedido de Byron («nos encargamos de levantar fondos»); confirmar que
   aplica a todos los aportes. Captar fondos de terceros está regulado: el aviso dice que las condiciones quedan por escrito y que no hay promesa de rentabilidad.

## §7 · 2026-11-25 — Revisión de detalles en celular y escritorio
- Revisada sección por sección a 390 y 1440 px (Playwright): 0 errores de consola; lo único que se sale de pantalla es la franja de palabras (a propósito).
- Arreglado: grilla de explicaciones 3×3 (antes quedaba una tarjeta sola), bloque «Levantamos los fondos» con las otras cuatro en 2×2, los enlaces de
  ayuda ya no rompen el renglón, textos que decían «animado» (ahora hay video), pies de foto de obra solo en pantallas grandes, la barra fija del
  celular ya no tapa el final de la página, texto de la casilla de ubicación más corto.
- Subir los videos sigue bloqueado: el entorno no tiene las llaves de R2 ni de Storage del proyecto (las de AWS que hay son de la infraestructura del entorno, no se usan).

## §8 · 2026-11-25 — «Sí a todo» de Byron (vía dirección)

1. **Riesgo municipal: aplicado.** Ya no manda el lote a revisión: califica igual y el riesgo queda en Notas del lead como «Para el equipo: El Municipio registra N
   riesgos en la zona: revisarlos antes de la reunión» (también en Actividad → `metadata.precalificacion.notas_equipo`). Al dueño no se le muestra. Pruebas: 20 ok.
2. **Pisos permitidos ≥ 2:** confirmado (queda en `src/data/aportantes-requisitos.json`; se quita la marca de «propuesta»).
3. **Voz de los videos:** aprobada (Kokoro `em_alex`, «tres dos uno»).
4. **PENDIENTE LEGAL:** la frase «Tú no pones el dinero de la construcción» (sección «Levantamos los fondos») queda en la página, pero **el abogado de Byron
   la revisa antes de pautar hacia la landing**. Igual que los textos del fideicomiso y la lista de papeles.
5. **Videos → Infraestructura** (orden en `docs/handoff/infraestructura.md`). Lo que necesita:
   - Archivos: `fideicomiso.mp4`, `reparto.mp4`, `quien.mp4`, `fondos.mp4`, `normativa.mp4`, `papeles.mp4`, `camino.mp4`, `predio.mp4`, `construccion.mp4`
     (1920×1080, H.264 + AAC, 2,2–5,4 MB, 18–44 s; 32 MB en total). Están en el contenedor de esta sesión y se le entregaron a Byron por el chat; también se
     regeneran iguales con `node scripts/videos-aportantes/generar.mjs` (ver su `LEEME.md`).
   - Forma de URL que espera el código (`videoDe` en `src/data/aportantes-explicaciones.ts`): `${NEXT_PUBLIC_APORTANTES_VIDEOS_URL}/<id>.mp4`, sin barra final
     (si la trae, se quita). Ej.: `NEXT_PUBLIC_APORTANTES_VIDEOS_URL=https://<bucket público>/aportantes` → `https://<bucket público>/aportantes/fideicomiso.mp4`.
     Los nueve nombres deben quedar tal cual. Es `NEXT_PUBLIC_*`: hace falta un despliegue nuevo después de ponerla.
6. **Creativos con 600 m²:** los rehace ADS (orden en `docs/handoff/anuncios.md`).
7. **Prueba real del registro:** cuando Byron llene la landing con nombre «Prueba…», hay que verificar el lead y borrarlo. **Esta sesión no tiene llaves de
   Supabase**, así que no puede leer ni borrar en la base: lo hace una sesión con `.env.local` (dirección o infraestructura). Qué revisar: lead con
   «Aportante de terreno…» en el servicio, familia `aporte_terreno`, Notas con predio, coordenadas, zonificación, pisos, «Precalificación: …» y, si aplica,
   «Para el equipo»; Actividad «Nuevo contacto desde la página para aportantes de terreno». Por ser «Prueba», no se avisa a Meta.

## §9 · 2026-11-25 — Videos YA en la página (Byron: «necesito esos videos ya en la página»)
- Los 9 videos van dentro del sitio: `public/aportantes/videos/<id>.mp4` (720p, H.264 + AAC, `faststart`) y su portada `<id>.jpg`. **7,6 MB en total.**
  Es una excepción a «sin videos nuevos en git» (#106), pedida por Byron para no esperar a Infraestructura; pesan menos que los de cargotectura.
- El código los toma por defecto (`BASE_VIDEOS = NEXT_PUBLIC_APORTANTES_VIDEOS_URL || '/aportantes/videos'`). Si Infraestructura los mueve a R2 o Storage,
  basta poner la variable y, si se quiere, borrar la carpeta: **la orden a Infraestructura pasa a opcional.**
- Probado en local: el popup carga el video (206 video/mp4) con su portada; el navegador reporta H.264 «probably». Se abren desde las 9 tarjetas de
  «Todo lo que necesitas saber», «Ver cómo funciona» (fideicomiso), «Levantamos los fondos», los enlaces con «?» del texto, el recorrido y las preguntas.
- Para regenerarlos: `scripts/videos-aportantes/generar.mjs` y luego la misma compresión (`ffmpeg -vf scale=1280:-2 -crf 27 -movflags +faststart`).

## §10 · 2026-11-25 — Enlaces a los videos más visibles (Byron: «estos enlaces deben ser más vistosos… que entienda que ahí hay un video»)
- `VideoChip` (Explicador.tsx): tarjeta con miniatura real del video (`<id>.jpg`), play en lava, duración y título. Reemplaza los enlaces sueltos del
  recorrido (cada paso), «La reunión es solo para firmar» (camino y papeles), la comparación (tres formas de recibir tu parte) y la precalificación (cómo copiar el enlace).
- Galería «Todo lo que necesitas saber»: cada tarjeta lleva la miniatura del video con play grande y duración arriba.
- Palabras dentro del texto (preguntas, fideicomiso): píldora con ▶ en vez del «?».
- Duraciones en `DURACION` (aportantes-explicaciones.ts), medidas con ffprobe: si se regeneran los videos, se actualizan ahí.
