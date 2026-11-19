# HANDOFF · Plan estratégico: orgánico + anuncios de 321, Byron Cujano y AiUDA

> Área nueva (2026-11-16). Byron pidió una cabeza que planifique orgánico y anuncios juntos. Esta sesión **solo planifica y da órdenes**:
> el orgánico lo ejecuta la sesión «estrategia-contenido» y los anuncios la sesión madre «ADS» (que reparte a sus subsesiones).
> No produce piezas, no toca campañas, presupuestos ni Meta. Revisión cada lunes después del informe del director de marketing (8:00).
> Reglas: nada sale a clientes ni a Meta sin el «dale» de Byron (excepto reels y carruseles de noticias); gasto en anuncios solo con su
> aprobación expresa; ningún número inventado (regla C): cada cifra dice de dónde sale y, si falta, se dice que falta.

---

## 2026-11-19 · Órdenes de dirección general (manda sobre este plan; LEER al arrancar)
> De `docs/handoff/direccion-general.md`. Byron aprobó hoy el plan de contenido con cambios. Textual: «la unidad de medida son los
> dólares, esto es un negocio» · «no quiero dejar de hacer contenido con 321 y debemos agregar más porque quiero hacer páginas de tktk,
> ig, fb, yt para monetizar. con eso exploto a la fábrica de reels» · «ebooks como entrada a mi funnel de todas mis marcas, desde gratis
> hasta pagados… que me den seguidores y leads de alta calidad». Meta: **$20.000 para Byron al 19-feb-2027**. Pauta: Meta sin pagar por
> ahora → todo orgánico.

**Rehacer el plan de las 4 semanas con estas reglas y entregarlo a dirección general antes de dar órdenes a CONTENIDO y ADS:**
1. **Unidad de medida = dólares.** Cadena por pieza: pieza → conversación (palabra clave / DM / WhatsApp con `pieza_codigo`) → lead
   calificado → reunión → venta ($). El alcance ×mediana queda como indicador secundario. Decir qué falta medir para cerrar la cadena.
2. **Producto estrella: Sistema de Gestión IA de AiUDA** (modelo Tech Montes: setup $3.500 a 24 meses + $150/mes; el cliente paga
   APIs, servidores y pauta). Meta: 4 instalaciones en 90 días. El contenido de Byron y AiUDA lo vende con prueba: «mi constructora
   funciona con este sistema», casos reales con cifra y permiso (docs/47 §5). **Toda pieza cierra con palabra clave** que abre la
   conversación con el agente → diagnóstico → reunión con Creator.
3. **321 no baja: sube.** Se mantiene el motor (Plantas) con palabra clave hacia la calculadora de cargotectura y las llamadas.
4. **Canales para monetizar con la fábrica de reels:** páginas nuevas en TikTok, Instagram, Facebook y YouTube. Investigar con fuente
   (página oficial, fecha) qué programa de monetización existe **para una cuenta de Ecuador** (YouTube Partner, TikTok Creator Rewards,
   contenido de Facebook, bonos de Instagram), sus requisitos, cuánto paga por mil vistas y en cuánto tiempo se llega; proponer temas
   (nichos) que la fábrica pueda producir en volumen y que **también** alimenten el embudo de alguna marca. Proyección en dólares con
   supuestos escritos; si falta el dato, «sin dato».
5. **Embudo de ebooks para las tres marcas, de gratis a pagado:** mapa por marca (gratis → $3–9 → producto: cargotectura, sistema IA,
   consultoría), cada ebook pedido con palabra clave, que entregue el agente y que deje un lead en el CRM con datos de calificación
   (los ebooks valen centavos: lo que importa son seguidores y leads de alta calidad). Reusar el generador y la Biblioteca de Academy
   (`docs/18`, `docs/20`); no construir otro.
6. Respetar las órdenes vigentes del índice (`docs/HANDOFF.md`): congelamiento D4 hasta el 3-dic, nada automático en Claude, nada en
   la campana.

