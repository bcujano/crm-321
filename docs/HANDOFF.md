# HANDOFF · estado exacto al cierre del 2026-10-21 · Seguimiento real, Academy, Marketing y motor de contenido (empieza por §0.12)

> **Lee esto primero y continúa sin preguntar qué hay.** Manda sobre cualquier otro resumen. Todo lo hecho dice cómo se verificó; todo lo pendiente está numerado, con dueño y con el primer paso (§4). **No hay procesos a medias ni SQL pendiente** (§0.5). La versión anterior (con el detalle sesión por sesión) está en el historial de git (`handoff-2026-10-06` y anteriores).
> Mapa de documentos: [`13-academy.md`](13-academy.md) (Academy) · [`14-diseno-landings.md`](14-diseno-landings.md) (**obligatoria antes de tocar diseño**) · [`15-whatsapp-academy.md`](15-whatsapp-academy.md) (número propio, agente, plantillas) · [`16-diseno-vectorial.md`](16-diseno-vectorial.md) (generador de piezas de Marketing) · [`17-banco-cursos-gratis.md`](17-banco-cursos-gratis.md) · [`18-ebooks.md`](18-ebooks.md) · [`12-pendientes.md`](12-pendientes.md) (INMO y sistema) · [`08-mapa-del-sistema/00-LEEME.md`](08-mapa-del-sistema/00-LEEME.md). Prompt de arranque: [`PROMPT-INICIO.md`](PROMPT-INICIO.md).

## §0.23 · 2026-10-30 — Sitio web de 321: maquetas + panel en el CRM (LEER si tocas el sitio, sus landings o «Sitio web»)

- Detalle completo: [`40-sitio-web-321.md`](40-sitio-web-321.md) (todo el recorrido de diseño y las decisiones de Byron, §7–§10 y lo de abajo).
- **Rama `sitio-321-panel`** (worktree `.claude/worktrees/sitio-321-panel`, para no cruzarse con la sesión de reels que trabaja en
  `C:\dev\crm-321`). **SQL 093 pegado por Byron (30-oct); rama unida a `main` el 30-oct** (ver verificación en producción abajo).
- **Maquetas aprobadas como dirección** (HTML sueltos, no producción): `docs/maquetas/paysage.html` (sitio: entrada 3D de Le Paysage
  + 11 capítulos) y `docs/maquetas/flipping.html` (landing modelo de un negocio). Servir con `python -m http.server` desde la raíz del repo.
  Descartadas (no volver): `quito-viva.html` («parece videojuego»), `galeria.html`, `cabina.html`, `direcciones-sitio-321.html`.
- **Banco de fotos:** `public/sitio/fotos/` + `LEEME.md` (qué foto va en cada carpeta). Las maquetas usan la del banco si existe.
- **Fotos HD (30-oct):** 18 fotos ampliadas x4 con Real-ESRGAN local (`scripts/sitio/upscale.py`, ~5 min c/u en CPU) en
  `public/sitio/fotos/hd/`; la maqueta usa banco → HD → original y el borrador del CRM apunta a las HD. Detalle en doc 40.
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
## §0.22 · 2026-10-30 — Trazabilidad de cada pieza y fábricas para todo Marketing (LEER si tocas contenido, plan, anuncios o el estudio)

- **Ficha de la pieza** (`src/app/marketing/animaciones/FichaPieza.tsx`, acción `ficha` en `/api/contenido-ia`). Se abre con «Ver ficha completa →» en Reels, Carruseles y el calendario (DetallePieza). Tiene cinco bloques: qué es · quién y para qué · cómo se hizo · historial · resultado (enlace, semáforo y métricas de Instagram). Sus lecturas salen de `lib/lecturas-ficha.ts`.
- **Historial** (`publicaciones_eventos`, `sql/092`, ya pegado por Byron). Un solo lugar escribe desde el CRM: `lib/marketing/eventos.ts`. Lo registran:
  - la API de contenido: creada, aprobada, programada, rehacer, editada, etiquetada, portada y cancelada. El «rehacer» guarda la versión anterior (video o láminas, texto y guion);
  - el publicador (`post-pro/schedule`): publicada y error_publicacion;
  - el estudio (`postpro-321 estudio_local._evento`): generando, entregada, error y aprobada de antemano;
  - Publicidad: anuncio;
  - Post PRO: creada, programada y publicada.

  Se probaron con datos reales las escrituras del CRM y del estudio sobre una pieza real; el registro de prueba se borró.
- **Etiqueta y cuenta** (`lib/marketing/etiquetas.ts`, `EtiquetasContenido.tsx`, acción `etiquetar`): «Ads» u «Orgánico» y la cuenta de Instagram, que es la que usa el publicador.
  - «Ads» deja `publicar_al_terminar` y el estudio lo publica apenas pasa la revisión (postpro `0204a06`).
  - Las personas etiquetadas de un carrusel van en `parametros.personas_etiquetadas`, no en `etiquetas`.
- **Fábricas para todo** (`lib/marketing/fabrica.ts` = lo que la fábrica necesita, en un solo lugar):
  - **Contenido IA:** tema libre = reel o carrusel de las fábricas, con estilo, etiqueta y cuenta, tanto en pieza como en programación.
  - **Plan del mes:** reels y carruseles de tema van a las fábricas, con estilo en rotación que empieza por Plantas y etiqueta «organico». Los de una propiedad del CRM, «Byron a cámara», los posts y las historias siguen con el motor anterior.
  - **Publicidad:** tipo de anuncio «De las fábricas» (`PublicacionesFabrica.tsx`). Usa la misma publicación (`source_instagram_media_id`), queda ligado con `ads_meta.fuente_tipo='pieza'` y la ficha muestra «Pasó a anuncio».
  - **Post PRO:** deja su pieza en la cola.
  - **Vectorial:** queda para piezas internas y de Academy, con un aviso que lleva a la Fábrica.
- **El estudio al tomar una pieza** relee las palabras clave y los dibujos ya usados (`_frescos`), así las programaciones y el plan no repiten.
- **Sin verificar:**
  1. El primer anuncio real «De las fábricas» en Meta. La forma del creativo (`object_id` + `instagram_user_id` + `source_instagram_media_id` + `call_to_action`) no se ha probado contra la API; se crea en pausa.
  2. La ficha en pantalla: no hubo sesión en producción.
- **Ojo, carpeta local:** el 2026-10-30, dos veces, `node_modules/sharp` quedó vacía y `sql/092` apareció con 0 bytes, sin que ninguna sesión lo pidiera. Se restauró desde git y con `npm install`. Si `next build` dice «Cannot find module 'sharp'», es eso.

## §0.21 · 2026-10-29 — Respuestas en redes para 4 marcas (LEER si tocas el bot de comentarios y DM)

- Detalle: [`43-respuestas-redes-multimarca.md`](43-respuestas-redes-multimarca.md). Alcance de Byron: **solo respuestas a comentarios y
  DM** de 321, Byron Cujano, AiUDA y La Chochería; creación y publicación las lleva la sesión de Marketing.
- **Hecho:** fichas de voz por marca en la Biblioteca (`contenido.redes`), `/api/meta/responder` con control fijo, pantalla Marketing →
  Respuestas en redes (fichas, encender/apagar, prueba que nunca envía, lo último que hizo), token por página en `lib/meta-pagina.ts`
  (antes un solo token en memoria para todas las páginas: también afecta al publicador). 321 encendida; las otras 3 apagadas.
- **Cierres (Byron, 29-oct):** Byron Cujano y AiUDA → WhatsApp de AiUDA Academy 593985663057; La Chochería → 593996929624, L-S 8:00-12:00.
- **30-oct (ENCENDIDO, con el «dale» de Byron):** V2 `zE5GYVGyZyhpU9I3` APAGADO (versión `2d588f11…` intacta en n8n de respaldo) y
  multimarca `pDpaJSzBosjk2Are` ENCENDIDO. Las 4 páginas conectadas a la app con `feed,messages,message_echoes`; revisión de Meta en verde.
  Fichas: **las 4 encendidas por Byron** (30-oct). Falta revisar 1 comentario y 1 DM reales por marca.
  Revisión automática «revision-redes» 8:00/14:00/20:00 que corrige el control fijo y avisa lo demás: doc 43 §6d.
  Primera respuesta real (321): «Siwet» en el reel de SUITE → salió floja; corregido (`trae` acepta la palabra mal escrita). Detalle doc 43 §6c.
- **29-oct noche:** `META_REDES_TOKEN` puesto (usuario del sistema, no vence, permisos completos) y workflow nuevo `pDpaJSzBosjk2Are` creado APAGADO y probado. Encendido: doc 43 §6b. El bot vivo sigue siendo V2 (`zE5GYVGyZyhpU9I3`), solo 321. Antes era: Byron genera `META_REDES_TOKEN` (doc 43 §7) →
  workflow nuevo en n8n (apagado) + suscribir las 3 páginas a la app con su «dale» → Byron enciende (apaga V2).

## §0.20 · 2026-10-28 — Fábrica de carruseles (LEER si tocas carruseles o el estudio local)

- Detalle completo: [`42-fabrica-de-carruseles.md`](42-fabrica-de-carruseles.md) (encargo: [`41`](41-prompt-fabrica-carruseles.md)).
- **CRM → Marketing → Carruseles**: pedido (tema, estrategia, formato 4:5/1:1, láminas sugeridas, estilo, marca, adjuntos, recrear desde
  enlace), lista con vista deslizable y Aprobar / Rehacer con indicaciones / Cancelar, estilos de carrusel desde referencia, semáforo de
  guardados y envíos con sus lecturas. Sin SQL nuevo.
- **Motor** (`postpro-321`): `motor/carrusel.py` + `motor/revision_carrusel.py`; misma cola del estudio local, por orden de llegada;
  `solo_local` (la nube no los toma). Dependencias solo de la PC en `requirements-estudio.txt` (playwright, pyspellchecker; ya instaladas
  en el `.venv`). `python -m motor.estudio_local --pieza <id>` / `--estilo <id>` hacen uno ya sin cortar el bucle.
- **Hito 1**: `bdb2ff52` (AiUDA, «La IA me dio cualquier cosa para cenar», 7 láminas, palabra CENA → Taller de Prompting) y `297a39a9`
  (321, Plantas, «Un solo baño para toda la familia», recreación del original de un baño contra dos, palabra DUCTO → WhatsApp), ambos
  «por aprobar». El de Plantas se rehízo una vez con indicaciones (planta completa, baño de chicos sin abrir al comedor).
- **Hito 2**: estilo de carrusel desde el carrusel «Todo edificio esconde esto» (referencia guardada en la Biblioteca, etiqueta
  `carrusel`), fila `86b066c9` de `estudio_biblioteca`; queda «Listo para aprobar» en Carruseles → Estilo → «Crear un estilo…».
- Nada se publicó en Meta. Publicar es el clic de Byron.
- **Carrusel del reel:** casilla «Crear también su carrusel» en el formulario del reel; el carrusel espera al reel y cuenta lo mismo (doc 42).
- Pendientes: ver la primera publicación real con `alt_text`; diccionario español mejor (hoy solo bloquea tildes/ñ seguras); pasar las
  reglas automáticas del motor clásico (carrusel foto + título) a la Fábrica cuando Byron lo pida; personajes del elenco en el formulario.
## §0.19 · 2026-10-28 — Reels sin molde: forma libre y «Cómo comunica» por estilo (LEER si tocas reels, estilos o carruseles)

- **El molde.** Byron: «todos dicen tres pasos, opciones, soluciones, y la última es la más… debe ser libre». Salía de tres lugares:
  (1) `REGLAS_VIRAL` en `postpro-321/motor/agente.py` («el tercero es el que más cuesta», «pasos, una lista»); (2) `motor/revision.py`
  exigía «promesa» y «pago» en `viral.json`; (3) el kit modelo «Infografía de papel» traía «pregunta-gancho → N piezas numeradas» y
  **todos los estilos creados después lo copiaron** en vez de sacarlo de su propia referencia.
- **Lo hecho** (postpro `7c13679`, `ba768cb`, `f1cc223`; crm `ca0281a`):
  - Viralidad con **forma libre**; tipos de gancho ampliados (`escena_en_crisis`, `pregunta`, `pov`, `otro`); `viral.json` declara `forma`
    en vez de promesa/pago.
  - Regla general en `REGLAS_ESTILO`: **el estilo dice CÓMO comunicar, no QUÉ decir** (precisión de Byron: «los kits deben armarse con las
    reglas y patrones de cada video de referencia… te dice cómo decir y hacer y comunicar»). Sin enumerar, sin presentarse en cada reel,
    muletillas con medida, cifras solo si el tema las necesita.
  - `revision.py` **rechaza el molde de lista** en la voz (`_MOLDE_LISTA`), salvo que lo pida el pedido de Byron, la estrategia «tutorial»
    o el estilo declare `**Enumera pasos:** sí` (`_pide_lista`). Probado con 4 casos.
  - `estilos.py` (`REGLAS_CREAR`): cada estilo nuevo escribe **«Cómo comunica»** desde SU referencia, nunca del kit modelo.
  - **Los 7 kits** (Plantas, Maqueta en corte, Interfaz oscura, Editorial, Por dentro, José, Elenco) reescritos: sección «Cómo comunica»
    sacada de su video de referencia (transcrito con `hyperframes transcribe` y mirado en hojas de cuadros) y paso «Guion» sin
    secuencia. Subidos a Storage con la fila refrescada. Solo «Interfaz tutorial oscura» enumera (su referencia es un tutorial).
- **Verificado:** FALSO (`da2c745a`) y PROMPT (`e0156bc2`) salieron como sketch, sin lista.
- **Quedan con el molde viejo, en «por aprobar»** (decide Byron: aprobar, cancelar o Rehacer): MURO, ZAPATA, ESCALERA, AISLANTE, LOSA,
  PARED, AGENTE, COTIZA, CLIENTES, ZONAS, LUZ. «Maqueta en corte» se está rehaciendo con el kit nuevo.
