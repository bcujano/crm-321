# HANDOFF · Cargotectura (landing /cargotectura, calculadora y cotización)

Última sesión: 2026-11-03. Producción: https://crm.321archlab.com/cargotectura (antes /proyectos, redirección permanente) y `/cargotectura/costos`.

## 2026-11-04 · Stellar Suite fuera del sitio
- Byron pidió quitar Stellar Suite. Se sacó de `src/data/galeria-proyectos.json` (carrusel, pie, conteo de «proyectos que ya reciben huéspedes»: ahora 2) y «Ver uno parecido» de Airbnb apunta a Hawkay (`PARECIDO.airbnb`). Las fotos siguen en `public/proyectos/cabina-chimborazo/` porque las usa la campaña Black Friday (`scripts/redes/black-friday-2026`); pendiente de Byron decidir qué hacer con la campaña y los scripts/docs históricos que la nombran.

## 2026-11-03 · Black Friday de cargotectura en toda la web (LEER si tocas la reserva, /cargotectura, el sitio o cotiza.321)

**2026-11-11 (3) · forma de pago 50-30-10-10 (Byron: «50.30.10.10 es lo correcto»), UN solo lugar:** `src/data/calculadora-proyecto.json → pago` (desembolsos 50-30-10-10 con sus hitos). La condición normal ya no se escribe en el catálogo: la arma `src/lib/condiciones-cargotectura.ts` (`condicionesNormales`) con esa forma de pago + `condiciones_detalle` del catálogo (solo `validez_cotizacion_dias: 30` y `descuentos: false`). Texto: «Arrancamos con el 50 % al firmar el contrato e iniciar y el resto por avance de obra: 30 % y 10 % al avance de obra y 10 % a la entrega. Sin descuentos. Tu cotización vale 30 días.» La tarjeta «Forma de pago», «¿Cómo pago?», el PDF y la API (`condiciones`, `condiciones_detalle` con `anticipo_pct`, `resto`, `pagos`, `descuentos`, `validez_cotizacion_dias`) leen de ahí. Desde el 28, el título es «Preguntas frecuentes» y ninguna respuesta habla de reserva. (Lo de «60 %» de abajo quedó sin efecto.)

**2026-11-11 (2) · la reserva es SOLO de Black Friday (Byron: «el precio se congela con la reserva… se reembolsa 100 % dentro de los 10 días… esta metodología solo por Black Friday, normalmente arrancamos con el 60 % de anticipo y sin descuentos»):**
- La reserva y sus bonos (100 % de vuelta en 10 días, precio congelado, se descuenta completa) pasaron a la capa de promoción (`promo.bonos`, etapa «reserva»); la videollamada de 20 min quedó permanente en «antes de comprar».
- Ítem de reserva con `solo_en_promo: true` y `condiciones_normales` («Arrancamos con el 60 % de anticipo al firmar y el resto por avance de obra, sin descuentos. Tu cotización vale 30 días.»); se quitaron `dias_congelado` y `reembolso`. `leerReserva()` devuelve `reservable` y `condiciones`; sin promo, `GET /api/publico/reserva` da `reservable: false`, `monto: null` y el `POST` responde 409.
- Desde el 28-nov: sin botón de reserva; la tarjeta dice «Así arrancamos tu proyecto» con la condición normal y «Quiero arrancar mi proyecto» (WhatsApp); el PDF trae «Cómo arrancamos»; /cargotectura/black-friday redirige.
- Forma de pago (`calculadora-proyecto.json → pago`): 60 % al firmar, 30 % al avance y 10 % a la entrega (antes 50-30-10-10), igual que la cotización formal (`lib/cotizacion.ts`).
- Para el agente, la condición normal también en datos: `condiciones_detalle: { anticipo_pct: 60, resto: 'por avance de obra', descuentos: false, validez_cotizacion_dias: 30 }` (catálogo → endpoint). En cargotectura la validez de 30 días manda; `lib/cotizacion.ts` (15 días por defecto) es la cotización formal de todos los servicios y no se tocó.
- Ver la página en otra fecha sin tocar producción: `FECHA_SIMULADA=2026-11-28T05:00:01Z` al levantar el servidor local (`ahoraServidor()`, ignorado en producción) y el reloj del navegador en esa fecha.
- Capturas: `docs/capturas/black-friday/v7-hoy-*` y `v7-desde28-*` (web y PDF).

