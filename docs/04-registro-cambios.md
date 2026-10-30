# 04 · Registro de cambios

Formato: fecha · qué cambió · por qué · cómo revertir. Lo más reciente va arriba.

---

## 2026-10-30 · /cargotectura: embudo medido, contacto al CRM y SEO

**Costo: $0. Sin SQL** (usa `pagina_sesiones`, SQL 072). Byron: «todo medido y trazable; los visitantes deben dejar sus datos y
eso pasa al CRM; funnel, SEO, copy».
- La landing se llama `/cargotectura` (redirección permanente desde `/proyectos` y `/proyectos/costos`).
- Medición: `components/proyectos/Embudo.tsx` usa `lib/pagina/rastreo.ts` (secciones, scroll, tiempo, clics y WhatsApp) con
  `pagina_slug = 'cargotectura'` (`lib/cargotectura-embudo.ts`). Se ve en Marketing → Mi página → Resultados → «Cargotectura».
- Contacto: cualquier enlace a WhatsApp de la página pide antes nombre y WhatsApp (una vez); `POST /api/publico/cargotectura`
  crea o actualiza el lead (cargotectura, fuente por UTM, presupuesto del simulador), deja Notas «Campo: valor» y la Actividad
  con lo que armó, UTM y origen. Quien ya dejó datos va directo a WhatsApp (se mide igual).
- Meta: Pixel (`LANDINGS_PIXEL_ID || META_PIXEL_ID`) con PageView, ViewContent, Lead y Contact; API de Conversiones con el
  mismo `event_id`. Los contactos de prueba no se mandan a Meta.
- SEO: título y descripción nuevos, canonical, palabras clave, datos estructurados (empresa y servicio) y sitemap.

## 2026-10-30 · /proyectos: lujo a menos de $700/m², calculadora en vivo y nuevas animaciones

**Costo: $0. Sin SQL.** Pedido de Byron (revisión de la página):
- Calculadora: el detalle vuelve junto a las elecciones (dibujo pegado arriba de la columna derecha, todo en vivo); el
  precio final con IVA manda (grande) y el subtotal sin IVA va chico; tarjeta «Más de 60 m²» destacada con su WhatsApp;
  letra pequeña en los módulos de 30 (más caros por m²); gráfico de retorno a 10 años; «Cómo acelerar tu retorno»
  calculado con la configuración (precio +10 %, ocupación para recuperar en 5 años, el módulo que más rinde en la ciudad,
  a quién venderle).
- Página (ver detalle en el commit): narrativa «lujo a menos de $700/m²», animación principal de lujo con camión y grúa,
  «Cómo trabajamos» animado con el scroll, cierre con personalidad, sin fotos sobreampliadas, antes y después solo de la
  casa de varios contenedores, y una sola mención de «referencia».

## 2026-10-30 · Precio de 321 = construcción tradicional del mismo nivel − 25 %

**Costo: $0. Sin SQL.** Byron: «el $/m² de construcción del mercado es nuestro techo… debemos ser al menos 20–25 % más
económicos»; «la más alta como comparable»; «quita el flete de 700: en Guayaquil están los puertos»; «flete 1200».
- `cargotectura.py`: `TOPE_PRECIO_M2` (Sierra: Quito D $650 / E $844; Costa y Amazonía: Guayaquil ER7 $768 / ER8 $896),
  `DESCUENTO_MERCADO = 0.25`, precio = techo × 0,75 × m²; si eso no deja 20 % sobre el costo, costo + 20 % (`UTILIDAD_MINIMA`, Byron: opción c). Sin transporte de Quito en el costo (contenedor comprado en Guayaquil
  para la Costa). `FLETE_CONTENEDOR = 1200` por contenedor fuera de Quito y valles, aparte. Márgenes internos: `docs/46-margenes-linea.md`.
- Calculadora: «Dónde» primero; Oficina y Local separados; aviso de gama alta y lujo; dibujo de lujo y resumen fijos en
  pantalla; precio por noche propio con el dato medido debajo; comparación con la casa tradicional; «más unidades» calculado.
- Informe público: precio de 321 frente a la casa tradicional por región.

## 2026-10-30 · Calculadora: un solo precio exacto (contenedor $3.000, utilidad 30 %)

**Costo: $0. Sin SQL.** Byron: «¿estimada? necesitamos ser certeros», «deja costo container 3000 fijo, con ese número
cotizamos; quiero ganar bien». `cargotectura.py`: `CONTENEDOR_USADO['cotizar'] = 3000`, `UTILIDAD_COTIZAR = 0.30`;
`exportar_productos()` da un precio por producto, acabado y región. La calculadora muestra precio más IVA, IVA y total
(sin rangos). Los extras se cobran como la obra: costo sin IVA (a los de tienda se les quita el IVA, `con_iva`) × indirectos
× utilidad. La rentabilidad se calcula sobre el total con IVA. Antes y después: la foto se reintenta una vez si falla y su
texto alternativo ya no se monta encima de la otra.

## 2026-10-30 · Calculadora de /proyectos: el cliente arma su proyecto con varios módulos

**Costo: $0. Sin SQL.** Byron: «debo poder elegir varias unidades, por ejemplo 2 30-2-15 y 3 60-2-30 y 1 30 suite».
- Línea de 321 (decidida con Byron): Módulo 30 · 1 suite · Módulo 30 · 2 suites de 15 · Módulo 60 · 2 suites de 30 ·
  Suite 60 de 2 dormitorios · Suite 60 de 1 dormitorio amplio. Más de 60 m² = los mismos módulos unidos, distribución a medida.
- Precios por módulo, acabado (Alto/Lujo) y región salen del modelo: `cargotectura.py` → `src/data/cargotectura-productos.json`
  (`PRODUCTOS`, `exportar_productos()`). Ya no se leen del catálogo por API; Básico/Medio/Premium salieron de la calculadora.
- `lib/calculadora-proyecto.ts`: `calcular({ sel, … })` suma módulos, descuenta las acometidas repetidas (una por terreno),
  cobra el flete solo en la Sierra fuera de Quito (Costa y Amazonía ya lo traen), muestra rango más IVA y con IVA, semanas por
  tandas de 4 módulos, renta por tipo de suite (AirROI por dormitorios; estudio sin dato → el más cercano, y se dice).
  La rentabilidad se calcula sobre el precio más alto con IVA.
- Pendiente: el Catálogo 321 (regla E) debe pasar a esta misma línea con el «dale» de Byron.

## 2026-10-30 · Cotización de cargotectura: método, tropicalización, topes por m² y compras

**Costo: $0. Sin SQL.** Byron: «aprende a cotizar cargotectura, tropicaliza a Ecuador, compara CAMICON con tienda»; reglas:
costo por m², solo Lujo y Alto, utilidad 20–30 % sobre el costo, tope contra la obra tradicional.
- Guía: `docs/44-cotizar-cargotectura.md`. Modelo: `scripts/presupuesto/cargotectura.py` → `docs/45-presupuesto-cargotectura.md`.
- Comparación de 31 insumos CAMICON con Kywi: `scripts/presupuesto/camicon-vs-tiendas.json`.
- Skill del repo: `.claude/skills/cotizar-cargotectura/SKILL.md`.
- Costa abaratada con métodos probados: techo frío IMPAC 5000 (SRI 110, cumple NEC zona 1) en vez de segunda cubierta y
  mantenimiento de la pintura de fábrica (Hempel, St 3) en vez del sistema C5 completo (que queda para frente al mar).
- Informe público `/proyectos/costos` (lee `src/data/cargotectura-costos.json`; sin datos internos de utilidad ni indirectos) e
  informe PDF del director (`scripts/presupuesto/informe_cargotectura.py` + `imprimir_pdf.js` → `docs/informes/`).
- **Revertir:** borrar esos archivos; no toca la base ni la app.

---

## 2026-10-29 · /proyectos «Arma el tuyo»: cuentas con datos verificables, Hotel y Glamping, obra en semanas

**Costo: $0. Sin SQL.** Byron pidió que «lo administra 321» no saliera perdiendo, que todo número tenga fuente formal y que la obra se cuente en semanas.

- Ocupación y tarifa: AirROI por ciudad **y por número de dormitorios** (oct 2025–sep 2026) en `src/data/mercado-alquiler.json`.
  El modelo toma los dormitorios del nombre del catálogo. Si la página no publica esa fila, se usa la más cercana y se dice.
- «Lo administra 321»: tarifa +45 % e ingreso +49,5 % (mediana de los 6 mercados de AirROI, profesionales frente a dueños);
  la cuenta sin 321 usa el mercado tal cual. Se muestran las dos lado a lado. Se quitó la «Meta 321» del 62 % (no tenía fuente).
- Comisión de Airbnb 15,5 % (su centro de ayuda; el 3 % ya no aplica a la mayoría).
- Extras con fuente formal: CAMICON (terraza, pérgola, cámara), FV Andina, Kywi, universidad UNESUM (solar), Gamahydro, prensa (Starlink).
  Fuera Mercado Libre y Ocompra. La chimenea no tiene precio formal publicado: «se cotiza».
- Nuevos usos Hotel (habitación = anuncios de 1 dormitorio; el Ministerio solo publica ocupación de feriados) y Glamping; 45 m²
  (su Premium sale de la recta entre los tamaños vecinos, dicho en la página).
- Tiempos en semanas (`tiempos` del JSON): **datos de 321 para que Byron confirme**: 15 m² 2 semanas, 30–45 m² 3, 60 m² 4,
  4 unidades a la vez, 1 semana de instalación, 2 de fotos y publicación. Coincide con Casacont (El Universo): 30 m² en 3 semanas.
- Si una ciudad rinde menos de 10 % al año, la calculadora sugiere las 3 que más rinden con la misma configuración (solo con ≥ 30 anuncios).
- Selector de ciudad propio (buscador y zonas) en lugar del desplegable nativo; antes y después de Cargotectura marcado como ilustración.
- La ruta `/api/publico/calculadora` ya solo entrega los precios del catálogo.
- **Revertir:** revertir el commit; no toca base de datos.

---

## 2026-10-27 · Página personal: tema cinematográfico «Del lote al sistema» (iglú 3D + historia)

Detalle: `docs/35-pagina-byron-cujano.md` §12. **Costo: $0. Sin SQL.** Dependencias nuevas: three, gsap, lenis (versiones fijas).
Se activa eligiéndolo en Marketing → Mi página. **Revertir:** volver a elegir Superhuman en el panel (o revertir el commit).

---

## 2026-10-26 · Página personal de Byron (fase 1): página pública, registro con calificación y panel «Mi página»

Rama `claude/funny-lovelace-g0g1af` (no desplegado: producción sale de `main`). Plan y estado: `docs/35-pagina-byron-cujano.md`.
**Costo: $0.** Necesita el **SQL 069** (Byron). Sin el SQL nada se rompe: la página da 404 y el panel pide el SQL.

- Página pública `/byroncujano` (tema Superhuman, español/inglés), sin sesión, arranca **sin publicar** (solo vista previa).
- Registro con calificación por perfil (cortes editables), RUC en el SRI, lead con etiqueta `aiuda` (fuera de la cadencia de 321),
  aviso a dirección si califica, Pixel + CAPI. Código por WhatsApp solo si hay plantilla aprobada (`PAGINA_PLANTILLA_CODIGO`).
- Panel Marketing → Mi página (solo superadmin) con lecturas y glosario. Catálogo de AiUDA aparte (`catalogo_aiuda`) con los precios de CREATOR.
- Archivos tocados de lo existente: `next.config.ts` (una reescritura), `AppShell.tsx` (ruta pública), `Sidebar.tsx` (ítem y bandera
  `soloSuperadmin`), `glosario.ts` (términos). Todo lo demás es nuevo.
- **Cómo revertir:** quitar esos cuatro cambios y borrar `src/app/p`, `src/app/api/pagina`, `src/app/api/publico/pagina`,
  `src/app/marketing/mi-pagina`, `src/components/pagina`, `src/lib/pagina`, `src/lib/lecturas-pagina.ts`. En la base: `drop table`
  de las cuatro tablas nuevas (no hay datos de otras tablas involucrados).

---

## 2026-09-28 (4) · F2: costo de construcción derivado de CAMICON · C2: secuencias editables desde el CRM

Etiquetas: `antes-F2-2026-09-28` y `F2-C2-2026-09-28`. Desplegado. **Costo: $0.** Necesita el **SQL 042**
(Byron) y después `python scripts/cargar_042.py "<ruta CAMICON OCT-DIC 2025.xlsx>"`.

### F2 · Factibilidad con costo real
- La prueba del 27-sep usó $650/m², 70 m² y 1,5 ventas/mes inventados, y **el formulario los traía puestos**
  ($650, 70 m², 2/mes). Ahora costo, tamaño de unidad y ritmo de venta llegan vacíos; el costo se llena solo
  con CAMICON y dice de dónde sale. Indirectos, comercialización y tasa quedan como supuestos **marcados en
  pantalla como sin fuente**.
