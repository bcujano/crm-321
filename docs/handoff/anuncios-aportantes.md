# HANDOFF · Anuncios 321: aportantes de terreno

> Área: **pauta de Meta de 321 para dueños de terreno que lo aportan a un proyecto** (cuenta Le Paysage Properties).
> Dueña: sesión «Anuncios 321: aportantes de terreno», subsesión de la madre ADS. Archivos propios: `scripts/anuncios/321-aportantes/`.
> No toca `scripts/anuncios/321/` (cargotectura y Black Friday), ni la medición (madre), ni el agente de WhatsApp (sesión «SEGUIMIENTO,
> AGENTE Y CITAS»).
> Regla: **nada se activa, gasta ni sale a clientes sin el «dale» de Byron.** Todo lo de abajo está en borrador.

## §8 · 2026-11-23 — Prueba de pauta de aportantes armada EN BORRADOR (LEER PRIMERO)

Decisión 24 de Byron (orden de ADS): probar en pauta PROYECTO y SOCIO. **Nada publicado ni encendido**: lo publica ADS tras revisar.
Cuenta «321 Arquitectura» `6202275859821282` (Le Paysage sigue bloqueada) · página 321 `108060001396487` · Instagram `17841445688986577`.

| Nivel | Id | Qué tiene |
|---|---|---|
| Campaña | `120249393045230408` | Interacción · presupuesto de campaña **$2 al día en total** · 24-nov 06:00 a 1-dic 06:00 (7 días, tope $14) |
| Conjunto | `120249393045650408` | Conversaciones por WhatsApp · radio de 35 km alrededor de Quito (Quito y valles) · 25 a 65 · advantage_audience=1 |
| Anuncio AP2-03 · PROYECTO · reel | `120249393049590408` | creativo `29361019676896783` · video `1772737034568432` |
| Anuncio AP2-09 · SOCIO · reel | `120249393049830408` | creativo `1188321170199458` · video `1781217099843593` |

Los tres niveles quedaron en estado DRAFT y Meta no devolvió errores en ninguno. Mejoras automáticas: todas apagadas.
Videos: los mismos archivos publicados el 16-nov (ninguno lleva el nombre viejo), subidos de nuevo a esta cuenta.
Texto: el aprobado de cada reel, sin cifras; solo se cambió la línea «Escribe PROYECTO/SOCIO por WhatsApp (+593…)» por «Escríbenos por WhatsApp…».

**Corregido el 23-nov (orden de ADS):** los dos anuncios en borrador ya llevan el mensaje ya escrito **POTENCIAL** (`page_welcome_message` con
`autofill_message`, saludo «Hola, gracias por escribir a 321.») y el botón `WHATSAPP_MESSAGE` con `app_destination: WHATSAPP`. Se hizo con
`ads_update_entity` sobre cada anuncio (campo `creative` con el `object_story_spec` completo), porque `ads_create_creative` no tiene ese
campo; Meta lo aceptó sin errores y siguen en DRAFT. Los creativos `29361019676896783` y `1188321170199458` quedaron reemplazados (sin uso).
Las fechas las puso ADS también en el conjunto (24-nov 06:00 a 1-dic 06:00); no tocar.

**Lo que no salió como pedía la orden en el primer armado (el punto de la palabra ya está resuelto arriba):**
- **Palabra.** La matriz «Líneas y ofertas» manda **POTENCIAL** para aportantes; PROYECTO y SOCIO no están (SOCIO se cambió por chocar con
  Byron). Pero el conector **no deja poner un mensaje ya escrito**: en un video con botón de WhatsApp solo acepta el enlace
  `https://api.whatsapp.com/send` (rechazó `wa.me/…?text=POTENCIAL`: «the Marketing API accepts no other link on that button»). El botón abre
  el chat sin palabra. El lead igual queda con su `anuncio_id`, y cada anuncio lleva su código en el nombre. El video dice en pantalla
  PROYECTO o SOCIO; el agente reconoce las dos como aportante (`src/data/palabras-whatsapp-321.json`).
- **Número de WhatsApp.** El conector no dejó fijar el número en el conjunto (error interno al mandar `whatsapp_phone_number`); el chat se abre
  con el número conectado a la página 321. No pude leer cuál es desde aquí: ADS lo confirma en la vista previa antes de encender.
- `ads_finalize_upload` no está habilitado en esta cuenta; los videos se subieron por URL pública (R2).

## §7 · 2026-11-22 — Lectura del orgánico de aportantes (LEER PRIMERO)

Solo lectura (`medir.py` → `medicion.json`). Leído el 22-nov a las 21:10. Fuente: Instagram (Graph, token de la página, como
`scripts/copiloto-ganchos.mjs`); la cifra a 72 h sale de la foto diaria que guarda el CRM (`metricas_piezas_dia`); las historias, de
`metricas_piezas` (medidas mientras estaban vivas).

**Mediana de alcance de 321 por formato** (últimas 60 publicaciones, desde el 16-nov, con las de aportantes dentro): reel **362** (34 reels) ·
carrusel **52** (26 carruseles). Historias: no hay mediana comparable.