## Cómo se entregan las órdenes (regla fija desde 2026-11-18)
Byron: «no tengo que estar pegando indicaciones a nadie, para eso te tengo a ti, debes ser automatizado».
1. Cada orden se escribe **en el HANDOFF del ejecutor**, sección nueva arriba «Órdenes del plan estratégico (fecha)»: orgánico en
   `marketing-estrategia-contenido.md`, anuncios en `anuncios.md`. Así la sesión la toma al arrancar aunque no le llegue el mensaje.
2. Además se manda por mensaje (CONTENIDO `local_da0fa639…`, ADS `local_d50b4b1f…`); si no se entrega, se reintenta una vez por la otra
   vía y no más. **Nunca se le pide a Byron que pegue nada.**
3. La revisión de los lunes corre sola: tarea programada «plan-estrategico-lunes», lunes ~9:35, creada el 18-nov con el permiso de Byron.
- Comprobado el 18-nov: las órdenes del 16-nov sí llegaron a ADS (`anuncios.md` → «Órdenes del plan estratégico (2026-11-16)» e
  informe del lunes). ADS ajustó el punto 2 con la decisión de Byron del 16-nov: reels y carruseles de anuncios van al feed y los
  carteles fijos van a historias.

## 2026-11-16 (tarde) · Respuesta de CONTENIDO a la orden 1
- **Hechos** (commit 837e455b, campo `produccion.plan` en la ficha de cada marca; se cambia con `scripts/plan-encargos.mts`): 321 20:00
  cargotectura el 19 y el 24-nov (el 21 ya estaba generado y por aprobar con otro tema; no se regenera); 321 08:00 Plantas animadas
  carrusel día por medio desde el 16; AiUDA 18:00 demostración con cifra medida (días pares); Byron 19:00 preguntas y advertencias de
  dinero todos los días hasta el 13-dic.
- **Punto 2 no es de CONTENIDO:** los reels de oferta en el feed los programa ADS (`programar_organico.py`, fuente `anuncios-*`). Pasa a ADS.
- **Punto 6 (historia diaria con el reel del día):** no existe la automatización; CONTENIDO se la pide a Byron antes de construirla
  (historia con la portada del reel, ~2 h después de publicarse).
- **Punto 7:** los 3 carruseles de AiUDA (11–13 nov) fallaron porque el agente puso otro WhatsApp en el cierre; desde el 14 ya no pasa.
  Propuesta: cancelarlos (fechas pasadas). Vencidos por aprobar: **20** (321 6, Byron 7, AiUDA 7), lista a Byron.
- **Director simulado (sin SQL 109), semana al 16-nov:** cumplimiento 321 110/118 (3 errores) · AiUDA 31/41 · Byron 26/33. Historias:
  AiUDA 0, Byron 3. Ganadoras ≥2×: 321 10, AiUDA 9, Byron 5. Coincide con §1.

## 2026-11-16 (tarde) · Decisión de Byron sobre el presupuesto
Byron, textual: «Solo la de BF». **Aprobado:** filas 1 y 2 del puente (carrusel de migrantes $2/día del 18 al 27-nov = $20, y el de
Airbnb en la playa dentro de los $3/día ya aprobados), cuando Le Paysage esté al día. **No aprobado:** las pruebas del 1 al 7-dic
(filas 4, 5 y 6, $42): se vuelven a proponer con los datos del corte de Black Friday.

## 2026-11-16 · Plan de las 4 semanas (16-nov → 13-dic) · LEER antes de producir o pautar

### 0. Fuente de los números
- `metricas_piezas` (Supabase, leída el 16-nov 10:00 Quito, medición del cron de las 01:15 UTC): 293 piezas de las tres cuentas.
  Vara: **alcance ÷ mediana de su tipo en la propia cuenta** («×»), solo piezas con más de 48 h.
- `publicaciones_programadas` (cola del 9 al 30-nov), `leads` (desde el 17-oct), `cobros`, ficha de marca (`contenido.produccion`).
- Anuncios: `docs/handoff/anuncios.md` (bitácora del 15 y 16-nov, cifras del conector de Meta).
- **No existen en la base `director_informes` ni `radar_busquedas`: falta pegar el SQL 109.** Por eso el director de las 8:00 de hoy
  no dejó informe. Mientras no se pegue, esta sesión calcula los ganadores con la misma regla (≥2×, ≤21 días) a mano.

### 1. Diagnóstico con datos