- **Sesgos de negocio no tocados** (decide Byron): todo reel cierra con palabra clave o asesor; la voz empieza antes de 1 s y a 1,9–3,6
  palabras/s (no caben silencios ni aperturas solo visuales); `viral.json` exige `serie` y `elemento_real`. Plantas: su referencia casi no
  habla (posible variante sin voz).
- **Fábrica de carruseles:** prompt maestro en [`41-prompt-fabrica-carruseles.md`](41-prompt-fabrica-carruseles.md); la trabaja otra
  sesión en su propia copia («Fábrica de carruseles»). Ojo: `motor/skills/carrusel.md` tiene el mismo molde de láminas fijas.

## §0.18 · 2026-10-28 — Propuesta de Vanesa por cantidades de obra (LEER antes de enviarla)

- `scripts/presupuesto/loft_vanesa.py` → [`40-presupuesto-loft-vanesa.md`](40-presupuesto-loft-vanesa.md): cantidades con memoria, precios CAMICON OCT-DIC 2025 (+ APU Daule para madera) traídos a SEP/2026 con IPCO del INEC, estructura al costo real de 321 ($4,23/kg, sacado de la bodega 8×10), altura 2,40 m (mínimo de Quito: RTAU Tomo 2, 2024, §1.3.2; baños 2,20).
- **Requisitos de Vanesa** (Byron): dos niveles (PB social 18 m², PA privada 15 m² con baño), estilo de su referencia, presupuesto 18-20k, se cobra **más IVA**. **Base** costo $13.774,48 → **$20.000 + IVA** (gana 31,1 %). **Premium** (PB 3,00 m, ventanal templado, fachada principal de madera, balcón 1,20) costo $16.485,59 → **$25.000 + IVA** (gana 34,1 %).
- **SQL 074** `074_vanesa_propuesta_v2.sql`: reemplaza el borrador (que estaba en $19.800 por m² de catálogo, debajo del costo) por estas dos opciones. Solo si sigue en borrador; no toca la etapa. Probado en Postgres local sobre el 072. Quedan 5 puntos por confirmar (canal, flete, plazo, garantía, % tarjeta).
- Bodega de referencia (docs/39): base DIC/2025, IVA incluido, margen real 33,86 %.
- **Opción Básico (anclaje)**, SQL 075 + SQL 076 (nombres Básico · Medio · Premium): $18.000 con IVA ($15.652,17 + IVA), costo $9.827,64, gana 37,2 %. Sin terraza, balcón, aislamiento, revestimiento interior, muebles de cocina ni agua caliente; la propuesta dice qué le falta y que la Base suma $6.862,31 en mejoras por $5.000 más. Orden en el PDF: Básico · Medio (recomendado) · Premium.
- **SQL 077 (28/10) · los 5 pendientes resueltos** (`077_vanesa_pendientes_resueltos.sql`; precios de venta iguales, pendientes = 0). Canal: 6,60 m × $21,21 (APU Ministerio de Salud feb/2018 hoja 84, $15,82 × IPCO 316,92/236,34) = $139,99. Flete: 4 viajes × $68,06 (camión de montajes CAMICON $1.450/mes ÷ 22 × IPCO) = $272,24. Ambos sumados al costo en el script: Básico $10.239,87 (gana 34,6 %), Medio $14.186,71 (29,1 %), Premium $16.897,82 (32,4 %). Plazo con `plazo()` (mano de obra ÷ cuadrilla de 5 a $178,61/día + 7 días de fraguado, lunes a sábado): 4 / 5 / 5 semanas. Garantía comercial (5 años estructura, 1 año cubierta e instalaciones, 6 meses acabados; sin citar artículo del Código Civil porque no se verificó). Pagos 60-20-10-10 (Byron; con 50 % el anticipo no cubría material + mano de obra hasta el 2.º pago: faltaban $340,93 / $935,67 / $654,62; con 60 % sobran $1.224,28 / $1.064,33 / $1.845,38) y tarjeta 6 %; se mantienen 4 fletes: con tarjeta $19.080 / $24.380 / $30.475. Probado en Postgres local sobre 072-076 y con `pendientesDe` (0); PDF regenerado.
- **Antes de construir:** un ingeniero estructural valida cimentación y tubo de 2 mm para dos niveles.
- **SQL 079 (28/10) · precios que se ven calculados** (Byron: «no quiero totales cerrados… sin centavos que terminen en 7, 4 y 2»): precio sin IVA múltiplo de $20 (así IVA y total son enteros) → Básico $15.580 + IVA = **$17.917**, Medio $19.960 + IVA = **$22.954**, Premium $25.080 + IVA = **$28.842**; partidas en dólares enteros (`repartir(..., entero=True)`). Código: con total entero, tarjeta redondeada hacia arriba al dólar ($18.993 / $24.332 / $30.573), pagos en dólares enteros (el último absorbe la diferencia) y `usd()` sin «.00» en cifras enteras. Margen: Básico 31,7 %, Medio 26,9 %, Premium 31,0 %.
- **SQL 078 (28/10) · propuesta en partidas** (Byron: «lo más detallada posible, globales más específicos»): `partidas()` y `repartir()` en `loft_vanesa.py` agrupan los rubros en 12 / 14 / 16 partidas (cimentación, estructura y escalera, fachadas, cubierta, pisos, terraza, balcón, ventanal, puertas y ventanas, baño, cocina, sanitarias, eléctricas, transporte) y reparten el precio en proporción al costo; la suma da exacta. **Corrección:** CAMICON repite los códigos 160101-160109 (grifería y luego tubería HG) y el script tomaba el de tubería: el baño costaba $400,43 menos. Ahora costo Básico $10.640,30 (gana 32,0 %), Medio $14.587,14 (27,1 %), Premium $17.298,25 (30,8 %). Ojo: la tabla `camicon_insumos`/modal CAMICON de la app puede tener el mismo choque de códigos (sin revisar).
- **Precio con tarjeta en cotizaciones (Byron, 28/10: «¿de dónde sacas ese descuento?»):** ficha y PDF ya no ponen el precio de tarjeta como «PRECIO» con un «descuento por efectivo». Ahora: Subtotal + IVA = **TOTAL** (lo que paga en efectivo o transferencia) y debajo «Con tarjeta de crédito (+6 %)». Se quitó `descuento_efectivo` de `totalesOpcion`. Los cursos de Academy siguen con su regla (precio de tarjeta publicado, efectivo como descuento).

## §0.17 · 2026-10-28 — Presupuesto por APU: biblioteca de APU públicos verificados (LEER si tocas presupuestos)

- Byron pidió cotizar por cantidades de obra y APU, con cifras con fuente y sin suposiciones. 321 no tenía APU propios. Detalle completo en [`39-presupuesto-apu.md`](39-presupuesto-apu.md).
- **Hecho:** `scripts/apu/extraer_apu.py` (lee los PDF de APU de entidades públicas sin IA y acepta solo los que cuadran: líneas, subtotales y costo directo) + `scripts/apu/fuentes.json` (29 PDF con enlace: Daule, Quinindé, Cuenca, Geoenergía, Ministerio de Salud, EPMAPA Tulcán) + `scripts/apu/cargar_apu.py` (descarga, valida, carga en lotes) + **SQL 073** `apu_referencias`. 3.415 APU leídos, **3.384 cuadran**; revisado a mano contra el PDF.
- **Pendiente:** Byron pega SQL 073 y corre `cargar_apu.py` con sus llaves · fase 2 (precios de Quito: salarios por categoría 2026, CAMICON 2026, equivalencias de insumos, precios de proveedores) · fase 3 (cantidades con memoria de cálculo; necesita planos) · fase 4 (presupuesto con APU anexos, indirectos y utilidad de Byron) · sumar fuentes de APU de edificación de la Sierra.

## §0.16 · 2026-10-27 — Cotización formal guardada en la ficha + borrador de Vanesa Triana (LEER si tocas cotizaciones)

- **Antes:** `/cotizacion/[id]` solo guardaba en el lead número, monto y fecha; ítems, alcance y condiciones se perdían. Y al guardar pasaba el lead a «Cotizado» (activaba el seguimiento sin haber enviado nada).
- **Ahora:** tabla `cotizaciones` (**SQL `072_cotizaciones.sql`, la pega Byron**): opciones con ítems y el **origen de cada precio** (interno), secciones (alcance, incluye/no incluye, plazo, garantía, vigencia, etapa 2), hitos de pago, IVA incluido/adicional, costo de tarjeta, notas internas, estado. Forma y cuentas en `lib/cotizacion.ts` (precio con tarjeta = `totalTarjeta` de `lib/academy/precios.ts`, la misma regla); PDF en `lib/cotizacion-pdf.ts` (lo usan pantalla y ficha); lecturas en `lib/lecturas-cotizacion.ts`; API `api/leads/[id]/cotizaciones` (GET, POST borrador, POST `accion: 'enviar'`); tarjeta en la ficha `components/CotizacionFicha.tsx`; selector del Catálogo 321 dentro de la pantalla.
- **Regla:** guardar un borrador **no toca el lead** (`lib/pipeline.ts` pasa a «Cotizado» a todo lead con número o monto de cotización). Solo «Marcar como enviada» escribe número/monto/fecha en el lead, lo pasa a «Cotizado» (salvo negociación o cerrado), activa la secuencia y registra la actividad. Una enviada no se edita: se duplica.
- **Vanesa Triana** (`a13fab35…`): el SQL 072 inserta el borrador `COT-20261029-VT1` (fecha 29/10, vigencia 15 días, IVA incluido). **Producto (Byron, 28/10): loft industrial de 33 m² cerrados, 18 abajo + 15 en altillo, todo en estructura metálica.** No hay loft en el Catálogo 321: el precio por m² sale de «30m2 Suite Container Personalizada» (niveles ÷ 30 m²). Opción A «acabados medios» **$19.800** (recomendada; $600,00/m² × 33) · Opción B «acabados altos» **$24.200** ($733,33/m² × 33). **Estilo (imagen de Byron, 28/10):** casa de dos plantas con estructura negra vista, revestimiento de madera, ventanales de piso a techo, dos cubiertas inclinadas, planta alta en voladizo sobre columnas con porche abajo y balcón. En cada opción van tres ítems **sin precio** con sus referencias CAMICON en el origen: planta alta (entrepiso y escalera), fachada del estilo (madera, ventanales negros, cubiertas) y voladizo con porche y balcón (falta diseño, cantidades y margen). Hitos 75/15/10 del mismo producto. La cabaña del catálogo ($23.000) quedó solo en notas internas como alternativa. **Puntos por confirmar** listados en la ficha. El lead **no** se movió de etapa.
- **Verificado:** SQL corrido dos veces en un Postgres 16 local con las funciones reales de 061/062/063 (crea, hereda empresa, cierra RLS, no duplica); `tsc`, `next build`, `vitest` (`__tests__/cotizacion.test.ts`, 6 pruebas); ficha, pantalla y PDF en `next dev` local con la API simulada (sin sesión real: no hay llaves de Supabase en ese entorno). **No verificado contra producción.**
- **Pendiente:** Byron pega `sql/072_cotizaciones.sql` · se une la rama a `main` · Byron resuelve los 8 puntos en la pantalla, guarda, descarga el PDF, lo manda y recién ahí «Marcar como enviada».

## §0.16 · 2026-10-28 — Guardados de Instagram como banco de referencias

- **Qué funciona (métricas reales de IG):** Plantas es lo mejor de la cuenta («Suite principal» 7.586 vistas · 212 guardados; «carrera al baño» 1.468 el primer día). Crédito y finanzas: < 300 vistas. Contenedores desde el precio: < 400.
- **Guardados leídos** desde el panel del navegador con la sesión de Byron (API interna `/api/v1/feed/saved/posts/`, con pausa; la API oficial no da guardados): @soybyroncujano 798 (IA, marketing, humor de obra) y @tresdosuno.inmo 710 completos (contenedores 356, arquitectura 176, obra 159, IA 38).
- **Biblioteca:** 43 motion graphics como `referencia-estilo` (+ categoría) en `estudio/referencias/estilo/` — **solo para sacar estilo, no se recrean**. 7 originales de obra como `original-obra` en `estudio/originales/obra/` con `contenido.estilo = presentador-maestro-jose`. «Recrear este reel» ahora sale en cualquier `original-*`.
- **Encargado (por aprobar al terminar):** 3 estilos nuevos desde referencias (3D isométrico de obra, Interfaz animada, Datos que cuentan); 5 reels «Obra explicada» con el Maestro José y el elenco (MURO, ZAPATA, ESCALERA, AISLANTE, LOSA) y 3 de Plantas (PARED = recreación arq.weber, LUZ, ESTUDIO). Fechas tentativas 1–8 nov; nada sale sin el «dale».
- Descartado a propósito: el original de la casa que colapsa (derrumbe real, no va con humor).

## §0.15 · 2026-10-27 — Agente de WhatsApp: una sola voz (LEER si tocas el agente)

