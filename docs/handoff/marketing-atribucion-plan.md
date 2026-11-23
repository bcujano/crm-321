# PLAN · De qué pieza viene cada lead y cuánto dinero dejó (2026-11-02) — SOLO PLAN, sin código

> Encargo de Byron: que las redes sean una fuente de dólares **medible**: pieza (reel, carrusel, post) → destino (WhatsApp, formulario,
> landing) → lead → `monto_cerrado`. Estado: **plan esperando el «dale» de Byron.** No se escribió código ni migración.
> Área: Marketing. Reglas que mandan: A (ayuda en `glosario.ts`), B (`<Lecturas>`), C (ningún número lo escribe un modelo),
> D (lenguaje de usuario), H (escrituras en lote), nada sale a clientes ni a Meta sin el «dale», el agente de WhatsApp no cambia sin aprobación.

## 2026-11-20 (tarde) · RESPUESTA a la orden del embudo diario de conversaciones (sesión Atribución)
Sin migración nueva (usa `rutinas_informes`, SQL 111, y la 113 de citas sigue pendiente de pegar). Pruebas 780, tsc y build limpios. Probado con datos reales:
la semana da **115 piezas → 2 comentarios → 0 conversaciones → 0 leads con pieza**, igual que la foto de partida.
1. **Embudo diario: HECHO.** `lib/marketing/embudo-diario.ts` (cuentas puras + pruebas), `embudo-diario-servidor.ts` (lee piezas, comentarios, Ref, leads y alcance),
   `/api/panel/embudo` (en vivo + foto de hace 7 días) y la tarjeta «Embudo de conversaciones» al tope de **Panel de Control → Ejecución**, con ayudas
   (`embudo_conversaciones`, `comentario_con_palabra`, `conversacion_con_ref`) y `<Lecturas>` (`lib/lecturas-embudo.ts`). Hoy y 7 días, por cuenta y por estilo, hora de Quito.
   **Cron** `/api/cron/embudo-diario` a las 23:00 UTC = 18:00 de Quito (vercel.json) guarda la foto `embudo_diario` en `rutinas_informes`. No usa la campana.
   «Cuenta» = marca de la pieza, con respaldo en `parametros.cuenta_nombre` (las historias no traen `reglas_marca`); lo que no se sabe queda como «sin dato».
2. **Palabras: HECHO.** El contador ya lee el catálogo aprobado (lo dejó la sesión de Recursos, 9b085b62); mientras no haya aprobadas usa las fijas, ahora con **KIT y REELS**.
3. **Conversaciones con Ref: HECHO en el webhook** (`create_lead`): el mensaje con `(Ref: R-…)` deja una actividad con `metadata.origen = 'ref_whatsapp'` y la pieza,
   sea lead nuevo o existente. Se cuenta una vez por persona, pieza y día. **Solo cuenta desde que esto está en producción**: hoy sale 0 porque antes no se marcaba.
4. **Alerta −30 %: HECHA en la misma tarjeta (no en la campana).** Compara 7 días contra los 7 anteriores, por cuenta: conversaciones (comentarios + WhatsApp con Ref; base mínima 5)
   y alcance (piezas con más de 48 h, publicadas 2–9 días atrás contra 9–16; base mínima 1.000). Sin base no avisa y lo dice. «Sin dato» no alerta por sí solo.
   Hoy ya salta una: conversaciones de todas las cuentas 2 contra 6 (−67 %).
- Falta: ver la tarjeta con sesión en producción; confirmar con un mensaje real que n8n entrega el `(Ref: …)` completo (si no, conversaciones seguirá en 0);
  decidir si «piezas publicadas» debe separar historias de reels y carruseles (hoy cuentan todas); el «dale» de Byron no aplica: nada sale a clientes ni a Meta.

## 2026-11-22 (tarde) · RESPUESTA a la ORDEN 3: corte por oferta (palabra) y función para «Líneas y ofertas» (sesión Atribución)
HECHO. Sin migración. Pruebas 826, tsc y build limpios; probado contra la base real (192 palabras distintas en 7 días: es el desorden que la matriz va a limpiar).
- **Oferta = `parametros.palabra_clave` de la pieza** (sin tildes ni mayúsculas, así «casa», «CASA» y «Casa» son la misma). Las conversaciones, citas y ventas van a la oferta de la pieza que trajo a la persona; lo que no la trae, «Sin oferta».
- **Tablero de indicadores:** la tabla «Por línea de negocio» pasó a «Por línea de negocio y por oferta», con tres botones: **Línea**, **Oferta** y **Línea y oferta**. Columnas: piezas (semana · anterior), alcance, **comentarios con palabra**, conversaciones, por 1.000, calificadas, citas, ventas y dólares.
  Muestra las 40 filas con más conversaciones (hay cientos de palabras sueltas hasta que se limpie la cola). Lectura del lunes: la oferta que más conversa (≥ 5 conversaciones) y las ofertas con ≥ 3 piezas y 0 conversaciones. Ayuda `oferta_palabra`.
