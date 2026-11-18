# Elenco de estilos de reel por marca (estrategia de contenido)

> Byron (2026-11-11): «Necesitamos definir bien los estilos de reels para cada marca… qué comunica, qué tipo de contenido entrega, a quién
> le habla… no quiero coartar creatividad, solo estructurar bien cómo los uso». Y: «no quiero límites ni prohibiciones absurdas: orden,
> coherencia, estrategia y cumplimiento; indicadores para gerenciar marketing y contenido. Todo con mi aprobación».
> Página de decisión (privada de Byron): https://claude.ai/artifact/DRxhkVyT6NKx1oqe3p9seT (decisiones en su base: `decisiones/<estilo>`,
> `indicadores/propuesta`).

## 0000. Ficha de la referencia (2026-11-17, Byron: «la tarjeta debe abrir la ficha de la referencia, un análisis completo… todas las opciones posibles para usar ese referente; siento que está muy escondido y no lo uso»)
- **Biblioteca → Referencias:** la tarjeta muestra la pieza entera (1:1 sin recortar, con «Video», «N láminas» o «Analizada») y un clic abre
  `FichaReferencia.tsx`: la pieza completa (video, todas las láminas o la foto), el texto original, «Por qué se guardó» (clase, tema, para qué
  sirve), el análisis y los usos: hacer un reel o un carrusel con ella (deja el pedido armado; entre páginas viaja por `sessionStorage`
  `referencia.pendiente`), crear estilo de reel o de carrusel, adjuntar, e ideas por marca con su botón «Pedir este reel / carrusel».
- **Análisis:** lo hace la PC (`postpro-321/motor/ficha_referencia.py`, ebdd87d): baja la pieza, hojas de cuadros (1 por segundo + los 3 s del
  gancho a 6 cps), `medir()` (cortes, sonido, voz) y Claude Code escribe `salida/analisis.json` (gancho, tramo por tramo ojo/oído, guion,
  recursos de atención, ritmo, sonido, estilo visual, cierre, por qué funciona, qué tomar/no copiar, usos por marca leídos de las marcas
  en la base). Duración y cortes se pisan con lo medido (regla C). Se guarda en `estudio_biblioteca.contenido.analisis`.
- **Cola:** acción `analizar_referencia` (botón «Analizar a fondo» en la ficha) → `por_analizar`; el estudio local las toma cuando no hay
  reels ni estilos; sin pedidas, analiza guardados sin análisis con tope `ESTUDIO_ANALISIS_DIA` (20). Al usar la referencia en un pedido, el
  agente recibe también un resumen del análisis (`aAdjunto`).
- También hoy: «Crear estilo de reel» en cualquier referencia con video y «Crear estilo de carrusel» en cualquier carrusel (antes solo motion
  graphics); las historias de imagen fija muestran su imagen en la lista de Reels; las fotos sueltas (7) aún no tienen estilo propio.
- **Reinicio del estudio local:** 2026-11-17 21:17 (hora Ecuador), con autorización de Byron y el estudio en «listo». Lo hizo esta sesión
  (estrategia-contenido) para cargar `ficha_referencia`; el .cmd lo relanzó en ~40 s y tomó enseguida la referencia 5e3103c8.

## 000. Sin aprobación: todo se programa solo (2026-11-16, Byron: «programa el contenido que esté por aprobar, no quiero tener nada retenido» → «sí, sin aprobación»)
- **Lo que esperaba:** 69 piezas en «por aprobar» quedaron programadas (estado `pendiente`, evento `aprobada` con la nota de la orden).
  Las 24 vencidas (8 por cuenta) se repartieron una extra por cuenta y por día, del 17 al 24-nov, para no salir todas juntas:
  321 a las 10:30, AiUDA a las 14:00 y Byron a las 16:00 (hora de Quito).
- **Desde ahora:** `produccion.aprobacion = 'automatica'` en la ficha de las 3 marcas. `aprobarSolas` (`lib/marketing/produccion-continua.ts`)
  corre en cada pasada del publicador (`/api/post-pro/schedule`) y pasa a `pendiente` lo «por aprobar» de esas cuentas, sin tocar su fecha.
  Los controles de marca y de referentes siguen antes de Meta. Volver a manual: `npx tsx scripts/aprobacion-automatica.mts --manual --aplicar`.
