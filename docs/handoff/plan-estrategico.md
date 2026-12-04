# HANDOFF · Plan estratégico: orgánico + anuncios de 321, Byron Cujano y AiUDA

> Área nueva (2026-11-16). Byron pidió una cabeza que planifique orgánico y anuncios juntos. Esta sesión **solo planifica y da órdenes**:
> el orgánico lo ejecuta la sesión «estrategia-contenido» y los anuncios la sesión madre «ADS» (que reparte a sus subsesiones).
> No produce piezas, no toca campañas, presupuestos ni Meta. Revisión cada lunes después del informe del director de marketing (8:00).
> Reglas: nada sale a clientes ni a Meta sin el «dale» de Byron (excepto reels y carruseles de noticias); gasto en anuncios solo con su
> aprobación expresa; ningún número inventado (regla C): cada cifra dice de dónde sale y, si falta, se dice que falta.

---

## 2026-12-04 (viernes) · Revisión semanal: resultados del 24-nov al 4-dic, ajustes, calendario y órdenes
Tarea programada «plan-estrategico-lunes». **La revisión del lunes 30-nov no se hizo** (no hay sección); esta cubre las dos semanas.
Fuentes leídas hoy, 4-dic, a las 15:00 de Quito: `metricas_piezas` (594 piezas con más de 48 h desde el 1-sep; la última medición es de hoy a las 14:15),
`publicaciones_programadas`, `leads`, `lead_activities` (origen `palabra_clave`), `cobros` y `director_informes` (el director corrió el
30-nov a las 08:00 para las 3 marcas, **sin decisiones**: `decisiones` vacío). ADS no dejó informe del 30-nov en `anuncios.md`.
Vara: alcance ÷ mediana de su tipo en la cuenta, solo piezas con más de 48 h.

### 0. Lo primero: la fábrica está parada y desde el 1-dic no se publica nada
- **Última publicación en cualquier cuenta: 30-nov a las 16:30 de Quito** (reel de AiUDA). Del 1 al 4-dic: **0 publicaciones**.
- Piezas publicadas por día (Ecuador; fuente `metricas_piezas`): 22-nov 48 · 23-nov 23 · 24-nov 29 · 25-nov 19 · **26-nov 2 · 27-nov 8 ·
  28-nov 7 · 29-nov 8 · 30-nov 6 · 1 al 4-dic 0**. Meta: 45.
- **321 no publica nada desde el 27-nov.** Su alcance diario cayó de 4.953 (24-nov) a 343 (25-nov), 29 (26-nov), 41 (27-nov) y 0.
- **Causa principal (leída en el código, `bcujano/postpro-321`):** el commit `6427aa5` del 24-nov (medidor de uso de Claude) llama a
  `_medir(...)` en `motor/agente.py` (líneas 1015 y 1019) y esa función **no existe**. Toda pieza hecha por el agente revienta al final,
  aunque haya salido bien. Son **77 piezas en `error_generacion` con «name '_medir' is not defined»** desde el 24-nov.
- Otras causas, del 24-nov a hoy: 21 piezas con «R2 no está configurado en este equipo», 21 con «ningún modelo de texto respondió»
  (claude-sonnet-5-5) y 1 historia con el token de Instagram invalidado (25-nov). En total hay **121 errores desde el 24-nov**: 321 89,
  AiUDA 19 y Byron 13.
- **Segunda causa posible (ADS, 4-dic):** la llave de página de Meta del CRM quedó invalidada (cambio de contraseña o cierre de sesión por
  seguridad; aquí se vio por primera vez el 25-nov en una historia) y el conector de anuncios no tiene la cuenta vinculada. Puede
  explicar el privado fallido de R-VRRZ y que no entre ningún lead desde el 30-nov. La pauta de AiUDA (1 → 8-dic) corre sin nadie que la vigile.
- **Hay 10 piezas en `por_generar` con la fecha ya vencida** (desde el 3-dic a las 18:00): el generador no las está tomando.
- **Cola de los próximos 7 días:** solo 8 piezas, todas de 321 y en `por_generar`. **Byron y AiUDA no tienen nada cargado.**
- 23 piezas siguen vencidas en «por aprobar»: AiUDA 16, Byron 4, 321 2 y 321 Soluciones 1.
Por eso los cortes de estilo de esta semana salen con muy poca muestra.

### 1. Resultados
**Medianas de alcance (más de 48 h, desde el 1-sep):** 321 reel 757 (149) · 321 carrusel 72 (196) · Byron reel 137,5 (42) · Byron
carrusel 20 (74) · AiUDA reel 121,5 (68) · AiUDA carrusel **3** (65).

**Alcance del día por cuenta (reels y carruseles medidos):**
| Día | 321 | Byron | AiUDA |
|---|---|---|---|
| 24-nov | 4.953 (16) | 277 (7) | 565 (6) |
| 25-nov | 343 (8) | 145 (6) | 1.183 (5) |
| 26-nov | 29 (2) | 0 | 0 |
| 27-nov | 41 (2) | 118 (1) | 736 (5) |
| 28-nov | 0 | 215 (2) | 1.195 (5) |
| 29-nov | 0 | 142 (2) | 1.624 (6) |
| 30-nov | 0 | 20 (1) | 456 (5) |
AiUDA siguió en 450 a 1.600 por día con solo 5 o 6 reels: sus estilos nuevos rinden (ver abajo).

**Conversaciones (comentario con palabra, personas distintas, del 24-nov al 4-dic): 3.** La semana del 16 al 23-nov hubo 7.
- 321 (2): TERRENO en o4-barra y CASA en R-3CUK (24-nov).
- AiUDA (1): DIAGNÓSTICO en R-VRRZ (30-nov). **El mensaje privado no salió:** quedó registrado «Invalid message id».
- Byron: 0. **KIT: 0** (tercera semana seguida en 0).

**Leads nuevos (24-nov → 4-dic): 3.** Dos de Instagram con pieza (R-3CUK y R-VRRZ; servicio «otro», etapas contactado y nuevo) y uno
de WhatsApp (construcción convencional, nuevo). **Ninguno con `ctwa_clid` ni con `anuncio_id`.**
**Dinero: $0.** Ningún cobro pagado ni creado desde el 24-nov; ningún `monto_cerrado`.
**Pauta (según los HANDOFF de ADS; la API de Meta no se leyó en esta revisión):**
- Aportantes, 24-nov → 1-dic, tope $14: en el CRM, 0 leads con `anuncio_id`. Las conversaciones llegaron al celular de Byron porque el anuncio
  abría el WhatsApp de la página, no el del agente (dirección, 26-nov). Número de conversaciones: **sin dato** en el CRM.
- AiUDA R-ZV8U, $3 al día del 1 al 7-dic: programada y aprobada (decisión 26). Gasto y conversaciones: **sin dato**. En el CRM no
  hay ningún lead con `ctwa_clid` ni con `anuncio_id` desde el 1-dic.

**Ganadoras (2× o más, 21 días o menos):**
- **321 C-JPKB** (carrusel «cuánto renta un alojamiento en Ayangue», 22-nov): **2.011 de alcance, 27,9×, 27 compartidos, 14 guardados,
  5 seguidores y 2 comentarios.** Es la mejor pieza de las 3 cuentas en 21 días.
- **321:** R-EDNY (Planta con personitas, 3,34×, 2.526 de alcance), R-KPRQ (Planta con personitas, 2,54×), C-T987 (Plantas animadas, aportantes, 4,93×) y
  C-YBM9 (casa en la playa, 4,38×).
- **AiUDA:** R-BU6U (POV cuarto cálido, 12,58×, 1.528), R-ZV8U (Interfaz nocturna, 9,71×, 9 comentarios, 21 guardados y 2 leads),
  R-F2BV (Diorama nocturno, 9,43×), R-ZNQY (Diorama nocturno, 8,94×) y otros 3 de POV cuarto cálido entre 9,5× y 9,7×. **Solo R-ZV8U
  trajo conversación.**
- **Byron:** R-EMV7 (Crónica vectorial nocturna, 9,63×) y 4 más entre 8× y 9,5× (Crónica y Por dentro en 3D), todas del 17 al 22-nov.
  **0 conversaciones.**

**Por estilo (publicadas desde el 24-nov, con más de 48 h; mediana de × y número de piezas):**
| Cuenta | Rinden | No rinden |
|---|---|---|
| 321 reel | Planta con personitas 1,87× (1) · Maestro José 1,77× (1) · Por dentro en 3D 1,74× (1) | Cartoon en penumbra 0,24× (2; el 23-nov estaba en 0,45×) · Dúo de pizarra 0,41× (1) |
| 321 carrusel | Plantas animadas 1,76× (3) | **Oferta sin estilo 0,25× (7)** · Presentador del elenco 0,38× (4) · Ficha técnica oscura 0,22× (2) y Por dentro en 3D 0,17× (2): **estaban cortados y salieron igual** |
| AiUDA reel | **Diorama nocturno 8,94× (3) · POV cuarto cálido 5,26× (4)** | Los demás, entre 0,86× y 1,01× |
| AiUDA carrusel | — | 13 carruseles sumaron **28 de alcance** |
| Byron reel | Por dentro en 3D 1,39× (1) | Los demás, entre 0,77× y 0,89× (5) |
| Byron carrusel | — | Ficha técnica oscura 0,30× (5) · Interfaz nocturna 0,25× (3) |
Ningún estilo llega a 10 piezas en la semana: **no se corta nada por la regla de conversaciones.** Los cortes de abajo salen de la regla
de alcance (< 0,5× con 2 o más piezas).

**Corte del 30-nov (pedido el 23-nov):**
- **Kit:** 0 comentarios KIT en 3 semanas. Por la regla de peso (2 semanas en 0 → la mitad), **baja a la mitad en AiUDA**. En Byron sigue
  la propuesta de sacarlo (punto 1 de «Para dirección»).
- **Variantes de R-ZV8U** (b397c68a y 2475a0f6): CONTENIDO no dejó su lectura (salto de 3 s, tiempo promedio y envíos). **Sin dato.**
- **% del plan Ultra:** sin dato en esta revisión.

### 2. Ajustes
1. **Prioridad 0: arreglar la fábrica.** Mientras no se arregle, ningún otro ajuste sirve. Hay que definir `_medir` o quitar esas dos llamadas
   en `motor/agente.py` (postpro-321). Después: reintentar las piezas en error cuya fecha no haya pasado, cargar la agenda de Byron y
   AiUDA hasta el 13-dic y revisar R2, el modelo de texto y el generador (10 piezas en `por_generar` vencidas).
2. **AiUDA: más turnos de reel para Diorama nocturno (8,94×) y POV cuarto cálido (5,26×).** Son los dos estilos nuevos que rinden. 1 de
   cada 3 cierra con DIAGNÓSTICO (es la palabra que trae leads: R-ZV8U y R-VRRZ). Interfaz nocturna sigue: es la de R-ZV8U.
3. **AiUDA: los carruseles se suspenden.** Llevan 3 semanas con mediana 3 (13 carruseles = 28 de alcance). Esos turnos pasan a reel o
   no se producen. Byron se queda con 1 carrusel al día, sin Ficha técnica oscura ni Interfaz nocturna (las dos bajo 0,3×).
4. **321: el carrusel de oferta copia C-JPKB, no «oferta sin estilo».** Los 7 carruseles de oferta sin estilo dieron 0,25×. C-JPKB funcionó
   por la cifra de renta de una zona concreta con su fuente (Ayangue). El carrusel diario va en **Plantas animadas** (1,76×), con una cifra
   de renta o precio por zona y con fuente, y con RENTA o la palabra de la oferta aprobada que toque.
5. **321: se corta Cartoon en penumbra** (dos semanas bajo 0,5×). Se comprueba en `estilos_fuera` que Ficha técnica oscura y Por dentro en 3D
   (los carruseles) estén afuera, porque salieron igual. Por dentro en 3D (reel) sale de observación: 1,74×.
