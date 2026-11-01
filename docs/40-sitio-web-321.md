# 40 · Sitio web de 321 Soluciones Inmobiliarias (propuesta, 2026-10-28)

> **Estado:** PROPUESTA. No se construye nada hasta el «dale» de Byron. Lo marcado «decisión pendiente» lo elige Byron.

## 0 · Qué hay hoy (investigado)
- **`321archlab.com` y `www` muestran «Account Suspended»** (hosting viejo, IP 216.238.104.48). Hoy la marca no tiene casa.
- En vivo y en Vercel: `crm.321archlab.com` (CRM), `academy.321archlab.com` (iAcademy, servido desde el CRM por rewrite de host en
  `next.config.ts`), `crm.321archlab.com/byroncujano` (página personal con 3D, doc 35) y `cargotectura.321archlab.com`
  (inversión en contenedores, otro proyecto).
- Datos que el CRM ya tiene y el sitio puede leer sin inventar: obras (`/api/obras`, con fotos y avance; `obra-publica` ya
  comparte una obra por token), propiedades (`properties`), Catálogo 321, informe de lote (`lib/pagina/informe-lote.ts`,
  «Consulta tu lote»), cursos y ebooks, captura de leads + WhatsApp primero.
- Credenciales con respaldo (doc 38): licencia ACBR-B 280, Máster en Construcción Civil, S.A.S. bajo Supercías, ciclo completo
  tierra → diseño BIM → obra civil y modular → marketing → cierre; micromercados Tumbaco, Ilinizas/páramo, Quito.

## 1 · Qué es (y qué no)
La casa de la **empresa**, no de Byron (eso es `/byroncujano`) ni de la IA (AiUDA) ni de la educación (iAcademy): esas tres
quedan enlazadas al pie. Cuatro públicos, cuatro puertas, todas a WhatsApp o al CRM:
1. **Quiero comprar / arrendar** → propiedades y proyectos disponibles.
2. **Quiero invertir** → proyectos en preventa, contenedores habitables (Cargotectura), cifras solo con respaldo.
3. **Tengo un terreno** → «Consulta tu lote» (ya existe) → aporte o desarrollo conjunto.
4. **Quiero construir / vender lo mío** → diseño, construcción, corretaje.

## 2 · Concepto «ultra wow»: **Del plano a la llave**
Un solo recorrido con scroll que cuenta el ciclo completo de 321, que es lo que ninguna inmobiliaria de Quito puede contar:

| Capítulo | Qué pasa en pantalla |
|---|---|
| 1 · La tierra | Curvas de nivel reales de la sierra se dibujan con luz; el lote aparece y se mide solo |
| 2 · El plano | Líneas de AutoCAD se trazan sobre el lote: planta, cortes, cotas que cuentan |
| 3 · El modelo | El plano se levanta en 3D (alambre → volumen BIM con juntas y textura) |
| 4 · La obra | Cuadrillas, hiladas, avance real de una obra del CRM (fotos y % de avance leídos de la base) |
| 5 · La llave | El render se funde en la **foto real** terminada; la puerta se abre y entra la luz |
| 6 · La ciudad | Se aleja la cámara: mapa de Tumbaco–Quito–Ilinizas con cada proyecto latiendo |

Después del recorrido, el sitio «normal» (rápido, sin 3D): proyectos, propiedades, servicios, credenciales, testimonios reales,
preguntas y cierre con las 4 puertas.

**Distinto de `/byroncujano`** (regla «cada estilo es otro diseño completo»): allá es oscuro con lima y la persona protagonista;
aquí el protagonista es la **obra**. Propuesta visual: lienzo de papel de plano (crema cálido), tinta grafito, un solo color de
acción (terracota/ladrillo), tipografía editorial grande con una de trazo técnico para cotas. Se reutiliza el motor 3D del
CRM (`components/pagina/cine/escena.ts`) en vez de escribir otro (regla E), con su freno de calidad y modo «reducir movimiento».

