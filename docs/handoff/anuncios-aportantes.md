# HANDOFF · Anuncios 321: aportantes de terreno

> Área: **pauta de Meta de 321 para dueños de terreno que lo aportan a un proyecto** (cuenta Le Paysage Properties).
> Dueña: sesión «Anuncios 321: aportantes de terreno», subsesión de la madre ADS. Archivos propios: `scripts/anuncios/321-aportantes/`.
> No toca `scripts/anuncios/321/` (cargotectura y Black Friday), ni la medición (madre), ni el agente de WhatsApp (sesión «SEGUIMIENTO,
> AGENTE Y CITAS»).
> Regla: **nada se activa, gasta ni sale a clientes sin el «dale» de Byron.** Todo lo de abajo está en borrador.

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