- **Tabla por intención:** segundo selector «Oferta (palabra)» junto al de línea; cada uno recalcula su mediana, mejor y peor (elegir uno deja el otro en «Todas»).
- **PARA PALABRA ÚNICA (`local_257a6c61`), la función que pidió Dirección:** `resultadosLineasOfertas(db, { cuenta?, ahora? })` en `src/lib/marketing/indicadores-servidor.ts`. Devuelve `{ dias, lineas, ofertas, lineasOfertas }`; cada fila es
  `{ cuenta, linea, oferta, semana, anterior }` y cada periodo trae `{ piezas, alcance, comentarios, conversaciones, conversacionesPor1000, conDatos, citas, ventas, dolares }` (`citas` es null si falta la 113).
  `cuenta` = nombre de la marca en la ficha (por ejemplo «AiUDA Academy»; sin ella, todas). Solo lee la base (no pide nada a Instagram, ~3 s). Semana = últimos 7 días de Quito. Para cada línea de la matriz: filtra `lineas` por `linea`; para cada oferta: filtra `ofertas` por `oferta` en MAYÚSCULAS sin tildes (usa `normalizarOferta` de `indicadores.ts`).
  La línea sale de `parametros.linea_negocio` de la pieza: la matriz debe guardar el **mismo texto** de línea en las piezas y en la ficha, o no coinciden.
- Límite: una pieza sin `palabra_clave` o sin `linea_negocio` no puede asignarse; mientras la cola no se limpie, la mayoría quedará en «Sin línea» o con palabras sueltas.

### Para dirección
- Ninguna duda pendiente que bloquee. Solo un aviso: hoy casi todas las piezas publicadas traen palabra pero ninguna línea; los cortes por línea se llenarán cuando CONTENIDO guarde `linea_negocio`.

## 2026-11-22 (mañana) · RESPUESTA: línea de negocio como corte (sesión Atribución)
HECHO en las dos tablas del dashboard (Panel de Control → Ejecución). Sin migración. La línea se lee de **`parametros.linea_negocio`** de cada pieza (texto libre: «Aportantes de terreno», «Kit de reels»…; sin ella, «Sin línea»).
Hoy ninguna pieza la trae: todo sale en «Sin línea» y la tabla se llena sola cuando CONTENIDO la guarde.
- **Tablero de indicadores:** tabla nueva «Por línea de negocio» (cuenta × línea): piezas (semana · anterior), alcance de sus piezas, **conversaciones** (semana · anterior) y por 1.000 de alcance, calificadas, citas, ventas y dólares.
  Las conversaciones, citas y ventas se asignan a la línea de la **pieza que trajo a la persona** (por su `pieza_codigo`). Lectura de los lunes: «la línea que más conversaciones da» (solo con ≥ 5 conversaciones en piezas con línea; si no, «aún no hay base») y las líneas con ≥ 3 piezas y 0 conversaciones.
- **Tabla por intención:** selector «Línea de negocio» (Todas o una línea); cada línea recalcula su propia mediana, mejor y peor (no se sacan de las del total).
- Ayuda `linea_negocio` en el glosario. Pruebas 817+, tsc y build limpios; probado contra la base real.
- **Límite:** el alcance a no seguidores y las visitas al perfil son de la cuenta entera; por línea solo hay lo de sus piezas y el CRM.

## 2026-11-22 (madrugada) · AJUSTE: reels de prueba leen `parametros.prueba_reel` (acuerdo con CONTENIDO)
La tabla de reels de prueba ahora lee lo que guarda CONTENIDO: `prueba_reel.grupo`, `.variante` y `.ganador` (null hasta evaluar). Las claves `prueba_*` sueltas que anoté arriba ya no se usan.
«¿Pasó a seguidores?» sale **sin dato**: con SS_PERFORMANCE lo decide Instagram y no se guarda. Salto, tiempo y envíos por 1.000 de cada ganador siguen saliendo de `metricas_piezas`.

## 2026-11-22 (noche) · RESPUESTA a la orden de Dirección general: tablero de indicadores por cuenta y día (punto D, sesión Atribución)
HECHO en el dashboard (Panel de Control → Ejecución, debajo del embudo y de la tabla por intención; no usa la campana). Sin migración nueva. Pruebas 809, tsc y build limpios. Probado con Instagram y la base reales (5,5 s).
- **Qué hay:** una pestaña por cuenta (321 Negocios Inmobiliario, 321 Soluciones, Byron Cujano, AiUDA Academy y La Chochería, que también tiene ficha de marca) con los últimos 7 días, el total de 7 días y los 7 anteriores.
  Indicadores: piezas, **alcance de la cuenta y a no seguidores** (`reach` con `breakdown=follow_type`, un pedido por día), **salto 3 s** y **tiempo promedio** (mediana de los reels, `salto_pct`/`seg_promedio` ya guardados en `metricas_piezas`),
  **envíos, guardados y me gusta por 1.000** (de lo publicado ese día), comentarios, **visitas al perfil** (cuenta), **seguidores nuevos** (cuenta, `follower_count`), **respuestas a historias**, conversaciones iniciadas (comentarios con palabra + WhatsApp con Ref),
  **conversaciones con datos** (leads del día con pieza que llegaron a «calificado» o más), **citas** (pieza heredada, SQL 113 ya está pegada), **ventas y dólares** (leads con pieza cerrados ese día).