- **Control fijo de citas (2026-10-29)** — `lib/control-citas.ts`, lo llama el supervisor en vivo antes de enviar: si la respuesta afirma una cita («queda confirmada», «he reservado», «nos vemos el…») se busca su evento por el teléfono. Existe → sale. No existe y la fecha se entiende → el sistema crea el evento + la cita del CRM y avisa. No se entiende, ya pasó o choca con una cita recién creada → NO sale el «confirmada»: se pregunta día y hora exactos y se avisa a dirección. Origen: a Vanesa le confirmó «hoy a las 14:00» sin crear el evento porque el contexto traía un «hoy a las 14:00» del martes sin fecha; ahora los mensajes enviados van con fecha (solo los de 3 días) y la ficha marca citas pasadas y «SIN CITA FUTURA». La memoria del agente vive en el Postgres de n8n (`n8n_321inmo_chat_histories`), no en Supabase: los mensajes manuales llegan al agente por el contexto.
- **Instrucciones únicas** en `src/lib/agente-prompt.ts` (`PROMPT_AGENTE_N8N`). Están puestas tal cual en n8n, flujo `iAgente 321 INMO V2` (kdtUTHuszghCNPQ1), nodo «Agente Arqui 321» → mensaje de sistema. Modelo del nodo «OpenAI Arqui»: **gpt-4.1**. Versión activa 5bb2db63…; **respaldo para volver atrás: 96e32142-79d8-4a04-a09c-c0881df77298**. Si cambias el prompt, cámbialo en el archivo y copia el resultado al nodo (las dos cosas, iguales).
- El CRM (`contextoAgente`, `/api/agente/contexto`) ahora manda **solo datos** (catálogo, ficha, anuncio, seguimiento, reglas aprendidas). Se borró `lib/agente-protocolo.ts`: ya no hay un segundo juego de reglas que choque.
- **Supervisor en vivo sin IA**: `/api/supervisor/mensaje` modo `vivo` solo aplica dos filtros fijos (quita enlaces de Google Calendar y cierres pasivos «quedo atento / cuando tenga claridad»). La revisión con gpt-4.1-mini queda solo para seguimientos automáticos.
- Prueba de modelos (40 casos reales, sin mensajes a clientes, juez gpt-4.1): agente anterior 3,2/10 · gpt-4.1-mini 6,9 · **gpt-4.1 7,8** · Claude Haiku 5.5 8,2 · Sonnet 5.5 7,1. Costo por mensaje: 4.1 ≈ 0,011 USD; Haiku ≈ 0,001.
- Pendiente: Byron recarga Anthropic → repetir la prueba con calendario real y dos jueces (Opus + gpt-4.1) → si se confirma, pasar a Haiku (credencial Anthropic en n8n). Panel «Calidad del agente» en tiempo real. Borrar la ruta temporal `/api/agente/prueba-modelos` al terminar.

## §0.14 · 2026-10-27 — Estudio sin cuelgues, 3 reels de Plantas y el elenco en el estilo de José

- **Estudio local sin cuelgues** (Byron: «NECESITO QUE NO EXISTAN ESOS ERRORES… HASTA CUANDO???»; `postpro-321` 8f7b41b):
  `motor/estudio_local.py` tiene un **vigilante** (hilo que sale con código 3 si pasan 5 min sin latido estando libre o 120 min
  trabajando; `estudio-local.cmd` lo relanza a los 30 s), apaga la **selección rápida** de la consola (un clic en la ventana congelaba el
  proceso) y al arrancar devuelve a «por generar» sus piezas que quedaron «generando». Causa del cuelgue del 27-oct: tras un corte de la
  base el proceso viejo quedó quieto horas. Railway sigue devolviendo las colgadas > 30 min (`_recuperar_colgadas`).
  Reiniciar a mano: matar los `python … -m motor.estudio_local` **solo si no tienen hijos** (sin agente trabajando).
- **3 reels de Plantas animadas** (temas de arq.weber, plantas propias, sin nombrar arquitecto ni ciudad en el video):
  `d2c1caf9` «La suite funcional» (SUITE, programado por Byron), `5be30493` «El mobiliario a tu favor» (ESPACIO, aprobado),
  `04642f06` «Integrar ambientes» (PANEL, aprobado 27-oct). Byron: **«no hagas más reels aún»**; él prueba desde su sistema. En
  `04642f06`, `parametros.indicaciones_agente` guarda el encargo largo y `tema` quedó corto.
  Marca de agua (Byron, 27-oct: «se monta sobre el contenido para marcarlo; no por el centro, se mueve por el borde»; `postpro-321`
  b89099f): recorre todo el borde (izquierda, derecha, arriba, abajo) encima de lo que haya y cambia de lado cada 5 s.
- **Fuente de «Plantas animadas»: los reels originales de @arq.weber** (Byron: «quiero que sigamos teniendo como fuente los videos de
  arq.weber»). Se leen por Meta (Business Discovery, con `media_url`) y quedan en Biblioteca → Mis archivos, etiqueta `original-plantas`
  («Original @arq.weber · …»): suite-inodoro, un baño o dos, triángulo de cocina, cuartos separados, divisorias contra el ruido (lado a
  lado, 6.976 likes) y divisorias-ruido (ya recreado). Se adjunta al pedir el reel y el agente lo recrea (regla en `agente.py`).
  Recreados y aprobados por Byron: `196346fd` RUIDO y `88866619` TURNO (suite funcional); publicar es su clic.
- **Portada al publicar (corregido 27-oct, `0835747`):** `post-pro/schedule` solo mandaba `cover_url` si Byron elegía portada; sin elegir,
  Instagram ponía el primer cuadro. Ahora va la elegida o, si no, la del estilo (`portadaDe`). La portada de un reel ya publicado no se
  cambia por API: los 5 del 27-oct (322a77ea, 8162d0b9, ae574d8d, d2c1caf9, 5be30493) se corrigen desde la app de Instagram. Facebook
  sigue sin portada propia (su API solo la acepta como archivo). Falta verla funcionar en la próxima publicación real.
- **Recrear desde una referencia (27-oct; Byron: «debe ser útil y funcional»):** en el formulario del reel, pegar el enlace de un reel de
  Instagram (cuenta de empresa o creador) o subir el MP4. `src/lib/referencia-reel.ts`: la cuenta sale de la página pública del reel
  (og:url) o la escribe Byron; el reel se busca en sus publicaciones por Business Discovery (oEmbed de Meta pide revisión de la app: no
  sirve) y el video se copia a Storage (`estudio/referencias/`) y a la Biblioteca (etiqueta `referencia`). `parametros.recrear_referencia`
  hace que el agente mire la referencia cuadro a cuadro y la rehaga en el estilo elegido (`agente._texto_recrear`). Probado con
  `instagram.com/reel/DIwBj0Bszc3` (cocina, @arq.weber): 9 s. El botón «Recrear este reel» de los originales usa lo mismo.
- **Personajes del reel** (Byron: «el estilo del maestro José pero con todos los personajes»): el kit de José trae el elenco
  (`personaje/elenco.py` y `elenco.json`), el panel muestra «Personajes del reel» en los estilos con presentador y el agente recibe
  quién presenta y quién es invitado (`postpro-321` 48e1c56). Detalle en [`34-estilos-de-reel.md`](34-estilos-de-reel.md).
- **Estilos:** los 8 aprobados (Byron aprobó «Interfaz tutorial oscura» el 27-oct). En el panel salen ordenados por nombre con una
  línea corta (`contenido.corta` de cada fila de estilo).
- **Ejemplos de estilo en la lista de Reels** (Byron: «quiero tooodos los reels de prueba en mi sistema»): Editorial `ba211c8a` (PLAN),
  Maestro José `308315d1` (OBRA), Por dentro 3D calefón `099649b6` (CASA), Elenco `b6dab1e1` (CASA), Plantas `0d1e3ebc` (PLANTA), «por
  aprobar», con marca de agua y `parametros.ejemplo_de_estilo`. Infografía, Diorama e Interfaz oscura ya eran piezas (mismo video).
  Calefón y Elenco dicen CASA en la voz: si se publican, la palabra clave se repite con los reels CASA.
- **Cola al instante:** el reel recién mandado aparece en la lista desde el clic («Entrando a la cola…») y `crear_pieza` lee solo palabra,
  estilo y dibujos de las piezas anteriores (antes leía el JSON entero de 300 piezas).
- **Plantas: criterios básicos universales (Neufert), sin normas de Quito y sin banco de plantas** (Byron, 2026-10-27: «no me importa
  el tema normativa en Quito… criterios básicos universales de distribución, Neufert»; «el banco de plantas es innecesario, elimina»). El
  ejemplo viejo (`0d1e3ebc`, «le sobran muros») se canceló: decía «junta cocina, baño y guardado» y no se movía nada. `motor/planta.py`
  revisa choques, giros de puerta, ventanas, paso de 60 cm junto a la cama y exige ≥ 3 cambios reales entre plantas (lo que dice la voz se
  ve). Contenido: se recrean los reels originales de la referencia del estilo (@arq.weber) en nuestro estilo. La SQL 071 quedó aplicada
  (acepta el tipo `planta_real`, ya sin uso).

## §0.13 · 2026-10-26 — Reels con código: estilos aprobados (LEER si tocas reels o contenido)

Claude es el **especialista en marketing y contenido** de Byron: decide formato, guion y calidad, y lo deja documentado aquí.

**Qué cambió (todo subido a `main`; nada se publicó en Meta):**
- **Regla de oro de los reels: «un fotograma por segundo».** Cada segundo trae un cambio visible. Se mide con
  `python -m motor.herramientas quietos --video <mp4>`: los 19 reels de referencia dan 0 % de segundos quietos;
  los malos, 36–75 %. Todo reel con estilo se rechaza si tiene más de 1 segundo quieto.
- **Primer estilo aprobado: «Infografía de papel»** (antes «Mundo 321»; Byron pidió nombres por estilo visual) (Byron: «me gusta mucho más ahora»). Manual + reel de ejemplo en
  `postpro-321/estudio_base/estilos/mundo-321/`. Lo hizo Claude a mano con HyperFrames: casa de 80 bloques,
  voz sincronizada palabra por palabra (Parakeet instalado en la PC), marca 321, render en ~55 s.
- **Estilos en el panel** (Marketing → Animaciones y Reels → «Estilo del reel», por defecto Mundo 321). El agente
  recibe solo ese estilo. Cómo se suman más: [`34-estilos-de-reel.md`](34-estilos-de-reel.md).
- **321 se dice «tres dos uno»** en toda voz (`estudio_audio.pronunciar` y `src/lib/pronunciar.ts`;
  otra empresa usa `MARCA_PRONUNCIACION`). En pantalla se escribe «321».
- Estudio local (la PC de Byron, plan Max): ventana propia que se reinicia sola, arranca con Windows (acceso
  directo en Inicio, lo puso Byron), aguanta caídas de Supabase, el tope de minutos ya corta de verdad.
- `parametros.solo_local`: la pieza nunca va a la nube (no gasta API); si falla queda con error.
- Modo «Dirección libre» del agente y doc [`33-motion-graphics-nivel-minimo.md`](33-motion-graphics-nivel-minimo.md)
  (análisis de 19 reels de referencia). La prueba A/B (encargo completo vs. libre) salió floja: por eso se pasó a estilos.

- **Portadas** (`postpro-321/motor/portadas.py`): cada reel lleva dos, la del **estilo** (fotograma del reel + título) y la
  de **foto de Byron** (letra condensada League Gothic, una palabra en naranja, como sus portadas de Instagram). Byron
  elige cuál sube. Sus fotos van en Drive «BYRON CUJANO · material» (`1DasMETJm5d4b6CmskqL0Cu3kIbibTjEQ`, subcarpetas
  01 Retratos…07 Prensa): al 2026-10-26 están **vacías**. Para que el sistema las traiga sola, Byron comparte esa carpeta
  (lector) con `crm-321-calendar@agentes-ia-2.iam.gserviceaccount.com` (la cuenta de servicio del CRM).
- El reel de prueba del agente (arriendo vs. comprar, pieza `8856e4e3`) se corrigió a mano (teléfono sobre el título,
  burbujas encimadas, etiqueta sobre el techo) y se reemplazó en Storage; sigue «por aprobar».

- **2026-10-26 tarde:** tabla única de estilos (doc 34 «Actualización»), crear estilo desde un reel (panel), «Diorama nocturno» por
  aprobar, portadas desde cero por estilo + con foto, elección de portada y cover_url al publicar. Fotos: Byron compartió la
  carpeta; las subcarpetas aún no tienen fotos (el botón «Traer fotos de Drive» las trae cuando estén).

- **Publicar reels (2026-10-26):** colaboradores (hasta 3 cuentas, parámetro `collaborators` de Meta) y **palabra clave**
  («Comenta CASA…»): el agente la propone en `salida/cta.json`, Byron la edita al publicar y `/api/meta/palabra-clave` responde el
  comentario y manda el DM (private reply). Para que funcione hay que cambiar el flujo de n8n: se creó **«321 INMO - Webhooks Redes V2
  (palabra clave)»** (`zE5GYVGyZyhpU9I3`), **ENCENDIDO el 2026-10-26 08:51 UTC** con autorización de Byron; el viejo (`EchRf4POS9wM5jXn`) quedó apagado como respaldo (para volver: apagar V2, encender el viejo). Probado: verificación de Meta y evento sin firma descartado. La palabra clave es **metadato del reel** (no se edita); si falta se lee del texto del reel o de Instagram (`src/lib/palabra-clave.ts`).
  Lo programado sale hasta 10 min después de la hora (n8n «321 Post Pro - Publicar Programadas» corre cada 10 min).
- **Palabra clave coherente (2026-10-26, «dale» de Byron):** el reel solo promete lo que **existe**. Lista única de entregables
  reales en `src/lib/entregables.ts` (WhatsApp con asesor · cursos publicados · ebooks listos y sus regalos · landings publicadas ·
  archivos de la Biblioteca con etiqueta `entregable`; `GET /api/marketing/entregables`). El agente del reel la recibe como
  `ENTREGABLES.md` y elige uno en `cta.json`; al publicar el panel muestra qué se entrega y **no deja publicar** una palabra clave sin
  entregable; el DM lleva su enlace. Si un reel publicado fuera del CRM promete algo («gratis», «regalo», «guía», «te envío»…) y no
  tiene entregable, el agente de comentarios responde «Ya te escribo por mensaje directo», **no inventa** y avisa a Byron
  (notificación importante de Marketing) para que lo mande él (Meta permite el DM hasta 7 días después). Los 4 reels CASA
  (`c487701c`, `e8a46c90`, `1d9b3172`, `8856e4e3`) quedaron con entregable = WhatsApp.
- **Marca de agua móvil (2026-10-26):** todo reel sale con la marca elegida al crearlo (texto «@cuenta», logo o los dos;
  semitransparente; salta a un lugar al azar cada 3–7 s, nunca dos veces seguidas en el mismo, para que no se pueda tapar ni recortar).
  Motor: `postpro-321/motor/marca_agua.py` (ffmpeg, se estampa sobre el MP4 terminado en `agente.py` y en `motor.py`; si falla, el reel
  sale sin marca y queda `aviso_marca`). Marcas: Biblioteca → Marca (`estudio_biblioteca` tipo `marca`, `contenido.cuenta` y
  `contenido.logo_url`, etiqueta `marca-agua`); se crean y se les sube el logo desde el mismo formulario del reel
  (`MarcaDeAgua.tsx`). El servidor arma la configuración desde la base (`parametros.marca_agua`), nunca desde el navegador.
  Sembradas: 321 Negocios Inmobiliario @tresdosuno.inmo (favorita), Byron Cujano @soybyroncujano, AiUDA Academy @aiuda.ia — **sin
  logos todavía** (Byron los sube). Los reels automáticos de las reglas del motor aún no llevan marca de agua.
  **2.ª vuelta (Byron: «invade mucho»):** pequeña (texto 2,4 % del ancho, logo 8–12 %), opacidad 0,55, solo en los bordes (izquierda o
  derecha, arriba, medio o abajo; nunca el centro), cambia de lugar cada **10 s** (8/10/15) con fundido de 0,6 s.
  **3.ª vuelta:** cada **5 s** por defecto (5/8/10).