**2026-11-11 · bonos en dos capas (Byron: «Dale, implementa»; estrategia en docs/privado/estrategia-bonos-2026-11-11.md):**
- **Una sola lista, en la base:** el ítem de reserva del Catálogo 321. Capa permanente en `especificaciones.bonos_permanentes` (carga `scripts/precios/bonos-cargotectura.mjs`, con respaldo); capa de promoción en `especificaciones.promo.bonos` (`oferta-black-friday-2026.mjs`), que se apaga sola el 28-nov 00:00. Reglas en `src/lib/bonos-cargotectura.ts` (`leerBonosPermanentes`, `listaBonos`, `porEtapa`, `valorBono`). Cada bono: etapa (antes / reserva / firma / despues), texto, miedo que quita, `codigo` del catálogo (precio en vivo) o `etiqueta`, `ayuda` (glosario), `puntos`, `enlace`. «{dias}» = días de la reserva.
- **Permanente (13):** antes: calculadora, proyección de renta, lista de papeles del terreno (texto general de Ecuador, **lo revisa Byron**); reserva: 100 % de vuelta en 10 días, precio congelado, se descuenta completa, videollamada de 20 min con el equipo; firma: estudio de mercado básico ($1.500), inspección preentrega (mín. $350), obra en vivo, suite publicada con reel, kit de Airbnb; después: $500 por referido con contrato firmado. **Promoción (BF):** 3 meses de Airbnb sin comisión (+ descuento 10 %/5 % y precio 2026, que ya son campos de la oferta).
- **La reserva normal** (sin oferta) quedó igual que la aprobada: 10 días y 100 % de vuelta (`dias_congelado`, `reembolso`, `incluye`); antes decía 30 días sin reembolso.
- **Obras:** `/obra-publica/{token}` solo muestra (fases, registros, fotos); **no** tiene comentarios ni preguntas del dueño ni el informe del taller. No se promete comentar; el informe del taller se dice «al terminar la fabricación» (lo entrega el equipo).
- **Quién la lee:** /cargotectura (sección `#bonos`, plegable por etapa en celular), la tarjeta de reserva (lo de «al reservar» y la pregunta «¿Qué recibo además?»), /cargotectura/black-friday («Bonos de Black Friday» y «Además, siempre»), el PDF («Lo que recibes con 321») y `GET /api/publico/reserva → bonos` (para el agente: cada bono con `capa` permanente/promocion y, la promo, `promo` y `termina`).
- Texto público: el foco es el servicio («el equipo de 321»); la tarjeta «Hablas directo con el CEO» pasó a «Te acompaña el equipo de 321».
- Capturas: `docs/capturas/black-friday/v6-*.png` y `v6-cotizacion.pdf`.

**2026-11-11 · fuera la factibilidad de los bonos (Byron: «quita factibilidad de cargotectura»):** la oferta del catálogo ya no la trae (5 bonos: videollamada con el CEO, estudio de mercado básico, inspección preentrega, 3 meses de Airbnb sin comisión, suite publicada; «valen al menos» $1.850). La web la deja de mostrar sola (todo sale de la oferta). **Promesa cumplida:** quien reserve citando una pieza ya publicada que ofrecía la factibilidad, la recibe igual (las piezas publicadas no se borran). Las piezas de redes que faltan las corrige su sesión dueña (solicitud en `black-friday-redes.md`).

**2026-11-04 · resumen de 20 segundos (pop up, Byron: «el atajo al grueso»):** `components/proyectos/ResumenPagina.tsx`. Aparece a los 4 s, una vez por visitante (`localStorage cargotectura_resumen_visto`); botón «Resumen» abajo a la izquierda para reabrirlo. Para qué, para quién, 4 números (lujo < $700/m², % menos que tradicional, semanas, proyectos con huéspedes), el ejemplo más rentable de `calculadora-proyecto.json → resumen.ciudad` (hoy Cumbayá: Módulo 60 · 4 suites de 15, $47.862 + IVA, $1.441/mes con 321, 31,4 %, 3,3 años; `ejemploMasRentable()`, mismo cálculo y escenario que la calculadora), la oferta y 3 botones fijos al pie. Mide `resumen_abierto`, `resumen_cta`, `resumen_cerrado`.