6. **El privado de DIAGNÓSTICO falló** («Invalid message id», R-VRRZ). Si el privado no sale, la conversación se pierde: se revisa con
   la sesión del agente.
7. **Kit a la mitad en AiUDA** (regla de peso del 22-nov): de 5 a 2 o 3 piezas al día. Los turnos libres van a DIAGNÓSTICO.

### 3. Pauta propuesta (NADA se gasta sin el «dale» expreso de Byron)
| # | Pieza | Objetivo | Público | Presupuesto propuesto | Por qué |
|---|---|---|---|---|---|
| 1 | **321 C-JPKB** (Ayangue, renta) | Mensajes al WhatsApp del agente de 321 (+593 96 397 0078), con RENTA | Ecuador y ecuatorianos en EE. UU. y España, de 25 a 65 años (Advantage+) | $3 al día × 7 días = **$21**, en «321 Arquitectura» `6202275859821282` (Le Paysage sigue bloqueada) | 27,9× y 27 compartidos: la mejor pieza de las 3 cuentas. Ya se propuso el 23-nov y sigue sin «dale» |
| 2 | **AiUDA R-BU6U** (POV cuarto cálido, 12,58×) | Prueba de alcance en frío con DIAGNÓSTICO | Dueños de negocio en Ecuador, de 25 a 65 años | **No se propone todavía** | Tiene alcance pero 0 comentarios. Primero se espera el cierre de R-ZV8U del 8-dic |
La pauta de AiUDA R-ZV8U ($21, del 1 al 7-dic) ya está aprobada. ADS lee el 8-dic su gasto, sus conversaciones y sus leads con `ctwa_clid`.
Byron: sin conversaciones, no se propone pauta.

### 4. Calendario (5 → 20-dic)
| Fecha | 321 | Byron | AiUDA |
|---|---|---|---|
| 5–6 dic | **Arreglo de la fábrica** y recarga de la agenda (prioridad 0) | ← | ← |
| 7–13 dic | Carrusel de renta y precio por zona en Plantas animadas · Planta con personitas, Maestro José y Por dentro en 3D · Fiestas de Quito | Crónica y 3D, 1 de cada 3 con SISTEMA | Diorama nocturno y POV cuarto cálido, 1 de cada 3 con DIAGNÓSTICO · kit a la mitad |
| 8-dic | Pauta 1 si hay «dale» | — | Cierre de R-ZV8U (ADS) |
| 7-dic (lunes) | **Próxima revisión** (vuelve a ser los lunes) | ← | ← |
| 14–20 dic | Navidad: vivir en la casa nueva en enero, renta de temporada en la playa | Cierre de año de un desarrollador | Ideas de IA para el negocio en Navidad |

### Respuesta de CONTENIDO (4-dic, noche; comprobada en main: CRM 70742c81 y postpro ff3807b, donde `def _medir` ya existe)
1. **`_medir` arreglado** (postpro ff3807b). **Las fábricas siguen paradas por otra causa:** Byron desconectó su plan Max y las API no
   tienen saldo. Lo decide dirección (punto 18 de «Para dirección»).
2. Ninguna pieza en error tenía fecha futura, así que no hubo nada que reintentar. Se cancelaron, con respaldo, las 25 piezas «por generar» vencidas.
3. Órdenes 1 a 5 aplicadas en las fichas: AiUDA sin carruseles y con más Diorama y POV con DIAGNÓSTICO, el kit a la mitad (tope de 2 KIT
   al día), Byron sin Ficha técnica ni Interfaz en carrusel, 321 sin Cartoon en penumbra y el carrusel de oferta al estilo C-JPKB con RENTA.
4. Orden 6 (el privado de DIAGNÓSTICO que falló): pasó a dirección, porque no hay una sesión de privados abierta.
5. **Variantes de R-ZV8U:** ganó la variante 1, con alcance 315, salto en 3 s de 28,8 % y 20,3 s de tiempo medio. La variante 2 tuvo alcance 123,
   salto de 43,3 % y 12,0 s. Ninguna tuvo envíos. La original tuvo 1.180 de alcance: **ninguna variante se le acercó.** Para
   el lunes se replica el gancho de la variante 1.

### 5. Órdenes dadas hoy
- **CONTENIDO:** `marketing-estrategia-contenido.md` §«Órdenes del plan estratégico (2026-12-04)»: prioridad 0 (fábrica) y los ajustes 2 a 7.
- **ADS:** `anuncios.md` §«Órdenes del plan estratégico (2026-12-04)»: informe del 30-nov que falta, cierre de R-ZV8U el 8-dic y pauta 1
  **en espera del «dale»**.
- **Dirección:** `_medir` es de `postpro-321`, fuera del área de CONTENIDO. Si CONTENIDO no es dueño de ese repo, dirección lo asigna hoy.

## 2026-11-23 (lunes) · Revisión semanal: resultados del 16 al 23-nov, ajustes, calendario y órdenes
Tarea programada «plan-estrategico-lunes». Fuentes leídas hoy, 23-nov, entre las 09:30 y las 10:00 de Quito: `metricas_piezas` (496 piezas
desde el 1-sep), `publicaciones_programadas`, `leads`, `lead_activities` (origen `palabra_clave`), `cobros`, `director_informes` (el
director corrió hoy a las 08:00 para las 3 marcas, **sin decisiones escritas**: `decisiones` vacío) y el informe del lunes de ADS
(`anuncios.md`). Vara: alcance ÷ mediana de su tipo en la cuenta, solo piezas con más de 48 h. Script: `lunes.mjs` (scratchpad de la
sesión). Regla de Byron del 22-nov: los leads se cuentan desde cero; los de antes no entran en la lectura.

### 1. Resultados
**Medianas de alcance (más de 48 h, desde el 1-sep):** 321 reel 582,5 (128) · 321 carrusel 117 (67) · Byron reel 140,5 (28) · Byron
carrusel 20 (22) · AiUDA reel 122 (31) · AiUDA carrusel **3** (23).

**Volumen (piezas publicadas por día, Ecuador):** 20-nov 38 · 21-nov 29 · 22-nov 36. Meta: 45. Los 12 clips o yapping diarios no salen
porque falta material de Byron, así que el techo real hoy es 33 y se está cumpliendo. Cola de los próximos 7 días: 321 52, Byron 39 y AiUDA 46,
sin contar las canceladas (pendientes, por generar y por aprobar).

**Alcance total del día (reels y carruseles medidos):**
| Cuenta | Base del 3 al 9-nov (por día) | 20-nov | 21-nov | 22-nov |
|---|---|---|---|---|
| 321 | 1.419–4.028 | 6.577 | 7.141 | 5.544 |
| Byron | 57–373 | 2.958 | 290 | 2.202 |
| AiUDA | 3–169 | 1.469 | 2.994 | 3.042 |
Con el volumen nuevo, **AiUDA multiplicó por más de 15 su alcance diario y Byron por 6 a 10**. 321 va 1,5 a 2 veces por encima de la base.
Los días 21 y 22 todavía no cumplen 48 h: las cifras van a subir. El corte formal de 7 días sigue siendo el 30-nov.

**Conversaciones (comentario con palabra; personas distintas, del 16 al 23-nov):** **7**. La semana anterior hubo 2.
- 321 (5): ECUADOR (bf-perfil), EDIFICIO (R-SCZP), VALLE (o2-valle), MARCO (R-2X8U, Maestro José) y AIRBNB (C-JPKB, carrusel).
- AiUDA (2): SISTEMA, en el reel **R-ZV8U** (Interfaz nocturna, 21-nov). Son 2 personas: hay 4 filas, pero una persona quedó registrada 3 veces.
- **Byron: 0**, aunque alcanzó 2.200 a 3.000 personas en dos de los días.
- **KIT: 0 comentarios** en los 8 reels del kit publicados (4 de AiUDA, que suman 847 de alcance, y 4 de Byron, que suman 2.018).

**Leads nuevos:** 9. Ninguno vino de anuncios ni tiene `ctwa_clid`. **3 traen pieza:** R-ZV8U ×2 (AiUDA) y R-2X8U ×1 (321). Por
etapa: 5 contactado, 2 nuevo y 1 cerrado perdido. Por servicio: 8 «otro» y 1 agente IA (sitio).
**Dinero de la semana: $0.** No hay `monto_cerrado` y no se pagó ningún cobro (el único pagado es la cuota de Tech Montes del 6-nov, $295,83).
Ventas del kit: ningún registro en `cobros`.
**Pauta:** $0. Ningún anuncio entregó porque la cuenta tiene saldo pendiente (informe de ADS).
**Seguidores nuevos por día:** sin dato en esta lectura (la consulta a Meta no respondió). Lo lleva el tablero de atribución.

**La pieza de la semana:** el reel **R-ZV8U de AiUDA** (Interfaz nocturna, palabra SISTEMA) llegó a 1.173 personas, 9,6 veces su mediana,
cuando todavía no cumplía 48 h. Tuvo 9 comentarios, 21 guardados, 9 compartidos y **2 leads**. Es la primera pieza que hace el recorrido
completo: pieza → palabra → privado → lead. Le siguen:
- **C-JPKB** (321, carrusel AIRBNB del 23-nov): 920 de alcance (7,9×), 11 guardados, 8 compartidos y 1 conversación, en menos de un día.
- **R-2X8U** (321, Maestro José, MARCO): 1.292 de alcance y 1 lead.

**Por estilo (piezas desde el 14-nov con más de 48 h; × es la mediana de la pieza frente a su cuenta, entre paréntesis las piezas):**
| Cuenta | Rinden | No rinden (< 0,5× o en caída) |
|---|---|---|
| 321 reel | Planta con personitas 2,18× (9; 13.023 de alcance; 3 comentarios) · Maestro José 2,14× (2; un lead) · Plantas animadas 1,95× (4) · Dúo de pizarra 1,62× (6) · Diorama nocturno 1,08× (5) | Por dentro en 3D **baja a 0,61×** (5; el 19-nov estaba en 1,83×) · Cartoon en penumbra 0,45× (2) · Infografía de papel 0,53× (2; **estaba cortada el 19-nov y volvió a salir**) · Noche en palitos 0,57× (2) |
| 321 carrusel | Sin estilo, los de oferta (7): 1,21× · Plantas animadas 1,16× (2) | Ficha técnica oscura **0,30×** (5) · Por dentro en 3D 0,24× (2) · Infografía de papel 0,30× (1; cortada) · Maqueta en corte 0,55× (6) |
| Byron reel | Crónica vectorial nocturna **8,15×** (3) · Por dentro en 3D 5,39× (4) · Gemelo digital 2,30× (2) | Editorial con interfaces 0,59× (1) |
| Byron carrusel | — | Todos entre 0,55× y 0,75×, sobre una mediana de **20** de alcance |
| AiUDA reel | Dúo de pizarra 4,96× (2) · Interfaz nocturna (R-ZV8U: 9,6× a 44 h) · Crónica vectorial 1,22× (4) · Por dentro en 3D 1,16× (3) | Muestra chica en el resto |
| AiUDA carrusel | — | **12 carruseles del 20 al 23-nov sumaron 29 de alcance en total.** La mediana de la cuenta es 3 |
Por la regla de cupos por conversaciones (al menos 10 piezas por estilo en la semana) **no se decide ningún corte: muestra insuficiente**
en todos los estilos. Los cortes de abajo salen de la regla de alcance (< 0,5×), que sigue vigente.

**Ganadoras orgánicas para pauta (2× o más, 21 días o menos; lista para ADS):**
- **321:** C-JPKB (7,9×, todavía con menos de 48 h), C-DVT4 (migrantes, 4,81×, 14 comentarios), o2-playa (4,85×), C-YHJZ (Airbnb en la
  playa, 4,56×) y R-EDNY (Planta con personitas, 4,05×, 2.360 de alcance). Más R-QYB6, R-UGJ6 (TERRENO), R-RTPS y R-2X8U.