- **Reels sin Claude (16-nov):** 10 reels salieron con la plantilla de respaldo (`modelos: estudio_reels`, `generacion.estudio.aviso_motor`):
  el estudio local no estaba disponible, los tomó la nube (GitHub) y ahí no hay Claude Code ni llave de Codex. Más `ccd5589c` (estilo «clasico» inexistente).
  Arreglo: postpro-321 f4b793c (la nube ya no toma reels de HyperFrames/Remotion salvo `ejecutor: nube`) y `aprobarSolas` no aprueba piezas
  con `aviso_motor`. Los 11 siguen `pendiente` (el primero sale el 19-nov 10:30): mandarlos a rehacer espera el «sí» de Byron (`_r9`, rehacer con evento).
- **No cubre:** las piezas en `error_generacion` (3 carruseles de AiUDA del 11 al 13-nov con un número de WhatsApp equivocado) ni las ideas (`propuesta`).
- **SQL 109 pegado** (radar_busquedas, director_informes). El director del 16-nov no corrió a las 08:00 porque faltaba la tabla; se corrió a mano
  (`scripts/director-simular.mts --aplicar`) y no mandó el WhatsApp.

## 00. Contenido nuevo a Cloudflare R2 (2026-11-13, orden de Byron: «migra a R2 como te pidió la sesión de servidores»)
- **Motor (`postpro-321`, commit 2fa1aa0):** `Supabase.subir` sube primero a R2 (`motor/r2.py`, firma S3 v4 sin librerías nuevas, llave `<bucket>/<ruta>`,
  comprobada con 200). Cubre reels, carruseles, portadas, hojas, kits y ejemplos de estilos. Si R2 no está configurado o falla 3 veces, va a Supabase.
  - Estudio local (PC de Byron): variables `R2_*` agregadas a `postpro-321/.env.local`, carpeta actualizada a main y estudio reiniciado a las 10:16
    (estaba «listo»). Prueba real: `ai-generated-ads/pruebas/r2-motor-prueba.txt` subido y servido con 200.
  - Render de GitHub (`render.yml`): lee `secrets.R2_*`. **Falta crear esos 5 secretos en GitHub (postpro-321 → Settings → Secrets)**; mientras no
    estén, ese render sigue subiendo a Supabase. Railway (respaldo) tampoco tiene las variables: sube a Supabase.
- **Cola (`scripts/r2-reescribir-cola.mts`):** 84 filas pendientes/por aprobar y 347 cerradas reescritas a R2 (media_urls, parametros, generacion);
  antes se copiaron a R2 los 180 archivos que faltaban, cada uno comprobado. Quedan 72 filas cerradas (69 canceladas, 2 error, 1 publicada) con
  119 direcciones cuyo archivo ya no existe ni en Supabase. La cola activa: 0 direcciones de Supabase.
- Sigue en Supabase (otras áreas): subidas del CRM a `academy-medios` (ebooks, regalos, landings, sitio) y `ai-generated-ads` en Ads Manager y obras.

## 0. Publicador de reels: «Reel timeout» (2026-11-11 noche)
- El reel de noticia «¿Recargo al inquilino que paga el arriendo con tarjeta?» (321, `67eb6de5…`) falló 3 veces con «Reel timeout»: el publicador
  esperaba 2 min a que Meta procesara la subida. El video estaba bien (92 s, H.264, 1080×1920).
- `src/app/api/post-pro/schedule/route.ts`: el contenedor se guarda en `parametros.ig_contenedor_reel` y la siguiente vuelta lo retoma; «Reel timeout»
  tiene 6 intentos. **Plan B:** si la subida sigue «procesando» más de 8 min, se crea otro contenedor con `video_url` (Meta descarga el enlace público)
  y se marca `via: 'url'` (no se repite el plan B). Commits 828c56c4 y el siguiente.
- Con la orden de Byron («PUBLICALO EN ESTE MOMENTO») salió a mano por `video_url` desde R2: Instagram https://www.instagram.com/reel/DfoELUuFOkP/;
  Facebook lo subió el publicador (fila «publicado» con las dos redes).