**2026-11-04 · correcciones de Byron en producción (celular):**
- Pantalla final de la animación: en celular el Black Friday va DENTRO del bloque de abajo (`BloqueBF chico`), no flotando: ya no se monta sobre «Así termina un contenedor»; botones más compactos y sin «Quiero cotizar» en celular (lo cubre el botón flotante).
- Sección Black Friday: después de la cuenta regresiva todo va plegado («Ver lo que incluye»): 1.161 px plegada frente a 2.677 px abierta en un celular de 390 px.
- `<Ayuda>` (todo el CRM): la tarjeta va al body (portal, `@types/react-dom` agregado), se ubica dentro de la pantalla (lado, arriba/abajo, pegada al borde si no cabe) y no hereda mayúsculas; en celular el toque abre y otro toque afuera cierra.
- La franja fija de Black Friday publica su alto en `--bf-franja`; el dibujo pegado de la calculadora (celular y PC) se corre ese alto.
- Gráfico «Lo que acumulas»: la raya es `renta.inversion` (lo mismo que usa «Recuperas en»; con tipos mezclados, solo la parte de renta). Antes era todo el proyecto y no cruzaba en el punto.
- FAQ «¿Puedo verlo antes?»: «con Byron Cujano» (`EMPRESA.directorNombre`), sin título ni cargo; solo ahí.
- Modelos listos: precio vivo del catálogo (`producto` en galeria-proyectos.json; lujo, ciudad más barata, + IVA) y su Black Friday por tamaño (Cabaña 30 −5 %, Casa de campo 120 −10 %).

**PUBLICADO (2026-11-03, con el «dale» de Byron):** CRM en main `6f16774` (etiquetas `bf-web-antes` / `bf-web-publicado`) y cotiza.321 en main `dfafac6` (`bf-antes` / `bf-publicado`). Comprobado en producción: /cargotectura (PC y celular, sin errores), /cargotectura/black-friday, el aviso del sitio de 321 y cotiza.321; PayPhone activo. Se apaga solo el 28-nov 00:00 de Ecuador. Los agentes (WhatsApp y redes) los encienden sus sesiones, bf-agente y bf-redes, por orden de Byron.

**MÁS RECIENTE (2026-11-03, noche 5) — ahorro SIN IVA (COMERCIAL):** el ahorro de Black Friday se dice sin IVA en todas partes, igual que los privados de bf-redes y el agente: «ahorras $4.968 + IVA» (módulo 60 m² de 4 suites en Montañita, $49.679 × 10 %, redondeado una sola vez). Los totales con IVA siguen bajando también su IVA (`ahorroOferta(...).conIva`, solo para restar; nunca se muestra como ahorro): precio con Black Friday $53.706, igual que antes. Web, PDF, cobro, WhatsApp, nota del lead, glosario, condiciones y cotiza.321.

**MÁS RECIENTE (2026-11-03, noche 4) — Byron cambió la oferta; manda sobre todo lo de abajo:**
- **Descuento por tamaño de módulo**, en la configuración (`promo.descuentos: [{desde_m2: 30, pct: 5}, {desde_m2: 60, pct: 10}]`, cargado con `oferta-black-friday-2026.mjs --aplicar`, respaldo en Documents/respaldos-crm321). A cada módulo le toca el tramo más alto que alcanza, sobre su precio vigente con flete (sin IVA), más el IVA que deja de pagar. **Los extras no llevan descuento** (se dice en condiciones y glosario). Reglas: `ahorroOferta`, `cuentaDeCotizacion`, `ahorroDeConfig`, `etiquetaPct`, `fraseDescuento`, `textoTramos` en `lib/oferta-reserva.ts`. Ejemplo real: 60 m² lujo Montañita $49.679 + IVA → «Black Friday −10 % · Ahorras $4.968 + IVA» (antes $5.713 con IVA; ver noche 5).
- **Fuera «$600 vale $1.200»** de todo: `valor_reserva` ya no existe. La reserva vuelve a ser $600 que se descuentan completos al firmar. Sin el bono «+$600»; «Valen al menos» = solo bonos ($1.909). Titular: «Hasta 10 % de descuento».
- La reserva manda sus módulos (`config.modulos`, `subtotal`, `iva`) para que el cobro, la página de pago y el WhatsApp digan el ahorro de SU proyecto; sin módulos solo el «hasta» (regla C).
- **Un solo botón de pago** otra vez («Reservar $600» despliega tarjeta y transferencia).
- **Pantalla final de la animación** rehecha en clave editorial: sin caja, velo oscuro, «Hasta 10 % de descuento» en serif grande y «Hasta el 27 de noviembre de 2026» en latón. El contenedor rotulado (A) sigue.
- **Para inversionistas:** los dos botones al pie, mismo alto (60 px) y ancho (250 px; ancho completo en celular).
- cotiza.321 (rama `claude/black-friday`): misma cuenta por módulo (`lib/oferta.ts`), aviso «Hasta 10 % de descuento».
- **Agente de WhatsApp (`lib/oferta-agente.ts`, de bf-agente):** todavía pide `valor_reserva`; con la oferta nueva queda en «sin dato» (no dice nada falso) hasta que esa sesión lea `descuentos`.
- Capturas: `docs/capturas/black-friday/v2-*.png`.

