# HANDOFF · Anuncios 321: aportantes de terreno

> Área: **pauta de Meta de 321 para dueños de terreno que lo aportan a un proyecto** (cuenta Le Paysage Properties).
> Dueña: sesión «Anuncios 321: aportantes de terreno», subsesión de la madre ADS. Archivos propios: `scripts/anuncios/321-aportantes/`.
> No toca `scripts/anuncios/321/` (cargotectura y Black Friday), ni la medición (madre), ni el agente de WhatsApp (sesión «SEGUIMIENTO,
> AGENTE Y CITAS»).
> Regla: **nada se activa, gasta ni sale a clientes sin el «dale» de Byron.** Todo lo de abajo está en borrador.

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