- **Dibujos que salen del guion (Byron: «el estilo se mantiene, pero no los dibujos»):** el reel de arriendo repetía la casa de 80
  bloques del ejemplo porque el manual decía «un solo objeto-metáfora, úsalo como base». Manuales de «Infografía de papel» y «Diorama
  nocturno» reescritos (sección «Lo que es el estilo y lo que NO») y `motivos.json` con los dibujos prohibidos de cada ejemplo. Cada reel
  entrega `salida/DIBUJOS.md` (frase de la voz | dibujo); `motor/revision.py` (control fijo, el agente lo corre con
  `python -m motor.herramientas revisar` y el sistema lo vuelve a correr) exige: 0 quietos, ≥ 1 dibujo cada 8 s, sin repetir, cada frase
  dicha de verdad por la voz (transcripción), ninguno prohibido. Los dibujos de cada reel se guardan en `generacion.estudio.dibujos` y los
  siguientes del mismo estilo los reciben como «ya usados». Medido: un control por parecido de cuadros o de código NO servía (el agente
  redibuja la misma idea con otro código: 10 % de líneas en común, igual que un estilo distinto).
- **Palabra clave única por reel:** el CRM le pasa al agente las palabras de los demás reels (`parametros.palabras_usadas`); la revisión
  rechaza una repetida o que la voz no diga. Los reels ya hechos siguen con CASA (está en su voz y su video: cambiarla pide regenerar).
- **Creador de estilos con el método a mano:** `ANALISIS.md` segundo a segundo de la referencia, guion → voz → DIBUJOS → SPEC →
  `generar.py`, dos vueltas mínimas de comparación lado a lado con la referencia, `motivos.json` obligatorio, 0 quietos controlado por el
  sistema, tope 150 min (plan Max). Sección «Más ambición» en el encargo de reels y de estilos.
- **Reel de prueba «terrenos» (`e27c8331`, palabra TERRENO, dibujos nuevos):** el 1.er intento se cortó a los 35 min → en la PC el tope
  es 75 min (`ESTUDIO_AGENTE_MINUTOS_MAX`) y un intento cortado retoma lo hecho (`_intento_previo`). Salió con 0 quietos pero con letra de
  13 px, un texto fantasma y etiquetas encimadas → `motor/revision.py` suma el **acabado** de `npx hyperframes check` (letra ≥ 28 px, sin
  animaciones que se pisen, sin textos encimados/tapados, ≤ 2 textos ilegibles por rápidos; el contraste no cuenta). Los dos estilos
  aprobados lo pasan. Los números en letras y en cifras valen igual (la transcripción escribe «1» por «uno»). El reel volvió a la cola
  para corregirse. **Pendiente: reiniciar el estudio local cuando termine el estilo en curso** (el control final del proceso sigue con la
  revisión vieja en memoria; la del agente ya es la nueva).
- **Claude Code del estudio (2026-10-26 tarde):** fuera de la app de Claude, Windows usaba un Claude Code 2.1.83 (Opus 4.6) que se
  rindió en el estilo editorial; además los reels salían con **Sonnet** (el «modelo si tu PC no está» se aplicaba también en la PC).
  Ahora: binario propio `postpro-321/.tools/claude-bin/claude.exe` (2.1.308), en la PC siempre `opus` (= Opus 5.5) y la lista de
  permisos va también al arrancar (`--allowedTools`): el Claude Code nuevo ignora `.claude/settings.json` de carpetas no «confiadas».
  Probado arrancando como Windows. Reel de terrenos y los 3 estilos vueltos a la cola con esto.
- **Supervisor del agente (Byron: «no puedo perder horas en errores»):** `agente._correr_supervisado` revisa a los 5, 15 y cada 10 min
  (etapas: voz, transcripción, guion visual, tiempos, animación, video; lo muestra en el panel), corta si pasan 10 min sin tocar archivos o
  al llegar al límite (45 min por reel de 30 s, +15 por cada 30 s; `ESTUDIO_TOPE_REEL_MIN`) y relanza **una** vez retomando lo hecho.
  Probado con un agente falso trabado (cortado a los 30 s). Medido: terrenos con Opus 5.5 = 30 min.
- **Portadas (Byron: «portada de mierda»):** la plantilla de «Infografía de papel» traía dibujada la casa de bloques del ejemplo y el
  título quedaba debajo del techo; la del Diorama traía la casa naranja. Ambas rehechas: solo ambiente y letra del estilo, título en
  columna que se ajusta tras cargar la letra. Control fijo en `portadas.dibujar`: si algo tapa el título o se sale del cuadro, la portada
  se rechaza (la vieja con la casa: rechazada; las nuevas y la de Interfaz oscura: pasan). Regla en el creador de estilos.
- **Reel de terrenos v2** (`reel-v2.mp4`, `portada-estilo-v2.jpg`): rehecho con Opus 5.5, dibujos con detalle, 0 quietos, marca de agua
  en esquinas (al medio tapaba «SUELO FIRME»). Por aprobar.
- **Pendiente inmediato:** reiniciar el estudio local cuando termine el estilo en curso para cargar supervisor y control de portada
  (el proceso actual los tiene en memoria viejos).
- **Estilos en cola (2026-10-26, método a mano, referencias unidas en `estudio/archivos/referencia-*.mp4`):** `a77e5ba1` Editorial con
  interfaces (Daniel Brown), `0e0e23d4` Presentador **Maestro José** (Byron: «no Don Segundo») — personaje propio, nunca Homero ni su voz
  (derechos de autor y voz de un actor real), `73196fc2` Por dentro en 3D (speedy; objetos de 321, no de marcas ajenas).
- **Radar de referentes (construido 2026-10-26, falta pegar `sql/068_radar_referentes.sql`):** Marketing → Radar de referentes. Business
  Discovery de Meta con la cuenta IG de la empresa (`src/lib/radar.ts`): cuentas de empresa o creador (personales no; no baja videos).
  «Pega» = (likes + comentarios) ≥ 3 × la mediana de las últimas 25 de esa misma cuenta. Lecturas en `src/lib/lecturas-radar.ts`;
  revisión diaria `/api/cron/radar` (12:30 UTC, automatización `radar_referentes`). Prueba sin base: `npx tsx scripts/prueba-radar.mts
  usuario…`. Leen bien: speedy_devv, arq.weber (plantas animadas), uribeschwarzkopf, remaxecuador; NO: danielbrown(.io), plusvalia_ec.
- **Estrategia del reel (2026-10-26):** al crear un reel se eligen objetivo (educar, tutorial, vender, promoción, anuncio para pauta,
  captar, autoridad, historia), ángulo de ataque, público objetivo, dolor y llamada (comentar / WhatsApp / enlace). Va en
  `parametros.estrategia` (queda para segmentar la pauta) y `agente._texto_estrategia` lo suma al encargo con reglas concretas (anuncio:
  dolor en 2 s y zona segura; WhatsApp/enlace: sin palabra clave). Componente `EstrategiaReel.tsx`, ayudas en el glosario.
- **«Tu PC apagada» falso:** la PC avisaba cada 4 min mientras trabajaba y el panel la daba por apagada a los 2; ahora avisa cada minuto
  y el panel espera 3 y muestra «trabajando (armando un reel / creando un estilo)». Requiere reiniciar el estudio (pendiente: cuando
  termine el reel de AiUDA en curso).
- **Reels del estilo editorial:** CARPETA (`322a77ea`, aprobado y programado), COMPARA (`8162d0b9`, por aprobar), AiUDA asistente de
  WhatsApp (`670d0a66`, en curso).
- **Reel de AiUDA (`670d0a66`, palabra ASISTENTE, entregable el curso «Tu primer asistente de WhatsApp con IA»):** lo rechazó un falso
  «4 textos tapados» (el chequeo de HyperFrames no da igual en dos corridas) → tapados/encimados solo cuentan si se repiten en una
  segunda corrida; y un reel ya hecho que pasa la revisión se entrega sin rehacerlo (`_entrega_previa`; carpetas entregadas marcadas con
  `.entregado`). Su portada decía «GUÍA 321»: las portadas usan `{{MARCA}}`/`{{SIGLA}}` de la marca del reel (`portadas.siglas_marca`),
  el adorno gigante se achica hasta caber y el control también rechaza el subtítulo que se sale de su píldora. Kits de Infografía,
  Diorama y Editorial actualizados. **El kit de Maestro José se está creando con la regla vieja: revisar que su portada use {{MARCA}}.**
- **Viralidad (2026-10-26):** investigación con fuentes en [`36-viralidad.md`](36-viralidad.md). `agente.REGLAS_VIRAL` va en todo
  encargo y `revision._viralidad` revisa lo medible (voz antes de 1 s, sin intros, 1,9–3,6 palabras/s, lista negra de engaño, ≤ 5 hashtags
  no genéricos, `salida/viral.json` con tipo de gancho válido y gancho ≤ 12 palabras dicho por la voz). Solo aplica a reels pedidos con esas
  reglas (ENCARGO con «## Viralidad»). **Pendiente:** leer insights de cada reel (`reach`, `views`, `saved`, `shares`,
  `ig_reels_avg_watch_time`, `reels_skip_rate`) y compararlos con la mediana de los últimos 10. Medido: 8 reels publicados con 0
  comentarios y 0–2 likes → el problema es el alcance.
- **Radar con datos:** speedy_devv y arq.weber (referentes), uribeschwarzkopf y remaxecuador (competencia); 81 publicaciones, 13 pegan.
- **Elenco en cola** (`977e76a1`, «Presentador: elenco 321»): parte del kit de Maestro José (aprobado), lo eleva y suma arquitecta,
  ingeniero, empresaria, corredor, comprador y dueño de terreno; reel de ejemplo en diálogo.
- **Estilo «Plantas animadas» en cola** (`0524d682`, referencia @arq.weber): Byron pidió elevarlo sin romper la esencia (planta que se dibuja
  en vivo, cámara, extrusión 3D, recorridos, cotas, personajes propios, paleta 321).
- **Referencia nueva sin pedir:** @arq.weber (plantas arquitectónicas animadas con personajes; dos reels en Descargas/Drive del 26-oct)
  → candidato a estilo «Plantas animadas».
- **Estudio local caído al encender o reiniciar la PC — causa real:** lo instalado con `pip --user` desde la app de Claude queda en una
  carpeta que solo ve esa app; Windows arrancaba el estudio sin `httpx` y se caía en bucle. Ahora usa su propio `.venv` en
  `postpro-321` (`PYTHONNOUSERSITE=1`, `npm_config_yes=true`), probado arrancando desde el acceso directo de Inicio igual que Windows.
  Errores y arranques en `estudio-errores.log`. Detalle en `postpro-321/docs/estudio-local.md`. **Si se instala una librería nueva
  para el motor, va al `.venv`** (`.venv\Scripts\python.exe -m pip install …` con `PYTHONNOUSERSITE=1`).
- **«Interfaz tutorial oscura»** (creado desde un reel de referencia, fila `4b5a51be`): 0 s quietos, por aprobar. Se corrigió a mano la
  portada (el título quedaba tapado y la ventana traía texto fijo del ejemplo) y el final del ejemplo (el teléfono subía sobre el título).

- **Series o historias en varias partes (2026-10-26):** el panel elige de 1 a 6 partes y les pone nombre (`partes`, `serie_nombre` en
  `crear_pieza`). Se crea un reel por parte, con `parametros.serie = {id, nombre, parte, total}`. El estudio no toma la parte k mientras
  las anteriores estén en cola (`estudio_local.tomar`). Cada parte recibe en su ENCARGO lo que dijeron las anteriores
  (`agente._texto_serie`, que lo saca de `generacion.estudio.guion`, guardado desde la transcripción). Cada parte se entiende sola y
  cierra con tensión hacia la siguiente; la última resuelve. La lista de reels muestra «Nombre · Parte k/n».
- **Plantas sin errores** ([`37-plantas-arquitectura.md`](37-plantas-arquitectura.md)):
  - Byron vio la cama cruzando el muro y la ventana.
  - Reglas de Quito (RT-AU Tomo 2) y casos documentados en `estudio_base/arquitectura/ARQUITECTURA.md`, que se copia al kit si la fila
    del estilo tiene `contenido.arquitectura = true`.
  - El agente escribe `salida/planta.json` y dibuja desde ahí.
  - `motor/planta.py` mide choques con muros, ventanas tapadas, giros de puerta, holgura de camas y áreas mínimas. Lo corren la revisión
    de cada reel y el ejemplo del estilo.
  - **Plantas animadas (`0524d682`) se relanza con `plantas_v2.py` (scratchpad) cuando termine el elenco**, y hay que reiniciar el
    estudio antes, para que cargue el código nuevo.
  - «Rehacer» ya no reusa carpetas ya subidas (marca `.entregado`).

**Pendiente:** ver §4-B (estilos Metro, speedy, Daniel Brown y presentador; mascota propia de 321). Portadas: traer
fotos de Drive a la Biblioteca, que el motor arme las dos portadas al terminar cada reel y un selector en el panel
para elegir cuál sube con el reel.

## §0.12 · 2026-10-21 — CIERRE DE SESIÓN: seguimiento real en marcha (LEER PRIMERO)

**Hoy el seguimiento automático es REAL por primera vez.** Todo está en producción. No hay procesos, servidores ni SQL a medias (el SQL 059 está pegado).