| Pieza | Formato | Publicada | Alcance 72 h | × mediana | Alcance hoy | Reprod. | Guard. | Comp. | Coment. | Coment. con la palabra |
|---|---|---|---|---|---|---|---|---|---|---|
| AP2-03 PROYECTO | reel | 16-nov 06:30 | 1 584 | **4,4×** | 1 607 | 1 888 | 2 | 0 | 0 | 0 |
| AP2-11 OBRA (con el nombre viejo) | reel | 16-nov 12:30 | 1 193 | **3,3×** | 1 198 | 1 434 | 5 | 0 | 0 | 0 |
| AP2-09 SOCIO | reel | 16-nov 08:00 | 1 154 | **3,2×** | 1 164 | 1 462 | 1 | 1 | 0 | 0 |
| AP2-10 PARADO | reel | 16-nov 10:22 | 1 038 | **2,9×** | 1 039 | 1 177 | 0 | 0 | 0 | 0 |
| AP2-12 APORTE | reel | 18-nov 16:30 | 216 | 0,6× | 218 | 275 | 2 | 1 | 0 | 0 |
| AP2-08 POTENCIAL | carrusel | 19-nov 16:30 | 34 | 0,65× | 34 | 71 | 0 | 0 | 0 | 0 |

| Historia | Publicada | Alcance | Vistas | Respuestas | Compartidos |
|---|---|---|---|---|---|
| AP2-06-H CALIFICA | 17-nov 10:00 | 28 | 33 | 0 | 0 |
| AP2-04-H APORTE | 18-nov 10:00 | 37 | 48 | 0 | 0 |
| AP2-01-H SOCIO | 19-nov 10:00 | 27 | 32 | 0 | 0 |
| AP2-02-H PARADO | 20-nov 10:00 | 36 | 42 | 0 | 0 |
| AP2-05-H OPCIONES | 21-nov 10:00 | 20 | 25 | 0 | 0 |
| AP2-07-H OBRA | 22-nov 10:00 | 15 | 17 | 0 | 0 (aún viva al leer) |

**CRM desde el 16-nov:** 9 leads nuevos, **0 de aportantes de terreno** (confirmado: no hay ninguno con esa familia en toda la base, ni nuevo ni
antiguo que haya escrito); 0 leads con código de pieza AP2; 0 mensajes de clientes con alguna de las ocho palabras; 0 comentarios con la palabra.
Mensajes directos por WhatsApp que no hayan entrado al CRM: sin dato.

**Lectura.** Superan 2× la mediana de reels, por alcance: **PROYECTO, OBRA, SOCIO y PARADO** (los cuatro del 16-nov). APORTE y POTENCIAL quedan por
debajo. Ninguna pieza trajo una sola respuesta, comentario con palabra, mensaje ni lead: el alcance dice que el reel se ve, no que el dueño de
terreno escriba. Los cuatro salieron el mismo día y los cuatro que ganan son de ese día; APORTE salió solo, dos días después.
OBRA (AP2-11) es el que salió con el nombre viejo: para pauta se usaría el corregido AP2-11B, que sigue `por_aprobar` y sin publicar.
Los cuatro reels del 16-nov no tienen privado automático (§6): un comentario con la palabra no habría recibido respuesta, pero no hubo ninguno.

### Para dirección
- Los cuatro reels del 16-nov pasan la vara de alcance (2,9× a 4,4×) con cero respuestas. Falta decidir si la vara para ir a pauta es solo el
  alcance o si también se exige al menos un mensaje.
- AP2-11B (OBRA corregido) sigue por aprobar en el CRM.
- La frase del fideicomiso de APORTE sigue sin confirmación expresa de Byron (la pieza ya salió con ella).

## §6 · 2026-11-16 (noche) — Orgánico primero: lo que ya salió y el calendario por aprobar

Byron, 16-nov: «ahorita no vamos a mandar anuncios, los creativos los vamos a usar como orgánico primero y de ahí lanzamos pauta a los
ganadores» · «reels carruseles historias». Reels y carrusel van al feed de 321; los seis carteles, a historias. Esto reemplaza el §5.

**Lo que encontré al mirar la cola (nadie lo había anotado):** Byron aprobó los cinco reels en el CRM la noche del 15-nov y **cuatro salieron el
lunes 16-nov** en Instagram y Facebook: PROYECTO 06:30, SOCIO 08:00, PARADO 10:22 y OBRA 12:30 (ids en `meta.json` → `organico`). No se cumplió
«una al día» porque ya estaban publicados. Se miden el jueves 19-nov (72 h).
- **OBRA salió con fallas**: «321 Negocios Inmobiliario» en el chat del cierre y una conversación inventada («Está en Puembo, tiene 900 m²» /
  «Recibido. Revisamos su terreno.»). Byron, 16-nov: «Déjalo». No se borra ni se toca.
- **APORTE** estaba `pendiente` para el martes 17 a las 08:06 con el nombre viejo: se sacó de la salida y se mandó a rehacer con indicaciones
  (nombre, chat del cierre solo con «APORTE», filtro grande). Vuelve a `por_aprobar`.
- **OBRA corregido** es una pieza nueva (AP2-11B, `reel-obra-b` en `encargar.py`) para no perder la ficha de la publicación del 16-nov.
- Los cuatro publicados no llevan `mensaje_dm` ni `codigo_pieza` (y OBRA tampoco `palabra_clave`): quien comente la palabra no recibe privado
  automático. No se cambió: son piezas en vivo y el texto a clientes necesita el «dale».