| Cuenta | Reels: piezas · mediana de alcance | Lo que rinde (×, n) | Lo que no rinde (×, n) |
|---|---|---|---|
| **321** @tresdosuno.inmo | 89 · 461 | Plantas animadas 2,74 (22) · Planta con personitas 2,98 (2) · Maestro José 2,46 (7) · Dúo de pizarra 2,46 (2) · Por dentro en 3D 2,0–2,1 (6) | Infografía 0,54 (8) · Maqueta en corte 0,50 (9) · Editorial 0,23 (3) · reels sin estilo subidos a mano 0,26 (16) |
| **Byron** @soybyroncujano | 16 · 135 | Interfaz nocturna 3,18 (1) · Ilustración plana neón 1,73 (3) · Por dentro 3D 1,41 (1) | Sin estilo 0,19 (5) · Editorial 0,16 (1) |
| **AiUDA** @aiuda.ia | 17 · 47 | Interfaz nocturna 8,87 (1) · Ilustración plana neón 3,19 (1) · Interfaz con cursor 1,97 (2) · Interfaz tutorial 1,70 (2) | Sin estilo 0,10 (6) · Editorial 0,53 (1) |

Lecturas (cada una con su dato):
1. **En 321 manda el estilo, no la hora.** Plantas animadas rinde 2,4–3,3× a cualquier hora (8h, 13h, 14h, 15h, 17h, 19h, 20h). Las 12:00
   salen bajas (0,66×, 17) porque ahí rotan los estilos en prueba y los flojos, no por la hora. **No se cambian los horarios.**
2. **La semana del 9-nov la mediana de reels de 321 cayó a 264** (semana del 2-nov: 1 198). La caída la explican **11 reels de oferta de
   Black Friday subidos a mano** (precio, «te ahorras $4.081», «despertar con esta vista»): 65 a 227 de alcance (0,1–0,5×). En la misma
   semana, «Casa de contenedores: ¿el baño queda cruzando el dormitorio?» en **Plantas animadas** sacó 1 056 (2,3×).
   → **La cargotectura se vende en orgánico con los estilos que rinden; la oferta con precio va a historias y a la pauta, no al reel.**
3. **El patrón del mejor reel de 321** («Suite principal…», 8 930 de alcance, 19,4×, 333 guardados, 73 compartidos) y de los que siguen:
   situación cotidiana con algo en juego dentro de una planta (heredado y pelea, suegra, bebé, pasillo). Igual que la guía de ganchos.
4. **Carruseles de 321** (43 · mediana 143): Plantas animadas carrusel 1,77× (7); los demás estilos 0,5–0,84×. Los de Black Friday que
   **no hablan de precio** rinden: «Construir tu casa en Ecuador viviendo en el exterior» 3,9× con **15 compartidos**; «Cuánto factura
   un Airbnb en la playa» 3,7× y 3,9×. El post «Black Friday… te ahorras $4.081» 4,1× (sobre mediana de imágenes 90).
5. **AiUDA crece con demostraciones con cifra medida**: «Ya hay un practicante que vive dentro de tu Excel» 8,9× (417), «1 minuto
   43 segundos: eso tardó una IA en dibujar este departamento» 5,2×, «plano para AutoCAD: 41 líneas, 7 puertas» 5,0×. Los tutoriales
   «cómo…» quedan cerca de 1×. Carruseles e imágenes de AiUDA: mediana 3 → **sin dato** para comparar.
6. **Byron**: lo mejor es la pregunta de negocio que un desarrollador se hace («¿Qué se vende más fácil: un departamento terminado o uno
   que todavía no existe?» 3,2×) y la advertencia de dinero («Casa de contenedor: por qué la barata termina saliendo cara» 2,6×). Todos
   sus reels salen a las 19:00: **sin dato** para comparar horas.
7. **Cuello de botella = aprobación.** Carruseles con fecha vencida aún «por aprobar»: Byron 7, AiUDA 7, 321 4. AiUDA: 3 en error de
   generación. Byron publicó 4 carruseles y AiUDA 3 en todo el periodo.
