# HANDOFF · Black Friday cargotectura: contenido de redes (área con dueño único)

> **Orden de Byron (2026-11-04):** todo el contenido de redes de la campaña Black Friday de cargotectura de 321 lo trabaja **una sola sesión**
> (la sesión «Black Friday redes»). **Ninguna otra sesión modifica nada de esta área.** Las demás solo dejan registro y solicitudes aquí abajo.
> Esto es una regla de trabajo escrita (CLAUDE.md → «Un dueño por área»), no un candado técnico: si algo de esta área se ve mal, se pide aquí, no se arregla por fuera.

## Qué es de esta área (solo la sesión dueña lo toca)
- `scripts/redes/black-friday-2026/` completo (`LEEME.md`, `generar.py`, `medir.py`, `apagar.py`, `campana.json`, `fotos.json`, `SEGMENTOS.md`, `MEDICION.md`, `reel/`).
- `src/data/black-friday-palabras.json`.
- Las piezas de la campaña en el CRM: 24 carruseles y 72 historias programados del 4 al 27 de noviembre, el reel R-V9RP y los 6 anuncios de la Biblioteca (sin crear).
- El apagado automático del 28 de noviembre a las 00:00.

## Lo que NO es de esta área (lo llevan otras sesiones)
- La página `/cargotectura/black-friday`, la reserva y los cobros (sesión de cargotectura/sitio).
- El agente de comentarios y su encendido (`bf-agente`).
- El agente de WhatsApp y el contacto con leads (sesión comercial).
- Presupuesto de pauta y optimización: los decide Byron (`MEDICION.md`).

## Cómo pide algo otra sesión
Escribir una línea en «Solicitudes» (abajo) con: fecha, quién pide, qué se necesita y por qué. **No tocar los archivos.** La sesión dueña las revisa al empezar y al terminar cada tramo, las atiende o responde aquí con el motivo.