- La ficha de marca en la base sigue llamándose «321 Negocios Inmobiliario» (el código ya reconoce el nombre nuevo). No es de esta área.

**Revisión fotograma por fotograma** (hojas de 24 fotogramas por reel): SOCIO y PARADO bien, filtro grande dos veces, sin nombre viejo.
OBRA: filtro grande dos veces; fallas de arriba. PROYECTO: el filtro sale solo al cierre y en letra chica; ya está publicado, así que se
corrige (rehacer con indicaciones) solo si gana y va a pauta.

**Calendario en la cola, todo `por_aprobar`** (`programar.py`; `--ver` lo lista). `parametros.fuente = anuncios-321-aportantes`, palabra y `codigo_pieza`.

| Día | Hora | Dónde | Pieza | Palabra | Código |
|---|---|---|---|---|---|
| mar 17-nov | 10:00 | historia | cartel CALIFICA | CALIFICA | AP2-06-H |
| mié 18-nov | 10:00 | historia | cartel APORTE | APORTE | AP2-04-H |
| mié 18-nov | 16:30 | feed | reel APORTE (rehecho) | APORTE | AP2-12 |
| jue 19-nov | 10:00 | historia | cartel SOCIO | SOCIO | AP2-01-H |
| jue 19-nov | 16:30 | feed | carrusel POTENCIAL | POTENCIAL | AP2-08 |
| vie 20-nov | 10:00 | historia | cartel PARADO | PARADO | AP2-02-H |
| vie 20-nov | 16:30 | feed | reel OBRA corregido | OBRA | AP2-11B |
| sáb 21-nov | 10:00 | historia | cartel OPCIONES | OPCIONES | AP2-05-H |
| dom 22-nov | 10:00 | historia | cartel OBRA | OBRA | AP2-07-H |

Huecos elegidos mirando la cola real de 321: 16:30 y 10:00 no chocan con 08:00, 08:30, 11:00, 11:30, 12:00, 13:00, 14:30, 19:00, 20:00 ni 20:30.
Las historias son el cartel 4:5 entero sobre su mismo color (1080 × 1920), en R2. Su privado es el del carrusel POTENCIAL sin «sin costo».

**Medición.** Reels y carrusel: a las 72 h contra la mediana de la cuenta por formato, más mensajes con la palabra. Historias: respuestas y
mensajes con la palabra; no hay mediana comparable para historias, no se fija umbral. SOCIO, PARADO, APORTE y OBRA son palabra de un reel y
de una historia: la palabra mide el concepto, no el formato. Los borradores de Meta no se tocaron.

**Revisados el 16-nov en la noche (24 fotogramas cada uno):** APORTE rehecho y OBRA corregido (AP2-11B) dicen «321 Soluciones Inmobiliarias» en el chat del
cierre, llevan el filtro grande dos veces y no inventan conversación (solo la palabra y «¿Dónde está? ¿Cuánto mide?»). APORTE conserva la
tarjeta «BYRON · el jefe de 321». Byron ya aprobó en el CRM APORTE (mié 18, 16:30) y el carrusel POTENCIAL (jue 19, 16:30): están `pendiente`.
AP2-11B y las seis historias siguen `por_aprobar`.

## §5 · 2026-11-16 — Cambio de plan (sesión madre, por el plan estratégico): nada de aportantes al feed (reemplazado por §6)

- En 321 ya no se programan piezas de anuncios en el feed (`docs/handoff/plan-estrategico.md`). Las piezas de aportantes que no entren a la
  pauta **no se publican en el feed**: quedan para historias o esperan turno en la pauta. Corregido en `meta.json` (`plan_de_pauta`), §3.3 y la galería.
- **Aportantes no se activa hasta un nuevo «dale» de Byron**: el 2026-11-16 aprobó solo la pauta de Black Friday, y la cuenta Le Paysage
  sigue sin dejar escribir (saldo pendiente).

## §4 · 2026-11-13 — Byron: «me faltan reels». Cuatro reels más: ya son cinco (LEER PRIMERO)

Encargados con `encargar.py` (misma vía que el primero), por aprobar en Marketing → Animaciones y reels. Nada publicado, nada en Meta.

| Código | Palabra | Estilo | Pieza | Estado |
|---|---|---|---|---|
| AP2-09 | SOCIO | `duo-de-pizarra` | `e8af2279-93f7-429b-93f8-0175b4ae5eb1` | Bien, 34 s. |
| AP2-10 | PARADO | `planta-con-personitas` | `fbc0fdbc-45a2-4ec1-b86f-594d315b9ed5` | Bien, 33 s. |
| AP2-11 | OBRA | `presentador-maestro-jose` | `a348856f-9aac-48fc-b2e7-c7c782890236` | Con dos fallas en el chat del cierre (abajo), 35 s. |
| AP2-12 | APORTE | `duo-de-pizarra` | `a68951ff-9eb7-45f4-87c8-7511c40ff128` | Rehecho completo (la primera vez salió en otro estilo, con indicaciones de diseño en pantalla); 49 s, más de los 20–35 pedidos. Una falla (abajo). |