- **Byron:** R-EMV7 (9,32×), R-DDRF (PROYECTO, 9,32×), R-8DHQ (8,68×) y R-AGDE (PROYECTO, 8,15×). **Ninguno trajo conversación.**
- **AiUDA:** R-ZV8U (SISTEMA, 2 leads), R-PEKU (Dúo de pizarra, 8,89×) y R-A3VA (SISTEMA, 8,11×).

**Lo que se revisaba hoy (del 19-nov):** el volumen de 45 está cargado. Salen 29 a 38 piezas al día; las que faltan son los clips. Los estilos
que se repiten a diario en AiUDA y Byron no bajaron: suben, porque el volumen les da alcance total. Del kit: 8 piezas y 0 comentarios KIT, con
menos de 10 piezas, así que no se decide nada (va al 30-nov).

### 2. Ajustes
1. **Carruseles de AiUDA y Byron: casi no llegan a nadie** (mediana 3 y 20). Sus turnos pasan a reels de los estilos que rinden, o a reels
   de prueba con variantes de gancho, dentro del tope del plan Ultra. Se queda **1 carrusel al día por cuenta**, para medir. Si no cabe, se
   producen menos piezas: es mejor menos que piezas que nadie ve.
2. **Replicar R-ZV8U** (AiUDA): 2 a 4 variantes de gancho como reel de prueba, con la misma oferta. La palabra es la de la oferta aprobada de
   AiUDA para sistemas IA en «Líneas y ofertas»; si todavía no está aprobada, va SISTEMA, que es la que ya trajo leads. No se inventa una nueva.
3. **Byron tiene alcance, pero 0 conversaciones.** La crónica vectorial y Por dentro en 3D siguen con sus turnos, y desde ahora 1 de cada 3
   cierra con la oferta de SISTEMA (la que ya está aprobada en su línea). Las otras 2 quedan para Seguir y Guardar.
4. **321:** más turnos para Planta con personitas, Plantas animadas, Maestro José y Dúo de pizarra. Por dentro en 3D queda en observación
   (0,61×; se corta si sigue bajo 0,5× el 30-nov). Se cortan los carruseles de Ficha técnica oscura y Por dentro en 3D. Infografía de papel
   no vuelve: estaba cortada.
5. **Carruseles de oferta de 321** (el formato de C-JPKB, C-DVT4 y C-YHJZ: precio, Airbnb, migrantes) son los que más se comparten: 1 al día
   con la oferta aprobada que toque.
6. **El kit queda como está hasta el 30-nov.** Lleva 8 piezas, no llega a la muestra mínima. Dirección ya propuso dejar el kit solo en
   AiUDA y limpiar la cola de Byron; este plan lo respalda.
7. **Mezcla de intenciones:** se mantiene la propuesta del 20-nov y sigue esperando a Byron. Con los datos de hoy, lo que más conversa es
   Captar con una oferta concreta y con cifra (R-ZV8U, C-JPKB).

### 3. Pauta propuesta (NADA se gasta sin el «dale» expreso de Byron; se suma a lo de Black Friday que ya está en dirección)
| # | Pieza | Objetivo | Público | Presupuesto propuesto | Por qué |
|---|---|---|---|---|---|
| 1 | AiUDA R-ZV8U (en la pauta va con DIAGNOSTICO, la oferta de AiUDA) | Mensajes a WhatsApp de AiUDA | Dueños de negocio en Ecuador, de 25 a 65 años (Advantage+) | $3 al día del 1 al 7-dic = **$21** | Es la única pieza con 2 leads en la semana; la pauta prueba si convierte fuera de la audiencia propia |
| 2 | 321 C-JPKB (carrusel AIRBNB) | Mensajes a WhatsApp de 321, con la palabra de la oferta aprobada (RENTA o PRECIO) | Ecuador y ecuatorianos en EE. UU. y España, de 25 a 65 años | $3 al día del 1 al 7-dic = **$21** | 7,9×, se comparte y guarda, y ya trajo una conversación |
Total: **$42**, dentro de los $200 que fijó dirección (Black Friday tiene aparte su tope de $40). Black Friday (TACHADO, RELOJ y
migrantes, con un máximo de $25) sigue esperando a que se elija la cuenta y a su «dale». Si se arma, C-JPKB puede rotar ahí sin subir el tope.
Byron: ninguno de sus ganadores trajo conversación, así que no se propone pauta.

### 4. Calendario (24-nov → 7-dic)
| Semana | 321 | Byron | AiUDA |
|---|---|---|---|
| 24–30 nov | Cierre de Black Friday del 25 al 27 · apagado el 28-nov · carrusel de oferta diario · Plantas y personitas a las 20:00 | Crónica y 3D: 1 de cada 3 con SISTEMA | Variantes de R-ZV8U · el kit sigue en medición |
| 30-nov | **Primer corte de 7 días** (alcance total, conversaciones por estilo, kit, % del plan Ultra) | ← | ← |
| 1–7 dic | Aportantes (POTENCIAL) y Fiestas de Quito · pauta 2 si hay «dale» | SISTEMA con «mi constructora funciona con este sistema» | Pauta 1 si hay «dale» · SISTEMA: el dolor del dueño |

### Respuesta de CONTENIDO (comprobada en main, 82383d9e)
1. **Carruseles:** AiUDA y Byron ya tenían un solo turno de carrusel al día. Lo que sobraba eran 8 piezas viejas, creadas del 9 al 19-nov,
   y se cancelaron. Ningún turno pasó a reel.
2. **R-ZV8U:** 2 variantes de prueba para el 24-nov (b397c68a y 2475a0f6), con **DIAGNOSTICO**, que es la oferta aprobada de AiUDA.
   SISTEMA es de Byron en la matriz. Corregí la pauta 1 para que use esa palabra.
3. **Byron:** 1 de cada 3 piezas es Captar y las demás Guardar. Seguir queda solo para series completas, por la regla del 21-nov.
4. **321:** los turnos de reel rotan entre los estilos que rinden y Por dentro en 3D, que sigue en observación. Ficha técnica oscura y Por
   dentro en 3D (carrusel) quedaron fuera. **Corrección a mi lectura:** las piezas de Infografía de papel eran de AiUDA, no de 321. La
   producción no podía excluir un estilo cortado; ahora puede (`estilos_fuera`). Se cancelaron 5 piezas de ese estilo.
5. **321:** carrusel de oferta diario a las 10:00. Mientras CASA y PRECIO no estén aprobadas en la matriz, sale sin palabra.
6. Se cancelaron los 3 carruseles de AiUDA que estaban en error.
7. Los datos del corte llegan el 30-nov. En total se cancelaron 20 piezas, con respaldo.

### 5. Órdenes dadas hoy
- **CONTENIDO:** `marketing-estrategia-contenido.md` §«Órdenes del plan estratégico (2026-11-23)». Ajustes 1 a 5 y lo que hay que medir el 30-nov.
- **ADS:** `anuncios.md` §«Órdenes del plan estratégico (2026-11-23)». Lista de ganadoras y las dos pautas propuestas, **en espera del
  «dale»**. No cambia ni presupuesto ni cuenta.

---

## Para dirección (lo que espera a Byron; vigente desde 2026-11-22, regla 12 de CLAUDE.md: Byron habla solo con dirección general)
Esta lista se actualiza aquí. Dirección se la lleva a Byron; nadie de esta área le pregunta directamente.
**Decisiones**
1. **El kit, solo en AiUDA y con 5 piezas al día.** Hoy salen 6 reels y 1 carrusel en AiUDA (50 %, sobre el tope del 40 %) y 3 reels
   y 1 carrusel en Byron, donde el kit no es una de sus líneas. Propuesta: dejarlo en AiUDA con 5 al día y pasar las 4 de Byron a SISTEMA
   e IDEAS (§«2026-11-22 (2)»).
2. **Regalo SOCIO de 321:** aprobar el caso Olón (cabaña de 30 m²: 14,85 % de retorno; Módulo 60: 16,09 %; todo con fuente) y **dar un
   proyecto real de flipping y uno de Split** con sus cifras (el catálogo solo tiene las reglas).
3. **Mensaje privado de PLANOS** (está en `marketing-estrategia-contenido.md`): aprobarlo o cambiarlo. Mientras tanto, los reels de
   plantas cierran con TERRENO.
4. **REELS en el catálogo apunta al kit, no a la fábrica:** corregir antes de aprobar el catálogo de recursos.
**Acciones de Byron**
5. **Prueba real del agente:** comentar KIT en una pieza de AiUDA, KIT en una de Byron y TERRENO en una de 321, y ver que llegue la
   respuesta pública y el privado.
6. **Estilos:** aprobar o descartar los 10 estilos nuevos de las referencias (están por aprobar) y darles más estilos de reel a AiUDA y a
   Byron. Hoy tienen tantos estilos como turnos, así que no hay margen para variar ni para cortar el que rinda poco.
7. **Piezas del kit:** todas salen con aprobación manual; sin su visto bueno no se publican.
8. **Colaboraciones:** enviar las invitaciones, 5 por marca a la semana, empezando por las de tamaño parecido (lista en §«2026-11-22»).
   Y decir si tiene aliados de Ecuador para sumar: el Radar casi no tiene cuentas de aquí.
9. **Material para clips y yapping:** sin videos ni notas de voz suyos, los 12 clips diarios no salen (hoy se publican 33 de 45).
10. **Publicar en todas las redes:** abrir la sesión propuesta («Publicar en todas las redes: Facebook ×3, Shorts, TikTok»); decir si
    existen los canales de YouTube y las cuentas de TikTok de las marcas; pegar la llave de Zernio en Vercel.
11. **Pegar el SQL 113** (citas con la pieza de origen; lo dejó atribución).
**Nuevo del 23-nov**
13. **«Dale» a la pauta de diciembre** (§«2026-11-23 (lunes)», punto 3): AiUDA R-ZV8U por $21 y 321 C-JPKB por $21, del 1 al 7-dic. Las dos
    necesitan una cuenta de anuncios que entregue.
14. **36 piezas vencidas en «por aprobar»** (Byron 15, AiUDA 18, 321 3). 28 son del kit, que se aprueba a mano; si no se aprueban, esas piezas no salen.
**Sin dueño (lo asigna dirección)**
12. **«Reel timeout» del publicador:** 54 piezas desde el 6-nov. El arreglo está escrito en `marketing.md` y ninguna sesión lo tiene.

**Nuevo del 4-dic**
15. **La fábrica no publica nada desde el 30-nov** (`_medir` no existe en `postpro-321/motor/agente.py`, commit `6427aa5` del 24-nov).
    Es un error de código, no hace falta que decida Byron. Dirección le asigna un dueño hoy si CONTENIDO no lo toma.
16. **Reconectar Meta (acción de Byron):** volver a conectar el conector de anuncios y generar una llave de página nueva en el CRM (ADS,
    `anuncios.md` §«Para dirección (2026-12-04)»). Mientras tanto, mirar en el Administrador de anuncios que AiUDA R-ZV8U no pase de $21.
17. **«Dale» a la pauta de 321 C-JPKB:** $21 ($3 al día × 7 días) en «321 Arquitectura», a WhatsApp del agente, con RENTA. Reemplaza el punto 13 de 321.
18. **Fábricas sin motor (decide Byron):** con `_medir` arreglado, siguen paradas porque el plan Max está desconectado y las API no tienen
    saldo (CONTENIDO, 4-dic). Sin uno de los dos, no hay orgánico ni ganadoras nuevas. Recomiendo reconectar el plan Max, que es el costo
    fijo que ya estaba previsto, en vez de pagar las API por uso.

## 2026-11-22 (2) · PROPUESTA para Byron: peso de cada línea de negocio por cuenta y regalo de inversionistas de 321 (decide Byron)
Orden de dirección general (`direccion-general.md` §«2026-11-22 (2)»): una oferta por línea, rotación semanal, ninguna línea pasa del
40 % del día.