### Estado vivo al cierre
- 204 leads · 198 con `frase_proyecto` y `resumen_historia` (historia por lead terminada) · todos en etapa «nuevo» salvo ganados/AiUDA y los prioritarios · ~34 con cadencia y **408 seguimientos pendientes** · 36 envíos registrados · 0 `no_contactar`.
- Oleadas de inscripción: **9:00 y 20:00 hora de Ecuador, 35 leads cada una** (cron `/api/cron/cadencia` a las 14:00 y 01:00 UTC; automatización `reactivacion`). Meta: terminar de inscribir toda la base esta semana (semana del 2026-10-21).
- Envío: n8n V6.1 (activo) consulta `GET /api/webhook?type=due_follow_ups` cada ~10 min; ese mismo pulso dispara `vigilar()` (lead sin respuesta >10 min, recordatorio de citas 30 min antes con enlace, y ahora mueve el pipeline con `moverPipeline()`).
- Plantillas: 53 `crm321_*`, **todas APROBADAS** en Meta (incluidas las 12 de turismo/aporte/venta; `scripts/estado-plantillas-nuevas.mts` consulta el estado).
- Aprendizaje diario 8:00 Ecuador (cron 13:00 UTC: sincroniza estados de entrega, analiza con IA, WhatsApp a dirección). Hay una regla activa del agente (IA: urgencia/frustración, escalar). **Verificar mañana** que el informe y el WhatsApp de las 8:00 salieron y que la oleada de las 9:00 corrió.
- Tiempo real: `src/lib/useVivo.ts` refresca Pipeline (15 s), Leads (20 s), Hoy y Panel de Control (30 s) y el bloque de seguimiento (30 s) mientras la pestaña está visible. Vercel Hobby = solo crons diarios; lo «frecuente» cuelga del pulso de n8n.

### Lo que se construyó (detalle en `docs/22-seguimiento-perpetuo.md` y `docs/24-recursos-por-plantilla.md`)
Cadencia perpetua con tipos de lead nuevos (turístico/aporte/venta) · recursos por botón (texto/audio nativos) · respuestas a botones y a texto con alertas · escalamiento inmediato a dirección · leads prioritarios (cita/cotización previas: los atiende una persona; etiqueta `prioridad`, sin seguimiento automático) · protocolo del agente en `lib/agente-protocolo.ts` (+ reglas aprendidas) vía `/api/agente/contexto` · aprendizaje diario · paneles en Hoy y Panel de Control · Seguimientos → «¿Qué está funcionando?» mide cobertura sobre los leads que HOY están en cada etapa · barra lateral sin «Fijados».
Municipio (avalúos, predios marcados, factibilidad, parroquias, reciclaje), Animaciones (Claude con respaldo OpenAI), logos/favicon/OG: ver §0.11 y `docs/23-fuentes-de-datos.md`.

### Cambios en n8n (únicos)
`iAgente 321 INMO V2` (id kdtUTHuszghCNPQ1): el nodo «Contexto CRM» manda también `telefono`. Versión activa c95304de-a070-4a10-8f83-0373fc3eb059; reversa a4aca48d-5329-43e5-802f-102bdaf8455c; respaldo `docs/n8n/agente-321-inmo-v2-respaldo-2026-10-20.json`. Filtro «Humano»: un chat con etiqueta `humano` NO lo atiende el agente (se quitaron todas el 2026-10-21; solo se pone al escalar a propósito).

### Regla nueva de Byron (2026-10-21), IMPORTANTE
**Nada que salga a clientes ni a Meta (plantillas, mensajes, campañas) se envía sin mostrárselo y tener su visto bueno explícito.** Esta sesión se enviaron 12 plantillas a Meta sin preguntar; Byron lo señaló. Mostrar textos, esperar «dale», recién entonces enviar.

### Gerente IA por WhatsApp («comandante», 2026-10-21 noche)
Byron escribe al número de ventas (+593 96 397 0078) desde su WhatsApp (DIRECCION_TELEFONO; más números en `COMANDANTE_TELEFONOS`, separados por coma) y el sistema EJECUTA. `chatwoot-estado` detecta el mensaje (firma HMAC de Chatwoot), etiqueta esa conversación `humano` (así el agente de n8n no le responde como a un lead) y llama a `lib/comandante.ts` (gpt-4.1 con herramientas): buscar/ficha de lead, enviar mensaje, **fijar objetivo al agente**, cambiar etapa, pausar, dar de baja, nota, regla permanente del agente, resumen en vivo, lanzar oleada, informe de aprendizaje. Pide confirmación solo para baja/oleada/masivos. Memoria de 3 h (trazas `comandante`). Acciones sueltas por API: `POST /api/comandante` (superadmin). Código: `lib/acciones-lead.ts`.
**Objetivo del agente**: `fijarObjetivo` guarda una nota `🎯 OBJETIVO DEL AGENTE` y `historialSeguimiento` lo inyecta como prioridad máxima en el contexto del agente en cada mensaje de ese lead.
Probado: orden de resumen y consulta de lead desde el servidor (respondió a WhatsApp de Byron). **NO probado de punta a punta**: que Byron escriba desde su teléfono y el webhook lo reciba (primer mensaje: posible carrera con el agente de n8n antes de que la etiqueta `humano` surta efecto). Límite: solo responde dentro de la ventana de 24 h de Byron; secretos de Vercel marcados «sensitive» (CRON_SECRET, N8N_*) no se pueden bajar con `vercel env pull`: para scripts locales usar `lib/acciones-lead` con el env pulled.
**Lucio Bragagnolo** (155659fb…): tocó «Sí, quiero verlo» (reactiva_costo_de_esperar). Se le envió la referencia del catálogo (construcción convencional USD/m²: básico 580, medio 690, alto 780) y se le preguntó terreno/zona; objetivo fijado: saber si quiere construir ya, si tiene el dinero, cuánto y dónde. Pendiente: ver si contestó y cómo continuó el agente.

**Plantilla fijada a mano (2026-10-22)**: una fila de `scheduled_follow_ups` con `message_template = 'plantilla:crm321_xxx'` envía esa plantilla (si está aprobada) en vez de la del paso. Usado con Bolívar Sánchez (id 5ccb9952…): su paso 1 de las 9:00 (14:00 UTC del 22-oct) sale con `crm321_general_retomar` («retomar lo de tu proyecto de las 20 viviendas modulares… cuéntame cómo vas») + objetivo al agente (sondear avance del proyecto, sin cotizar). Hoy NO existen recursos de audio/foto/video cargados: todos los botones responden solo texto.

### Cambios del 2026-10-23 (seguimiento): baja suave, oleada 19:00, Control
Detalle en `docs/22-seguimiento-perpetuo.md` («Cambios del 2026-10-23»). Resumen: **la primera baja pausa 45 días y se retoma una vez; la segunda es definitiva** (Byron: «no lo soltamos»; riesgo para la calidad del número de WhatsApp avisado) · oleadas 9:00 y **19:00** Ecuador con **1 min** entre leads · envío **8:00-22:00** (n8n V6.1 «Horario Laboral» editado, versión f2c14d46…, reversa 0e7b2b0f-ba65-4732-a738-53c7fc2276ae) · nueva pestaña **Seguimientos → Control** (`/api/seguimiento/control`) con causa de cada vencido y botones para resolver · alerta de Hoy «vencidos» solo cuenta atrasos reales. Verificado con un lead de prueba temporal (1.ª baja → pausa 45 d; 2.ª → definitiva; borrado). **Sin verificar en pantalla**: la pestaña Control y la primera oleada de las 19:00 de hoy.

### Plantilla de reactivación nueva (2026-10-23, aprobada por Byron con «dale»)
`crm321_reactiva_pregunta_rapida` (botones «Sigue en pie» y «Ahora no», respuestas de texto sembradas) enviada a Meta: **PENDING** (id 1040080132377574). Reemplaza en el reparto a `crm321_reactiva_ultimo_aviso` (etapa `retirada`: 7 de 9 rechazos 131049 en 3 días). Mientras no esté aprobada, el CRM usa `crm321_general_retomar` en su lugar. **Pendiente**: confirmar aprobación (`scripts/estado-plantillas-nuevas.mts` adaptado al nombre) y, con ~30 envíos, comparar su tasa de rechazo contra el 7/9 de la anterior (Seguimientos → Control → Fallidos y informe de las 8:00). Se mide por plantilla en `seguimiento_envios`.

### Una persona = una cita (2026-10-23)
Problema real: el agente de WhatsApp (n8n, tool «Agendar Cita» a Google Calendar) creaba el evento nuevo al reagendar y NO borraba el anterior (Alejandro Villafuerte: 4 eventos; Andrea Pihuave: 2). Arreglo: `lib/citas-calendario.ts` (`limpiarCitasRepetidas`, corre en cada pulso de `vigilar()`): por teléfono («Tel: …» en la descripción) deja el evento creado más recientemente y borra los anteriores que aún no empezaron (quedan 30 días en la papelera de Google, en `trazas` y en la actividad del lead). Además: regla «UNA PERSONA = UNA CITA» en `agente-protocolo.ts` (primero borrar, luego crear) y las rutas `/api/citas/[id]` ahora borran/mueven el evento de Google al cancelar, mover o eliminar una cita. Limpieza real de hoy: 1 evento duplicado de Andrea Pihuave. Eventos sin teléfono en la descripción no se tocan.

### 2026-10-25 · Citas, Higgsfield automático, llaves
- **Citas (flujo nuevo)**: el agente debe proponer 2 horarios SIN crear evento, esperar que el lead elija y recién crear (protocolo). `sincronizarCitas()` (en `vigilar()`): cada evento del calendario con «📱 Tel» pasa a `citas` (estado `programada`), avisa a dirección por WhatsApp (dice si el lead eligió o NO confirmó), detecta cambios de hora y cancelaciones. `recordatoriosDelDia()`: el día de la cita, desde las 8:00, recordatorio + pedido de confirmar; si el lead responde «sí/ok/confirmo», la cita pasa a `confirmada` y llega aviso (`chatwoot-estado`). El de 30 min antes ahora sí corre (antes filtraba estados que no existen: `agendada/pendiente`). Estados válidos de `citas`: programada, confirmada, completada, cancelada, no_asistio.
- **Barrido de citas repetidas**: solo usa el teléfono del sistema («📱 Tel») y exige el mismo «👤 Contacto WA» (el 24-oct borró por error la cita real de Andrea Pihuave: restaurada).
- **Supervisor en vivo** quita «Quedo atento» y «cuando tenga claridad me escribe» sin IA.
- **Higgsfield automático** (postpro `motor.py`): `MOTOR_HIGGSFIELD` sin valor = según saldo (≥25); sin saldo todo va al respaldo y lo que solo hace Higgsfield (avatar/Soul) espera en `por_generar` sin error ni correo.
- **Llaves**: OpenAI desactivó la de PostPro por filtrada; Byron puso llaves nuevas en Railway y GitHub. El agente de reels ya no recibe llaves (`ESTUDIO_LLAVES`, `ocultar_secretos`). Respaldo de imagen prueba gpt-image-2 → 1.5 → 1-mini → 1.
- **Pendiente**: proponer a Byron plantilla UTILITY de recordatorio de cita (no cae en el límite de marketing 131049); la plantilla `seguimiento_personalizado_321` termina en «Quedamos atentos».

### 2026-10-26 · Decisiones de Byron y cumplimiento del agente
- **Sin enlace de reunión por ahora** (decisión de Byron). Queda listo: al poner `ENLACE_REUNION` (sala fija de Meet o Zoom) en Vercel, el recordatorio de 30 min lo envía solo (`lib/vigilancia.ts`). La cuenta de servicio NO puede crear Meet («Invalid conference type value»). Hoy, sin enlace: al lead se le dice «en un momento te envío el enlace» y dirección recibe el aviso.
- **Sin Supabase Pro por ahora** (decisión de Byron). Mitigado: refrescos en vivo cada 1-2 min y Control sin simular oleadas.
- **El agente cumple siempre** (regla de Byron): el supervisor (`/api/supervisor/mensaje`) BORRABA las preguntas de presupuesto/dinero creyendo que estaban prohibidas y rechazaba confirmar citas reales: corregido. Controles fijos que no dependen del agente: aviso a dirección cuando el lead pide llamada (`chatwoot-estado`), cierres pasivos borrados, citas sin elección marcadas «POR CONFIRMAR». El protocolo lista estas reglas y sus excepciones.
- **Envíos de la mañana repartidos**: cada lead tiene su minuto fijo entre 9:00 y 10:29 (`minutoDelLead`); los días 30-oct a 2-nov ya se repartieron.
- **Pieza de respaldo**: si una pieza con avatar/Soul sigue sin saldo de Higgsfield a 24 h de publicarse, sale una de respaldo (`motor.py`, `respaldo_de`).
- **Plantilla `crm321_cita_recordatorio`** (UTILIDAD, botones Confirmo / Cambiar hora) enviada a Meta: PENDING. El recordatorio del día ya la usa cuando el lead está fuera de 24 h.

### 2026-10-26 · Reparto entre sesiones y Ebooks
- **Una sesión por área** (propuesta aceptada por Byron): esta sesión = seguimiento, agente de WhatsApp, citas, gerente IA y Control; la otra = Marketing, contenido, Estudio de reels y PostPro creativo. Antes de tocar: `git pull --rebase --autostash`; subir SOLO los archivos propios (nunca `git add -A`: la otra sesión deja cambios sin guardar en la misma carpeta); anotar aquí lo que se toca.
- **Monitor externo** (lo crea Byron, gratis, p. ej. UptimeRobot, cada 5 min): `https://crm.321archlab.com/api/catalogo-publico` con palabra clave `products` (si falla = base o CRM caídos), `https://chatwoot-production-8564.up.railway.app/api` y `https://primary-production-ed243.up.railway.app/healthz`.
- **Ebooks**: el libro «Construye tu casa con contenedores en Ecuador» (31 páginas, PDF + EPUB regenerados con regalos) tiene 3 regalos interactivos (calculadora de presupuesto, checklist de 25 decisiones, test «¿estás listo?») en la biblioteca y dentro del libro, ficha de venta lista (precio sugerido 17 USD, lo decide Byron) y producto creado en `ebook_productos`. Falta: Byron crea el producto en Hotmart (sube el PDF y la portada) y se anota la publicación; probar el emparejamiento de ventas. `ebook_productos` NO tiene la columna `libro_id` en la base (la migración aplicada es anterior): el vínculo va en `notas`. Mini-apps sin cifras de ejemplo (regla C). No se verificó el PDF a la vista.