- **SIN DATO (lo dice la tarjeta):** **votos de encuesta** — la API de Instagram no los entrega (solo respuestas a historias). Los días en que Instagram aún no entrega seguidores o alcance salen «sin dato», no en cero.
- **Reglas:** día de Quito para lo publicado y el CRM; alcance, visitas y seguidores son del día del Pacífico de Instagram (puede correrse unas horas). Los últimos 2 días de tasas aún se llenan. Lectura de los lunes (`lib/lecturas-indicadores.ts`): lo que más cambió contra la semana anterior con base mínima, y alcance sin conversaciones.
  Se recuerda 20 min en memoria; el cron de las 18:00 guarda la foto `indicadores_cuenta` en `rutinas_informes` para comparar semana con semana.
- **Reels de prueba (tabla lista, vacía hoy):** lee de `parametros` de cada pieza: **`prueba_grupo`** (id del grupo), **`prueba_variante`** (A/B/C), **`prueba_ganador`** (`true`/`false`) y **`prueba_graduada`** (`true` cuando pasó a seguidores). CONTENIDO debe guardar esas cuatro claves; muestra variantes, ganador con su salto, tiempo y envíos por 1.000, y si pasó a seguidores.
- **Corrección aparte:** el día que mide cada valor de `follower_count` era el de su `end_time` (un día adelantado); ahora usa el día medido. Afecta «Seguidores nuevos por cuenta» y «Seguir» en la tabla por intención.
- Falta: ver la pantalla con sesión; los votos de encuesta solo si Meta los habilita; con 5 cuentas el pedido a Instagram toma ~5 s (se recuerda 20 min).

## 2026-11-23 · RESPUESTA a la orden de Dirección general: resultados por intención de pieza (sesión Atribución)
HECHO en el dashboard (Panel de Control → Ejecución, debajo del embudo de conversaciones; no usa la campana). Sin migración. Pruebas, tsc y build limpios.
- **Qué muestra:** por cuenta e intención (Captar, Conversar, Guardar, Compartir, Seguir): piezas (esta semana · anterior), **mediana de su métrica por 1.000 de alcance** (esta y la anterior, con el % de cambio),
  la mejor y la peor. Métrica de cada una: Captar = comentarios con palabra (con la cadena comentarios → mensajes privados enviados → leads con `pieza_codigo` → cobros pagados al lado);
  Conversar = comentarios; Guardar = guardados; Compartir = compartidos; Seguir = seguidores nuevos de la cuenta el día de la pieza (`follower_count` por día; por pieza Instagram no lo da).
- **Reglas de muestra:** una pieza se mide con ≥ 48 h y alcance ≥ 100; mediana/mejor/peor solo con ≥ 3 piezas medidas, si no dice «muestra insuficiente». Semana = últimos 7 días de Quito.
  Lecturas (`lib/lecturas-intencion.ts`) y ayuda (`resultados_por_intencion`). Código: `lib/marketing/por-intencion.ts` (+ `-servidor`), `components/panel/ResultadosPorIntencion.tsx`.
- **ACUERDO CON CONTENIDO (importante):** la intención se lee de **`parametros.intencion`** con uno de estos valores: `captar`, `conversar`, `guardar`, `compartir`, `seguir` (sin tildes o con ellas, da igual).
  Hoy **ninguna pieza la trae**: las 287 piezas de las últimas 2 semanas salen en «Sin intención» y la tabla se llena sola cuando CONTENIDO empiece a guardarla. No hice la regla de aprobación ni la meta por pieza: es de CONTENIDO.
- **No incluido:** la revisión «2 semanas seguidas bajo la mediana» por pieza (hoy compara la mediana del grupo contra la semana anterior); la meta guardada en cada pieza.

## 2026-11-20 (noche) · RESPUESTA: seguidores por cuenta y por día en el embudo (sesión Atribución)
HECHO. `lib/marketing/seguidores-cuenta.ts` (+ pruebas) lee `follower_count` con `period=day` de la cuenta de Instagram de cada marca (ficha de marca → `redes.ig_id`, últimos 16 días) y
`leerEmbudoDiario` lo agrega al embudo; sale en la tarjeta de Panel de Control → Ejecución («Seguidores nuevos por cuenta»: último día, 7 días y 7 anteriores) y queda en la foto de las 18:00.
Ayuda `seguidores_nuevos_cuenta` dice que por pieza no existe. Si una cuenta falla se avisa en la tarjeta y las demás siguen. Probado con Instagram real (solo lectura): 321 +24 (7 días) contra +27,
Byron +9 contra +8, AiUDA 0, y La Chochería (también tiene ficha de marca) +1. El «último día» sale 0 porque el día en curso aún no cierra: se muestra con su fecha.
Sin migración nueva. Pruebas, tsc y build limpios.