## 3 · Páginas
- **Portada** (el recorrido + puertas).
- **Proyectos** `/proyectos/<slug>`: ficha cinemática por proyecto (galería, plano, avance real, ubicación aproximada, botón WhatsApp con el proyecto escrito).
- **Propiedades** `/propiedades`: filtro por tipo, sector y precio; ficha con foto, metros, precio del CRM.
- **Consulta tu lote** (reuso de lo existente).
- **Servicios**: diseño y planos municipales · construcción civil y modular · corretaje · avalúo comercial · contenedores habitables.
- **Nosotros**: la empresa, credenciales con respaldo, el equipo.
- **Contacto**: WhatsApp primero, formulario que crea el lead en el CRM con fuente «Sitio web».
- Inglés opcional (fase 2) para inversionistas de NY/Ottawa.

## 4 · Cómo se construye
- **Vive dentro del CRM** (como Academy): `321archlab.com` → rewrite de host a `src/app/sitio/…`. Un solo repo, despliegue desde
  `main`, lee los datos del CRM por el servidor (nunca la llave pública desde el navegador).
- **Replicable**: textos, colores, fotos, proyectos y redes en la base (tabla `sitio_empresa`, migración nueva con
  `asegurar_empresa_id()` y `cerrar_rls()`), editables en un panel del CRM. Otra inmobiliaria cambia datos, no código.
- **SEO real** (lo que el 3D no debe romper): páginas servidas en el servidor, metadatos y Open Graph por proyecto, `sitemap.xml`,
  datos estructurados `RealEstateAgent` y `Residence`. Objetivo: Lighthouse móvil ≥ 90 en todo lo que no es el recorrido; el 3D se
  carga aparte y solo en la portada.
- **Medición**: un solo Pixel (Meta) + eventos propios (vista de proyecto, clic a WhatsApp por puerta, consulta de lote).
- Reglas A–J del `CLAUDE.md`: ninguna cifra sin respaldo, términos con ayuda donde aplique, todo en español correcto.

## 5 · Fases
| Fase | Entrega | Verificación |
|---|---|---|
| 0 | Rewrite de host, esqueleto, tabla y panel de contenidos | `tsc`, `build`, vista previa local |
| 1 | Portada con el recorrido «Del plano a la llave» + las 4 puertas | Capturas escritorio y celular, 60 cuadros/s sin 3D |
| 2 | Proyectos y propiedades con datos reales del CRM | Fichas con datos reales, Lighthouse |
| 3 | Servicios, Nosotros, Contacto → lead en el CRM | Lead de prueba creado y borrado |
| 4 | SEO, Pixel, sitemap, inglés | Validadores de Google y Meta |
| 5 | **Publicar**: Byron apunta el DNS de `321archlab.com` a Vercel | Solo con su «dale» |

## 6 · Lo que pone Byron
- Apuntar el dominio (DNS en su proveedor) cuando toque publicar, y dar de baja el hosting suspendido.
- Fotos reales de cada obra terminada y en curso (si no hay foto, el capítulo usa render y lo dice).
- Logo vigente de 321 y testimonios con autorización.

## 7 · Decisiones de Byron (2026-10-28)
1. **Dominio: `321archlab.com`.**
2. **Dirección visual: «varias referencias únicas, no quiero nada igual».** Nada de plantilla ni copia de un sitio: se mezclan
   varias referencias distintas en un diseño propio. Siguiente paso: tres direcciones originales para que elija (§8).
3. **Cargotectura se absorbe en el sitio**: se reconstruye adentro (inversión en contenedores habitables) y
   `cargotectura.321archlab.com` redirige a su sección. Antes de construir: localizar su repo y su contenido actual.

## 9 · Referencias reales (2026-10-28) — Byron descartó A, B y C: «no me gusta ninguno, revisa Refero»
- **Refero:** Refero Styles prohíbe en `robots.txt` a los agentes de Anthropic y la navegación a `refero.design` fue rechazada
  desde aquí: solo se leen fichas que Byron pase. Mobbin es de apps (con sesión). Se recorrieron Awwwards (inmobiliaria y
  arquitectura, solo premiados) y Lapa Ninja (81 sitios inmobiliarios).
- Recorridos en el navegador, con el rasgo que vale la pena tomar (se toma el rasgo, no el sitio):