- **Avisos a dirección**: se probó mandarlos sin plantilla y Byron lo revirtió el mismo día («mantén plantillas»): fuera de 24 h salen con `seguimiento_personalizado_321` como siempre. Costo medido con Meta (1-26 oct): ~5-7 plantillas a dirección, < 1 USD. Queda la cola de respaldo (`direccion_cola`, `entregarColaDireccion`) sin uso normal.

### 2026-10-26 · Seguimiento 100 % automático
- Fallas de entrega resueltas solas (`tratarFallosEntrega` en `vigilar()`): 131049 → pausa 30 d; 130472 → 7 d; 131026 dos veces → etiqueta `whatsapp_invalido`, pausa 90 d y aviso en campana. Ya aplicado: 12 leads en pausa de 30 d y 2 de 7 d.
- Conversaciones en «humano» sin respuesta 48 h → se quita la etiqueta, objetivo al agente y aviso (`destrabarHumano`; nunca la conversación de dirección). Se destrabó la de Jacobo Steiner.
- Prioritarios (cita/cotización previas o etiqueta `prioridad`) sin contacto 72 h → entran solos a la secuencia de su etapa con reactivación (`activarPrioritariosSinAtender`, en el cron de cadencia 9:00 y 19:00). Primeros: Viviana Amorozo, Juan Carlos Garcés, Giovaska Rivadeneira, Isabel Lucía.
- Propuestas del aprendizaje sin revisar 7 días → «archivada».
- 7 textos para los botones que esperaban audio: ACTIVOS desde el 2026-10-26 (aprobados por Byron); se reemplazan cuando grabe los audios. «Mejor un audio» avisa a Byron para que grabe.

### Pendientes abiertos al cierre (con dueño)
1. **Byron**: revisar los 12 textos de turismo/aporte/venta (`src/lib/inmo-plantillas-copy.ts` desde la línea 321) y decir si se quedan o se pausan esos tipos.
2. **Byron**: atender a los otros prioritarios con teléfono: Giovaska Rivadeneira (630) 392-4535 · Belén Yépez 0998246781 · Viviana Amorozo 0983316886 · Juan Carlos Garcés 593995370345 · Isabel Lucía 593964138064 (Jacobo Steiner 0990575080 ya fue atendido: calificado/caliente, seguimientos cancelados).
3. **Byron**: 7 recursos de botones que necesitan su audio/contenido (video_d2 Cuéntame, video_d18 Cuéntamelo, video_d25 Mejor un audio, nuevo_d14 Escuchar audio, calificado_d20 Mándalo, nutre_idea_para_ti Cuéntame, nutre_audio_del_mes Envíalo) en Seguimientos → Recursos de los botones.
4. **Claude**, mañana: revisar el informe de las 8:00, la oleada de las 9:00 (cuántos entraron, fallas) y las métricas reales de entrega/lectura/respuesta (ya con estados sincronizados); proponer ajustes a Byron.
5. **Claude**: comprobar en pantalla, con capturas, el refresco en vivo y la nueva «¿Qué está funcionando?» (se desplegó sin abrir las pantallas).
6. Existen 3 leads `es_prueba=true` a propósito (no borrar sin preguntar).
7. Ebooks, Academy y lo restante: `docs/12-pendientes.md` (Ebooks 2026-10-21, ListaPro en Avalúo/Resultados, INEC ESED necesita decisión de fuente, MP4 de animaciones).

### Trampas aprendidas (esta sesión)
- Los scripts largos se escriben con la herramienta Write (los heredocs con comillas fallan); no cortar con `head` la salida de un script que escribe en la BD (lo mata a medias).
- Chatwoot no manda el estado de entrega por webhook: se sincroniza por sondeo (`lib/sync-estados.ts`, dentro de los crons diarios). Sin sincronizar, «0 entregados» es dato faltante, no falla (`entregas_sin_medir`).
- `aplicarPausa` ahora desplaza TODAS las filas pendientes conservando el espacio (antes las apilaba; Carlos Cruz fue reparado).
- Ventana de 24 h de WhatsApp: «Enviarme una prueba» con texto libre no llega si no escribió en las últimas 24 h.
- La IA del aprendizaje solo aplica sola reglas de CONDUCTA del agente (`esConducta`); nunca tareas técnicas.

## 0 · Fotografía

## §0.11 · 2026-10-19 — Seguimiento perpetuo, Municipio Pro, Animaciones
Hecho (todo en producción): reinicio de seguimientos (198 leads a 0) · cadencia perpetua `lib/cadencia.ts` + 20 plantillas nuevas (en revisión de Meta) + bajas/pausas en `/api/chatwoot-estado` + cron `/api/cron/cadencia` (`docs/22-seguimiento-perpetuo.md`) · Municipio: avalúo y valor referencial, dueños persona natural ocultos con finalidad registrada, predios marcados con notas/estado/lead, revisado/descartado, mapa de parroquias, filtros de reciclaje, marcar desde Consulta de predio (`docs/23-fuentes-de-datos.md`) · Marketing → Animaciones (la IA escribe animaciones como código) · motor de contenido: la portada rota entre todas las fotos de la galería (repo postpro-321).
SQL pegados por Byron: 051, 052, 053; **054 (predios_revision) por pegar**.
2026-10-20: Factibilidad v2 (motor verificado, `scripts/prueba-factibilidad.mts`, 3.000 casos) · Reciclaje sin propiedad horizontal y con «lo construido» · mapa de parroquias corregido · animaciones con respaldo OpenAI y plantilla propia · Seguimientos → Recursos de los botones (SQL 055, respuesta automática al toque del botón vía Chatwoot; sin probar de punta a punta) · Valor del suelo con ListaPro. SQL por pegar: 055.
Pendiente: encender «Reactivación» en Panel de Control → Automatizaciones (inscribe 10 leads/día) cuando Byron quiera · biblioteca de audios/casos para responder al botón de las plantillas · exportar animaciones a MP4 · convertir el resto de tablas a ListaPro · ingerir INEC ESED · Registro de la Propiedad: subir PDF del certificado al predio.


### 0.1 Repos y despliegues
- **CRM** `C:\dev\crm-321`, rama `main`, **árbol limpio**, último commit de código `3276663` (etiqueta `post-gratis-2026-10-07`); el commit de cierre (solo documentación) lleva la etiqueta `handoff-2026-10-07`. ⚠️ **Todo subido a GitHub** (`origin` = `bcujano/crm-321`, 2026-10-08). Producción: `crm.321archlab.com` (CRM) y `academy.321archlab.com` (landings), desplegada y verificada (Vercel).
- **Motor de contenido `postpro-321`** (Python en Railway, servicio `postpro-321`): repo **`bcujano/postpro-321`**, rama `main`, clonado en `C:\dev\postpro-321`, **limpio y sincronizado** (último commit `d0b765c`; Railway despliega solo al subir a `main`, deployment `SUCCESS`). «listapro» era su nombre viejo.
- **Supabase `crm-321`: SQL 043–046 aplicados. No hay SQL pendiente.** (046 = etapa «Otro nivel», aplicado por Byron el 2026-10-07.)
- **Railway CLI con sesión** (`railway link --project 321`; servicios: `postpro-321`, Chatwoot, n8n Primary/Worker, Postgres ×2, Redis, Valkey, `webhook-321inmo` sin deployment). Variable del motor `HIGGSFIELD_SOUL_ID` = **Byron 3.01** (`46e6679a-5e7d-4c51-83fd-956182152091`).
- **Vercel (producción):** `PAYPHONE_TOKEN` (cargado por Byron el 2026-10-06), `PAYPHONE_NOTIF_SECRET`, `ACADEMY_PIXEL_ID`, `ACADEMY_WA_PHONE_ID=1298129666728017`, `ACADEMY_WA_WABA_ID=1884555459580529`, más las de Meta/Supabase/OpenAI de siempre. **`PAYPHONE_STORE_ID` se quitó** (era un RUC y PayPhone daba `2088`). Sin poner a propósito: `ACADEMY_WA_TOKEN`, `ACADEMY_PLANTILLAS_ACTIVAS`, `ACADEMY_RETELL_AGENT_ID`, `META_TEST_EVENT_CODE`.

### 0.2 Academy hoy
- **Curso real publicado:** «Taller de Prompting» (id `aa741880-35ca-44bb-a6cd-bfe967b24a0c`, slug `taller-prompting`), presencial **21–23 oct 2026, 14:00–17:00, Auditorio FENATRAPE (Quito)**, cupo 45, estilo Alta conversión, nivel de IA máximo 30 (solo uso básico). Etapas (entrada → publicado con tarjeta, **fórmula única entrada × 1,06 con centavos**): Lanzamiento hasta 11-oct **$65 → $68,90** · Preventa 12–18 oct **$75 → $79,50** · Normal 19-oct → 21-oct **$120 → $127,20** (verificado en la landing en producción). Efectivo/transferencia = paga la entrada y se presenta como **descuento** (nunca «recargo»).
- **Cursos en total: 26** = Taller + «Curso de sistemas iA: de 0 a gerenciar…» + «Cómo administrar una lavandería de barrio» (máximo de nivel ya en 30) + **23 del banco gratis**, **4 publicados (nivel 1) y 19 en borrador**, precio $0, con `contenido.banco = {orden, nivel, linea}` (ver `17-banco-cursos-gratis.md` §F).
- **Personas en Academy: 1** (la prueba «Byron Cujano» se borró el 2026-10-08): **«Ivan Ubillus V.»** 593939153860 — **primer lead REAL**: entró por la landing el 2026-10-06 16:19, **completó el diagnóstico de 9 preguntas en 10 minutos** (negocio de «Leche», trabaja solo, factura hasta $2.000, no usa IA → **apto**, encaje 44/100 «tibio») y quedó «Inscrito»; **todavía no ha escrito por WhatsApp** (`ultimo_inbound_at` vacío), así que no se le puede escribir primero ni darle link de pago (WhatsApp primero) — y **«Byron Cujano»** 593996929624 (prueba de Byron, quedó en «Otro nivel» con la escala **anterior**; con la nueva sería apto; se puede borrar con `scripts/academy-pruebas/limpiar-pruebas.mjs 593996929624`).
- **WhatsApp de Academy (número propio, EN PRODUCCIÓN):** +593 98 566 3057 · Phone Number ID `1298129666728017` · WABA `1884555459580529` · app de Meta «AiUDA Academy» · Chatwoot **bandeja 4**. Nombre visible «Aiuda Academia de inteligencia artificial» en revisión de Meta.
- **n8n (todo activo):**

  | Workflow | ID | Versión activa | Volver atrás |
  |---|---|---|---|
  | Router 321 · INMO / Academy | `AQnDCBqaYJDmzOuK` | `6915dd7c-89e2-42ae-bfb2-b713c22388e1` | `3c4cdf6c-b3aa-46d2-9259-a2f0c73226fd` |
  | **AiUDA Academy · Agente v2** | `f25Qli1Xxvys4fha` | `c27bf76e-cae6-4077-9ec9-dc30c212ebc1` (Whisper por HTTP `verbose_json`, manda `audio_segundos`; autorizado por Byron 2026-10-05) | `449fb2d4-e3d6-4769-8ca9-b16c21900d4d` |
  | AiUDA Academy · Agente v1 (solo `ACA-` en el número de 321) | `yndvw0zW6c9Y6kh7` | `d7ce3c22-7890-479d-826c-9700d70d0554` | `2b403f59-df58-4550-a22b-f6c4b18a31de` |
  | AiUDA Academy · Seguimientos | `X32qzNOZqxwg9t0Q` | cada 5 min → `/api/cron/academy` | — |
  | 321 Post Pro · Publicar Programadas | `EUOjH9vDVTkvaGnl` | cada 10 min → `/api/post-pro/schedule` | — |
  | 321 Contenido IA · Motor | `Kl0fYMqT2vCYB8Kv` | cada 10 min → `postpro-321` | — |
  | iAgente 321 INMO V2 (**producción de 321, NO se tocó**) | `kdtUTHuszghCNPQ1` | `a4aca48d-5329-43e5-802f-102bdaf8455c` | — |

  Volver al estado previo a Academy: `PATCH {CHATWOOT_URL}/api/v1/accounts/1/webhooks/1 {"url":"https://primary-production-ed243.up.railway.app/webhook/chatwoot-inmobiliaria"}`.
- **Pixel «AiUDA Academy»** `2860985190944909` (eventos y audiencias en `13-academy.md`). Campaña de Byron corriendo (Clientes potenciales, conversión «Academy · Lead calificado»). **Gasto de IA** del mes ≈ $1,3 de tope $50.