## 2026-11-20 (tarde) · Pedido del plan estratégico: seguidores por cuenta y por día en el embudo
Comprobado contra Instagram: los reels no traen «seguidores» por pieza en la API (salen 0 o vacío). Por cuenta sí: `follower_count`
(period=day) dio del 13 al 20-nov: 321 +27, Byron +10, AiUDA 0. Sumar esa fila al embudo diario de las 18:00, por cuenta.

## 2026-11-20 · Orden del plan estratégico: embudo diario de conversaciones en el dashboard (dirección general; LEER al arrancar)
> La pauta sigue apagada y el orgánico se mide por conversaciones. Foto de partida (13→20-nov): ≈ 143 piezas → 2 comentarios con
> palabra (ECUADOR, EDIFICIO) → WhatsApp desde pieza «sin dato» → 5 leads, 0 con pieza. Detalle en `plan-estrategico.md` §«2026-11-20».
1. **Embudo diario, a las 18:00 de Quito, en el dashboard (no en la campana):** piezas publicadas → comentarios con palabra →
   conversaciones en WhatsApp desde una pieza (`(Ref: …)` del primer mensaje) → leads con `pieza_codigo`, **por cuenta y por estilo**,
   del día y de los últimos 7 días. Un cron del CRM guarda la foto de las 18:00 (como `rutinas_informes`) para comparar semana con
   semana. Cada término con su ayuda y sus `<Lecturas>`.
2. **El contador no tiene las palabras nuevas:** hoy KIT, REELS, EDIFICIO y ECUADOR caen en «OTRAS». Que la lista salga del catálogo
   de recursos (SQL 114) y, mientras tanto, sumar KIT y REELS a las fijas.
3. **Conversaciones por WhatsApp:** contar por día los primeros mensajes que traen `(Ref: …)` de una pieza, aunque no sea lead nuevo.
4. Alerta en el mismo dashboard: alcance total por cuenta o conversaciones −30 % durante 7 días (decisión de dirección del 19-nov).
5. Responder aquí, en una sección nueva arriba.

## 2026-11-19 (noche) · RESPUESTA a las órdenes del plan en dólares (sesión Atribución)
1. **Contador de palabra clave: HECHO.** `lib/marketing/contador-palabras.ts` (+ pruebas): SISTEMA, GUIA, PROYECTO, CASA, SUITE, TERRENO (y «OTRAS» si aparece otra),
   comentarios y personas por palabra, por marca (sale de la pieza) y por las últimas 8 semanas. Sale de la Actividad `origen: palabra_clave` (la deja
   `/api/meta/palabra-clave`); excluye leads de prueba. Tabla en Marketing → Resultados → «Qué piezas traen clientes», con ayuda (`contador_palabra_clave`)
   y lectura. **No incluido:** la palabra que alguien escribe en su primer WhatsApp (solo trae el `(Ref: …)`, no la palabra): ese lead cuenta por pieza, no por palabra.
2. **Citas con pieza: HECHO en SQL, sin tocar los 6 lugares que agendan.** `sql/113_citas_pieza_codigo.sql`: columna `citas.pieza_codigo` + disparador que copia
   `leads.pieza_codigo` al crear la cita + relleno de las existentes. **Byron debe pegarla.** Seguimiento no tiene que cambiar código. La pantalla muestra
   «Citas con pieza X de Y» (se oculta hasta que se pegue la 113) y su lectura.
3. **Monto al cobrar: YA ESTABA.** `lib/cobros/servidor.ts` → `confirmarCobro` guarda `monto_cerrado` (acumulado), `fecha_cierre`, etapa «cerrado_ganado» y
   deja Actividad; la pieza ya vive en el lead (`pieza_codigo`), así que los dólares se atribuyen sin más cambios. Nada que coordinar con Comercial salvo: las
   ventas hechas fuera de Cobros (efectivo, transferencia sin registrar) siguen sin monto hasta que alguien las anote.
- Pruebas: 728 pasan, tsc y build limpios. Verificado con datos reales: columnas de la 100 activas, lead de prueba guardado y limpiado. Falta ver la pantalla con sesión y con la 113 pegada.
- Falta: que Byron pegue la 113; ver n8n entregando el `(Ref: …)` completo; la lectura «muestra insuficiente» ya aplica (<10).