8. **Negocio (desde el 17-oct):** 46 leads (31 WhatsApp, 12 Instagram); 19 de cargotectura; 20 llegaron por anuncio (`ctwa_clid`);
   3 con pieza orgánica atribuida (R-V9RP ×2, C-DVT4). **0 ventas con monto** y **0 reservas pagadas** (1 reserva de $600 creada el
   3-nov, pendiente). Pauta BF: turno 1 (11–13 nov) dio 13 conversaciones con TACHADO a $0,38 y 8 con RELOJ a $0,26; ESPERAR $0,95 y
   sus 4 leads cerrados perdidos. **Desde el 13-nov la pauta está parada**: Le Paysage `459024445362530` con saldo sin pagar.

### 2. Objetivo comercial de cada marca (4 semanas) y su indicador
Las metas en número son **propuestas** (las decide Byron); los indicadores salen de tablas que ya existen.

| Marca | Objetivo | Indicador (de dónde sale) | Hoy | Meta propuesta |
|---|---|---|---|---|
| **321** | Black Friday de cargotectura de lujo (hasta el 27-nov 23:59): convertir conversaciones en videollamadas y reservas de $600 | Reservas pagadas (`cobros`, tipo reserva, pagada) · videollamadas (`leads.stage`) · conversaciones por anuncio (`ctwa_clid`) | 0 reservas pagadas · 1 videollamada | 1 reserva pagada antes del 27-nov y 5 videollamadas |
| **321** (desde el 28-nov) | Leads calificados de servicios inmobiliarios y desarrollo (Split, venta, aportantes de terreno) | Leads con pieza atribuida (`pieza_codigo`) y su etapa | 3 con pieza | Medir 2 semanas antes de fijar meta (no hay base) |
| **Byron** | Conversaciones de consultoría de sistemas de IA y de desarrollo inmobiliario → reunión con Creator | Leads que llegan desde piezas de @soybyroncujano al WhatsApp de AiUDA | Sin dato (no hay leads atribuidos a la cuenta) | 3 reuniones agendadas |
| **AiUDA** | Descubrimiento (subir la mediana) y conversaciones por palabra clave hacia el diagnóstico y los cursos | Mediana de alcance de reels (`metricas_piezas`) · comentarios con palabra clave · inscripciones pagadas de Academy | Mediana 47 · 10 inscritas, 0 pagos (doc 47) | Mediana de reels ≥ 94 (doble) en 4 semanas |

### 3. Pilares, mezcla, frecuencia y horarios
Los turnos de la ficha **no cambian** (los datos no apoyan mover horas). Lo que cambia es **qué se pone dentro**.

**321** (carrusel 08:00 · reel 12:00 · reel 20:00 · historias BF 08:30, 13:00, 20:30 · carrusel BF 19:00 hasta el 27-nov)
- 20:00 Plantas animadas / Planta con personitas: se queda (motor de la cuenta). **Hasta el 27-nov, 1 de cada 3 sobre cargotectura de
  lujo** (distribución de una casa o suite de contenedor, glamping, Airbnb en contenedor), con situación cotidiana con algo en juego.
  Sin precio en el reel: la oferta va en el texto y en historias.
- 12:00 núcleo + prueba: sigue la regla del director (4 piezas marcadas → núcleo / v2 / archivo).
- 08:00 carrusel: dar prioridad a Plantas animadas carrusel (1,77×) sobre maqueta, ficha y por dentro (≤0,84×).
- Pilares por semana: distribución con humor (motor) · obra bien hecha · cargotectura de lujo · servicios (Split, venta, Airbnb) ·
  desarrollo desde cero. Noticias: siguen solas (2 reels + 2 carruseles, sin aprobación).
- Reels de oferta subidos a mano: **no más en el feed**; ese material va a historias o a la pauta.

**Byron** (carrusel 09:00 · reel 19:00; líneas inmobiliaria, IA, inmobiliaria)
- Reel: preguntas de negocio de un desarrollador o dueño de empresa y advertencias de dinero, en primera persona y con lo que ya hizo.
  Estilos que rindieron: Interfaz nocturna, Ilustración plana neón, Por dentro 3D.
- Historia diaria: compartir el reel del día (sin costo de producción). Hoy publica 0–1 historias.
- Carruseles: el problema es la aprobación, no el formato (ver §6).