- `lib/costo-construccion.ts`: toma el **presupuesto referencial que publica CAMICON** (vivienda tipo 128 m²,
  90 rubros con cantidades, tabla `presupuesto_referencial`) y le pone el precio vigente de cada rubro de
  `catalogo_rubros`. **Emparejamiento:** descripción exacta + unidad; el código no sirve solo (CAMICON reutiliza
  `160101` para «ducha» y «punto de agua») y nada de parecidos (hay **242 pares casi idénticos** que solo
  cambian f'c o espesor). Resultado con datos reales: **90 de 90 exactos**, 3 con unidad distinta en la
  fuente (acero en «m3» con 2.638 de cantidad: es kg; acometidas), 1 precio cambió (puerta principal
  $485,49 → $454,96). **Costo directo $58.016,65 / 128 m² = $453,26/m²** (CAMICON publicó $453,48 con precios
  de jul-sep). Sin utilidad, administración, imprevistos ni terreno. Término `costo_directo_camicon`.

### C2 · Secuencias de seguimiento
- Estaban escritas **dos veces** en el código (`lib/sequences.ts` y la pantalla) y ya no coincidían (el paso 0
  de Post Videollamada decía otra cosa). Ahora viven en `follow_up_sequences` (SQL 042 agrega `codigo`,
  `descripcion`, `color` y carga las 3). Mientras no esté el SQL se usan las de siempre.
- En **Seguimientos**: editar pasos (día y mensaje), nombre, para qué es, encender/apagar, qué etapa la
  dispara, y **crear nuevas**. Una etapa dispara una sola secuencia. Cada tarjeta muestra enviados, por enviar,
  cancelados y fallidos. Término `secuencia_seguimiento`.
- Bug corregido: activar una secuencia a mano guardaba `sequence_id = null` (91 envíos sin saber de cuál eran).
- **No se tocó el Seguimiento V6 de n8n**: sigue leyendo `scheduled_follow_ups` igual que antes.

**Cómo revertir:** `git checkout antes-F2-2026-09-28` + `npx vercel --prod --yes`. El SQL 042 solo agrega.

---

## 2026-09-28 (3) · G4, G3, E8/E9 y D2: aranceles y CAMICON en el CRM, ingreso de hogares del INEC, zonas re-medidas y simulador de inversión

Etiquetas: `antes-G4-2026-09-28` (antes de los cuatro) y `G4-G3-E8-D2-2026-09-28` (después). Desplegado y
verificado. **Costo de IA: ~$0,57** (8 búsquedas de venta + 4 de arriendo). SQL 042 escrito, **pendiente de
que Byron lo pegue**.

### G4 · Aranceles CAE e insumos CAMICON (Byron: «están en CAE / CAMICON»)
- Hallazgo: el agente **ya tenía desactivadas** las herramientas de CAE, insumos y maquinaria, y el CRM **ya
  tenía** las tablas 2 (diseño) y 4 (dirección arquitectónica) del CAE en `cot_aranceles_cae`, idénticas al
  archivo `Aranceles CAE.xlsx`, y 11 honorarios en `cot_honorarios_construccion`.
- Se cargó lo que faltaba del archivo, en un lote: **tabla 1 urbanismo** (28 tramos + costo por m² de terreno),
  **tabla 3** recargos por obra existente, recargos de dirección arquitectónica, **tabla 5 levantamientos** y
  **diseños repetidos** (50 filas), más 5 honorarios que faltaban (consulta, asesoría, programación, fórmulas
  polinómicas, planillas). El cotizador filtra por `tabla`: no le afecta.
- **Insumos y maquinaria de CAMICON (6.039 filas, 57 proveedores):** tabla nueva `camicon_insumos`,
  **SQL 042**. Se cargan en lote apenas se aplique. CAMICON repite códigos entre proveedores: la clave es propia.
- El inventario, el portafolio y los inmuebles en administración que lee el agente siguen en la hoja
  DATA 321 INMO; en el CRM `projects` está vacía y `properties`/`propiedades_admin` tienen 1 fila cada una.

### G3 · Ingreso de hogares oficial, sin IA
- `scripts/inec_ingreso_hogares.py`: baja los **microdatos abiertos de la ENEMDU** (INEC, diciembre 2025),
  toma los hogares de la ciudad de Quito y calcula la mediana ponderada (factor `fexp`) de `ingpc` × miembros.
  **Mediana $870/mes** (p25 $470, p75 $1.450, promedio $1.184; 931 hogares). Guardado en `index_series`
  (`ingreso_hogar_quito`, 2025-12) con el enlace. Se repite cada semestre (junio y diciembre).
- La canasta del INEC de 2026 **ya no publica el «ingreso familiar»** (cambió de metodología en julio 2026).
- **Vivienda deja de salir «sin dato»:** un hogar mediano de Quito alcanza **$42.284**.
- **Bug de datos corregido:** `tasa_hipotecaria_banca` seguía en **4,99 %** (la de vivienda de interés
  público) en la base, aunque `lib/bce.ts` ya leía bien. Reescrita con el lector oficial: **8,72 %**.
  Ojo: `tasa_biess` = 2,99 % es la del producto CrediCasa de primera vivienda del BIESS, no la estándar.

### E8/E9 · zonas re-medidas
- Con enlace y muestra: **Conocoto $829/m² (1.108 anuncios), Calderón $720 (847), Samborondón $1.858
  (4.744)**. Valle de los Chillos queda con un dato de 2023 sin muestras y Quito Centro no halló mejor
  respaldo (8 anuncios): siguen como indicio.
- Incidente menor: la terminal mandó «Calderón» mal codificado y se creó una fila basura; se borró y se repitió.

### D2 · Simulador de inversión (`/mercado/inversion`, en Mercado)
- Entra un monto; sale por zona del Index cuántos m² compra, el arriendo al mes, la rentabilidad bruta y el
  repago (`lib/inversion.ts`, `/api/inversion`, 3 lecturas). Solo es «medida» una zona con 30+ anuncios **y
  enlace** en venta y en arriendo.
- **Dato real:** hoy **ninguna** zona tiene arriendo medido (2-3 anuncios por zona); la pantalla lo dice y no
  recomienda ninguna. El arriendo de Calderón traía 847 «anuncios» sin enlace (copiados de la venta): se
  re-midió y quedó en $5/m² con 3 anuncios.

**Cómo revertir:** `git checkout antes-G4-2026-09-28` + `npx vercel --prod --yes`. Datos CAE:
`DELETE FROM cot_aranceles_cae WHERE fuente LIKE '%archivo Aranceles CAE.xlsx';` y lo mismo en
`cot_honorarios_construccion`.

---

## 2026-09-28 (2) · D3: histórico del suelo 2017-2025 con los puntos de investigación del Municipio

Etiquetas: `antes-D3-2026-09-28` y `D3-historico-suelo-2026-09-28`. Desplegado y verificado. Sin SQL, **sin
escribir en la base** (caché de Vercel de 7 días). **Costo: $0**, sin IA.

- `lib/municipio-historico.ts`: lee las 5 rondas de puntos de investigación de GeoQuito (2017: 2.602 ·
  2018-2019: 2.592 · 2020-2021: **70** · 2022-2023: 2.943 · 2024-2025: 5.827 = 14.034 terrenos), ubica cada
  punto en su parroquia con los polígonos oficiales de las 65 parroquias y saca la mediana por ronda. Los
  valores llegan tal cual. 43 puntos quedan fuera de toda parroquia (bordes) y se cuentan.
- Criterios: menos de **30 puntos** = indicio (gris); el ritmo anual solo con 30+ puntos en las dos puntas y
  **4+ años** entre ellas (entre dos rondas seguidas San Bartolo salía +5,5 %/año: ruido de muestra).
- Pantallas: `components/municipio/HistoricoSuelo.tsx` en **Valor del suelo** (con 3 lecturas) y en la
  pestaña **Suelo del Index**. Ruta `/api/municipio/historico`. Término `puntos_investigacion`.
- **Lo que dice el dato real:** la mediana de Quito pasó de **$135/m² (2017) a $136/m² (2024-2025)**, +0,7 %
  en 8 años en dólares corrientes. Suben Cochapamba (+5,4 %/año), Puengasí y San Antonio (+3,1 %); bajan San
  Juan (−5,3 %), San Isidro del Inca (−3,4 %) y Jipijapa (−2,5 %). 37 parroquias urbanas comparables.

**Cómo revertir:** `git checkout antes-D3-2026-09-28` + `npx vercel --prod --yes`.

---

## 2026-09-28 (1) · E10: cada lead sabe por qué anuncio llegó, y el costo por anuncio es exacto

Etiquetas: `antes-E10-2026-09-28` (antes) y `E10-atribucion-2026-09-28` (después). Desplegado y verificado
en producción con la sesión de Byron. Sin SQL (las columnas son del 040). **Costo: $0.**

**Verificación de arranque (28-sep, 00:50 UTC):** CRM 200 · motor 401 sin secreto (vivo) · Twilio: saldo
**$24,98**, troncal `retellnd-a56569.pstn.twilio.com` y +18582983992 → `/api/retell/inbound` · Retell:
número importado, agentes LLAMA y RECEPCIÓN existen, última llamada saliente el 27-sep · n8n: todo en
verde la última hora; iAgente con `Contexto CRM` respondiendo (ejecución 400773). Un error del Motor a
las 22:30 fue un 522 de Supabase, aislado · `/api/municipio/predio`, `/index-mercado`, `/cruce`,
`/factibilidad` 200; `/agente/contexto` 401 sin secreto.

- **Historial atribuido:** la tabla `meta_referrals` (base Emprendimientum, donde Meta avisa el anuncio de
  cada chat) tenía 114 teléfonos. **113 de 201 leads** reales quedaron con su `anuncio_id` y `anuncio_at`
  (escritura en lotes de 10 con pausa). Se leyó con un workflow temporal de solo lectura, ya archivado.
- **Hacia adelante (CRM):** `/api/webhook` acepta `anuncio_id` y `anuncio_at` en `new_lead`
  (`normalizarAnuncio` en `lib/leads-service.ts`). Se guarda **el primer anuncio** del lead para no contarlo
  dos veces; si vuelve por otro, queda una nota en Actividad.
- **Marketing → Resultados:** bloque nuevo **«Leads por anuncio»** (gasto de toda la vida del anuncio,
  leads, costo por lead, cuánto avanzan, cotizados y ventas) + término del glosario `lead_por_anuncio` +
  una lectura. El criterio de «avanzó/cotizado/venta» quedó en una sola función (`sumarAvance`) para
  canales y anuncios.
- **Datos reales:** «Video - SUITE $23K» → $40,51, **97 leads a $0,42**, 29 % avanzó, 1 cotizado. Los otros 4
  anuncios suman 15 leads (muy pocos para concluir). Un anuncio (`120247431476160616`, 1 lead) no está en la
  cuenta de Meta: sale «sin dato».
- **Agente (aprobado por Byron el 28-sep):** el nodo `Preparar CRM Body` del iAgente ahora manda
  `anuncio_id`/`anuncio_at` solo si el cliente tocó el anuncio en las últimas 24 h (mismo criterio que
  `Contexto CRM`). No cambia cómo responde el agente. Código probado con una entrada simulada; el
  workflow quedó activo. Respaldo: `n8n/respaldos/iagente-v2-antes-E10-2026-09-28.json`. Etiqueta
  `antes-E10-agente-2026-09-28`. **Por confirmar con el primer lead real que llegue de un anuncio.**
- **G2:** Byron confirmó «Video - SUITE $23K» (con producto, sin precio de anuncio); los otros 54 siguen
  sin revisar. **G7:** Byron se encarga de los productos. **B1:** Byron dice que no preocupa el saldo.

**Cómo revertir:** `git checkout antes-E10-2026-09-28` + `npx vercel --prod --yes`. Agente: restaurar el respaldo (PUT por API o historial de versiones de n8n). Datos:
`UPDATE leads SET anuncio_id = NULL, anuncio_at = NULL;` (antes estaban todas vacías).

---

## 2026-09-27 (14) · Cierre de sesión: dos arreglos para no dejar nada a medias

Etiqueta: `cierre-noche-2026-09-27`. Desplegado. SQL 041 aplicado por Byron y probado (primera fila de
`meta_diario` guardada: 7.262 seguidores en Instagram, 2.029 en Facebook).

- **Un mensaje corto ya no desclasifica un lead.** Al sacar la conversación de las notas, un «ok» o
  «gracias» podía bajar un lead a «sin clasificar». Ahora la clasificación guardada se conserva si el
  mensaje nuevo no trae señal (`upsertLeadByPhone`).
- **Reclasificar lee la conversación desde Actividad**, paginando de a 1.000 (límite de Supabase).
  Probado en seco con los datos reales: el resultado coincide con el guardado y un lead mejora
  (de «sin clasificar» a modular).
- Documentación de arranque reescrita (`12`, bloque «ARRANQUE DE SESIÓN»), reglas de datos E–I en el
  `CLAUDE.md` del CRM, mapa (`08/00-LEEME`) y memoria del proyecto al día.

---

## 2026-09-27 (13) · Meta en el CRM: audiencia, pauta por grupo e historial diario (G5)

Etiqueta: `meta-audiencia-2026-09-27`. Desplegado y verificado con datos reales. **Costo: $0.**
No se abrió categoría nueva en la barra: todo entra en **Marketing → Resultados** (bloque «Audiencia»).

- **Quién te sigue** (Instagram, en vivo): ciudad, edad y género, más seguidores de Instagram y Facebook.
- **A quién le llega la pauta** (12 meses): gasto por región y gasto + conversaciones + costo por
  conversación por edad y género. Meta **no** reporta conversaciones por región: solo gasto, y se dice.
- **Dos lecturas nuevas**, con los datos reales del 27-sep: «La pauta va a Pichincha, pero tu audiencia
  está más en Guayas» (70 % del gasto en Pichincha; Guayaquil 1.356 seguidores contra Quito 1.152) y
  «Una conversación de mujeres de 45-54 cuesta $0,46; de hombres de 65+, $1,07» (solo grupos con 20 o
  más conversaciones). También hubo ~$49 de gasto en España (diáspora).
- **Historial diario** (`lib/meta-diario.ts`, tabla `meta_diario`, **SQL 041**): una fila por día con
  seguidores, gasto, alcance y conversaciones del día anterior, dentro del cron diario de anuncios.
- **Lo que falta y por qué:** los **formularios de leads de Meta** piden los permisos
  `pages_manage_ads` y `leads_retrieval`, que el token actual no tiene. Requiere renovar el token (B2).
  Las métricas de la página de Facebook piden un token de página.

---

## 2026-09-27 (12) · Notas del lead = resumen corto; la conversación vive en Actividad

Etiqueta: `notas-resumen-2026-09-27`. Desplegado y verificado en la ficha de un lead real. Sin SQL.

**Antes:** cada mensaje de WhatsApp se guardaba **dos veces**: como actividad («WhatsApp: … -> Arqui:
{JSON}») y pegado al final de las Notas. 169 leads tenían las notas llenas de conversación.
**Ahora** (`lib/notas-lead.ts`):
- **Notas** = líneas «Campo: valor», al estilo de los leads del creator: Interés, Ubicación, Tamaño,
  Presupuesto, Terreno (solo si tiene: el «no» es el valor por defecto) y Llegó por. Se rearman solas con
  los datos del lead; lo que escribe una persona se conserva siempre.
- **Actividad** = el historial completo. La respuesta del agente se muestra como texto, sin el JSON.
- **Limpieza:** `POST /api/leads/limpiar-notas` movió la conversación de los 169 leads a una actividad
  «Conversación que estaba copiada en Notas» (nada se borró) y dejó el resumen; escribe en lotes con
  pausa por el Disk IO de Supabase. 18 leads con notas escritas por personas quedaron intactos.
- La demanda y el indicador de cartera usan la **clasificación guardada** (`clasificacionDe`), porque la
  conversación ya no está en las notas.
- 3 leads traían «#ERROR!» de fórmulas rotas de la hoja de Google como interés: se filtra.
- El catálogo que recibe el agente se acortó (el «incluye» repetido costaba ~5.000 tokens por mensaje).

**Prueba real del agente nuevo:** mensaje de Byron («Avancemos») → sin anuncio reciente, recibió el
catálogo del CRM, respondió siguiendo la conversación y actualizó el lead.

**Incidente de seguridad menor, cerrado:** al verificar, una sesión de prueba del CRM se escribió en el
almacenamiento local de otro sitio que estaba abierto en el navegador integrado. Se borró de inmediato y
**la sesión se revocó en Supabase** (el token de renovación devuelve 400). Desde ahora el script de prueba
comprueba el dominio antes de escribir.

---

## 2026-09-27 (11) · Datos limpios, catálogo único, anuncios de Meta y el agente que ya no se casa con el anuncio

Etiquetas: `antes-bloque1-datos-2026-09-27` (antes) y `datos-limpios-agente-2026-09-27` (después). SQL 040
aplicado por Byron. Desplegado y verificado. **Costo de IA: ~$0,10** (dos mediciones de coyuntura).

### 1. Clasificación de leads, una sola función (`lib/clasificacion.ts`)
De 203 leads, **176 pedían lo mismo** (container, cabaña, suite, Airbnb) y el CRM los repartía en cinco
familias: «airbnb» caía en arriendo y «cabaña» en construcción convencional. Resultado real, ya guardado:
**modular 176 · sin clasificar 17 · vivienda 4 · compra y venta 3 · IA 3**, más **1 de prueba** fuera del
pipeline y **104** que llegaron con el mensaje automático de un anuncio. Todas las entradas (WhatsApp, web,
simulador) usan la misma función; `POST /api/leads/reclasificar` reclasifica todo en lote y guarda el
valor anterior. Indicador nuevo **«Qué pide tu cartera»** en Hoy y en Leads.
Probado con los 203 leads: leer solo el texto del cliente mandaba 7 leads de container a vivienda (una
palabra suelta, «casa», le ganaba a «Suite Container»); se evalúa cliente + resumen, con modular primero.

### 2. Fuente del dato (`lib/fuente-dato.ts`, `components/FuenteDato.tsx`)
Dato 321 si pasa el mínimo (3 cotizaciones o 15 presupuestos limpios); si no, dato de mercado **con
enlace**; si no, «sin dato». Cambia solo cuando 321 llega al mínimo. La demanda (`lib/demanda.ts`)
descarta leads de prueba, presupuestos del simulador y **todo valor igual a un precio publicado** (catálogo
o anuncio), no solo el de la campaña. Hoy, Pipeline, Index, Cruce y Estudio ACM dejaron de usar la
mediana cruda. **Vivienda queda «sin dato»**: 321 no tiene presupuestos propios y no hay todavía un
ingreso de hogares verificado (ver abajo).

### 3. Dos datos oficiales mal leídos por la IA, corregidos
- **Tasa hipotecaria:** la búsqueda con IA guardó 4,99 %, que en el BCE es la de **vivienda de interés
  social y público**. La referencial del segmento Inmobiliario es **8,72 %** (máxima 9,40 %). Ahora
  `lib/bce.ts` lee la tabla oficial del BCE **directo, sin IA**.
- **Ingreso de hogares:** se guardó $513 como «ingreso del hogar» y la propia fuente decía que era el
  ingreso laboral promedio. Se borró esa fila (la había guardado esta misma tanda) y el ingreso salió de
  la búsqueda con IA hasta tener una lectura oficial determinística.

### 4. Catálogo 321 = única lista de precios
La lista real de 321 vivía en la hoja «DATA 321 INMO → Catalogo de Servicios y Precios» (**17 productos
y 20 servicios**; ahí está la Cabaña Airbnb 32 m² a $23.000). Se migró entera al Catálogo 321 con
requisitos, qué incluye y niveles de precio. El simulador lee del catálogo (`lib/unidades.ts`); sus 5
unidades viejas quedan solo para el simulador y **no se ofrecen a clientes** hasta revisarlas. Un precio
es oficial cuando tiene fuente: la migración o alguien que lo fijó en el CRM (se guarda quién y cuándo).

### 5. Anuncios de Meta (`/marketing/anuncios`, `lib/anuncios.ts`)
Los **55 anuncios** se traen de la API de Meta con su texto (cron diario 12:00 UTC). El CRM detecta
precios y m² del texto y sugiere producto **solo por nombre**: probado con los 55, sugerir por precio
asociaba «Suite $23K» a una cafetería. La persona confirma producto y precio; la promoción la calcula el
CRM contra el catálogo.

### 6. Agente de WhatsApp (iAgente 321 INMO V2) · aprobado por Byron
Causa del «atasco»: el anuncio se buscaba por teléfono **sin fecha**, se pegaba al mensaje del cliente
con «PRIORIDAD MÁXIMA» y quedaba grabado en la memoria. Cambios:
- El anuncio es **intención inicial por 24 horas**; manda siempre el último mensaje del cliente.
- Nodo nuevo **`Contexto CRM`** → `POST /api/agente/contexto`: catálogo vigente + intención del anuncio,
  en las **instrucciones** del agente (no en la memoria). Si el CRM falla, el agente no da precios.
- La herramienta de la hoja «Catalogo de Servicios y Precios» se desactivó: los precios vienen del CRM.
- `Buscar Referral` espera 3 s solo si el mensaje parece el texto automático de Meta (antes 5 s siempre).
- **Memoria limpiada:** 256 mensajes en 65 chats tenían el bloque del anuncio. Respaldados en
  `n8n_321inmo_chat_histories_respaldo_20260927` (base Emprendimientum) y limpiados.
- Respaldo del flujo anterior en `n8n/respaldos/iagente-v2-antes-2026-09-27.json`.

### 7. Otros
- **LP 103 / calendario Airbnb:** los bloqueos entraban como reservas y no se borraban al moverlos. Ahora
  se sincroniza por identificador de evento: bloqueo ≠ reserva, y lo que desaparece del calendario se
  cancela. Las 3 filas de LP 103 quedaron como bloqueo.
- **Caída de la base (17:04–17:23):** el proyecto Supabase `crm-321` (plan gratis, instancia Nano) agotó
  su **presupuesto de Disk IO**. Byron aprobó: publicador y seguimiento pasan de cada 2 min a **cada 10
  min** (~1.100 ejecuciones menos al día) y las escrituras masivas del CRM van en lote.
- Documentación: la carpeta SISTEMA INMO quedó con un `CLAUDE.md` de 10 líneas que apunta aquí;
  BITACORA.docx, CHECKPOINT.md y PROJECT_CONTEXT.md se archivaron en `_archivo_2026-05-08` (no se borró nada).

### Cómo revertir
CRM: `git checkout antes-bloque1-datos-2026-09-27` + `npx vercel --prod --yes` (el SQL 040 solo agrega).
Agente: restaurar `n8n/respaldos/iagente-v2-antes-2026-09-27.json` (PUT por API o importar en n8n).
Memoria: copiar de vuelta desde la tabla de respaldo.

---

## 2026-09-27 (10) · D1: el PDF del Estudio ACM ya no cambia los números, y trae gráficos calculados

Etiquetas: `antes-D1-pdf-2026-09-27` (antes) y `D1-pdf-acm-2026-09-27` (después). Desplegado. Sin SQL. **Costo: $0.**

### La causa y el arreglo
jsPDF con Helvetica solo entiende WinAnsi: el guion largo desaparecía y pegaba números («3–5
dormitorios» → «35 dormitorios»), y el espacio fino que el analista usa como separador de miles
rompía «US$ 6 000–30 000» en «US$/6/000 30/000». **Base común nueva `src/lib/pdf-321.ts`:**
- **Fuente Inter incrustada** (`public/fonts/`, la misma del CRM, licencia OFL). Si no carga, el texto
  se normaliza a caracteres seguros en vez de romperse.
- **Markdown de verdad:** títulos, viñetas, negritas, separadores y **tablas con jspdf-autotable**
  (antes los `|` y `---` salían literales).
- **Cabecera y pie con «Página X de N» en todas las páginas** (antes solo la 1 tenía franja).

**Se aplicó también al PDF de Avalúos** (el que firma Byron), que tenía el mismo defecto: el rango
«$X – $Y» perdía el guion. Y a Documentos (contratos y actas).

### «Datos del estudio»: los gráficos, calculados y no escritos por la IA (`src/lib/estudio-pdf.ts`)
En el orden que pidió Byron: 1) **brecha oferta–demanda** (precio de suite, 2 y 3 dormitorios y casa
en la zona contra el ticket de vivienda depurado, con la línea del presupuesto); 2) **precio por m² por
zona** del Index, con la zona marcada y en gris las que son indicio (menos de 30 anuncios o sin
enlace); 3) **tendencia** (el Index tiene una sola medición: lo dice en vez de dibujar); 4) **oferta
propia** en la zona; 5) **tabla de fuentes con enlace clicable**. Si falta el dato, el gráfico lo dice.