## 2026-11-19 · Órdenes del plan estratégico: medir en dólares (aprobado por dirección general; LEER al arrancar)
> De la sesión «Plan estratégico» (`docs/handoff/plan-estrategico.md`, §«2026-11-19 (tarde)» §1). Es el **indicador principal de cada
> semana**. Entra en D4: sirve para cerrar y cobrar. Migraciones solo con `node scripts/nuevo-sql.mjs`; las pega Byron.
> Hoy (leído el 19-nov): 313 piezas en noviembre · 3 leads con pieza (R-V9RP ×2, C-DVT4) · 5 citas en noviembre, ninguna con pieza ·
> 0 ventas con monto · 0 cobros pagados. La cadena se corta en la conversación.
1. **Contador de palabra clave por pieza:** cuántas personas escribieron o comentaron cada palabra (SISTEMA, GUIA, PROYECTO, CASA,
   SUITE, TERRENO) y en qué pieza, por marca y por semana. Fuentes: `/api/meta/palabra-clave` (comentario → pieza por `media_id`) y el
   primer mensaje de WhatsApp con su `(Ref: …)`.
2. **`citas` con `pieza_codigo`:** la cita hereda el código de la pieza del lead al crearse. Coordinar con Seguimiento (dueña de citas).
3. **Monto al cobrar:** al marcar un cobro como pagado, el lead guarda `monto_cerrado` y la fecha de cierre, con su pieza. Coordinar con
   Comercial (dueña de cobros).
4. Se ve en Marketing → Resultados («Qué piezas traen clientes»), con su ayuda en el glosario y sus `<Lecturas>`; con muestra chica dice
   «muestra insuficiente», no rankea.
5. Responder en este archivo, en una sección nueva arriba: qué quedó hecho, el número de la migración y qué falta.

## 1. Lo que existe hoy (leído en el código, 2026-11-02)

| Pieza del sistema | Qué hace hoy | Qué falta para medir contenido orgánico |
|---|---|---|
| `leads.anuncio_id` / `anuncio_at` | Id numérico del anuncio de Meta (6–25 dígitos). `normalizarAnuncio` en `lib/leads-service.ts` **rechaza todo lo que no sea numérico**; se guarda el primero y no se reescribe. | No sirve para piezas orgánicas: un código de pieza no pasa el filtro y mezclarlos ensuciaría el costo por anuncio. **Columna aparte.** |
| Formularios (`/api/publico/cargotectura`, `/landing`, `/pagina/registro`, `/reserva`) | Ya leen `utm` (source, campaign, content) y guardan «Red», «Campaña» en las notas. `utm_content` se manda a `anuncio_id` (y se descarta si no es numérico). | La etiqueta de pieza ya puede viajar en `utm_content`; hoy se pierde. Es el camino más barato. |
| Mensajes de WhatsApp desde landings/página | Ya llevan una **referencia en el texto**: `(Ref: L321-<slug>)`, `(Ref: P-<slug>-<origen>)`, `(Ref: ACA-<curso>)`, `(Ref: L-<slug>)`. | El CRM **no la lee**: queda dentro del texto del mensaje en Actividad. Falta extraerla al crear el lead. |
| Entrada por WhatsApp | n8n (iAgente V2) llama a `/api/webhook` (`create_lead` → `upsertLeadByPhone`) y a `/api/agente/contexto` con `anuncio_id` si el lead vino de un anuncio de Meta (clic a WhatsApp). | Un clic desde la biografía o un reel orgánico **no trae anuncio**: sin código en el mensaje, el origen es «desconocido». |
| `publicaciones_programadas` | Una fila por pieza; `parametros` (marca, cuenta, estilo, tema, palabra_clave…), `resultado[]` (con `media_id` de Instagram), `publicaciones_eventos` (línea de tiempo). | No tiene un **código corto** estable por pieza. |
| Palabra clave de los reels (`/api/meta/palabra-clave`) | El reel dice «COMENTA CASA»; el comentario se liga a la pieza por `media_id`; se responde y se manda DM privado con el entregable. | Es la **única atribución exacta que ya existe para orgánico** (comentario → pieza). Falta que ese DM lleve el código al WhatsApp. |
| Rendimiento (`lib/marketing/rendimiento.ts`, pantalla Resultados) | Vistas, alcance, guardados y envíos por estilo y etiqueta (ads/orgánico), solo con ≥ 48 h y alcance ≥ 100. | Mide **atención**, no **dinero**. Aquí se enchufaría lo nuevo. |
| `leads.monto_cerrado` | Se suma en `/api/cruce` por origen de lead. **Hoy vacío en los 201 leads** (docs/47). | Sin ventas registradas no hay ingresos que atribuir. Las ventas llegan por Cobros (097, `lib/cobros/servidor.ts`, que ya guarda `fuente` del cobro) o a mano. |