**AiUDA** (carrusel 10:00 · reel 18:00)
- Reel: **demostración con cifra medida real** («le pedí a la IA X: tardó Y, salieron Z») en Interfaz nocturna / con cursor / plana neón.
  Una de cada dos piezas con ese patrón. Cifras solo si la demostración se hizo de verdad (regla C).
- Historia diaria con el reel del día. Carruseles: sin dato para decidir; seguir y medir.

### 4. Puente orgánico → anuncios (todo espera el «dale» de Byron y que Le Paysage esté al día)

| # | Pieza orgánica ganadora | Marca | Objetivo en Meta | Público | Presupuesto propuesto |
|---|---|---|---|---|---|
| 1 | Carrusel «Construir tu casa en Ecuador viviendo en el exterior» (3,9×, 15 compartidos) — https://www.instagram.com/p/Dfa2Oi1jDDt/ | 321 BF | Mensajes a WhatsApp | Ecuatorianos en EE. UU. y España (migrantes) | $2/día del 18 al 27-nov = $20 |
| 2 | Carrusel «Cuánto factura un Airbnb en la playa en Ecuador» (3,7×) — https://www.instagram.com/p/DfVsoiSjHqP/ | 321 BF | Mensajes a WhatsApp | Inversionistas en Ecuador, intereses en renta corta y turismo | entra rotando en los $3/día ya aprobados de BF (sin gasto extra) |
| 3 | Mantener TACHADO ($0,38/conversación) y RELOJ ($0,26) — los mejores del turno 1 | 321 BF | Mensajes | El de la campaña | $3/día ya aprobados; decide Byron el 18-nov |
| 4 | Reel «Suite principal…» (19,4×, 333 guardados) — https://www.instagram.com/reel/DfALw6OEpd3/ | 321 (después de BF) | Mensajes (Split y diseño de suites) | Quito y valles, 25–55, dueños de departamento | $2/día × 7 días desde el 1-dic = $14 |
| 5 | Reel «¿Qué se vende más fácil: un departamento terminado o uno que todavía no existe?» (3,2×) — https://www.instagram.com/reel/DfnxEV_KFY5/ | Byron | Mensajes al WhatsApp de AiUDA (consultoría) | Dueños y gerentes de inmobiliarias y constructoras, Ecuador | $2/día × 7 días = $14, como un creativo más de la campaña de Byron |
| 6 | Reel «Ya hay un practicante que vive dentro de tu Excel» (8,9×) — https://www.instagram.com/reel/Dfs3ORXDx4C/ | AiUDA | Mensajes (diagnóstico gratis) | Dueños de pequeños negocios 35–60, Ecuador | $2/día × 7 días = $14 |

Total nuevo propuesto: **$62** en 4 semanas (además de los $3/día de BF ya aprobados). Techo de BF de $6/día: se respeta ($3 + $2 = $5).
Regla del puente: cada lunes, las piezas ≥2× de los últimos 21 días son candidatas; ADS las sube como creativos variados (Andromeda)
dentro de la campaña de su marca. Lo que trae conversaciones a menor costo en pauta vuelve al orgánico como patrón (gancho o estilo).

### 5. Calendario semanal
| Semana | 321 | Byron | AiUDA | Anuncios |
|---|---|---|---|---|
| 1 · 16–22 nov | BF: carrusel 19:00 + 3 historias (en cola). 2 reels Plantas de cargotectura de lujo (19 y 21-nov, 20:00). | Reel de dinero/decisión de desarrollador; historia diaria | 3 reels de demostración con cifra; historia diaria | 18-nov: corte BF con Byron. Si paga Le Paysage: tachado + reloj + carrusel migrantes |
| 2 · 23–29 nov | BF cierre: 25–27 cuenta regresiva en historias; 1 reel Plantas de cargotectura (24-nov). 28-nov: apagado automático BF | Igual | Igual | BF a $5/día hasta el 27-nov 23:59; 30-nov Cyber Monday solo si Byron lo pide |
| 3 · 30 nov–6 dic | Servicios: Split y suites (Plantas), venta («¿Vendes tu depa y solo te llegan curiosos?» 2,8×), Fiestas de Quito (6-dic) | Desarrollo desde cero (predio → venta en planos) | Demostraciones + lo que se aprende en iAcademy | 1-dic: «Suite principal» (321), Byron y AiUDA en prueba de 7 días |
| 4 · 7–13 dic | Décimo tercer sueldo (20-dic): entrada, papeles y planos con dinero extra, sin prometer montos. Aportantes de terreno cuando el agente reconozca sus palabras | Consultoría IA: un sistema real que construyó, con cifra | Décimo: «una habilidad que ahorra horas» | Corte de las tres pruebas el 8-dic; lo que gana sigue |