## 1. Lo aplicado (2026-11-11, con su «sí»)
| Marca | Núcleo (5, rotan en su turno) | En prueba (1 de cada 3 turnos, 4 piezas por estilo) |
|---|---|---|
| 321 (12:00 y 20:00) | Maestro José, Por dentro en 3D, Dúo de pizarra · 20:00: Plantas animadas y Planta con personitas | Gemelo digital, Infografía de papel, Diorama nocturno, Cartoon en penumbra, Noche en palitos, Titular de noticiero*, Datos en penumbra*, Objeto protagonista*, Mundo de bloques*, Cómic del magnate* |
| Byron (19:00) | Gemelo digital, Por dentro en 3D, Crónica vectorial, Interfaz nocturna, Editorial con interfaces | Diorama nocturno, Mármol y oro*, Datos en penumbra*, Objeto protagonista* |
| AiUDA (18:00) | Interfaz nocturna, Por dentro en 3D, Dúo de pizarra, Editorial con interfaces, Crónica vectorial | Maestro José, POV cuarto cálido |
\* por aprobar en Estilos: entran a prueba cuando Byron los apruebe (la rotación solo usa estilos aprobados).
- Reactivados: **Plantas animadas** (v1, el reel con más alcance de 321: 8 767) y **Maestro José** (7 reels, 2,15× la mediana de 321).
- **Ficha de uso** en cada estilo (`contenido.uso`: qué es, qué entrega, para qué en cada marca por id, duración, mejoras de su v2). La
  producción continua la pone en el encargo («FICHA DE USO DEL ESTILO…») y marca `parametros.prueba_estilo` en las piezas de prueba.
- Los de bajo rendimiento (Infografía, Editorial, Diorama) no se sacan: se optimizan con la guía de ganchos (en su `uso.v2`) y se prueban.
- Fichas de marca: 321 suma los pilares **servicios inmobiliarios** y **desarrollo inmobiliario desde cero**; AiUDA **sí hace explicadores**
  (no solo explicadores; variedad); Byron: foco en servicio, no en «hablar con el CEO».
- Pedidos a la PC 4 estilos desde guardados, con regla de fidelidad en sus indicaciones: @monolithstudios (desarrollo desde cero),
  @nativis_atelier_arquitectura (terrenos y regularizar), @mateo.habitta (Airbnb), @theainmobiliaria (avalúo).

## 2. Protocolo de prueba
4 piezas por estilo y marca → medir con `scripts/copiloto-estilos.mjs` (alcance × mediana de la cuenta, guardados y compartidos por 1000,
segundos vistos) → Byron decide: núcleo, optimizar (con indicaciones en `uso.v2` o «Rehacer el estilo») o **archivar** (estado `retirado`,
nunca se borra).

## 3. Indicadores propuestos (por aprobar en la página)
Cumplimiento (publicadas ÷ planificadas, a tiempo, fallos) · Descubrimiento (alcance ÷ seguidores, % > 2× mediana, seguidores nuevos) ·
Interés (guardados y compartidos por 1000, segundos vistos) · Conversación (comentarios, con palabra clave, mensajes) · Negocio
(WhatsApp → leads → citas → ventas por pieza; depende de la atribución de la sesión «atribucion-piezas») · Estilos · Costo por pieza y lead.

## 4. @ramiro.cubria (datos públicos, 2026-11-11)
530 995 seguidores; 200 publicaciones en 47 días (mediana 4/día). 164 de 200 piden comentar una palabra y el texto es solo eso. Mejor:
«EDITAR» 28 978 me gusta y 50 833 comentarios. Embudo TOFU/MOFU/BOFU. Aplicable: palabra + regalo real en cada pieza, plan por etapa del
embudo con su indicador, probar texto corto contra largo.

## 10. Director automático y explorador de la Biblioteca de anuncios (2026-11-11, noche; Byron: «dale las dos»)
- **SQL 109** (`radar_busquedas`, `radar_anuncios.busqueda_id`, `director_informes`): **falta que Byron lo pegue**. Sin él, ambas pantallas
  avisan y nada se rompe.