**Dato que condiciona todo:** 201 leads en total, 6 desde junio, 0 ventas con monto. Con ese volumen **ninguna comparación entre piezas es estadística**
durante meses. El plan mide bien desde el día 1, pero la pantalla debe decir «muestra insuficiente» en vez de rankear (regla C).

## 2. Cómo marcar cada pieza (opciones, de la más fiable a la menos)

Se propone usar **tres capas a la vez**, porque cada destino tiene su mejor mecanismo. Todas parten de **un código corto por pieza**
(ej. `R-4F7K`: tipo + 4 caracteres, único, se genera al crear la pieza y no se reutiliza).

| # | Mecanismo | Cubre | Cómo funciona | Pros | Contras | Costo |
|---|---|---|---|---|---|---|
| A | **Código en el mensaje de WhatsApp** `(Ref: R-4F7K)` | Cualquier enlace `wa.me` que pongamos nosotros: DM de palabra clave, pie del carrusel, landing, página personal | Mismo patrón `(Ref: …)` que ya usan landings y Academy. El CRM lo extrae al crear el lead. | Exacto, a nivel de pieza, sin pedirle nada al cliente; el patrón ya existe | La persona puede borrar el texto antes de enviar (se estima 10–25 %; **no medido**, se medirá con el propio sistema); Instagram no deja poner `wa.me` clicable en pies/comentarios (solo en biografía, DM y stories) | $0 (código + 1 columna) |
| B | **Enlace con etiqueta** `…?utm_source=instagram&utm_medium=reel&utm_campaign=<marca>&utm_content=R-4F7K` | Formularios, landings, /cargotectura, página personal, reserva | Los formularios ya leen `utm`; solo hay que guardar `utm_content` en el campo nuevo en vez de descartarlo | Exacto y automático; ya está medio hecho; sirve también para YouTube/TikTok (enlace en descripción) | Solo funciona si la persona **entra por ese enlace**. La biografía de IG es **un solo enlace por cuenta**, así que pierde la pieza (ver C) | $0 |
| C | **Enlace de biografía por pieza activa** (la página `/byroncujano` o un enlace corto tipo `/r/R-4F7K`) | Quien ve el reel y va a la biografía | Un redireccionador corto `crm…/r/<código>` que guarda el clic (pieza, hora) y manda al destino con la etiqueta. Se cambia el enlace de la bio a la pieza del día | Recupera parte de lo que se pierde en la bio | La bio solo apunta a **una** pieza a la vez: sirve si hay un reel principal por cuenta; con 7 piezas/semana por cuenta (producción continua) queda borroso. Requiere cambiar la bio a mano (la acción es de Byron) | $0 – bajo (1 ruta + 1 tabla de clics) |
| D | **Palabra clave por pieza** (ya existe) + código en el DM | Comentarios de reels | `media_id` → pieza (exacto). El DM privado lleva el enlace con A y B | Atribución exacta a la pieza **sin depender del cliente**; ya está construido | Solo para piezas que tengan palabra clave; depende de n8n (agente de redes), que no se toca sin respaldo | $0 (agregar el código al DM) |
| E | **Pregunta de origen del agente** («¿cómo nos encontraste?») | Quien escribe sin código (lo más común en orgánico) | El agente pregunta y el CRM guarda la respuesta como `origen_declarado` | Cubre lo que A–D no ven | **Cambia el comportamiento del agente**: requiere aprobación de Byron y pasar por el controlador fijo (regla «agente cumple siempre»); la respuesta es subjetiva («Instagram», rara vez la pieza) y alarga el setter, que es de 5 datos | Bajo en código, **alto en riesgo de conversión** |
| F | **Sin etiqueta, por cercanía en el tiempo** (el lead apareció 0–48 h después de un pico de la pieza) | Todo lo demás | Cuenta de coincidencia temporal | Nada que instalar | Es correlación, no atribución; **no se debe usar para dinero** (regla C). Solo como pista, marcada «sin etiqueta» | $0 |

**Recomendación (a decidir por Byron):** A + B + D ya, C como segundo paso, E **solo si Byron lo aprueba** y después de ver cuántos leads llegan sin origen,
F nunca como cifra. Los leads sin código no se esconden: quedan como «origen desconocido» y esa cifra se muestra sola (cuánto se pierde de la medición).

Lo que **no** se puede saber: quién vio un reel y, días después, escribió sin pasar por ningún enlace ni código. Se dice así en pantalla.

## 3. Campos y tablas (migraciones solo con `node scripts/nuevo-sql.mjs`; las pega Byron; si se aprueba)

**M1 — `publicaciones_programadas.codigo_corto`** (text, único por empresa, índice). Se asigna al crear la pieza (no en `parametros`, para poder indexarlo y evitar
que se pierda al reescribir el JSON). Las piezas viejas reciben código en un relleno **en lote** (una sola sentencia, regla H), sin tocar su contenido.