### 6. Lo que Byron tiene que aprobar o hacer
1. **Pagar el saldo de Le Paysage** (Facebook → Facturación). Sin eso no hay pauta de ninguna de las tres marcas.
2. **Presupuesto nuevo: $62** (filas 1, 4, 5 y 6 del puente). Cada fila se puede aprobar sola.
3. **Pegar el SQL 109** (`director_informes`, `radar_busquedas`): sin él el director de los lunes no deja informe.
4. **Aprobar en lote los carruseles vencidos** de Byron (7) y AiUDA (7), o decir que se cancelen. Propuesta: una pasada al día por
   la cola «por aprobar» de las tres cuentas.
5. Metas propuestas de §2 (sí / otra cifra).

### 7. Órdenes enviadas el 2026-11-16
Entrega (16-nov): **Orden 1 entregada** a la sesión «CONTENIDO» (`local_da0fa639…`; el id `local_8ffdb1f2…` del encargo no existe).
**Orden 2 NO entregada** a «ADS» (`local_d50b4b1f…`: no arrancó en 20 s, puede tomarla después); no se reenvía: Byron la pega.
Revisión de los lunes: el sistema de permisos rechazó crear la tarea programada «plan-estrategico-lunes» (lunes 9:30); hasta que Byron
la autorice, la revisión se hace pidiéndola en esta sesión.

#### Orden 1 → estrategia-contenido (orgánico)
1. 321 · 20:00: hasta el 27-nov, 1 de cada 3 reels de Plantas animadas / Planta con personitas sobre cargotectura de lujo (casa o suite
   de contenedor, glamping, Airbnb en contenedor), situación cotidiana con algo en juego, sin precio en el video. Si lleva oferta o
   palabra de BF, se pide a la sesión dueña de Black Friday por su tabla de solicitudes (`black-friday-redes.md`); no se tocan sus archivos.
   Fechas: 19, 21 y 24-nov.
2. 321: no más reels de oferta subidos a mano en el feed (11 en la semana del 9-nov, 0,1–0,5×). Ese material, a historias o a la pauta.
3. 321 · 08:00: prioridad a Plantas animadas carrusel en la rotación.
4. AiUDA · 18:00: 1 de cada 2 reels con el patrón «demostración con cifra medida real» en Interfaz nocturna / cursor / plana neón.
5. Byron · 19:00: preguntas de negocio de desarrollador y advertencias de dinero en primera persona; línea IA = sistema real que construyó.
6. Byron y AiUDA: historia diaria con el reel del día.
7. Revisar los 3 carruseles de AiUDA en error de generación y preparar para Byron la lista de los carruseles vencidos por aprobar.
8. Cada lunes, después del director: mandar a esta sesión el informe (o, sin SQL 109, `npx tsx scripts/director-simular.mts`).

#### Orden 2 → ADS (anuncios, madre)
1. Corte BF del 18-nov: proponer a Byron mantener TACHADO y RELOJ y sumar el carrusel de migrantes (fila 1, $2/día) y el de Airbnb en
   la playa (fila 2, en la rotación de los $3/día). Nada se activa sin su «dale» ni con la cuenta en saldo pendiente.
2. Del 1 al 7-dic: tres pruebas de 7 días con ganadores orgánicos (filas 4, 5 y 6), $2/día cada una, objetivo mensajes, cada marca en su
   cuenta y sin cruzarse. Corte el 8-dic.
3. Cada lunes, tomar las candidatas ≥2× (≤21 días) del director como creativos variados para Andromeda en la campaña de su marca.
4. Devolver a esta sesión, cada lunes: gasto, conversaciones, costo por conversación y leads calificados por anuncio.