### La trampa de la campaña, también aquí
El estudio calculaba «Presupuesto mediano» con la mediana cruda de los leads de la zona. Ahora usa
`perfilDemanda()` (ticket de **vivienda**, sin el precio repetido de la campaña) y guarda su calidad;
el prompt del analista tiene prohibido recalcular otro promedio. **Los estudios anteriores guardaron la
cifra sesgada:** la pantalla ya no la muestra («estudio anterior a la depuración») y la lectura del ACM
la ignora. Además, al abrir un estudio viejo el PDF y el Word usaban la zona escrita en el formulario
y no la del estudio; corregido.

### Probado con datos reales
Estudio de **Riobamba** (el PDF que envió Byron): «3–5 dormitorios», «Ambato–Riobamba» y
«US$ 6 000–30 000» salen bien; 6 páginas, 6 pies. **Conocoto:** ticket de vivienda $21.000 contra
$829/m² → alcanzan 25 m², ningún producto típico cabe; marcado como indicio porque ese precio no tiene
enlace. **Avalúo Whymper N32-36:** rango «$227.382 – $317.898», tablas del informe como tablas.

### Cómo revertir
`git checkout antes-D1-pdf-2026-09-27` + `npx vercel --prod --yes`.

---

## 2026-09-27 (9) · Marketing → Resultados al nivel del CRM (C1/R23) y el cotizador valida sin romperse (A14)

Etiquetas: `antes-bloqueA2-2026-09-27` (antes) y `resultados-marketing-2026-09-27` (después). Desplegado
y verificado en producción con la sesión de Byron. Sin SQL. **Costo: $0** (Meta y la base del CRM; ninguna IA).

### Resultados de marketing · `/marketing/resultados`
La barra **Marketing → Resultados** ya no abre el informe de piezas de Post PRO (sigue en
`/reportes/post-pro`, enlazado como «Informe de piezas»). La pantalla nueva junta cuatro orígenes:

| Bloque | De dónde sale |
|---|---|
| Gasto, alcance y **conversaciones iniciadas** por mes, 12 meses | Cuenta de anuncios de Meta `act_6202275859821282`, en vivo |
| Leads al CRM por mes y **avance por canal** (avanzaron, cotizados, ventas) | Tabla `leads` |
| Alcance, guardados y compartidos de las últimas 25 piezas + cuenta a 28 días | Instagram de 321, en vivo |
| **Plan del mes contra lo publicado** | `marketing_planes` + `publicaciones_programadas` |
| Tu cuenta contra 16 competidores | Medición semanal del Director (`marketing_metricas`) |

- `src/lib/marketing-resultados.ts` (cuentas y 8 lecturas), `src/app/api/marketing/resultados/route.ts`,
  `src/app/marketing/resultados/page.tsx`. **11 términos nuevos** en el glosario (gasto en publicidad,
  conversación iniciada, costo por conversación, alcance, guardados y compartidos, tasa de interacción,
  días sin publicar, plan del mes, avance por canal, visitas al perfil, clics al sitio web).
- Si Meta falla, la pantalla lo dice y sigue con lo demás: **nunca rellena con ceros**. Los meses sin
  gasto sí salen en cero (no pautar también es un dato); los meses anteriores al primer lead del CRM
  salen «sin dato», no en cero.
- **Los leads no guardan de qué campaña vienen (E10)**: el costo por lead es gasto del mes ÷ leads del
  mes y la pantalla lo dice.

**Lo que dicen los datos reales (27-sep):**
- Con pauta (abr–may 2026) entraron **98,5 leads/mes**; sin pauta (jun–ago) **0,3**. No hay fuente de
  clientes que funcione sola.
- **Instagram lleva 136 días sin publicar** (última pieza 13-may) y **no hay gasto en Meta desde mayo**.
- Mayo: $28,55 → 102 conversaciones → **$0,28 por conversación**, $0,30 por lead del CRM.
- **El plan de septiembre quedó en «generando» y no publicó ninguna de sus 18 piezas.** El de octubre
  está aprobado: 27 piezas, 4 listas y 23 por producir, la primera el 1-oct.
- La mejor pieza (reel del 22-abr) llegó a 1.972 cuentas, el doble de la mediana, con 124 guardados y
  compartidos. Tasa de interacción de 321 **0,40 %, igual a la mediana** de 12 competidores comparables.

**Bugs que salieron probando con datos reales, antes de cerrar:**
1. El costo por lead de 12 meses dividía **$352 de pauta** (incluidos 6 meses anteriores al CRM) para
   los leads: daba $1,74. Ahora solo usa el gasto desde el primer lead: **$0,34**.
2. La comparación con la competencia decía «mejor que la mitad» con **0,40 % contra 0,40 %**. Ahora,
   dentro de ±10 % de la mediana dice que está al nivel típico.
3. Las fechas solas (`2026-09-21`) salían un día antes por la zona horaria de Ecuador.
4. Los meses se leían «may 26» dentro de una frase; ahora «mayo de 2026».

### A14 · el cotizador ya no revienta con un cuerpo incompleto
`Cotizador PDF 321 V1.0` (`pfryZgQkgb0LI0RL`): `Parsear Datos` acepta la cotización como texto u
objeto y deja `null` si falta o no es JSON; `Validar Datos` corta con **«VALIDACION FALLIDA: falta la
cotización o no es un JSON válido»** en vez del `TypeError`. Probado (ejecución 399769) sin enviar nada.
**Sigue pendiente la prueba de punta a punta con una cotización real**, que manda un WhatsApp.

### Cómo revertir
CRM: `git checkout antes-bloqueA2-2026-09-27` + `npx vercel --prod --yes`. n8n: historial de versiones
del Cotizador, versión anterior a «A14: validación sin TypeError…».

---

## 2026-09-27 (8) · El Index guardaba precios sin fuente, y la demanda venía sesgada por una campaña

Etiqueta: `datos-verificables-2026-09-27`. Desplegado y verificado. **Costo de IA: ~$0,58** (nueva
medición de las 12 zonas).

### El hallazgo, que lo destapó Byron mirando la pantalla

Tenía razón, y el problema era peor que el número: **la columna `fuente` de las 12 zonas decía solo
«investigación web»**. Sin portal, sin enlace, nada que verificar. Lo contrario de la regla del sistema.

**Causa raíz, un bug:** la función de búsqueda devuelve `texto` y `fuentes` con las citas, y **el bloque
que guarda los precios de VENTA usaba solo el texto y descartaba las citas**. El bloque de arriendos,
escrito un día después, sí las guardaba.

**Corregido.** El precio de venta se guarda con portal, rango y enlace, y además:
- **Banda de plausibilidad 250–6.000 USD/m²**: atrapa el precio del terreno o el total del inmueble
  leídos como si fueran por m². Se descarta y se dice el motivo.
- **Mínimo de 30 anuncios** para que una mediana de zona cuente como medición. Con menos es un indicio:
  se muestra marcado, sale en gris y **no encabeza ningún ranking ni sostiene una conclusión**.

**Lo que apareció al re-medir:** Quito Centro sale de **8 anuncios**, rango $333–499 (TuLugar/Doomos),
y era justo la zona que lideraba la rentabilidad. Las demás vienen de **TuLugar** con su enlace; 4 zonas
conservan la fuente vieja porque la nueva búsqueda no devolvió precio (E8 del docs/12).

### Por qué no hay Plusvalía ni Properati

Porque Byron cerró esa decisión (docs/10 y docs/11): **no se raspan portales**, sus términos lo
prohíben. Pero hay una diferencia que sí se puede usar: **raspar sus anuncios está prohibido; leer el
índice de precios que ellos publican, no.** La consulta ahora los pide en orden: índices publicados de
Plusvalía y Properati primero, después APIVE, cámaras, BIESS e INEC, y al final portales de datos.

### La demanda estaba sesgada por una campaña, y el sistema no lo veía

Comprobado: **34 de 78 leads con presupuesto tienen exactamente $23.000**, el 44 %. No es una mediana de
mercado: es el precio del anuncio devuelto por quien hizo clic. Con esa cifra, el cruce concluía «tu
cliente no alcanza en ninguna zona», comparando una suite container contra el m² de vivienda terminada.

**`src/lib/demanda.ts`**, tres pasos en orden:
1. **Discriminar por producto**: familias (vivienda, cargotectura, arriendo, servicios), cada una con su
   ticket. **Nunca se promedian entre sí.**
2. **Ponderar por calidad del dato**: cotización emitida > lead que avanzó de etapa > presupuesto
   declarado al entrar. El precio de campaña se descarta en todas las vías **menos en la cotización**.
3. **Calcular y declarar la confianza**: con menos de 3 cotizaciones o 5 datos limpios no se entrega
   cifra. Se dice que no alcanza.

**Corrección durante la prueba:** la primera versión conservaba el precio de campaña si el lead había
avanzado de etapa. Los datos lo desmintieron: vivienda seguía devolviendo $23.000. La razón está
documentada desde el 19-sep: **el CRM mueve etapas solo**, con reglas. Avanzar no prueba que alguien
preguntara el presupuesto.

**Resultado real, después de depurar:**

| Familia | Leads | Ticket | Calidad |
|---|---|---|---|
| Cargotectura y modular | 84 | **$50.000** | 9 leads avanzados, quitando 2 de campaña |
| Vivienda terminada | 62 | **$21.000** | 20 leads avanzados, quitando 11 de campaña |
| Arriendo y renta | 42 | — | solo 4 datos limpios: no alcanza |

Tres cifras distintas donde antes había una sola de $23.000 que no era de nadie.

### Lo demás de esta tanda
- **Cruce nuevo:** «De dónde llegan tus leads y qué pide cada uno». Los cruces de presupuesto usan ahora
  **el ticket de vivienda**, no el de toda la cartera.
- **El cruce recibe el caso concreto de otra herramienta** por URL: Consulta de predio manda el suelo y
  el COS de ESE lote y el cruce calcula con su COS real, marcado con un triángulo arriba de la tabla.
- **Panel «De dónde sale cada precio»** en el cruce: portal, número de anuncios, enlace y aviso cuando
  falta la cita.
- **Glosario y criterios** (`/glosario`): el diccionario completo y **los 14 umbrales con los que el
  sistema juzga**, cada uno con su fuente. Los criterios de los cruces se leen del mismo sitio que usa
  la pantalla, así que no pueden desincronizarse.
- **Cruce de datos se movió a Mercado**, debajo de Index 321, con icono propio.
- **Pipeline:** la separación era de **16 px horizontales contra 6 verticales**. Medido en producción y
  corregido: **6 y 6**, con todas las tarjetas de 99 px de alto.

---

## 2026-09-27 (7) · Cruce de datos 321, y la regla de que todo lleve su ayuda

Etiqueta: `cruce-datos-2026-09-27`. Desplegado y verificado en producción. **Costo: $0.**

### La pantalla nueva: `/cruce`

> Byron: *«necesito un lugar para cruce de data, con criterios ya establecidos o científicamente o
> por fórmulas de cálculos en la industria inmobiliaria… y que me dirija aquí cuando alguna data me
> sugiera cruzar algo con algo, con la data ya cargada y los resultados en la pantalla»*

Cinco cruces, cada uno con **su fórmula escrita y el criterio con el que se juzga, con fuente**:

| Cruce | Fórmula | Criterio |
|---|---|---|
| Tu cliente contra el precio de cada zona | presupuesto mediano ÷ precio por m² | Superficies típicas de Quito: suite 45 m², 2 dorm 70, 3 dorm 90, casa 120 |
| Comprar para arrendar | (arriendo m² × 12) ÷ venta m² | 6 % a 9 % es sano en vivienda ecuatoriana; la regla del 1 % es techo teórico |
| El suelo contra el precio de venta | (suelo ÷ edificabilidad) ÷ precio de venta | El suelo debe pesar 15 %–20 % del m² terminado (método residual) |
| Cuánto puede pagar tu cliente | cuota francesa con tasa banca y BIESS | La cuota no pasa del 30 % del ingreso familiar |
| Qué canal deja plata | ingreso cerrado ÷ leads del canal | Se compara ingreso por lead, no cantidad de leads |

- Se entra por **`/cruce?c=<id>`** desde las lecturas de Pipeline, Leads, Admin Airbnb, Consulta de
  predio y Valor del suelo: **el cruce llega ya calculado**, sin pedirle nada al usuario.
- Dashboard con KPI, gráfico de barras con semáforo y la tabla del detalle para revisar la cuenta a mano.
- **Cada cruce declara hasta dónde llega:** «es rentabilidad BRUTA», «asume 30 % de entrada», «usa una
  edificabilidad de referencia porque el COS real cambia de una manzana a otra». Un cruce sin su límite
  escrito es una promesa.
- Ruta `GET /api/cruce`, fórmulas en `src/lib/cruces.ts` (puras, auditables, sin IA).

**Lo que salió al probarlo con los datos reales, antes de desplegar:**
1. Los nombres de zona salían en minúscula.
2. El cruce suelo–venta emparejaba **3 de 12 zonas**: el Index escribe «cumbayá» y el Municipio
   «CUMBAYA». Ahora normaliza tildes, tiene tabla de alias (Quito norte → Iñaquito, Kennedy…) y
   **excluye con aviso** las ciudades fuera de Quito, donde el valor oficial del suelo no existe.
   Pasó a emparejar **8 de 8** zonas de Quito.
3. Con cero ventas cerradas, el cruce de canales **coronaba a WhatsApp con 0 % de cierre**. Ahora dice
   que todavía no hay historial y no pinta a nadie de rojo: lo que falta es tiempo, no es una falla.

### Resultado real del primer cruce
Con $23.000 de presupuesto mediano y las 12 zonas medidas: **no alcanza para un departamento de dos
dormitorios en ninguna**. En Quito centro alcanzan 46 m² (una suite). La conclusión que entrega no es
«tus leads son malos» sino que el producto correcto para esta cartera es suite, zonas de entrada o
cargotectura.

### La regla de desarrollo, escrita para que no se pierda

> Byron: *«es más, quiero establecer una regla para desarrollo de este sistema: todo debe tener su
> icono ayuda y su explicación, como lo veníamos haciendo»*

Quedó en el **`CLAUDE.md` del CRM**, como cuatro reglas de producto que no se negocian:
**A.** todo término lleva su icono de ayuda y su entrada en el glosario con las cuatro líneas ·
**B.** toda pantalla con datos lleva su bloque de lecturas, plegable y cerrado ·
**C.** ningún número lo escribe un modelo de lenguaje ·
**D.** escrito para el usuario, no para el desarrollador.
Se agregaron **14 términos** al glosario (cruce de datos, peso del suelo, relación cuota/ingreso,
sistema francés, ingreso por lead…).

### Lecturas en las pantallas que faltaban
- **Estudio ACM:** cuánta evidencia propia respalda el informe, si tu demanda cuadra con esa oferta y
  si la dispersión es tan alta que «el precio de la zona» no existe.
- **Avalúos:** los 3 comparables mínimos del estándar pericial, la dispersión entre comparables, si
  todo el peso cae en un solo método y la confianza del motor. Es lo que Byron firma.
- **Index 321:** para qué sirve hoy, qué falta medir y qué bloques están vencidos.
- **Panel de Control:** servicios caídos, proyección del gasto de IA contra el tope y dónde se concentra.

### Dos correcciones pedidas
- Se borró la frase explicativa del bloque de lecturas («Esto no repite los números de arriba…»).
- **Pipeline:** la separación entre columnas era de 24 px contra 8 px entre filas. Ahora son 6 px en
  los dos sentidos.

---

## 2026-09-27 (6) · Las lecturas, corregidas por Byron: plegables, en su idioma y con qué cruzarlas

Etiqueta: `lecturas-v2-2026-09-27`. Desplegado y verificado en el navegador con la sesión real.
**Costo: $0.**

### Lo que Byron corrigió, punto por punto

1. **Plegables y cerradas por defecto.** Con el bloque cerrado se siguen viendo los contadores
   («2 avisos», «1 a favor»), para que nadie tenga que abrirlo por si acaso.
2. **Se quitó el aviso** «Cada lectura es una cuenta sobre datos que ya están en el CRM… Ninguna la
   escribe una IA». Palabras de Byron: *«y no entiendo que dice!!!»*. **La regla sigue vigente en el
   código** —ninguna lectura la escribe un modelo de lenguaje— pero ya no se le explica al usuario en
   pantalla. Estaba escrito para el desarrollador, no para quien usa el CRM.
3. **No repetir lo que ya está en la pantalla.** La versión anterior relataba «90 de 202 en Nuevo»,
   que es exactamente lo que muestra el tablero. Ahora se usa lo que **no** se ve —la antigüedad, la
   proporción, la comparación contra el mercado— y se dice qué decisión sale.
4. **«Crúzalo con…»**: campo nuevo en cada lectura, con enlace directo a la herramienta que sigue.
   Pipeline → Index (¿alcanza el ticket en esa zona?); Leads → Publicidad (¿qué pide el formulario?);
   predio → Factibilidad; suelo → ACM. Es la parte que convierte pantallas sueltas en un sistema.
5. **Escrito para el usuario:** «los leads sin teléfono», nunca «el campo telefono».

### Municipio, que era el pedido explícito

> *«en consulta de predio quiero que se entreguen conclusiones con base en la data que entrega la
> búsqueda… qué ventaja tenemos o qué alerta nos da»*

`src/lib/lecturas-municipio.ts`:
- **Consulta de predio:** si el lote da para un proyecto o no (edificabilidad contra tamaño del
  terreno); el **COS variable**, que no es un dato que falte sino un bloqueo que obliga al IRM antes
  de cotizar; cómo valora el Municipio **este** lote contra **su sector**, y qué suele significar la
  diferencia; el **costo del m² construible**, que es la forma correcta de comparar terrenos entre sí;
  **derechos y acciones**, que cambia el plazo y el financiamiento; **amenazas**, que encarecen la
  obra; **dueño empresa**, que es la única vía legal de llegar a una persona; y **propiedad
  horizontal**, que cambia el método de valoración.
- **Oportunidades:** qué parte de la lista es realmente accionable y por dónde empezar a llamar.
- **Valor del suelo:** dónde sube de verdad, la brecha entre zonas y —sobre todo— **para qué NO sirve**
  el avalúo catastral.

### Pipeline, arreglo visual
- El monto de cada columna se abrevia (**$1,27 M**) con el valor exacto en el título emergente:
  «$1.273.790» no cabe en 170 px y empujaba el resto de la tarjeta.
- El número de leads salía **dos veces** (píldora y texto). Ahora una.
- **Las tarjetas de lead tienen estructura fija:** todas las filas se pintan siempre, cada una en una
  línea con corte por puntos suspensivos. Antes la tarjeta crecía o encogía según los datos del lead y
  el tablero se veía disparejo.
- En móvil el tablero se desplaza con columnas de ancho fijo; `items-start` evita que una columna
  larga estire a las demás. Revisado a 375 px.

### Lo que salió de probar con datos reales
- El piso de **$30/m²** ya no se aplica solo a la variación: también a la brecha entre parroquias.
  Con PACTO a $3/m² la lectura decía «243 veces de diferencia», que no es mercado, es suelo agrícola.
  Ahora compara IÑAQUITO ($729) con LA MERCED ($31): **23,5 veces**, que sí es una decisión de negocio.
- Decimales con coma: salía «62.2 %» y «3.0 veces».