### 1. Peso inicial por línea
**Datos que hay** (todos en `leads` y en `lead_activities` con origen `palabra_clave`):
- **Leads históricos (262) por servicio:** cargotectura 194 · otro 38 · agente IA 14 · construcción 10 · corretaje 6.
- **Leads de los últimos 90 días (66):** otro 24 · cargotectura 21 · agente IA 14 · construcción 5 · corretaje 2.
- **Comentarios con palabra en toda la historia (17):** AIRBNB 3 · PRECIO 2 · ECUADOR 2. Con 1 cada una: SUITE, PLAYA, CONTENEDOR,
  SEMANAS, TERRENO, EDIFICIO, VALLE, MARCO, RUBRO y SISTEMA.
- Casi todos los leads de cargotectura vinieron con pauta. **No hay conversaciones por línea de las líneas nuevas** (SOCIO, RENTA,
  OBRA): son apuestas.

**Peso propuesto:**

| Cuenta | Línea | Peso | Piezas/día | Por qué |
|---|---|---|---|---|
| **321** (20/día) | Cargotectura de lujo | 30 % | 6 | La línea con más leads (194) y el producto con precio en el catálogo |
| | Aportantes de terreno (POTENCIAL) | 20 % | 4 | Prioridad de Byron; TERRENO, EDIFICIO y VALLE ya trajeron comentarios |
| | Inversionistas (SOCIO) | 15 % | 3 | Línea nueva; el regalo está abajo |
| | Captación de propiedades (VALOR) | 15 % | 3 | Prioridad de Byron; corretaje tiene pocos leads (6): es apuesta |
| | Administración / Airbnb (RENTA) | 10 % | 2 | AIRBNB es la palabra más comentada (3), pero se cruza con cargotectura |
| | Construcción y servicios (OBRA) | 10 % | 2 | Construcción: 10 leads en la historia |
| **Byron** (11/día) | Sistemas IA para constructoras e inmobiliarias (SISTEMA) | 40 % | 4 | Producto estrella ($3.500 + $150 al mes); llega al tope |
| | Desarrollo inmobiliario (IDEAS) | 35 % | 4 | Su autoridad como desarrollador |
| | Socios de proyecto (SOCIO / PREGUNTAS) | 25 % | 3 | Complementa a inversionistas de 321 sin cruzar marcas |
| **AiUDA** (14/día) | Kit de reels (KIT) | 35 % | 5 | Lo que se vende hoy ($25) |
| | Sistemas IA a medida (DIAGNOSTICO) | 30 % | 4 | La señal más fuerte de AiUDA: 14 leads de agente IA en 90 días |
| | Academy (ASISTENTE) | 20 % | 3 | Curso gratis que lleva al taller |
| | Ebooks (EBOOK) | 15 % | 2 | Embudo de gratis a pagado |

**Dos choques con lo que ya está cargado (decide Byron):**
- **Kit en AiUDA:** hoy salen 6 reels y 1 carrusel al día (50 %), por encima del tope del 40 %. Propuesta: bajar a 5 por día.
- **Kit en Byron:** hoy salen 3 reels y 1 carrusel al día, pero el kit no es una de sus 3 líneas. Propuesta: el kit queda solo en
  AiUDA (las marcas no se cruzan) y esas 4 piezas pasan a SISTEMA e IDEAS.

**Regla:** la línea que da conversaciones gana peso cada lunes (hasta el 40 %); la que pasa 2 semanas en 0 baja a la mitad, nunca por
debajo de 1 pieza al día, para seguir midiéndola.

### 2. Regalo de inversionistas de 321 («los números de un proyecto»): solo cifras con fuente
**Caso que sí se puede armar entero con fuentes: cabaña en contenedor para Airbnb en Olón (Costa), producto «Cargotectura de lujo ·
Módulo 30 · 1 suite».**

| Concepto | Cifra | Fuente |
|---|---|---|
| Precio de la cabaña (30 m², lujo, Costa) | $22.809,94 + IVA | `catalogo_321`, CARGO_M30_SUITE (cálculo de 321, `cargotectura.py`, 2-nov-2026) |
| IVA 15 % | $3.421,49 | SRI (tarifa general del IVA desde abril de 2024) |
| Flete (fuera de Quito y los valles) | $1.200 | `calculadora-proyecto.json` (321, Byron, 30-oct-2026) |
| **Inversión total sin terreno** | **$27.431,43** | Suma |
| Terreno | **Sin dato:** es el del inversionista o se suma aparte | — |
| Plazo hasta la primera reserva | 6 semanas: 3 en taller, 1 de instalación y 2 de fotos y publicación | `calculadora-proyecto.json` (`tiempos`) |
| Ocupación en Olón | 20,9 % → 76,3 noches al año | AirROI, agosto 2025–julio 2026 (`index_series`, `turismo_ocupacion_olon`) |
| Tarifa media por noche en Olón | $163 | AirROI, mismo periodo (`turismo_tarifa_olon`) |
| **Ingreso bruto al año** | **$12.434,45** | 76,3 × $163 |
| Comisión de Airbnb (15,5 %) | −$1.927,34 | Centro de ayuda de Airbnb (`calculadora-proyecto.json`) |
| Limpieza ($15 por noche) | −$1.144,27 | Costos de operación de 321 en sus cabañas |
| Servicios ($80 al mes) | −$960,00 | Ídem |
| Mantenimiento ($50 al mes) | −$600,00 | Ídem |
| Administración de 321 (30 % de las reservas) | −$3.730,34 | `catalogo_321`, ADMIN_AIRBNB |
| **Ganancia neta al año** | **$4.072,50** | Resta |
| **Retorno anual sobre la inversión** | **14,85 %** | $4.072,50 ÷ $27.431,43 |
| **Recuperación** | **6,7 años** | $27.431,43 ÷ $4.072,50 |
Con el Módulo 60 · 2 suites de 30 (lujo, Costa: $41.940 + IVA y 2 fletes; 7 semanas de plazo) y la misma ocupación y tarifa: inversión
$50.631,00, neto $8.145,01 al año, **retorno 16,09 %** y recuperación en 6,2 años.

**Advertencias que van en el regalo, tal cual:**
- La tarifa y la ocupación son el promedio de todos los anuncios de Olón en AirROI. No son de una cabaña de 321 en operación: de eso no
  hay dato.
- No incluye terreno, impuesto a la renta ni financiamiento.
- Son números de un año promedio. Ninguna cifra está estimada a mano.

**Lo que NO se puede armar todavía (sin dato, no se inventa):**
- **Quito y los valles (Tumbaco, Cumbayá):** no hay ocupación ni tarifa con fuente en `index_series`. El simulador las investiga
  (`/api/simulador`, acción «fuentes»). Se pide antes de usar un caso en los valles.
- **Flipping:** el catálogo tiene las reglas (FLIPPING: el inversionista recupera su capital + 10 % y después la utilidad se reparte
  50/50), pero no un caso real con compra, remodelación y venta. Byron tiene que dar un proyecto real con sus cifras.
- **Split:** el catálogo tiene las reglas (SPLIT: diseño por la tabla del CAE + 50 %; obra a costo directo × 1,12 × 1,20; venta de las
  unidades al 5 % o renta corta administrada al 30 %), pero no el precio de compra de un departamento grande ni la renta por suite con
  fuente. Mismo caso: falta un proyecto real.
**Propuesta:** el regalo SOCIO sale con el caso Olón (Módulo 30 y Módulo 60) y las reglas de flipping y Split explicadas, sin cifras
inventadas. Cuando Byron dé un caso real de flipping o Split, se suma.

## 2026-11-22 · Colaboraciones de Instagram: 15 candidatas por marca (punto C de dirección; las invitaciones las envía Byron o salen con su «dale», una por una)
**Fuente:** cuentas del Radar y de los guardados de Byron (`radar_cuentas`, `radar_candidatos`). Seguidores y biografía leídos hoy con la API
de Instagram (`business_discovery`, solo lectura). Nuestras cuentas: 321 7.357 · Byron 2.702 · AiUDA 1.630.
**Criterio:** misma audiencia, en español, sin competir en Quito y mejor si es más grande. **Superposición de audiencias: sin dato**
(Instagram no la entrega). Se estima por país y tema: ninguna candidata es de Quito salvo RE/MAX Ecuador.
**Descartadas:** Uribe Schwarzkopf (51.722, compite en Quito), arq.weber (en portugués), houseplans y las grandes de EE. UU. (en inglés, otra
audiencia) y las cuentas que venden kits de reels con IA (ATOM y similares: compiten con el kit).
**Falta en el Radar:** casi no hay cuentas de Ecuador (bancos, notarías, decoración, constructoras de Quito). Si Byron conoce aliados locales,
se suman: son los de menor tamaño pero los de audiencia más parecida.

### 321 · @tresdosuno.inmo (dueños de terreno, compradores y diseño de casas; español)
| # | Cuenta | Seguidores | Por qué encaja | Idea de pieza (una línea) |
|---|---|---|---|---|
| 1 | @vistaenplantamx | 92.195 | Arquitectura ilustrada en planta: el estilo que más rinde en 321 | «La misma planta, dos vidas»: su ilustración y nuestras personitas viviéndola |
| 2 | @arquilogica | 234.208 | Arquitectura y diseño explicados para el público general | «3 errores de distribución que se ven en Quito»: él explica, nosotros animamos |
| 3 | @stupy.doo | 385.158 | Obra explicada con humor (México); ya es referente de 321 | «Construir en México o en Ecuador: lo que cambia en la obra» |
| 4 | @ingdanielrg | 288.594 | Ingeniero civil con videos de obra para el público general | «El error de obra que más plata cuesta», con su voz y nuestra planta |
| 5 | @natural_arquitectura | 380.877 | Arquitectura, diseño y construcción de casas | «Casa de campo: contenedor o tradicional», lado a lado |
| 6 | @leonardo_rogel._ | 419.977 | Espacios habitables (CDMX) | «Una casa pequeña que se siente grande»: su diseño en nuestra planta animada |
| 7 | @sofiaherfon | 118.029 | Arquitecta y renders; público de diseño | «De la planta al render»: una suite de 321 en su estilo |
| 8 | @urbania3d | 13.622 | Showroom virtual para desarrolladores de Latinoamérica: complementa «primero se vende, después se construye» | «Cómo se vende un proyecto antes de construirlo» |
| 9 | @primerhogar_rd | 11.244 | Primer hogar en República Dominicana: mismo público, otro país | «Primer hogar: cuánto necesitas de entrada en RD y en Ecuador» |
| 10 | @cronicas_stickman | 18.756 | Historias con palitos que el público elige; referente del estilo «Noche en palitos» | Episodio «Sobrevive a construir tu casa: tú decides» |
| 11 | @gntconstrucciones | 465.476 | Casas listas en 30–60 días (Chile): el mismo argumento que el contenedor | «Casa en 60 días: Chile y Ecuador con contenedor» |
| 12 | @reformandocasas | 1.225.602 | Historias de familias que reforman (apuesta grande) | «Antes y después de un Split: un departamento grande convertido en suites» |
| 13 | @casitamx | 934.853 | Las casas más bonitas de México para reservar (apuesta grande; público de Airbnb de lujo) | «La cabaña en contenedor de Tumbaco frente a una casa icónica de México» |
| 14 | @arqalejandroguzman | 2.137 | Arquitecto con humor de obra (guardado de Byron); tamaño parecido | «Lo que el cliente pidió y lo que se construyó» |
| 15 | @remaxecuador | 249 | Único aliado de Ecuador en el Radar: corretaje, mismo mercado | «Comprar o construir en Quito: lo que te conviene en 2027» |