- **Director** (`src/lib/marketing/director.ts`, cron `/api/cron/director` lunes 13:00 UTC = 8:00 Quito, pantalla en Marketing →
  Resultados → «Director de marketing»). Mide sobre `metricas_piezas` + `publicaciones_programadas.parametros` (estilo, prueba_estilo,
  gancho_prueba, radar_pub, guardado_id). Vara: alcance ÷ mediana de su tipo en la cuenta, piezas >48 h, últimos 60 días.
  Reglas (en la ficha: `produccion.director`, por defecto `REGLAS_DIRECTOR`):
  - **Estilo en prueba.** Con 4 piezas MARCADAS de prueba: ≥1× → núcleo (aplica); <0,5× → archivo (aplica, `uso.marcas[id].rol`);
    en medio → optimizar v2 (por hacer). Solo cuentan las piezas de prueba, no las viejas: así se respeta lo que Byron dijo de Infografía,
    Editorial y Diorama («se optimizan y se prueban»).
  - **Núcleo.** 6 piezas o más bajo 0,5× → se propone retirarlo con «dale». Nunca se aplica solo.
  - **Ganchos.** Con 4 piezas: ≥1,5× → `peso: 2` (la producción continua lo mete el doble en la rotación); <0,6× → pasa a
    `ganchos_archivados`.
  - **Informe.** Fuentes (guardado / Radar / propia), horas, cumplimiento de 7 días, historias, candidatas a anuncio (≥2×, ≤21 días).
  - **Bitácora y deshacer.** Todo queda en `director_informes` con su origen, y se puede deshacer desde la pantalla. Lo deshecho,
    descartado o pendiente no se vuelve a decidir solo.
  - **WhatsApp.** Resumen a DIRECCION_TELEFONO.
  - Pruebas: `npx tsx scripts/director-simular.mts` (real, sin escribir; hoy no decide nada porque las piezas de prueba aún no maduran)
    y `scripts/prueba-director.mts` (en memoria: núcleo, archivo, optimizar, ganchos y deshacer → PRUEBA OK).
- **Explorador** (Radar → «Explorar la Biblioteca de anuncios»).
  - Byron escribe el término y elige el país (USA primero). «Sus versiones» en cada anuncio pide todas las del anunciante.
  - Queda en cola en `radar_busquedas`. Se resuelve con el conector oficial de Meta: `scripts/radar-busquedas-pendientes.mts`, luego
    `ads_library_search`, luego `radar-anuncios-guardar.mts` con `busqueda_id` en cada lote, que marca la búsqueda como hecha.
  - **Pendiente:** el sistema de permisos rechazó crear la tarea «radar-busquedas-cola» (cada 2 h, de 8:00 a 22:00) y también agregar el
    paso 0 a «radar-explorar-cuentas-y-anuncios». Byron debe autorizar una de las dos. Mientras tanto, la cola se resuelve pidiéndolo en
    una sesión.
- **Para anuncios (ADS):** las candidatas a anuncio de cada semana están en `director_informes.datos.ganadores` (media_id, enlace, ×).

## 9. Corrección de Byron y métricas por pieza (2026-11-11, noche)
- Byron: «no debe hablar del tema original solo si el original no tiene nada que ver con lo que comunica cada una de mis marcas». Regla fija
  en `guardados.ts`: tema nuestro → idea siempre (también motion graphics guardados por el dibujo); tema ajeno (`otro`) → solo forma o
  dibujo. Si hay un estilo aprobado sacado de la cuenta del guardado, la pieza usa ESE estilo (no el de la rotación): tema y dibujo juntos.
  Reclasificados los 58 sin usar: 57 usables (idea 49, forma 26, anuncio 27, dibujo 14); uno ajeno sin nada útil.
- **Métricas de cada pieza** (SQL 108 `metricas_piezas` + `metricas_piezas_dia`, **falta que Byron lo pegue**): cron `/api/cron/metricas`
  cada 6 h (01:15, 07:15, 13:15, 19:15 UTC) mide reels, carruseles, imágenes (45 días) e historias vivas de las cuentas de marca. Historia
  con menos de 5 espectadores: Meta no da cifras → se guarda sin números con el motivo. Pantalla: Marketing → Resultados → «Métricas de
  cada pieza» (por marca y tipo, gráfica contra la mediana, lista, lecturas, «Medir ahora»). Prueba sin escribir:
  `npx tsx scripts/prueba-metricas-piezas.mts` (321: 77 reels, mediana 497, mejor 8 778; 3 historias vivas).
- Públicos desde el CRM, Andromeda y evento de cita: enviados a la madre ADS (mensaje en cola y solicitud en `anuncios.md`).
- @empresarios365 descartada.

## 8. Zona gris de los referentes y plan Meta (2026-11-11, noche)
**Dos carriles de referente** (Byron: «si no copia el dibujo, ¿de qué sirve el referente?… si guardé yoga por los dibujos, ¿vas a tomar la
promesa de los pantalones de yoga?»):
- **Carril de estilo (el dibujo):** el referente se vuelve un estilo, idéntico al original (personajes, trazo, paleta, cámara). Toda pieza se
  dibuja con un estilo, así que el dibujo del referente sí se copia, a través de su estilo. El tema del original no se toma.