---

## 2026-09-27 (5) · La regla R1 en 7 pantallas, el mapa en 3, y Airbnb dejando de decir 200 %

Etiquetas: `antes-R1-lecturas-2026-09-27` (antes) y `R1-R7-lecturas-y-mapa-2026-09-27` (después).
CRM `0d99794` y el mapa encima, desplegados y verificados. Sin SQL. **Costo: $0** (ninguna lectura
usa IA; el mapa entra en el crédito gratuito y el catastro y OpenStreetMap no cobran).

### R1 · cada pantalla dice cómo se lee (C3 del `docs/12`)

Faltaba en 8 pantallas y se hizo en 7; la octava, **Resultados de marketing**, la recibe cuando se
construya (es el R23). Se empezó por aquí y no por Resultados justamente por eso: Resultados es una de
las pantallas que necesita estas lecturas, y hacerlo al revés era construirlo dos veces.

- **`src/lib/lecturas.ts`**: las lecturas de Pipeline, Leads, Seguimientos, Agenda, Reportes,
  Admin Airbnb y Catálogo 321, con la misma regla dura del Index y de Hoy: **cada lectura es una cuenta
  sobre datos que el CRM ya tiene, lleva su fuente y dice para quién sirve; ninguna la escribe un modelo
  de lenguaje, y si falta el dato la lectura no aparece.**
- **`src/components/Lecturas.tsx`**: el bloque visual, sacado de `app/page.tsx`. Hoy pasa a usarlo, así
  que hay **un** bloque y no siete variantes.
- **Criterio para no llenar la pantalla de ruido:** cada pantalla interpreta lo que se decide *en* esa
  pantalla, sin repetir Hoy. Pipeline habla del embudo (dónde se acumula, qué está a un paso de cerrar,
  cuánto del pipeline es previsión de verdad, por qué se pierde); Leads de la calidad del dato (sin
  teléfono, sin dueño, nunca contactados); Seguimientos de la cobertura y de la **ventana de 24 h de
  WhatsApp**; Agenda de lo que viene y de las citas que nadie cerró; Reportes de la concentración del
  ingreso y de la diferencia de conversión entre agentes; Airbnb de ocupación, margen y tareas vencidas;
  Catálogo de las fichas que no se pueden vender ni anunciar.
- Umbrales mínimos antes de concluir (5 leads, 3 ganados, 5 citas resueltas, 2 cierres por agente) para
  no sacar conclusiones de dos filas, y **ningún porcentaje va solo**: siempre con el absoluto al lado.

**Lo que salió al probar con los datos reales de producción** (203 leads, 17 citas, 3 reservas, 2
productos), que es lo que se había pedido hacer siempre:
- Plurales rotos («1 llevan más de 7 días») y frases que no cuadraban en el caso cero
  («0 de 157 leads están dentro de la ventana»). Corregidos con un ayudante de plural y ramas propias.
- El origen se muestra con la etiqueta del CRM, no con el valor del enum («Otro», no `otro`).
- Reportes del período de 30 días solo produce 1 lectura: con 5 leads los umbrales no se cumplen, y eso
  es lo correcto. La lectura que falta no es un error: es que no hay con qué.

### 🐞 Airbnb decía **200 % de ocupación**

Lo encontró la prueba con datos reales, no la lectura del código.

- **Causa:** la ocupación **sumaba las noches de cada reserva**. Dos reservas sobre la misma noche
  contaban doble. LP 103 tiene dos reservas solapadas (21-jun→24-mar y 21-mar→24-mar): 30 + 30 noches
  sobre 30 posibles = **200 %**.
- **Arreglo:** se cuentan **días ocupados únicos** por propiedad. Una noche ocupada por dos reservas
  sigue siendo una noche, así que la ocupación ya no puede pasar del 100 %.
- **El solape no se esconde:** se cuenta aparte en `stats.noches_solapadas` y la pantalla lo dice. Y la
  lectura de ocupación, cuando hay solape, **avisa que el porcentaje todavía no se puede comparar con
  nada** en vez de recomendar tarifa sobre un dato sucio. Verificado en producción:
  `ocupacion_mes: 100, noches_solapadas: 30`.
- **Queda un pendiente de datos:** esas dos reservas de LP 103 hay que depurarlas (o son duplicados o
  son bloqueos de calendario cargados como reserva). Está en el `docs/12` como **E7**.

### R7 · el mapa en las 3 pantallas que faltaban (C4 del `docs/12`)

Ya estaba en Consulta de predio, Avalúos y Factibilidad.

- **`/api/municipio/ubicar`**: resuelve **una** ubicación, a petición. Con número de predio o clave
  devuelve punto **y contorno real del lote**; con texto libre, punto aproximado de OpenStreetMap.
  Si no encuentra el sitio **responde 404 y lo dice: nunca devuelve coordenadas inventadas**, porque un
  punto equivocado es peor que no tener mapa —el usuario le cree—. Y **no fuerza «Quito»** en la
  búsqueda por texto: hay propiedades en otras ciudades, y forzarlo devolvería un punto de Quito para
  una casa de Manta.
- **`components/MapaUbicable.tsx`**: el botón y el aviso de si el contorno es real o la ubicación
  aproximada. **Carga a petición, nunca al abrir la pantalla**, porque cada mapa es una carga de la Maps
  API y Nominatim pide no golpearlo en bucle.
- **Oportunidades:** icono de mapa en cada fila; se ve el contorno del lote elegido, uno a la vez. El
  buscador devuelve hasta 1.000 filas **sin geometría**, así que pedirla por fila era inviable.
- **Propiedades:** el mapa por el camino más exacto que tenga la ficha: número de predio (contorno),
  coordenadas guardadas (punto) o dirección escrita (aproximado).
- **Estudio ACM:** ver la zona **antes** de encargar el estudio. «Cumbayá» o «Conocoto» no significan lo
  mismo para todos, y el estudio se hace sobre ese sector.

**Verificado en producción, cuatro casos:** clave `1190417001` → contorno de **11 vértices**; «Cumbayá»
→ punto aproximado correcto; «Barrio Umiña, Manta» → **no encontrado y lo dice**, sin caer en Quito;
clave inexistente → 404 con el motivo.

### Cómo revertir
`git checkout antes-R1-lecturas-2026-09-27` + `npx vercel --prod --yes`. No hay cambios en la base.

---

## 2026-09-27 (4) · BLOQUE A de seguridad: webhooks cerrados, secretos retirados y firma de Meta

Etiquetas: `antes-bloqueA-seguridad-2026-09-27` (antes) y `bloqueA-seguridad-2026-09-27` (después),
subidas a `bcujano/crm-321`. CRM `1ec84bb` en Vercel prod. Sin SQL.

### Lo primero: el barrido completo de los 45 workflows, que amplió el problema

El `docs/12` hablaba de **2 webhooks sin autenticación y 4 secretos pegados**. Al barrer los 45
workflows con la API de n8n aparecieron **7 webhooks abiertos y 7 valores distintos en texto plano**:

| Secreto en claro | Dónde estaba | Estado |
|---|---|---|
| Clave de **OpenAI** | `Prospector emprendimientum` (**activo**, webhook abierto) | sigue ahí: depende del 🗣️ A2 |
| Clave de **Google Places** | `Prospector Masivo v2` (**activo**, webhook abierto) | sigue ahí: depende del 🗣️ A2 |
| **API key de n8n** en 6 nodos | `MCP Server - Control n8n` (inactivo) | **retirada** |
| Token de página de Meta + clave de OpenAI | `Bot Redes Sociales` (inactivo) | **retirados** |
| **Token de Chatwoot** dentro de un nodo Code | `Seguimiento V5.2` (inactivo) | **retirado** (rotar) |
| Secreto del webhook del CRM | `iAgente+Chatwoot+CRM` (inactivo) | **retirado** |
| Token de página de Meta | 2 workflows **archivados** | no se puede editar un workflow archivado: se rota y punto |

**Y el secreto viejo del webhook del CRM ya estaba muerto:** `crm321-webhook-secret-2026` devuelve
**401** en producción. La Fase S lo había rotado de verdad; el `docs/12` estaba desactualizado en el A4.
Lo que quedaba era limpieza: se retiró del export versionado `n8n/seguimiento-321-v5.json` (3 veces) y
de `C:\dev\crm_nodes.txt`. **Ojo: el `CLAUDE.md` de la carpeta `SISTEMA INMO` todavía enseña un comando
de prueba con ese secreto muerto** (ver F12).

### A5 · Los webhooks que se cerraron, y el bug que apareció al cerrarlos

Credencial nueva de n8n **`Webhooks n8n 321 (entrada)`** (`lJvubNyfTicvmLBQ`), cabecera `x-n8n-secret`.

- **`/webhook/cotizador-321`** enviaba un PDF por WhatsApp **al número que viniera en el cuerpo**, sin
  pedir nada. Se cerró en dos pasos para no cortar el servicio: primero el nodo `Llamar Cotizador` de
  **iAgente 321 INMO V2** empezó a mandar la cabecera (cambio aditivo, inofensivo mientras el webhook
  seguía abierto), y después se exigió en el webhook. Verificado: sin cabecera **403**, con cabecera
  mala **403**, con la buena entra y muere en `Validar Datos`, que es lo correcto.
- **Bug propio del cotizador, encontrado al probarlo:** el webhook tenía `responseMode: lastNode`
  teniendo un nodo `Responder Webhook`. n8n rechaza esa combinación con
  *«Unused Respond to Webhook node found»*, así que **toda llamada moría en 500 después de ejecutar
  solo el nodo webhook: el cotizador por WhatsApp no funcionaba.** No había ni una ejecución con éxito.
  Corregido a `responseMode: responseNode`. **Está sin probar con una cotización real de punta a punta.**
- **`/webhook/mensaje-manual-321`** (Mensaje Manual v4.0) estaba público y dispara el envío de los
  mensajes manuales pendientes por WhatsApp. **Cero ejecuciones registradas**: nadie lo llama, así que
  cerrarlo no rompe nada. Verificado: **403** sin cabecera.

### A8 · La firma de Meta, y por qué la validación vive en el CRM

El webhook `/meta-social` aceptaba cualquier POST: se podían inyectar comentarios y DMs falsos y hacer
gastar OpenAI. Ahora se valida `X-Hub-Signature-256`.

**Decisión técnica, medida antes de elegir:** se hizo un workflow de sondeo para ver qué hay dentro de
un nodo Code de este n8n. Resultado: **`crypto` no existe como global, `require('crypto')` está
bloqueado y `$env` devuelve 0 claves.** Las dos salidas eran escribir el App Secret dentro del nodo
—exactamente el problema que este bloque corrige— o habilitar el acceso a variables de entorno en los
nodos, que dejaría a cualquier nodo Code leer la contraseña de la base y la clave de cifrado de n8n.
Las dos son peores que el problema. Por eso **el secreto se guarda en Vercel y n8n pregunta al CRM**:

- Ruta nueva **`POST /api/meta/firma`** (`src/app/api/meta/firma/route.ts`): recibe el cuerpo crudo en
  base64 y la firma, responde `{valido, app}` y **nunca devuelve la firma esperada** (no es un oráculo).
  Compara con `timingSafeEqual`. Lee `META_APP_SECRET` (redes) y `META_APP_SECRET_WABA` (WhatsApp,
  todavía sin valor). Si no hay secreto configurado **lo dice**, no aprueba por defecto.
- En `321 INMO - Webhooks Redes`: el webhook entrega **Raw Body** y se añadieron `Preparar Firma`,
  `Validar Firma (CRM)` (credencial `CRM 321 n8n`) y `Cuerpo Verificado`.
- **El cuerpo crudo es obligatorio:** Meta firma los bytes exactos. Reserializar el JSON los cambia —
  medido: `content-length` 1130 contra 1118 de la reserialización. Sin Raw Body la firma nunca cuadra.
- **Firma mala = se descarta en silencio**, sin alerta y sin hacer que Meta reintente. **Falta de
  configuración = se levanta el error**, para que se note. Un evento falso no debe generar ruido.
- Verificado en producción con tres llamadas reales: sin firma → descartado · firma inventada →
  descartado · **firma correcta → pasa** a `Normalizar Eventos`. El payload de prueba venía "de la
  propia página", así que el bot lo ignoró y no se publicó nada en Meta.

**De quién es cada App Secret (averiguado, no supuesto):** `GET /934427546121953/subscriptions` con el
app access token devuelve las suscripciones `instagram` y `page` apuntando a `/webhook/meta-social`. Ese
App Secret estaba en claro en dos sitios (el servicio muerto de Railway y un workflow inactivo) y **es el
correcto para `/meta-social`**. **No hay suscripción `whatsapp_business_account`**, así que los eventos de
`/meta-referral` (WABA `869465456066904`, teléfono `937260122807094`) los manda **otra app**: falta su
App Secret y por eso ese webhook sigue sin firma.

### A6 · Railway: lo que se encontró (sin tocar nada todavía)

- **4 bases expuestas a internet por TCP:** Redis `shortline.proxy.rlwy.net:47358`, Valkey
  `shuttle.proxy.rlwy.net:17800`, Postgres-Kb8O `maglev.proxy.rlwy.net:40312` y Postgres
  `metro.proxy.rlwy.net:54976`. **Se comprobó que ningún servicio del proyecto los usa:** Chatwoot,
  Primary (n8n) y Worker se conectan por el host interno `*.railway.internal`; las URL públicas solo
  aparecen como variables autogeneradas de las propias bases (`DATABASE_PUBLIC_URL`, etc.).
  **Queda una incógnita:** la credencial `Postgres account` de n8n, que usa `Meta Referral Capture`
  (activo y recibiendo eventos). Por eso se quitan **de uno en uno**, mirando ese workflow.
- **`webhook-321inmo` está muerto:** todos sus despliegues en `REMOVED` y su URL da **404** desde abril.
  Pero guarda vivos `META_APP_SECRET`, `META_LL_USER_TOKEN`, `META_PAGE_ACCESS_TOKEN_LONGLIVED`,
  `META_WEBHOOK_VERIFY_TOKEN` y `OPENAI_API_KEY`. **No se borró: el `docs/08` pide confirmar antes.**
- **El portal del propietario ya validaba `token_publico_activo`** (`/api/admin-publica` devuelve 404 si
  está desactivado) y **`/api/chatwoot` ya exige sesión**. Los dos puntos del `docs/12` estaban cerrados
  desde la Fase S.

### Cosas de paso
- **La API key de n8n ya existe** (está en la configuración del MCP), así que el respaldo semanal de
  workflows (**B4**) no está bloqueado como decía el `docs/12`. Se bajaron los 45 workflows a un export
  local durante esta sesión.
- `Webhooks Redes` tiene una ejecución en **error el 2026-09-26 a las 14:00**, que es el chequeo diario
  del token de Meta. Encaja con el **B2** (el token de usuario venció su `data_access_expires_at`).

### Cómo revertir
- CRM: `git checkout antes-bloqueA-seguridad-2026-09-27` + `npx vercel --prod --yes`.
- n8n: cada workflow tocado tiene su versión anterior en el historial (Cotizador, iAgente V2,
  Mensaje Manual v4.0, Webhooks Redes). Restaurar la versión de antes y publicar.
- La credencial `Webhooks n8n 321 (entrada)` se puede borrar si se revierte todo.

---

## 2026-09-27 (3) · Factibilidad de proyecto, Operación y la lista única de pendientes

Etiqueta: `factibilidad-2026-09-27`. Cierre de la sesión del 26-27 de septiembre.

### Desarrollo inmobiliario · `/municipio/factibilidad` (pendiente 5, cerrado)
`lib/factibilidad.ts`, que son **fórmulas: ninguna IA toca los números**.
- **Tres escenarios siempre.** Un solo número en factibilidad es una promesa, no un análisis. El
  pesimista vende 10 % más barato y 40 % más lento; el optimista al revés. Se mueven esas dos
  variables porque son las que deciden: el costo casi nunca es la sorpresa, el ritmo de venta sí.
- Flujo de caja mes a mes con el modelo real del promotor: terreno al mes 0, obra repartida, ventas
  desde la preventa al ritmo de absorción, indirectos siguiendo a la obra y comisión a las ventas.
- **VAN** con la tasa del promotor y **TIR por bisección**, que no se dispara con flujos raros. Si el
  flujo no cambia de signo devuelve `null`: sin inversión o sin retorno no hay TIR, y dar un número
  ahí sería inventarlo.
- **Exposición máxima de caja**, que es el número que de verdad decide si se puede tomar el proyecto,
  y no la utilidad. La pantalla lo pone en grande.
- Vive en **Municipio** porque empieza donde empieza un proyecto: en un lote. Trae el predio por
  número o clave, carga área y avalúo del terreno, pega el precio de venta del Index con un clic y
  dibuja el contorno del lote. Se guarda en `avaluos` con `tipo = 'factibilidad'`.

**Supuesto conservador que hay que conocer:** el costo se aplica al área **bruta** y el precio de
venta solo al área **vendible**. Si el proyecto vende parqueaderos y bodegas aparte, hay que subir el
precio por m² o la eficiencia vendible.

**Error propio, detectado por Byron:** la "prueba con datos reales" del predio de Iñaquito usó tres
inputs **inventados** —costo de construcción $650/m², unidad de 70 m² y ritmo de 1,5/mes— y se
presentó como si fueran reales. Queda como pendiente **F2**: derivar el costo de la base CAMICON
(`catalogo_rubros`, 540 rubros con `costo_directo` y `unidad`) y repetir la prueba.

### Operación (R21)
El hallazgo: **el código funciona, lo que no hay es con qué calcular.**
`properties` 1 · `catalogo_321` 2 · `propiedades_admin` 1 · `reservas` 3 · `obras` 3 ·
`obra_fases` 42 · **tareas, hitos, personal, compras, nómina, asistencia: 0**.
Los paneles calculaban sobre tablas vacías y mostraban ceros sin explicar por qué, y una pantalla en
cero parece rota aunque funcione perfecto.
- `components/EstadoDatos.tsx` dice qué hay, qué falta y **qué se desbloquea** al cargarlo.
- **Propiedades deja de ser una isla:** cada ficha enlaza a ver su predio en el Municipio, hacerle un
  avalúo y al estudio de su zona. De paso, la tarjeta tenía un `<Link>` dentro de otro `<Link>`,
  que es HTML inválido.

### Simulador · las 19 ciudades y el selector (R16, R17)
Byron propuso que **el usuario elija la ciudad** en vez de tener una de referencia escondida, y es
mejor: el número es de su mercado y no de un promedio que no existe. 19 mercados de alquiler corto
agrupados por zona, los que AirDNA y AirROI cubren de verdad. **17 con dato**, medidos el 27-sep:

| Ciudad | Ocup. | Tarifa | Ingreso/mes | | Ciudad | Ocup. | Tarifa | Ingreso/mes |
|---|---|---|---|---|---|---|---|---|
| Olón | 20,9 % | $163 | **$1.022** | | Mindo | 20,5 % | $85 | $523 |
| Puerto Villamil | 28,3 % | $94 | $798 | | Baños | 19,6 % | $71 | $417 |
| Ayampe | 26,3 % | $86 | $679 | | Cotacachi | 39,0 % | $31 | $363 |
| Salinas | 18,4 % | $115 | $635 | | Tena | 27,0 % | $43 | $348 |
| Montañita | 22,9 % | $90 | $618 | | Vilcabamba | 21,9 % | $50 | $328 |
| Baquerizo Moreno | 32,5 % | $61 | $595 | | Puerto López | 18,0 % | $60 | $324 |
| Canoa | 18,4 % | $100 | $552 | | Misahuallí | 13,4 % | $75 | $302 |
| Cuenca | **43,0 %** | $42 | $542 | | Otavalo · Puyo | 19–20 % | $44–50 | $265–285 |

**Puerto Ayora no trajo cifra con fuente y quedó vacío. No se rellenó a mano.**
Lecturas: **Olón le gana a Montañita por 65 %** con casi la misma ocupación, solo por tarifa.
**Cuenca y Cotacachi tienen la mejor ocupación del país** con tarifas bajas: son mercados de flujo
constante, no de temporada.

**Además, cada medición se guarda y lo que manda es la mediana con su rango.** Tres corridas seguidas
daban 27 %, 20,5 % y 19,6 % para la misma zona, porque cada búsqueda cae en una fuente distinta.
Guardando por mes, cada corrida pisaba la anterior y dejaba un número que parecía firme y no lo era.
Costo de la carga: **$0,95** por las 19.

### La lista única de pendientes · `docs/12-pendientes.md`
Había **cuatro listas** distintas de pendientes —el `05`, la P0/P1/P2 del `08`, los 9 numerados del
`06` y los 25 del recorrido— y era imposible saber qué quedaba de verdad. Ahora están **fusionadas**
en un solo documento, en orden de ataque y con el contexto de cada punto. El `05`, el `08` y el `06`
remiten a él, y el `README` lo pone segundo en el orden de lectura.

---

## 2026-09-27 (2) · El simulador sobrevendía, prospección con catastro, Index nacional y Hoy

Etiqueta de restauración: `recorrido-bloque2-2026-09-27`. Todo desplegado y verificado.

### ⚠️ Hallazgo grave: el simulador prometía el doble o el triple de ROI (R17)
La ocupación estaba **escrita a mano en el código**, sin fuente: 65 % playa, 55 % sierra, 50 % oriente.
Al investigarla con citas por primera vez — **AirDNA y AirROI**, que miden alquiler corto y sí son
comparables — salió esto:

| Zona | Simulador | Real | Fuente |
|---|---|---|---|
| Playa · Montañita | 65 % | **22,9 %** | AirROI, año 2025 |
| Sierra · Otavalo | 55 % | **27,0 %** | AirDNA, ago 2026 |
| Oriente · Misahuallí | 50 % | **13,4 %** | AirROI, jul 25 – jun 26 |

La ocupación es el número que más mueve el resultado. Con los valores viejos, **cualquier
inversionista que corriera números con 321 se iba con una expectativa que la zona no sostiene.**

Arreglado:
- La calculadora **parte del dato investigado**, no del escrito en el código, y ajusta también la
  tarifa por noche cuando hay dato.
- El deslizador de ocupación **empezaba en 30 %**: no llegaba ni al 22,9 % real. Ahora va desde 5 %.
- Sin dato con fuente, la pantalla lo dice en amarillo: *valor por defecto del sistema, sin fuente
  verificada, no lo presentes como cifra firme*.
- **Dos errores propios corregidos en el camino:** el piso de validación en 20 % descartó el 13,4 %
  de Misahuallí, que venía de AirROI con enlace — filtrar un dato real por parecer bajo es lo
  contrario de lo pedido, piso a 5 %; y la respuesta reportaba como aceptado un valor descartado.
- **Ciudad de referencia fija por zona** (Montañita, Baños de Agua Santa, Tena). Dos corridas
  seguidas daban 27 % y 20,5 % porque el modelo elegía otra ciudad cada vez. **Un número que cambia
  solo no se puede defender en una reunión.**

### Simulador · registro de cálculos (R16)
Cada cálculo que termina en lead se guarda con sus entradas y resultados. Dentro del CRM hay tabla y
resumen: qué unidad, qué zona, cuánta plata, qué ROI y quién. **Sin tabla nueva:** `avaluos` con
`tipo = 'simulacion_roi'`, igual que los estudios de mercado. Si el registro falla no se rompe la
captura del lead: el lead vale mucho más que su registro.

### Prospección · motor de catastro + SRI (R6)
El más fuerte de los tres y el único que **no cuesta nada ni depende de una IA**. Sale del catastro
(1.014.714 predios, oficial y abierto) y se completa con el SRI cuando el dueño es compañía
(representante legal y dirección). Filtros de desarrollador, deduplicación contra leads y
prospectos, y cada prospecto queda con su clave catastral y el enlace al IRM.
Se excluyen los predios en **derechos y acciones**: negociar uno es ponerse de acuerdo con varios
dueños. LOPDP: base legal *fuente de acceso público* (Art. 7.7); **la cédula de una persona natural
no se guarda ni se muestra**.
Y lo que Byron pidió primero: la pantalla **explica los tres motores y qué significa cada pestaña**.

### Index · data nacional y velas (R14, R15)
Guayaquil, Samborondón, Cuenca, Ambato, Manta y Santa Cruz. Cargados el 2026-09-27:

| Ciudad | Venta $/m² | Arriendo $/m² mes | Bruta |
|---|---|---|---|
| Samborondón | 1.858 | 13,00 | **8,40 %** |
| Guayaquil | 1.315 | 9,00 | 8,21 % |
| Cuenca | 1.293 | 6,00 | 5,57 % |
| Ambato | 792 | 4,00 | 6,06 % |
| Manta | — | 7,00 | — |
| Santa Cruz (Galápagos) | — | — | — |

**Samborondón es el m² más caro del Index, por encima de Cumbayá**, y junto con Guayaquil rinde más
que cualquier zona de Quito salvo el centro y los Chillos. Manta y Galápagos quedaron incompletos y
**no se rellenaron a mano**.
La pantalla dice la diferencia de fondo: en Quito el suelo es dato **oficial del Municipio**; fuera
de Quito no hay equivalente abierto y todo es búsqueda con citas.
Además: las tarjetas del Resumen llevan a su pestaña, y hay un **gráfico de velas** del suelo
(cuerpo = bienio anterior → vigente, mecha = mínimo y máximo de la zona) con su lectura al lado.

### Hoy · el dashboard interpreta (R1, R2, R18)
`lib/hoy-lectura.ts`, con la misma regla dura del Index. La lectura más útil: **la conversión real
se mide sobre los leads que ya terminaron**, no sobre los abiertos — la tarjeta la mostraba mucho
más baja y hacía pensar que el problema era cerrar. Más plata parada, calientes enfriándose, ticket
real (mediana contra promedio), qué canal trae los que sí cierran, servicios caídos y gasto de IA.
Y trae las incidencias del Panel con su solución, y las noticias del sector.

---

## 2026-09-27 · Recorrido de Byron: navegación, avalúos, mapa y Publicidad aparte

Etiquetas de restauración: `antes-bloqueA-nav-2026-09-27` y `municipio-datos-tal-cual-2026-09-27`.
Todo desplegado a Vercel y verificado. Los 25 encargos están numerados R1–R25 en `docs/06`.

### Navegación (R2, R3, R4, R20, R24)
- **Dashboard → «Hoy»**, suelto arriba de la barra, fuera de toda categoría. Es el resumen del
  negocio, no una herramienta de ventas.
- **Super Agente al pie**, justo encima del nombre de usuario.
- **Pipeline:** las 8 etapas en un solo tablero, en el orden del embudo, con columnas de 168 px.
  Antes las dos etapas de cierre vivían en un bloque debajo y había que **bajar media pantalla**
  para encontrar «Perdido» (confirmado con las capturas de Byron). Tampoco se podía arrastrar una
  tarjeta hasta ahí de corrido.
- **«Lotes y oportunidades» → «Oportunidades»**. **Reportes** y **Reuniones** vuelven a la barra,
  dentro de Dirección, con icono propio cada uno.

### Avalúos (R8–R13) · lo primero fue la exactitud
Dos fallas que entregaban datos equivocados en un informe que Byron firma:
1. **`/api/avaluo/normativa` no releía la ficha del predio exacto.** Consultaba por punto, y el
   centro del polígono de un lote irregular cae dentro del vecino: el avalúo podía salir con las
   superficies del lote de al lado. Ahora hace la misma relectura por `criterio` que
   `/api/municipio/predio`, que ya lo tenía desde el 26-sep.
2. **El asistente metía al formulario `area_terreno_escritura_m2`**, justo el campo que el Municipio
   publica sin punto decimal en algunos predios. Ahora prefiere el área de lote y la gráfica, y
   nunca usa la de escritura si viene marcada como desfasada.

Lo demás:
- **Número de predio o clave catastral** en el asistente, con prioridad sobre coordenadas y
  dirección. Es la forma exacta de identificar el inmueble y no depende de escribir bien la calle.
- **Bloque «Datos del informe»**: solicitante, propietario, cédula o RUC, propósito y fecha de
  inspección. Salen como tabla determinística en la primera página; la IA no los escribe. El
  propósito advierte cuándo hace falta un perito calificado.
- Tipologías **edificio** y **bodega**, que faltaban.
- **Guía de métodos y pesos** desplegable: qué es cada método, qué significa el peso, qué cambia si
  se mueve y —lo más importante— que si no sabes, no toques nada.
- **`components/mercado/AcmOAvaluo.tsx`**: tabla de diferencias entre el Estudio ACM y el Avalúo, en
  las dos pantallas, marcando en cuál estás. En corto: *el ACM dice cómo está el mercado; el avalúo,
  cuánto vale el bien*.

### Mapa (R7)
Google Maps en **Consulta de predio** y en **Avalúos**, vista híbrida.
Lo que vale no es el mapa: es el **contorno**. `ubicarPredio` ahora devuelve el polígono del lote y
las dos rutas lo pasan al cliente; `components/Mapa.tsx` lo dibuja en rojo y encuadra el lote
completo. **Es lo que deja ver de un golpe si el punto cayó en el predio correcto.** En el avalúo se
puede hacer clic para corregir el punto. Verificado en producción: Iñaquito 11 vértices, Parque La
Carolina 141.
- Clave en `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` (Vercel, producción). Es **pública por diseño**: lo que
  la protege es la restricción por dominio en la consola de Google, no esconderla.
- **Costo:** la Maps JavaScript API entra en el crédito mensual gratuito (~28.000 cargas/mes). Con
  el volumen del CRM no se paga. Por eso el mapa solo se monta si hay coordenadas de verdad.

### Marketing · Publicidad con entorno propio (R22)
Las cuatro herramientas montaban **el mismo componente** y compartían el selector de cuatro
tarjetas, así que Publicidad no se sentía independiente aunque tuviera su URL.
- `/marketing/publicidad` es ahora una pantalla propia, ruta estática con prioridad sobre
  `/marketing/[seccion]`: cabecera, sus tres pestañas y nada del calendario de contenido.
- La pantalla compartida baja a tres secciones y pierde todo el código de anuncios.
- `?seccion=publicidad` y `?source_type=` redirigen en vez de romperse.

---

## 2026-09-26 (noche, 3) · El COS del Municipio llegaba ×100 a los avalúos

CRM `223c428` y `3ae9f02` en Vercel prod. Restauración: `antes-fix-municipio-2026-09-27`.
Lo encontró Byron consultando las coordenadas del **Parque La Carolina** en `/municipio/predio`.

### El bug
El PUOS escribe `cos_pb = "V"` (variable) cuando la ordenanza no fija el COS y lo manda al IRM. El
código caía entonces al respaldo del PUGS 2024, donde `cos_pb_ba` **ya viene en porcentaje** (40 = 40 %),
y lo multiplicaba por 100. El mismo ×100 estaba en `maxima_pugs` con `cos_pb_gm`.

| Predio | Lo que publica el Municipio | Lo que imprimía el CRM |
|---|---|---|
| Whymper y Pasaje Donoso (**avalúo firmado de Byron**) | `cos_pb_gm` = **50 %** | **5000 %** |
| Clave 1190417001, Iñaquito | `cos_pb_gm` = **40 %** | **4000 %** |
| Parque La Carolina | `cos_pb_ba` = **10 %** | **1000 %**, y capacidad de 1.176.328.240 m² |

**No confundir los dos COS.** El **COS total (CUS)** sale del PUOS (`cos_tot`) y **siempre estuvo bien**:
400 % en el predio del avalúo de Byron, 300 % en el de Iñaquito. El que se imprimía mal era el **COS en
planta baja del escenario de máximos** del PUGS. **La capa PUGS no publica COS total**, solo planta baja
y pisos; el bloque «Edificabilidad máxima» del informe debe decirlo así.

### La regla que fijó Byron al revisar el arreglo
> *"no quiero que manipules nada porque se corren riesgos de cometer errores, necesito que los datos
> que sacas del municipio lleguen al CRM tal cual"*

El primer intento de arreglo **también manipulaba**: descartaba en silencio los COS por encima de un
tope y dividía para 100 el área de escritura. Se rehizo:
- `cosPct` **solo lee** el número que publica la capa. Sin multiplicar y **sin tope**: si el Municipio lo
  publica, llega al CRM.
- `cosCrudo` conserva el literal cuando no es numérico (**"V"** variable, **"sd"** sin dato) y la pantalla
  lo muestra en vez de un guión, explicando que ese dato solo sale del IRM.
- El **área de escritura se devuelve verbatim**. El campo `arterrpredio` llega en algunos predios sin el
  punto decimal (La Carolina: 58.816.412 frente a `arterrlote` 588.164,12). **No se corrige**: hay una
  bandera `escritura_desfasada` y la pantalla avisa del desfase y dice que los cálculos usan el área de
  lote, que es la que el Municipio saca del polígono.

### Verificado en producción
| Predio | COS PB | COS total (CUS) | PUGS máximos, planta baja | Terreno / computable |
|---|---|---|---|---|
| Whymper y Pasaje Donoso | 50 % | **400 %** | **50 %** | — |
| Iñaquito, control | 25 % | 300 % | **40 %** | 304 m² / 912 m² |
| Parque La Carolina | 10 % | **"V"** | — | 58.816.412 tal cual (con aviso) / **117.632,82 m²** |

**Lección:** un respaldo entre dos fuentes tiene que verificar la **unidad** de cada una, no solo que
haya dato. El bug estuvo escondido porque el predio con el que se probó el 21-sep sí tenía el COS en el
PUOS y nunca llegó al respaldo. **Y la corrección de un dato oficial no se hace en silencio: se avisa.**

Además, en `docs/06` quedó escrito el **recorrido completo de Byron del 26-sep: 25 encargos (R1 a R25)**,
desde la regla transversal de que todo resultado se interprete solo hasta el detalle de cada pantalla.

---

## 2026-09-26 (noche, 2) · Arriendo en las 8 zonas del Index: rentabilidad completa

CRM `a2a2615`, `c309ae9` y `0a24afc` en Vercel prod. Restauración:
`antes-arriendos-index-2026-09-26` (antes) y `arriendos-index-listo-2026-09-26` (después), subidas.

### El problema
Solo **2 de 7** zonas tenían precio de arriendo, y sin arriendo no hay rentabilidad: la pestaña
Rentabilidad avisaba en amarillo y 2 de las 10 conclusiones del Index no podían calcularse.

**Causa raíz, en dos capas:**
1. La parte `sectores` pedía **venta y arriendo en la misma pregunta**. El precio de venta por m² está
   publicado en todas partes; el de **arriendo por m² casi nunca**. El modelo devolvía `arriendo_m2: 0`
   y el código solo escribía la fila si era > 0. Peor: reintentar la parte `sectores` hacía `upsert`
   sobre las filas de venta, así que se arriesgaban los precios buenos para volver a fallar en el arriendo.
2. Ya con la consulta separada, **4 de 8 zonas seguían vacías**. Probando en producción se vio que no era
   falta de dato: para Tumbaco el modelo **sí** hallaba la mediana de arriendo mensual (**USD 760**, 348
   propiedades, con fuente), pero **el área típica no se publica**, y el cálculo exigía área. Se descartaba
   un dato bueno por no tener el divisor.

### La solución
- **Parte nueva `arriendos`** en `POST /api/index-mercado`, independiente de `sectores`. Solo escribe filas
  `tipo = 'arriendo'`: **la venta no se toca nunca**.
- **Tres vías para el USD/m² al mes**, de la más directa a la más trabajosa, todas divisiones sobre datos
  publicados y ninguna una estimación:
  1. el USD/m² al mes, si está publicado;
  2. mediana de arriendo mensual ÷ área mediana de esos mismos inmuebles;
  3. mediana de al menos 2 **anuncios concretos** con su arriendo y su área.
  La columna `fuente` guarda **por cuál de las tres salió**, con la cuenta y el enlace principal.
- **Banda de plausibilidad 1,5–30 USD/m² al mes.** Fuera de ahí el dato se descarta y la respuesta dice el
  motivo. Atrapa el arriendo anual leído como mensual, el local comercial y la cifra de otra ciudad.
  Un número malo en el Index vale menos que ninguno.
- `ZONAS_INDEX` en un solo sitio: venta y arriendo ya no se pueden desincronizar.
- **Botón «Arriendos»** en `/mercado/index`, y el aviso amarillo ahora dice en cuántas zonas de cuántas hay dato.
- **Los centavos del arriendo dejan de redondearse.** La conclusión decía *"se arrienda a $4/m²"* con un dato
  de **$4,34**: entre esos dos números hay 8 % de rentabilidad de diferencia.

### Resultado verificado en producción (8 de 8 zonas)
| Zona | Venta USD/m² | Arriendo USD/m² mes | Bruta | Repago | Vía |
|---|---|---|---|---|---|
| Quito centro | 499 | 4,34 | **10,44 %** | 9,6 años | 525 USD/mes ÷ 121 m² |
| Valle de los Chillos | 921 | 7,50 | 9,77 % | 10,2 años | 300 USD/mes ÷ 40 m² |
| Puembo | 1.136 | 7,00 | 7,39 % | 13,5 años | USD/m² publicado |
| Cumbayá | 1.551 | 9,00 | 6,96 % | 14,4 años | USD/m² publicado |
| Tumbaco | 1.222 | 7,00 | 6,87 % | 14,5 años | USD/m² publicado |
| Quito norte | 856 | 4,88 | 6,84 % | 14,6 años | 400 USD/mes ÷ 82 m² |
| Conocoto | 829 | 4,37 | 6,33 % | 15,8 años | 380 USD/mes ÷ 87 m² |
| Calderón | 620 | 3,00 | 5,81 % | 17,2 años | medición anterior |

`GET /api/index-mercado` devuelve **8 zonas de rentabilidad y 10 conclusiones**. Cumbayá entró completa:
antes no tenía ni venta ni arriendo.