- En los cuatro la franja de filtro va grande y dos veces (inicio y cierre), como se pidió en el encargo (`FILTRO_REEL`). El primer reel (PROYECTO) sigue con el filtro chico al final.
- **Falla que no pude quitar:** el chat de WhatsApp del cierre de OBRA y APORTE dice «321 Negocios Inmobiliario». Se pidió dos veces por «rehacer con indicaciones» y, la segunda, cambiando el nombre dentro del pedido (`marca_agua`, `entregables`, `reglas_marca`, `propiedad_nombre`): la fábrica lo vuelve a poner, lo toma de la ficha de marca. Se arregla corrigiendo la ficha (Biblioteca → Marca, área de Marketing) y rehaciendo esos dos. No insistir pieza por pieza.
- **Byron confirmó (2026-11-13): el nombre correcto es «321 Soluciones Inmobiliarias».** No se cambió la ficha desde esta área: el nombre viejo también está escrito en el motor (`postpro-321/motor/`) y `scripts/anuncios/madre/programar_ola4.py` y `programar_organico.py` buscan la ficha por ese nombre exacto; además es el nombre real de la página de Facebook. Quedó propuesta una sesión aparte para el cambio completo y para rehacer OBRA y APORTE.
- OBRA además muestra en ese chat una conversación inventada («Está en Puembo, tiene 900 m²» / «Recibido. Revisamos su terreno.»); se pidió quitarla y no la quitó.
- APORTE muestra una tarjeta «BYRON · el jefe de 321» que el encargo no pedía.
- `fabricas.py` (nuevo) lee el estado de las piezas de las fábricas, baja los reels y saca cinco fotogramas de cada uno para la galería (`fabricas.json` y `salida/fab/` no se suben).
- Los archivos de los reels los guarda la fábrica en Supabase Storage (su comportamiento, no de esta área).

## §3 · 2026-11-12 (noche) — Byron RECHAZÓ la primera tanda; tanda v2 con carteles, reel y carrusel (LEER PRIMERO: manda sobre §1 y §2)

**Byron (vía la madre):** «no me gustan, están blandas, tibias, a medias, necesito personalidad, debe ser woow, usa todo lo que tengas, la
fábrica de reels carruseles, hazlo bien. lo que me acabas de dar no venden ni pan gratis… el objetivo es que vendan, filtrar desde el
creativo, el copy» · «ponlas en donde pueda verlas, no quiero que me llenes de carpetas, organízalas bien en donde ya estén las demás».

**Por qué falló la v1 (no repetir):** titulares que anuncian el tema («Aporta tu terreno») en vez de una situación con algo en juego; letra
chica y educada; fotos que no dicen nada; ningún filtro a la vista; solo foto fija.

**Vara de la v2:** titular gigante (Archivo Black, como la ola 4 de Black Friday que sí aprobó) que ocupa media pieza; una situación que el
dueño reconoce (plata, familia, miedo), reglas 1–4, 7 y 9 de `marketing-ganchos-portadas.md`; voz de Byron; foto que dice lo mismo que el
texto y sin cortar personas; en TODAS la franja «DESDE 600 m² · QUITO Y VALLES · ESCRITURAS AL DÍA». Cero cifras de lo que recibe el dueño.

### 3.1 Las ocho piezas de la v2

| Código | Pieza | Titular | Palabra | Dónde queda |
|---|---|---|---|---|
| AP2-01 | ap2-socio (cartel, Byron entero) | NO COMPRO TU TERRENO. TE HAGO SOCIO. | SOCIO | Biblioteca · anuncio `120253386768760220` |
| AP2-02 | ap2-parado (cartel, terreno con maleza) | ¿CUÁNTOS AÑOS PAGANDO PREDIAL POR UN TERRENO VACÍO? | PARADO | Biblioteca · `120253386766940220` |
| AP2-03 | ap2-proyecto (**reel**, Estudio, estilo «Planta con personitas») | TRES HERMANOS. UN TERRENO. NADIE SE PONE DE ACUERDO. | PROYECTO | Animaciones y reels · pieza `dc0ebb2d-870b-498d-bd9e-b82e6e407e28` |
| AP2-04 | ap2-aporte (cartel de objeción) | ¿Y SI APORTO MI TERRENO Y NO ME PAGAN? | APORTE | Biblioteca · `120253386756990220` |
| AP2-05 | ap2-opciones (cartel) | TE OFRECIERON MENOS DE LO QUE VALE. NO FIRMES TODAVÍA. | OPCIONES | Biblioteca · `120253386779250220` |
| AP2-06 | ap2-califica (cartel-filtro) | BUSCAMOS TERRENOS EN QUITO Y LOS VALLES · +600 m² | CALIFICA | Biblioteca · `120253386775380220` |
| AP2-07 | ap2-obra (cartel, retroexcavadora) | TU TERRENO LLEVA AÑOS ESPERANDO ESTA MÁQUINA. | OBRA | Biblioteca · `120253386780410220` |
| AP2-08 | ap2-potencial (**carrusel**, Fábrica, estilo «Infografía de papel») | ANTES DE VENDERLO BARATO, MIRA LO QUE CABE AHÍ | POTENCIAL | Carruseles · pieza `9bf6fc8d-fde3-4093-a0de-a8b6e20d5d8a` |