### Byron Cujano · @soybyroncujano (dueños de negocio y constructoras que usan IA; IA inmobiliaria)
| # | Cuenta | Seguidores | Por qué encaja | Idea de pieza (una línea) |
|---|---|---|---|---|
| 1 | @sebastiankra.ia | 47.896 | Ingeniero que armó su departamento de marketing con IA | «Mi constructora y tu marketing: dos sistemas con IA por dentro» |
| 2 | @santiremedio | 18.435 | Marketing con IA, más de 5 millones de vistas al mes | «De cero a conversaciones con contenido hecho con IA» |
| 3 | @danielbrown.ia | 12.059 | IA aplicada a marketing y negocios | «El agente que contesta mis WhatsApp a las 2 a. m.» |
| 4 | @jaimejjat | 17.184 | Ingeniero de IA: agentes y apps para negocios | «Un agente que agenda citas, por dentro» |
| 5 | @saas_in_house | 12.130 | Comunidad de fundadores que venden software | «Vender un sistema de gestión a una constructora: lo que funcionó» |
| 6 | @clacus_ | 70.274 | Historias donde el público decide (formato «Seguir») | «Tú decides: ¿construyo o vendo primero?» |
| 7 | @mytechceo | 368.395 | Comedia de tecnología y negocios (apuesta grande, en inglés) | «El CEO que no confiaba en la IA», sketch bilingüe |
| 8 | @deepzerr | 4.312 | Herramienta de IA para anuncios de Meta | «Pauta u orgánico: qué funcionó en una constructora» |
| 9 | @nextai.pro | 6.295 | Apps y agentes para empresas | «Tres tareas de una inmobiliaria que ya no hace una persona» |
| 10 | @sincro.ar | 3.832 | Negocio sincronizado: agendas, pedidos y procesos | «Mi agenda de obra se llena sola» |
| 11 | @innovacode.cl | 3.947 | Software para empresas en Chile (bodega en 3D) | «Inventario de obra en 3D, sin Excel» |
| 12 | @zelta.dev | 3.392 | Tecnología a medida para empresas | «Lo que una constructora pide al software, y lo que de verdad usa» |
| 13 | @anthonysurfermx | 3.037 | Usuarios para apps hechas con IA | «Hice el sistema con IA: ¿y ahora quién lo usa?» |
| 14 | @annderrey | 2.683 | IA y automatización: «experiencia × IA»; tamaño parecido | «Experiencia de obra × IA: lo que no se automatiza» |
| 15 | @michelle_renee_vega | 86.006 | Agente inmobiliaria latina en EE. UU. con 2.500 casas vendidas | «Cómo una agente usa IA para sus listados» (línea IA inmobiliaria) |

### AiUDA · @aiuda.ia (IA fácil para dueños de negocio; kit de reels para inmobiliarias)
| # | Cuenta | Seguidores | Por qué encaja | Idea de pieza (una línea) |
|---|---|---|---|---|
| 1 | @dotcsv | 106.465 | Divulgador de IA de referencia en español (apuesta grande) | «Qué IA usa de verdad un negocio pequeño» |
| 2 | @nategentile7 | 589.036 | Divulgador de tecnología (apuesta grande) | «Un reel inmobiliario hecho en 1 minuto con IA» |
| 3 | @antonspain_ia | 35.033 | IA para todos, explicada fácil; recibe colaboraciones | «La herramienta de IA que ahorra un sueldo» |
| 4 | @roger_genmagic | 75.395 | Educación e IA, recursos gratis | «IA para enseñar a tu equipo en 10 minutos» |
| 5 | @mauritenss | 195.411 | Motion graphics, más de 3.000 alumnos: el núcleo del kit | «El mismo reel: a mano en 3 horas y con el kit en 3 minutos» |
| 6 | @viajatech | 32.288 | Herramientas de IA en español (guardado de Byron) | «Tres apps de IA para vender una casa» |
| 7 | @santaia.lab | 11.230 | Datos para empresas | «Tu Excel ya sabe quién te va a comprar» |
| 8 | @elbecariodemurphy.ia | 9.086 | IA y automatización explicadas fácil | «El becario que nunca se cansa: un agente de WhatsApp» |
| 9 | @ya.lo.entiendo | 7.125 | Explica en 1 minuto cómo funciona lo cotidiano | «Cómo una IA hace un video de tu casa, en 1 minuto» |
| 10 | @lasiasdelinfinito | 5.817 | Videos y webs para negocios; recibe colaboraciones | «La web y el reel que se hacen solos» |
| 11 | @eltelar_es | 4.428 | Guías prácticas de IA y prompts | «El prompt que escribe la ficha de una propiedad» |
| 12 | @lalo.construye | 1.559 | Planos y cantidades en Revit con IA; tamaño parecido | «De la planta al reel: IA en construcción» |
| 13 | @sovera.ia | 166.424 | Mitos y ciencia, un reel diario (formato) | «Mitos de la IA en tu negocio» |
| 14 | @faro.sobrevive | 70.509 | Serie de supervivencia (formato «Seguir») | «Sobrevive a un lunes sin IA», episodio |
| 15 | @hipertextual | 122.083 | Medio de tecnología que publica colaboraciones (probablemente pagadas: preguntar antes) | «La IA que ya usan las inmobiliarias en Latinoamérica» |

**Mensajes de invitación** (los envía Byron por mensaje directo; se cambia solo la línea de la idea):
- **321:** «Hola, [nombre]. Soy Byron, de 321 Soluciones Inmobiliarias en Quito: hacemos casas y proyectos, y en redes explicamos plantas con
  humor. Me encanta lo que haces con [tema de la cuenta]. Te propongo una colaboración: [idea en una línea]. Nosotros producimos el reel
  completo; tú lo revisas, lo apruebas y sale en las dos cuentas a la vez. ¿Te interesa que te mande el guion?»
- **Byron:** «Hola, [nombre]. Soy Byron Cujano: construyo en Ecuador y mi constructora funciona con un sistema hecho con IA. Sigo tu contenido
  sobre [tema]. Te propongo un reel juntos: [idea]. Yo pongo la producción; tú, tu mirada. Sale en las dos cuentas. ¿Te mando la idea completa?»
- **AiUDA:** «Hola, [nombre]. Te escribe Byron, de AiUDA: enseñamos IA fácil a dueños de negocio y hacemos reels con IA para inmobiliarias.
  Tu contenido sobre [tema] encaja con lo que buscamos. Idea: [idea]. Producimos el reel y sale como colaboración en las dos cuentas.
  ¿Lo conversamos?»

**Orden sugerido para Byron:** empezar por las de tamaño parecido o hasta 20 veces el nuestro (aceptan más): en 321, la 1, 8, 9, 10 y 14;
en Byron, la 2, 3, 4, 5 y 14; en AiUDA, la 7, 8, 9, 10 y 12. Cinco por marca a la semana. Cuando una acepte, CONTENIDO produce la pieza y se
publica con `collaborators`. **Indicador:** invitaciones enviadas y aceptadas, y por cada colaboración: alcance a no seguidores, seguidores
nuevos ese día y conversaciones.

## 2026-11-20 (noche, 2) · PROPUESTA para Byron: mezcla de intenciones por cuenta, cierre por estilo y tabla del lunes (decide Byron)
Orden de dirección general (`direccion-general.md` §«2026-11-20 (noche)»): lo obligatorio es la **intención** de cada pieza; la palabra
clave va solo en las piezas «Captar». Aquí está la propuesta; **Byron decide la mezcla**.

**Datos de partida** (`metricas_piezas`, reels y carruseles con 48 h o más y alcance de 50 o más, desde el 1-oct; por cada 1.000 de alcance):
| Cuenta · tipo | Piezas | Alcance | Comentarios | Guardados | Compartidos |
|---|---|---|---|---|---|
| 321 · reel | 112 | 91.282 | 0,3 | 6,6 | 1,5 |
| 321 · carrusel | 50 | 10.767 | 1,5 | 4,1 | 3,6 |
| 321 · reel Plantas animadas | 24 | 38.261 | 0,5 | **12,0** | **2,8** |
| 321 · reel Maqueta en corte | 9 | 3.376 | 0,6 | 8,0 | 0,6 |
| 321 · carrusel sin estilo (ofertas de BF) | 21 | 5.844 | 2,7 | 5,0 | **6,5** |
| Byron · reel | 15 | 4.618 | 0,4 | 3,5 | 1,1 |
| AiUDA · reel | 14 | 3.209 | 0,0 | 6,2 | 1,2 |
Seguidores nuevos por día (`follower_count`, 13–20 nov): 321 3–5, Byron 0–4, AiUDA 0.
**Lectura:** guardar es lo que la gente ya hace (sobre todo con plantas); comentar casi no; compartir solo en 321. AiUDA no gana
audiencia propia. Con 0 comentarios de base, la meta de «Conversar» arranca en **1 comentario por pieza**, no en la mediana (que es 0).

**Mezcla propuesta (porcentaje de las piezas del día de cada cuenta):**
| Intención | 321 (20/día) | Byron (11/día) | AiUDA (14/día) | Por qué |
|---|---|---|---|---|
| **Captar** (entrega + palabra) | 25 % (5) · TERRENO/PLANOS, CASA, SUITE | 35 % (4) · KIT; SISTEMA en «Mi constructora» | 45 % (6) · KIT | El kit es lo que se vende hoy; 321 capta dueños de terreno |
| **Guardar** | 35 % (7) | 15 % (2) | 20 % (3) | Es la métrica más fuerte (plantas: 12 por 1.000) |
| **Conversar** (pregunta abierta) | 25 % (5) · las noticias | 20 % (2) · opinión | 20 % (3) · noticias | Las noticias no llevan palabra: llevan pregunta |
| **Compartir** | 10 % (2) | 5 % (1) | 5 % (1) | En 321 los carruseles se comparten (3,6–6,5 por 1.000) |
| **Seguir** (series, partes) | 5 % (1) · serie «construyo mi casa» | 25 % (2–3) | 10 % (1) | Byron y AiUDA necesitan audiencia propia (AiUDA: 0 nuevos) |

**Cierre tipo por estilo** (la intención por defecto; la pieza puede usar otra si la mezcla del día lo pide):
| Estilo | Cuenta | Intención | Cierre tipo |
|---|---|---|---|
| Plantas animadas | 321 | **Guardar**; 1 al día **Captar** | «Guárdalo para cuando diseñes tu casa» · «¿Tienes terreno? Comenta PLANOS (o TERRENO) y te digo qué casa te cabe» |
| Planta con personitas | 321 | Compartir | «Envíaselo a quien siempre llega tarde al baño» |
| Maestro José · Por dentro en 3D | 321 | Captar · Guardar | «Comenta TERRENO y te digo qué se puede construir en el tuyo» · «Guárdalo antes de construir» |
| Dúo de pizarra | 321, AiUDA | Conversar | «¿Tú con quién estás? Dímelo en comentarios» |
| Cartoon en penumbra (serie) | 321 | Seguir | «Sígueme: mañana la parte 2» |
| Noticias (todas las cuentas) | todas | Conversar | «¿Cómo te afecta esto? Te leo» (sin palabra) |
| Carruseles de 321 | 321 | Compartir · Guardar | «Mándaselo a quien está por comprar» |
| Piezas del kit (todas) | AiUDA, Byron | Captar | «Comenta KIT y te mando el kit con un reel de muestra» |
| «Mi constructora funciona con este sistema» | Byron, AiUDA | Captar | «Comenta SISTEMA y te muestro el mío por dentro» |
| Interfaz nocturna · Interfaz tutorial | AiUDA | Guardar | «Guárdalo: lo vas a usar el lunes» |
| Crónica vectorial nocturna | Byron | Seguir · Conversar | «Sígueme, mañana cuento cómo terminó» · «¿Tú qué habrías hecho?» |