**MÁS RECIENTE (2026-11-03, noche 3) — Black Friday dentro de la animación de portada:**
- **A · contenedor rotulado:** la piel de acero que llega en el camión y sube la grúa va en negro con «BLACK FRIDAY» grande en crema y «Hasta el 27 de noviembre de 2026» en latón (`components/proyectos/Armado.tsx`, prop `rotulo`). Al abrirse a la luz sigue igual.
- **B · cierre en grande:** sobre la foto real del final, «BLACK FRIDAY» gigante y la fecha (`data-c="bf-final"`, entra en t=164 de la línea de tiempo). Enlaza a `#black-friday`.
- Por defecto van las dos (`PORTADA_BF = 'ab'` en `app/cargotectura/Pagina.tsx`); `?bf=a` o `?bf=b` muestra una sola para comparar. Nombre y fecha salen de la oferta (`marcaOferta`, `ultimoDia` en `lib/oferta-reserva.ts`) y se apagan solas al cierre (probado con reloj simulado: 27-nov 23:59:50 con rótulo, 28-nov 00:00 sin nada y sin recargar).
- **Descuento en porcentaje, preparado y apagado:** `promo.descuento_pct` (null = el ahorro fijo de siempre). Con un número, `cuentaOferta(total, monto, valor, pct)` calcula ahorro = pct % del total; reserva + saldo = precio total. Byron todavía decide el número ($600 «parece burla»). **Falta al activarlo:** los titulares fijos («Tu reserva de $600 vale $1.200» en la cinta, la portada de la oferta, el aviso del sitio, cotiza.321 y el texto de WhatsApp) siguen hablando del monto fijo y hay que pasarlos a «X % de descuento».
- Capturas: `docs/capturas/black-friday/portada-bf-ab-*.png` y `portada-bf-apagada-28nov.png`.

**MÁS RECIENTE (2026-11-03, noche 2) — Byron y COMERCIAL; manda sobre todo lo de abajo:**
- **Tandas internas:** al público solo «Cupos limitados», sin número ni barra (web, PDF, condiciones, WhatsApp, glosario, cotiza.321).
  `paraPublico()` (lib/oferta-reserva.ts) quita `tanda`, `reservas_pagadas` y `cupos_quedan` antes de salir del servidor (endpoint,
  /cargotectura, condiciones). El conteo lo ve Byron en el CRM, al crear un cobro de tipo Reserva. Cerrar antes de tiempo:
  `cerrada: true` en la configuración (script de la oferta) y se apaga igual que por fecha.
- **Bonos:** salió el Informe del predio (solo hay catastro de Quito). «Valen al menos $2.509» = 600 + 1.500 + 59 + 350.
- **Byron:** «CBR. Byron Cujano, empresario, constructor y CEO de 321 Soluciones Inmobiliarias» (`EMPRESA.director` = 'CBR. Byron Cujano').
- **Cinta Black Friday** que se desplaza arriba de todo (`CintaBlackFriday`, sobre la franja celeste de siempre; la portada no se toca).
- **Botones de pago siempre a la vista** en la reserva: tarjeta (PayPhone; si no está disponible, p. ej. en local sin `PAYPHONE_TOKEN`,
  el botón lleva a WhatsApp) y transferencia. El endpoint ahora devuelve `monto`, `dias` y `reembolso` aunque no haya PayPhone, más
  `tarjeta` y `transferencia`; `disponible` = se puede pagar con tarjeta en línea.
- **Tarjetas de la calculadora sin desborde** (ya se desbordaban en producción: «Tu proyecto» 77 px en 1440×900): las filas de tarjetas
  toman su altura y el dibujo se ajusta al espacio que sobra; el «por qué las pequeñas cuestan más» va en un desplegable de la tarjeta.
  Medido sin desborde en 1366×768, 1440×900, 1536×864, 1920×1080 y celular.