- **Carteles:** `carteles.py` → `salida/ap2-*.jpg` y `aportantes-v2.json`. R2: `…/aportantes/ap2-<id>.jpg`. Subir: `subir.py --v2`. Registrar:
  `registrar.py --v2`.
- **Reel y carrusel:** `encargar.py` crea el pedido en `publicaciones_programadas` igual que la pantalla (marca, cuenta, entregables y reglas
  copiados de la última pieza de 321 de esa fábrica); los produce el estudio local de la PC y quedan **por aprobar** en su pantalla. Sin
  `publicar_al_terminar`: nada se publica solo. `encargar.py --ver` muestra el estado. Sin voz (regla de Byron: nada de locución de robot).
- **Dónde las ve Byron:** Marketing → Animaciones y reels → pestaña **Biblioteca** → buscar `aportantes v2` (etiquetas `anuncio`,
  `anuncios-321`, `aportantes`, `v2`, `por-aprobar`, `borrador-meta`: las mismas de Black Friday más dos). La Biblioteca no acepta el
  filtro en el enlace: se escribe en su buscador. Carrusel en Marketing → Carruseles; reel en Animaciones y reels.
- **v1 archivada:** las 8 filas de la Biblioteca pasaron a `anuncio-archivado`, `aportantes-v1`, `archivado` y nombre «ARCHIVADO · …»: ya no
  salen al buscar `anuncios-321`. No se borró nada (ni filas, ni R2, ni creativos de Meta).
- **Meta:** seis creativos nuevos (`meta.json → creativos_v2`) puestos en seis de los mismos anuncios en borrador, renombrados
  «aportantes v2 · …». Sin errores de validación. Los otros dos anuncios en borrador (`…762730220` y `…781840220`) siguen con creativo de la
  v1: **no publicar**. Nada activo.
- **Galería (misma dirección):** v2 arriba, v1 plegada como archivada.

- **Fábricas, terminado y revisado (12-nov, 20:30):** las dos piezas quedaron **por aprobar**.
  - Reel PROYECTO: 30 s, sin voz. Gancho en el fotograma 0, los tres hermanos tirando cada uno para su lado, la X, el edificio con tres
    partes (sin contar unidades), el candado «FIDEICOMISO» y el cierre con la palabra. Flojo: el filtro sale solo al final y en letra chica.
  - Carrusel POTENCIAL: 8 láminas. Portada con tensión, la 2 ya entrega («la misma parcela, dos miradas»), revisión sin costo, «no firmes
    todavía», tres salidas, fideicomiso, filtro grande en la 7 y la palabra en la 8.
  - La fábrica guarda sus archivos en el Storage de Supabase (`contenido-ia/<id>/`), como todo lo que produce: no es de esta área.

### 3.2 Palabra → promesa (para la sesión del agente)

| Palabra | Situación y promesa |
|---|---|
| SOCIO | No se le compra el terreno: entra como socio. 321 pone diseño, permisos, obra y ventas, dentro de un fideicomiso. Habla Byron |
| PARADO | Años pagando predial por un terreno vacío: puede entrar a un proyecto sin venderlo |
| PROYECTO | Tres hermanos y un terreno heredado: no se parte en tres, se convierte en un edificio y cada uno queda con su parte |
| APORTE | Miedo a no cobrar: el terreno no pasa a nombre de 321, entra a un fideicomiso que administra una fiduciaria |
| OPCIONES | Le ofrecieron poco y está por firmar: tres salidas (unidades terminadas, porcentaje de las ventas o mixto), siempre con fideicomiso |
| CALIFICA | Filtro puro: más de 600 m², Quito y valles (Cumbayá, Tumbaco, Puembo, Los Chillos), escrituras al día |
| OBRA | El dueño pone el terreno y 321 pone la obra completa |
| POTENCIAL | Antes de venderlo barato: 321 revisa sin costo qué permite la normativa en ese terreno y muestra las tres salidas |

En todas el agente pide: zona, tamaño (desde 600 m²), escrituras al día y el precio que espera. Nunca cifras de lo que recibe el dueño.

### 3.3 Plan de pauta ($2 al día)

Pauta: AP2-06 CALIFICA, AP2-04 APORTE, AP2-01 SOCIO y AP2-02 PARADO. AP2-05, AP2-07, los cinco reels y el carrusel **no van al
feed** (corregido el 2026-11-16, ver §5): quedan para historias o esperan turno en la pauta.

### 3.4 Pendiente

1. **Byron:** aprobar la v2; confirmar la frase legal de AP2-04 («no pasa a nombre de 321: entra a un fideicomiso que administra una
   fiduciaria»); AP2-01 habla en primera persona.
2. **Esta sesión, al terminar las fábricas:** mirar el reel y el carrusel uno por uno (`encargar.py --ver`); si no cumplen la vara, «Rehacer»
   con indicaciones. Actualizar la galería con sus imágenes.
3. **Sesión del agente** (vía la madre): tabla 3.2.
4. La Biblioteca no tiene filtro por enlace (pantalla del área de Marketing): si Byron lo quiere, se pide a esa área.

## §2 · 2026-11-12 (tarde) — Byron definió la oferta: piezas v2, cuatro recomendadas y cargotectura aparte (LEER antes de activar)