**Tabla de cada lunes** (por cuenta e intención; la arma el dashboard de atribución y la lee la revisión del lunes):
| Cuenta | Intención | Piezas | Alcance total | Métrica por 1.000 (mediana) | Meta (mediana de las 4 semanas previas) | Mejor pieza | Peor pieza | Semanas bajo la meta | Decisión |
|---|---|---|---|---|---|---|---|---|---|
Métrica de cada intención: Captar → comentarios con palabra, privados enviados, leads con pieza y $ cobrados · Conversar → comentarios ·
Guardar → guardados · Compartir → compartidos · Seguir → seguidores nuevos de la cuenta el día de la pieza.
**Regla:** 2 semanas seguidas bajo la meta → cambia el cierre o la intención de ese estilo; sobre la meta → se repite y gana cupo.
Con menos de 5 piezas por celda: «muestra insuficiente», no se decide.

## 2026-11-20 (noche) · Respuesta de CONTENIDO a las dos órdenes del 20-nov (comprobada en main, 1aabf23c y a59defd9)
- Palabra obligatoria: sin palabra la pieza no se aprueba, ni sola ni a mano. La pieza 54348235 (321) quedó reprogramada para el 20-nov a las 15:30.
- Puente: los reels de plantas de 321 cierran con TERRENO. PLANOS quedó registrado como propuesta; **su mensaje privado espera el «dale» de Byron**
  (Marketing → Recursos).
- **REELS en el catálogo apunta al kit, no a la fábrica:** AiUDA y Byron quedan con KIT (SISTEMA solo en «Mi constructora»). Antes de
  aprobar el catálogo, hay que corregir REELS.
- Turnos desde el 22-nov: AiUDA 9 reels y 1 carrusel (kit 6 y 1), Byron 7 y 1 (kit 3 y 1). Plan Ultra: 53 % el 20-nov, con un ritmo de ≈ 87 % de
  la semana (dentro del tope).
- **Historias de Byron y AiUDA: anulado.** No hay ninguna en la cola (todas las del 20 al 28-nov son de 321), y la producción continua no hace historias. Agregar un turno de historia con KIT sería construir algo nuevo: no se ordena (D4). El cupo útil ya pasó a reels. Se le avisó a la sesión de historias.
- El 21-nov ya estaba producido con las palabras anteriores. **Recomendación:** dejarlo salir, porque cada pieza ya lleva una palabra registrada,
  y medir el cambio desde el 22-nov. Lo decide Byron.

## 2026-11-20 (tarde) · ¿Los 0 comentarios son reales? Sí. Los 0 seguidores, no. Puente a la venta y cupo a reels ordenados
Orden de dirección general (Byron: «la idea es no depender de pauta»). Comprobado hoy contra la API de Instagram (Graph v22.0, mismo
token que el CRM):
| Qué | Instagram dice | El CRM tenía | Veredicto |
|---|---|---|---|
| Comentarios, 3 reels con más alcance por cuenta | 321: 0, 0 y 0 (2.199, 1.750 y 1.588 de alcance) · Byron: 0 (1.269) · AiUDA: 0, 0 y 0 (1.079, 423 y 146) | Lo mismo | **Real** |
| Comentarios de la cuenta, del 13-nov a hoy (`comments`, total) | 321: 7 · Byron: 0 · AiUDA: 0 | 321: 5 | Real (diferencia chica) |
| Comentarios en todas las piezas desde el 6-nov | 3: «Edificio» (321, 19-nov), «Contenedor» (Byron, 8-nov), «Betia pues esa comida tiene fin o no?» (321, 18-nov) | — | **Los 2 con palabra fueron respondidos** en público y por privado; el comentario sin palabra quedó sin respuesta |
| Seguidores nuevos, del 13 al 20-nov (`follower_count` por día) | **321 +27 · Byron +10 · AiUDA 0** (total: 7.357 · 2.702 · 1.630) | 0 por pieza | **Falla de medición:** los reels no traen «seguidores» por pieza en la API; hay que leerlos por cuenta y por día |
| Toques al enlace del perfil, 13-nov a hoy | 0 en las tres | — | Real |
**Lectura:** el problema no es la medición, es que el contenido no pide nada que la gente quiera hacer. 321 llega a ≈ 26.000 personas
en la semana y recibe 7 comentarios. Y AiUDA no sumó ni un seguidor.

**Prueba real del agente en las 3 cuentas:** no puedo hacerla. Comentar desde una cuenta es una acción en redes que no hago; la tiene
que hacer Byron o alguien con otra cuenta (un comentario con KIT en AiUDA, con KIT en Byron y con TERRENO en 321). Lo que sí está
comprobado en datos: los 2 comentarios con palabra de este mes recibieron respuesta pública y mensaje privado.

**Órdenes dadas (CONTENIDO, para la agenda del 21-nov):** en 321, cada reel de plantas cierra con una oferta concreta («¿Tienes terreno?
Escribe PLANOS y te digo qué casa te cabe»; mientras PLANOS no esté aprobado, va con TERRENO). AiUDA y Byron cierran con REELS o KIT y
muestran un reel real del kit. Cupo a reels: Byron 7 reels, 1 carrusel y 3 clips; AiUDA 9 reels, 1 carrusel y 4 clips; 321 sin cambio;
total 45. Historias de Byron y AiUDA, 1 al día cada una. Plan Ultra ≤ ~99 %: si se pasa, primero sale el reel en observación de 321.
**Pedido a atribución** (en su HANDOFF): leer los seguidores nuevos por cuenta y por día (`follower_count`) para el embudo.

## 2026-11-20 · Meta del orgánico = CONVERSACIONES (pauta apagada). Foto del embudo, regla de cupos y órdenes dadas
Orden de dirección general (Byron, 20-nov: pauta «todavía no»). Hubo 29 leads del 10 al 12-nov con pauta; desde el 13-nov, uno al día o
menos. Mientras no haya pauta, el orgánico se mide por conversaciones, no por alcance.

**Foto del embudo, 13-nov → 20-nov al mediodía** (`publicaciones_programadas` publicadas, `lead_activities` con origen `palabra_clave`,
`leads`; día de Ecuador):
| Paso | Cifra | Nota |
|---|---|---|
| Piezas publicadas | ≈ 143 (321 93 · Byron 17 · AiUDA 18; ≈ 18/día) | 4 sin palabra clave en `parametros` |
| Comentarios con palabra clave | **2** (ECUADOR el 18-nov, EDIFICIO el 19-nov) | Ninguno con CASA, SUITE, TERRENO, SISTEMA, GUIA, PROYECTO ni KIT |
| Conversaciones en WhatsApp desde una pieza | **sin dato** | El `(Ref: …)` llega en el texto; falta contarlo por día |
| Leads nuevos | 5 (4 Instagram, 1 sitio) | **0 con `pieza_codigo`** |
**Lectura:** la cadena se rompe en el primer paso: casi nadie comenta la palabra (2 de 143 piezas). Antes de producir más, cada pieza
tiene que pedir una sola acción, clara y visible desde el primer segundo, no solo en el cierre.

**Regla de cupos por conversaciones (vale desde el 20-nov; la aplica la revisión de los lunes):**
1. A los 7 días de datos por estilo y cuenta, un estilo con **0 conversaciones** (comentario con palabra o WhatsApp con su Ref) pierde la
   mitad de sus turnos, y el que tenga más conversaciones por pieza se los lleva.
2. Si después de otros 7 días sigue en 0, sale del plan de esa cuenta y se archiva.
3. Con muestra chica (menos de 10 piezas del estilo en la semana) no se decide: se dice «muestra insuficiente».
4. El alcance por pieza sigue sirviendo solo para cortar estilos muy flojos (< 0,5×). El cupo lo mandan las conversaciones.
5. El tope del plan Ultra (~99 %) no cambia: los turnos se mueven entre estilos, no se suman.

**Pieza con error de hoy en 321** (`54348235…`, Cartoon en penumbra, 07:00 de Quito): «Reel timeout» en los 6 intentos. El video está bien
(h264, 1080×1920, 69 s, 14 MB). Es el publicador: espera poco a que Instagram procese el reel. Desde el 6-nov hubo **54 piezas** con
«Reel timeout»; casi todas salieron al reintentar, pero esta agotó los 6. Orden de reprogramarla a CONTENIDO y de arreglar la espera
al publicador (`marketing.md`).

**Órdenes dadas:** CONTENIDO (una sola acción con palabra en cada pieza; reprogramar la pieza) · Atribución (embudo diario a las 18:00 en
el dashboard; sumar KIT, REELS y las palabras del catálogo al contador) · publicador (espera del reel).

## 2026-11-19 (noche, 6) · CARGADO por CONTENIDO (comprobado, 8cd0f80a): encargos 20-nov → 13-dic, AiUDA 4+2 y Byron 2+1 al día, palabra KIT,
precio leído del catálogo, 7 muestras reales del kit en cada pieza, todas con aprobación manual (Byron). 10 estilos nuevos pedidos (uno por
referente), por aprobar. Primeras piezas del kit: 21–22 nov.
### Orden dada: bombardeo orgánico del kit de $25 (AiUDA y Byron, dentro de las 45)
Orden de dirección general («Publicamos el kit de $25, pero bombardeamos…»). La orden a CONTENIDO está en `marketing-estrategia-contenido.md`
§«bombardeo orgánico del kit». Por día: AiUDA 4 reels y 2 carruseles, Byron 2 reels y 1 carrusel; palabra **KIT** hasta que la sesión del
kit registre la suya. Se copian el formato y la estructura de las 10 referencias, no sus videos, música, textos ni marca. Cada referencia
útil se vuelve un estilo nuevo, y eso además resuelve la falta de estilos de AiUDA y Byron. Indicador: comentarios KIT, ventas del kit ($)
y quién sube a la fábrica o al Sistema. **Revisión del 23-nov:** piezas del kit publicadas, su × frente a la mediana y los comentarios KIT.

## 2026-11-19 (noche, 5) · 45 al día CARGADO por CONTENIDO (comprobado en main, 98e9ad3f)
Cargado el 19-nov a las 20:20 (Ecuador): 321 9 reels y 6 carruseles (con las noticias), AiUDA 6 y 4, Byron 5 y 3; 30 piezas en la cola de
la PC; el cron corre 4 veces al día. **Primer día completo: 21-nov** (el corte de 7 días cubre 21–27 nov y va en la revisión del 30-nov).
El plan Ultra estaba en 36 % el 19-nov. Clips y yapping: 0 (falta material de Byron). **Límite:** AiUDA y Byron tienen tantos estilos de
reel como turnos, así que cada estilo sale todos los días y no hay margen para la anti-repetición ni para cortar uno flojo. Byron tiene
que asignarles más estilos (Biblioteca → Estilos → «Solo en…»). En la revisión del 23-nov: ver si los estilos que se repiten a diario bajan.

## 2026-11-19 (noche, 4) · Byron aprobó la opción (c): 45 al día y luego 55 (LEER en la revisión de los lunes)
Byron, vía dirección general, textual: «Sí, 45 y luego 55». Desde ya 45 al día a $0 (20 reels, 13 carruseles, 12 clips o yapping); se sube
a 55 con clips y yapping cuando haya material. Reparto cargado: **321 20 · AiUDA 14 · Byron 11** (proporcional a 25/18/12). La alerta
es: alcance total por cuenta o conversaciones por palabra clave −30 % durante 7 días. No se piden los US$ 660 al mes por API hasta tener
7 días de datos. Órdenes en `marketing-estrategia-contenido.md` §«CARGAR 45 al día» y `marketing.md` §«Ajuste a la orden de publicar».
**Para las revisiones de los lunes:**
- **23-nov:** comprobar que se cargó; piezas publicadas por día y por cuenta frente a 45; % del plan Ultra (tope ~99 %, lo anota CONTENIDO);
  clips o yapping que salieron de verdad.
- **30-nov: primer corte de 7 días para dirección general.** Alcance total por cuenta por día frente a la semana anterior (base: 3–9 nov
  y 12–18 nov), alcance por pieza por estilo (cortes), conversaciones por palabra clave (si la atribución ya existe; si no, «sin dato»),
  % del plan Ultra y si se justifica pedir API. Ajustar el reparto 20/14/11 con esos datos. Ojo: la semana incluye Black Friday
  (hasta el 27-nov) y el apagado del 28-nov; se dice al comparar.