**ÚLTIMO (2026-11-03, noche) — correcciones de Byron, mandan sobre lo de abajo:**
- **Portada intacta:** la animación y el diseño de /cargotectura son los de producción. La franja negra va fuera del flujo (`fixed`) y solo
  aparece cuando la animación (#armado) salió de pantalla; antes era `sticky` arriba y tapaba el logo y el menú de la portada.
- **Un cupo es un cliente** (una reserva pagada), sin importar el tamaño. Tandas de `tanda` (8) en la configuración; al llenarse una se
  abre la siguiente sin anunciarla. En pantalla solo «Quedan X cupos en esta tanda» (X = 8 − pagadas mod 8). Nada de «de 8», «diciembre»
  en cupos, contenedores ni «Cupos agotados». Se quitó el campo «Contenedores que lleva» del CRM.
- **Bonos:** videollamada de 20 min con Byron Cujano, CEO de 321 («Gratis», no está en el catálogo) · Estudio de mercado básico
  (`ESTUDIO_MERCADO`, `nivel: 'básico'` = precio más bajo del rango) · Factibilidad · Informe del predio · Inspección preentrega · 3 meses de
  administración de Airbnb sin comisión (si 321 administra) · suite publicada en las cuentas de 321 («Incluido»). Sin crédito acompañado.
  «Valen al menos $2.574» = 600 + 1.500 + 59 + 65 + 350 (catálogo; lo condicional no suma).
- **Byron se nombra** «Byron Cujano, empresario, constructor y CEO de 321 Soluciones Inmobiliarias» (`EMPRESA.director` y
  `directorCargo` en lib/empresa.ts, cambiables por variable). Mensaje fuerte en la reserva: «Hablas directo con el CEO de la empresa,
  gratis»; experiencia y licencia ACBR-B 280 como apoyo (`directorApoyo`).
- **Campos del endpoint que cambiaron:** sale `tanda` y `reservas_pagadas`; `cupos_quedan` es de la tanda actual; ya no existen `cupos`,
  `cupos_unidad`, `cupos_mes`, `agotado`, `cupos_usados` ni `cupos_llenos` (la oferta ya no se cierra por cupos). Bonos con `etiqueta` y `nivel`.
- **Riesgo a decidir (Byron):** la promesa aprobada «Fabricado en diciembre, rentando antes de Carnaval» sigue igual. Con tandas sin límite,
  un cliente de la segunda o tercera tanda quizá no se fabrique en diciembre; si es así hay que ajustar ese texto.

Rama `claude/black-friday-web-16c5cd` (CRM) y `claude/black-friday` (cotizador-321). **Sin subir a `main` hasta el «dale» de Byron.**
Capturas: `docs/capturas/black-friday/` (escritorio y celular, de día y de noche, condiciones y sitio).

**La oferta vive en un solo lugar:** ítem «Reserva de cargotectura» del Catálogo 321 → `especificaciones.promo`. La carga
`node scripts/precios/oferta-black-friday-2026.mjs --aplicar` (ya aplicado el 2026-11-03, con respaldo en Documentos\respaldos-crm321;
`--quitar` la saca antes de tiempo). Reglas puras en `src/lib/oferta-reserva.ts`; servidor en `leerReserva()` y `cuposOferta()`
(`lib/cobros/servidor.ts`). Otra oferta u otra empresa = otro bloque de datos, no código.

**Se borra sola (Byron: «se borra, y nada de promos ni nada»):** `termina = 2026-11-28T00:00:00-05:00` (exclusivo). Desde ese minuto
`leerReserva()` devuelve las condiciones normales (30 días, sin reembolso prometido) y `promo: null`; el endpoint no devuelve promo; la
franja, la portada, los recordatorios, la cuenta regresiva, los cupos, los bonos, la calculadora, el PDF, la reserva y el enlace del
pie desaparecen sin recargar (reloj del navegador); `/cargotectura/black-friday` redirige a /cargotectura; el aviso del sitio y el de
cotiza.321 se quitan solos. Nadie tiene que apagar nada. Probado simulando la fecha: `src/lib/cobros/oferta-fecha.test.ts` (27-nov 23:59:59
con oferta; 28-nov 00:00 de Ecuador = 05:00 UTC sin ella) y en el navegador con el reloj en 2026-11-28T05:00:01Z (captura `escritorio-9-despues-del-28.jpg`).

**Quien reservó dentro del plazo conserva sus condiciones** (los $1.200 y los 10 días): se guardan en su cobro, `detalle.promo`
(`condicionesDe()`: id, nombre, valor_reserva, dias_firma, texto_reserva, termina y los bonos con su precio), no en la promo pública. `condicionesDeCobro()` las
devuelve si el cobro se pagó antes del cierre (o sigue pendiente antes del cierre); las usan la página `/cobro/<token>` y el texto de
WhatsApp del cobro. **Al firmar el contrato, el descuento de $1.200 de un cliente sale de su cobro (`detalle.promo.valor_reserva`).**

### GET /api/publico/reserva (lo lee el agente de n8n — no renombrar campos sin avisar)
```
{ disponible, monto, dias, reembolso,          // condiciones EFECTIVAS (con oferta: dias = 10 y reembolso = texto aprobado)
  promo_activa: true|false, ahora: ISO,
  promo: null | {
    id: 'black-friday-2026', nombre: 'Black Friday de cargotectura',
    empieza, termina (ISO, exclusivo), termina_texto: 'viernes 27 de noviembre de 2026 a las 23:59, hora de Ecuador',
    monto_reserva: 600,           // lo que se paga hoy (del catálogo)
    valor_reserva: 1200,          // lo que se descuenta al firmar
    dias_firma: 10,
    texto_reserva: '<texto aprobado, tal cual>',   // es también la regla de reembolso
    cupos: 8, cupos_unidad: 'contenedor', cupos_usados: n|null, cupos_quedan: n|null, cupos_llenos: bool, cupos_mes: 'diciembre',
    agotado: 'Cupos agotados',
    bonos: [{ codigo, texto, condicion?, precio: '<etiqueta del catálogo>'|null, minimo: n|null }],
    bonos_minimo: n,              // piso: lo que la reserva vale de más + mínimo de cada bono SIN condición
    precio_siguiente (texto del precio 2027), plazos, condiciones: [..]
  } }
promo_activa = la oferta se puede tomar (en fecha y con cupos). Con cupos agotados: promo sale con cupos_llenos=true,
promo_activa=false y dias/reembolso vuelven a los normales.
```
Sin PayPhone configurado, `disponible:false` pero `promo` sale igual. CORS abierto (solo lectura) para cotiza.321. Sin caché.

**Cambios de Byron (vía COMERCIAL, 2026-11-03), reemplazan lo anterior:** 8 cupos y **un cupo es un contenedor** (módulo de 30 m² = 1,
de 60 m² = 2; el taller fabrica 4 de 30 m² por semana). **Sin segunda tanda:** al llenarse los 8, la oferta se cierra antes de tiempo y se
muestra «Cupos agotados» (franja y portada; sin descuento, recordatorios ni condiciones; el sitio y cotiza.321 dejan de anunciarla). Todo en
la configuración (`cupos`, `cupos_unidad`, `agotado`), no en el código. **Bonos** (`bonos` en la configuración, por código del catálogo):
Informe del predio, Factibilidad, Videollamada 60 min con Byron, Acompañamiento de crédito (si lo necesita), Inspección preentrega, 3 meses
de administración de Airbnb sin comisión (si 321 administra) y la suite publicada en las cuentas de 321 (sin precio: «Incluido»). El precio
de cada uno es la etiqueta de `listaDePrecios()` (la misma de /api/publico/precios). **No se publica un «hasta $X»**: con bonos por m² o por
porcentaje un «hasta» sería falso; se publica «Valen al menos $1.134» = $600 de más de la reserva + 65 + 59 + 60 + 350 (lo condicional no suma).
Todo esto también se borra el 28 a las 00:00.

**La cuenta honesta (COMERCIAL, 2026-11-03):** nunca se muestra un total menor a lo que el cliente paga. `cuentaOferta(total, 600, 1200)`
(lib/oferta-reserva.ts; copia igual en cotizador-321 lib/oferta.ts): **precio total con Black Friday = total − $600** (lo que ahorra), con el
normal tachado y «Ahorras $600»; debajo, «Reserva hoy $600 · Al firmar se descuentan $1.200 del total · Saldo después de la reserva». Ya no
existe «Firmas por». Igual en la calculadora, la reserva, el PDF, la página de cobro, el WhatsApp del cobro y cotiza.321. Ejemplo:
$59.419 → precio total $58.819, saldo después de la reserva $58.219.
«Turno» salió del ítem de reserva del catálogo (`scripts/precios/reserva-sin-turno-2026-11-03.mjs`, aplicado con respaldo) y de la plantilla
de `publicar-cargotectura.mjs`.

**Cupos reales:** suma de contenedores (`detalle.config.contenedores` de la calculadora o `detalle.contenedores` del CRM) de los cobros
`tipo=reserva`, `codigo_catalogo=RESERVA_CARGOTECTURA`, `estado=pagado`, `pagado_at ≥ empieza`. Un reembolso libera el cupo. Si un cobro
pagado no dice sus contenedores, `cupos_quedan = null` y el contador no se muestra. Por eso: la reserva desde la página manda `contenedores`,
y en el CRM (Cobrar → Reserva) hay un campo «Contenedores que lleva», obligatorio mientras haya oferta. El cobro guarda la foto de la oferta en `detalle.promo`.
Hoy: 0 usados, quedan 8 (el cobro pendiente de Montañita no cuenta: no está pagado).

**Dónde se ve:** /cargotectura (franja negra fija arriba con tiempo y botón, portada Black Friday después de la animación, 3 recordatorios
a lo largo de la página, reserva con texto aprobado + cuenta regresiva + cupos + precio total con Black Friday, calculadora con el precio total con Black Friday y su desglose,
pie con enlace) · `/cargotectura/black-friday` (condiciones completas; al vencer dice que terminó) · PDF de la cotización (bloque negro en
el resumen, líneas en el total y la reserva con el texto aprobado) · página de cobro `/cobro/<token>` · texto de WhatsApp del cobro ·
sitio de 321 (aviso fijo abajo, `lib/sitio/aviso-oferta.ts`, inyectado en `armarSitio`) · cotiza.321 (aviso arriba del cotizador y descuento
en el resultado y en su PDF, leídos del mismo endpoint; rama `claude/black-friday` del repo cotizador-321).
Glosario nuevo: `oferta_reserva`, `cupos_fabricacion`, `bonos_oferta`, `plazo_firma`, `precio_anio`, `bono_administracion`. «Turno» pasó a «cupo» en la reserva.

**Pendiente:** «dale» de Byron → fusionar en `main` las dos ramas (CRM primero: cotiza lee el endpoint nuevo). La promesa de plazos va
siempre con «si tu terreno está listo». La renta de la calculadora no usa el descuento (cuenta conservadora).

## 2026-11-02 · Mezclar tipos y carrusel de proyectos
- Calculadora: lo elegido se conserva al cambiar de tipo (oficina + hotel + casa). `mirando` solo decide qué lista se ve; el uso de cálculo sale de `usoEfectivo(sel, mirando)` (lib/calculadora-proyecto.ts). La renta cuenta solo las suites de renta y su retorno se mide contra la parte de la obra que son esas suites; los extras aplican si sirven a cualquiera de los tipos elegidos. Prueba: `calculadora-mezcla.test.ts`.
- «Proyectos que ya funcionan»: la foto es un carrusel en la misma pantalla (`CarruselProyecto` en page.tsx) con texto sobre la imagen; se quitó el botón «N fotos y videos». El visor a pantalla completa sigue en «Modelos listos» y «Ver uno parecido».

## 2026-11-02 · Pago, garantía y dirección propia
- Pago (Byron): efectivo y transferencia sin recargo; tarjeta de crédito/débito +6 %; desembolsos 50-30-10-10. Datos en `src/data/calculadora-proyecto.json` → `pago`. Los hitos (firma/inicio, avance ×2, entrega) son genéricos: Byron debe confirmarlos.
- Garantía: texto protector y limitado (`garantia`), sin años; el plazo va en el contrato. Aparece en la FAQ y en el PDF de cotización.
- PDF: secciones «Forma de pago» (montos por desembolso + total con tarjeta) y «Garantía».
- Dirección: canonical, sitemap y JSON-LD salen de `proyectosUrl()`. Para usar el dominio propio: variable `PROYECTOS_URL` en Vercel (p. ej. https://dominio/cargotectura) + reescritura/dominio.

## Cómo está hecho
- **Precio de 321:** m² de la construcción tradicional del mismo nivel (catastro: Quito D $650 / E $844; Guayaquil ER7 $768 / ER8 $896) menos 25 %.
  Si eso no deja 20 % sobre el costo, se cobra costo + 20 %. Flete $1.200 por contenedor fuera de Quito y valles. Contenedor a $3.000.
  Todo sale de `scripts/presupuesto/cargotectura.py` (`PRODUCTOS`, `precio_321`, `margenes`) → `src/data/cargotectura-productos.json`.
  Para cambiar un precio o un módulo: editar el script, correr `python3 scripts/presupuesto/cargotectura.py`, subir los JSON. Márgenes internos: `docs/46-margenes-linea.md` (no se publica).
- **Módulos por uso** (`usos` en cada producto): renta (Airbnb/glamping/hotel), casa, oficina, local. Hasta 4 suites = Airbnb, 5–7 glamping, desde 8 hotel (`suites_por_uso` en `calculadora-proyecto.json`).
- **Meta de retorno 5–8 años:** `escenarioRetorno()` en `src/lib/calculadora-proyecto.ts` con los percentiles de AirROI por ciudad (`src/data/mercado-percentiles.json`). Sube primero la ocupación (tope: el 25 % que más se llena) y luego el precio por noche (tope: el 10 % más caro). Si la ciudad no llega a 8 años, la página lo dice.
- **Extras:** costo sin IVA × indirectos 12 % × utilidad 30 %; los marcados `precio_cliente` (chimenea $500) van tal cual.
- **Honorarios de administración:** 30 % de la ganancia (`gestion_321.pct`).
- **Cotización en PDF:** `src/lib/cotizacion-cargotectura-pdf.ts` (la del CRM sigue siendo `cotizacion-pdf.ts`). La calculadora deja el cálculo y `Embudo.tsx` ofrece la descarga después del formulario.

## Planos de los módulos
Cada tarjeta del paso 4 muestra su plano (toca para ampliar). Geometría en metros, a escala real del contenedor (40' HC interior 12,03 × 2,35 m; 20' 5,90 × 2,35 m), en `src/data/planos-modulos.ts`; se dibuja con `components/proyectos/PlanoModulo.tsx`. Áreas y cotas salen de la geometría (no hay números escritos a mano).
Criterio: módulos de varias unidades de 60 m² van apilados en dos plantas (escalera exterior); suites, casas y oficinas de una sola unidad de 60 m² van con 2 contenedores unidos lado a lado; casas de 90 y 120 m² van en dos plantas.
Son planos de distribución de referencia: el dimensionamiento estructural y de la escalera es del estructural de cada obra.

## Confianza y legal
- Preguntas frecuentes (`components/proyectos/Preguntas.tsx`, con datos estructurados FAQPage): permisos, tiempos (calculados de `calculadora-proyecto.json`), por qué es más barato, qué incluye el precio, humedad/óxido/calor por región, administración (honorarios %), qué tan segura es la rentabilidad, pago y garantía. **Garantía y formas de pago no se prometen: «quedan por escrito en la cotización y el contrato»; Byron debe confirmar o sustituir ese texto.**
- Pie con enlaces a `/privacidad` y `/terminos`; el formulario enlaza la política en la casilla de consentimiento.
- Aviso «Proyección con datos del mercado, no una garantía» junto a los números de renta del bento y en la cotización.

## Rendimiento (medido 02/11/2026, celular con 4G lento y CPU 4× más lenta)
Antes: contenido visible a los 2,9 s, 1,27 MB en 32 recursos. El video de «321» (353 KB) y la foto final (216 KB) ya no se piden al inicio (video al acercarse, foto a los 3,5 s). Script de medición en el historial de la sesión; volver a medir tras cambios grandes.

## Embudo y medición
- `components/proyectos/Embudo.tsx`: cualquier enlace a wa.me pide nombre y WhatsApp una vez → `POST /api/publico/cargotectura` → lead en el CRM (service_type cargotectura, fuente por UTM, Notas «Campo: valor», Actividad con lo que armó). Pixel de Meta + API de Conversiones con el mismo event_id.
- Medición por visita en `pagina_sesiones` con `pagina_slug='cargotectura'`: Marketing → Mi página → Resultados → «Cargotectura».
- Eventos medidos: secciones, scroll, clics, `clic_registro`, `registro`, `clic_whatsapp`, `descarga_cotizacion`.
- Contacto único: WhatsApp de 321 (`whatsappRedes()`, +593 96 397 0078). No se publica que sea un agente de IA.

## Créditos de fotos
Se muestran solo dentro del visor de cada proyecto: «Fuente: Airbnb / Instagram. Derechos reservados.» Campos `credito` y `credito_url` en `src/data/galeria-proyectos.json`.
Con crédito: Hawkay Glamping, Stellar Suite, La Aldea y Gas Plaza. Sin crédito: Cabina Ayangue, hamburguesería, oficina de gasolinera y los modelos listos.

## Enlaces para anuncios (cada contacto llega al CRM con su campaña)
- Meta: `https://crm.321archlab.com/cargotectura?utm_source=facebook&utm_medium=paid&utm_campaign=<campaña>&utm_content=<anuncio>`
- Instagram: `…?utm_source=instagram&utm_medium=paid&utm_campaign=<campaña>&utm_content=<anuncio>`
- Orgánico: `…?utm_source=instagram&utm_medium=organico&utm_campaign=bio`
- Google (cuando haya): `…?utm_source=google&utm_medium=cpc&utm_campaign=<campaña>`

## Pendientes (dependen de Byron)
- Enviar `https://crm.321archlab.com/sitemap.xml` en Google Search Console.
- Borrar del CRM el contacto de prueba «Prueba Claude Embudo» (0990000001).
- Costos reales que sustituyen supuestos: porcentaje de indirectos de 321 (hoy 12 %), cotización de contenedores y flete desde el puerto.
- Ciudades sin llegar a la meta de 8 años en la configuración de inicio: Otavalo y Tena.
- Vercel (plan gratis) limita las publicaciones por día: si dice «rate limited», se libera a las 24 h.