**Palabras de Byron (vía la madre):** «porcentaje, unidades o ambos. hay que negociar» · «zonas: para desarrollo inmobiliario: quito y valles.
para cargotectura: lugares turísticos, tamaño mínimo: 600m2. lo del terreno con construcción entra a análisis de demolición» · «aportante
calificado además debe decir el precio deseado por su terreno» · «321 gestiona todo» · «ya la cuenta 321» · «recomendaciones aprobadas todas
--- tres salidas para dueños siempre fideicomiso».

### 2.1 Qué cambió en las 8 piezas (imagen y texto; ids de anuncio iguales)

- Todas dicen ahora: Quito y valles, desde 600 m², siempre con fideicomiso, y que el dueño recibe unidades terminadas, un porcentaje de las
  ventas o las dos cosas. **Ninguna cifra:** «se define con el avalúo y con el precio que esperas».
- **AP-06 (OPCIONES)** se rehízo: antes decía «aporte, permuta o venta» (del sistema); ahora las tres salidas de Byron y el fideicomiso.
- **AP-05 (CALIFICA)** pasó de tres a cuatro datos: en Quito o los valles · desde 600 m² · escrituras al día · el precio que esperas. Dice
  que un terreno con construcción también se analiza.
- **AP-07** dice «diseño, permisos, construcción y venta: 321» (respaldado: «321 gestiona todo»).
- **AP-01:** la foto se subió un poco para que la etiqueta no cruce a las dos personas.
- Los 600 m² se aplicaron también a desarrollo inmobiliario (así lo leyó la madre); en la frase de Byron el mínimo viene justo después de
  cargotectura. Si era solo para cargotectura, se cambia en `creativos.py`.
- «Valles»: Cumbayá, Tumbaco, Puembo y Conocoto son parroquias de Quito; Sangolquí es otro cantón (Rumiñahui) y la consulta de normativa del
  sistema es la de Quito. AP-02 ofrece la revisión sin costo «en Quito o en los valles»: para Sangolquí la revisión sería a mano.
- Archivos: R2, mismos nombres con `-v2` (`…/aportantes/<id>-v2.jpg`); los v1 quedaron en R2 sin uso. Biblioteca: las 8 filas actualizadas.
- Meta: 8 creativos nuevos (ids en `meta.json → creativos`; los anteriores en `creativos_v1_sin_uso`) puestos en los mismos 8 anuncios en
  borrador. Sin errores de validación. Nada publicado.

### 2.2 Las cuatro recomendadas para $2 al día

| Pieza | Anuncio en borrador | Por qué |
|---|---|---|
| AP-06 ap-opciones · OPCIONES | `120253386779250220` | El argumento que aprobó Byron: tres salidas y siempre fideicomiso |
| AP-05 ap-califica · CALIFICA | `120253386775380220` | Los cuatro requisitos en la imagen: filtra antes del clic |
| AP-01 ap-socio · APORTE | `120253386756990220` | La propuesta directa; foto de terreno entera, con zona, mínimo y fideicomiso |
| AP-03 ap-parado · PARADO | `120253386766940220` | Entra por la situación del dueño (herencia, terreno guardado) |

Fuera por ahora: AP-04 (primera persona, falta visto bueno de Byron), AP-02 (la foto menos cuidada), AP-07 (habla de obra, no de lo que
gana el dueño) y AP-08 (contraluz con cables sobre el dibujo). Razones completas en `meta.json`.

### 2.3 Conjunto actual: solo Quito y valles

Radio de 35 km desde el centro de Quito, medido: Cumbayá 4,6 km · Tumbaco 8,2 · Puembo 12,2 · Conocoto 12,5 · Pifo 15,6 · Sangolquí 16,8 ·
Amaguaña 22,2 · Guayllabamba 19,6 · El Quinche 20,8. Quedan fuera Machachi (38) y Cayambe (43,7). No se tocó.

### 2.4 Cargotectura en lugares turísticos (propuesta, nada creado)

- **Otro conjunto y otras piezas.** Ninguna de las 8 sirve tal cual: todas dicen «Quito y valles» y «proyecto inmobiliario».
- **Zonas:** Byron dijo «lugares turísticos» sin nombrarlos. Falta la lista. Sugerencia de esta sesión (no sale del sistema): empezar por
  destinos a menos de tres horas de Quito, donde 321 puede visitar el terreno.
- **Público:** el dueño vive casi siempre en la ciudad, no en el destino. Conviene apuntar a Quito (y las ciudades grandes) y nombrar el
  destino en la pieza, no poner el radio sobre el pueblo.
- **Piezas:** la ficha de AP-05 se adapta (zona turística · desde 600 m² · escrituras · precio) y el planteo de AP-06 (tres salidas,
  fideicomiso) vale igual. Las fotos tienen que ser de cargotectura real: son del área de `scripts/anuncios/321/` (otra subsesión).
- **Por definir con Byron:** qué destinos, y si en cargotectura el dueño recibe lo mismo (unidades o porcentaje de ventas) o parte de la
  renta, porque ahí el sitio dice «321 diseña, construye y opera».

### 2.5 Pendiente