- **Carril de contenido (la idea):** el tema, el gancho o la estructura que pegó, hechos con el estilo del turno.
- Guardados: `contenido.guardado.sirve = {estilo, idea, formato, anuncio}` (`src/lib/marketing/guardados.ts`). La producción usa solo idea,
  formato o anuncio, y el encargo dice qué parte tomar («REFERENCIA DE FORMA… nunca hablas del tema del original»). Candado fijo: tema
  ajeno (`otro`) nunca es idea. Solo estilo → catálogo de estilos (se califica antes de crear; §7).
- Radar: lo que entra a la producción es el carril de contenido (Meta da texto y números, no el video). Una cuenta del Radar que interesa por
  su dibujo va al carril de estilo con «Recrear desde una referencia» o pedido de estilo, calificado.
- @empresarios365 descartada (borrada del Radar con sus publicaciones).

**Meta (inventario 2026-11-11):**
- Ya hay: insights por pieza solo al pedirlos (semáforo, sin guardar), `meta_diario` (cuenta, diario), anuncios con Advantage audience y
  ubicaciones, CAPI web (Lead, LeadCalificado, InitiateCheckout, CompleteRegistration, Purchase) con deduplicación, CAPI de WhatsApp
  (LeadSubmitted, QualifiedLead, Purchase; falta SQL 105 y prueba real), Radar con Business Discovery y hashtags.
- Falta: guardar los insights de cada pieza (base del director), insights de historias, evento de cita agendada a Meta, públicos
  personalizados desde el CRM (espera el «dale» de Byron, 213 teléfonos), creativos variados para Andromeda (`asset_feed_spec` / creativo
  dinámico, con los ganadores orgánicos), y la Biblioteca de anuncios desde el CRM.
- **Biblioteca de anuncios:** la app del CRM no tiene permiso (`ads_archive` → error 10/2332002) y la API oficial fuera de la UE solo da
  anuncios políticos. El conector oficial de Meta sí da comerciales de EE. UU. (prueba: 30 410 activos para «AI course»). Opciones para
  explorarla desde el Radar: (A) búsqueda en cola que responde la app de escritorio con el conector, sin costo, solo con la app abierta;
  (B) servicio externo de pago que lee la Biblioteca pública, en vivo desde el CRM. Decide Byron.
- Dueños: CAPI, píxel, públicos y Andromeda → sesiones de anuncios (madre + subsesiones). Insights por pieza, Radar y director → esta área.

## 7. Aplicado 2026-11-11 (tarde), con las respuestas de Byron
- **El Radar alimenta la producción** (`src/lib/marketing/radar-produccion.ts`): en producción continua, un turno toma primero un guardado y
  el siguiente primero una idea del Radar de esa marca (publicación que pegó ≥3× lo normal de su cuenta, ≤180 días); si una fuente no tiene,
  la otra. Orden: cuentas agregadas a mano (referentes y competencia) → virales comprobados → más veces. La pieza guarda `radar_pub` y
  `radar_cuenta` (no se repite). Toma la idea, no el texto ni el dibujo. Prueba sin escribir: `npx tsx scripts/prueba-radar-produccion.mts`
  (321: 75 ideas, Byron 129, AiUDA 107).
- **Cuenta con varios estilos** (regla de Byron): «una cuenta da un solo estilo si es repetitivo; si tiene varios, se analizan, se califican y
  se decide si nos convienen. No se copian estilos a la muda: solo si se ajusta a lo que hacemos y queremos lograr». Aplica a todo estilo que
  salga de un guardado o del Radar (pedido a la sesión de reels/motor, §5).
- **Fechas del año** en cada ficha (`produccion.fechas`: fecha, nombre, antes, enfoque por marca): décimos, utilidades, Black Friday, Navidad,
  año nuevo, Carnaval, Semana Santa, Madre, Padre. Entran al encargo el mismo día y el anterior siempre, y antes 1 de cada 3 turnos.
- **Regalos sin enlaces del almacenamiento** (`src/lib/enlace-propio.ts`, ruta `/descarga/<bucket>/<ruta>`): ebooks, archivos entregables y
  regalos de palabras de AiUDA salen desde crm.321archlab.com o academy.321archlab.com; candado en `enviarWhatsApp`, `enviarNativo`,
  `enviarPorChatwoot` y respuestas de redes. Expuestos antes: el ebook de contenedores y dos regalos de AiUDA (zip de dibujos, cotizador).
