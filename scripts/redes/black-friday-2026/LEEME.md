# Black Friday de cargotectura (321) · traspaso a la Fábrica de reels

Desde el 2026-11-04 el contenido lo genera la sesión **«Fábrica de reels»** y sus sesiones anidadas (Byron). Esta carpeta tiene todo
lo de la campaña. Historia completa: `docs/handoff/marketing.md` §0.34 a §0.40.

## Estado al 4-nov-2026

- **Publicado (3-nov):** reel con voz https://www.instagram.com/reel/DfTg32hAR9j/ (R-V9RP) y 3 historias. También salió una versión
  muda, https://www.instagram.com/reel/DfTfux9D4HC/, que **Byron tiene que borrar a mano** (la API no lo permite).
- **Programado y aprobado por Byron** (estado `pendiente`, sale solo): 24 carruseles (19:00) y 72 historias (08:30, 13:00, 20:30) del
  4 al 27-nov. La última sale el 27-nov 20:30. Nada después.
- **Anuncios de Meta:** 6 creativos listos en la Biblioteca (etiquetas `anuncio`, `black-friday-2026`), **no creados en Meta**.
  Configuración en `campana.json → anuncios_config` (Le Paysage, $5/día, mensajes a WhatsApp). Opciones de optimización en `MEDICION.md`;
  decide Byron. Nunca cambiar la cuenta predeterminada.
- **Agente de comentarios:** encendido por bf-agente (`redes_lead` y `oferta_agente`). Lee `parametros` de cada pieza (`palabra_clave`,
  `respuesta_comentario`, `mensaje_dm`, `codigo_pieza`, `servicio`). Los privados dejan `{calculadora}` para que el agente la llene.
- **Apagado:** tarea programada «Apagar Black Friday de cargotectura» el 28-nov 00:00 (`apagar.py`): cancela lo no publicado, pausa
  campañas de Meta con «Black Friday» en el nombre y deja la lista manual para Byron. Corre si la app de escritorio está abierta.

## La oferta (lo que dicen las piezas)

- **Hasta 10 % de descuento en Black Friday:** 10 % en módulos de 60 m² o más, 5 % en los de 30 m², sobre el precio del Catálogo 321
  con el flete incluido. Se muestra el precio final y el ahorro sin IVA: «−10 % · ahorras $4.235 + IVA».
- La reserva de $600 solo asegura el precio y se descuenta completa del total. 10 días para firmar, 100 % de vuelta si desiste en el plazo.
- **Nunca:** «Ahorras $600», «$600 vale $1.200», flete aparte, número de cupos, «tanda», «diciembre», crédito acompañado, informe del
  predio, «ves tu casa por videollamada», «constructor desde 2015», «IA», factibilidad (Byron, 2026-11-11: no es bono de cargotectura).
- Solo «Cupos limitados». Fecha siempre «27 de noviembre». Byron: «CBR. Byron Cujano, empresario, constructor y CEO de 321 Soluciones
  Inmobiliarias»; gancho «habla directo con el CEO, gratis» (videollamada de 20 min).
- Bonos: 20 min gratis con el CEO, estudio de mercado básico, inspección preentrega con informe firmado, 3 meses de
  administración de Airbnb sin comisión (si 321 administra) y la suite publicada en las cuentas de 321. Sin total sumado.

## Archivos

| Archivo | Qué es |
|---|---|
| `campana.json` | Oferta, texto de cada día (segmento, palabra, fotos, láminas, caption), cola común, 6 anuncios, `anuncios_config`. Las cifras van como marcas: `{cprecio:CODIGO:region}`, `{cahorro:…}`, `{cm2:…}`, `{cat:CODIGO}`, `{catbasico:…}`, `{airroi:…}`, `{trad:…}`, `{cupos_frase}`, `{faltan}`, `{semanas_carnaval}` |
| `../../src/data/black-friday-palabras.json` | Palabras clave (PRECIO, AIRBNB, TERRENO, ECUADOR, GLAMPING, OFICINA, CEO): segmento, promesa, entrega y privado (`dm`). Compartido con bf-agente |
| `fotos.json` | Las fotos: `usar` (Byron decide), `foco` (encuadre sin cortar cabezas), `segmentos`, `propia` y `cuenta` (2026-11-07: sin `propia: true` es **referente** → «Referente · obra» en la imagen, línea en el caption y `parametros.referentes`; registro en `src/data/obras-fotos.json`) |
| `generar.py` | Dibuja láminas, historias y anuncios, pone la marca de agua, sube y crea o actualiza filas |
| `medir.py` | Reservas pagadas por pieza, palabra y anuncio (el éxito de la campaña) |
| `apagar.py` | Apagado del 28-nov |
| `r2.py` | Subida a Cloudflare R2 (desde el 11-nov los archivos viven ahí, misma ruta que tenían en Supabase) |
| `reel/` | Reel en HyperFrames (`reel/LEEME.md`) |
| `SEGMENTOS.md`, `MEDICION.md` | Investigación con fuentes: creativo = segmentación; reserva como evento de éxito y aprendizaje de Meta |

## Cómo se trabaja

Con el Python del estudio: `C:\dev\postpro-321\.venv\Scripts\python.exe scripts/redes/black-friday-2026/generar.py …`
(`BF_SALIDA` = carpeta local de salida).

- `--dia 2026-11-12`: dibuja un día en local para revisar, sin subir nada.
- `--subir --corregir-programadas [--dia …]`: rehace piezas ya programadas sin tocar su hora ni su aprobación. Nunca toca las publicadas.
- `--subir --corregir-programadas --anuncios`: rehace los creativos de Meta en la Biblioteca.
- `--fotos`: escribe en `BF_SALIDA/fotos-usadas.json` qué foto va en cada pieza.
- Después de cambiar textos: verificar en la base que ninguna pieza pendiente diga lo prohibido, y mirar las láminas a ojo antes de decir que está listo.
- Página de revisión para Byron: https://claude.ai/artifact/8KFiyPWFAcfRWfXAYW4Luh (privada; se rehace con el script de la sesión bf-redes, o con una página nueva).