### Costo real, distinto del estimado
El `docs/06` decía ~$0,03 por zona. La medición en `ia_uso` da **~$0,048 por zona** con `gpt-4.1` +
`web_search`. Esta sesión gastó **~$0,72** en 15 consultas (8 del primer intento, 4 del reintento fallido,
1 de diagnóstico, 2 de Cumbayá). Repetir el mes que viene sobre las 8 zonas cuesta **~$0,39**.

### Trampa nueva, para no repetirla
Mandar el cuerpo JSON con `curl -d '{"sectores":["Cumbayá"]}'` desde la terminal de Windows **corrompe los
acentos**: se guardaron dos filas con sector `cumbay<?>` y `calder<?>n`. Se borraron a mano. La pantalla no
tiene el problema porque no envía `sectores` (usa `ZONAS_INDEX` del servidor). **Para probar estos endpoints
desde la terminal, mandar el cuerpo con Python codificando UTF-8, no con `curl -d`.**

---

## 2026-09-26 (noche) · La documentación se mudó a `crm-321` y verificación de producción

Sin cambios de código. CRM en `9a23163` (sin tocar). Restauración: `antes-mudanza-docs` y
`docs-en-crm-2026-09-26`, etiquetadas y subidas en **los dos** repositorios.

### Mudanza (PENDIENTE 0, cerrado)
La documentación vivía en `listapro/`, o sea en **`bcujano/postpro-321`** (el repo del motor), por razones
históricas: nació ahí cuando el proyecto era solo el motor de contenido y acumuló 22 commits. Quien clonaba
**`bcujano/crm-321`** no encontraba nada. Byron decidió mudarla y esta sesión la mudó.

- **Destino:** `bcujano/crm-321`, carpeta **`docs/`** (`C:/dev/crm-321/docs/`). Documentos 01 al 11 +
  `08-mapa-del-sistema/` (6 archivos). No hubo choque de nombres con lo que ya había en `docs/` del CRM.
- **Origen:** dentro de `listapro/` la carpeta de docs conserva **solo un `README.md` de reenvío** con la tabla
  «antes → ahora». La historia de git de los 22 commits sigue en `postpro-321`.
- **`docs/README.md` reescrito:** ahora es el índice real del sistema (orden de lectura, los 11 documentos,
  dónde vive cada repo y las reglas del proyecto), no el README viejo del motor de redes.
- **Rutas actualizadas:** `REDES SOCIALES AUTOMATICAS/CLAUDE.md` (8 menciones → `C:/dev/crm-321/docs/`),
  `crm-321/CLAUDE.md` (aviso de arriba borrado; ahora apunta a `docs/` relativo), **6 archivos de la memoria**
  del proyecto y 3 enlaces cruzados dentro del propio `08-mapa-del-sistema/`.
- **Archivo puente borrado:** `crm-321/docs/00-DONDE-ESTA-LA-DOCUMENTACION.md`.
- **Bloque «PENDIENTE 0» del `06`** reescrito como hecho, con el porqué y lo que quedó en cada repo.
- **Verificación:** un grep de la ruta vieja sobre los dos repos, los `CLAUDE.md` y la memoria deja **cero
  coincidencias**, salvo la tabla de reenvío del `README.md` del repo viejo, que es justamente donde debe estar.
- **No se renombró `bcujano/postpro-321`:** Railway despliega el motor desde ese repo.

### Verificación de producción (antes de tocar nada)
| Qué | Resultado |
|---|---|
| CRM `crm.321archlab.com` | 200. Rama `main` limpia, `9a23163`, igual a `origin/main` |
| Motor `postpro.321archlab.com` | Vivo y protegido: `/api/motor/render` 405 en GET, `/api/motor/estado` 401. Repo en `5bdcfdc` |
| `/api/municipio/predio?clave=1190417001` | 200. A5012-25, COS PB 25 %, COS total 300 %, 12 pisos, retiros 5/5/5, 304 m², avalúo municipal $573.318, capacidad 912 m² computables — idéntico a lo documentado el 21-sep |
| `/api/municipio/suelo` | 200. Eugenio Espejo $226/m² (+5,1 %), Tumbaco $137/m² (+3 %), Eloy Alfaro $130/m² (+4,8 %) |
| `/api/index-mercado` | 200. Series del Banco Mundial completas |
| n8n | Últimas 25 ejecuciones **todas en éxito**: Seguimiento V6 `NRQQa549NaWIYh1K`, publicador `EUOjH9vDVTkvaGnl`, motor `Kl0fYMqT2vCYB8Kv` |
| Voz | Retell lista el **+18582983992** con troncal `retellnd-a56569.pstn.twilio.com`. En Twilio existe la troncal `TKd688831f…` y el número apunta a `crm.321archlab.com/api/retell/inbound` |
| Tablas | leads 203 · ia_uso 590 · prospectos 7 · index_series 155 · index_321 9 · automatizaciones 7 · avaluos 5 · noticias 67 · reuniones_direccion 8 |

**Riesgo nuevo detectado:** el saldo de Twilio bajó a **$25,51** (estaba en $34,60 el 19-sep). Fue una
suspensión por saldo la que borró la troncal SIP y rompió las llamadas en su momento (ver `10` §1). Recargar
antes de que vuelva a pasar.

---

## 2026-09-26 · Arreglos de navegación, IRM oficial e Index 321 reconstruido

CRM `bf6687a`, `6c954f3` y `389220a` en Vercel prod.
Restauración: `backup-fixes-2026-09-26`, `backup-irm-2026-09-26`, `backup-antes-index-2026-09-26`, `backup-index-listo-2026-09-26`.

### Bugs corregidos (todos encontrados probando con datos reales)
| Bug | Causa | Efecto que tenía |
|---|---|---|
| "El punto está fuera del DMQ" al buscar por dirección | **`Number(null)` en JavaScript es `0`, no NaN.** Sin coordenadas, el endpoint tomaba el punto (0,0) y nunca llegaba a buscar la dirección | La búsqueda por dirección **nunca** funcionó, ni en Municipio ni en el asistente de Avalúos |
| La ficha catastral mostraba otro predio | Se leía **por punto** (centro del polígono); en lotes irregulares cae en el vecino | El predio 3640617 devolvía 22.611 m² y $117.746 en vez de **13.978 m² y $95.833**. Un avalúo con eso sale mal |
| Releer por clave no bastaba | **La clave catastral NO es única**: `2140412039` la comparten dos predios distintos | Hallazgo no documentado en ninguna parte. Ahora se relee con el criterio original (número de predio o clave) |
| "Nueva obra" y "Actualizar" con atajos adentro | El regex de inserción de `Atajos.tsx` casó dentro de `actions={...}` del PageHeader | Botones rotos en Obras y Panel |
| La pestaña activa no se marcaba | El cálculo leía `window.location.search`, que no es reactivo | Nunca se veía dónde estabas |
| Contenido y Publicidad iban al mismo sitio | Marketing leía `?seccion=` solo al montar | El segundo clic no hacía nada |

### Cambios
- **Consulta de predio**: cuatro modos con **coordenadas primero** — coordenadas, número de predio (7 dígitos, el de la carta del impuesto), clave catastral (10) y dirección. La dirección se busca en el **callejero del Municipio** (capa `ap030_via_l`), que sí conoce Quito; si hay varios tramos se muestran para elegir. Nominatim queda de respaldo.
- **IRM oficial**: `components/municipio/IrmOficial.tsx`. El PDF **no se puede bajar solo**: el Municipio protege esa consulta con captcha (`formDatos:textCaptcha`) y no se rodea un captcha. Se entrega el enlace directo a `pam.quito.gob.ec/mdmq_web_irm/irm/buscarPredio.jsf` con el número de predio y la clave catastral en botones que se copian de un clic.
- **Lotes**: paginación de 200 en 200, descarga en Excel (con hoja de fuente y filtro usado) y CSV, y panel que explica cuándo usar catastro completo y cuándo reciclaje edificatorio.
- **Marketing**: cada herramienta en su ruta propia, `/marketing/[seccion]` (estrategia, contenido, estudio, publicidad). No se perdió nada; `/marketing-ia` redirige.
- **Simulador**: de Operación a **Mercado**, abre dentro del CRM en `/mercado/simulador` reusando el mismo componente. La URL pública `/calculadora-roi` sigue igual para los clientes.

### Index 321 reconstruido
`src/lib/index-lectura.ts` + `components/mercado/IndexPanel.tsx`. Cinco pestañas: **Resumen, Suelo, Venta y alquiler, Rentabilidad y Economía**. No se quitó nada de lo que ya mostraba.

- **Conclusiones de negocio**: cada una es una cuenta sobre datos que el sistema ya tiene, lleva su fuente y dice **para quién sirve**. Ninguna la escribe un modelo de lenguaje; si falta el dato, la conclusión no aparece. Salieron **10 con datos reales**.
- **Rentabilidad bruta por zona**: arriendo anual ÷ precio de compra, con años de repago. Verificado: Valle de los Chillos **10,42 % / 9,6 años**; Calderón **5,81 % / 17,2 años**.
- **Semáforo de frescura** por bloque: fuente, días desde la última actualización y estado en color.
- **Descarga a Excel** con 8 hojas, incluida una de fuentes y frescura.
- 6 términos nuevos en el glosario (rentabilidad bruta, años de repago, IPCO, brecha de demanda, frescura del dato, Index 321).

**Dos correcciones de criterio para que el Index aguante una reunión con un inversionista:**
1. Se descartan de la lectura las parroquias con suelo bajo **$30/m²**: pasar de $2 a $3 es +70 %, pero es ruido. Antes la conclusión decía "Pacto +70 %"; ahora dice **Pifo +62,2 % ($60/m²)** y **Tababela +38,6 % ($79/m²)**, que es el efecto aeropuerto y sí es accionable.
2. El Banco Mundial publica una vez al año y con rezago; su bloque se marcaba "por actualizar" a los 400 días sin serlo. La ventana pasa a 760 días y el bloque se llama "Macro anual".

### Decisiones de Byron en esta sesión (no volver a proponer)
- **Nada de raspar Plusvalía, Properati, Mitula, Remax, eXp/Tokko ni OMNI MLS.** Cerrado.
- **API de Wasi / ACBIR Guayas: NO aprobada.** No se vuelve a mencionar.
- El Index se arma **solo con fuentes oficiales + búsqueda con citas + datos propios**. Todo número con fuente verificable.
- Fuentes oficiales verificadas y disponibles: Municipio de Quito, **SRI** (contribuyente y establecimientos), BCE, INEC, BIESS, Banco Mundial y `remates.funcionjudicial.gob.ec` (responde; falta hallar su API).
- Supercias: no se encontró endpoint abierto directo. El SRI cubre lo necesario.

## 2026-09-21 · Navegación nueva, Mercado en 3 pantallas y categoría MUNICIPIO

CRM `531cfaf` y `d4f1c6b` en Vercel prod. Restauración: `backup-antes-municipio-2026-09-21` (antes) y
`backup-municipio-listo-2026-09-21` (después). Motor subido a GitHub con OK de Byron: `/api/motor/render` ya responde.

### Navegación
- 5 categorías + Super Agente fijo arriba. **Solo se abre la categoría donde estás**; si abres otra a mano queda fijada
  (`localStorage: sidebar-fijadas`). Así la barra entra sin scroll sin esconder nada.
- Citas → **Agenda**. AdsBoom → **Publicidad iA** en pantalla. Etiqueta **`321`** para lo exclusivo.
- Lo que salió de la barra quedó enlazado dentro de su pantalla (`components/Atajos.tsx`): Precios CAMICON y Simulador en
  Obras, Reportes y Reuniones en el Panel, Equipo y accesos en Configuración.
- **Mercado dividido en tres pantallas propias:** `/mercado/acm`, `/mercado/avaluo`, `/mercado/index`.
  Los paneles salieron de `inteligencia/page.tsx` a `components/mercado/{EstudioPanel,AvaluoPanel}.tsx`.
  `/inteligencia` y `/valoracion` redirigen con **307 desde `next.config.ts`** (la ruta estática no redirigía: se detectó
  en producción porque devolvía 200 sin contenido).

### Categoría MUNICIPIO (nueva) · `src/lib/municipio.ts`
| Ruta | Qué hace | Probado en producción |
|---|---|---|
| `/municipio/predio` | Qué se puede construir en un lote: busca por dirección, **clave catastral** o coordenadas → zonificación, COS, CUS, pisos, altura, retiros, lote y frente mínimos, capacidad edificatoria, **costo del m² construible**, ficha catastral, AIVA y amenazas con su grado. Si el dueño es empresa, completa con el SRI | Clave `1190417001`: A5012-25, COS PB 25 %, COS total 300 %, 12 pisos, retiros 5/5/5, terreno 304 m², avalúo municipal $573.318, **costo del m² construible $173,67**, capacidad 912 m² computables ✅ |
| `/municipio/lotes` | Buscador del catastro (1.014.714 predios) con filtros de desarrollador + pestaña de **reciclaje edificatorio** (8.369 lotes del Municipio). Cada empresa se enriquece con el SRI en un clic | Terrenos vacíos >2.000 m² de constructoras: **9 predios**, entre ellos 280.376 m² en Cumbayá de Inmobiliaria El Progreso. Reciclaje >1.500 m²: **358 lotes** ✅ |
| `/municipio/suelo` | Mediana del suelo por zona y parroquia con la **variación oficial entre bienios** | 2.422 AIVAs vigentes, suelo mediano de Quito **$110/m²**, 65 parroquias comparables: **49 suben, 8 bajan**. Manuela Sáenz +5,5 %, Eugenio Espejo +5,1 % ✅ |

**Frescura (regla nueva de Byron: nada obsoleto).** `components/municipio/FuenteMunicipio.tsx` pone en cada pantalla la
capa de origen, su vigencia y cuándo se consultó, en verde si es de hoy. Las consultas pesadas se cachean 24 h con
`next.revalidate`: el mapa de suelo tarda **42 s** la primera vez del día y **1,4 s** el resto.

**LOPDP.** Se devuelve el nombre del propietario (base de acceso público, LOPDP Art. 7.7) y el RUC solo de personas
jurídicas. **La cédula de una persona natural nunca sale del servidor.**

### Dos errores encontrados y corregidos con datos reales
1. **El RUC no estaba saliendo.** El catastro guarda el identificador de 10 dígitos de la compañía, no el RUC de 13.
   El RUC se arma con ese número + `001`. Verificado contra el SRI: `1791319265001` → Inmobiliaria El Progreso, ACTIVO,
   construcción de edificios residenciales, representante legal Mario Rodrigo Cevallos Jácome, matriz en Av. Amazonas E3-131.
2. **El valor del suelo por predio estaba inflado.** Se multiplicaba el área por el AIVA del sector, que es para un lote
   tipo. En un predio rural de 280.376 m² daba **$84,9 M** contra un avalúo municipal real de $424.769. Ahora se usa el
   valor unitario que el Municipio aplicó de verdad (avalúo del terreno ÷ área): **$1,52/m²** en ese predio, contra
   $303/m² del AIVA del sector. El AIVA queda como referencia en el tooltip.

### Fuentes oficiales verificadas hoy
- **SRI**, consulta pública de contribuyente y de establecimientos: gratis, sin clave, responde razón social, estado,
  actividad, régimen, si es contribuyente fantasma, **representantes legales** y **direcciones de los establecimientos**.
- **Supercias:** no se encontró endpoint abierto directo (`appscvsmovil` 404). El SRI cubre lo necesario.

## 2026-09-20 (tarde) · AVALÚOS v2: el Municipio, los comparables y las fotos entran solos

CRM `5d89409` en Vercel prod. Punto de restauración: etiqueta `restauracion-avaluos-v2-2026-09-20`.
Costo de toda la construcción y las pruebas: **$0,34** de OpenAI. La normativa del Municipio cuesta **$0**.

### 1. La API abierta del Municipio de Quito, por fin integrada (`src/lib/geoquito.ts`)
`geoquito.quito.gob.ec/server/rest/services`, ArcGIS REST, **sin token y sin costo**. Capas que se usan:

| Capa | Qué trae |
|---|---|
| `plan_de_uso_y_ocupacion_del_suelo/MapServer/0` (Zonificación PUOS) | zonificación, **COS PB, COS total (CUS), pisos, altura máxima, retiros, lote mínimo, frente mínimo**, forma de ocupación |
| `plan_de_uso_y_gestion_del_suelo_2024/MapServer/60` (Uso y edificabilidad PUGS 2024) | tratamiento urbanístico, PIT, uso principal, clasificación y **edificabilidad máxima** (venta de edificabilidad) |
| `valoracion_del_suelo/MapServer/0` (AIVA bienio 2026-2027) | **valor municipal del suelo por m²**, nombre y código del AIVA, lote tipo del sector |
| `catastro_dmc_view/MapServer/14` (Predio regularizado) | clave catastral, superficies de escritura, **avalúo municipal** terreno/construcción/total, derechos y acciones, régimen |
| PUGS capas 18, 19 y 22 | **grado** de susceptibilidad a movimientos en masa, inundaciones y flujos volcánicos |

- **LOPDP:** la capa catastral devuelve nombre del propietario y **número de cédula**. `geoquito.ts` los descarta: nunca salen del servidor ni se guardan.
- Los retiros vienen en un código de 3 o 4 dígitos (`retiro_flp`); `leerRetiros()` lo traduce a frontal/lateral/posterior y, si no calza, entrega el crudo sin inventar.
- **Reintento por capa:** el servidor del Municipio corta consultas cuando llegan las 8 en paralelo. Sin reintento, el AIVA salía `null` una de cada tres veces (se detectó en producción). Con reintento: 3 de 3 correctas.

### 2. Entregas
| Ruta | Qué hace |
|---|---|
| `/api/avaluo/normativa` | Normativa del predio por coordenadas o por dirección (Nominatim como comodidad). Devuelve además la **capacidad edificatoria**: huella en planta baja, área computable y área bruta estimada. |
| `/api/avaluo/comparables` | Búsqueda con citas (`buscarWeb`, **nunca scraping**) → extracción a tabla con gpt-4.1-mini → limpieza → **análisis de dispersión** (norma SB Anexo 1 num. 2.2.3: se aparta lo que difiere más del 35 % de la mediana y se dice por qué) → **segunda vuelta automática** si no llegan a 3. ~$0,03. |
| `/api/avaluo/fotos` | Visión con Gemini 3.1 Flash Lite (respaldo gpt-4.1-mini, ~$0,002): estado de conservación 1-5 con justificación, edad aparente, calidad de acabados, estructura, **% de avance de obra**, **% de mantenimiento**, patologías, instalaciones especiales y descripción técnica. **No pone precios**: los valores salen de CAMICON o del técnico. |
| `src/lib/avaluo.ts` | Reposición con **% de avance y % de edad-mantenimiento** (formato del avalúo particular), **alícuota** de propiedad horizontal sobre terreno y áreas comunales, **valor de realización** y contraste automático contra el avalúo municipal, el AIVA y las superficies catastrales. |
| Informe | Formato profesional: normativa municipal completa en tabla, anexo de costo paso a paso, anexo de comparables **con el enlace de cada aviso**, conciliación y valor de realización. Descarga en **PDF, Word y Excel**. |
| `AsistenteAvaluo.tsx` | Botones en `/inteligencia?h=avaluos`: traer normativa, buscar comparables, subir fotos y «usar superficies y valor del suelo del Municipio». Con 9 términos nuevos en el glosario (retiros, AIVA, clave catastral, avance de obra, edad-mantenimiento, alícuota, derechos y acciones, normativa del predio). |

