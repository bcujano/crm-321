# HANDOFF · Marketing: reels, carruseles, fábricas, estilos, anuncios y redes

> Lo vigente de esta área, lo más nuevo arriba. **Una sesión que trabaja en esta área escribe aquí** (sección nueva arriba,
> con fecha y «LEER si…»), no en `docs/HANDOFF.md`. Reglas entre sesiones: `CLAUDE.md` → «Trabajo entre sesiones».


## 2026-12-06 · Uso real del plan y velocidad de las fábricas

- Hecho: `motor/limites_plan.py` (postpro) lee el % real del límite de 5 h y semanal (`estudio_estado` clave `limites_plan`, con consumo por pieza); la barra del CRM lo muestra o dice «Sin dato». Endpoint `api/oauth/usage` sin verificar hasta la primera lectura de la PC. Variable `ESTUDIO_AGENTE_MODELO_PC` (por defecto opus).
- 2026-12-06 (tarde): agente de la PC en **Sonnet por defecto**; el Paso 6 del reel elige el modelo (`parametros.modelo_ia`, lo usa la PC). Prueba Sonnet vs Opus: 37.2 vs 35 min, $4.3 vs $9.2 equivalente (calidad parecida según Byron). Lector del plan: el endpoint responde 429 (límite de consultas); consultas espaciadas (5–7 min) y respeta el bloqueo; el motivo del fallo queda en `limites_plan.error` y se ve en la barra. Traza por paso del agente (stream-json) en `uso_claude.corridas[].traza` y fases en `.fases`; apagar con `ESTUDIO_TRAZA=0`. Aprobado por Byron: reducir iteraciones y plantilla para el reel de pizarra SIN tocar el estilo original, con su aprobación antes de pasar a otros estilos; la plantilla debe conservar calidad igual o mayor y libertad creativa del guion. **Cuidado:** una copia de una pieza publicada se aprueba sola (regla automática) y queda «pendiente»: revisar antes de copiar.
- Pendiente: reel por plantilla (el modelo solo entrega JSON corto; Python hace voz, tiempos y render). Medido: reel 27–35 min, 77–117 turnos, hasta 143 mil tokens de salida; carrusel 5–7 min. Empezar midiendo minutos por fase y probando Sonnet para reels.

## 2026-12-05 — Órdenes de dirección general (CONTENIDO): aportantes aprobado (#8) y errores de la cola · LEER primero
**1. Byron dijo «Sí» a la decisión #8** (5-dic): privado de los 4 reels de aportantes del 16-nov, reel OBRA AP2-11B y la frase del
fideicomiso. La condición era que la frase fuera legalmente exacta: anuncios.md (26-nov) anota que **el abogado ya aprobó la frase**. Si
tienes la versión aprobada, úsala textual; si no la tienes escrita, no inventes: pídesela a dirección. Antes de publicar cada pieza, la
cola «por aprobar» sigue su camino normal (intención Captar, palabra POTENCIAL o la de su oferta aprobada).
**2. Errores de la cola (leído por dirección el 5-dic):** 137 piezas en `error_generacion`, 6 en `error`, 29 `por_generar` y 23
`por_aprobar`. El traspaso solo mencionaba 34 en error: **informa** cuántas son del arreglo de `_medir`, cuántas siguen fallando y por
qué, qué se rehace y qué se cancela con motivo (respaldo antes y en lote, regla H). Las 23 vencidas reprogramadas del 5 al 15-dic: nunca en bloque.
**3.** Pendientes de Byron que no son tuyos pero bloquean: `ESTUDIO_CLAUDE_TOKEN` en Railway y GitHub (para que la nube tome piezas).
Informe a dirección en «Para dirección» arriba de esta sección y mensaje a DIRECTOR EJECUTIVO.

## 2026-12-05 (3) · Subir videos desde el dispositivo (Clipping y Yapping)
**LEER si** tocas Clipping, Yapping o subidas. Antes solo recibían un enlace de YouTube o el nombre de un archivo en Drive. Ahora hay «Subir desde este dispositivo» (`components/marketing/SubirDesdeDispositivo.tsx`, `lib/marketing/subir-archivo.ts`): hasta 50 MB directo al Storage de Supabase; más grande, directo a R2 con una dirección firmada (`firmarSubidaR2` en `lib/r2.ts`, acción `firmar` de `/api/marketing/estudio`, tope 2 GB). Verificada contra el ejemplo oficial de AWS. La fuente nueva es `fuente_video = {tipo:'subido', url, archivo}` (`fuenteDeVideo` solo acepta direcciones de nuestro R2 o Storage); el estudio la baja con `descargar_subido` (postpro-321 `motor/clipping.py`, también usada por `motor/yapping.py`). **Para Byron (una vez):** los archivos de más de 50 MB necesitan CORS en el bucket de R2 (Cloudflare → R2 → el bucket → Settings → CORS policy): origen `https://crm.321archlab.com`, método `PUT`, cabeceras `*`. Sin eso, los grandes fallan con un mensaje que lo dice; los de menos de 50 MB funcionan igual. La barra lateral muestra por pieza solo código, tipo y motor, con sus acciones.