1. **Sesión del agente:** palabras, marca de aportante, sin filtro de 50 %, y los cuatro datos (zona, 600 m², escrituras, precio que espera).
   La madre activa cuando esté listo. Al activar: publicar solo los cuatro de 2.2.
2. **Byron:** visto bueno al texto de AP-04; lista de destinos para cargotectura; confirmar si los 600 m² aplican también en Quito y valles.
3. Registrar en `/marketing/anuncios` al publicar; a las 24 h revisar `LeadSubmitted` en `meta_eventos`.

## §1 · 2026-11-12 — Arranque: oferta leída del sistema, 8 creativos y campaña en borrador (LEER antes de tocar esta pauta)

Encargo de Byron (vía la madre): «abre una subsesión de anuncios para aportantes de terreno». Galería para aprobar:
https://claude.ai/artifact/JNheNRWwgYZprL5uhNjyGP

### 1.1 Qué es la oferta hoy (leído del sistema, no inventado)

- **Promesa:** «Tu terreno entra como aporte al proyecto. Nosotros lo desarrollamos; tú participas de lo que produce» (sitio 321,
  `sitio_empresa`) y «321 diseña, construye y opera. La forma de participar se define con los números de tu lote»
  (`src/app/cargotectura/Pagina.tsx`, bloque «Invertir»).
- **Esquemas:** aporte con participación, permuta por unidades o venta (`crm321_aporte_d14_esquemas`, `src/lib/inmo-plantillas-copy.ts`).
- **Regalo de entrada:** revisar sin costo qué se puede construir (usos, alturas, edificabilidad) con la ubicación o la clave catastral.
  Solo Quito: es donde existe la consulta de normativa (`crm321_aporte_d3_viabilidad`).
- **Datos que se piden:** dónde está, de qué tamaño es y escrituras al día a nombre del dueño (`scripts/sembrar-recursos-texto.mts`).
- **Método:** primero se vende en planos, después se construye (ficha de marca 321, `src/lib/pagina/base.ts`).
- **Después del primer contacto:** el lead clasificado `aporte_terreno` (`src/lib/clasificacion.ts`) entra a la secuencia `nuevo_aporte`
  (activa en `follow_up_sequences`): día 1 ubicación y tamaño, día 3 revisión sin costo, día 7 explicar el esquema, día 14 elegir esquema.
- **Catálogo:** «Desarrollo integral de proyectos», 5 % del costo total más aranceles (activo). Es el servicio de gerencia para quien
  desarrolla con su dinero; no describe lo que recibe un aportante, y por eso no se nombra en los anuncios.

**Lo que no existe:**
- Qué recibe el dueño en cifras (porcentaje o unidades), en qué zonas y desde qué tamaño. **Es la única pregunta abierta para Byron.**
- Página o formulario para aportantes: todo va a WhatsApp (593963970078).
- Leads: 0 con familia `aporte_terreno` de 249 en el CRM (hay 1 `venta_terreno`). No hay costo ni conversión propios de este público.
- Trato del agente: `src/lib/agente-prompt.ts` no menciona aportantes y su filtro pide terreno + 50 % de dinero.

### 1.2 Referencias (biblioteca de anuncios de Meta, solo activos, leída el 2026-11-12)

La biblioteca dice qué está activo y desde cuándo, no qué vende. Enlaces en `aportantes.json → referentes`.

| Ángulo | Quién | Dato |
|---|---|---|
| Asociación: «tú el terreno, nosotros el desarrollo» | Moncap (MX), Step DG (MX), Quillay (CL) | Moncap desde el 29-oct, 2 versiones; Step DG al menos 6 anuncios desde agosto |
| «Antes de vender, conoce su potencial» | Urbanizadora 360 (PY), Akamai y Grupo Brocksa (PE), NVR Land (EE. UU.) | Todos de oct–nov 2026 |
| Lista de zonas y requisitos | Punto Destino (MX), Korn Desarrolla (AR), HvH (PE), Tiendas TuTi (EC) | Punto Destino y Korn activos desde abril: lo que más tiempo lleva |
| Terreno heredado o guardado | Step DG (MX) | Desde el 9-sep |
| Compra de contado | Oswaldo Junta (EC, Tungurahua y Pastaza) | Desde el 8-oct |

- **Ecuador:** «aporta tu terreno» y «compramos terrenos» (frase exacta) dan 0 anuncios activos.
- **Diseño:** cartel tipográfico sobre foto aérea, render con cifra grande, lista de zonas en fondo oscuro, edificio en línea sobre el lote.
- La búsqueda por la herramienta de anuncios devuelve casi solo ruido (dramas, juegos): lo útil salió de la página pública de la biblioteca
  con frase exacta.

### 1.3 Los 8 creativos (foto 4:5, 1080 × 1350)