**M2 — en `leads`:** `pieza_codigo` (text) y `pieza_via` (text: `codigo_whatsapp` | `enlace` | `palabra_clave` | `bio` | `declarado`) y `pieza_at` (timestamptz).
Misma regla que `anuncio_id`: se guarda **la primera** y no se pisa. Aparte de `anuncio_id` a propósito: un lead puede venir de un anuncio y haber visto antes un reel; no se mezclan.
(El código lleva al `id` de la pieza por `codigo_corto`; así el lead no queda atado a una fila que luego se edite.)

**M3 — `contenido_clics`** (solo si se aprueba C): `codigo`, `destino`, `red`, `created_at`. Escritura **en lote cada N minutos** (buffer), nunca fila por clic en bucle.
Con el plan gratis de Supabase y poco tráfico no hace falta más.

Cada migración termina con `select public.asegurar_empresa_id(); select public.cerrar_rls();` y se crea con el script (número alto de GitHub, subida inmediata a `main`
para reservarlo). Nada de políticas RLS. Las rutas leen con `clienteDe(auth)` y la ruta pública de captura solo escribe con la empresa que resuelve el servidor
(multiempresa: **el formato del código y las etiquetas salen de la ficha de marca/empresa, no del código**).

**Código (después del «dale»):**
- `lib/marketing/atribucion.ts` — `generarCodigo()`, `extraerCodigo(texto)` (regex del patrón `Ref: <prefijo>-<código>`, con prefijos conocidos `R-`, `C-`, `P-`) y `etiquetaUtm()`.
  `normalizarPieza()` análogo a `normalizarAnuncio`. Con pruebas unitarias.
- `upsertLeadByPhone`: al crear/actualizar guarda `pieza_*` si viene y no existe (misma lógica que `anuncio`).
- `/api/webhook` (`create_lead`): extrae el código del `activity_description` del primer mensaje. **No toca n8n**: el texto ya llega.
- Formularios públicos: pasan `utm_content` a `pieza_codigo` si tiene la forma del código; si es numérico sigue yendo a `anuncio_id` como hoy.
- `/api/meta/palabra-clave`: el DM privado agrega el enlace con el código (usa `dmConEnlace`). Cambia un mensaje que ve el cliente → **se muestra a Byron antes**.
- Fábricas (`lib/marketing/fabrica.ts`): asignan `codigo_corto` y componen el enlace con etiqueta para el pie/caption **como borrador**; Byron aprueba como siempre.
- `/api/agente/contexto`: **sin cambios** (el agente no se entera; el origen se guarda por detrás).

## 4. Cómo se vería en pantalla

**Dónde:** pantalla *Marketing → Resultados* (ya existe), nueva sección «Qué piezas traen clientes»; y en la ficha de cada pieza una línea «Leads que trajo: N · Vendido: $X».
En el lead (`/leads/[id]`) un dato «Llegó por: reel “…” (Byron · 14-nov)» con el enlace a la pieza.

**Bloque `<Lecturas>`** (plegable, cerrado por defecto, en `src/lib/lecturas-atribucion.ts`). Cada lectura es una cuenta, lleva fuente y `cruzar` con enlace:

1. **Cuántos leads se pueden rastrear**: `leads con pieza ÷ leads nuevos del período`, y cuántos quedan «sin origen». Decide: si es bajo, cambiar el destino de las piezas, no cambiar el contenido.
   Cruzar con: Por dónde llegan, Leads por anuncio.
2. **Pieza → dinero** (solo piezas con ≥ 1 venta confirmada): `suma de monto_cerrado de los leads de esa pieza`. Si hay un solo cierre se dice «una sola venta: no es tendencia».
3. **Marca → dinero**: por 321 / Byron Cujano / AiUDA, `leads, avanzaron, cotizados, ventas, dólares`. Nunca se mezclan marcas (docs/43).
4. **Estilo / tipo → leads**: leads por estilo y tipo (reel, carrusel, post) **solo con ≥ 10 leads trazados en el grupo** (mismo umbral que ya usan canales y anuncios); si no, «aún no hay base».
5. **Destino → conversión**: de cada 100 que entran por WhatsApp, formulario o landing, cuántos se califican / cotizan / compran.
6. **Costo por pieza** (solo con dato): horas/crédito de producción y, si la pieza fue impulsada, el gasto leído de Meta → `gasto ÷ leads` (esto sí se calcula por la ruta de anuncios).
   Sin costo registrado: no aparece.
7. **Atención ≠ dinero**: cruza el semáforo de vistas/guardados (ya existente) con leads: «las 3 piezas con más guardados trajeron X leads; las 3 con más leads, Y guardados».
   Es la lectura que evita optimizar por vistas.
8. **Pieza sin leads en 72 h**: alerta suave (no bloquea nada).

**Ayuda en `glosario.ts`** (cuatro líneas: qué es · de dónde sale · cómo afecta · ejemplo): `codigo_pieza`, `pieza_de_origen`, `origen_desconocido`, `atribucion_organica`,
`venta_atribuida`, `muestra_insuficiente`, `enlace_con_etiqueta`. Todo término en pantalla lleva `<Ayuda termino="…">` (regla A).