## 2026-11-19 (noche, 3) · Capacidad para 55 al día: lo que midió CONTENIDO y recomendación
Fuente: `marketing-estrategia-contenido.md` §«Respuesta de CONTENIDO a la orden de volumen de 55 al día» (c3475acd). Hoy hay 11 piezas
al día planificadas. El plan Ultra va en 36 % a los 3,7 días; las sesiones de trabajo usan ≈ 56 % de la semana. La mezcla propuesta
(27 reels y 16 carruseles) llega a ≈ 113 %: no cabe desde el 23-nov. Lo que sobra por API cuesta ≈ US$ 660 al mes, y Byron decidió no
pagar APIs. Clips y yapping no usan el plan (Whisper local + Gemini); su límite es el material de Byron, sin medida todavía.
**Recomendación del plan estratégico (decide Byron):** opción (c), **45 al día desde ya** (20 reels, 13 carruseles y 12 clips o
yapping ≈ 99 %, $0). Se llega a 55 sumando 10 clips o yapping más cuando haya material (también $0). No la (a): pasa reels a
carruseles y en 321 el carrusel alcanza ≈ 6 veces menos (mediana 118 contra 672 del reel). La (b) recorta las sesiones de trabajo y no
es decisión de este plan. Los US$ 660 al mes por API no se piden: primero 7 días de datos de alcance total y conversaciones con 45 al día.

## 2026-11-19 (noche, 2) · Volumen de 55 publicaciones al día: datos, reparto propuesto y órdenes dadas
Orden de dirección general. Byron, textual: «mandamos 55 publicaciones en un día. Ese volumen quiero. No tuvimos ninguna alerta ni
restricción ni nada de Meta. TikTok por Zernio».

**Lo que pasó el 10 y el 11-nov** (`publicaciones_programadas` publicadas, día de Ecuador; `metricas_piezas`, piezas de más de 48 h):
| Día | Publicadas | Alcance total 321 | Alcance promedio por pieza 321 | Byron (promedio) | AiUDA (promedio) |
|---|---|---|---|---|---|
| Días normales 3–9 nov (≈10–15/día) | 8–15 | 1.419–3.649 | 403–806 | 55–186 | 3–84 |
| 10-nov | 44 | 2.203 (19 piezas) | 116 | 49 | 21 |
| 11-nov | 54 | 6.461 (30 piezas) | 215 | 71 | 28 |
| 14 y 16-nov (14–15 piezas en 321) | 16–18 | 7.576 y 9.003 | 505 y 643 | 521 y 276 | 132 y 607 |
- El 10 y el 11 fueron sobre todo **subidas a mano** (39 posts y 15 reels manuales) y 20 piezas de los anuncios de Byron publicadas en orgánico.
- **Lectura:** Meta no restringió nada (lo dice Byron; no hay dato de restricciones en el sistema). Con 30 piezas, 321 duplicó su alcance
  total del día, pero cada pieza alcanzó un 70 % menos. El 14 y el 16, con la mitad de piezas, el alcance total fue mayor que el 11.
  Lo que mueve el alcance es la calidad del estilo; el volumen suma, pero cada pieza rinde menos.
  Conversaciones por día: **sin dato** (falta el contador de palabra clave; lo hace la sesión de atribución).
- **Consecuencia para el indicador 6 de dirección:** con 55 al día el alcance por pieza va a caer más del 30 % desde el primer día
  (pasó el 10 y el 11). **Propuesta:** el aviso se dispara si caen un 30 % durante 7 días el **alcance total por cuenta** o las
  **conversaciones por palabra clave**. El alcance por pieza se sigue mirando para cortar estilos. Lo decide dirección.

**Reparto propuesto de las 55 al día (decide Byron).** Criterio: 321 tiene el alcance (mediana de reels 672) y AiUDA es la estrella en dólares.
| Cuenta | Al día | Mezcla | Tope oficial de Instagram (50 en 24 h por cuenta, `content_publishing_limit`) |
|---|---|---|---|
| 321 | 25 | 10 reels · 6 carruseles · 4 clips/yapping · 5 noticias | Sobra margen |
| AiUDA | 18 | 7 reels · 4 carruseles · 4 clips/yapping · 3 noticias | Sobra margen |
| Byron | 12 | 5 reels · 3 carruseles · 4 clips/yapping | Sobra margen |
Las historias van aparte (3–4 por cuenta). Los reels de los estilos cortados no se usan para llegar a la cifra. Si a los 7 días el
alcance total de una cuenta no subió, se le pasan sus turnos a la cuenta que sí subió.

**Qué existe hoy (leído en el código):** Instagram publica las tres cuentas. Facebook publica una sola página (`META_PAGE_ID` en
`api/post-pro/publish`). **No hay código** de YouTube ni de Zernio/TikTok. Hay motor de clipping/yapping (`marketing.md` §0.53).
Canales de YouTube y cuentas de TikTok de las marcas: **sin dato** de si existen; Byron dijo «el tema de las páginas lo resuelvo y te aviso».

**Órdenes dadas (sección nueva arriba en cada archivo):**
- **CONTENIDO** (`marketing-estrategia-contenido.md`): volumen por cuenta, mezcla, clips y yapping como fuente, anti-repetición y medir
  la capacidad del plan Ultra. Lo que no quepa vuelve aquí con cuántas piezas faltan y su costo por API, **antes de gastar**.
- **Publicación en todas las redes** (`marketing.md`, §«Orden del plan estratégico: publicar en todas las redes»): Facebook para las tres
  páginas, YouTube Shorts y TikTok por Zernio, límites oficiales e indicadores diarios en el dashboard. No hay sesión dueña: le propuse
  a Byron abrir una. La llave de Zernio la pega Byron en Vercel.

## 2026-11-19 (noche) · Órdenes dadas: plan en dólares aprobado por dirección general
**Respuesta de CONTENIDO (comprobada en main, 819045f4 y postpro f81050e):** hechas 1 (palabra fija por destino; GUIA espera la guía),
2 (corte por cuenta; Ilustración plana neón no vuelve: estilo retirado), 3, 5 (3 encargos en Byron y 2 en AiUDA) y 6 (8 guiones en
`youtube-guiones-largos.md`). Pendiente: 4 (guía de AiUDA, la aprueba Byron) y reiniciar el estudio local para el motor nuevo (regla 7:
lo hace la sesión dueña del estudio, entre trabajos). ADS y atribución: sin respuesta todavía.
Dirección general aprobó el plan («vamos haciendo mientras vamos decidiendo»; «no te olvides de tomar acción sobre el rendimiento actual
del contenido»). Órdenes escritas, sección nueva arriba en cada archivo, y avisadas por mensaje:
- **CONTENIDO** (`marketing-estrategia-contenido.md`): palabra clave por destino · corte de estilos bajo 0,5× (con tabla medida hoy) ·
  regla anti-repetición · embudo de ebooks y guía de AiUDA · «Mi constructora funciona con este sistema» · guiones del canal largo de
  YouTube (8 guiones, 2 series).
- **ADS** (`anuncios.md`): palabra clave en el texto a WhatsApp · indicador semanal en dólares · creativos solo de ganadores orgánicos ·
  anti-repetición. No toca presupuesto ni cuenta.
- **Atribución** (`marketing-atribucion-plan.md`): contador de palabra clave por pieza · `citas` con `pieza_codigo` · monto al cobrar.
  No hay sesión de atribución abierta: la orden queda en su HANDOFF y se propone una sesión.
- **No se ordena:** páginas temáticas ni cuentas nuevas (Byron: «el tema de las páginas lo resuelvo y te aviso»); anticipo del setup y
  fila del Sistema en `catalogo_aiuda` (las presenta dirección a Byron).

**Corte medido (19-nov; alcance ÷ mediana del tipo en su cuenta, >48 h, desde el 1-sep):** 321 reels, mediana 672: se cortan Infografía
de papel 0,37× (10), Maqueta en corte 0,34× (9), Editorial con interfaces 0,16× (3) y sin estilo 0,19× (16). Byron reels, mediana 137,5:
sin estilo 0,20× (5). AiUDA reels, mediana 107: Maestro José 0,44× (3) y sin estilo 0,05× (6). Ganadores: 321 Planta con personitas 1,92×,
Plantas animadas 1,88×, Por dentro en 3D 1,83×; Byron Crónica vectorial nocturna 2,47×; AiUDA Dúo de pizarra 10,08× (1 pieza).
Script: scratchpad `estilos.mjs` de esta sesión (`metricas_piezas` + `publicaciones_programadas`).

## 2026-11-19 (tarde) · Plan en DÓLARES (19-nov → 17-dic) · ENTREGADO A DIRECCIÓN, sin órdenes todavía
> Respuesta a la orden de dirección general de abajo. **Estado: propuesta para dirección y Byron. No se ha ordenado nada a CONTENIDO ni
> a ADS.** Reemplaza al plan del 16-nov en lo que choque. Meta sin pagar → todo orgánico; Black Friday sin pauta.
> Fuentes leídas hoy: `leads`, `citas`, `cobros`, `catalogo_aiuda`, `ebook_libros`, `ebook_productos`, `ebook_ventas`,
> `academy_inscripciones`, `metricas_piezas`, `direccion-general.md`. Regla C: lo que falta se dice que falta.

### 1. La cadena en dólares y lo que hoy se puede medir
| Eslabón | Dónde se registra | Dato hoy | ¿Se mide por pieza? |
|---|---|---|---|
| Pieza | `publicaciones_programadas` + `metricas_piezas` | 313 piezas en noviembre (dirección) | Sí (alcance, guardados, compartidos) |
| Conversación | comentario con palabra clave / DM / WhatsApp | **sin dato por pieza**: los comentarios con palabra clave no se cuentan en ninguna tabla | **No** |
| Lead | `leads.pieza_codigo` | 3 leads con pieza (R-V9RP ×2, C-DVT4) desde el 15-oct | Parcial |
| Reunión | `citas` | 5 citas creadas en noviembre (3 confirmadas, 2 canceladas) | **No**: `citas` no guarda la pieza de origen |
| Venta ($) | `leads.monto_cerrado`, `cobros` | **0** ventas con monto; 0 cobros pagados; 0 en `ebook_ventas`; Academy 10 inscripciones, 0 pagadas | **No** |

**Para cerrar la cadena faltan tres datos** (pedido a la sesión de atribución, no a contenido):
1. **Contador de palabra clave por pieza:** cada comentario o DM con la palabra de una pieza = una fila (pieza, red, fecha, lead si se
   crea). Sin esto no existe el indicador principal de contenido.
2. **`citas` hereda `pieza_codigo` del lead** al agendarse.
3. **`monto_cerrado` y `fecha_cierre` al cobrar** (dirección ya lo ordenó por cobros; sin eso, todo el embudo termina en «sin dato»).

**Indicador principal semanal (por marca y por pieza):** conversaciones con palabra clave → leads calificados → reuniones → $ cobrados.
El alcance × mediana pasa a indicador secundario (sirve para elegir estilo, no para decidir si una pieza sirvió).

### 2. Cuánto hace falta para los $20.000 al 19-feb-2027 (cuentas, no promesas)
| Fuente | Precio (origen) | Lo que entra a Byron | Cuántos |
|---|---|---|---|
| Sistema de Gestión IA (AiUDA, modelo Tech Montes) | Setup $3.500 a 24 meses + $150/mes (Byron, `direccion-general.md`) | **Caja real: $145,83/mes de setup + $150/mes = $295,83/mes por cliente**; valor del contrato a 24 meses: $7.100 | Meta 4 en 90 días |
| Obra de cargotectura (321) | Módulo 60 · 4 suites · Lujo · Sierra $47.862 (`docs/46`) | Utilidad $7.977 (`docs/46`) | — |
| Glamping Mafer / cabaña Nono (321) | $117.664 / $28.000 | ≈ $19.600–27.100 / ≈ $4.700 (dirección) | Ya abiertos |