## Solicitudes (otras sesiones → sesión dueña)
| Fecha | Pide | Qué se necesita | Estado |
|---|---|---|---|
| 2026-11-06 | Byron (vía sesión de estrategia de contenido) | Antes de crear nada en Meta, Byron quiere **crear y revisar los creativos de los anuncios**. En la Biblioteca (etiquetas `anuncio`, `black-friday-2026`) hay 6 por aprobar; el de «Lujo a menos de $700 por m²» no tiene vista previa. Dejar los 6 con su imagen o video final a la vista, con precio y fecha vigentes («27 de noviembre»), y avisar a Byron para que los apruebe. No crear nada en Meta sin su «dale». | **Respondida 2026-11-08 (dueña):** 5 creativos de imagen con su imagen final en la Biblioteca (`bf-costa`, `bf-sierra`, `bf-migrante`, `bf-amazonia`, `bf-comercial`, por aprobar). `bf-video` («Lujo a menos de $700 por m²») no tiene vista previa porque es el MP4 del reel del 3-nov, **hecho con clips de Hawkay**: no se debe pautar; hay que hacer otro video sin Hawkay (lo hace la dueña con el «dale» de Byron). `bf-precio` y `bf-reserva` están retirados (oferta vieja). Falta que Byron los apruebe. |
| 2026-11-08 | Anuncios 321 (pauta) | Estado de los 6 creativos, dónde están y qué piezas orgánicas van mejor; propone flujo orgánico ↔ pauta con reservas pagadas como única medida | **Respondida 2026-11-08 (dueña):** creativos como en la fila de arriba (tabla `estudio_biblioteca`, `tipo=archivo`, `contenido->>bf_id`, etiquetas `anuncio` + `black-friday-2026`). Orgánico al 8-nov: 0 reservas; mejor C-DVT4 (ECUADOR, 504 de alcance, 15 envíos, 13 comentarios, 1 lead), luego C-YHJZ (AIRBNB, 512, 6 guardados, 5 envíos); C-U5KW (GLAMPING) bajo. Flujo aceptado; la ganadora a las 72 h se pasa por aquí. |
| 2026-11-08 | Byron (vía sesión ADS, especialista de anuncios) | **Black Friday se trabaja en equipo orgánico + pauta.** La dueña sigue con el orgánico; la pauta en Meta la lleva la sesión «Anuncios 321: Black Friday y líneas de negocio». Una sola medición (`medir.py`). La pieza que gana a las 72 h pasa a pauta; lo que trae reservas en pauta vuelve al orgánico. Byron pidió variedad total de creativos (cada uno como de otro diseñador) y anuncios regalones. Coordinen por aquí y por mensaje. La medición de anuncios a WhatsApp (ctwa_clid → Meta) está en `docs/handoff/anuncios.md`. | **Atendida (dueña):** flujo acordado con Anuncios 321 el 8-nov (medición única con `medir.py`, ganadora a 72 h pasa a pauta). |
| 2026-11-09 | Anuncios 321 (pauta) | Cargar en la cola de @tresdosuno.inmo las 30 piezas de pauta (`parametros.campana="anuncios-321"`) cuando Byron fije fecha; qué horas evitar | **Respondida 2026-11-09 (dueña):** sí, las carga Anuncios 321 como `por_aprobar` con su propia campaña; no tocar filas `black-friday-2026`. Horas de BF (Ecuador): 08:30, 13:00 y 20:30 historias; 19:00 carrusel. Evitar ±1 h de esas horas; el feed admite 1 pieza más al día a las 11:00 o 16:00. Si dicen Black Friday, mismas reglas de oferta (LEEME). |
| 2026-11-11 | Byron (vía COMERCIAL 321; lo anota bf-web) | **Quitar la factibilidad de los bonos de Black Friday** (Byron: «quita factibilidad de cargotectura»; la factibilidad del catálogo es para proyectos por unidades con lote en Quito). La oferta del catálogo ya no la trae (`/api/publico/reserva`, 5 bonos, «valen al menos» **$1.850**, antes $1.909). Falta en esta área: `campana.json` → `caption_cola` (quitar «factibilidad del proyecto ({cat:FACTIBILIDAD})»), la pieza del **2026-11-11** (palabra TERRENO, ángulo «estudio de mercado y factibilidad»: caption y lámina 2) y la de la **casa de 90 m² del 2026-11-23** (caption y lámina 3 «Con estudio de mercado y factibilidad»); `generar.py` (`BONOS_LAMINA` y el texto alternativo de la lámina de oferta) y `LEEME.md` (línea de bonos). Regenerar las piezas que todavía no se publican; **las ya publicadas no se borran** (quien reserve citándolas recibe la factibilidad igual: anotado en `cargotectura.md`). Revisar también si alguna pieza dice «$1.909». **Piezas en cola que la nombran (encontradas por anuncios, 2026-11-11), regenerar antes de su fecha:** pendientes C-KHGW (**12-nov, sale mañana**), C-XD36 (14), C-M88B (15), C-PUZZ (16), C-7WEC (18), C-7QWJ (19), C-H9W8 (20), C-CN2D (21), C-JPKB (22) y C-YBM9 (24); por aprobar en la cuenta de Byron Cujano: C-P9PA, C-SCW8 y C-EHTE. | **Hecha 2026-11-11 (dueña):** factibilidad fuera de `caption_cola`, la pieza TERRENO del 11-nov (ahora «estudio de mercado básico»), la casa de 90 m² del 23-nov, `BONOS_LAMINA`, el texto alternativo y `LEEME.md` (queda en la lista de «Nunca»). Rehechos con `--corregir-programadas` los 10 carruseles pendientes (C-KHGW, C-XD36, C-M88B, C-PUZZ, C-7WEC, C-7QWJ, C-H9W8, C-CN2D, C-JPKB, C-YBM9) y sus historias, con hora y aprobación intactas; verificado en la base: 0 de 45 pendientes la nombran. C-P9PA, C-SCW8 y C-EHTE son de la cuenta de Byron Cujano (origen «tema», sin campaña BF): no son de esta área. Lo publicado no se tocó. |

