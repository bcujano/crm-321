# 21 · Landings de 321 (2026-10-10)

Mismo sistema y reglas que las landings de Academy (`14-diseno-landings.md`), con los datos de 321: **Catálogo 321** (productos y servicios), **Propiedades** y landings libres.

## Piezas
- SQL 050: `landings_321` (slug, tipo, fuente, estilo, objetivo, textos en `landing` jsonb, token de vista previa) y `landings_321_metricas` (contadores diarios por titular: vistas, clics, envíos; función `landing321_sumar`). La marca vive en `academy_config` clave `marca_321` (nombre, WhatsApp, colores, logos): datos, no código.
- `src/lib/landings321/`: `fuentes.ts` (`fichaDe`: precio, fotos y características se leen del origen cada vez), `servidor.ts` (slug, vista previa, verificación para publicar, datos públicos), `ia.ts` (textos con costo antes; sin precios, cifras ni testimonios), `disenos.ts`.
- Público: `/l/<slug>` (`?vp=<token>` = vista previa privada que **no guarda nada**; `?estilo=` y `?titular=n` solo en vista previa). Formulario → `POST /api/publico/landing` (lista blanca, trampa para bots, límite por IP) → `upsertLeadByPhone` (lead con fuente/UTM en Notas «Campo: valor» y en Actividad) + evento Lead a Meta (CAPI con `LANDINGS321_PIXEL_ID`). Vistas y clics: `/api/publico/landing/evento` (un renglón por día y titular).
- Admin: Marketing → **Landings 321** (`/marketing/landings`): crear desde una fuente, textos, solo-datos-reales (testimonios, cifras, urgencia con fecha), fotos, enlace con UTM, métricas, publicar/borrador/archivar.
- Diseños hechos: **Editorial**, **Alta conversión**, **Minimalista**. Pendientes de portar desde Academy: Lujo, Corporativo, Aurora, Vibrante, Kraft, Tecnológico, Sereno (cada uno es un archivo en `src/components/landings321/` que recibe `Kit321`).
- Pendiente: dominio propio (hoy `crm.321archlab.com/l/<slug>`; variable `LANDINGS_URL`), Pixel propio (`LANDINGS321_PIXEL_ID`), tarjeta «precio» por temporada, calculadora/mapa en propiedades.
- Reglas: ninguna letra sobre la foto; titular de resultado; un CTA fuerte; barra fija móvil con precio; urgencia solo con fecha real; cifras/testimonios solo si los escribe una persona.