**Lectura:** si el setup se cobra a 24 meses, **4 instalaciones dejan $1.183/mes, no $14.000**. Con instalaciones escalonadas en 90 días,
a febrero entran unos $2.000–3.500 de caja (depende de la fecha de cada firma). **Los $20.000 a febrero solo salen con una obra de 321
cerrada** (una sola utilidad de Módulo 60 ya son $7.977) **o con setups cobrados de contado o con anticipo.**
Propuesta para Byron (decide él): ofrecer el setup con **anticipo del 30–50 %** o descuento por pago de contado. Así 4 instalaciones sí
mueven la meta. El contenido no cambia el precio: cambia cuántas reuniones hay.
Nota de precio único: el «Sistema de Gestión IA a $3.500 + $150» **no existe en `catalogo_aiuda`** (el paquete más cercano, CRM IA
Gerencial, figura en $12.000 + $650). Falta una fila con ese precio para que agente, Creator y piezas lean el mismo número.

### 3. Qué publica cada marca y con qué fin en dólares
**Regla para las tres: toda pieza cierra con UNA palabra clave** que abre la conversación con el agente de su marca (y el WhatsApp de su
marca). La palabra se escoge por destino, no por pieza, para poder contarla:

| Marca | Destino que cobra | Palabras clave (una por destino) | Mezcla semanal |
|---|---|---|---|
| **AiUDA** (estrella) | Diagnóstico → reunión con Creator → Sistema de Gestión IA | **SISTEMA** (quiero el sistema / diagnóstico) · **GUIA** (ebook gratis de IA) | 7 reels (18:00) · 3 carruseles · historia diaria con el reel |
| **Byron** | Reunión con Byron (consultoría IA y desarrollo inmobiliario) | **SISTEMA** (IA, mismo agente y WhatsApp de AiUDA) · **PROYECTO** (desarrollo inmobiliario → 321) | 7 reels (19:00; propuesta: 4 IA / 3 inmobiliario, hoy la ficha dice 2 de 3 inmobiliario) · **PROYECTO** llega al WhatsApp de Byron (el de AiUDA): falta decidir si el agente lo pasa al de 321 · 3 carruseles · historias |
| **321** (sube) | Calculadora de cargotectura → videollamada → reserva $600 / obra | **CASA** (calculadora y llamada de cargotectura) · **SUITE** (Split y diseño) · **TERRENO** (aportantes y desarrollo) | 14 reels (12:00 y 20:00, Plantas sigue de motor) · 7 carruseles · historias BF hasta el 27-nov · noticias (solas) |

Contenido que vende el Sistema de Gestión IA (Byron y AiUDA), con prueba:
1. **«Mi constructora funciona con este sistema»** (Byron, primera persona): pantallas reales del CRM de 321 haciendo un trabajo con
   cifra medida (respuesta a un lead a las 2 a. m., cotización en minutos). Las cifras salen del sistema, no del guion.
2. **Demostraciones con cifra** (AiUDA): el patrón que ya rindió 8,9× («practicante dentro de tu Excel») y 5,2× («1 min 43 s»).
3. **Casos de clientes** (Tech Montes, Fagal, VIP Laundry…): **solo con acta, autorización escrita y métricas** (`docs/47` §5). Hoy
   ninguno tiene las tres completas en el CRM → **sin casos publicables** hasta que Byron las consiga. Primero: Tech Montes.
4. **El dolor del dueño** («no sé qué hace mi equipo», «los leads se enfrían») resuelto por una pieza del sistema.

321 sube (mismo volumen: 2 reels y 1 carrusel al día, más conversaciones por pieza): Plantas sigue a las 20:00 con 1 de cada 3 sobre
cargotectura (orden del 16-nov, ya aplicada por CONTENIDO); el reel de las 12:00 queda para obra bien hecha y servicios, con CASA,
SUITE o TERRENO. «Sube» = más conversaciones por pieza, no más piezas: la fábrica ya publica 313 al mes.

### 4. Páginas y canales para monetizar (investigación: dirección general, `direccion-general.md` §«2026-11-19 (11)»; no se repite)
**Lo que vale para el plan:** solo YouTube paga por vistas a una cuenta de Ecuador (Facebook por invitación; TikTok solo con un socio
residente real; Instagram sin programa abierto). Shorts: $0,04–0,33 por cada 1.000 vistas; largos educativos con audiencia de EE. UU.:
$15–18 (air.io, según dirección). 1 M de vistas de Shorts al mes ≈ $40–230: **no llega a los $20.000**. Riesgo: YouTube y Meta
desmonetizan el canal entero por contenido «repetitivo o en masa». Hoy ninguna cuenta nuestra está cerca del umbral (321: mediana 461
por reel, mejor 8.930).

**Plan (decide Byron):**
| Qué | Para quién | Qué publica | Frecuencia propuesta | Embudo |
|---|---|---|---|---|
| **Canal de YouTube de videos largos** (8–15 min, educativo) | Migrantes en EE. UU. y dueños de negocio | Dos series que no se cruzan: «Construir e invertir en Ecuador desde EE. UU.» (321) e «IA para tu negocio» (AiUDA) | 1 largo por semana, alternando serie (sin dato de producción: lo confirma CONTENIDO) | Enlace en la descripción y comentario fijado a la palabra: **CASA/TERRENO** → 321 · **GUIA/SISTEMA** → AiUDA |
| **Shorts de la fábrica** en ese canal | Mismo público | Los reels que ya salen, recortados como entrada al largo | Los que ya se producen ($0 extra) | Cada Short enlaza al largo de su serie |
| **Plantas con humor** (página temática) en las 4 redes | Latinoamérica | Plantas animadas (2,74×, mejor 19,4×) | Lo que ya produce la fábrica | **CASA** → ebook de contenedores → 321 |
| **IA que trabaja por ti** (página temática) en las 4 redes | Dueños de negocio | Demostraciones con cifra (8,9× y 5,2× en AiUDA) | Lo que ya produce la fábrica | **GUIA** → ebook de AiUDA → Sistema |
| **Invitación de Facebook** para las páginas que ya existen | — | — | Una vez ($0) | — |
Por qué el largo: es donde está el pago alto ($15–18 contra $0,04–0,33) y donde la persona ve 10 minutos antes de escribir, que es lo
que necesita un setup de $3.500 o una obra. El largo es contenido, no código: cabe en D4.

**Regla anti-repetición para la fábrica (orden a CONTENIDO cuando haya «dale»):**
1. Cada pieza tiene su **situación propia** (quién, qué está en juego, qué sale mal) y su **final propio**. «Misma situación, mismo final»
   con otro texto es repetición.
2. Una misma situación no vuelve en la misma cuenta en **30 días**; un mismo final, no más de **2 veces por semana** por cuenta.
3. Lo mismo no se sube igual en dos cuentas o páginas: si va a otra, cambia gancho, voz o situación (la página temática no es copia de
   321 ni de AiUDA).
4. En YouTube, cada largo tiene guion propio (no se encadenan Shorts) y cada Short lleva un dato o un giro que no esté en otro.
5. Control: CONTENIDO revisa la semana antes de programar y marca las piezas que repiten situación o final; las que repiten se rehacen,
   no se suben. Indicador semanal: piezas rehechas por repetición (meta: que baje).

Medición a 30 días por página o canal: seguidores, vistas y conversaciones con su palabra clave. Si una página no trae conversaciones
en 60 días, se cierra. El pago de YouTube es un extra de largo plazo, no parte de los $20.000.

### 5. Embudo de ebooks (de gratis a pagado), reusando el Estudio de ebooks y la Biblioteca de Academy
Inventario real (`ebook_libros`): «Construye tu casa con contenedores en Ecuador» **listo** (31 páginas, costo $0,117, falta Hotmart);
«Desarrollo inmobiliario para novatos» **en redacción**; «Haz millones con IA en Ecuador» **en esquema**. Ventas: 0.

| Marca | Gratis (palabra clave → agente lo entrega → lead con datos) | $3–9 | Producto que cobra |
|---|---|---|---|
| **321** | «Casa con contenedores en Ecuador: decisiones clave» (ya listo) → palabra **CASA**; el agente pide ciudad, terreno sí/no, plazo | «Desarrollo inmobiliario para novatos» ($9, cuando se termine) | Obra de cargotectura / reserva $600 / aporte de terreno |
| **Byron** | «Primero vendo, después construyo: el guion de llamada» (ya existe como regalo de los anuncios de Byron) → **PROYECTO** | «Haz millones con IA en Ecuador» ($9) — es de la línea IA: **se vende por AiUDA** | Consultoría / reunión con Creator |
| **AiUDA** | «Guía: tu negocio con IA en 7 días» (nuevo, corto) → **GUIA**; el agente pide rubro, nº de empleados, qué usa hoy | Taller / curso de Academy (`academy_precios`) | Sistema de Gestión IA |

Reglas del embudo: el ebook gratis **no se descarga de una página**: lo entrega el agente por WhatsApp después de 2 preguntas de
calificación (así cada descarga es un lead con datos); el pagado va por Hotmart o el cobro del CRM y queda en `ebook_ventas`. Un ebook
solo se escribe si su producto final existe y tiene precio en el catálogo. Congelamiento D4: lo único nuevo que se construye es la guía
de AiUDA (contenido, no código).

### 6. Calendario (4 semanas)
| Semana | 321 | Byron | AiUDA |
|---|---|---|---|
| 19–23 nov | BF orgánico hasta el 27 (sin pauta) + CASA en todo | «Mi constructora funciona con este sistema» ×2 | Demostraciones con cifra; arranca SISTEMA |
| 24–30 nov | Cierre BF 25–27 · 28-nov apagado · CASA y SUITE | PROYECTO + ebook del guion | GUIA (ebook gratis) en 3 piezas |
| 1–7 dic | Servicios y aportantes (TERRENO) · Fiestas de Quito | Caso Tech Montes si Byron trae la autorización | SISTEMA: dolor del dueño |
| 8–14 dic | Décimo tercer sueldo (entrada, papeles, planos) | Balance de un año construyendo con IA | Décimo: «una habilidad que ahorra horas» |

### 7. Lo que necesita decisión de dirección / Byron antes de ordenar
1. Anticipo o pago de contado del setup (sin eso, 4 instalaciones ≈ $1.183/mes, no $14.000).
2. Fila del Sistema de Gestión IA ($3.500 + $150) en `catalogo_aiuda` (precio único).
3. Palabras clave: SISTEMA, GUIA, PROYECTO, CASA, SUITE, TERRENO (una por destino).
4. Pedido a atribución: contador de palabra clave por pieza y `pieza_codigo` en `citas`.
5. Permiso de Tech Montes para publicar su caso.
6. Abrir el canal de YouTube de videos largos y las páginas temáticas (§4), y en cuáles; pedir la invitación de Facebook.
7. Condición previa: los agentes están caídos desde el 16-nov (OpenAI sin crédito, `direccion-general.md` «2026-11-19 (8)»). Sin agente,
   las palabras clave y el ebook entregado por WhatsApp no funcionan: las órdenes de palabra clave salen cuando el agente conteste.

## 2026-11-19 (2) · Insumo de dirección general para el punto 4 (canales para monetizar): ya investigado, no repetir
Ver `direccion-general.md` §«2026-11-19 (11)». En resumen: YouTube es la única abierta a Ecuador con reglas publicadas, Facebook es por
invitación, TikTok solo con un socio residente real e Instagram no tiene programa abierto. Shorts: $0,04–0,33 por cada 1.000 vistas;
largos educativos: $15–18 con audiencia de EE. UU. Riesgo: contenido repetitivo = canal desmonetizado. Planificar con eso: un canal de
YouTube de videos largos para EE. UU. que alimente los embudos, y los Shorts de la fábrica como entrada.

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
