# HANDOFF · Webs y landings

> Área: landings y páginas de venta de 321 (no de Academy). Dueña de `src/app/aportantes/` y `src/components/aportantes/`.
> Cargotectura (`/cargotectura`) y el sitio de 321 tienen su propia área: solo se tocan cuando esa área lo pide.
> Reporta a dirección general (`handoff/direccion-general.md`). Regla 12 de `CLAUDE.md`: no se le pregunta nada a Byron.

## §1 · 2026-11-25 — Landing de aportantes de terreno (`/aportantes`) · EN CONSTRUCCIÓN

Encargo de Byron: «quiero empezar por una landing para aportantes de terreno. Debe ser scrolljourney tipo /cargotectura».

**Qué se estudió (no se vuelve a investigar):**
- `/cargotectura` = `page.tsx` (servidor: precios vivos) + `Pagina.tsx` (cliente: GSAP + Lenis cargados a demanda, portada de 720 vh
  con animación pegada, `ComoTrabajamos` pegada con SVG que avanza con el scroll, cursor propio, `prefers-reduced-motion` → versión quieta)
  + `layout.tsx` (fuente Bricolage, JSON-LD, `<Embudo>`).
- Medición y captación están TODAS en `components/proyectos/Embudo.tsx`: Pixel (PageView + ViewContent), rastreo en `pagina_sesiones`
  (`lib/pagina/rastreo.ts`, slug en `PAGINAS_MEDIDAS`), UTM/fbclid/ad_id guardados en localStorage, y **intercepta todo enlace
  `https://wa.me/`**: la primera vez abre un formulario (nombre + WhatsApp + consentimiento), manda `POST /api/publico/cargotectura`
  (lead por teléfono con UTM, `anuncio_id`, pieza, evento Lead por CAPI con el mismo `event_id` del Pixel) y abre WhatsApp con el
  mensaje. El `ctwa_clid` solo existe en anuncios que abren WhatsApp directo; en la web se mide con UTM/fbclid/ad_id.
- La palabra clave solo se detecta si el mensaje es la palabra con saludo (`lib/palabras-whatsapp.ts`): el mensaje de la landing es
  «Hola, POTENCIAL» (palabra `POTENCIAL`, familia `aporte_terreno`, ya en `src/data/palabras-whatsapp-321.json`).

**Decisión de diseño:** el Embudo se generaliza con propiedades (por defecto sigue siendo el de cargotectura, sin cambios para ella) en
vez de copiarlo. El endpoint de aportantes es propio (`/api/publico/aportantes`) porque las notas, la clasificación y el evento son otros.

**Para dirección** (lo que falta aprobar; se completa al cerrar el tramo)