### 3. Verificado en producción con datos reales
- **Normativa, Cumbayá:** zonificación A603-35, COS PB 35 %, COS total 105 %, 3 pisos, 12 m, retiros 5/3/3, lote mínimo 600 m², AIVA «Urbanización Carlos Mosquera» a **$231/m²**. Capacidad de un lote de 600 m²: 210 m² de huella, 630 m² computables.
- **Normativa, La Concepción:** A5012-25, COS total 300 %, 12 pisos, AIVA $521/m², clave catastral 1190417001, avalúo municipal $573.318. Sin ningún dato del propietario.
- **Comparables automáticos, Cumbayá:** 7 casas reales con enlace; el filtro de dispersión apartó una que se iba 36 % de la mediana. Coeficiente de variación **15,5 %**.
- **Avalúo completo:** casa de 220 m² en 600 m² de terreno → valor comercial **$272.896**, rango $238.989–$306.804, **valor de realización $231.962**, **confianza 86**.
- **Propiedad horizontal:** departamento de 95 m² con alícuota 9,5 % → el terreno del edificio ($173.280) se reparte correctamente ($16.462 a la unidad).

### 4. Bug encontrado y corregido en producción
El control de calidad comparaba **la unidad contra el edificio entero**: marcaba «el valor queda por debajo del avalúo municipal (0,18×)» y «la construcción declarada difiere de la catastral en más del 15 %» en cada departamento. Ahora, cuando hay alícuota o régimen de propiedad horizontal, el avalúo municipal se compara **por alícuota** y la superficie del edificio pasa a ser una nota informativa, no una alarma. En la misma prueba la confianza subió de **58 a 66** sin cambiar un solo dato.

### 5. Revertir
`git checkout restauracion-avaluos-v2-2026-09-20` en `C:\dev\crm-321` + `npx vercel --prod --yes`. No hubo SQL nuevo: todo cabe en `avaluos.datos` y `avaluos.resultados`.

## 2026-09-20 · Llamadas reparadas, Prospección, Index de mercado, Panel total y Documentos

### 🔧 La reparación importante: las llamadas volvieron
**Causa real** (no era el teléfono de Byron ni la operadora): cuando Twilio suspendió la cuenta por saldo, **borró la troncal SIP**.
Quedó huérfana la lista de credenciales `retell-creds` (usuario `retell321`) y el número `+18582983992` sin `trunk_sid`.
En Retell la lista de números estaba **vacía**. Desde entonces el CRM usaba un parche (`registerPhoneCall` + TwiML `<Dial><Sip>`),
que produce el "contesta y no se escucha" y los cortes por `inactivity`.

**Solución aplicada:**
1. Troncal SIP nueva en Twilio: `retellnd-a56569.pstn.twilio.com` (SID `TKd688831f...`), con la lista `retell-creds` y clave nueva.
2. Número `+18582983992` importado en Retell (`/import-phone-number`) con esa troncal.
3. CRM migrado a la ruta oficial `client.call.createPhoneCall` (llamadas a leads y del gerente a dirección).
4. `LLAMADA_SALIENTE_ACTIVA` ahora vale 1 por defecto (apagar con `0`).

**Probado con Byron el 2026-09-20:** llamada de 40 s al +593963987124, conversación completa con el agente GERENTE 321 y decisión registrada.
Antes de la reparación: 67 llamadas a Ecuador con 23 fallidas. Ojo: su número tiene desvío de red al buzón para llamadas internacionales
(Twilio reporta `forwarded_from` con su propio número), pero con la troncal la llamada entra igual.

### Entregas nuevas
| Módulo | Qué hace |
|---|---|
| **Prospección** (`/prospeccion`) | Busca prospectos en internet con fuentes citadas (nunca scraping), normaliza teléfonos ecuatorianos, deduplica contra leads y prospectos, califica 0-100, define **perfiles de comprador** para un inmueble y pasa el prospecto a Lead guardando origen y base legal (LOPDP). Probado: 7 empresas reales de módulos y campamentos. |
| **Panel de Control** (`/panel`) | 6 vistas: Resumen, Ventas, Operación, Inteligencia IA, Automatizaciones y Salud. Pipeline en USD, conversión, leads por etapa/temperatura/origen/servicio, obras, Airbnb, marketing, voz, seguimientos, prospección, tamaño de la base, gasto de IA por día/módulo/modelo con proyección, incidencias accionables y auditoría. Los interruptores funcionan (probado con sesión real: PATCH 200). |
| **Index 321** (`/inteligencia?h=index`) | Series del Banco Mundial (remesas, PIB, inflación, IED, desempleo, urbanización) + coyuntura investigada (tasa banca **7,52 %**, BIESS **2,99 %**, IPCO **+1,12 %**, inflación mensual 0,04 %) + precio por m² por zona (Tumbaco $1.222, Puembo $1.136, Chillos $982, Quito norte $856, Conocoto $776, Calderón $720) + demanda propia. Con gráficos. |
| **Documentos** (`/documentos`) | 12 plantillas del negocio + redacción con IA usando datos del CRM, con descarga **Word y PDF** y envío por correo o WhatsApp. |
| **Estudio de mercado** | Ahora pide **operación** (venta, arriendo, alquiler corto, desarrollo) y **producto**, investiga en internet con fuentes citadas y se descarga en **PDF y Word con formato corporativo**. |
| **Avalúos** | Ayuda en pantalla (ícono ?) para cada término: qué es, de dónde sale el dato, cómo afecta y un ejemplo. Incluye Ross-Heidecke, factores de frente y topografía, tasa de capitalización, coeficiente de variación, COS y CUS. |
| **Barra lateral** | 8 categorías **colapsables** con memoria, máximo 5 ítems, iconos únicos y etiqueta **iA**. Renombrados: Precios CAMICON, Simulador de rentabilidad, Equipo y accesos. Eliminados: Publicidad iA (duplicaba Marketing) y Unidades ROI. |
| **Obras** | El panel de indicadores es lo primero al abrir una obra; Cronograma, Cobros y Nómina son pestañas. Precios de mercado ahora usa búsqueda web de OpenAI (Gemini no tiene cuota de búsqueda). |

### Decisiones técnicas
- **Búsqueda web:** `src/lib/busqueda-web.ts` usa OpenAI Responses + `web_search` (~$0,02 por consulta, con enlaces). Se usa en precios de obra, estudio de mercado, coyuntura del Index, precios por zona y prospección. **No se raspa ningún portal**: Plusvalía, Properati y Mercado Libre lo prohíben en sus términos.
- **Imágenes:** Higgsfield por CLI cuesta $0 (créditos del plan) y Gemini cobra ~$0,04 con la cuota de imágenes cerrada en la clave actual. El endpoint `/api/motor/render` está listo en el motor pero **falta subirlo a GitHub**.
- **Datos abiertos verificados:** Banco Mundial (API sin clave), INEC IPCO (CSV), BCE (PDF), ArcGIS del Municipio de Quito (COS, CUS, pisos, retiros por predio, sin token), Censo de EE. UU. (variable `B03001_021E` = ecuatorianos).
- SQL aplicados por Byron: `037` (panel, noticias, avalúos, prospección, obras pro), `038` (documentos) y `039` (series del Index).

## 2026-09-19 (noche, 5) · Panel de Control, Noticias, Valoración, Reactivación y Obras pro
SQL `037_panel_noticias_avaluos_prospeccion_obras.sql` aplicado por Byron (11 tablas nuevas, todas con RLS y sin acceso anónimo).
Autorizado por Byron: "dale 1-5 y las demás, sin pausas".

| Entrega | Qué quedó | Verificado |
|---|---|---|
| **Panel de Control** (`/panel`, solo superadmin) | Salud de motor, n8n y Chatwoot; gasto de IA por día y módulo contra el tope; interruptores de 7 automatizaciones (`lib/automatizaciones.ts`, respetados por pipeline, calificación y supervisor); actividad de la IA; auditoría | `/api/panel` 403 sin sesión ✅ |
| **Noticias** (`/noticias`, cron 11:00 UTC) | RSS de El Comercio, Expreso y El Universo (Google News y Bing prohíben el uso comercial) + filtro por palabras clave + resumen y puntuación con gpt-4.1-mini | Primera corrida real: 2 noticias guardadas (Ley de Inquilinato, relevancia 5) ✅ |
| **Valoración** (`/valoracion`) | **Opinión de Valor Referencial**, nunca "avalúo" (docs/09). Cálculo determinístico: comparativo con homologación (mínimo 3 comparables), costo con depreciación y renta; ponderación 60/25/15; rango y confianza; corte legal a perito en 7 casos; datos mínimos obligatorios; informe con aviso legal y firma de un clic | Cálculo probado: 4 comparables → rango $126.286–$139.580, confianza 88; con 2 comparables no emite ✅ |
| **Reactivación** (`/api/pipeline/reactivar`, cron 14:30 UTC) | Encola seguimientos para leads dormidos (45 días sin contacto), 15 por día, uno cada 12 minutos, todos por el supervisor | Primer envío real a Victor Guzman ✅ |
| **Obras pro** (`/obras/[id]/pro`) | Ruta crítica sobre `obra_tareas`, hitos de cobro por avance, gasto real (bitácora + proveedores + nómina + compras) con curva semanal, alertas, materiales con los 540 rubros CAMICON (la IA elige rubro y cantidad; el precio sale de la base), nómina mixta jornal/IESS 9,45 % y plan semanal del Gerente de Obra IA | Compila y despliega ✅ (falta cargar tareas e hitos de una obra real) |

- **Marco legal:** nuevo `docs/09-marco-legal-avaluos.md` (21 fuentes oficiales). Clave: el avalúo solo lo emite un perito calificado (SB / SCVS / Judicatura); la "opinión de valor" no existe en la ley (vacío, no autorización); la LOPDP obliga a registrar el origen del dato y permitir la baja.
- **Supervisor en vivo:** el iAgente V2 consulta `/api/supervisor/mensaje` en modo `vivo` antes de responderle al cliente (nodos "Supervisor Vivo" y "Texto Supervisado"; si el CRM falla, envía el texto original). Versión activa `c1c59be8`; restaurar `d4c36301`.
- **Revertir:** CRM `git checkout restauracion-e3-2026-09-19` + `npx vercel --prod`. El SQL 037 solo agrega tablas.

## 2026-09-19 (noche, 4) · Voz al revés: aviso por WhatsApp y llamada ENTRANTE con contexto
CRM `09502ce` (Vercel prod). Byron confirmó: **no tiene desvíos** y la llamada saliente no le llega (contestó un tercero) →
la ruta Twilio +1 → Ecuador se entrega mal. Lo entrante por WhatsApp sí funciona (9/10).
- `notificar` nivel **crítica** ya no llama: `citarPorWhatsApp()` crea la reunión en `pendiente` y manda el WhatsApp con el tema
  y la invitación a llamar al +1 858 298 3992. La llamada saliente queda disponible con `LLAMADA_SALIENTE_ACTIVA=1`.
- `/api/retell/inbound`: si el que llama es dirección (teléfono de un `agents` superadmin/admin, `DIRECCION_TELEFONO` o
  `DIRECCION_TELEFONOS_EXTRA`) y hay una reunión pendiente de los últimos 3 días, contesta el agente **GERENTE 321** con
  `cargo`, `asunto`, `detalle` y `opciones` ya cargados, y la reunión pasa a `llamando`. Si no, contesta recepción como siempre.
- Probado en producción: aviso crítico → reunión `pendiente` + WhatsApp entregado ✅ (falta que Byron llame para cerrar el ciclo).

## 2026-09-19 (noche, 3) · Entrega 2b conectada + Entrega 3: CRM vivo
Autorizado por Byron ("si conecta whatsapp · si entrega 3, lanza de una vez"). CRM `fe5bfa1` (Vercel prod), etiqueta `restauracion-e3-2026-09-19`.
- **2b conectada:** n8n iAgente V2 `kdtUTHuszghCNPQ1`: `Preparar Mensaje Final` → **Consultar Dirección** (POST `/api/agente/whatsapp`, credencial `CRM 321 n8n`, sigue el flujo si hay error) → **¿Es Dirección?** → sí: **Responder Dirección** (Chatwoot) · no: `Typing Indicator` (flujo normal). Versión activa `d4c36301`; restaurar `75bdf516`.
- **Pipeline por señales** (`src/lib/pipeline.ts`), sin IA y solo hacia adelante, hasta "videollamada":
  - cita (no cancelada) → videollamada
  - cotización → cotizado
  - conversó (≥2 mensajes o llamada IA >30 s) + servicio + presupuesto + ubicación o metros → calificado
  - conversó → contactado
  - Cada cambio deja una nota "🤖 Pipeline automático". Las secuencias se activan **solo si el cliente escribió en los últimos 7 días** (evita envíos masivos a leads viejos).
- **Calificación IA** (gpt-4.1-mini): temperatura + `necesidad_score`/`urgencia_score` + motivo en una nota "🤖 Calificación IA". Nunca cambia la etapa. Se ejecuta al crear el lead y en los mensajes 1, 5 y 15. Costo en `ia_uso` (`calificacion_ia`).
- **Disparadores:** `/api/webhook` `new_lead` (cada mensaje del iAgente) → `after(alRecibirMensaje)`. Cron Vercel diario 13:00 UTC → GET `/api/pipeline/reordenar`. POST `{calificar:true}` para reprocesar todo.
- **Supervisor de mensajes** (`/api/supervisor/mensaje`):
  - Reglas fijas: lead cerrado → bloquea; el cliente escribió hace <6 h → pospone 24 h; ya recibió un seguimiento en las últimas 20 h → pospone; un mensaje manual escrito por una persona se aprueba tal cual.
  - Luego gpt-4.1-mini revisa las reglas duras (precios o montos fuera de la ficha, promesas, inventos, fechas de reuniones, tono, repetición) → aprobar, reescribir o bloquear. Lo bloqueado va a la campana.
  - Si la IA falla → pospone (nunca se envía sin supervisar).
  - n8n Seguimiento V6 `NRQQa549NaWIYh1K`: `Extraer Mensaje` → **Supervisor IA** → **¿Aprobado?** → **Aplicar Supervisor** → `Dentro de 24h`. `Preparar para Chatwoot` lee `Aplicar Supervisor`. Versión `ea9760f2`; restaurar `3c37d67d`.
- **Arreglo:** `source` 'meta_ads' → facebook y 'proppit' → portal_inmobiliario (no existían en el enum, y el insert de leads nuevos desde anuncios fallaba).
- **Resultado real (2026-09-19, 16:00 EC):** 197 leads revisados, **100 movidos** (60 contactado, 38 calificado, 2 videollamada), 0 errores, 1 sola secuencia activada.
  Pipeline: nuevo 190→91, contactado 2→62, calificado 2→40, videollamada 1→3.
- **Bug encontrado y corregido (`b4889e4`):** la calificación IA veía la temperatura actual en la ficha y la copiaba (197 de 197 iguales).
  Sin ese dato, la segunda corrida movió 101 temperaturas: calientes 21→18 (9 confirmados, 10 bajados, 9 nuevos), tibios 89→141, fríos 89→40.
  Costo total de las dos corridas: **$0,15** de OpenAI.
- Workflows re-exportados en `n8n/workflows/`.
- **Revertir:** CRM `git checkout restauracion-e3-2026-09-19` + `npx vercel --prod`; n8n: restaurar las versiones indicadas.

## 2026-09-19 (noche, 2) · Prueba de la llamada, entrega 2b (CRM) y corrección del Super Agente
Restauración: etiqueta `restauracion-2b-2026-09-19` en el CRM. Commits `21abe3a`, `ab9d406`, `b8c1ef6` (Vercel prod).
- **Prueba "Probar llamada ahora":** 15:00, Twilio completed 50 s. Contestó alguien que dijo "Aló" y se cortó por inactividad (Byron dice que no fue él: revisar desvío `*#21#` o grabación de Retell). 15:10: `no-answer`, y la reunión quedó colgada en "llamando".
- **Arreglo:** `StatusCallback` de Twilio → `/api/reuniones/twilio-estado` (firma validada; firma movida a `lib/twilio-firma.ts`). En no-answer, busy, failed o canceled cierra la reunión y envía el WhatsApp. Verificado: 403 sin firma; con firma, la reunión real queda en `whatsapp_enviado` ✅
- **Entrega 2b (parte CRM):** `lib/agente/turno.ts` (ciclo común de la barra y WhatsApp) y `/api/agente/whatsapp` (cabecera `x-webhook-secret`).
  - Lista blanca en el servidor: `agents` activos superadmin/admin con `telefono`. Byron = +593963987124.
  - Tope diario `WA_AGENTE_TOPE_DIARIO` (60) + tope mensual; una conversación fija "WhatsApp · Super Agente"; las acciones van al Registro de reuniones.
  - Verificado: 401 sin secreto; cliente → `autorizado:false`; Byron → respuesta real ✅
- **Freno contra respuestas inventadas** (patrón de laundry-vip): si el modelo dice "moví/registré/envié…" sin acción ejecutada, se reemplaza la respuesta. Probado ✅
- **Bug corregido:** `buscar_leads` devolvía solo la lista, y el modelo respondió "hay 3 calientes" cuando eran 21. Ahora devuelve `total_que_cumplen`. Probado: responde 21 ✅
- **Pendiente:** conectar el iAgente V2 de n8n (IF entre "Preparar Mensaje Final" y "Typing Indicator") → esperando el OK de Byron.
- **Revertir:** `git checkout restauracion-2b-2026-09-19` + `npx vercel --prod`.

## 2026-09-19 (noche) · CRM agéntico, entrega 2: escalamiento, registro de reuniones y vigía
CRM `31457e3` (Vercel prod). SQL `036_reuniones_y_escalamiento.sql` aplicado por Byron. Retell: agente GERENTE 321
(`agent_968a56f596a1614ff225a3d83b`). Vercel: `RETELL_GERENTE_AGENT_ID`, `DIRECCION_TELEFONO`. Cron `/api/cron/vigia` 14:00 UTC.
Verificado: tablas 200; `/api/notificaciones`, `/api/reuniones`, `/api/cron/vigia` → 401 sin auth; WhatsApp del CRM a Byron enviado OK.
Pendiente: prueba real de llamada ("Probar llamada ahora") y primera ejecución del vigía.