### 0.3 Lo construido en esta etapa (2026-10-05 → 10-07), todo en producción
| Qué | Dónde | Doc |
|---|---|---|
| **Diseño vectorial** (Marketing → Diseño vectorial): 5 plantillas (oferta, titular, cifra, lista, portada de ebook) × 4 formatos, **10 estilos = los de las landings**, fuentes: cursos, propiedades, Airbnb, catálogo; PNG + SVG; propuesta de textos con IA (≈ $0,0006) con las 12+2 reglas de diseño como conocimiento | `src/lib/vectorial/`, `src/lib/marketing/base-anuncio.ts`, `src/app/marketing/vectorial/`, `/api/marketing/vectorial` | `16` |
| **Diagnóstico de 2 preguntas** (¿tienes negocio?, ¿sabes usar IA? + cómo y en qué) con **nivel de IA** (0/25 básico/60 intermedio/100 avanzado, por palabras clave) y **encaje** /100 | `lib/academy/wizard.ts`, `diagnostico.ts`, `guardar-diagnostico.ts` | `13` |
| **Etapa «Otro nivel»**: quien no califica **no se descarta**; queda en el pipeline | `lib/academy/tipos.ts`, `sql/046` | `13` |
| **Precio publicado** = entrada × (1 + costo %) con centavos, **una sola función** `totalTarjeta`; PayPhone automático solo con token | `lib/academy/precios.ts`, `payphone.ts` | `13` |
| **Cursos gratuitos ($0)**: landing «Gratis», lugar confirmado sin cobrar, agente entrega `contenido.acceso_url` | `precios.ts::esGratis`, `pagos.ts::confirmarGratis`, `/api/academy/pagar/[id]`, `agente.ts`, landings | `17` §F |
| **Banco de 23 cursos gratis** creados en borrador por nivel (5 → 1) | `scripts/academy-banco/crear-banco.mts` | `17` |
| **Ebooks Básico y Estándar** (PDF vectorial, portada del generador, IA solo desde el nivel 2 con costo mostrado) y pestaña «Ebooks» del curso | `src/lib/ebook/`, `/api/academy/cursos/[id]/ebook`, `components/academy/TabEbooks.tsx` | `18` |
| **Seguimientos con plantillas de Academy** (apagado) y **costo de audio** en «Uso de IA» | `seguimientos.ts`, `plantillas.ts`, `/api/academy/agente` | `15` |
| **Contenido/Facebook**: token de **página** (el de `META_PAGE_ACCESS_TOKEN` es de usuario), error limpio al publicar, publicación parcial = «publicado con aviso» | `src/lib/meta-pagina.ts`, `post-pro/schedule`, `post-pro/publish`, `DetallePieza.tsx` | este archivo §4 |
| **Motor `postpro-321`**: arreglado `images do not match` (`motor/piezas.py::sobre_retrato`) y Soul fijo **Byron 3.01** | repo `bcujano/postpro-321` | este archivo §4 |

### 0.4 Reglas de negocio que salieron de Byron en esta etapa (no se renegocian)
1. **Quién es cliente del Taller:** quien usa la IA solo para conversar, redactar o generar imágenes con instrucciones simples (**básico**) **sí**; quien crea páginas web/apps (**intermedio**) o automatiza/implementa/usa n8n, Vercel, Supabase (**avanzado**) **no**. Cuenta lo técnico, no la frecuencia.
2. **Todos los que llenan el formulario quedan en la base y en el pipeline**, aunque no califiquen (etapa «Otro nivel»); nunca se descartan.
3. **Diagnóstico de 2 preguntas** (el de 8 tenía mucho abandono).
4. **Precio publicado = tarjeta**: entrada × 1,06 con centavos; efectivo/transferencia = descuento.
5. Las **herramientas generales** (vectorial, ebooks…) viven en el sistema grande (Marketing/CRM) y Academy las usa; el **conocimiento de diseño** queda para toda la IA del sistema.
6. **Banco de cursos gratis** ordenados por complejidad, **todos ya cargados en el sistema**; incluye línea inmobiliaria. Se lanzan por nivel.
7. **Ebooks de 4 niveles** (Básico, Estándar, Pro, Premium): material gratis al inicio o al final del curso y/o producto final para Hotmart/Amazon.
8. **Soul de Higgsfield: Byron 3.01.** El sistema nunca elige ni crea personajes.
9. **No se hace pago real de prueba** (Byron no quiso pagar $1).
10. Las de siempre: WhatsApp primero y costo cero (nunca escribimos primero; plantillas apagadas); hero sin letras sobre la foto; los 10 estilos son diseños distintos; todo premium; n8n con respaldo y sin tocar el de producción de 321; SQL lo pega Byron; costo de IA mostrado antes de gastar (tope $50/mes).

### 0.5 Procesos en marcha y cabos sueltos (revisados al cierre)
- **Ningún servidor local, usuario temporal, curso de prueba ni archivo temporal queda abierto** (auditado: 0 usuarios `prueba.invalid`, 0 cursos «prueba», 0 ebooks de prueba, `tmp-*` borrados, previews detenidos, navegador de pruebas cerrado).
- **Motor de contenido:** la pieza `5030d40c-559a-4ad8-ae74-3ae4394af07b` (post de marca personal, programado 2026-10-13) se **reactivó** (`por_generar`) tras el arreglo; el motor la procesa en ≤ 10 min. **Verificarla al arrancar** (§7). La otra pieza que falló, `1fd43cfd…`, ya se generó y se publicó.
- **n8n v2 con nodo de audio nuevo SIN probar con un audio real** (Byron dijo que lo probaría; hasta el cierre **no hay ejecuciones nuevas de v2**). Si falla: restaurar `449fb2d4…` (tabla de §0.2).
- **Facebook:** las 4 piezas que habían salido solo en Instagram (ids `68dc163f`, `a6d262a4`, `10b02fbc`, `1d224a6f`; estado «publicado» con aviso) **no salieron en Facebook**: republicar a mano si se quiere. El arreglo del token de página **no se ha visto funcionar en una publicación real todavía**: revisar la próxima pieza programada (hay 5 en «pendiente»: 8, 8, 10, 11 y 13 de oct).
- Etiquetas de git de esta etapa: `pre/post-*-2026-10-05|06|07` (vectorial 1–4, seguimientos-audio, b2-formula, wizard-2-preguntas, niveles-ia, ebooks, gratis, gratis-ui) y `handoff-2026-10-07`.

### 0.6 Sesión 2026-10-08 (todo en producción, subido a GitHub)
- **Rangos de nivel** (mínimo + máximo) por curso, ningún curso «para todos» (`17`). **Banco**: 23 cursos con fecha según `17` §D (nivel 1: 14, 15, 19 y 20 oct; niveles 2–5 desde nov-2026 hasta feb-2027) y **publicados los 4 de nivel 1** (los demás siguen en borrador hasta que se acerque su lanzamiento: revisar contenido, sobre todo lo legal). Cada curso del banco tiene su **ebook Estándar** marcado como material gratis «al terminar» (`contenido.ebook_entrega`), y su título de landing = título del curso.
- **Meta:** `CompleteRegistration` al inscribirse a un curso gratis (activado en el Pixel; nunca `Purchase`). **Inscritos a un curso gratis** quedan «Inscrito» (no «Pagó»), cuentan como «lugares gratis» y pasan a pago cuando compran.
- **Ebooks:** niveles 3 (Pro) y 4 (Premium) hechos; Premium = PDF de lectura, PDF KDP 6×9, **cubierta completa KDP** (lomo por páginas), EPUB 3, portada 2:3 y mockup. **Ficha de venta** (Amazon/Hotmart) con IA en la pestaña Ebooks. **Entrega automática**: el agente da el enlace del ebook dentro de la conversación cuando la inscripción está confirmada (inicio) o el curso terminó (fin); nunca antes.
- **Motor y diseño:** skill `diseno-piezas.md` en `postpro-321` generada desde `lib/vectorial/conocimiento.ts` con `scripts/exportar-diseno-motor.mts`; `promptDiseno()` también en `post-pro` y en el diseñador de cursos. **Reels** se recodifican a H.264/AAC vertical ≤ 90 s antes de subir (`lib/reel.ts`, probado). Marketing: **marca de la empresa editable** (`academy_config.marca_empresa`), **guardar piezas** (almacenamiento + índice) y **carrusel**.
- **Pipeline/paneles:** abandono por pregunta del diagnóstico (se anota cada pregunta a la que llega la persona; panel «Dónde abandonan»). Pantallas: panel (lugares confirmados), cursos (publicados primero, por fecha), materiales (borradores plegados), economía (solo publicados). Se retiró el cuerpo antiguo de `LandingCurso.tsx` (10 estilos verificados por SSR; captura a 390 px).
- **Taller:** título de landing = título del curso, «Profesionales que quieren empezar a usar IA», sin espacio en «Fundador y CEO, …», FENATRARE→FENATRAPE. Prueba «Byron Cujano» borrada (`academy_leads` = solo Ivan).
- **Verificado:** `CompleteRegistration` y `Lead/LeadCalificado/Contact` llegan al Pixel; audio de Byron registrado en «Uso de IA» ($0,00039); `HIGGSFIELD_AVATAR_ID` coincide con «Byron 2.0» en Marketing Studio (no se gastaron créditos para probar el UGC).

### 0.7 Sesión 2026-10-09
- **Cursos gratuitos:** los 4 de nivel 1 **siguen publicados** (como en el último despliegue funcional); Byron dijo que el tema de los gratuitos se trata más adelante: **no tocarlos** (el 2026-10-09 los devolví a borrador por error y se republicaron de inmediato). Siguen sin enlace de acceso.
- **Landings (10 estilos):** el precio **más grande es el de efectivo/transferencia** (la entrada), el de tarjeta va pequeño y se muestra «Ahorras $X pagando en efectivo o transferencia · con tarjeta $Y»; el tachado y la escalera de etapas también van en efectivo. **Titular del hero del Taller** = «En 3 tardes, tu primera IA bien instruida para tu negocio» (elegido por Byron). **Prueba suave de titulares** hecha (2026-10-09): pestaña Landing → «Titulares alternativos» (máx. 3); cada visitante recibe uno y lo conserva 30 días (cookie `aca_hv_<slug>`), al inscribirse se anota «Titular que vio» en su Actividad (`metadata.titular_idx`) y Meta recibe `titular_variante`; en vista previa se fuerza con `?titular=<n>`. Aún sin alternativas cargadas (Byron decide cuáles).
- **Agente v1 de Academy retirado** (aprobado por Byron): el router `AQnDCBqaYJDmzOuK` manda la referencia `ACA-` del número de 321 al agente v2 (`/webhook/academy-agente-v2`, versión activa `ff23b6eb-bd87-457c-8c1e-5f140fa500c5`; volver atrás = publicar `6915dd7c-89e2-42ae-bfb2-b713c22388e1`) y v1 `yndvw0zW6c9Y6kh7` quedó despublicado (versión para reactivar: `d7ce3c22-7890-479d-826c-9700d70d0554`). El camino ACA- → v2 desde el número de 321 no se probó con un mensaje real.
- **Ebooks — autor, logo y vista previa:** el ebook toma el **autor** del facilitador del curso (o de la marca de la academia, o uno personalizado) y el **logo** de Configuración → Marca (`academy_config.marca`). Solo el **superadmin** sube logos propios y autores personalizados; admin y demás eligen entre facilitador y marca, y el logo sale con el del sistema (`/api/academy/logo`, `ebook_marca` en el curso). **Vista previa** en la pestaña Ebooks de cada curso, en el **mismo espacio que la de la landing** (panel fijo a la derecha con «Abrir»; sin gasto de IA). Los niveles 1 y 2 se comprobaron idénticos píxel a píxel al diseño anterior; la redacción de IA se guarda como **borrador** (`contenido.ebook_redaccion`, vigente mientras no cambie la malla) y el definitivo la reutiliza sin costo. Logos de la academia: Configuración → Marca, ahora con botón «Subir» (solo superadmin).
- **Voz (Retell) lista, apagada:** `scripts/academy-voz/crear-agente.mjs` (sin `--crear` solo muestra qué crearía) + los eventos de la llamada se anotan en Actividad (`lib/academy/voz.ts`, rama `academy_lead_id` del webhook). Para activar: correr el script con `--crear`, poner `ACADEMY_RETELL_AGENT_ID` en Vercel y redesplegar.
- **Verificado:** entrega automática del ebook (`scripts/academy-pruebas/agente-ebook.mts`: «inicio» sí lo da, «fin» antes de terminar no); EPUB (estructura, índice y recursos sin errores; falta probarlo en Kindle/Apple Books); motor en Railway sin errores y recibiendo `procesar` cada 10 min; agente v1 sin ejecuciones desde el 2026-10-06.
- **Personas nuevas reales** (Taller): un segundo «Ivan Ubillus V.» (593997539697, completó el diagnóstico, apto), «David» (fb, 593958930394, no completó el diagnóstico) y un contacto de WhatsApp (+1 206…, mensaje «This message is unavailable» = Meta no entregó el contenido).

### 0.8 Sesión 2026-10-10
- **Precio en todas las landings:** también la barra fija «Pagar ahora», la ventana de pago, las secciones de cierre («Asegura tu lugar») y los botones: el precio grande es el de efectivo/transferencia; la tarjeta va pequeña con el ahorro.
- **Plantillas de Academy:** las 4 están APROBADAS en Meta; había una diferencia de nombre (`academy_recordatorio_pagos` en Meta vs `…_pago` en el código): corregida. **`ACADEMY_PLANTILLAS_ACTIVAS` sigue apagada** (pendiente de OK de Byron: cada envío con plantilla lo cobra Meta).
- **Logos nuevos** de AiUDA subidos por Byron (Configuración → Marca). Titular: principal «En 3 tardes, tu primera IA para tu negocio» + alternativa en prueba (ojo: tiene un error de escritura, «Aprendea … iA»).
- **Higgsfield:** imagen con el Soul «Byron 3.01» verificada (0,12 créditos). Créditos restantes ≈ 18,6 (el HANDOFF decía ≈105). Video sigue sin probarse.
- **CRM 321 · Seguimientos** (nuevo): pestañas **Plantillas de WhatsApp** (las 7 aprobadas de la cuenta de ventas, leídas de Meta con `INMO_WA_WABA_ID=869465456066904`), **¿Qué está funcionando?** (`lib/rendimiento-seguimientos.ts`: respuesta por paso, cobertura de secuencias, embudo) y, por cada paso de una secuencia, **plantilla** e **imagen/video** (`follow_up_sequences.messages[].plantilla|media_url|media_tipo`). El webhook `due_follow_ups` ya entrega `step_plantilla`, `step_media_url`, `step_media_tipo` para n8n. **n8n V6.0 todavía NO usa esos campos** (hay que editarlo: ver HANDOFF §4.B-1).
- **Hallazgos (datos reales):** 202 leads (89 nuevo, 63 contactado, 38 calificado, 4 cotizado, 4 videollamada); la secuencia «Post Primer Contacto» llegó a 6 de 65 leads que pasaron a «Contactado»; «Reactivación» 190 envíos con 0 respuestas (¿entrega?); ningún paso tiene aún 30 envíos.