- **@empresarios365** al Radar de AiUDA (referente): sistema contable Perseo para pymes; 548 seguidores, mediana 0-1 interacciones en 200
  publicaciones (≈0,2 por día). Sirve por tema; no da ideas a la producción hasta que algo suyo pegue.
- **Guardados automáticos:** tarea programada de la app «guardados-instagram-diario» (05:30) con la sesión de Byron en el navegador integrado;
  lee la cuenta activa y las otras ya abiertas en el selector, sin contraseñas. Respaldo: `scripts/guardados/receptor.mjs`.

## 6. Propuesta por aprobar: director de marketing automático y orden con el Radar (2026-11-11)
Byron: «que no se cruce con el radar de referentes… mis guardados siguen siendo fuente de referentes, contenido, ideas… todo automático,
como si fuera mi gerente director de marketing».

**Cruces encontrados (datos reales, 2026-11-11):**
- Dos listas de pilares por marca: `contenido.radar.pilares` (Radar) y `contenido.produccion.pilares` (producción). No dicen lo mismo
  (321 en el Radar no tiene «servicios inmobiliarios» ni el humor de Plantas).
- Dos listas de referentes que no se hablan: 77 cuentas en el Radar y 67 cuentas en 80 guardados; solo 3 en ambas (theainmobiliaria,
  viajatech, annderrey). El Radar no alimenta la producción; los guardados no se miden en el Radar. 22 de 80 guardados ya se usaron.
- Leer los guardados exige la sesión de Byron en el navegador (Instagram no tiene vía oficial): hoy es un paso manual.

**Orden propuesto (un dueño por función):** Radar = descubrir y medir afuera · Guardados = curaduría de Byron · Director = decide qué se usa ·
Producción = ejecuta. El Radar y los guardados nunca crean estilos ni piezas directo: pasan por el director.
1. Una lista de pilares por marca (la del Radar, con id), y la producción la lee de ahí.
2. Un registro de referentes: cada cuenta de guardado entra al Radar (origen `guardado`) para medirla; los virales comprobados del Radar
   entran a la producción como ideas de tema, igual que los guardados. Un estilo por cuenta referente (`referencia_cuenta`), nunca dos.
3. Guardados con tres usos: idea de tema, referente de estilo (catálogo, sin pedir estilo solo) y anuncio a replicar (→ sesiones de anuncios).

**Director (modelo: `/api/cron/aprendizaje` del agente, que mide, propone y aplica solo lo permitido):**
- Mandato aprobado una vez por Byron en la ficha de marca (metas, núcleo/prueba, límites de decisión). Toda decisión es una regla sobre
  números del sistema con su origen (regla C); el modelo solo escribe indicaciones creativas, nunca números. Todo queda en bitácora y se
  puede deshacer. Resumen semanal a Byron por WhatsApp.
- Diario: medir, cumplimiento, cola y fallos. Semanal: estilos tras 4 pruebas (núcleo / v2 / archivar), pesos de ganchos, horarios, temas.
  Mensual: mezcla del embudo (descubrimiento / confianza / venta) según metas y leads.
- Decide solo: rotación, ganchos, temas, horarios dentro de sus turnos, pasar a v2, núcleo o archivo por la regla aprobada.
  Con «dale»: pilares, metas, marcas, gasto en Meta, mensajes a clientes, retirar un núcleo, estilos nuevos fuera del cupo.

## 5. Solicitudes a otras áreas
| Para | Qué |
|---|---|
| Sesión de reels / motor (`postpro-321`) | La regla de la Mona Lisa ya está en `motor/estilos.py`, pero Byron ve estilos «totalmente diferentes» al referente (ej.: prefirió Plantas animadas a su v2). Propuesta: que la creación del estilo no termine sin `salida/lado_a_lado.jpg` y que la ficha del estilo muestre referencia y ejemplo lado a lado para que Byron apruebe la fidelidad. **Y (2026-11-11):** antes de crear un estilo desde una cuenta, revisar sus publicaciones: si repite un lenguaje visual, un estilo; si tiene varios, calificar cada uno (marca, público, objetivo) y escribir en NOTAS.md cuáles convienen y por qué, sin crear los que no. |
| Sesión de producción / panel de marca | Byron pidió un **panel de control** al configurar la creación de reels y carruseles: turnos, núcleo/prueba, ficha de uso del estilo y dirección creativa editables con su `<Ayuda>` (hoy viven solo en datos). |