| Código | Pieza | Ángulo | Palabra | Foto del banco (huella) |
|---|---|---|---|---|
| AP-01 | ap-socio | Asociación: «Aporta tu terreno. Nosotros, el proyecto.» | APORTE | 8a88c4b8057f · terreno con el valle al fondo |
| AP-02 | ap-potencial | «Antes de vender tu terreno, mira qué se puede construir en él.» | POTENCIAL | 82f4cb7886fd · terreno junto a la vía |
| AP-03 | ap-parado | «¿Lo heredaste o lo tienes guardado hace años?» | PARADO | 49efc539a7d9 · terreno amplio con pasto |
| AP-04 | ap-byron | Byron de frente: «Primero vendemos. Después construimos.» | SOCIO | 49f7cba1fa1d · Byron de pie en un terreno |
| AP-05 | ap-califica | Ficha: «¿Tu terreno califica?» (tres datos) | CALIFICA | 109fea52aee8 · terreno despejado |
| AP-06 | ap-opciones | «Vender no es la única salida»: aporte, permuta o venta | OPCIONES | 13f80c953f21 · maleza y estructura al fondo |
| AP-07 | ap-equipo | «Tú pones el terreno. La obra la pone nuestro equipo.» | OBRA | 1592ca70cdd3 · retroexcavadora al iniciar obra |
| AP-08 | ap-dibujo | «Donde hoy hay un terreno, puede haber un proyecto.» | PROYECTO | 43076ae50359 · terreno con edificio dibujado en línea |

- **Dónde:** `scripts/anuncios/321-aportantes/`: `creativos.py` (dibuja; usa Playwright del entorno de `postpro-321`), `aportantes.json`
  (texto, título, palabra, qué promete, origen de cada frase, referente y foto), `subir.py`, `registrar.py`, `galeria.py` y `meta.json`.
- **Archivos:** Cloudflare R2, `ai-generated-ads/campanas/anuncios-321/aportantes/<id>.jpg` (8 JPG, 2,5 MB). Nada en Supabase Storage.
  `subir.py` firma la subida a mano (SigV4 con httpx): el repo no tiene cliente de S3 y no se agregó ninguna dependencia.
- **Biblioteca del CRM:** 8 filas con `anuncio`, `anuncios-321`, `aportantes`, `por-aprobar` y `borrador-meta`
  (`contenido.pieza` = `anuncios-321-aportantes/<id>`).
- **Banco de material:** el uso quedó anotado en `contenido.usado_en` de las 8 fotos. Siete no se habían usado; la de Byron (AP-04) salió una
  vez en un carrusel de 321.
- **Sin cifras:** ninguna pieza lleva porcentaje, plazo, zona ni tamaño.
- **Cuidados con las fotos:**
  - AP-04: Byron entero (cabeza y pies) y nada encima; se recortó el letrero de un barrio que estaba a la izquierda.
  - AP-07: se difuminó el teléfono pintado en la cabina de la retroexcavadora (no es de 321).
  - AP-08: el edificio es un dibujo y la pieza lo dice («no es un proyecto aprobado»).
  - El banco marca estas fotos como «obra sin identificar»: por eso el rótulo dice «foto real», no «obra de 321».

### 1.4 Campaña en Meta (borrador de Ads Manager, sin publicar)

- Cuenta Le Paysage Properties `459024445362530`, página `108060001396487`, Instagram `17841445688986577`.
- Campaña `120253386711390220` · conjunto `120253386714060220` · 8 anuncios (ids en `meta.json`). Sin errores de validación.
- Público: radio de 35 km alrededor de Quito (Quito y valles), edad 30–65 como sugerencia, Advantage+ audiencia, sin intereses.
- Conversaciones de WhatsApp al +593 96 397 0078. Mejoras automáticas de Meta apagadas en los 8.
- **Presupuesto propuesto: $2 al día.** Black Friday 321 lleva 23 conversaciones por $8,42 = $0,37 cada una (Meta, 12-nov, `anuncios.md`).
  $2 ÷ $0,37 = 5,4 conversaciones al día si este público costara lo mismo; no hay dato propio. Con $2 conviene encender 3 o 4 anuncios.
- **Activar** = `ads_activate_entity` sobre la campaña, solo con el «dale» de Byron dado a esta sesión o a la madre.

### 1.5 Pendiente

1. **Byron:** qué recibe el dueño, en qué zonas y desde qué tamaño. Con eso AP-05 lleva los requisitos escritos y el público se ajusta.
2. **Byron:** elegir piezas en la galería; aprobar el texto en primera persona de AP-04; confirmar que 321 gestiona los permisos en un
   aporte (AP-07 lo dice en el texto); decidir si los $2 entran ya o desde el 28-nov (techo de $6 al día, Black Friday usa $3).
3. **Sesión del agente:** dar de alta las 8 palabras (`src/data/palabras-whatsapp-321.json`), que la palabra marque al lead como
   `aporte_terreno` (hoy la regla pide «aportar… terreno» en la misma frase) y que el filtro no le pida el 50 % de dinero a un aportante.
   Pedido a través de la madre.
4. Registrar los anuncios en `/marketing/anuncios` cuando se publiquen. A las 24 h de activar, revisar `LeadSubmitted` en `meta_eventos`.
5. Sin hacer: reels y carruseles para este público; página propia para aportantes.

<!-- 2026-11-12, 21:00 · corrección del carrusel POTENCIAL (pedido de la madre): lámina 8 «321 Soluciones Inmobiliarias» (decía «321 Negocios
Inmobiliario», que es el nombre de la ficha de marca del CRM: si la marca correcta es la otra, se corrige en Biblioteca → Marca, área de
Marketing) y lámina 2 «El mismo terreno». Rehecho con indicaciones; comparadas las ocho: solo cambiaron esos dos textos. -->