| Sitio | Premio | Rasgo único |
|---|---|---|
| [Sobha Privy Collection](https://sobha-privy-collection.com/) | Sitio del día | Escultura 3D líquida negra como protagonista; serif itálica + versales; mapa 3D aparte |
| [ERA Residence](https://www.era-residence.com/) | Sitio del día | Tipografía gigante que se parte y se reacomoda con el scroll, palabra a mano encima |
| [Likova](https://likova.space/) | Sitio del día | Intro: cubos de vidrio que se ensamblan; el logo queda en una caja que recorta el render |
| [Belgrade Arbor](https://belgradearbor.rs/en) | Sitio del día | Precarga de marca con porcentaje; identidad de color propia (verde profundo) |
| [Loam House](https://residences.loamhouse.com.au/) | Mención | El registro del lead vive dentro de la portada, sobre la foto del lugar |
| [Quinta D. Amália](https://www.quintadamalia.com/) | Mención | Sin foto: una luz de color difusa que se mueve detrás del titular |
| [360 Lexington](https://360lexingtonave.com/) | Mención | Puertas por público en la portada (comercio / oficinas) = nuestras 4 puertas |
| [LPAS](https://lpas.com/) | Sitio del día (arq.) | Foto real de obra a sangre y el proceso como relato |
| [21Oaks](https://21oaks.org/) | Mención | Interior real a pantalla completa con miniaturas para cambiar de ambiente |

## 10 · Referencias «locas» (2026-10-28) — Byron: «todas son tan comunes… dopamina visual a tope»
Byron descartó las de §9 por comunes. Pide efecto wow en **todo** el recorrido (animaciones, transiciones, efectos, color; no fotos).
Piso a superar: `/byroncujano` (oscuro + lima, letras cromadas, terreno en alambre, ladrillos 3D que se levantan con scroll).
Todas abiertas en el navegador el 2026-10-28 (en vivo). Se toma la mecánica, no el sitio:

| Sitio | Mecánica que rompe la cabeza |
|---|---|
| [Igloo Inc](https://www.igloo.inc/) — Sitio del año Awwwards 2024 | Mundo de hielo 3D; cada sección se congela y se rompe en partículas; diseño de sonido |
| [Lusion](https://lusion.co/) — Sitio del año (desarrollo) 2023 | Objetos 3D con física que se empujan con el cursor; túnel 3D para entrar a cada proyecto |
| [Oryzo](https://oryzo.ai/) — Lusion, 2025 | Lanzamiento estilo Apple de un posavasos de corcho: render 3D exagerado, el humor como gancho |
| [Bruno Simon](https://bruno-simon.com/) | El sitio es un mundo que se recorre manejando un carrito 3D |
| [Active Theory](https://activetheory.net/) | El sitio entero es una escena 3D: se navega dentro del mundo, no por páginas |
| [Zentry](https://zentry.com/) | Portales de video: un recorte pequeño se abre a pantalla completa al hacer clic |
| [Lando Norris](https://landonorris.com/) | Casco 3D protagonista y transiciones con sensación de velocidad |
| [DeepSee Commerce](https://deepseecommerce.com/) | Cámara que baja bajo el agua alrededor de un iceberg con niebla y luz |
| [Iventions](https://iventions.com/) | Cada proyecto es una instalación iluminada en un espacio 3D |
| [Mat Voyce](https://matvoyce.tv/) | Letras que se estiran, rebotan y se recombinan con el scroll |
| [Unseen Studio](https://unseen.co/) | Ritmo de movimiento tipográfico impecable entre secciones |

**Lo que nadie tiene (propuesta para 321):** una **Quito/sierra en miniatura viva** donde el scroll es el tiempo — el terreno se
mide, el plano se proyecta como láser, el concreto se «vierte» como líquido entre secciones (transición), la grúa sigue al cursor y
cada proyecto real se levanta en time-lapse; día → atardecer → noche con las ventanas encendiéndose; sonido de obra opcional.
Transiciones: portal (Zentry) al entrar a un proyecto, física (Lusion) en los bloques, tipografía elástica (Mat Voyce) en titulares.

**Maqueta «Quito viva» (2026-10-28):** [`maquetas/quito-viva.html`](maquetas/quito-viva.html) — servir con
`python -m http.server` dentro de `docs/maquetas` y abrir `quito-viva.html` (Three.js por CDN). Capturas `capturas/qv-*.png`.
Qué tiene: precarga «321» que se llena de concreto · sierra en miniatura con curvas de nivel que brillan · láser que barre el
terreno y marca el lote · plano azul que se dibuja de izquierda a derecha · módulos que caen y rebotan hasta formar las torres ·
grúa que sigue al cursor con su carga · día → atardecer → noche con ventanas que se encienden (resplandor) · al cambiar de capítulo
el concreto se vierte en pantalla y el nombre del capítulo queda recortado en él · letras que se ensanchan cerca del cursor y se
estiran con la velocidad del scroll · tarjetas de proyecto que se abren a pantalla completa como portal · 4 puertas que se abren
y dejan salir la luz · cursor con coordenadas del terreno. Respeta «reducir movimiento». Proyectos y textos son de ejemplo.
**Descartada por Byron (2026-10-30): «parece video juego. somos una empresa que ofrece arquitectura y proyectos inmobiliarios de
lujo… no quiero ser clásico, quiero romper todo pero no parecer videojuego».** Le encantan **Oryzo** e **Iventions**.

**Maqueta «Galería» (2026-10-30) — Oryzo + Iventions, con fotos reales:** [`maquetas/galeria.html`](maquetas/galeria.html).
Servir desde la **raíz del repo** (`python -m http.server` en `C:\dev\crm-321`) y abrir `/docs/maquetas/galeria.html`: las fotos se
leen de `public/proyectos/`. Capturas `capturas/gal-*.png`.
- **Lanzamiento (Oryzo):** negro, «321 Soluciones Inmobiliarias presenta», titular gigante sans + itálica serif bronce, líneas que suben.
- **Galería (Iventions):** sala oscura, cámara quieta; cada proyecto es una obra colgada con su cono de luz, polvo suspendido, piso de
  piedra pulida con reflejo y charco de luz. Al bajar, la obra encendida gira y se retira a oscuras y la siguiente entra y se enciende.
  Seis proyectos reales (Chimborazo, Yambo, Cabaña 30 m², Casa de campo 120 m², Ayangue, La Aldea · Olón); los textos de cada uno son de ejemplo.
- **Del plano a la llave (sección clara):** el dibujo a línea de la cabina Chimborazo (sacado de su foto por detección de bordes,
  `maquetas/img/plano-chimborazo.webp`) se corta con el scroll y aparece la foto real entregada.
- **Puertas:** cuatro filas tipográficas grandes; al pasar, la foto del proyecto aparece y sigue al cursor.
- Sin grúas, rebotes, neón ni sonido. En el sitio real, proyectos, fotos y textos salen del CRM.
**Descartada por Byron (2026-10-30): «no me gusta»** — muy oscura/triste, fotos en cuadros, poco wow, tipografía. De Oryzo e
Iventions ama: **objeto 3D real explorado con el scroll, humor y actitud, transiciones de cámara, luz y materiales**.

**Maqueta «Cabina» (2026-10-30) — lanzamiento de producto, luz de día:** [`maquetas/cabina.html`](maquetas/cabina.html)
(servir desde la raíz del repo como Galería). Capturas `capturas/cab-*.png`.
- La **Cabina Chimborazo modelada en 3D** a partir de sus fotos (frente vidriado retranqueado bajo marco de madera lacada, tablas
  horizontales, celosía, ventana alta, escalera al techo, deck, pilotes) sobre una **tajada de páramo** con pajonal, como maqueta de
  arquitecto. Materiales: madera con laca (clearcoat), acero negro, vidrio con transmisión, reflejos de cielo andino, sombras suaves.
- Guion de cámara con el scroll: inicio (palabra gigante «CHIMBORAZO» detrás de la cabina, «El volcán no está incluido. La vista sí.»)
  → **despiece** (cubierta, lados, fondo y ventanal se separan con rótulos) → **«Dale la vuelta»** (la cabina gira con el cursor) →
  **noche** (cielo azul profundo, luz cálida adentro, LED del techo) → la cámara entra por el ventanal, destello blanco →
  **«No es un render. Ya existe.»** fotos reales a pantalla completa que corren de lado → «Y no es la única»: tarjetas a pantalla
  completa que se apilan (Yambo, Cabaña 30 m², Casa de campo 120 m², Ayangue) → «¿Qué quieres construir?» con foto que sigue al cursor.
- Tipografía Bricolage Grotesque + DM Mono. Humor en los textos (de ejemplo; nada de cifras inventadas: los m² salen del nombre del proyecto).
- Celular: la cámara se aleja 1,55× y los rótulos del despiece se ocultan.
**Veredicto de Byron (2026-10-30): «mejoró pero no me mata; me gusta el hero y la animación»** → probar con el **Edificio Le Paysage**
(obra de 321) y avanzar.

**Maqueta «Le Paysage» (2026-10-30):** [`maquetas/paysage.html`](maquetas/paysage.html) — mismo motor que «Cabina» con el edificio
modelado desde `public/pagina/byroncujano/propiedad-edificio.webp` y `propiedad-paysage.webp`: planta baja libre sobre columnas,
cuatro bandejas de hormigón visto que se corren en voladizo, vidrio de piso a techo con perfiles negros, pilares blancos, barandas de
vidrio, celosía de bloque, caja y plafones de madera naranja, cubierta inclinada con alero; jardín con camino curvo y jardinera redonda.
Hero «LE PAYSAGE» detrás del edificio · despiece **piso por piso** · giro con el cursor · noche con cada piso encendido distinto ·
fotos reales del edificio · luego Chimborazo, Yambo, etc. Capturas `capturas/lp-*.png`. Solo hay 2 fotos del edificio en el repo.

**Byron (2026-10-30):** «me gusta la entrada hasta la transición; lo de después es corriente. **Toda** la página debe ser wow:
cambiar dirección del scroll, romper patrones, dopamina rápida, querer seguir descubriendo». Ofrece el **Revit** para el 3D real.
→ Pedirle **exportación FBX o glTF** (o IFC) del modelo; se convierte a `.glb` comprimido (Draco) y reemplaza el modelado a mano.

**Le Paysage v2 — la segunda mitad rehecha (cada sección rompe el patrón de la anterior):**
1. **Rayos X:** foto real del edificio; el cursor deja una estela que destapa el **plano** debajo (dibujo a línea `img/plano-paysage.webp`).
2. **Tres, dos, uno…:** «321» gigante; al bajar la cámara **entra por dentro del 1** y aparece Yambo a pantalla completa: «…y ya estás adentro.»
3. **Carrusel cilíndrico 3D:** bajar = girar 9 proyectos reales; tocar uno lo abre como **portal** a pantalla completa.
4. **Manifiesto horizontal:** el scroll vertical mueve la pista **de lado**; letras elásticas (se ensanchan con el cursor, se tuercen con la velocidad); una palabra rellena con foto.
5. **Columnas opuestas:** tres columnas de fotos reales que corren en sentidos contrarios, lema en `difference` encima.
6. **Física (Matter.js):** las seis opciones caen como fichas; se agarran y lanzan; tocar sin arrastrar = elegir.
7. **Firma:** «321» gigante con la luz siguiendo al cursor por dentro.
El header pasó a `mix-blend-mode:difference` (se lee sobre cualquier fondo). Respaldo de la v1: no se guardó en el repo.

**v3 — orden y coherencia (Byron 2026-10-30: «va mejorando… orden sobre todo y coherencia»):** el recorrido es un relato de
6 capítulos — 01 Le Paysage · 02 Del plano a la obra · 03 Lo que hacemos · 04 Proyectos (zoom por el «1» → carrusel) ·
05 Obra real · 06 Tu turno. Índice fijo arriba al centro («03 / 06 · Lo que hacemos» + rayas clicables). Cada capítulo con el
mismo rótulo «0X · Nombre». Una sola tipografía (Bricolage; fuera Anybody). Fondos alternados oscuro/claro sin repetir dos seguidos.
«Obra real» con velo oscuro (lema legible) en vez de `difference`. Pendiente: el modelo de Revit (FBX/glTF/IFC) que mandará Byron.

**v4 (2026-10-30), pedidos de Byron:**
- Fotos sin sobre-zoom: a pantalla completa se muestran **enteras** sobre la misma foto desenfocada (las fotos del repo miden 1080–1400 px).
- Carrusel más grande (≈470 px por tarjeta) y **arrastrable** de lado; ya no hay que terminar la ruleta para seguir.
- Tramos fijos acortados (rayos X 140vh, desarrollo 280vh, zoom 200vh, carrusel 220vh, obra 170vh).
- **Desarrollo inteligente** (método 321): «Leemos la tierra. Dibujamos. **Primero vendemos. Después construimos.** Y entregamos.» + sello giratorio.
- **Menú desplegable** desde el índice «04 / 07 · Proyectos ▾»: los 7 capítulos + accesos a todo 321; Esc cierra.
- **07 · Todo 321 — el sitio como centro de todo:** Proyectos (Le Paysage, catálogo público) · Landings (salen solas al publicarse;
  hoy 6 en borrador) · AiUDA Academy (portada + 5 cursos publicados) · Personas (/byroncujano). Iconos que se dibujan, cinta de
  destinos. **En el sitio real se lee del CRM** (`landings` publicadas, `academy_cursos` publicados, `pagina_personal` publicadas,
  catálogo): agregar algo en el CRM lo agrega aquí, sin tocar código.
- Toques de motion graphics (no como estilo): sello giratorio, iconos de línea que se dibujan, cinta que corre con el scroll.

**Regla (Byron 2026-10-30): «Todo 321» es SOLO 321.** Nada de AiUDA/Academy ni páginas personales. Grupos: **Proyectos 321**
(Le Paysage, catálogo público, preventas) · **Tu terreno** (consulta de lote, factibilidad, desarrollarlo con 321) · **Servicios que
damos con herramientas del CRM** (avalúo ← `mercado/avaluo`; estudio de mercado ← `mercado/acm`; análisis de inversión ←
`mercado/inversion`/`calculadora-roi`; diseño y construcción con avance en línea ← `obras` + `obra-publica`; cabinas y contenedores ←
`cotizacion`; administración de propiedades con reporte en línea ← `admin-airbnb` + `admin-publica`; corretaje ← `properties`) ·
**Landings** publicadas. Cada servicio lleva a WhatsApp de 321 con el servicio ya escrito (en la maqueta apunta a «Tu turno»).
Las fotos del edificio viven hoy en `public/pagina/byroncujano/`; en el sitio real se pasan a la carpeta de 321.

**v6 — posicionamiento (Byron 2026-10-30):** «no quiero hacer lo que hacen todas las constructoras; yo soy **desarrollador**, mi
empresa es el vehículo, hacemos lo que nadie hace». 9 capítulos: 01 Le Paysage · 02 Del plano a la obra · 03 Desarrollo inteligente
(«No somos constructora. Somos desarrolladores.» + método) · **04 Lo que nadie hace** (acordeón que avanza solo: flipping, split,
captación de terrenos, fondos e inversionistas, **corretaje exclusivo 5 %** en venta y renta, en todas las plataformas —
«Plusvalía, por supuesto» = el portal Plusvalía, confirmado por Byron —, consultorías) · 05 Proyectos · 06 Obra real ·
**07 Equipo** (cuerpo técnico, cuerpo operativo, IA en todo el proceso) · 08 Tu turno (opciones del negocio real) · 09 Todo 321.
Hub: Proyectos 321 (Le Paysage, `crm.321archlab.com/proyectos`, catálogo, preventas) · **321 Cargotectura**
(`cargotectura.321archlab.com`, cotizar) · Landings publicadas · Negocios y consultorías · **Academy solo con cursos inmobiliarios**
(hoy publicados: «Fichas y descripciones que venden», «Responde en minutos…»; en el sitio real se filtran por tema inmobiliario).

## 8 · Tres direcciones propias (descartadas por Byron el 2026-10-28)
Maqueta interactiva: [`maquetas/direcciones-sitio-321.html`](maquetas/direcciones-sitio-321.html) (abrir en el navegador) ·
captura: [`capturas/direcciones-sitio-321.png`](capturas/direcciones-sitio-321.png).

- **A · Tierra viva.** El sitio es un terreno: todo el fondo son curvas de nivel que reaccionan al cursor como agua; las secciones
  emergen del suelo como maquetas de madera y concreto con luz rasante de atardecer andino. Material, táctil, cálido.
- **B · Taller de obra.** Estética de bitácora de construcción: papel de plano, cotas, sellos, cinta, fotos reales sujetas con clip,
  todo se arma «a mano» mientras bajas. Cada proyecto es una carpeta que se abre. Honesto, artesanal, cero corporativo.
- **C · Luz de adentro.** Noche sobre Quito: cada proyecto es un volumen que se enciende desde dentro al pasar; la tipografía
  gigante se recorta y deja ver la obra por las letras. Dramático, cinematográfico, premium.


**v7 (2026-10-30) — segunda mitad rehecha según la revisión de Byron:**
- **Copy:** luxury pero cercano; titulares en Bricolage + **Instrument Serif itálica** (la personalidad); cero «agarra y lánzala».
- **02 Del plano a la obra:** díptico a pantalla completa. Izquierda, **elevación frontal en líneas** sacada del propio modelo 3D
  (aristas sin líneas ocultas, papel azul, ejes); derecha, la foto. Corte que avanza con el scroll. Se reemplaza sola por la elevación
  de Revit en `public/sitio/fotos/02-plano/elevacion-frontal.svg`.
- **03 Desarrollo inteligente:** «Construimos para ti. Y desarrollamos lo nuestro.» — sí construimos por encargo; el método
  (primero vendemos, después construimos) es para los proyectos propios.
- **04 Lo que nadie hace:** 8 tarjetas con foto: Flipping llave en mano (servicio para el inversionista: conseguimos, transformamos,
  vendemos), Split, **Terrenos en aportación**, Inversionistas, Corretaje exclusivo 5 % (todos los portales, Plusvalía incluido),
  Consultorías, Construcción por encargo, **Cargotectura → crm.321archlab.com/proyectos**. Cada una lleva a su landing
  (hoy WhatsApp con el tema escrito). **Pendiente:** una landing por negocio con motion graphics, precios, tiempos y calculadora.
- **05 Proyectos:** entrar por el «1» → escenario de cine: la foto del proyecto de turno a pantalla completa de fondo, nombre gigante,
  rueda 3D con reflejo, ficha y «Todos los proyectos».
- **07 Equipo:** cada rol trae su foto pegada al cursor (`07-equipo/*.jpg`).
- **08 Entregables del CRM 321 (monetizar):** avalúo, estudio de mercado, factibilidad, consulta de lote, landing, contenido IA,
  asistente WhatsApp IA, documentos IA, control de obra, administración de alquileres; al pasar sale el «documento». Cada uno «Pídelo».
- **09 ¿Qué quieres hacer?** lista + imagen grande que cambia (reemplaza las fichas con física).
- **10 Todo 321:** mosaico con foto y luz que sigue al cursor (Proyectos, Cargotectura, Negocios, Entregables, Landings, Academy inmobiliaria).
- **11 Hablemos:** cuenta «3 · 2 · 1» con el scroll y remate a pantalla completa con WhatsApp y pie de sitio.
- **Banco de fotos:** `public/sitio/fotos/` con `LEEME.md` (carpeta, nombre y foto exacta). La página usa la foto del banco si
  existe y si no la provisional del repo.

**Landing modelo: Flipping llave en mano (2026-10-30)** — [`maquetas/flipping.html`](maquetas/flipping.html), enlazada desde la
tarjeta 01 de «Lo que nadie hace». Plantilla para las demás landings de negocio:
hero con escena animada (la casa se dibuja → se transforma → «VENDIDA») · «Cinco pasos, tú solo das dos» en pista horizontal ·
antes/después a pantalla completa (`04-negocios/flipping-antes.jpg` y `-despues.jpg`) · **calculadora** que solo hace cuentas con
lo que escribe la persona (utilidad, retorno, retorno anualizado, desglose; corretaje 5 % precargado) · qué incluye · honorarios ·
preguntas · cierre. **Pendiente de Byron:** honorarios de gestión, tiempo típico, inversión mínima y esquema legal de la propiedad
(marcados «Byron define»; en el sitio real salen del CRM y no se muestran si faltan).

**Pedido de Byron (2026-10-30): panel de control en el CRM** para el sitio, las landings de negocio y todo lo hecho → es la
fase 0 de este plan (tabla `sitio_empresa` + panel), ampliada: textos, fotos del banco, negocios con sus cifras, entregables,
proyectos destacados y enlaces del hub, todo editable desde el CRM.

**Fase 0 hecha (2026-10-30), rama `sitio-321-panel`:** panel CRM → Marketing → **Sitio web** con 12 pestañas (Resumen, Marca y
contacto, Portada, Capítulos, Desarrollo inteligente, Negocios con los datos de su landing, Entregables, Proyectos, Equipo,
¿Qué quieres hacer?, Todo 321, Cierre), subida de fotos, borrador → Publicar, «qué falta» y lecturas. Tabla `sitio_empresa`
(SQL 093, sembrada con la maqueta). Esquema único: `src/lib/sitio/esquema.ts`. Detalle y verificación: HANDOFF §0.23.

**v8 (2026-10-30), revisión de Byron:** «no vendemos tecnología ni IA: vendemos servicios inmobiliarios, desarrollo inmobiliario y
cargotectura de lujo». Fotos sin agrandar más de su tamaño (contenidas sobre su versión desenfocada; las de fondo, desenfocadas). Vuelve el efecto del cursor en los titulares (ancho y peso por cercanía).
«Lo que nadie hace» vuelve al color y la tipografía de antes (tarjeta terracota, sans), y cada tarjeta **gira** y muestra su foto al
reverso, elegida con sentido (flipping → interior transformado, split → edificio de unidades, terrenos → lote con vista, inversionistas →
Le Paysage entregado, corretaje → casa captada, consultorías → revisión de planos, construcción → encofrado, Cargotectura → Yambo).
Proyectos: vuelve la entrada por el «1» con la foto real detrás. Entregables: solo los 6 inmobiliarios (fuera landing, asistente
WhatsApp, documentos y contenido con IA), también en el borrador del CRM (`scripts/sitio/ajuste-2026-10-30.mjs`). Todo 321: misma
cuadrícula, fondos de color (sin fotos), la tarjeta Landings pasa a **Desarrollo inmobiliario** (preventas, avance de obra; en el
sitio real se llena con los proyectos en desarrollo del CRM) y Academy se llama **iAcademy**.

**Fotos en HD (2026-10-30, Byron: «no podemos tener fotos pixeladas» → eligió upscale local gratis):** Real-ESRGAN x4 en ONNX
(`imgdesignart/realesrgan-x4-onnx`, 67 MB, fuera del repo; se baja de Hugging Face), corrido con `scripts/sitio/upscale.py` y el
python del motor (`C:/dev/postpro-321/.venv`, ya trae onnxruntime). Bloques de 64 px con borde de 8 (sin costuras); ~5 min por foto
en CPU. Salida: `public/sitio/fotos/hd/<ruta con / → __>.webp`, lado largo ≤ 2560, WebP 88. Hechas las 18 que usa la maqueta en
grande (12 MB). La maqueta prueba en cadena: banco → HD → original. El borrador del CRM apunta a las HD. Comparación:
`docs/capturas/hd-antes-despues.jpg`. Límite honesto: una foto que ya venía borrosa (Gas Plaza 02) mejora poco; para esas, foto real nueva.

**Fase 1 (2026-10-31):** el sitio real vive en `crm.321archlab.com/sitio` (y en 321archlab.com cuando el DNS apunte a Vercel) y lee lo
publicado desde el panel. La entrada usa el **modelo real de Le Paysage exportado de Revit** (no el armado a mano a partir de fotos).
Detalle técnico, vista previa y lo que falta: `docs/handoff/sitio.md` §0.25.

**Pulida del 1-nov:** portada con 4 proyectos en trazos (Le Paysage, Stellar Suite, Hawkay, torre en concepto), paso 01→02 del modelo a su
elevación (dolly zoom, sin destellos), tarjetas de negocios con foto de fondo al pasar el cursor, 11 fotos reales de Le Paysage, regla de marcas
(321 sin cursos ni IA) y mapa de enlaces en el CRM. Detalle: `docs/handoff/sitio.md` §0.28.

**Reestructura en 7 capítulos (1-nov):** Portada → Del plano a la obra → Cómo lo hacemos → Lo que ya hicimos → Quiénes → Servicios → Hablemos,
con una línea de cota como hilo y tres tonos (crema, azul plano, oscuro). Todo 321 pasa a ser el pie. Detalle: `docs/handoff/sitio.md` §0.29.

**Mutación y órbita (1-nov):** los proyectos de la portada ya no entran y salen: una nube de 7.000 puntos fluye de la forma de uno a la del
siguiente y termina en Le Paysage; la cámara le da la vuelta a las cuatro fachadas; Todo lo que hacemos recupera sus tarjetas y sube antes de
Hablemos. Detalle: `docs/handoff/sitio.md` §0.30.