**Cuentas que se calculan** (todas sobre `leads`, `publicaciones_programadas`, `cobros` y las métricas de Instagram; ninguna la escribe un modelo):
leads por pieza; tasa de avance (calificado/cotizado/cierre) por pieza, estilo y marca; `monto_cerrado` por pieza y por marca; mediana en vez de promedio donde haya pocas piezas;
% de leads sin origen. Con `n < 10` por grupo se muestra el número crudo y la nota «muestra insuficiente» en lugar de una tasa.
**Ingresos:** solo `monto_cerrado` con venta confirmada (Cobros ya lo escribe con `fuente`; falta cerrar el flujo manual para ventas por transferencia o efectivo — depende de la sesión comercial).

## 5. Qué queda cubierto por marca y qué no

| Marca / cuenta | Cubierto | No cubierto |
|---|---|---|
| **321** (cargotectura, servicios) | Reels/carruseles con DM de palabra clave → WhatsApp o `/cargotectura` con etiqueta; formulario de cargotectura (ya lee utm, 174 leads) y reserva $600 (cobro con `fuente`) | Quien ve la pieza y llama/escribe sin enlace; recomendaciones de boca en boca; leads antiguos (abril–mayo, sin código) |
| **Byron Cujano** (IA inmobiliaria, página personal) | `/byroncujano` y registro (ya guardan Red, campaña, origen, `Ref: P-<slug>-<origen>`) + piezas con palabra clave; cobros de la página | La bio es un solo enlace (se cubre con C); clientes que llegan por contactos personales de Byron |
| **AiUDA** (vitrina de IA; Academy) | Landings y Academy ya llevan `Ref: ACA-<curso>`; inscripción pública guarda `anuncio_id`; con M2 llevaría también la pieza | Academy tiene 0 pagos hoy: no hay dinero que atribuir todavía. Su agente es distinto: **no se toca** |
| **TikTok / YouTube** | Solo lo que pase por enlace con etiqueta o código en la descripción (B) | No hay palabra clave por comentario ni DM; las vistas de TikTok/YouTube no están en `rendimiento.ts` (hoy mide Instagram) |
| **Todas** | Un lead trazado desde el primer contacto, con su pieza **primera** | Atribución multitoque (varias piezas) — se guarda solo la primera, como el anuncio; las demás quedan como notas en Actividad |

## 6. Orden de ataque propuesto y tamaño

1. **(Fase 1, ~1 día)** M1 + M2, `atribucion.ts` con pruebas, captura en `upsertLeadByPhone` y formularios, `Ref:` extraído en `/api/webhook`. Sin cambios visibles al cliente.
2. **(Fase 2, ~1 día)** Códigos y enlaces con etiqueta en las fábricas (borrador, Byron aprueba) y el código en el DM de palabra clave (texto para aprobar).
3. **(Fase 3, ~1–2 días)** Pantalla de Resultados + `lecturas-atribucion.ts` + glosario + ficha del lead + ficha de la pieza; prueba con datos reales.
4. **(Opcional)** C (enlace corto + clics) y E (pregunta de origen del agente, solo con aprobación).
Verificación con datos reales (regla 4): crear una pieza de prueba **no publicada**, abrir su enlace con etiqueta, comprobar el lead de prueba, limpiarlo (reglas I y J: nunca contra un curso publicado).

## 7. Preguntas a Byron (decisiones que no se asumen)

1. ¿Aprobado A + B + D como primera fase? (Sin E: el agente no cambia.)
2. ¿Código visible tipo `(Ref: R-4F7K)` al final del mensaje de WhatsApp, como ya hacen landings y Academy, o prefieres que quede más discreto?
3. ¿El enlace de la biografía se cambia por pieza (C) o se deja fijo a la página de cada marca?
4. ¿Cómo se registran las ventas que no pasan por Cobros (transferencia, efectivo)? Sin esto `monto_cerrado` sigue en cero y la pantalla no tiene dinero que mostrar; esto es de la sesión comercial.
5. ¿Los leads viejos (abril–mayo) se dejan como «origen desconocido»? (Recomendado: no se inventa origen.)

## 8. Riesgos y límites

- **n8n y el agente no se tocan**: el código viaja en el texto que n8n ya manda. Si el flujo de n8n recorta el mensaje, se verá al probar (a verificar con una conversación de prueba antes de contar con esto).
- El código en el mensaje lo puede borrar el cliente: la cifra «sin origen» mostrará cuánto se pierde.
- Datos mínimos: 201 leads y 0 ventas → esta pantalla dirá «aún no hay base» durante semanas; es lo correcto.
- Nada sale a clientes ni a Meta hasta el «dale»: los textos nuevos (DM, pie, enlaces) se muestran antes.