## 2026-09-19 (noche) · CRM agéntico, entrega 1: gerentes IA y Super Agente
CRM `75e4b30` (Vercel prod). SQL `035_agentes_ia.sql` aplicado por Byron (agente_conversaciones, agente_mensajes, ia_uso, notificaciones).
- `/api/agente`: OpenAI con herramientas (gpt-4.1-mini para gerentes, gpt-4.1 para el Super Agente), máx. 6 pasos, historial,
  registro de costo en `ia_uso` y tope mensual `IA_TOPE_MENSUAL_USD` (50 por defecto).
- Herramientas (`src/lib/agente/herramientas.ts`), filtradas por rol: resumen_negocio, buscar_leads, detalle_lead, agenda,
  inventario, obras, airbnb, marketing, anuncios_meta, listar_tablas, consultar_tabla (lectura genérica sin columnas sensibles)
  y 3 acciones auditadas (mover_etapa, registrar_nota, programar_whatsapp). Las 15 lecturas se probaron contra la base real ✅
- Gerentes por pantalla (`src/lib/agente/gerentes.ts`): general, ventas, seguimientos, inventario, obras, airbnb, marketing, publicidad, reportes.
- UI integrada, sin burbujas (pedido de Byron): barra de pregunta arriba del contenido (Ctrl+K) + panel acoplado a la derecha
  que desplaza el contenido (Esc); sección "Super Agente" (`/super-agente`) con historial.
- Hallazgo: 190 de 198 leads abiertos siguen en "nuevo" → prioridad de la entrega 3 (CRM vivo).
- Pendiente: prueba real de Byron con su sesión.

## 2026-09-19 (tarde) · Fase S: saneamiento (seguridad + funciones rotas)
Puntos de restauración: etiqueta `restauracion-S-2026-09-19` (CRM y motor). CRM `2cdd872` (Vercel prod), motor `367c564`.

| Qué | Verificado en producción |
|---|---|
| `/api/chatwoot` exige sesión | 401 sin sesión ✅ |
| Retell webhook: firma obligatoria sobre el cuerpo crudo | 401 sin firma ✅ |
| Twilio inbound: valida `X-Twilio-Signature` (dominios del CRM) | 403 sin firma ✅ |
| Calculadora ROI sin secreto: `/api/publico/lead` (lista blanca, 5 por IP cada 10 min, trampa para bots); la videollamada ahora crea la cita y el evento de Calendar | 400 con datos inválidos ✅ |
| Google Calendar convierte la zona horaria (antes, 5 h corridas) | Prueba unitaria de 4 casos ✅ |
| Control de rol en lo que gasta dinero o créditos (AdsBoom, Meta, plan del mes, ideas); admin no toca al superadmin; borrar todos los leads solo superadmin | Compila ✅ |
| Leads cerrados: se cancelan seguimientos y se guarda `fecha_cierre` (hoy no había pendientes afectados) | ✅ |
| Publicador: toma atómica, resultado por plataforma, rescate a los 15 min, 2 por ejecución, 500 si hay error | Compila ✅ |
| Obras (6 subrutas), Admin Airbnb PRO (5) y portal del propietario alineados con las tablas reales; el portal respeta `token_publico_activo` | Portal con token falso da 404 ✅ (falta prueba con datos reales) |
| `/catalogo-publico` sin login | 200 ✅ |
| Motor: rutas legacy cerradas (reactivables con `POSTPRO_LEGACY=1`), `/salud` agregado; saldo mínimo solo si usa Higgsfield | `/` y `/generate` 404, `/salud` 200, `/api/motor` responde ✅ |

**Hallazgo nuevo:** el número de Twilio +1 858 298 3992 apunta a `crm-321-git-main-bcujanos-projects.vercel.app`, alias protegido por Vercel (302 al inicio de sesión) → **las llamadas entrantes no funcionan**. Solución: apuntarlo a `https://crm.321archlab.com/api/retell/inbound` (pendiente de autorización).

**Segunda parte (Byron autorizó "listo sql. si"):**
| Qué | Verificado |
|---|---|
| SQL 034 aplicado por Byron: RLS abiertas eliminadas | La llave anónima ve 0 filas en propiedades_admin, reservas, agents, citas, obras, catalogo_321, publicaciones_programadas y mantenimientos; `/api/catalogo-publico` sigue en 200 ✅ |
| Twilio +1 858 298 3992 → `https://crm.321archlab.com/api/retell/inbound` (antes, alias git-main protegido = llamadas entrantes caídas) | API de Twilio confirma la URL ✅ (falta una llamada real de prueba) |
| n8n `jFCAj3fL3hYvblC7` (bot viejo con token de Meta en texto plano): apagado y **archivado** | ✅ |
| n8n Keep Alive `a3pBRZ2mpTbtpJ3m`: URL del digest corregida, envío POST, usa `$json.mensaje` | Publicado ✅ (el paso del digest necesita la credencial nueva) |
| CRM `daily_digest`: devuelve `mensaje` listo; corregido el filtro LIKE sobre enum (contaba 0 leads) | Respuesta real: 197 activos, 21 calientes sin contacto, 13 sin agente ✅ |
| n8n Seguimiento V6 `NRQQa549NaWIYh1K`: horario 8–20 h (antes 0–24) + error workflow | Publicado ✅ |
| n8n Dashboard `WiaQk993IPnuiHoW`: solo domingos 20:00 + error workflow | Publicado ✅ |
| n8n Publicador `EUOjH9vDVTkvaGnl`: error workflow (el CRM ahora responde 500 si algo falla) | Publicado ✅ |
| Rotación del secreto de n8n sin corte: el CRM acepta `N8N_WEBHOOK_SECRET_NUEVO` (nuevo en Vercel) y el viejo; el publicador acepta la cabecera `x-webhook-secret` | Secreto nuevo 200, falso 401 ✅ |

**Tercera parte (Byron: "listo n8n"):**
- Credencial n8n `CRM 321 n8n` (`o6QsVAWqm57IVDJL`) creada por Byron. Migrados a ella 7 workflows (5 activos publicados):
  Publicar Programadas, Keep Alive, Mensaje Manual v4.0, Seguimiento V6, iAgente V2 (+ iAgente/Chatwoot y V5.2 inactivos).
  Hosts `crm-321.vercel.app` → `crm.321archlab.com`. Ejecuciones reales de Publicador y Seguimiento V6: **success** ✅
- **Secretos rotados en Vercel:** `N8N_WEBHOOK_SECRET` = secreto nuevo, `CRON_SECRET` nuevo (el cron de Vercel lo envía solo).
  Verificado: secreto viejo del webhook → 401, secreto viejo del cron → 401, secreto nuevo → 200 ✅
- Voz: la llamada entrante recibe `current_date` y `/api/retell/schedule` rechaza fechas pasadas (la IA había agendado en 2024).
- Llamada de WhatsApp al +1 858 298 3992 probada por Byron: **9/10**, registrada en el CRM.
- **Riesgos abiertos (secretos pegados en n8n):** MCP Server `KwXcA9aLHMiJadTn` (API key de n8n en 6 nodos y trigger MCP sin auth),
  Prospector Masivo v2 (Google API key, webhook público), Prospector emprendimientum (OpenAI key), Bot Redes Sociales
  `5CujrBJuBkWOIXzx` inactivo (token Meta + app secret + OpenAI), Seguimiento V5.2 inactivo (token Chatwoot).

## 2026-09-19 (madrugada, 02:30 EC) · AdsBoom IA, skills, lanzamientos y rediseño

| # | Qué cambió | Cómo revertir |
|---|---|---|
| 1 | SQL `033_adsboom_ia.sql` aplicado por Byron: `segmentacion_ads` en properties / propiedades_admin / catalogo_321 y tabla `adsboom_planes` | No hace falta (solo agrega) |
| 2 | Motor (`main` = `a35ece7`): skills en `motor/skills/`, revisor de frases prohibidas, carruseles con texto por lámina, paquete de lanzamiento para fichas nuevas (desde 2026-09-20), AdsBoom `plan`/`generar`, Director sin fechas pasadas | `git reset --hard restauracion-2026-09-19` + push |
| 3 | CRM (`main` = `603f2b6`, Vercel prod): AdsBoom con Administrador de anuncios, Crear con IA y modo clásico; segmentación en formularios; estado `propuesta`; conjuntos de mensajes optimizados a CONVERSATIONS; tarjetas "Planificación estratégica" y "AdsBoom"; rediseño con la misma paleta | `git checkout restauracion-2026-09-19` + `npx vercel --prod` |

### Verificación
- Supabase: columnas y tabla creadas (REST 200).
- Motor nuevo responde en `/api/motor/adsboom/*`; CRM de producción sirve el estilo nuevo y las rutas `/api/adsboom*` (401 sin sesión).
- Plan real de AdsBoom para Le Paysage (`a3fd41b5…`, marcado PRUEBA DEL SISTEMA): 6 anuncios, 95 créditos estimados, $0, sin infracciones. Queda en borrador para Byron; no se aprobó (0 créditos gastados).
- Pendiente: revisión visual con Byron logueado; primer lanzamiento automático cuando se cree una ficha nueva con 3+ fotos.

## 2026-09-19 (madrugada, 05:20) · Fase 3 activada

| # | Qué cambió | Cómo revertir |
|---|---|---|
| 1 | Byron aplicó `sql/032_marketing_director.sql`: tablas `marketing_competidores` (16), `marketing_metricas`, `marketing_planes` | `drop table` de las 3 tablas |
| 2 | Primera medición: 17 cuentas, 0 errores | — |
| 3 | Motor (commit `0f31313`): un plan **aprobado** ya no se regenera (duplicaría piezas); parámetro `solo_nuevo` para no pisar un borrador; prompt con cantidades exactas por mes, sin testimonios/clientes inventados, precio exacto de la ficha y fichas variadas | `git revert 0f31313` y push |
| 4 | Workflow Director (`VSiINByXjgCDpyca`): URL con `&solo_nuevo=true`, nodo **Plan Iniciado?** antes del correo, y **activado** | Desactivar / version history en n8n |
| 5 | Plan de octubre 2026 regenerado con el prompt nuevo y un ajuste ("2 reels por semana") → `borrador` | — |

### Verificación
- Plan de octubre: 27 piezas (9 reels, 18 estáticas), 146,8 de 537 créditos (70 % de 767), 0 UGC, 10 piezas CRM con ficha real (Le Paysage, Suite Cabina 1, LP 103), sin testimonios ni "desde $".
- Candado: `POST /director/plan?mes=2026-10&solo_nuevo=true` responde `{"omitido": true}` con el plan existente.
- Pendiente: que Byron revise y apruebe el plan en Marketing iA → Estrategia → Plan del mes.

### Hallazgo
- El modelo no respeta siempre las cantidades del ritmo a la primera (el primer intento dio 5 reels). Con un ajuste en comentarios lo cumplió. Ver 05 (R-F3-1).

## 2026-09-19 (madrugada, cierre) · Fase 2b + Fase 3 desplegada

- **AdsBoom dentro de Marketing iA** (sección Publicidad). `/ads-manager` redirige y conserva `?source_type`. Se quitó la pestaña "Ads" de Post Pro, que solo era un enlace.
- **Jerarquía en 2 niveles:** Estrategia · Contenido IA · Estudio manual · Publicidad, cada una con sus sub-pestañas. Post Pro y AdsBoom pasaron del fucsia al color `accent` del CRM.
- **Personaje fijo:** Soul y avatar Byron 2.0 con IDs fijos. Se creó el avatar Byron 2.0 a partir de un retrato del Soul Byron 2.0. Se quitó la lógica que elegía "el más reciente".
- **Fase 3 (Director):** `motor/director.py` (métricas por Business Discovery, tendencias con búsqueda web, informe del mes, Plan del Mes con gpt-4.1 y validación de piezas), endpoints `/api/motor/director/metricas` y `/director/plan`, API del CRM `/api/marketing-ia/estrategia`, `EstrategiaPanel` y workflow n8n `VSiINByXjgCDpyca` (apagado).
- **Competencia investigada:** 33 cuentas encontradas, 20 confirmadas por la API, 16 cargadas para vigilar (van en el SQL 032).
- **Pendiente:** Byron debe aplicar `sql/032_marketing_director.sql`. Ver `06-estado-y-continuacion.md`.

---

## 2026-09-19 (madrugada) · Marketing iA — Fase 2

- **Fusión:** "321 Post Pro" y "Contenido IA" ahora son una sola pestaña, **Marketing iA** (`/marketing-ia`). Pestañas: Calendario · Por aprobar · Programaciones · Estudio manual (el antiguo Post Pro) · Historial · Alertas · Ads. `/post-pro` y `/contenido-ia` redirigen.
- **UGC IA:** reels de Byron hablando a cámara en español. Avatar "Byron" de Marketing Studio (`c642740d-…`, variable `HIGGSFIELD_AVATAR_ID`), creado a partir de una imagen del Soul ID. Guion de hasta 2,2 palabras por segundo. Costo: 40 créditos (8 s) / 75 (15 s). Verificado con transcripción automática: habla en español y dice el guion exacto.
- **Historias:** piezas de 1080×1920. El publicador del CRM ahora usa `media_type: STORIES` (antes las mandaba como reels). Salen solo en Instagram.
- **Motor asíncrono:** `/api/motor/procesar` arranca la corrida en segundo plano y responde al instante; los errores de la corrida anterior viajan en `anterior`. Así un UGC de 4–5 min no dispara alertas falsas por timeout. El workflow de n8n se actualizó.
- **Soul ID:** si el configurado se borra, el motor usa el más reciente de la cuenta.

---

## 2026-09-19 (noche) · Contenido IA — Fase 1 en producción

**Qué:** pestaña **Contenido IA** en el CRM + **Motor de Contenido** en `postpro-321` + workflow n8n `321 Contenido IA - Motor` (`Kl0fYMqT2vCYB8Kv`, cada 10 min, alertas por correo).

| # | Cambio | Cómo revertir |
|---|---|---|
| 1 | Migración `031_contenido_ia.sql` en Supabase: columnas nuevas en `publicaciones_programadas` + tabla `contenido_reglas` | Las columnas no afectan al flujo manual; no requiere reversa |
| 2 | Railway `postpro-321`: volumen `/data`, variables `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `MOTOR_SECRET`, `HIGGSFIELD_SESSION_B64` | Borrar variables y volumen |
| 3 | `postpro-321` desplegado con el motor (commits `da2c89c`, `e11c84f`) | Redeploy del commit `5628097` en Railway |
| 4 | Vercel: variable `MOTOR_SECRET` + despliegue del CRM con `/contenido-ia` | Promover el despliegue anterior en Vercel |
| 5 | n8n: credencial `Motor Contenido 321` y workflow del motor activo | Desactivar el workflow |

**Hallazgo:** `requirements.txt` pedía `PyAV` (el nombre correcto es `av`). Todos los builds de Railway fallaban desde `78e537f`, por eso el fix de memoria de video de abril nunca se había desplegado. Corregido.

**Verificación:** carrusel de Le Paysage con fotos reales (24 s en la nube, 0 créditos) y reel de 5 s con Kling (78 s, 10 créditos), ambos generados por el servidor y dejados en "por aprobar".

---

## 2026-09-19 · Migración del bot de redes a webhooks + operación profesional

**Responsable:** Byron Cujano (con asistencia de Claude Code)

### Diagnóstico previo
- El bot `321 INMO - Bot Redes Sociales` consultaba a Meta **cada 1 minuto**, aunque su descripción decía "cada 3". Tenía **472 errores en 2 días**, todos por timeout de 300 s: 1 de cada 6 ejecuciones fallaba.
- Las ejecuciones se solapaban: se vieron hasta 3 corriendo a la vez, con riesgo de responder dos veces el mismo comentario.
- **Los DMs de Instagram no estaban automatizados.** El bot solo cubría comentarios de FB e IG y mensajes de Messenger.
- El código del bot tenía **pegadas en texto plano** la clave de OpenAI, el App Secret de Meta y un token de usuario.
- El webhook de la página en Meta apuntaba a `webhook-321inmo-production.up.railway.app`, un servicio de Railway sin despliegue.
- El repo tenía cambios sin guardar (`railway.json`, `main.py`, `requirements.txt`) que, si se subían a GitHub, habrían hecho que `postpro-321` arrancara el bot abandonado en vez del generador de contenido.

### Cambios en producción
| # | Cambio | Cómo revertir |
|---|---|---|
| 1 | Creado y activado el workflow **321 INMO - Webhooks Redes** (`EchRf4POS9wM5jXn`) | Desactivarlo |
| 2 | Creada la credencial **Meta Graph 321 INMO** con un token de página que no caduca | — |
| 3 | Webhook del objeto `page` en la app de Meta reapuntado a `/webhook/meta-social`, con el campo `message_echoes` agregado | Runbook 3.2 |
| 4 | Webhook del objeto `instagram` creado → `/webhook/meta-social`, campos `comments` y `messages` | Runbook 3.2 |
| 5 | Página suscrita a la app con `feed`, `messages`, `messaging_postbacks`, `message_echoes` | — |
| 6 | **Apagado** el bot viejo `5CujrBJuBkWOIXzx` | Runbook 4.1 |
| 7 | Creado y activado **321 INMO - Alertas de Error** (`8L1IHgJRh8LU7Mfj`), configurado como error workflow del bot | Quitar el error workflow en la configuración del bot |
| 8 | En el bot: reintentos (3×) en OpenAI y en el envío a Meta, chequeo diario 9:00 del token y de actividad en 72 h, zona horaria America/Guayaquil | Version history en n8n |

### Mejoras de comportamiento del bot
- Responde **DMs de Instagram** (nuevo).
- Responde al instante en lugar de hasta 1 minuto después.
- **Se calla 12 h con un cliente si Byron le responde a mano**, para no pisar una conversación humana.
- En DMs ya no dice "escríbenos por interno": pide el WhatsApp directamente.
- La clave de OpenAI sale de la credencial de n8n, no del código.

### Verificación
- Prueba con 8 eventos simulados, incluidos casos trampa: los 8 se comportaron como se esperaba (ejecución `385766`).
- Prueba real: un comentario de IG ("Precio") recibió una respuesta con el precio del post (ejecución `385787`), y un DM de IG ("Quiero cotizar un proyecto") recibió una respuesta pidiendo el WhatsApp (ejecución `385796`). Meta confirmó ambos envíos.
- Chequeo diario ejecutado en manual: token vivo e Instagram vinculado (ejecución `385815`).
- Anti-spam de alertas: 2 fallos simulados generaron 1 solo correo (ejecución `385816`).

### Cambios en el repositorio
- Código del bot Python movido a `legacy/bot-python-polling/`. Los cambios que tenía sin guardar en `main.py`, `railway.json` y `requirements.txt` se conservan como `cambios-no-aplicados.patch` y se revirtieron en el código activo.
- Nueva carpeta `docs/` con esta documentación.
- Nueva carpeta `n8n/workflows/` con el respaldo de los workflows del bot y de las alertas.

### Riesgo aceptado
- Las claves que estaban pegadas en el bot viejo **no se rotaron**, por decisión del dueño. Siguen visibles en ese workflow apagado y en su historial de ejecuciones. Ver [05-riesgos-y-pendientes.md](05-riesgos-y-pendientes.md) R1.