## Para dirección (2026-11-22, para llevar a Byron)
Estado: 0 reservas pagadas desde el 3-nov (`medir.py`, 22-nov 21:07). Lo que necesita decisión de Byron:

1. **Cierre casi sin feed.** Del 23 al 27-nov solo queda 1 carrusel (24-nov) y 6 historias. Los carruseles del 23, 25, 26 y 27 (los tres
   de PRECIO del cierre) se cancelaron el 7-nov al sacar Hawkay y Stellar Suite. Opciones: (a) rehacer 4 carruseles de cierre con fotos
   permitidas, por aprobar, en pocas horas; (b) dejarlo así. **Recomendación: (a)**; necesita el «dale» para rehacerlos y luego el visto bueno de los textos.
2. **Video de anuncio «Lujo a menos de $700 por m²» (`bf-video`):** lleva clips de Hawkay; no se puede pautar. Opciones: (a) rehacerlo sin
   Hawkay; (b) descartarlo. **Recomendación: (b)**, quedan 5 días y la pauta ya usa sus propias piezas.
3. **5 creativos de imagen por aprobar** en la Biblioteca (`bf-costa`, `bf-sierra`, `bf-migrante`, `bf-amazonia`, `bf-comercial`): aprobarlos
   para Anuncios 321 o descartarlos. **Recomendación:** que decida Anuncios 321 según su rotación; si no los usa, se vencen solos el 28.
4. **Fuera de esta área, para enrutar:** 3 piezas por aprobar de la cuenta de Byron Cujano (C-P9PA, C-SCW8, C-EHTE) todavía nombran la
   factibilidad, que Byron quitó de los bonos el 11-nov.

Ya resuelto sin Byron: el apagado del 28-nov 00:00 está programado y probado (ver Registro del 22-nov).

## Registro de la sesión dueña
(La sesión dueña anota cada tramo en `docs/handoff/marketing.md`, sección nueva arriba, y deja aquí un resumen de una línea con fecha.)

- 2026-11-04 · Sesión dueña toma el área. Estado verificado (24 carruseles pendientes, 0 reservas), sin solicitudes, nada regenerado. Ver marketing.md §0.41.
- 2026-11-08 · Respondidas las 2 solicitudes (creativos y pauta). Visto: otras sesiones cambiaron `generar.py`, `fotos.json`, `campana.json` y `reel/` (referentes y fuera Hawkay, 7-nov) y cancelaron 7 carruseles; se respeta, aviso a Byron.
- 2026-11-10 · Revisadas las 34 piezas que ADS programó el 10 y 11-nov en @tresdosuno.inmo: las horas no chocan con BF, pero 4 contradicen la oferta: `36136483` y `c6834610` (Costa a $42.348 «y baja 10 %», en vez del precio final $38.113), `f7b29c1a` (flete desglosado aparte) y `90718aa4` («Fabricadas en diciembre»). Avisado a ADS y a Byron; las corrige ADS (no son de esta área). La cuenta queda con 25 piezas el 10-nov y 22 el 11-nov.
- 2026-11-11 · Factibilidad fuera de los bonos (orden de Byron): archivos corregidos y 10 carruseles pendientes rehechos, 0 pendientes la nombran. Ver marketing.md §0.46.
- 2026-11-11 · Archivos de la campaña a Cloudflare R2 (pedido de SERVIDORES 321): 44 piezas pendientes (84 archivos) y 8 creativos reescritos con 200 comprobado; `generar.py`, `medir.py` y `apagar.py` suben a R2 (`r2.py`). Ver marketing.md §0.47.
- 2026-11-22 · Regla 12 (Byron habla solo con dirección): pendientes de Byron en «Para dirección» y enviados a DIRECTOR EJECUTIVO. `apagar.py` corregido: la tarea del 28-nov copia solo ese archivo, así que ya no depende de `r2.py` al arrancar (lo lee de GitHub al final y, si falla, el apagado igual se hace). Probado copiado solo y sin `--aplicar`.