## 1 · Verificado vs NO verificado
**Verificado (con evidencia):** PayPhone «Probar» en verde y link de $1,06 creado y reutilizado (`prueba-payphone.mjs` 6/6); precios de la landing en producción; filtro de niveles (`prueba-filtro.mjs` **18/18** contra el servidor local seguro + 12 casos de clasificación); flujo gratuito completo (`prueba-gratis.mjs` 9/9); wizard de 2 preguntas en pantalla (1440 px; condicional «3 de 3»); landing gratuita en los 10 estilos (textos revisados) y sin desborde a 390 px en Alta conversión; generador vectorial en producción (4 fuentes, PNG, rechazo de cifra sin fuente); ebook Básico en producción (9 págs.) y Estándar local (15 págs.); motor: reproducido y corregido el error, pieza regenerada y publicada; 23 cursos creados ($0,065 de IA).
**NO verificado:** un **pago real** y su notificación/Purchase; **audio y foto reales** en el número nuevo; anuncio **Click-to-WhatsApp** con `referral`; publicación real en **Facebook** con el token de página; seguimientos reales; plantillas (no registradas); la pantalla vectorial y la pestaña Ebooks **en el navegador de Byron**; el wizard en móvil (390 px); ebooks en Kindle/Apple Books; PPTX en PowerPoint.

## 2 · Trampas aprendidas (leer antes de probar)
- **`?vp=<token>` solo protege cursos NO publicados.** En el Taller (publicado) crea **personas reales** en producción. Probar landings solo con borradores o con el servidor seguro y limpiar con `limpiar-pruebas.mjs`.
- `prueba-filtro.mjs` **no se corre contra producción** (un diagnóstico apto dispara `LeadCalificado` al Pixel real): `BASE=http://localhost:3322` con `crm-321-seguro`.
- `toPathData` de opentype.js genera `NaN`: los trazados del generador vectorial se serializan a mano (`aD()` en `texto.ts`); no volver atrás. El maquetador de opentype.js no soporta las ligaduras de Inter: composición letra por letra.
- `addPage()` de pdfkit con opciones **pierde el tamaño** de página: pasar `size` siempre.
- `Bash` con heredoc y comillas mezcladas falla: escribir el script con **Write** y ejecutarlo. En `tsx`, imports **relativos** (no rutas absolutas de Windows).
- Setear variables de Railway: `railway variables --service postpro-321 --set "K=V" --skip-deploys` y luego el push despliega una sola vez.
- Ver páginas de un PDF: `pymupdf` + PIL. Playwright MCP: `browser_run_code_unsafe` para recorrer varios estilos en una llamada.

## 3 · Reglas de trabajo (de Byron)
- **SQL: entregárselo completo en el chat, listo para copiar y pegar** (Byron, 2026-10-28: «siempre dame lo aquí, no en ningún otro sitio»). El archivo `sql/NNN_*.sql` se guarda igual en el repo.
- **n8n:** respaldo primero; el de producción de 321 no se modifica; documentar cómo volver atrás; citar la autorización del chat.
- **SQL:** lo pega Byron; nunca se ejecuta solo. Escrituras de configuración/datos por la API de servicio: permitidas.
- **IA:** costo mostrado antes de gastar; tope $50/mes.
- Reglas A–I del `CLAUDE.md`. Academy no mezcla datos con INMO.
- Pruebas con datos y usuarios temporales que **se borran**; nunca disparar Pixel ni WhatsApp reales; servidor local seguro para landings.
- Al terminar cada bloque: `npx tsc --noEmit`, `npx next build` (revisar que no diga «Build error», no solo la última línea), etiqueta de git antes y después, subir a GitHub `main` (Vercel despliega desde ahí; **no** usar `npx vercel --prod` desde un equipo local) y verificar en producción.
- Responder en español, directo, sin relleno; decir qué se va a ejecutar antes de cambios grandes.

## 4 · Pendientes numerados

### A · De Byron
1. **Plantillas de Meta** (en paralelo con Claude): registrarlas en la cuenta de WhatsApp de Academy (paso a paso en el chat del 2026-10-09); cuando estén APROBADAS, encender `ACADEMY_PLANTILLAS_ACTIVAS=1`.
2. ~~Titular del hero~~ **Hecho** (#3). Para activar la prueba de titulares: escribir 1–3 alternativas en la pestaña Landing del Taller y guardar.
3. Anuncios Click-to-WhatsApp con mensaje prellenado (`Hola, quiero info de <curso> (ACA-<slug>)`).
4. Cursos gratuitos del banco: **el tema se trata más adelante (no tocar lo publicado)**; al retomar, poner el enlace de acceso (Datos), revisar el contenido (lo legal con su abogado) y publicar por niveles.
5. PayPhone: Store ID y claves (más adelante). Un pago real sigue sin verificarse por decisión suya.
6. Logos nuevos de AiUDA/321: subirlos en Configuración → Marca (superadmin) — pendiente cuando los tenga.
7. Voz de Academy: cuando quiera activarla, correr `scripts/academy-voz/crear-agente.mjs --crear` (el saldo de Retell ya está pagado).

### B · De Claude
1. **n8n «Seguimiento Automatico 321 V6.0»** (producción de 321, con autorización de Byron y respaldo de versión): (a) usar `step_plantilla` y `step_media_*`; (b) fuera de 24 h enviar la plantilla del paso (con encabezado de imagen/video si la tiene) en vez de siempre `seguimiento_personalizado_321`; (c) dentro de 24 h mandar imagen/video con el texto de pie; (d) registrar la ENTREGA (entregado/leído/fallido) para medir; (e) que el cambio de etapa hecho por el agente active la secuencia.
2. Reorganizar secuencias cuando haya datos (≥30 envíos por paso).
3. Click-to-WhatsApp `referral`: necesita un anuncio real para verificarse.
4. Higgsfield «Personaje no encontrado»: no se prueba hasta que Byron lo pida (gasta créditos).
5. Probar el EPUB en Kindle Previewer / Apple Books y la cubierta con la plantilla de KDP.
6. «Todo premium» en lo que quede de INMO, una pantalla por vez con captura.
7. ~~Agente v1~~ **Hecho** (ver §0.7). Probar un mensaje `ACA-` real al número de 321 cuando haya ocasión.
8. **Facturación electrónica (SRI)**: pendiente, proyecto aparte (decisión de Byron: para más adelante).
9. Contenido del mensaje «This message is unavailable»: revisar si el agente debe pedir que reenvíen el mensaje.
10. Pendientes de INMO: `12-pendientes.md`.
11. ~~Estilos de reel~~ **Hecho (27-oct): 8 estilos aprobados, doc 34.** Plan original: (a) confirmar que el agente reproduce «Mundo 321» en un tema nuevo
    con 0 segundos quietos; (b) estilo **«Mundo lateral»** tipo Metro de México (solo código); (c) estilo
    **«Presentador»** tipo Homero/Finn con **mascota propia de 321** (hoja de poses hecha una vez, nunca personajes
    con derechos); (d) estilo **«Interfaces»** tipo Daniel Brown; (e) estilo **«Por dentro»** tipo speedy (código + arte).
    Cada uno: reel de ejemplo hecho a mano → «dale» de Byron → carpeta `estilos/<id>` → lista del panel.
12. Música de los reels: **hecho el mecanismo (27-oct)**: Biblioteca → Música con licencia (tipo `sonido`, etiqueta `musica-licencia`,
    ánimo y licencia); el sistema copia las pistas al reel (`agente._musica_al_reel`) y `herramientas musica` usa una del ánimo antes de
    generar. **Falta que Byron suba pistas**: la Sound Collection de Meta es gratis y sirve para uso comercial en IG/FB (requiere su sesión).

## 5 · Qué existe (resumen técnico, todo en producción)
- **Landings:** 10 diseños propios (`components/academy/landing/<Estilo>.tsx`, kit en `landing/comun.tsx`); `Wizard` compartido en `LandingCurso.tsx`; cursos gratis muestran «Gratis»/«Entrada libre».
- **Agente de WhatsApp de Academy** (`lib/academy/agente.ts` + v2): catálogo completo, información pública, origen de la persona, diagnóstico por chat (mismas preguntas y cálculo que la landing), resultado/precio/link escritos por el sistema, freno de links/montos/cuentas, transferencia (Produbanco), foto = posible comprobante, audio transcrito, mensajes agrupados (15 s), derivación a 321 de temas ajenos; para cursos gratis confirma el lugar y entrega el acceso.
- **CRM Academy:** pipeline (con «Otro nivel»), ficha, panel, economía, cursos (ordenados por banco/nivel), **pestaña Ebooks**, materiales, facilitadores, organizaciones, biblioteca, uso de IA, certificado; Configuración: marca, transferencia, plantillas, información pública, «Probar PayPhone».
- Pruebas: `scripts/academy-pruebas/` (README actualizado), `scripts/vectorial-*.mts`, `scripts/ebook-prueba.mts`, `scripts/academy-banco/crear-banco.mts`. Servidor local seguro `crm-321-seguro` (puerto 3322, sin Pixel ni WhatsApp a dirección, permite `?estilo=<id>`).

## 6 · Trucos del entorno
- TypeScript suelto: `npx --yes tsx --env-file=.env.local scripts/<archivo>.mts` (imports relativos). Lo que usa `after()` de Next falla fuera de una petición: `try { after(f) } catch { void f() }`.
- **Capturas:** Playwright MCP contra el servidor local seguro (`preview_start crm-321-seguro`); nunca abrir producción en un navegador de pruebas (dispara el Pixel): para producción, leer el HTML con `curl`. Usuarios temporales: `scripts/academy-pruebas/usuario-temporal.mjs crear|borrar <archivo>` (escribir sesión solo en localhost; en producción pedir el token por password grant sin navegador y borrar al terminar).
- Vercel: las variables «sensibles» no se bajan con `env pull`; ponerlas con `printf "valor" | npx vercel env add NOMBRE production` (y redeploy).
- n8n por MCP: leer la referencia del SDK antes de crear; `update_workflow` + `publish_workflow`; credenciales por id.
- Tailwind v4: clases arbitrarias raras pueden no generarse; usar `style`.
- Higgsfield CLI instalado (`higgsfield soul-id list --json`, `higgsfield account status --json`; plan Plus, ≈ 105 créditos).

## 7 · Arranque de la próxima sesión
```bash
cd C:/dev/crm-321 && git status -sb | head -3 && git log --oneline | head -3
node --env-file=.env.local scripts/academy-pruebas/verifica-sql-044.mjs | tail -4
npx vercel ls 2>&1 | sed -n 5,8p
cd C:/dev/postpro-321 && git status -sb | head -2 && cd C:/dev/crm-321
railway deployment list --service postpro-321 --json | python -c "import sys,json;d=json.load(sys.stdin)[0];print(d['status'],d['meta'].get('commitHash','')[:7])"
```
y estas dos consultas de estado (scripts de una línea con la clave de servicio): piezas `5030d40c…` y `1fd43cfd…` de `publicaciones_programadas`; recuento de `academy_leads` (esperado 1 + las nuevas) y de cursos (esperado 26). Después: confirmar a Byron el estado en 5 líneas, preguntarle solo lo de §4.A que siga abierto y ejecutar §4.B en orden. Prompt: [`PROMPT-INICIO.md`](PROMPT-INICIO.md).

## §0.9 · 2026-10-10 (continuación) — Seguimiento trazable
Hecho: pago por transferencia en landings (`/api/academy/publico/transferencia`), campo «mensaje prellenado» en Publicidad (Ads Boom), `ACADEMY_PLANTILLAS_ACTIVAS=1`, 21 plantillas `crm321_*` enviadas a Meta (PENDING), trazabilidad (SQL 047 + `trazabilidad.ts` + webhook Chatwoot id 4), V6.1 en n8n (inactivo). Detalle y orden de activación: `docs/19-copy-seguimientos.md`.
Pendiente de Byron: pegar SQL 047; autorizar prueba real a su número; activar V6.1 y apagar V6.0 cuando Meta apruebe.
Sin verificar: formato `processed_params` de Chatwoot para plantillas (prueba real pendiente).

## §0.10 · 2026-10-10 (tarde)
Hecho: plantillas aprobadas y V6.1 listo para activar (ver 19); módulo Ebooks (negocio) SQL 048; Estudio de ebooks SQL 049; Landings 321 SQL 050 con 3 diseños; crear/borrar plantillas de Meta desde Seguimientos. Detalle: docs/20-estudio-ebooks.md y docs/21-landings.md.
Pendiente de Byron: pegar SQL 048, 049 y 050; configurar la marca en Marketing → Landings 321; decidir dominio y Pixel de las landings; activar V6.1 (apagar V6.0).
Pendiente mío: portar los 7 diseños restantes a 321; EPUB del Estudio; datos de 321 reales en «datos propios» de ebooks.

## §0.11 · 2026-10-11
Landings: renombradas (sin «321»), 10 diseños + ángulos (vender unidades, levantar fondos…) separados del diseño; Ebooks: una sola sección con Biblioteca / Crear libro / Negocio. Migraciones en un solo archivo: `sql/PEGAR-048-049-050.sql`. Detalle: docs/20 y docs/21. Pixel: uno solo para todas las landings (`META_PIXEL_ID` o `LANDINGS_PIXEL_ID`).

## 2026-10-11 (tarde) · menú, Humanidad, Hotmart, listas
- **Menú lateral** (`components/Sidebar.tsx`): agrupación de siempre (Ventas · Mercado · Municipio · Operación · Marketing · Dirección · Academy) + zona «Fijados» arriba (botón Editar, `localStorage sidebar-fijados`), compacta; se retiraron 3 repetidos que siguen a un clic: Anuncios (atajo en Publicidad), Glosario (icono de ayuda) y Reuniones (Panel y Configuración).
- **Ebooks:** Humanidad, voz, material, Plataformas, Hotmart (lectura + detección/emparejamiento automático). Ver `docs/20-estudio-ebooks.md`. Pendiente: credenciales de Hotmart en Vercel y verificar nombres de campos en sandbox.
- **ListaPro** ya en: Cursos, Catálogo, Landings, Ebooks, Leads, Propiedades, Proyectos, Personas, Obras y Anuncios. No se convierten por ser pantallas de trabajo y no listas simples: Seguimientos (secuencias), Agenda (calendario), Admin Airbnb.