## 2026-12-05 · Barra lateral derecha (estudio, plan de Claude y cola)
**LEER si** tocas el layout de Marketing. `components/marketing/BarraLateralMarketing.tsx` (`ConBarraLateral`) va en `app/marketing/layout.tsx` y `app/marketing-ia/layout.tsx` (ads-manager, post-pro y contenido-ia redirigen ahí): barra fija a la derecha, `w-64` como la principal, desde `xl`; en pantallas angostas va arriba. Secciones: Plan de Claude (carrusel: límite de 5 h con % y en qué se gasta + costo equivalente · uso con gráfico · último límite), Estudio (una tarjeta: PC, llaves, gasto del mes por proveedor; el saldo no se puede leer con la llave) y Cola (lista con código y acciones). Detalle del plan: `/marketing/plan-claude`. La cola completa (ColaGlobal, con lote) va EN la página de Animaciones y Reels, entre los 6 pasos y las pestañas (`#cola`); no hay página aparte. Cada pieza muestra su código (`codigoPieza` en lib/marketing/cola.ts: el `codigo_pieza` R-XXXX, o #ID corto si es anterior) en la cola y en la tarjeta del reel. El % del límite de 5 h es `usoDelLimite` (lib/medidor-claude.ts): tokens de las últimas 5 h ÷ tokens de las 5 h previas a la última pausa del plan; sin esa referencia dice «Sin dato» (Anthropic no publica el tope). La regla de margen derecho vive en `globals.css` (`body.con-barra-derecha`).

## 2026-11-23 · Lead del QR del ebook: etapa «Nuevo», ebook y regalo en la ficha, landing sin doble formulario · y Academy no guardaba inscripciones desde el 21-oct (LEER si tocas leads de Academy o regalos de ebooks)
Orden de dirección tras la prueba de Byron («no se registró en crm»). Sí se registraba en `academy_leads` (Academy es su propia línea: no
sale en Leads de INMO), pero como «Inscrito», sin decir qué pidió.
- **Etapa «Nuevo»** (`sql/117`, **falta pegarla**): sin curso entra en «Nuevo» (no se inscribió en nada). Sin la 117 el código cae solo
  a «Inscrito» (error 23514 → reintento). La 117 también pasa a «Nuevo» a quien ya entró por un regalo. Conversar lo pasa a «Contactado».
- **Qué pidió, en la ficha** (`/api/publico/regalo`): nota «Origen: Ebook GUIA · «Tu negocio con IA en 7 días»» + una línea por regalo
  («Regalo: ASISTENTE · Tu primer asistente de WhatsApp», sin repetir); `utm_campaign` = palabra del libro (la oferta de `marketing_recursos`
  con `entregable_id = ebook:<id>`), `utm_content` = palabra del regalo (campo nuevo `Regalo.palabra`). Pipeline, Personas y ficha muestran
  «Ebook GUIA → regalo ASISTENTE» donde decía «Sin curso» (`origenLead` en `lib/academy/tipos.ts`). Si ya dejó sus datos y abre otro
  regalo, se anota sin volver a pedírselos.
- **Avisos y seguimiento**: un lead de regalo no arranca nada (no hay seguimiento programado ni aviso a nadie). Lo mínimo que quedó: la
  columna «Nuevo» del Pipeline y la lectura de Academy «personas nuevas … más de 2 días sin que nadie les escriba», que ahora los cuenta.
  Propuesta, sin hacer: una tarjeta en Hoy con los «Nuevo» del día. Nada sale a clientes.
- **Doble formulario**: el regalo de curso abre la landing, que pide nombre y WhatsApp para reservar. Ahora salen llenos con lo que dejó en
  el regalo (`lib/regalo-lector.ts`: mismo dominio, solo en su navegador, nunca en la URL). Solo marca la autorización del curso y sigue al
  diagnóstico, que es obligatorio para inscribirse (por eso no se salta).
- **Hallazgo grave (`sql/118`, falta pegarla, urgente)**: desde el **2026-10-21 20:33** Academy no guarda inscripciones, seguimientos,
  actividad ni diagnósticos. El disparador de la 063 (`heredar_empresa_del_lead`) busca el lead solo en `leads` de 321: en las tablas
  `academy_*` no lo encuentra, deja `empresa_id` en NULL y la base rechaza la fila; el código lo ignoraba. Desde entonces entraron 3 leads a
  Academy, ninguno con inscripción. La 118 busca también en `academy_leads` y, si no lo encuentra, no pisa el valor por defecto.
  `registrar` de Academy ahora deja el error en el registro en vez de callarlo.
- **Prueba real**: lead «Prueba QR (borrar)» desde el regalo ASISTENTE (servidor local seguro contra la base real) y FICHAS (producción,
  `academy.321archlab.com/api/publico/regalo` → 200): nota con los dos regalos, `utm` GUIA/ASISTENTE. Borrado al terminar, igual que la
  cuenta de prueba. El lead real (andrea noboa) quedó con `utm_campaign` GUIA y nota de origen; cuál regalo abrió no quedó (la base lo
  rechazó). Capturas: `docs/handoff/img/regalo-ficha-origen.jpg`, `regalo-ficha-notas.jpg`, `regalo-pipeline.png`, `regalo-landing-prellenada.jpg`.


## 2026-11-23 · Ebook GUIA de AiUDA «Tu negocio con IA en 7 días», publicado con 5 regalos con QR (LEER si tocas la oferta GUIA o los ebooks del Estudio)
Byron, decisión #23: «sí, nivel estándar, y que dentro del ebook tenga regalos con QR, como ya funciona actualmente».
- **Libro** `ebook_libros` `30578c8e-6284-4b1b-b380-a3975e5eafff` · nivel Estándar · estilo Alta conversión (colores de AiUDA) · autor Byron
  Cujano, Fundador y CEO de AiUDA · 7 capítulos (un día cada uno) · 47 páginas · estado **Listo** · IA $0,0085 (Claude, en producción).
  Se ve en Academy → Ebooks → Biblioteca / Crear libro. PDF (enlace propio, responde 200):
  https://academy.321archlab.com/descarga/academy-medios/ebooks/estudio/30578c8e-6284-4b1b-b380-a3975e5eafff/pdf-mwtw8n3s.pdf
- **Regalos** (mismo mecanismo que el ebook de contenedores: caja «Regalo para ti» con botón y QR → `/regalo/<libro>/<regalo>`, pide nombre y
  WhatsApp, deja el lead en Academy y abre el enlace). Tipo «enlace»; los 5 QR se leyeron con un lector (jsQR) y cada uno abre su regalo:
  | Bloque | Pág. | Regalo | Enlace |
  |---|---|---|---|
  | Día 1–2 (en el Día 2) | 15 | Curso gratis ASISTENTE | academy…/tu-primer-asistente-de-whatsapp-con-ia |
  | Día 3–4 (en el Día 3) | 21 | Curso gratis MADRUGADA | academy…/responde-en-minutos-tambien-a-las-2-a-m |
  | Día 5 | 31 | Curso gratis FICHAS | academy…/fichas-y-descripciones-que-venden |
  | Día 6 | 37 | Curso gratis CLIENTES | academy…/ordena-tus-clientes-sin-excel |
  | Día 7 | 43 | Diagnóstico gratis (DIAGNOSTICO) | WhatsApp de AiUDA con el texto «…quiero mi DIAGNOSTICO gratis» |
  Los cursos llevan `utm_source=ebook&utm_medium=qr&utm_campaign=guia-7-dias`. Además, los 5 en la «Zona de regalos» (págs. 44–45) y el
  botón «Tu siguiente paso» al diagnóstico. Títulos ≤ 33 caracteres y descripciones ≤ 75: es lo que cabe en la caja sin cortarse.
- **Regla C**: el libro no trae cifras de datos. La IA metió números en casos ilustrativos («30 y 40 mensajes», «lona de 400 gramos»,
  «cuarenta y tantas líneas»), una anécdota como real, «Quilmes» y un «próximo capítulo» en el último día: corregidos a mano (29 cambios)
  antes de generar. Quedan solo horas de las escenas («2 a. m.») y cantidades de los ejercicios («copia tus últimos 10 mensajes»).
- **Cómo se hizo** (repetible): `scripts/ebooks/guia-aiuda-7-dias.mts --preparar` (brief, esquema de 7 días, material de cada día sacado de la
  malla de cada curso, regalos) y `scripts/ebooks/estudio-produccion.mjs <libro> [--sin-generar | --solo-generar]` (redactar, extras y
  generar con la ruta del Estudio en producción, con un administrador temporal que se borra al terminar). En local no hay llave de Claude
  y la de OpenAI no tiene crédito; la de Vercel es sensible y no se baja: la IA del Estudio solo corre en producción.
- **Oferta GUIA** (`marketing_recursos` `d4e3999a`): entregable `ebook:30578c8e-…` y estado aprobado, avisado a «Palabra clave única», dueña
  de la tabla. Capturas: `docs/handoff/img/guia-aiuda-portada.png` y `guia-aiuda-qr-dia2.png`.
- **Observaciones** (no tocadas): (1) MADRUGADA y FICHAS son cursos con ejemplos inmobiliarios; la caja del regalo lo dice. (2) MADRUGADA,
  FICHAS y CLIENTES siguen en «propuesta» en `marketing_recursos` (el ebook enlaza a los cursos publicados, no depende de eso).
  (3) Los libros del Estudio no quedan en `academy_medios` (el insert de `generarArchivos` falla callado; tampoco está el de contenedores);
  la Biblioteca los lista igual desde `ebook_libros`. (4) `lib/entregables.ts` busca `extras.regalos` y los regalos viven en
  `extras.pro.regalos`: el entregable «Regalos del ebook» nunca aparece.


## 2026-11-23 · Decisiones en Hoy: carrusel por urgencia y «Preguntar» con el Super Agente (LEER si tocas Dirección → Decisiones)
Byron, vía dirección: «más pequeñas y en fila horizontal, como un carrusel… categorizado… poder preguntar algo que no entienda… y que me responda».
- **Hoy (`/`)**: debajo del saludo y de las 4 tarjetas, solo administradores. Chips Hoy (rojo), Decidir (ámbar) y Sin apuro (verde) con su
  conteo (por defecto Hoy; si al abrir está vacío, la primera con algo). Carrusel de tarjetas de 220 px con scroll-snap (dedo en el celular,
  flechas en escritorio), por urgencia y número: número, título, una línea de contexto, «Recomiendo», Sí / No / Después y «Preguntar».
  Lo respondido en Hoy queda tachado hasta salir. `/direccion/decisiones` usa la misma tarjeta en cuadrícula, con lo resuelto y sus lecturas.
- **Preguntar** (`/api/direccion/decisiones/preguntar`, `lib/direccion/preguntar.ts`): panel lateral (hoja desde abajo en el celular). Responde
  el Super Agente con modelo rápido (módulo `direccion_decisiones` → Haiku) y la decisión como contexto (título, contexto, recomendación,
  sesión, HANDOFF y **detalle**). Solo herramientas de lectura (sin mover etapa, notas ni WhatsApp). Cifras solo del detalle o de una
  herramienta. Costo en gris bajo cada respuesta. La conversación queda en la decisión (máx. 40 mensajes).
  - Respuesta libre de Byron («sí, pero con $3») → el agente la marca **«Respondida con nota»** (estado `con_nota`, sale del conteo;
    en la vista completa va en su grupo). Dirección la lee y la cierra.
  - Si no puede responder (o falla la IA) → chip **«Para dirección»** (`para_direccion`), sigue pendiente.
- **Detalle**: campo nuevo de la decisión («Qué es / Opciones / Costo / Riesgo / Si no se decide»). Lleno para las 18 abiertas (1, 2, 7–22)
  desde los HANDOFF que cita cada una; donde el HANDOFF no da la cifra dice «sin dato en el HANDOFF» (2, 9, 10, 13, 14, 15, 18, 22).
  La ruta de registrar acepta `detalle`: cada sesión puede mandar ahí el texto de su «Para dirección».
- **Lectura** cada 60 s con la pestaña a la vista y al volver a ella.
- ListaPro: la cuadrícula de tarjetas ya no se ensancha en el celular con textos largos (`grid-cols-1` + `min-w-0`).

## 2026-11-23 · Decisiones arriba de Hoy y ofertas colgadas de su línea (sql/116 aplicada)
Byron, vía dirección: «en mi sistema [el tablero de decisiones] debe estar en Hoy».
- **Hoy (`/`)**: arriba de todo, solo para administradores, el tablero de decisiones: las 3 tarjetas (Hoy, Decidir, Sin apuro) y debajo
  las pendientes con Sí, No y Después. Lo que se responde ahí queda tachado hasta salir de la página. Se actualiza solo cada 20 s.
  Es el mismo componente de `/direccion/decisiones` (`components/direccion/TableroDecisiones.tsx`, modo `hoy` o `completo`); la vista
  completa conserva el historial de lo resuelto y sus lecturas. En `src/app/page.tsx` el cambio son 3 líneas.
- **sql/116 aplicada**: las 25 ofertas quedaron colgadas de su línea (`scripts/lineas-ofertas-2026-11-22.mts --lineas --aplicar
  --solo-activar`, sin reescribir textos). Ninguna oferta sin línea. Líneas y ofertas ya lee de las tablas (fuente «matriz»): 321 tiene
  6 líneas, Byron 3 y AiUDA 4, cada una con su mezcla.
- **Líneas de 321 activas** (dirección, 2026-11-23: «una oferta activa en una línea en propuesta no tiene sentido»): Inversionistas (15 %),
  Administración y Airbnb (10 %) y Construcción y servicios (10 %) pasaron a «activa» con los pesos de la matriz. Las 6 líneas de 321
  están activas y suman 100 %.
- **Ebooks de AiUDA ya tiene oferta** (actualizado el 23-nov): GUIA quedó aprobada con su PDF (decisión #23, ver la sección «Ebook GUIA…»). Revisé la matriz: las 4 marcas salen sin avisos y las 16 líneas activas tienen su oferta aprobada.

## 2026-11-23 · Palabras coherentes: ofertas activas, recursos construidos y palabras retiradas (LEER si tocas palabras, ofertas o la cola)
«Dale» de Byron, vía dirección: «coherente con el contenido y recurso».
- **Activadas 10 ofertas con regalo real** (`scripts/activar-ofertas-2026-11-23.mts`): CASA (ebook), PRECIO (videollamada con cotización),
  LANZAMIENTO, MERCADO, CREDITO, ANTEPROYECTO, OBRA, ENTREGA, PROYECTO e INVERSIONISTAS (páginas 200). Cada privado nombra exactamente lo
  que se entrega («Te paso el ebook «Construye tu casa…»…»). El de PRECIO decía «PLANOS»: corregido.
- **Recursos construidos y activados** el 23-nov, después de comprobar que cada página responde 200 en producción (`scripts/activar-recursos-nuevos-2026-11-23.mts`): RETORNO, RENTA, PRESUPUESTO y PREGUNTAS. Páginas en `/recurso/<id>`, `lib/recursos-publicos.ts`:
  - **RETORNO** `/recurso/retorno`: caso Olón (Módulo 30 y Módulo 60, lujo) con el **mismo motor de la calculadora de /cargotectura**
    (`calcular`), precios vivos del Catálogo 321 y AirROI, administrado por 321 y por el dueño, con las advertencias del plan tal cual.
    **Las cifras cambian respecto del plan bc343ba9** (14,85 % y 16,09 %), porque usan la fuente vigente de la calculadora (AirROI
    oct-2025 a sep-2026, anuncios de 1 dormitorio): con gestión de 321, 15,01 % y 16,26 %.
  - **RENTA** `/recurso/renta`: por zona y dormitorios, solo con dato exacto y su enlace. **Quito, Tumbaco y Cumbayá sí tienen dato**
    (AirROI).
  - **PRESUPUESTO** `/recurso/presupuesto`: lista de qué revisar antes de construir, sin cifras ni plazos prometidos.
  - **PREGUNTAS** `/byroncujano/regalo-preguntas`: guía en la página de Byron. No tiene tarjeta en la portada (no cambia su página),
    solo se abre por su enlace.
  - **GUIA: no hay ebook** («Tu negocio con IA en 7 días» no existe ni en borrador). No se activa. Registrada en Dirección →
    Decisiones (#23).
- **Limpieza de la cola** (`scripts/limpiar-cola-matriz-aplicada-2026-11-23.mts`, versión del script de CONTENIDO con un caso más; respaldo
  en `C:\dev\respaldos-crm\`):
  - 44 piezas hechas canceladas con motivo: KIT en Byron 18, KIT sobre el tope del 40 % en AiUDA 13 y palabras improvisadas 13.
  - 2 piezas sin hacer pasaron de IDEAS a LANZAMIENTO.
  - 6 piezas sin hacer quedaron sin palabra (salen para Guardar).
  - Al recontar quedan 5 KIT de AiUDA sobre el tope. Es un efecto del recálculo y no se cancelaron.
- **Palabras retiradas:** las palabras de piezas viejas que no son de ninguna oferta ya no se ven sueltas. Van en una sola fila plegada,
  «Palabras retiradas (antes de la matriz)», con su ayuda. Ninguna pieza nueva puede usarlas: al crear, la fábrica solo pide palabras
  aprobadas. Lo publicado conserva su atribución y responde con su privado.
- **Para CONTENIDO** (el mensaje directo quedó retenido por el modo de permisos): tu control `CONTROL_PALABRA_ACTIVO` sigue apagado. Si
  lo enciendes así, frena 17 piezas ya hechas con palabra vieja de una oferta aprobada (pendientes: TERRENO 8, SUITE 2, IDEAS 2, DATOS 1,
  DETALLE 1, ECUADOR 1; por aprobar: PREGUNTAS 1, IDEAS 1). Propongo que acepte la palabra vieja de una oferta aprobada de su marca solo
  en piezas ya hechas.
- **CLAUDE.md, regla 12:** el ejemplo de la ruta de decisiones usa la llave de servicio, porque la llave de n8n de `.env.local` no coincide
  con la de producción.

## §0.58 · 2026-11-23 — Guardados y referencias de Instagram se suben a R2, no a Supabase (LEER si tocas `guardados.ts` o la acción `referencia`)

Orden de dirección general (Infraestructura midió el Storage de Supabase en 958 MB de 1 GB; 685 MB eran `estudio/guardados` desde el 13-nov).
- **`src/lib/r2.ts`** (nuevo, un solo lugar en el CRM): firma S3 v4 con `crypto` de Node, igual que `postpro-321/motor/r2.py`; llave
  `<bucket>/<ruta>`, dirección `${R2_PUBLIC_URL}/<bucket>/<ruta>` comprobada con 200. Las 5 variables `R2_*` ya estaban en Vercel (producción).
- **`guardados.ts` → `copiarMedio`** sube a R2 (misma ruta `estudio/guardados/<cuenta>/…`). **Nunca cae a Supabase:** sin R2 o si falla, el
  guardado queda con su ficha y su enlace de Instagram, sin copia (como pasa hoy con los videos de más de 30 MB).
- **`/api/marketing/estudio` acción `referencia`** (pegar un enlace de Instagram): láminas y video también a R2.
- **Prueba real** (`scripts/prueba-guardados-r2.mts`): un reel guardado de verdad (@capitolinsiders_es), video y miniatura pedidos de nuevo a
  Meta y pasados por `procesarGuardados` con un código de prueba → ficha con miniatura y video en R2, los dos con 200; ficha de prueba borrada.
  Quedan 2 archivos de prueba en R2 (`estudio/guardados/pruebar2/`).
- No se tocó lo ya subido: el barrido de lo existente lo hace Infraestructura (SERVIDORES 321).

## 2026-11-23 · Dirección → Decisiones (orden de dirección, pedida por Byron; LEER si registras algo «Para dirección»)
- **Pantalla** `/direccion/decisiones` (menú Dirección → Decisiones, solo administradores): 3 tarjetas con el conteo pendiente (Hoy,
  Decidir, Sin apuro; tocarlas filtra), una tarjeta por decisión con número, título corto, contexto gris, recomendación en un chip, nota
  opcional y tres botones grandes Sí / No / Después. Lo resuelto se tacha y baja (con «Deshacer»); lo nuevo entra arriba. Se actualiza sola
  cada 20 s y al volver a la pestaña, leyendo por el servidor. ListaPro (abre en tarjetas), Lecturas cerradas y Ayuda.
- **Datos** (`lib/direccion/decisiones.ts`): en `estudio_estado`, una fila `decision:N` por decisión (tabla existente, sin migración).
  Campos: número, título (máx. 6 palabras), contexto, urgencia, recomendación, sesión, archivo del HANDOFF, estado (pendiente, si, no,
  despues, hecho), respuesta, nota, quién respondió y fechas.
- **Ruta interna** `POST /api/direccion/decisiones/registrar` (x-webhook-secret de n8n o Bearer de la llave de servicio): una decisión o
  `{decisiones: [...]}`; sin número toma el siguiente y no duplica un título pendiente; con número la reemplaza sin perder la respuesta.
  Ejemplo en `CLAUDE.md`, regla 12.
- **Cargadas** las 22 de `direccion-general.md` §«2026-11-22 (4)» más la 22 (Supabase a Free tras R2), con `scripts/decisiones-2026-11-22.mts`.
- **Probado:** 4 pruebas nuevas, tsc y build. En localhost con usuario temporal y tamaño de celular: registro por la ruta (401 sin llave,
  rechaza títulos de más de 6 palabras), «Sí» tacha y baja, una decisión nueva aparece sola en menos de 25 s sin recargar, sin errores de
  consola. Decisiones de prueba y usuario borrados.

## Para dirección · «Líneas y ofertas», orden 1 del 2026-11-22 (3) — sesión Palabra clave única (LEER si tocas palabras clave, líneas, ofertas o la fábrica)

**Hecho y en `main`.** Marketing → **Líneas y ofertas** (antes «Recursos», misma URL `/marketing/recursos`) es la matriz única:
marca → líneas (público, peso %, encuesta, estado) → ofertas (filas de `marketing_recursos` con `linea_id`: palabra, regalo, privado,
preguntas, producto) y la mezcla de intenciones de cada marca.
- **Función de lectura para la orden 2:** `lineasYOfertas(db, marcaId?)` en `src/lib/marketing/lineas-ofertas.ts`. Devuelve por marca
  `lineas[]` (con `ofertas` y `activas` = solo las aprobadas), `sinLinea`, `mezcla`, `avisos` y `fuente`. Sin la migración 116 lee las
  líneas de la ficha (`produccion.lineas_negocio`) y empareja las ofertas por palabra o palabra vieja, para no dejar ciega a la fábrica.
  La clave de cada línea es la misma de `parametros.linea_negocio` (aportantes, captacion, kit…).
- **Regla de palabras en un solo lugar:** `palabrasParaPieza` (`lib/marketing/recursos.ts`). Una pieza que no es «captar» no recibe
  palabras. Una pieza con `palabra_asignada` por su línea se queda con ella si su oferta está aprobada; si era palabra vieja, pasa a la
  nueva. La usan `fabrica.ts` y el motor (postpro `70daa48`, `_palabras_del_catalogo`).
- **Palabras sin cruces:** `problemasDe` no deja guardar una palabra que ya exista en otra oferta de cualquier marca, ni como principal
  ni como palabra vieja, y ahora tampoco una oferta en dos marcas.
- **Edición sin código:** líneas (crear, editar, activar, archivar, borrar si no tienen ofertas, peso), ofertas (crear, editar,
  aprobar, volver a propuesta, archivar, borrar si no están aprobadas) y mezcla (guardar y aprobar si suma 100 %). La pantalla avisa si
  los pesos no suman 100 %, si una línea pasa del 40 % o si una línea activa no tiene oferta aprobada.
- **«Generar»** en cada línea y cada oferta (`lib/marketing/generar-linea.ts`): de 1 a 10 reels, carruseles o historias en la cuenta de su
  marca. Usa el mismo camino de la producción continua (`parametrosBase`, `contextoMarca`, `textoLinea`, `prepararParaFabrica`,
  `filaPieza`), con estilos aprobados de sus turnos y el tope de la cola. **No toqué `produccion-continua.ts`.** Con oferta aprobada la
  pieza es «captar» y pide su palabra; sin oferta aprobada sale para Guardar, sin palabra.
- **Resultados** por línea y por oferta: piezas publicadas/totales, alcance (`metricas_piezas`), comentarios con palabra, personas, con
  WhatsApp, reunión y pagado. Lecturas por línea (qué subir o bajar el lunes) y ayudas `linea_peso`, `mezcla_intenciones`, `generar_linea`
  y `oferta_linea`.
- **En comentarios** (`api/meta/palabra-clave`): el privado y la respuesta de cada pieza mandan (los aprobó Byron con la pieza); la oferta
  reemplaza al texto por defecto. Si la oferta no tiene enlace, se entrega lo que prometía la pieza. Así lo que ya corre no cambia.

**La matriz quedó cargada en la base como propuesta** (`scripts/lineas-ofertas-2026-11-22.mts --aplicar`, sin choques): 7 ofertas nuevas
(POTENCIAL, RETORNO, VALOR, RENTA, PRESUPUESTO, PREGUNTAS, DIAGNOSTICO), PLANOS pasó a PRECIO, SUITE y TERRENO archivadas (son palabras
viejas de PRECIO), cada oferta en una sola marca (CASA solo 321, SISTEMA solo Byron) y las palabras viejas reasignadas según tus tablas.
**KIT** ya estaba aprobado por Byron (el kit de $25, solo AiUDA) y no se tocó: solo se le agregó VERTICAL como palabra vieja.

**Probado:** 834 pruebas (13 nuevas en `lineas-ofertas.test.ts`), tsc y build. Con datos reales: la lectura de la matriz (448 ms) y la
regla de palabras sobre las piezas en cola (ninguna cambia: sus palabras no tienen oferta aprobada todavía). En pantalla con usuario
temporal en localhost: pestañas por marca, líneas con resultados (por ejemplo, Cargotectura 112 de 144 publicadas, alcance 31.524, 11
personas), ofertas agrupadas por línea, palabras viejas y el diálogo «Generar» (no lo envié: crearía piezas reales). Usuario borrado.

**Falta para cerrar (en orden):**
1. **Byron pega `sql/116_lineas_y_ofertas.sql`** (líneas con pesos, mezcla y `linea_id`). Después corro `--lineas --aplicar` para colgar
   cada oferta de su línea. Mientras tanto, la pantalla lee las líneas de la ficha y no deja editar líneas ni mezcla.
2. ~~Activar las 6 que ya corrían~~ **Hecho 2026-11-22**: el estudio corre `70daa48` desde las 21:11:46 (Quito); activadas POTENCIAL,
   VALOR, DIAGNOSTICO, ASISTENTE y SISTEMA (`--activar --solo-activar --aplicar`; KIT ya estaba). Comprobado sobre la cola real: las
   piezas de «conversar» no reciben palabra y las de «captar» se quedan con la suya (SISTEMA, VALOR).

**Respuesta de dirección (2026-11-22):** CASA, PRECIO, LANZAMIENTO, PREGUNTAS y GUIA esperan el «dale» de Byron (no se activan; sus líneas
salen como Guardar o Conversar). KIT sigue en el kit de $25. No se construyen páginas para RETORNO, RENTA, PRESUPUESTO ni PREGUNTAS. sql/116
se la pasa dirección a Byron. Las 6 que ya corrían: activadas (arriba).

**Dudas para dirección (no le pregunté a Byron):**
- **Cargotectura, Desarrollo (Byron), Socios, Academy y Ebooks quedan activas sin oferta aprobada.** Tu lista de las 6 activas no incluye
  CASA/PRECIO, LANZAMIENTO, PREGUNTAS ni GUIA, así que, cuando CONTENIDO lea de aquí, esas líneas saldrán sin palabra hasta que Byron
  apruebe sus ofertas. Hoy la producción les pide TERRENO, IDEAS y PREGUNTAS. ¿Las activo también, o esperan el «dale»?
- **KIT:** tu tabla dice «1 plantilla de reel gratis», pero la oferta aprobada por Byron es el kit de $25 (página `/byroncujano/kit-reels-inmo`).
  Lo dejé como está.
- **DIAGNOSTICO (AiUDA)** queda sin página (diagnóstico por conversación, como hoy), porque la página de diagnóstico es el regalo de
  SISTEMA (Byron): un regalo, una palabra.
- **RETORNO, RENTA, PRESUPUESTO y PREGUNTAS** no tienen enlace de entrega (los números de Olón, la lista «qué revisar antes de construir»
  y la página de preguntas no existen como enlace). Quedan como reunión o diagnóstico por conversación, con nota.

## Para dirección: historias de Facebook (2026-11-22)
- **Nada pendiente de Byron.** Las historias de foto y de video 9:16 ya salen en Instagram y en la página de Facebook desde el publicador (§0.42); probado con datos reales el 4-nov.
- Las dos historias de prueba quedan publicadas en la página (orden de Byron: no borrarlas). Un video de historia huérfano del primer intento caduca solo.
- Falta solo comprobar la primera historia de video que salga por el publicador programado (la de la prueba terminó a mano el último paso, ya corregido en el código). Si falla, el error exacto queda en la ficha de la pieza.

## §0.58 · 2026-11-23 — Clips de SpaceX rehechos y 5 reels del tema (orden de dirección con el «dale» de Byron; LEER si tocas clipping o Generar)

- **Clips:** pedido nuevo `93561ea3` (10 clips, @aiuda.ia, `aprobacion_manual`). Palabra **DIAGNOSTICO** (oferta aprobada «Diagnóstico gratis
  de tu negocio», línea Sistemas IA a medida, con su `recurso_id` para atribuir). Derechos con nota: video ajeno, «dale» vía dirección.
- **Motor (postpro `61bad68`):** el texto de cada clip de un video ajeno lleva «Video original: <canal> · <enlace>». Sin palabra aprobada
  no hay «Comenta» ni en el texto ni en el video. Pruebas: 19, 0 fallas.
- **CRM (`d1e4ff57`):** la palabra de los clips sale de las ofertas aprobadas de «Líneas y ofertas» (`clipping.palabrasDeMarca`; sin matriz,
  la ficha). Se puede pedir «sin palabra», y el clip sale para Guardar. Antes la sacaba de la ficha, y por eso los clips de SpaceX
  llevaron SISTEMA, que es la palabra de Byron. Yapping sigue leyendo la ficha (pendiente).
- **Generar con material:** `generarDesdeLinea` acepta `material` (tema con sus ideas y fuentes). Cada pieza del lote toma una idea
  distinta, con la voz del estilo, sin copiar, y cada dato con su fuente. Por ahora solo por la API (`/api/marketing/recursos`, acción
  `generar`); el botón aún no tiene el campo.
- **Reels:** 5 de AiUDA sobre el video (fuente: ConquerAI, con el minuto). Para la línea Sistemas (DIAGNOSTICO): «de 3–5 a 50 agentes»,
  «el agente comprueba su trabajo» y «orden y reglas fijas». Para Academy (ASISTENTE): «comprueba su trabajo» y «agentes que examinan
  a otros». Entraron 2 (`d4489034`, `8c41c9b9`). Los otros 3 esperan cupo en la cola de la PC (tope 30) y se encargan solos.
- **Estudio reiniciado** (regla 7, mío) el 23-nov 13:05:59 (Quito), con estado «listo», sobre postpro `61bad68` (incluye `3b08de1` de la
  sesión del estudio, subidas solo a R2). El vigilante lo relanzó 13:06:11 y a las 13:06:33 ya estaba «trabajando» de nuevo.
- **Primera tanda de clips (23-nov 18:41):** 10 «por aprobar», con crédito y DIAGNOSTICO, pero 7 sin gancho ni texto: el modelo contestaba solo
  unos pocos de todos los tramos pedidos juntos, y los demás caían en «primeras 12 palabras…»; además los hashtags se perdían. Arreglo postpro
  `84cc9cb`: evaluación de a 5 tramos, se repiten los que faltan, los hashtags del texto se conservan (21 pruebas, 0 fallas). Se reinicia el
  estudio al quedar libre (el módulo ya estaba cargado) y se piden de nuevo. Buenos de la primera tanda: `93561ea3`, `c5af80cb`, `13dab5d2`;
  los otros 7 se cancelan cuando salga la nueva.
- **Reinicio mío** 23-nov 22:36:54 (Quito), estudio «listo», con postpro `84cc9cb`. Pedido nuevo de clips `874ce426` (10, DIAGNOSTICO, crédito ConquerAI).

## Para dirección · Clipping, Yapping y Viralidad (2026-11-22)

**Estado de los clips de «Así usa la IA una ingeniera de SpaceX»:** 10 clips hechos en el estudio (video de 11 min de un canal
ajeno, ConquerAI; US$ 0,0139 de IA). Se publicaron solos en @aiuda.ia por la aprobación automática de AiUDA (§0.57). Byron dijo
«Sí, bórralas»: las 10 publicaciones de Facebook están borradas por API y en Instagram ya no estaba ninguna (la API no deja borrar;
se comprobó que no existen). Los 10 quedaron **cancelados** en el CRM. Desde el CRM `7559dbda`, clips y yapping nunca se aprueban solos.

**Lo que hace falta de Byron:**
1. **Un video largo propio** (enlace de YouTube o archivo en Drive) para el primer clipping con contenido suyo, sin problema de
   derechos. No hay ninguno en Drive. Opcional: el enlace de su canal de YouTube en la ficha de marca, para que el criterio
   «momento más repetido» use datos de YouTube.
2. **Si se rehace el clipping de la ingeniera de SpaceX** con las mejoras ya hechas (cierre arriba sin tapar la cara, sin hashtags
   repetidos, gancho que dice lo que pasa). Recomendación: no, porque el video es ajeno. Mejor esperar el video propio.

**Sin pedirle nada a Byron:** las mejoras del motor (postpro `eb6ec0f`) y el arreglo del radar (`03696f7`) ya corren: reinicio mío
el 22-nov a las 21:11 (Quito), con el estudio en `listo`; la carpeta quedó en `70daa48`. **Ojo:** `estudio-local.cmd` solo vuelve a
arrancar el proceso, **no hace `git pull`**: antes de reiniciar hay que poner al día `C:\dev\postpro-321` con
`git merge --ff-only origin/main`. Los criterios salieron todos 10/10 (indulgentes): se calibran con el semáforo cuando haya
clips propios publicados.
## Para dirección · sesión «redes-sarcasmo» (respuestas en redes, agente de privados, palabra clave) — 2026-11-22

Lo que necesita a Byron (lo lleva DIRECTOR EJECUTIVO; esta sesión no le pregunta directo):
1. **Borrar a mano en la app de Instagram** la respuesta falsa «autorizadas» del carrusel de Hawkay: la API no deja borrarla (error #100).
2. **Caption del carrusel de glamping** (publicado antes del 07-nov): si lo quiere sin «@» y sin «No es una obra de 321», se edita a mano en la app. Lo nuevo ya sale con «Referente: obra (cuenta).».
3. **Historias con sticker de enlace**: se ponen a mano en la app (cancelando antes la pieza automática).
4. **Reel AUDIOS (R-7PEH, por aprobar)**: no trae privado propio; si se aprueba así, quien comente recibe el privado por defecto («¿Cómo te llamas y qué proyecto tienes en mente?»). Decidir si se aprueba así o se rehace.
5. **Decisión abierta**: el agente completo de privados (califica, pide nombre y WhatsApp, mete el lead) hoy atiende solo 321. ¿Se extiende a AiUDA, Byron Cujano y La Chochería? Ahí siguen las respuestas con la voz de la marca.

Estado (informe, sin acción de Byron): privado de palabra clave sin encargo interno, sin «te atiendo por aquí» y sin mandar a WhatsApp en 321 (CRM 549d9ecd, motor bedcdd3, §0.49). Recibido: las palabras clave pasan a la matriz única «Líneas y ofertas» (direccion-general.md, «2026-11-22 (3)»); lo publicado sigue respondiendo con su privado.

## Recibido del plan estratégico: historias de Byron y AiUDA bajan a 1 al día desde el 22-nov (2026-11-20; LEER si programas historias)
> **ANULADA (2026-11-20):** el plan estratégico retiró esta orden (CONTENIDO revisó la cola: no hay historias programadas de Byron ni de AiUDA) y Byron lo confirmó: «anulada». No hay nada que recortar; se deja la nota solo como registro.

Orden de dirección general (detalle en `docs/handoff/plan-estrategico.md`, «2026-11-20 (tarde)»): las historias de Byron y AiUDA pasan a **1 al día
por cuenta** desde el 22-nov (alcance mediano de las de Byron: 14); esa historia lleva la palabra clave de la cuenta (KIT en AiUDA y en Byron) y dice
qué recibe la persona. Las de 321 no cambian; el cupo liberado va a reels. **Esta sesión (historias en Facebook) no programa ni cambia cuotas:**
el publicador ya saca cada historia en Instagram y, si la pieza lo marca, también en la página de Facebook (§0.42). Quien arma la agenda
(CONTENIDO) aplica el recorte. Nota: el plan del mes (`api/marketing-ia/estrategia`) manda las historias nuevas a Instagram y Facebook; si en
Byron/AiUDA se quiere solo Instagram, quitar `facebook` de `plataformas` de esas piezas.

## Orden del plan estratégico: «Reel timeout» del publicador (2026-11-20; LEER si tocas la publicación en Instagram)
Desde el 6-nov hubo **54 piezas** con «Reel timeout» (`publicaciones_eventos`, `error_publicacion`). Casi todas salieron al reintentar,
pero la de hoy en 321 (`54348235…`, 69 s, h264 1080×1920, 14 MB: el video está bien) agotó los 6 intentos y quedó en error. Con 45 al
día esto va a crecer. Pedido: que el publicador espere el `status_code` del contenedor el tiempo que Instagram necesita (FINISHED), que
**reuse el mismo contenedor** al reintentar en vez de crear otro, y que registre cuánto tardó. Si un contenedor da ERROR, que se vea
la causa en la ficha. Responder aquí.

## Ajuste a la orden de publicar en todas las redes (2026-11-19, Byron aprobó vía dirección general; LEER con la orden de abajo)
- Volumen aprobado: **45 al día desde ya** (321 20 · AiUDA 14 · Byron 11), luego 55 con clips y yapping.
- **Alerta del dashboard** (manda sobre el punto 5 de abajo): se marca cuando el **alcance total de una cuenta** o las **conversaciones
  por palabra clave** caen más de un 30 % durante 7 días, comparado con los 7 días anteriores. El alcance por pieza se muestra, pero no
  dispara la alerta: sirve para cortar estilos. Va en el dashboard, no en la campana.
- Mostrar también el **% de uso semanal del plan Ultra** si se puede leer sin Claude. Si no se puede, se escribe «sin dato» y lo anota CONTENIDO.

## Orden del plan estratégico: publicar en todas las redes (2026-11-19, dirección general; LEER si tocas publicación, Zernio, YouTube o límites)
> De `plan-estrategico.md` §«2026-11-19 (noche, 2)». Meta: unas 55 publicaciones al día entre las tres cuentas, y cada pieza original en
> todas las redes de su cuenta. Entra en D4 por orden de dirección general.
**Hoy (leído en el código el 19-nov):** Instagram publica las tres cuentas (`api/post-pro/publish`). Facebook publica una sola página
(`META_PAGE_ID`). No hay código de YouTube ni de TikTok.
1. **Facebook para las tres páginas** (321, Byron, AiUDA): la página se elige por cuenta, igual que Instagram. Reels de Facebook: tope
   de 30 por página.
2. **YouTube Shorts** con `videos.insert`: la cuota es de 100 al día por proyecto de Google. Un canal por marca, conectado por OAuth.
   **No abras canales:** si no existen, el código queda listo y se le pide el canal a Byron («el tema de las páginas lo resuelvo»).
3. **TikTok por Zernio:** la llave la pega Byron en Vercel, nunca por chat ni en el repo. Las cuentas de TikTok se conectan en Zernio.
   Antes de escribir código, lee la documentación oficial de Zernio y anota aquí el límite diario.
4. **Límites antes de publicar:** consultar `content_publishing_limit` de Instagram (50 o 100 en 24 h) y los topes de Facebook,
   YouTube y Zernio. Si un límite se acerca, la pieza espera su turno y se ve en el dashboard. **Nada en la campana.**
5. **Indicadores diarios en el dashboard** (Marketing → Resultados o Panel de Control → Ejecución): publicaciones por red y por cuenta,
   alcance total y por pieza por cuenta, y conversaciones por palabra clave (este último lo trae la sesión de atribución). Cada término
   lleva su ayuda en el glosario y sus `<Lecturas>`.
6. Una pieza que falla en una red no frena a las otras: el error queda en su ficha.
7. Responder aquí, en una sección nueva arriba: qué quedó hecho, qué espera a Byron (llave, canales, cuentas) y los límites leídos con su fuente.

## §0.55 · 2026-11-19 — Catálogo de recursos: una sola palabra clave por recurso (LEER si tocas la palabra clave, las fábricas, el agente de redes o el motor)

**Encargo de dirección general** (Byron, 19-nov: «para cada recurso, regalo o lo que sea, una sola palabra clave»). Respuesta a dirección general aquí.
**Estado: construido y subido; espera dos cosas de Byron:** (1) pegar `sql/114_recursos_palabra_clave.sql` en Supabase; (2) revisar y aprobar
la propuesta en **Marketing → Recursos y palabras clave**. Hasta que apruebe, nada cambia para los clientes ni para las fábricas.

**Dato medido hoy** (`publicaciones_programadas` desde el 20-oct, sin canceladas): 431 piezas con palabra, **276 palabras distintas**. Con la
propuesta aprobada, **156 piezas (36 %) quedan atadas a un recurso real** y 275 siguen yendo al asesor de su marca (216 de 321, 43 de Byron,
16 de AiUDA). Comentarios con palabra registrados por el sistema: **14** (13 personas reales), **0 reuniones, $0 pagados**: el embudo existe en
código pero casi no tiene tráfico registrado (el interruptor «Redes: comentario con palabra clave → lead» solo atiende 321, y los agentes están
sin crédito de OpenAI desde el 16-nov).

**Qué se construyó**
- **Tabla `marketing_recursos`** (SQL 114, una fila por recurso): palabra única (índice único por empresa entre los no archivados), qué se
  entrega (entregable de `lib/entregables.ts` o enlace propio `/ruta` en el dominio del CRM), marcas (ids de la ficha), producto final (fila de
  `catalogo_aiuda`, `catalogo_321` o `academy_cursos`; el precio se lee en vivo), respuesta pública, privado, 1–2 preguntas, «entregar después
  de las preguntas», palabras viejas, estado `propuesta | aprobado | archivado`. Solo `aprobado` cuenta.
- **`lib/marketing/recursos.ts`** (un solo lugar, regla E): `resolverRecurso` en este orden: recurso elegido por la pieza → su palabra →
  palabra vieja → **el mismo entregable que la pieza prometía** (así lo ya publicado responde con su recurso sin listar a mano las 276
  palabras) → si nada coincide, asesor de su marca (lo de siempre). `problemasDe` no deja aprobar sin marca, producto, privado, pregunta ni
  entregable (si promete algo), ni con una palabra o palabra vieja que choque con otra.
- **Respuesta a comentarios** (`api/meta/palabra-clave`): con recurso aprobado mandan su respuesta, su privado y su entregable (misma palabra,
  misma respuesta). En la página de 321, con el agente de redes y preguntas, **el enlace no va en el primer privado**: lo entrega el agente
  después de las preguntas. En las otras páginas el enlace va junto a la pregunta. El lead queda con la etiqueta `recurso:PALABRA`.
- **Agente de redes** (`setter-redes-servidor.ts`): con `recurso:` en el lead recibe el bloque «RECURSO QUE PIDIÓ / PREGUNTAS / ENTREGA» y ese
  enlace pasa el filtro de enlaces permitidos.
- **Fábricas** (`lib/marketing/fabrica.ts`, y por `fichasDeMarca`, producción continua y noticias, también clipping y yapping): toda pieza de
  fábrica lleva `palabras_permitidas` = las aprobadas de su marca, o solo la del recurso elegido (`parametros.recurso_id`, selector nuevo
  «Recurso y palabra clave» en Animaciones y Carruseles). Sin catálogo aprobado quedan las palabras de la ficha de marca (lo de antes). Al
  publicar, una pieza cuya palabra tiene recurso ya no exige elegir el entregable a mano.
- **Motor** (postpro-321 `fb1d827`, solo `_frescos` en `motor/estudio_local.py`; avisado a clipping-yapping y estudio-sin-claude): la PC
  vuelve a leer las palabras aprobadas al hacer la pieza; la revisión que ya existía (`revision._permitidas`) rechaza cualquier otra.
  **Estudio reiniciado** el 19-nov 19:16:47 (Quito) por «estudio-sin-claude» con `a11b432` (incluye `fb1d827`). 4 casos probados.
- **Contador** (`contador-palabras.ts`): la lista fija de 6 palabras queda de respaldo; con catálogo aprobado cuenta las suyas.
- **Pantalla** `/marketing/recursos` (menú Marketing): catálogo con resultado por recurso (piezas, comentarios, personas, con WhatsApp,
  reunión, pagado), editor, aprobar / volver a propuesta / archivar (solo administradores) y «Palabras viejas: a dónde responden». Lecturas
  (R1) y ayudas `recurso_*`. Sin la tabla, la pantalla dice que falta pegar la migración. Sin campana.
- **Pruebas:** `recursos.test.ts` (8). Simulación de solo lectura de la propuesta sobre los datos reales (cifras de arriba). **No verificado en
  pantalla con datos**: la tabla no existe hasta que Byron pegue el SQL.

**Propuesta inicial (estado «propuesta»; Byron decide en la pantalla)**

| Palabra | Entrega | Marca | Producto final | Palabras viejas |
|---|---|---|---|---|
| SISTEMA | Diagnóstico del área comercial (`/byroncujano/regalo-diagnostico`) | AiUDA y Byron | CRM IA · Básico (falta la fila «Sistema de Gestión IA $3.500 + $150») | IAGENTE, DIAGNOSTICO, SINEXCEL |
| PROMPTING | Taller de Prompting ($65) | AiUDA | El mismo taller | TECLADO, DATOS |
| CASA | Ebook de contenedores | 321 y Byron | Reserva de cargotectura ($600) | CONTENEDOR |
| SUITE | Videollamada de 20 min | 321 | Cargotectura de lujo · Suite 60 | GLAMPING, AIRBNB |
| TERRENO | Videollamada de 20 min | 321 | Desarrollo integral de proyectos | LOTE, PREDIO, APORTE |
| PROYECTO | Guion de llamada (`regalo-llamada`) | Byron | Desarrollo integral de proyectos | PREVENTA |
| GUIA | Ebook «Tu negocio con IA en 7 días»: **no existe, no se puede aprobar** | AiUDA | CRM IA · Básico | — |
| INVERSIONISTAS, MERCADO, CREDITO, LANZAMIENTO, ANTEPROYECTO, OBRA, ENTREGA | Los regalos de la página de Byron | Byron | Su fila del catálogo | SOCIO, PLANO |
| ASISTENTE, FICHAS, MADRUGADA, CLIENTES | Los 4 cursos gratis publicados de Academy | AiUDA | iAgente WhatsApp, Marketing con IA, CRM IA · Básico | AGENTE, VITRINA, PRODUCTO, DETALLE, 2AM |

Dudas para Byron: ¿18 palabras o menos? (se archivan las que no quiera) · PROYECTO: ¿lo atiende 321? · SISTEMA: ¿se crea la fila de $3.500 + $150?

**Qué regalos existen de verdad y cuáles faltan, por marca** (para cerrar cada embudo)
- **321.** Existe: el ebook «Construye tu casa con contenedores en Ecuador» (listo, con PDF; sin regalos extra; falta subirlo a Hotmart), la
  calculadora de cargotectura (arma el proyecto y reserva $600) y la videollamada de 20 min. **Falta:** un regalo para SUITE (no hay guía de
  suites, glamping o Airbnb en contenedor: hoy SUITE es solo reunión) y otro para TERRENO (no hay guía para aportantes); el ebook de $9
  «Desarrollo inmobiliario para novatos» está en redacción. 216 piezas de 321 no entregan nada más que conversación.
- **Byron.** Existen 11 regalos propios en su página (mini apps con registro): kit de IA inmobiliaria, diagnóstico, 12 mensajes de WhatsApp,
  guion para inversionistas, 20 prompts de mercado, anteproyecto, lanzamiento, guion de llamada, arranque de obra, crédito puente y entrega.
  **Falta:** decidir cuáles se quedan (9 están en la propuesta; kit y 12 mensajes quedan libres) y a dónde va PROYECTO. No tiene ebook propio.
- **AiUDA.** Existe: Taller de Prompting ($65), 4 cursos gratis publicados y el diagnóstico (en la página de Byron). **Falta:** la guía «Tu
  negocio con IA en 7 días» (GUIA: ni borrador), «Haz millones con IA en Ecuador» está en esquema y falta la fila del Sistema de Gestión IA en
  el catálogo. La Biblioteca no tiene ningún archivo con la etiqueta `entregable`.

**Pendiente:** Byron pega SQL 114 y aprueba; con la tabla creada, verificar la
pantalla con datos reales y un comentario de prueba (`probar: true`) contra una pieza con recurso.
## §0.54 · 2026-11-19 — Byron decide cuentas de cada referente, configura sus estilos y da de alta marcas sin código (LEER si tocas Referencias, Estilos, marcas o la producción continua)

Respuesta a dirección general (encargo del 19-nov: «Los estilos los voy a seleccionar desde mi sistema… panel de configuración del prompt…
Trading sí se incluye… preparémonos para ir agregando cuentas fácilmente sin necesitar pedírtelo por aquí»). Sin migración: todo vive en `contenido`.
- **1 · Tarjeta y ficha del referente** (Marketing → Biblioteca → Referencias): cada tarjeta tiene los botones de las cuentas (salen de las fichas de
  marca con Instagram e identidad: hoy 321, AiUDA y Byron; La Chochería no, es solo respuestas). Un toque guarda. La ficha tiene «Tu decisión
  sobre esta referencia»: cuentas, tipo de contenido (Venta, Educación, Noticias, Caso real, Demostración, Humor + los que Byron escriba, que
  quedan como opción) y «lo mismo para todas las de @creador». Filtro: Todas · Sin decidir · por cuenta. Se guarda en `contenido.destino`
  (`lib/marketing/destino-referencia.ts`, acción `destino_referencia`).
  - **Manda en la fábrica:** `siguienteGuardado` usa lo decidido (elegida para la cuenta → sirve aunque su tema sea ajeno; para otras → no); sin
    decidir, las reglas automáticas de siempre (`sirveA`). `prepararParaFabrica` rechaza una pieza que adjunte una referencia decidida para otra
    cuenta (los adjuntos ahora llevan `clave`, el id de la Biblioteca). Los tipos de contenido viajan en el adjunto («Haz la pieza de ese tipo»).
    La regla de marca (`aplicarMarca`, `puedeSalirPor`) sigue igual encima.
  - Probado con datos reales (`scripts/prueba-destino-referencias.mts`): la referencia que 321 tomaría, decidida solo para AiUDA, deja de
    tomarse para 321 y adjuntarla a una pieza de 321 da el error; restaurada al final.
- **2 · Panel de configuración del estilo** (`PanelEstilo.tsx`): «Crear estilo de reel/carrusel» (tarjeta y ficha) abre el panel en vez de
  pedir de una. Diez aspectos (forma o dibujo, gancho, ritmo, estructura, tono o voz, paleta, tipografía, personajes, música o sonido,
  duración; ritmo y sonido solo en reel), cada uno «tomarlo igual / adaptarlo / no tomarlo» con su explicación; con la referencia analizada,
  debajo de cada campo «Tu PC vio…». Más «Qué NO copiar», cuentas, tipo de contenido y notas libres largas; «Así lo recibe tu PC» muestra el texto.
  - Va por el mismo camino de siempre: `crear_estilo` → `contenido.indicaciones` (tope subido de 1.500 a 16.000) → `motor/estilos.py` y
    `carrusel.crear_estilo` lo ponen bajo «Lo que pidió Byron para este estilo», con la regla de fidelidad. Si elige cuentas, el ejemplo se hace
    con un tema de la primera (manda sobre «tema de 321» del encargo). Guarda también `configuracion`, `cuentas`, `referencia_id/nombre/cuenta`.
  - **Ficha del estilo** (Biblioteca → Estilos): sección «Configuración del estilo», editable (`configurar_estilo`). Las cuentas valen desde ya
    (la tarjeta dice «Solo en: …»); el kit cambia con «Rehacer el estilo». La producción continua no rota un estilo fuera de sus cuentas
    (turnos, prueba, plan y estilo del referente) y la fábrica lo rechaza.
- **3 · Marcas y cuentas sin código** (Biblioteca → Marca, `MarcasCuentas.tsx`, API `/api/marketing/marcas`, `lib/marketing/alta-marca.ts`):
  tarjetas de cada marca y «Nueva marca» con 5 bloques: quién es y qué vende (nombre, corto, qué es, qué vende, **línea de negocio libre**
  —las de hoy o una nueva como «trading» con su descripción—, WhatsApp, palabras propias, no puede nombrar, no ofrece), cómo habla en redes,
  sus cuentas (Instagram + página de Facebook elegidas de la lista en vivo de Meta, comprobadas al guardar, una cuenta = una marca; TikTok,
  YouTube y Facebook como enlaces), marca de agua (texto y logo) y qué publica y cuándo (pilares, público, turnos con estilos aprobados para
  esa cuenta, producción encendida). Lecturas de la pantalla en `lib/lecturas-marcas.ts`. Explica en español los pasos de Meta si la cuenta no
  aparece. **TikTok y YouTube:** el CRM no publica allí solo (no hay conexión); quedan como enlaces (YouTube sirve de fuente de clips).
  - Al editar una marca existente se conserva todo lo que el formulario no toca (radar, plan, personajes, `prueba` de los turnos,
    aprobación automática, respuestas en redes) y el nombre anterior va a `nombres_anteriores`.
  - `Linea` ya no es `'inmobiliaria' | 'ia'`: es la que diga la ficha. `reglasDe` manda `linea_texto` (de `identidad.lineas_desc`) y
    **postpro-321 `a11b432`** (`motor/agente.py`) la usa en «Marca de este reel/carrusel». Una marca de trading no recibe cursos ni ebooks
    (son de la línea IA), solo su WhatsApp.
  - **El estudio local carga `a11b432` en su próximo reinicio** (regla 7: lo hace la sesión del estudio; no urge: solo afecta a marcas nuevas).
- **Para Byron (trading):** Biblioteca → Marca → «Nueva marca», línea «trading»; conectar su Instagram después de vincularlo a su página en
  Meta (pasos en pantalla); luego turnos y estilos. No se creó ninguna marca de prueba en la base.
- Pruebas: `src/lib/marketing/destino-referencia.test.ts` (7). `tsc`, `vitest` (747), `next build` y CI de `main` en verde (f3ddbf1d).
- **Falta verlo en pantalla con la sesión de Byron:** el Chrome de Byron no tenía la sesión del CRM abierta y no se escriben sesiones ni contraseñas por él. La lógica se probó con datos reales por script.
- **Para dirección** (regla 12: Byron habla solo con dirección general; enviado a DIRECTOR EJECUTIVO el 22-nov):
  1. Que Byron abra con su sesión las tres pantallas y diga si van: Biblioteca → Referencias (botones de cuenta y filtro), «Crear estilo»
     (panel) y Biblioteca → Marca (tarjetas y «Nueva marca»). Si prefiere, que deje su sesión abierta en su Chrome y esta área las revisa.
  2. Referencias: las guardadas están «sin decidir»; mientras no decida, la fábrica las reparte sola como antes. Decide en cada tarjeta.
  3. Marca de trading: la crea Byron en «Nueva marca» (línea «trading»). Antes, en Meta: su Instagram profesional vinculado a su página de
     Facebook, y página e Instagram agregados al portafolio y asignados (pasos en la misma pantalla). Lo de Meta solo lo puede hacer él.
  4. Nada de esta área espera aprobación de estilos: esta sesión no tiene un tablero de estilos por aprobar.

## §0.57 · 2026-11-22 — Los 10 clips se PUBLICARON SOLOS en @aiuda.ia (error mío); corregido (LEER antes de tocar la aprobación automática)

- **Qué pasó:** la ficha de AiUDA tiene `produccion.aprobacion = 'automatica'` (Byron, 16-nov). `aprobarSolas` (publicador, cada hora)
  aprobó los 10 clips en cuanto quedaron por aprobar y, como heredaron la fecha del pedido (20-nov), salieron todos entre 02:46 y 03:27
  (Quito) del 22-nov en Instagram y Facebook de @aiuda.ia. **Sin aprobador.** La pantalla de Clipping prometía «nada se publica solo».
  El video es de un canal ajeno (ConquerAI).
- **Corregido (CRM `7559dbda`):** `aprobarSolas` excluye `origen` clip, largo y yapping, y esos pedidos llevan `aprobacion_manual` (pasa a
  cada pieza). La lista de Marketing → Clipping se caía (`toFixed` sobre un costo que los clips 2…N no tienen): arreglado.
- **Borrado (Byron: «Sí, bórralas», 22-nov):** Facebook, las 10 borradas por API con el token de la página de AiUDA. Instagram: la API no
  permite borrar («Unsupported delete request»), pero las 10 ya no estaban (la más reciente de @aiuda.ia es del 21-nov 22:07; los ids no
  existen: no se sabe si las quitó Byron en la app o Instagram). Los 10 clips quedaron `cancelado` en el CRM con el motivo y su evento.

## §0.56 · 2026-11-22 — Primer clipping real de Byron: 10 clips por aprobar (LEER si tocas el entorno del estudio o `motor/clipping.py`)

- Pedido del 20-nov: «Así usa la IA una ingeniera de SpaceX» (YouTube, canal **ConquerAI, no propio**; Byron marcó que tiene permiso),
  cuenta @aiuda.ia, 10 clips, SISTEMA. Falló dos veces por el **entorno del estudio**, no por el motor:
  1. `No module named 'yaml'`: PyYAML estaba solo en el site-packages del usuario de Windows y el estudio no lo ve → instalado en `.venv`
     con `python -s -m pip` y explícito en `requirements-estudio.txt` (postpro `c5ff592`). **Regla:** instalar en el estudio siempre con `-s`.
  2. `cv2 has no attribute CascadeClassifier`: OpenCV 5 sacó el detector Haar → `opencv-python 4.14` en `.venv`, fijado `<5`, y el reencuadre
     nunca tumba un clip (postpro `8a16cf8`). Reinicio mío el 22-nov 02:37 (Quito), en la pausa entre piezas (vigilante cada 5 s).
- **Resultado:** los 10 clips en `por_aprobar` (R-8BGV, R-DUSF, R-XKPP, R-8QCB, R-PG55, R-VC94, R-RZ8U, R-ZKVK, R-YY55, R-UD53), 20–56 s,
  9:16 con la cara centrada, subtítulos y marca @aiuda.ia; **US$ 0,0139** de IA (Gemini, 2 llamadas) y ~5 min en la PC.
- **Revisado cuadro a cuadro y corregido para los próximos** (postpro `eb6ec0f`, entra en el próximo reinicio del estudio): el cierre
  «Comenta SISTEMA» tapaba la cara (ahora va arriba), los hashtags salían dos veces y 2 ganchos eran de explicador («Cómo…») pese a la
  instrucción (ahora el código los reemplaza por lo que se dice). Los 10 de este pedido conservan esos tres defectos.
- **Honestidad:** los 10 dicen 10/10 criterios: la IA fue indulgente con los criterios que juzga (todos con cita literal verificada). El
  puntaje separa poco entre tramos de un mismo video bueno; se calibra con el semáforo cuando haya clips publicados.
- **Derechos:** el video es de un canal ajeno. Antes de publicar en @aiuda.ia, Byron debe tener el permiso por escrito (YouTube y Meta
  quitan monetización por contenido reutilizado de otros).

## §0.55 · 2026-11-19 — Viralidad en todo: herramienta, referencias, tarjetas, fichas y antes de crear (LEER antes de tocar el modelo o sus pantallas)

Orden de dirección general (Byron: «debe estar en todo»). Detalle y cifras: [`docs/50-clipping-y-yapping.md`](../50-clipping-y-yapping.md) §8.
- **Una función:** `lib/marketing/viralidad.ts` `analizar()` (predicción del modelo propio + criterios con cita y fuente + sugerencias + sin dato).
  Datos: `viralidad-datos.ts` (pedidos en `estudio_estado` `viral:*`). Vista común: `marketing/viralidad/AnalisisViral.tsx`.
- **Dónde:** menú Marketing → **Viralidad** (enlace IG/TikTok/YouTube o MP4 + gancho para predicción instantánea) · ficha de referencia (botón) ·
  tarjetas de Reels/Carruseles/Clipping/Yapping («Se espera: …») · ficha de pieza (análisis + «Medir el video») · antes de crear (Animaciones,
  Carruseles, Yapping). Cuánto confiar (error y orden contra la base, remuestreos) se ve en cada predicción.
- **Motor:** postpro `motor/viralidad.py`, capacidad `viralidad`, en el bucle del estudio antes del análisis automático de referencias.
- **Probado** con los guardados reales de @bencorde y @ericgorriz_ (9/9 y 8/8 criterios con cita, 37–58 s, US$ 0,0016), la herramienta en
  pantalla, las 29 tarjetas y la predicción temprana. 763 pruebas, tsc y build. Corregido: desalineación de columnas del modelo guardado.
- **Estudio reiniciado** por la sesión del estudio el 19-nov 20:10:08 (Quito) con `2ac104c`: capacidades reels, carruseles, clipping y viralidad.
- **Límites (sin dato):** texto en pantalla, música y tendencia del audio no se miden; el alcance, compartidos y guardados todavía no se predicen
  (no le ganan a la base con 287 piezas); un reel que la vía oficial de Meta no lista (colaboración o anuncio) hay que subirlo como MP4.

## §0.54 · 2026-11-19 — Clipping y Yapping con su propio ítem en Marketing (LEER si buscas dónde se piden)

Byron: «clipping debe tener su item dentro de marketing, yapping también. igual que animaciones y reels». Menú Marketing → **Clipping**
(`/marketing/clipping`) y **Yapping** (`/marketing/yapping`), debajo de Animaciones y Reels. Cada página tiene su formulario, el estado del
estudio y la lista de sus piezas con la misma tarjeta y ficha (`ReelsPanel` con `origenes`: `largo`+`clip` / `yapping`). Animaciones y Reels
volvió a ser solo reels de tema (sin las pestañas de modo) y enlaza a las dos. El teleprompter sigue en `/marketing/yapping/[id]`.

## §0.53 · 2026-11-19 — Yapping en el CRM y motor de clipping/yapping en postpro-321 (LEER si tocas Animaciones, el estudio o `motor/clipping.py`)

- **Yapping (aprobado por Byron):** Animaciones y Reels → «Hablar a cámara (yapping)» (`YappingPanel.tsx`, `lib/marketing/yapping.ts`). Tema o
  nota de voz (hasta 3 min, grabada en el navegador) → Gemini 3.1 Flash-Lite por API desde el servidor → situación, 3 ganchos, 3–5 puntos y
  cierre con la palabra de la ficha. Regla C en código: un punto o gancho con una cifra que Byron no dio se quita y se avisa. Pasa la
  anti-repetición (situaciones de la cuenta en 30 días). Se guarda en la Biblioteca (tipo prompt, etiqueta `yapping`). **Costo medido: US$ 0,0005** por armado.
- **Teleprompter:** `/marketing/yapping/[id]` (celular): letra y velocidad ajustables, espejo, toque para pausar. Probado en 375 px: avanza ~30 px/s.
- **«Ya lo grabé»:** el nombre del archivo en Drive `Material 321/Yapping` → fila `origen='yapping'`, `motor_imagen='yapping'`, `solo_local`, con
  su código de pieza y la marca de su cuenta. La PC la edita (abajo) y queda por aprobar.
- **postpro-321 `12a0c8f` (main):** `motor/clipping.py` (Whisper en la tarjeta gráfica, tramos propuestos y sí/no con cita literal verificada
  en código, criterios medidos, recorte 9:16 por cara con OpenCV, subtítulos ASS y «Comenta PALABRA»; el pedido pasa a ser el clip 1) y
  `motor/yapping.py` (corta silencios > 0,6 s y muletillas sueltas, subtitula, cierra con la palabra). `estudio_local` los toma **solo si la
  PC anuncia `capacidades: ["clipping"]`**, que aparece cuando el entorno del estudio tiene `faster-whisper`. Pruebas sin video:
  `python -m motor.clipping_prueba` (13 ✓); de punta a punta sin tocar la base: `python -m motor.clipping --probar <video> [n] [PALABRA]`.
- **Estudio reiniciado** el 19-nov 18:05:54 (Quito) por la sesión del estudio, con `12a0c8f` y las dependencias de clipping ya instaladas en su
  entorno: volvió 18:09 con `capacidades: ["reels","carruseles","clipping"]` (regla 7: un solo reinicio para los dos trabajos).
- **Prueba de punta a punta (19-nov, video SIMULADO de 72 s: voz sintética con muletillas y pausas sobre un video propio, sin publicar):**
  clipping → Whisper large-v3 en la tarjeta gráfica (19 s), 2 clips de 25 y 19 s con 9/9 y 10/10 criterios, todas las citas literales
  verificadas (una que la IA no citó textual quedó «no se pudo evaluar»), 49 s en total, **US$ 0,0024** de IA (Gemini 3.1 Flash-Lite);
  yapping → 70,9 s a 58,5 s, 11 pausas cortadas, «este» y «bueno» sueltos quitados, silencio mayor 0,24 s. Revisado cuadro a cuadro: 9:16,
  subtítulos con la palabra activa fuera de la zona de la interfaz, «Comenta SISTEMA» al final y marca de agua arriba.
  Arreglos que salieron de la prueba (postpro `307f8f4`): el audio va a Whisper ya decodificado (el PyAV del estudio no acepta
  `metadata_errors`), ffmpeg 9 usa `-/filter_complex`, Gemini fijo `gemini-3.1-flash-lite` (el «Flash más nuevo» daba 429), los clips también
  cortan silencios y muletillas y el gancho nunca es de explicador.
- **Segundo reinicio, mío** (regla 7, acordado con la sesión del estudio): 19-nov 18:40:40 (Quito) con estudio «listo» y 0 piezas generando,
  `git pull --ff-only` a `307f8f4` y cierre de `motor.estudio_local`; volvió 18:44 con la capacidad `clipping`.
- **Pendiente:** (1) ~~instalar y reiniciar~~ hecho; (2) ~~el modelo de Whisper~~ ya está en la PC; (3) **el video largo de Byron** en
  `Material 321/Clipping` para la prueba real (en Drive no hay ninguno largo hoy).
- En local, el `.env.local` del CRM no tenía `GOOGLE_AI_API_KEY` (producción sí la tiene): se copió solo al worktree para probar.

## §0.52 · 2026-11-19 — Modelo de viralidad propio: entrenado, validado y en la ficha (LEER antes de decidir con «Qué se espera de esta pieza»)

Pedido de Byron vía dirección general («un modelo nunca INVENTE números… me entregas una herramienta funcional real y útil, no una mentira»).
Detalle, método y tabla completa: [`docs/50-clipping-y-yapping.md`](../50-clipping-y-yapping.md) §7.
- **Qué hace:** aprende de `metricas_piezas` (284 piezas maduras, 1-oct a 16-nov) qué rasgos conocidos antes de publicar (cuenta, formato,
  estilo, cómo se hizo, hora, duración, gancho, palabra clave, criterios de clip) acompañan a los resultados, contra la mediana previa de su
  cuenta y formato. Pesos aprendidos (ridge), validación semana a semana contra la mediana del estilo en su cuenta.
- **Resultado real hoy:** **alcance, compartidos y guardados: no se usan** (no le ganan a la base; la ficha lo dice y no da cifra).
  **Segundos vistos y tasa de salto de los reels: sí** (ordenan 0,47 y 0,38 contra −0,30 y −0,13 de la base, 100 % de 1.000 remuestreos). El
  rango que da acertó 52–67 % en la prueba (no 80 %): la ficha muestra ese acierto.
- **Simulación** con efectos conocidos: los encuentra y pasa la validación; sin efectos, no se declara útil. 8 pruebas.
- **Reentreno:** solo, cada lunes 13:30 UTC (`/api/cron/modelo-viral`), guarda en `estudio_estado.modelo_viral`. Primer entrenamiento guardado
  hoy con los datos reales. Revisar: `npx tsx scripts/modelo-viral-prueba.mts [--simular]` (solo lectura).
- **Dónde:** ficha de toda pieza por aprobar, en cola o programada (Reels, Carruseles, calendario): «Qué se espera de esta pieza».

## §0.51 · 2026-11-19 — Clipping, tramo 2 (CRM) cerrado; el motor (tramo 1) espera postpro-321 (LEER si tocas Animaciones, la cola o el motor de clipping)

Visto bueno de dirección general (mismo día) con 4 condiciones: Whisper local primero (Groq solo si Byron pone la llave), puntaje = criterios
cumplidos con cita y fuente, cada clip con la palabra de su destino y por aprobar, y CRM primero mientras postpro-321 no esté confiado.
- **Pantalla:** Marketing → Animaciones y Reels → «Clips de un video largo» (`ClipsVideoLargo.tsx`): enlace de YouTube o archivo en Drive
  `Material 321/Clipping`, cuenta, 1–10 clips, palabra de cierre **leída de la ficha de marca** (`produccion.palabras_clave`), y la
  confirmación de que el video es propio (queda quién y cuándo). Costo mostrado con su ayuda (`costo_clipping`).
- **API:** `contenido-ia` acciones `clipping_opciones` y `crear_clipping` (`lib/marketing/clipping.ts`). YouTube se verifica con su oEmbed
  público (título, canal; marca `canal_propio` si el canal está en los enlaces de la ficha: **hoy ninguna ficha tiene su canal de YouTube**).
  La fila lleva `solo_local` (la nube no la toma) y la PC solo toma `origen=='tema'`, así que **el pedido espera** hasta que el motor exista;
  el aviso al pedir lo dice. Un código `R-XXXX` reservado por clip. Sin migración.
- **Ficha:** bloque «Por qué se eligió este clip» (`CriteriosClip.tsx`): cada criterio ✓/✗/— con la cita, cómo se midió y su fuente; el
  puntaje lo cuenta el CRM (`puntajeClip`), el motor no escribe números. En la lista: «Video largo → N clips · PALABRA» y «Clip k de N · x de y criterios».
  El calendario no muestra pedidos ni clips sin programar.
- **Probado:** 13 pruebas nuevas (`clipping.test.ts`), 723 en total, tsc y build. En pantalla con usuario temporal en localhost: pedido real
  (Byron, SISTEMA, archivo de Drive) → fila correcta (solo_local, 5 códigos, 11 criterios, marca de agua @soybyroncujano, derechos) → tarjeta y
  ficha; con datos de clip de ejemplo, «3 de 4 criterios» y el bloque completo. Fila, eventos y usuario borrados.
- **Contrato para el motor (tramo 1):** `docs/50-clipping-y-yapping.md` §6. Lo que falta en postpro-321: anunciar `capacidades: ["clipping"]`
  en el latido, tomar `motor_imagen=='clipping'`, Whisper local con tiempos por palabra, criterios, render y convertir el pedido en el clip 1.
- **Pendiente de Byron (lo pide dirección general):** confiar `C:\dev\postpro-321` en Claude Desktop y el video largo de prueba. Opcional:
  agregar el enlace del canal de YouTube a cada ficha de marca para que el sistema reconozca sus videos como propios.

## §0.50 · 2026-11-19 — Clipping y yapping: investigación hecha, plan esperando visto bueno de dirección general (LEER antes de construir clips o yapping)

Encargo de dirección general (Byron, 19-nov). Investigación con fuentes y diseño completo en [`docs/50-clipping-y-yapping.md`](../50-clipping-y-yapping.md).
**No se ha construido nada.** Fase 3 empieza con el visto bueno de dirección general.

**Lo que dice la evidencia (resumen):** las tres plataformas juzgan cada clip solo, ante gente que no sigue la cuenta; pesan ver completo y
compartir; los primeros segundos deciden el abandono (las fuentes dan de 0,25 s a 6 s); vertical 9:16 con voz **y** subtítulos; ritmo
moderado. Ninguna da una duración ideal para lo orgánico (bajo 90 s no separa resultados según Buffer). Las herramientas comerciales
(OpusClip, Klap, Vizard…) no publican fórmula ni prueba de su «puntaje de viralidad»: por dentro es un modelo poniendo un número, lo que
choca con la regla C. Clips de videos **propios** son originales en las cuatro plataformas; ninguna aclara si varios clips del mismo largo
cuentan como repetitivos (sin dato: se mide a los 30 días).

**Plan (3 tramos, cada uno se sube y se prueba antes del siguiente):**
1. **Clipping, motor** (postpro-321, estudio local, sin Claude Code): video propio desde Drive `Material 321/Clipping` o enlace de un canal
   propio → transcripción con tiempos por palabra (Whisper local $0 → Groq $0,11/h → Deepgram/AssemblyAI; OpenAI es una opción más) →
   tramos de 15–90 s por cambio de tema y silencios → **puntaje = criterios cumplidos**: el modelo solo responde sí/no con la cita, el sistema
   cuenta, cada criterio con su fuente → corte 9:16 siguiendo la cara, audio saneado, subtítulos karaoke existentes, cierre de 2 s con la
   palabra clave en pantalla y en el caption → N clips en `por_aprobar`. Costo por video de 1 h: **$0,01–0,45** (menos de $0,05 con Whisper
   local y Gemini Flash-Lite).
2. **Clipping, CRM**: origen «Video largo» en el formulario de Animaciones; los clips se ven en Reels con su ficha (criterios, citas, fuente,
   palabra clave, código). Sin galería nueva. Probablemente sin migración (todo en `parametros`); si hace falta, con `nuevo-sql.mjs`.
3. **Yapping**: tema o nota de voz → puntos de conversación (no guion) con 3 ganchos, pasando la regla anti-repetición → teleprompter en el
   CRM para el celular → la toma va a Drive `Material 321/Yapping` → el mismo motor corta silencios y muletillas, subtitula y deja la pieza
   por aprobar.

**Lo que necesito para arrancar:** (a) visto bueno de dirección general; (b) que Byron confíe `C:\dev\postpro-321` en Claude Desktop (el
motor vive ahí); (c) un video largo propio de Byron para la prueba (enlace o archivo en Drive); (d) si se usa Groq, la llave `GROQ_API_KEY`
la pone Byron en `.env.local` del estudio (nunca pasa por la sesión). El estudio se reinicia solo entre trabajos (regla 7) y lo anoto aquí.

## §0.49 · 2026-11-19 — Privado de la palabra clave: sin encargo, sin WhatsApp, sin «te atiendo por aquí» (LEER si tocas el motor de reels/carruseles o `palabra-clave`)

- Caso: el reel EDIFICIO (R-SCZP) pedía comentar en el caption pero el agente del motor no dejó `salida/cta.json`; el CRM usó el privado por defecto, que pegaba el `tema` (encargo interno). Además 47 piezas desde el 12-nov traían en su privado «escríbenos aquí wa.me/…».
- CRM (`lib/palabra-clave.ts`, `api/meta/palabra-clave`): privado por defecto = «¡Hola! Gracias por comentar X. ¿Cómo te llamas y qué proyecto tienes en mente?»; `textoInterno` y, en la página de 321 con `redes_lead`, `mandaAWhatsapp` → va el de por defecto; el entregable WhatsApp de 321 no se pega. El setter tiene prohibido anunciar «te atiendo por aquí» (Byron: «solo debe atender y ya»).
- Motor (postpro `bedcdd3`): `revision.revisar_privado` (reels y carruseles) rechaza caption que pide comentar sin `cta.json` con palabra, privado y respuesta; en 321 rechaza privado/respuesta/caption que mandan a WhatsApp. Las instrucciones del encargo lo dicen. Academy no cambia.

## §0.48 · 2026-11-17 — Un reel para varias cuentas: «Subir también a» (LEER antes de tocar la publicación, `parametros.cuentas_extra` o la regla de marca)

Byron: «cuando configuro el reel para generarlo, poder seleccionar varias cuentas a las que subir el contenido, además de lo que ya puedo etiquetar de colaborador».
- **Cómo funciona:** la cuenta **principal** (la de siempre) da la marca al reel: su voz, su marca de agua y sus reglas. Las demás (`parametros.cuentas_extra`, hasta 5, ids de Instagram) reciben una **copia** cuando la principal sale. La copia es una publicación nueva en `publicaciones_programadas` (mismo video y texto, cuenta/página/marca de su destino, `parametros.copia_de` = la original, `pendiente` y para ahora): el publicador la sube en su próxima vuelta y **repite el control de marca** (`puedeSalirPor`, paso 6 de `docs/43-marcas.md`).
- **Regla de marca respetada:** antes de crear cada copia se aplica `puedeSalirPor`. Un reel con la marca de agua de 321, o que nombra algo que esa cuenta no puede nombrar (p. ej. «321» en AiUDA), **no se copia a esa cuenta**: se omite y queda el motivo en `parametros.copias` (la tarjeta del reel lo muestra) y en el historial (evento `copia`). Nunca se mueve un reel de una marca a otra.
- **Colaboradores:** siguen siendo del post de la cuenta principal (no se repiten en las copias). Conviven con las cuentas adicionales.
- **Dónde se elige:** formulario de Animaciones y Reels (selector «También subir a (n)» junto a la cuenta; si cambias la principal, se quita de las adicionales), y en la tarjeta de cada reel (acción `etiquetar` con `cuentas_extra`; si el reel ya salió, las copias se crean de una vez). Al publicar (`publicar`) se pueden mandar `cuentas_extra`; si no, se conservan las guardadas. El carrusel hermano hereda las mismas cuentas.
- **Código:** `lib/marketing/cuentas-extra.ts` (`limpiarCuentasExtra`, `planCopias`, `filaCopia`, `propagarACuentasExtra`, idempotente: no repite una copia que ya existe y una copia no genera copias); lo llama el publicador (`api/post-pro/schedule`, tras publicar y también si salió en una red aunque la otra falló) y `etiquetar`. Validación en `contenido-ia`: cada adicional debe tener su ficha de marca; sin cuenta principal no se aceptan adicionales. Ayuda: `cuentas_extra` en `glosario.ts`.
- **Pruebas:** `cuentas-extra.test.ts` (17), `contenido-ia/cuentas-extra.test.ts` (9), `contenido-ia/crear-cuentas-extra.test.ts` (4), `etiquetas-contenido.test.ts` (8). **Sin prueba:** la conexión dentro del publicador (necesita simular toda la API de Meta); se verificó por lectura del cambio (2 llamadas que nunca lanzan).
- **Límites:** las copias salen cuando sale la principal, no antes (el video tiene que existir y pasar el control); un reel «ads» aprobado de antemano también dispara sus copias. Cada copia es una publicación aparte con su propio resultado y métricas. No se publica en cuentas sin ficha de marca. Una copia comparte la palabra clave y el entregable del reel original (si esa cuenta no ofrece ese entregable, se omite). **No verificado en pantalla ni contra Meta real** (esta sesión no tiene login ni publica en redes).

## §0.47 · 2026-11-11 — El privado de 321 lo atiende completo el agente de redes (LEER si tocas respuestas en redes o el agente)

- Todo privado de 321 (IG y FB) lo atiende el setter de redes como el agente de WhatsApp: nace el lead en el primer mensaje, pide nombre
  y WhatsApp, califica con la sección 4 de `lib/agente-prompt.ts` (leída, no copiada), agenda la videollamada o despide, y deja la ficha
  completa. Detalle en [`43-respuestas-redes-multimarca.md`](../43-respuestas-redes-multimarca.md) §6f.
- Si cambias la sección 2 o 4 de `agente-prompt.ts`, cambia también lo que dice el agente de redes (es a propósito: un solo lugar).

## §0.47 · 2026-11-11 — Black Friday: archivos en Cloudflare R2 (LEER si generas o rehaces piezas de la campaña)

- Pedido de SERVIDORES 321 (Byron bajó Supabase Storage a lo gratis). Las 44 piezas pendientes de Black Friday (84 archivos) y los 8 creativos
  de anuncios de la Biblioteca apuntan ahora a R2, misma ruta (`${R2_PUBLIC_URL}/ai-generated-ads/<ruta>`). Antes de escribir se comprobó 200
  en cada archivo; respaldo de las filas en la PC (scratchpad de la sesión dueña). 0 quedan en Supabase.
- `scripts/redes/black-friday-2026/r2.py`: subida a R2 con firma S3 v4 (sin boto3). `generar.py` (`CRM.subir`), `medir.py` (resultados.md) y
  `apagar.py` (apagado.md) ya suben a R2. Probado: re-subida de un archivo existente con los mismos bytes y `medir.py` completo.
- El apagado del 28-nov corre `apagar.py` desde la carpeta que use la tarea programada: si es `C:\dev\crm-321`, necesita `main` al día.

## §0.46 · 2026-11-11 — Black Friday: la factibilidad ya no es bono (LEER antes de tocar la campaña)

- Byron (vía COMERCIAL 321): «quita factibilidad de cargotectura». Quedan 5 bonos: 20 min con el CEO, estudio de mercado básico, inspección
  preentrega con informe firmado, 3 meses de administración de Airbnb sin comisión y la suite publicada en las cuentas de 321.
- Corregido en `scripts/redes/black-friday-2026/` (`campana.json`, `generar.py`, `LEEME.md`) y rehechos con `--corregir-programadas` los 10
  carruseles pendientes del 12 al 24-nov y sus historias (hora y aprobación intactas). Verificado: 0 de 45 pendientes dicen «factibilidad».
- El 17-nov no se pudo rehacer porque su lámina usa `ayangue/04` (marcada para no usarse); no tiene piezas pendientes (carrusel cancelado).
- Lo ya publicado no se borra: quien reserve citándolo recibe la factibilidad igual (bf-web).

## §0.45 · 2026-11-07 (17:24) — Estudio local reiniciado con los referentes; R-V9RP resuelto

- `C:\dev\postpro-321` pasó de `f24170d` a `32056d2` (`merge --ff-only`) y el estudio se reinició entre trabajos (`estudio_local`
  estaba en `listo`): proceso nuevo 17:24. Ya usa «referencia local» y la línea «Referente: …» en los carruseles de la fábrica.
- Reel R-V9RP del 3-nov (clips de Hawkay) y el anuncio `bf-video`: Byron los dio por resueltos. La lámina de hoy («Tu glamping en la
  Amazonía» sobre La Aldea) queda como está.
- Historias con sticker de enlace: la API no lo pone. Se ven en Marketing IA → Contenido IA → Calendario (tipo «Historia»); para
  subirla a mano con el sticker se guarda la imagen y se **cancela** la pieza automática, si no sale dos veces.

## §0.44 · 2026-11-07 — Referentes: fotos de obras ajenas etiquetadas o no salen (LEER si creas o programas piezas con fotos de proyectos)

**2.ª vuelta (Byron, mismo día) — manda sobre lo de abajo:**
- En la foto ya no va «Referente · obra»: solo `referencia local`, pegado al borde inferior, 13 px, opacidad 0,38 (casi imperceptible;
  se lee con zoom). Los tres controles (generar.py, `revision_carrusel.py`, `lib/marketing/referentes.ts`) miden ese texto.
- La línea «Referente: obra (@cuenta). No es una obra de 321.» es la **última** del texto (después de los hashtags); el control lo exige.
- Calculadora `https://crm.321archlab.com/cargotectura#arma` (responde 200, la sección `#arma` existe): carruseles con la línea en el texto
  (no tocable: Instagram no hace enlaces en descripciones); el privado de la palabra clave la lleva tocable (`{calculadora}` del agente; CEO
  con la dirección fija); historias con «Calculadora: crm.321archlab.com/cargotectura» legible en la imagen. La API de historias no pone el
  sticker de enlace: **si Byron lo quiere tocable, lo agrega a mano en la app**.
- Rehechas con `generar.py --subir --corregir-programadas` (hora y aprobación intactas) las piezas pendientes de Black Friday, incluidas
  las 53 de la lista y C-U5KW de hoy 19:00; también los 6 anuncios de la Biblioteca (`--anuncios`, sin nada en Meta).

- Orden de Byron tras el reclamo de Hawkay Glamping: «que se etiquete a los proyectos referentes como tal, para que cumpla». Regla
  completa y archivos en `docs/42-fabrica-de-carruseles.md` → «Referentes». Registro único: `src/data/obras-fotos.json`.
- **Control nuevo en el publicador** (`api/post-pro/schedule`) y al aprobar/publicar (`api/contenido-ia`): pieza con foto de una obra
  ajena sin etiqueta visible, sin la línea «Referente: …» o sin `parametros.referentes` → `error` con el motivo. **Consecuencia:** las
  piezas ya programadas de Black Friday con fotos de Stellar Suite, Cabina Ayangue, La Aldea, Gas Plaza, el restaurante y la oficina de
  Riobamba (53 al 7-nov, lista en el informe de la sesión «referentes») **quedarán en error a su hora** si nadie las rehace. No se
  cancelaron ni regeneraron. Para rehacerlas con la etiqueta: `generar.py --subir --corregir-programadas [--dia …]` (conserva hora y aprobación).
- `generar.py` ya dibuja «Referente · obra» (esquina inferior), lo verifica en el navegador, agrega la línea al caption y guarda
  `parametros.referentes` (`[{obra, cuenta, etiqueta_visible}]`, lo que lee `esReferente` del agente de respuestas). Muestra local: `generar.py --dia 2026-11-19` (La Aldea).
- Fábrica de carruseles (postpro-321 `afc180d`): adjuntos referentes → etiqueta exigida por `revision_carrusel`. **El estudio local de la
  PC necesita `git pull` y reinicio** (entre trabajos, por la sesión que lo lleva) para tomar el cambio.
- Ya publicado sin etiqueta (no se tocó): el reel del 3-nov R-V9RP (videos de Stellar Suite, Hawkay y Cabina Ayangue) y las piezas de BF
  publicadas del 3 al 7-nov. Decide Byron.

## §0.43 · 2026-11-07 — Hawkay, referentes y modo sarcástico (LEER si creas piezas con fotos de obras ajenas o tocas respuestas en redes)

- Fotos de obras ajenas **solo etiquetadas como referente** (imagen + línea «Referente: …» en el texto + `parametros.referentes`). Sin
  eso, el agente de respuestas no puede defender la publicación y la acusación va a Byron.
- 14 piezas pendientes con fotos de Hawkay canceladas (2026-11-07); Hawkay fuera de todo. Detalle y modo sarcástico: doc 43 §6e.

## §0.42 · 2026-11-04 — Historias de Facebook (foto y video 9:16) desde el publicador (LEER si publicas historias)

- Antes una pieza `story` con plataforma Facebook se omitía en silencio. Ahora sale como **historia de la página** (`lib/historia-facebook.ts`):
  foto → `/photos` sin publicar + `/photo_stories`; video/animación MP4 → `/video_stories` (start → subida por `file_url`, con respaldo binario → espera `ready` → finish).
  Lo usan el publicador programado (`api/post-pro/schedule`) y la publicación inmediata (`api/post-pro/publish`). El camino de Instagram no cambió.
  El resultado queda como `{platform:'facebook', tipo:'story', post_id}`; los lectores de métricas ya ignoran `tipo:'story'`.
- Uso: crear la pieza con `tipo: story`, `plataformas: ['instagram','facebook']` (o solo una) y la foto/MP4 en `media_urls`. Cada red se reintenta por separado.
- Requisitos de Meta (doc page-stories-api): video 9:16 (1080×1920 ideal, mín. 540×960), 24–60 fps, H.264/AAC, **máx. 60 s**; foto ≤10 MB; la imagen/video no puede haberse usado en otra publicación.
  Si el video es de IA se puede mandar `parametros.generada_con_ia = true`.
- Validado el 4-nov SIN publicar (`node scripts/validar-historias-fb.mjs <ruta .env.local>`, solo lecturas): el token tiene `pages_manage_posts`, `pages_read_engagement`, `pages_show_list`;
  el usuario tiene la tarea `CREATE_CONTENT` en «321 Negocios Inmobiliario» y `/stories` responde. **No se publicó ninguna historia real**: la primera salida real aún no se ha probado
  (solo Byron la autoriza); si falla, el error exacto de Meta queda en `error_mensaje` de la pieza.
- `api/marketing-ia/estrategia`: las piezas nuevas del plan, historias incluidas, salen por Instagram y Facebook (orden de Byron, 4-nov). Las ya programadas no se tocan.
- **Prueba real hecha (4-nov, con el «dale» de Byron):** historia de foto publicada en la página «321 Negocios Inmobiliario» con la lámina del 4-nov «23 días» (de la pieza `1c846f46…`, que sigue pendiente solo para Instagram): `post_id 2193370728238390`, `photo_id 1501599725401225`. Funciona la foto.
- **Prueba real de video hecha (4-nov, «dale» de Byron; NO se borra):** animación MP4 9:16 de 8 s (1080×1920, H.264/AAC, hecha con ffmpeg a partir de la lámina «23 días», pieza `34ed16c0…`), alojada en `ai-generated-ads/pruebas/historia-video-bf-2026-11-04.mp4`. Salió como historia en **Instagram** (`media_id 18132208426816987`, cuenta 17841445688986577) y en **Facebook** (`post_id 1143574224804922`, video `2234580407098780`). Hallazgo: Meta no procesa el video hasta el `finish`; el estado tras subir es `upload_complete` (no `ready`). La librería esperaba `ready` y daba «tiempo agotado»: corregido. Quedó huérfano un video de historia sin publicar (`status` caducará solo) de la primera corrida.

## §0.41 · 2026-11-04 — Black Friday redes: nueva sesión dueña única (LEER antes de tocar la campaña)

- Desde hoy una sola sesión («Black Friday redes — dueña») modifica `scripts/redes/black-friday-2026/`, `src/data/black-friday-palabras.json` y las piezas
  de la campaña; las demás piden en la tabla «Solicitudes» de `docs/handoff/black-friday-redes.md`.
- Estado verificado con `medir.py` (4-nov 00:41): reel R-V9RP y R-ERMM publicados; 24 carruseles pendientes del 4 al 27-nov; 0 reservas pagadas, 0 leads por pieza salvo 1 en R-V9RP. Solicitudes: ninguna. Nada se regeneró.
- Pendiente de Byron: borrar a mano el reel mudo (https://www.instagram.com/reel/DfTfux9D4HC/). Apagado automático: 28-nov 00:00.

## §0.40 · 2026-11-03 (23:00) — BF arrancó: agente de comentarios encendido, ahorro «+ IVA» (LEER antes de tocar la campaña)

- bf-agente creó y encendió `oferta_agente` y `redes_lead` (mismo contenido de las SQL 101 y 102) y probó el camino completo con el reel
  con voz (R-V9RP); ver `docs/handoff/setter-redes-encendido-2026-11-03.md`. Los comentarios previos al encendido recibieron textos por defecto.
- El ahorro se dice sin IVA, igual que la web y el agente: «−10 % · ahorras $4.235 + IVA» (`{cahorro}`). Las 96 piezas pendientes, los
  anuncios y los privados se regeneraron con `--corregir-programadas` (horas y aprobación intactas); verificado: 0 textos viejos.
- Estado: 2 reels y 3 historias del 3-nov publicados; 24 carruseles y 72 historias pendientes hasta el 27-nov 20:30.

## §0.39 · 2026-11-03 (22:40) — Reel del 3-nov publicado, con voz (LEER si tocas el reel o la voz)

Byron: «el reel debe salir ya, hoy mismo» → el reel corregido salió mudo (https://www.instagram.com/reel/DfTfux9D4HC/). Luego «ponle
sonido, está mudo» · «ponle voz de OpenAI» (la voz Gemini estaba agotada hasta las 08:10 UTC). Instagram no deja cambiar el audio de un
reel publicado, así que se publicó otro con voz OpenAI (`ash`, motor `estudio_audio._openai_wav`, una frase por tramo, saneada) y la
música por código del motor (chill, bajo), −14,6 LUFS, cuadro final alargado 2,3 s para no acelerar la voz:
https://www.instagram.com/reel/DfTg32hAR9j/ (fila `af053751…`, `bf_clave 2026-11-03-reel-con-voz`, código R-V9RP).
**Pendiente de Byron:** borrar o archivar a mano el reel mudo (la API no lo permite). Las piezas programadas siguen igual.

## §0.38 · 2026-11-03 (22:30) — Black Friday: oferta nueva «hasta 10 %» en las 100 piezas (LEER antes de tocar la campaña)

Byron cambió la oferta (vía COMERCIAL 321): 10 % de descuento en módulos de 60 m² o más y 5 % en los de 30 m², sobre el precio del
catálogo con el flete incluido. Fuera «Ahorras $600» y «$600 vale $1.200»: la reserva de $600 solo asegura el precio y se descuenta
completa del total. A las 22:15 se frenaron el reel y las historias de hoy (volvieron a por aprobar; nada salió con el texto viejo).
- `generar.py`: `Datos.descuento()` / `precio_bf()` (regla en `campana.json → oferta.descuento_pct`); `{cprecio}` = precio final con
  descuento y `{cahorro}` = «−10 % · ahorras $X», que en láminas e historias va como etiqueta latón sobre el título. Lámina y historia
  de oferta: «Hasta 10 % de descuento en Black Friday». `--corregir-programadas` actualiza también las pendientes sin cambiar hora ni aprobación.
- Reprogramado: reel → 4-nov 22:15 (no llegó a las 22:15 de hoy); historias del 3-nov → 22:40, 22:45 y 22:50; el resto en su hora.
  Las 100 en `pendiente`, verificadas sin textos viejos. Los 6 anuncios corregidos en la Biblioteca (sin crear en Meta).
- Los privados llevan el precio final y el ahorro de cada módulo, calculados del catálogo al generar (bf-agente sugiere no poner cifras
  fijas; se mantuvieron porque la promesa de la pieza es «te envío el precio»). bf-web agrega `promo.descuentos` en `/api/publico/reserva`:
  cuando esté, conviene leer los porcentajes de ahí en vez de `campana.json`.

## §0.37 · 2026-11-03 (noche, final) — Black Friday PROGRAMADO (LEER antes de tocar cualquier pieza de la campaña)

Byron revisó la 4.ª versión y dijo «listo, esas deben programarse… a partir de aquí genero contenido con mi sistema». Las **100 piezas
están en estado `pendiente`** (aprobadas a nombre de Byron, evento «aprobada» en `publicaciones_eventos`): el reel del 3-nov sale a las
22:15, sus 3 historias a las 22:20/22:25/22:30, y del 4 al 27-nov un carrusel a las 19:00 y 3 historias a las 08:30, 13:00 y 20:30. La
última sale el 27-nov 20:30. `generar.py --subir` ya **no las toca** (solo actualiza filas por aprobar). Los 6 anuncios siguen en la
Biblioteca: no se creó nada en Meta.
- **Cambios de la 4.ª vuelta (Byron):** «Ahorras $600: reservas con $600 y al firmar te descontamos $1.200 del precio de tu proyecto» (el
  texto aprobado de la reserva dice que los $600 se descuentan completos del proyecto); precios finales + IVA con el flete dentro
  (`Datos.precio_final`: Costa y Amazonía suman $1.200 por contenedor); siempre «27 de noviembre»; nada de «ves tu casa por videollamada».
- **Control de fotos:** `scripts/redes/black-friday-2026/fotos.json` (74 fotos, 62 en uso; `usar` y `foco` para que no se corten
  cabezas). El generador elige las fotos del cierre y de las historias entre las menos usadas del segmento; la del ángulo, de la misma obra
  que la portada. `generar.py --fotos` escribe qué foto va en qué pieza. Ninguna sale más de 5 veces en 192 posiciones.
- **Para que funcione «Comenta X»:** el agente de comentarios lee `parametros` de cada pieza; su interruptor «redes_lead» (SQL 102,
  sesión bf-agente) estaba apagado y lo enciende Byron. Apagado del 28-nov 00:00: tarea programada (`apagar.py`).

## §0.36 · 2026-11-03 (noche, 3.ª vuelta) — Black Friday: el éxito es la reserva pagada (LEER si mides la campaña o configuras Meta)

Byron (vía COMERCIAL 321): «solo la reserva o compra es evento exitoso, chat a wtpp no». Además: sin informe del predio en los bonos;
las tandas son internas (solo «Cupos limitados», nunca un número ni «tanda»); firma «CBR. Byron Cujano, empresario, constructor y CEO
de 321 Soluciones Inmobiliarias». Aplicado a todo (nada se publicó).
- **Medición:** `scripts/redes/black-friday-2026/medir.py` → reservas pagadas por pieza, palabra y anuncio (cobro pagado → lead →
  `pieza_codigo` / `anuncio_id`); informe en Storage `campanas/black-friday-2026/resultados.md`. Las historias no llevan código.
- **Meta:** ya se manda `Purchase` por Conversions API al confirmarse un cobro (`action_source: website`). La cuenta Le Paysage puede usar
  el píxel «321 Constructora Inmobiliaria» (698958766431367): 0 compras en 30 días. Para atribuir compras a anuncios de WhatsApp falta
  guardar `ctwa_clid` en el lead y mandar la compra como `business_messaging` (no es de esta sesión). Regla de Meta: ~50 eventos por
  semana para salir de aprendizaje; con $5/día no se llega. Opciones A/B/C y fuentes: `MEDICION.md`. Configuración dejada en mensajes;
  la decisión es de Byron.
- **Acuerdo con bf-agente:** el lugar único de «Comenta X» es `parametros` de cada pieza (`palabra_clave`, `respuesta_comentario`,
  `mensaje_dm` que ya cumple la promesa con precios, enlace `wa.me/…?text=PALABRA` sin «Ref», `codigo_pieza`, `servicio: cargotectura`).

## §0.35 · 2026-11-03 (noche) — Black Friday: segmentos, «Comenta X», cupos por cliente y bonos nuevos (LEER antes de tocar la campaña)

Byron revisó: «no me gustan pero hay que probar». Cambios (vía COMERCIAL 321), aplicados a todo lo no publicado (todo):
- **Un segmento por pieza y por anuncio** (Costa/AIRBNB, Sierra/TERRENO, migrante/ECUADOR, Amazonía/GLAMPING, oficina o local/OFICINA,
  CEO, general/PRECIO): imagen, precio de catálogo y palabra de ese segmento. Investigación de Andromeda y Advantage+ con fuentes y
  tabla de segmentos: `scripts/redes/black-friday-2026/SEGMENTOS.md`. Anuncios: 6 creativos (5 segmentos + reel) en un conjunto amplio a $5/día.
- **«Comenta PALABRA y PROMESA»** en cada pieza (historias: «Responde PALABRA»). Palabras, promesas y entrega en un solo lugar
  compartido con `bf-agente`: `src/data/black-friday-palabras.json`. Cada pieza guarda `palabra_clave`, `segmento`, `promesa` y el DM.
- **Cupos:** un cupo es un cliente; «Cupos limitados» o «Quedan X cupos en esta tanda» con `promo.cupos_quedan`; nunca el total.
- **Bonos:** sin crédito acompañado; videollamada de 20 minutos gratis con Byron Cujano, CEO; se suman estudio de mercado y factibilidad.
  El estudio de mercado va **sin precio**: el catálogo tiene tres niveles ($1.500 / $3.500 / $7.500) y no está dicho cuál se regala.
- **Byron:** «Byron Cujano, empresario, constructor y CEO de 321 Soluciones Inmobiliarias»; nunca solo «constructor desde 2015».
- **Precios:** solo cuando el ángulo lo pide, de `/api/publico/precios → cargotectura` (lujo, por región, + IVA, + flete fuera de Quito).
- Los creativos viejos de la Biblioteca (`bf-precio`, `bf-reserva`) quedaron con la etiqueta `reemplazado` (no se borraron).

## §0.34 · 2026-11-03 — Black Friday de cargotectura: redes y anuncios (LEER si tocas la campaña, sus piezas o los cupos)

Oferta aprobada por Byron el 2026-11-03 (hasta el viernes 27-nov 23:59 de Ecuador; reserva $600 que vale $1.200 al firmar; 10 días;
precio 2026). **Cambios de Byron el mismo día (vía COMERCIAL 321), ya aplicados:** 8 cupos, uno por contenedor (30 m² = 1, 60 m² = 2),
sin segunda tanda: llenos = oferta agotada; bonos con su precio del Catálogo 321 (`{cat:CODIGO}` desde `/api/publico/precios`, sin
sumar un total): informe del predio, factibilidad, videollamada de 60 min con Byron, crédito acompañado si lo necesita, inspección
preentrega con informe firmado, 3 meses de administración de Airbnb sin comisión y su suite publicada en las cuentas de 321; nada
promete algo después del 27. Días de bonos: 8, 11, 12, 19 y 23. La página la hace la sesión `bf-web` y el WhatsApp `bf-agente`. Esta
sesión: contenido orgánico de 321 y creativos de Meta. **Nada se publicó: todo quedó por aprobar.** Si Byron no las quiere, las
rehace la sesión de redes: todo lo necesario está en `scripts/redes/black-friday-2026/LEEME.md`.

- **Apagado (Byron: «se borra, y nada de promos ni nada»):** sábado 28-nov 00:00. Ninguna pieza está programada después del 27.
  `apagar.py` (sin `--aplicar` solo lista) cancela lo no publicado, marca vencidos los creativos, pausa en Meta toda campaña activa
  con «Black Friday» en el nombre y deja la lista manual en Storage `campanas/black-friday-2026/apagado.md`. Tarea programada de la
  app de escritorio **«Apagar Black Friday de cargotectura»** (`apagar-black-friday-cargotectura`, una vez, 28-nov 00:00; corre si la
  app está abierta, si no al abrirla; puede pedir permiso al correr: conviene darle «Ejecutar ahora» antes para aprobar). A mano
  (Instagram no lo permite por API): archivar posts y reels, borrar las historias del 27 que siguen vivas 24 h, quitar destacada, desfijar.
- **Meta, configuración lista (no creada):** `campana.json → anuncios_config`: cuenta Le Paysage, mensajes a WhatsApp, un conjunto
  ABO a $5/día del 4 al 27 (máximo $120), Ecuador 25–65 con Advantage+, los 3 creativos juntos; la campaña se llama «Black Friday
  cargotectura 2026» para que el apagado la encuentre.

- **Todo sale de `scripts/redes/black-friday-2026/`:** `campana.json` (textos de cada día, ángulo y fotos) y `generar.py` (dibuja con
  Playwright + Chrome, marca de agua de `postpro-321/motor/marca_agua.py` por el borde sin tapar letras, sube a Storage y crea o
  actualiza las filas). Las cifras no están escritas: se llenan al generar desde `cargotectura-productos.json` (precio lujo sin IVA,
  Quito y valles), `cargotectura-costos.json` (tradicional de lujo $1.100/$1.168), `mercado-percentiles.json` (AirROI) y
  `GET /api/publico/reserva → promo.cupos_quedan`. Una fila aprobada o publicada nunca se toca. Correr con
  `C:\dev\postpro-321\.venv\Scripts\python.exe` (trae Playwright y Pillow).
- **En el sistema (filas `publicaciones_programadas`, `parametros.campana = black-friday-2026`, `bf_clave` = día y pieza):**
  - 3-nov: reel principal (HyperFrames, videos reales de Stellar Suite, Hawkay y Cabina Ayangue; fuente en `reel/index.html`) a las
    20:00 + 3 historias (19:30, 20:30, 21:30).
  - 4 al 27-nov: un carrusel diario de 5 láminas a las 19:00 (Marketing → Carruseles) + 3 historias diarias a las 08:30, 13:00 y
    20:30 (Marketing → Contenido → Por aprobar; tipo `story`, `origen = campana` para que no salgan en Reels). 26 y 27 = último aviso.
  - Ángulos rotando: renta que no llega (AirROI por ciudad), Carnaval 2027 (6–9 feb, solo terreno listo), precios 2027, cupos,
    obras reales, Byron en persona (constructor desde 2015, ACBR-B 280).
  - Palabra clave BLACK en todas; DM con `wa.me/593963970078?text=BLACK (Ref: C-…)` (código de pieza para la atribución).
- **Anuncios de Meta (cuenta Le Paysage, botón WhatsApp, mensaje «BLACK»):** 3 creativos en la Biblioteca (`estudio_biblioteca`,
  tipo archivo, etiquetas `anuncio`, `black-friday-2026`, `le-paysage`): el reel en video 9:16, «Lujo a menos de $700 por m²» y
  «Tu reserva de $600 vale $1.200» (4:5). **No se creó nada en Meta**; el presupuesto lo decide Byron y la cuenta predeterminada no
  se tocó.
- **Cupos:** mientras `bf-web` no publique `promo.cupos_quedan`, las piezas dicen el total («8 cupos de fabricación»).
  Cuando haya reservas pagadas, la víspera de cada pieza de cupos (9, 15, 21 y 25-nov) se vuelve a dibujar con
  `generar.py --subir --dia 2026-11-21` (solo cambia si sigue por aprobar).
- **Precisión del titular:** «menos de $700 por m²» es cierto en suites y casas de 60 m² o más, en Quito y los valles, sin IVA
  (fuera se suma el flete de $1.200 por contenedor; las de 30 m² están en $732–760/m²). Las piezas lo dicen así.
- **Pendiente de Byron:** (1) confirmar que las obras de la galería (Stellar Suite, Hawkay, Cabina Ayangue, La Aldea) se pueden
  presentar como obra real de cargotectura: las piezas nunca dicen «nuestra»; (2) el reel no tiene sonido (la API no pone música de
  Instagram): añadirle audio al publicar a mano o pedir voz; (3) las historias no llevan la cuenta regresiva interactiva de Instagram
  (la API no la permite): el número va dibujado y es el real de cada día; (4) dar su «dale» pieza por pieza o por semana.

## §0.33 · 2026-11-02 — Atribución pieza → lead (Fase 1 HECHA; LEER si mides qué contenido genera dinero o tocas leads, palabra clave o fábricas)

Byron: «dale todo». Plan: [`marketing-atribucion-plan.md`](marketing-atribucion-plan.md). Hecho en el código (sin cambiar al agente de WhatsApp ni n8n):
- **Código por pieza** (`lib/marketing/atribucion.ts`, con pruebas): R-4F7K reel · C-… carrusel · Q-… post. `prepararParaFabrica` lo guarda en `parametros.codigo_pieza` al crear la pieza (las piezas viejas no tienen; se ven como «sin código»).
- **Captura en el lead:** `upsertLeadByPhone` guarda la PRIMERA pieza (`pieza_codigo`, `pieza_via`, `pieza_at`) aparte de `anuncio_id`, con `guardarPieza` (falla en silencio si la migración no está: no se pierde el lead).
  Vías: `/api/webhook` `create_lead` extrae `(Ref: R-4F7K)` del primer mensaje; los formularios de cargotectura, landings, registro de la página personal y reserva leen `utm_content`.
- **Palabra clave:** el DM con WhatsApp / landing / curso / regalos lleva el código (WhatsApp: `(Ref: …)`; web: `utm_content`). Los archivos (ebook PDF) no se modifican. **Cambia el enlace que ve el cliente: se muestra a Byron antes de contar con ello.**
- **Migración `sql/100_atribucion_piezas.sql`: la pega Byron** (columnas del lead + índice por código). Sin ella la captura no guarda nada, pero nada se rompe.
- **Fase 2–3 HECHA (2026-11-03):** Marketing → Resultados tiene la sección «Qué piezas traen clientes» (`QuePiezasTraenClientes.tsx`, ruta `/api/marketing/atribucion`): leads, avanzaron, cotizados, ventas y dólares por pieza, marca, estilo y tipo (mínimo 10 leads por grupo para comparar). Cuentas en `lib/marketing/atribucion-resultados.ts`, lecturas en `lib/lecturas-atribucion.ts`, 4 términos nuevos en el glosario, y la ficha del lead muestra «Pieza de origen». Sin la migración 100 la sección avisa que falta activarla.
- **Falta:** lecturas de destino→conversión, costo por pieza y atención≠dinero (necesitan otro dato); enlace de biografía por pieza (opcional); pregunta de origen del agente (solo con aprobación).
- **A verificar con una conversación real de prueba:** que n8n entregue el `(Ref: …)` completo en el primer mensaje.
- Medible hoy por marca: ver el informe a Byron (321 y Byron Cujano por formularios/WhatsApp con código; AiUDA solo en lo que lleve código, sin ventas aún).

## §0.32 · 2026-11-02 — Publicidad en cualquier cuenta de Meta (LEER si tocas anuncios, Publicidad, Resultados o la foto diaria de Meta)

Byron: «no quiero quitar la cuenta 321 del CRM… en todo lugar donde corresponda poder elegir la cuenta en la que trabajar… lanzar campañas a
cualquier cuenta que tenga acceso». Esta sesión es la de **ads** (Meta primero; luego TikTok y YouTube).

- **`lib/meta-cuentas.ts`**: la lista sale de Meta (`me/adaccounts` con el token del CRM, 14 cuentas hoy), nada escrito en código. `META_AD_ACCOUNT_ID`
  sigue siendo la **predeterminada** (321 Arquitectura). `cuentaValida()` solo acepta cuentas a las que llega el token. `activosCuenta()` = páginas
  que la cuenta puede pautar (con su Instagram), cuentas de Instagram y píxeles. El token NO tiene `business_management`: no pedir `business{}`.
- **Cada campaña guarda su destino** en `campanas_meta.audiencia` (`cuenta`, `pagina_id`, `instagram_id`, `pixel_id`; sin migración). Conjuntos y
  anuncios salen de `destinoDeCampana(audiencia)`; las campañas viejas sin dato usan las variables de entorno, como antes.
- **UI**: `components/SelectorCuentaMeta.tsx` arriba de Marketing → Publicidad (cuenta, página, Instagram, píxel; se recuerda en el navegador; avisa si
  la cuenta tiene saldo pendiente). Manda sobre Administrador (`/api/adsboom/metricas?cuenta=`), Crear con IA y Campañas/manual. Ruta `/api/meta/cuentas`.
- **Lecturas automáticas** (catálogo de anuncios, foto diaria `meta_diario`, vigía, Resultados): leen las **cuentas en uso** = predeterminada + toda cuenta
  donde el CRM creó una campaña (`cuentasEnUso`). Resultados suma por mes/región/edad (el alcance sumado puede repetir personas). El agente
  (`anuncios_meta`) acepta `cuenta` por nombre o id.
- **Estado de cuentas (2026-11-02):** 321 Arquitectura, AiUDA, Artelocuencia, Eccentric y SIP MEDICAL con **saldo pendiente** (321 debe $18,03; sin
  entregar desde el 14-oct). Le Paysage Properties activa, sin campañas, puede pautar la página 321 Negocios Inmobiliario + @tresdosuno.inmo y @soybyroncujano.
- **Verificado:** tsc, next build, lista/validación/activos contra Meta real (cuenta ajena rechazada). **No verificado aún:** la pantalla con sesión
  (pide entrar al CRM) y crear la primera campaña real en Le Paysage (en pausa, con el «dale» de Byron).

## §0.32 · 2026-11-02 — Radar por cuenta, descubrimiento de cuentas y anuncios ganadores (LEER si tocas el Radar de referentes)

- **Por cuenta, sin mezclar** (Byron: «no quiero tener mezclada la información»): `/marketing/radar` tiene una pestaña por marca, sin «Todas».
  Pilares de cada marca en su ficha (`estudio_biblioteca` tipo marca → `contenido.radar.pilares`: `{id, nombre, palabras[], cruza[]}`),
  editables en pantalla; semilla en `scripts/radar-pilares.mts`. `cruza` marca la intersección 321↔Byron sin mezclar contenidos.
- **Descubrimiento** (`src/lib/radar-descubrir.ts`, SQL 096 `radar_candidatos`): la API oficial no da «cuentas similares», los hashtags no
  traen autor y oEmbed dejó de darlo (nov-2025). Las cuentas nuevas salen de las @menciones de los referentes de cada marca y de propuestas
  (web, anunciantes, a mano), se validan con Business Discovery (con biografía) y se puntúan: **viral comprobado** = ≥3× la mediana de su
  cuenta **y** ≥5.000 interacciones (`FUERTE_MIN` en `radar.ts`); sugerida solo si habla de sus pilares, publicó en 60 días y tiene ≥1
  comprobado. Lo descartado no vuelve. Meta limita ~200 consultas/hora por app (error #4): `validarCandidatos` se detiene y sigue al día siguiente.
- **Anuncios** (SQL 096 `radar_anuncios`): la Ad Library API de la app no tiene permiso y fuera de la UE no da anuncios comerciales; el
  conector oficial de Meta Ads (`ads_library_search`) sí. Ganador = activo ≥30 días o ≥5 versiones del anunciante; prometedor = 14 días o 3.
- **Automático:** el cron diario `/api/cron/radar` lee las cuentas y además cosecha menciones y valida 40 (`radar_descubrir`). La tarea
  programada de la app de escritorio «Radar: cuentas nuevas y anuncios ganadores» (06:30, `radar-explorar-cuentas-y-anuncios`) busca en la
  web y en la Biblioteca de anuncios por pilar con `scripts/radar-explorar-plan.mts` → `radar-proponer.mts` / `radar-anuncios-guardar.mts`.
  Corre solo con la app abierta (si estaba cerrada, corre al abrirla).

## §0.31 · 2026-11-02 — Voz solo Gemini con varias llaves, «ejemplo ilustrativo» prohibido por control, galerías y vista previa de estilos (LEER si tocas voz, revisión, Reels/Carruseles o estilos)

- **Voz:** solo Google Gemini (Byron: «prefiero gemini 100%»; OpenAI suena robótica y solo entra con `MOTOR_VOZ_RESPALDO=openai`). Llaves en
  orden `GOOGLE_AI_API_KEY`, `GOOGLE_AI_API_KEY_2` … `_5` (`motor/estudio_audio.py` `_claves_google`): cada modelo se prueba con todas antes de
  bajar al siguiente. Hoy dos llaves en plan gratis (~10 voces Flash/día cada una + 3.8). Una llave de proyecto con facturación prepago sin
  saldo responde 402 y pierde también la cuota gratis: Byron la cambió por otra en proyecto gratis. Agotada la voz, el estudio marca
  `CACHE/.voz_agotada` hasta las 08:10 UTC y los reels y estilos esperan en cola (no fallan). Clon de voz local (Chatterbox) en pausa.
- **«Ejemplo ilustrativo» / «caso tipo» / «hipotético» / «obra, maqueta o edificio simulado»:** prohibidos en pantalla, voz y texto. Control
  fijo en `motor/revision.py` (`avisos_que_cortan`, reels: HTML de la composición + voz + `salida/*.txt`) y `motor/revision_carrusel.py`.
  Las piezas viejas que lo tenían salieron igual por orden de Byron («lo importante es que en adelante ya no salgan»).
- **Cola del 2 al 13 de noviembre:** 57 piezas aprobadas y programadas el 2026-11-02 tras revisar video, marca de agua, cuenta y entregable.
- **Reels y Carruseles en galería** (`ReelsPanel.tsx`, `CarruselesPanel.tsx`): lo grande son el reel y su portada (o las láminas); debajo
  estado, cuenta y tema; el resto en «Detalles y publicar». Hasta 5 por fila. Byron: conforme.
- **Mini vista previa de estilos** (`components/VistaEstilo.tsx`): al pasar el mouse, la referencia que copia y cómo sale, en bucle y sin
  sonido (Biblioteca → Estilos, turnos de la producción continua); `MiniVistaEstilo` debajo del selector al crear reel o carrusel. La API
  `produccion_continua` manda `medios` por estilo.

## §0.30 · 2026-11-01 — Viralidad = puntos, voz natural, sonidos reales y análisis completo de referencias (LEER antes de tocar reels o estilos)

Byron: «las reglas de viralidad no deben ser reglas, deben ser puntos… las duraciones las que deban ser… las manos: olvídalo… duplicados
júntalos… no rehacemos reels: mandamos nuevos… nada de “ejemplo hipotético”… los sonidos son horribles… voces solo naturales… cortar
silencios y defectos antes del video… analizar qué es la referencia (drama, comedia, suspenso…), qué comunica a los ojos y al oído…
ningún estilo por aprobar sirve».

- **Viralidad** (`agente.REGLAS_VIRAL`): ahora «Puntos a tener en cuenta» (el ángulo de la industria es lo que más pesa). `revision.py` solo
  rechaza la ley del consumidor; lo demás queda en `detalle.a_considerar`. Duración: la que pida la historia (orientación = duración del original).
- **Sin rótulos** de «ejemplo ilustrativo/hipotético/supuesto» en reels ni carruseles (se quitó la exigencia en `revision_carrusel`).
- **Regla de las manos**: quitada (no se automatiza nada ahí).
- **Duplicados**: retirados `presentador-maestro-jose` y `interfaz-tutorial-oscura` (y sus carruseles); sus turnos pasaron a `presentador-elenco-321` y
  `editorial-con-interfaces` (`contenido.unido_a`).
- **Voz**: causa de lo robótico medida: la voz se aceleraba 1,35× (atempo) y Google gratis da **10 voces al día** por modelo; el resto caía a la de
  respaldo. Ahora: sin acelerar (`MOTOR_VOZ_VELOCIDAD=1.0`), una sola toma por guion, `herramientas dialogo` (dos voces en una llamada),
  `estudio_audio.sanear()` (ruido, chasquidos, silencios largos, volumen) ANTES de transcribir y armar el video. Orden de modelos:
  `gemini-2.5-pro-preview-tts → 2.5-flash → 3.8-flash-tts → OpenAI`. **Gemini 3.8 lee en voz alta la dirección de tono**: a ese solo se le manda el texto.
  Pendiente de Byron: activar facturación de Google AI o elegir otro proveedor (muestras enviadas).
- **Sonidos**: `motor/banco_sonidos.py` + `herramientas sonidos/sfx --archivo`. Banco en `C:\Users\Byron David\estudio-sonidos` (fuera del repo, `ESTUDIO_SONIDOS`):
  Kenney CC0 (303, de sus copias en GitHub). **Sonniss GDC 2026** (7,5 GB, royalty-free, sin atribución, prohibido entrenar IA) pide verificación humana:
  Byron lo baja en su navegador a `estudio-sonidos\sonniss-gdc2026` y se corre `python -m motor.banco_sonidos indexar`.
- **Crear estilos**: `motor/analisis_referencia.py` mide cortes, sonido (volumen, golpes, silencios) y voz; `REGLAS_CREAR §1` pide `ANALISIS.md` con
  qué es (género/emoción), ojos, oído, patrones de atención, de corte y de guion; el estilo conserva el género.
- Los 3 reels de prueba de voz se cancelaron. Los 3 estilos de serie se rehacen con el proceso nuevo (trabajador `--estilo`). Estudio reiniciado entre trabajos.

## §0.29 · 2026-11-01 — Cada estilo habla con su voz (LEER antes de tocar estilos, encargos de reels o la producción continua)

Byron: «cada estilo ha perdido su esencia… todos hablan igual, mismo tono, misma voz… es como si cada estilo fuera un influencer que contrato: le
digo qué quiero comunicar y para quién, y lo hace bajo su propio estilo, único… nunca le dije cómo hacerlo». También: «hay detalles que corregir,
como cuando se dan la mano», «en Biblioteca → Estilos no veo los botones… quiero acceder a la referencia y entender cómo se manipuló» y «Mis archivos, ¿para qué es?».

**Por qué sonaban igual (medido en los guiones reales de 14 estilos):** todos de 79 a 96 palabras (~30 s), todos cerrando «Comenta X y un asesor de 321 te ayuda /
te mando el curso», todos con la voz Kore. Causas: (1) el encargo de crear estilos pedía «solo el ritmo, la composición, la tipografía y las transiciones» de la
referencia y un ejemplo «de 321, ~30 s, Kore»; (2) `REGLAS_VIRAL` mandaba «sobre el guion» (65–95 palabras, un solo llamado al final con la fórmula); (3) la
producción continua metía el TONO y el CIERRE de la marca en el tema; (4) `elenco.json` traía muletillas regionales («¡Chuta, mijo!») puestas por una sesión anterior.
Las referencias reales duran 35–265 s, hablan a 2,2–3,5 palabras por segundo y cierran de 6 maneras distintas (pregunta A/B, remate que invierte la idea, «comenta X y te envío…», etc.).

**Qué cambió (postpro-321, commits 4c2a7aa y siguientes):**
- Cada kit trae `estilo/VOZ.md` (cómo habla el original, no qué dice), `estilo/voz.json` (voz TTS, duración, palabras/segundo, cierre, medidas calculadas) y
  `estilo/referencia/guion_original.txt`. Hechos para 11 estilos con referencia guardada; **diorama-nocturno e infografia-papel no guardaron su referencia** y
  **plantas-animadas** viene de reels sin voz (texto en pantalla): conservan su manera actual hasta que Byron suba la referencia.
- `agente.preparar`: el bloque «Voz del estilo» va primero en el ENCARGO y manda sobre la marca; la duración y la voz de narración salen del estilo
  (`voz.json`), `REGLAS_VIRAL_ESTILO` ya no fija 65–95 palabras ni la fórmula de cierre. Los ajustes de Byron (`contenido.voz.ajustes`: voz, tono, duración) ganan sobre el kit.
- `revision._viralidad`: el ritmo se mide contra el del original (±10 %) y se rechaza el cierre con la fórmula de la marca. `«Enumera pasos: sí»` en VOZ.md permite listas.
- Los carruseles heredan la voz de su estilo de reel (`carrusel._voz_del_estilo_reel`).
- CRM: `produccion-continua` y `noticias-contenido` ya no mandan TONO/CIERRE de la marca ni `duracion_s: 30`; solo tema, público, qué hace la marca y qué no puede decir.
- `elenco.json` (José, Dayana, Segundo): sin muletillas ni regionalismos forzados. REGLAS_ESTILO: regla de **contacto entre personajes** (las manos se encuentran,
  se verifica con un cuadro). **No está automatizado**: si vuelve a fallar, construir el solucionador de ángulos con `fk()` de `elenco.py`.
- Crear un estilo nuevo (`REGLAS_CREAR §0`) ya incluye transcribir la referencia y escribir su VOZ.md / voz.json.
- UI: **Biblioteca → Estilos** = ficha de cada estilo (`EstilosBiblioteca.tsx`): referencia original, ejemplo, cómo habla (original contra sus últimos reels), cómo se afinó,
  ajustes de voz, Aprobar / Retirar / Reactivar / Rehacer / Bajar el kit, y lecturas (`lecturas-estilos.ts`). **«Mis archivos» pasó a «Referencias»**: eran 57 reels
  guardados (51 de Instagram para sacar estilo y 6 originales de @arq.weber), con el botón «Crear estilo desde esta referencia».
- Acciones nuevas de `/api/marketing/estudio`: `retirar_estilo`, `reactivar_estilo`, `ajustar_voz_estilo`, `voz_estilos`.
- Pruebas de voz: 3 reels (palitos, plana-neon con la noticia del chulco, presentador-elenco) en `error_generacion` y hechos a mano con `--pieza`
  (el estudio principal sigue con código viejo hasta reiniciarlo entre trabajos). Quedan «por aprobar»; se comparan contra `voz.json` antes de rehacer lo demás.
- **Pendiente con Byron:** juntar los 2 presentadores (misma referencia) y retirar «Interfaz tutorial oscura» (misma referencia que «Editorial con interfaces»); rehacer las ~37 piezas por aprobar que tienen la voz vieja.

## §0.28 · 2026-11-01 — Estilos de mini serie desde los guardados de Byron (LEER si tocas estilos o series)

- Revisión de los 11 estilos de reel con cuadros de sus reels reales. **Duplicado:** «Presentador: Maestro José» = «Presentador: elenco 321»
  (mismos personajes y pizarra). **Muy parecidos:** «Interfaz tutorial oscura» (misma composición que «Editorial con interfaces», en oscuro)
  y «Interfaz nocturna con cursor». Propuesta a Byron: un solo «Presentador 321» y retirar «Tutorial oscura». **Espera su «dale»; no se tocó nada.**
- Guardados de @soybyroncujano leídos (138 más recientes) con su sesión en el navegador integrado (`/api/v1/feed/saved/posts/`).
- Byron aprobó 3 estilos de serie; filas `estudio_biblioteca` con tag `serie` y `contenido.serie: true`, referencia subida a
  `estudio/referencias/<id>.mp4`: `stickman-reloj-decision` (@cronicas_stickman), `serie-por-dias-datos-reales` (@faro.sobrevive),
  `pov-segunda-persona` (@lasiasdelinfinito; ejemplo para AiUDA). Las indicaciones piden `estilo/SERIE.md` (cómo continúa una parte a la
  anterior) y personajes propios reutilizables; sin terror ni muertes.
- Se crean en la PC con un trabajador extra (`python -m motor.estudio_local --estilo <id>`, uno tras otro) mientras el bucle sigue con la cola.
- Series hoy: «partes» 2–6 al encargar (`contenido-ia` → `parametros.serie`); cada parte recibe el guion de las anteriores (`agente._texto_serie`).
  ~~Falta: que la parte siguiente salga de lo que votó el público~~ → **hecho (2026-11-01):**
- **Series con votación** (`src/lib/marketing/series-votacion.ts`): al encargar una serie se marca «El público decide» (`crear_pieza` con
  `votacion: true`) y solo se crea la parte 1 (`parametros.serie.votacion`). Cada parte cierra con A o B y el agente escribe
  `salida/votacion.json` → `generacion.estudio.votacion` (motor/agente.py, commit 4176434 de postpro-321).
- Cada hora (`/api/post-pro/schedule`, minutos 0–9, después de responder con `after()`) `siguientesPartes` mira las partes publicadas hace ≥12 h,
  lee los comentarios de Instagram, cuenta (A/B, «la B», texto de la opción; un voto por persona si Instagram da el usuario) y encarga la
  parte siguiente con `serie.voto` (ganadora, conteo, motivo). Empate o sin votos: espera hasta 48 h y sigue la opción A. Sale 1 día después; a «Por aprobar».
- **Límite medido:** con el token actual Instagram **no devuelve el usuario** de los comentarios (3 comentarios reales leídos, `username` vacío),
  así que cada comentario cuenta como un voto (alguien podría votar dos veces). Si Meta da el usuario, el control por persona se activa solo.
- Probado: 10 pruebas (conteo, espera, empate, no repetir) y lectura real de comentarios de una publicación de 321. Aún no hubo una serie real publicada.
- Prueba/consulta: `npx tsx scripts/series-votacion.mts` (simula), `--buscar`, `--contar <media_id>`. La ficha de la pieza muestra «Lo que votó el público».

## §0.27 · 2026-10-31 — Noticias del día → reels y carruseles

Byron: «haz que las noticias sean contenido reel y carrusel, cada día refresca noticias y entrega 2 reels y 2 carruseles».
- `src/lib/marketing/noticias-contenido.ts` (`noticiasAContenido`): corre al final del cron de noticias (6:00 Quito, `/api/cron/noticias`)
  y con «Llenar ahora». Toma noticias de los últimos 3 días con relevancia ≥ 3 que ninguna pieza contó (`parametros.noticia.url`), agrupadas
  por enlace (la misma noticia se guarda cada día), primero las marcadas en Noticias, luego sector > inversión afuera > macro. Descarta
  desgracias (lluvias, muertes, violencia…). Una noticia = una pieza; al encargar marca `usada_en_contenido`.
- Config en la ficha de la marca: `produccion.noticias = {activa, reels, carruseles, horas_reel?, horas_carrusel?}` (por defecto reels 14:30/17:30,
  carruseles 11:00/15:30). Se edita en Contenido → Programaciones → Editar planificación. Activo en **321** (2 + 2). Solo marcas con línea inmobiliaria.
- Estilos: los de los turnos de la marca, aprobados, en rotación y sin repetir el del día si se puede. `herramienta: 'noticias'`, etiqueta orgánico, todo a «Por aprobar».
- Prueba: `npx tsx scripts/noticias-contenido.mts` (simula) · `--encargar` (crea). Refactor: `contextoMarca`, `parametrosBase`, `filaPieza` en produccion-continua.ts.

## §0.26 · 2026-10-31 — La planificación vive en Contenido (un solo lugar)

Byron: «no quiero tantas herramientas dispersas… debe embeberse en contenido… no tener herramientas duplicadas».
- **Contenido → Programaciones** arriba tiene la **Producción por cuenta** (`src/app/marketing-ia/ProduccionContinua.tsx`, movido desde
  Animaciones): cada cuenta con sus turnos y la semana a la vista, interruptor Activa, «Llenar ahora» y **Editar planificación**
  (hora, reel/carrusel, estilos del kit, línea por día si la marca tiene dos, días a llenar, pilares y público). Debajo, las programaciones a mano.
- `produccion_guardar` valida los turnos (hora, estilos del mismo kit, líneas de la ficha, sin repetidos, máx. 8); nada inválido se guarda.
- **Calendario y Por aprobar** tienen filtro por cuenta (de las fichas de marca; una pieza sin cuenta cuenta como la principal) y cada
  tarjeta muestra su cuenta y «Ads». La página se refresca sola cada minuto (20 s si hay piezas en producción).
- Animaciones ya no tiene el panel: deja un enlace a `/marketing/contenido?pestana=programaciones` (la página acepta `?pestana=`).
- Glosario: `pilares_cuenta`. No se vio en pantalla (sin sesión en producción); tsc, build y 130 pruebas en verde.

## §0.25 · 2026-10-31 — Marcas y líneas de negocio con control fijo (LEER ANTES de crear, mover o publicar cualquier pieza)

- **Modelo:** [`../43-marcas.md`](../43-marcas.md).
  - **321:** línea inmobiliaria; nunca cursos.
  - **AiUDA:** toda la IA, incluida iAcademy; la única que vende cursos.
  - **Byron:** dueño de las dos. Su núcleo es el desarrollo inmobiliario, más la consultoría de sistemas de IA; nunca ofrece cursos.
  - **WhatsApp:** Byron y AiUDA usan el mismo.
- **Dónde viven las reglas:** en la ficha de cada marca (`contenido.identidad`). En el CRM, `lib/marketing/marcas.ts` (`aplicarMarca`,
  `entregablesDeFicha`, `puedeSalirPor`). En el motor, `motor/marcas.py` (`revisar_carpeta`, dentro de la revisión de reels y de carruseles).
- **Dónde se aplican los controles:**
  - al crear (`prepararParaFabrica`);
  - al cambiar de cuenta (`etiquetar`);
  - en el publicador (`post-pro/schedule`);
  - en el encargo y la revisión de la PC.
- **Pruebas:** `src/lib/__tests__/marcas.test.ts`, con 9 pruebas.
- **Auditoría y corrección:**
  - De 71 piezas sin publicar, 4 carruseles de AiUDA estaban en la cuenta de 321 y se pasaron a @aiuda.ia.
  - 6 piezas de Byron prometían cursos y se mandaron a rehacer.
  - Se verificó con el encargo real (`c539b177`) que la sección «Marca de este reel» y los entregables sin cursos llegan a la PC.
- **El plan del mes** sale por la cuenta principal (321); Byron y AiUDA tienen su producción continua.

## §0.24 · 2026-10-31 — Producción continua en las tres cuentas (LEER si tocas la agenda, las fábricas o las marcas)

- **Qué es.** `lib/marketing/produccion-continua.ts` (`rellenarAgenda`) mantiene `dias` (7) de agenda llena en cada marca con
  `contenido.produccion.activa` en su ficha de la Biblioteca (tipo «marca»).
  - **Turnos:** cada turno es hora + reel/carrusel + estilos que rotan. Solo usa estilos aprobados y no repite estilo el mismo día en la cuenta.
  - **Tema:** lo elige el agente dentro de los pilares de la marca, sin repetir los temas ya hechos en la cuenta.
  - **Etiqueta y cuenta:** «organico» y la cuenta de la marca.
  - **WhatsApp:** el de la ficha de la marca (`conWhatsappDeMarca`).
  - **Llegada:** todo llega a «por aprobar».
- **Cuándo corre:** con el cron de Vercel `/api/cron/produccion-continua` (11:00 UTC = 6:00 Quito), con «Llenar ahora» en Animaciones
  (acción `rellenar_agenda`) y con el panel «Producción continua» (`ProduccionContinua.tsx`, acciones `produccion_continua` y
  `produccion_guardar`). Tope de 30 piezas en cola.
- **Turnos configurados (2026-10-31):**
  - **321 (@tresdosuno.inmo):** 12:00 reel en rotación (Maqueta, Por dentro, Diorama, Infografía, José, Elenco) · 20:00 Plantas · 08:00 carrusel.
  - **Byron (@soybyroncujano):** 19:00 reel (Editorial, Interfaz nocturna, Por dentro, Neón, Maqueta) · 09:00 carrusel.
  - **AiUDA (@aiuda.ia):** 18:00 reel (Interfaz tutorial, Elenco, Editorial, José, Interfaz nocturna, Neón) · 10:00 carrusel.
  - Los turnos de carrusel no se llenan hasta que Byron apruebe los estilos de carrusel (todos por aprobar).
- **Primera corrida (2026-10-31, 03:50):** 21 reels encargados del 31-oct al 6-nov. Se corrigió el orden de la cola de la PC: lo que llega junto
  se hace por fecha de publicación (postpro `d18a73c`). El estudio se reinició para tomarlo.
- **También:** CLIENTES y PROMPT (AiUDA) iban a salir por la cuenta de 321; se pasaron a @aiuda.ia.
- **Sin verificar:**
  1. El panel en pantalla (no hubo sesión en producción).
  2. La primera corrida del cron (mañana a las 6:00).

## §0.23 · 2026-10-30 — Carruseles: 11 estilos, colaboradores, personas etiquetadas y WhatsApp por marca (LEER si tocas carruseles o entregables)

- **11 estilos de carrusel**, uno por cada estilo de reel aprobado (`contenido.desde_estilo_reel`), todos «Listo para aprobar», revisados
  lámina por lámina, con su carrusel de ejemplo en la lista. Aprobar es el clic de Byron. Detalle y correcciones en [`42`](../42-fabrica-de-carruseles.md).
- **Revisión fija:** AiUDA y 321 no se mezclan en las láminas. No detecta texto encima de un dibujo: la revisión a ojo sigue siendo obligatoria.
- **Publicar carrusel:** colaboradores (`collaborators`) y personas etiquetadas por lámina tocando la imagen (`parametros.personas_etiquetadas`
  → `user_tags`). `parametros.etiquetas` es SOLO ads/orgánico (componente `EtiquetasContenido` de Reels, también en Carruseles).
- **WhatsApp por marca:** `lib/entregables.ts` suma `whatsapp:academy` (número de Academy → Configuración) y `entregablesDeMarca` deja a cada
  pieza solo el de su marca (prueba `__tests__/entregables-marca.test.ts`). Motor: `escribir_entregables` nombra ese id.
- **Sin verificar con datos reales:** ninguna publicación real todavía con alt_text, colaboradores, personas etiquetadas ni WhatsApp de Academy.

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

## §0.16 · 2026-10-28 — Guardados de Instagram como banco de referencias

- **Qué funciona (métricas reales de IG):** Plantas es lo mejor de la cuenta («Suite principal» 7.586 vistas · 212 guardados; «carrera al baño» 1.468 el primer día). Crédito y finanzas: < 300 vistas. Contenedores desde el precio: < 400.
- **Guardados leídos** desde el panel del navegador con la sesión de Byron (API interna `/api/v1/feed/saved/posts/`, con pausa; la API oficial no da guardados): @soybyroncujano 798 (IA, marketing, humor de obra) y @tresdosuno.inmo 710 completos (contenedores 356, arquitectura 176, obra 159, IA 38).
- **Biblioteca:** 43 motion graphics como `referencia-estilo` (+ categoría) en `estudio/referencias/estilo/` — **solo para sacar estilo, no se recrean**. 7 originales de obra como `original-obra` en `estudio/originales/obra/` con `contenido.estilo = presentador-maestro-jose`. «Recrear este reel» ahora sale en cualquier `original-*`.
- **Encargado (por aprobar al terminar):** 3 estilos nuevos desde referencias (3D isométrico de obra, Interfaz animada, Datos que cuentan); 5 reels «Obra explicada» con el Maestro José y el elenco (MURO, ZAPATA, ESCALERA, AISLANTE, LOSA) y 3 de Plantas (PARED = recreación arq.weber, LUZ, ESTUDIO). Fechas tentativas 1–8 nov; nada sale sin el «dale».
- Descartado a propósito: el original de la casa que colapsa (derrumbe real, no va con humor).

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

