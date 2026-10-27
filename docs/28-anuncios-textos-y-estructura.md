# Anuncios Meta a WhatsApp · textos, estructura y guion de creativos (2026-10-22)

> **BORRADOR PARA EL «DALE» DE BYRON. Nada de esto está creado en Meta.** Plan y fuentes: [`27-anuncios-meta-plan.md`](27-anuncios-meta-plan.md).
> Regla C: ningún número lo escribe un modelo. Donde falta un dato real va `[COMPLETAR: origen]`; no se inventa precio, rentabilidad ni plazo. Precios salen solo del Catálogo 321 (regla E).
> Cada oferta lleva **3 conceptos distintos** (no variaciones de uno) porque Andromeda reparte por diversidad de creativo [Meta/3ros, ver 27 §3].

## A. Estructura en Meta (Le Paysage Properties `459024445362530`)
- **Campaña** (1): `321 · WhatsApp · Quito · Oct-2026 · Split+Airbnb+Cabinas` · objetivo **Interacción** (`OUTCOME_ENGAGEMENT`) · compra en subasta · presupuesto **por conjunto (ABO)**, sin presupuesto de campaña · sin categoría especial (Ecuador no la exige, 27 §5; confirmar en pantalla).
- **Conjuntos** (3, $2/día = 200 centavos cada uno):
  1. `Split · Quito 30-65` · destino WhatsApp · optimización **Conversaciones** · ubicación: radio de 25 km sobre Quito (lat -0,1807, lon -78,4678) · edad 30–65 con **Advantage+ Audience apagado** (necesitamos edad mínima 30; con A+A la mínima máxima es 25) · todas las ubicaciones automáticas.
  2. `Administración Airbnb · Quito 30-65` · igual que el anterior.
  3. `Cabinas container · Quito 25-65` · mismo destino y optimización · Advantage+ Audience **encendido**.
- Página: 321 Negocios Inmobiliario `108060001396487` · Instagram: @tresdosuno.inmo `17841445688986577` · WhatsApp de ventas (+593 96 397 0078).
- Todo **en borrador/pausa**; Byron sube los creativos y activa. No se edita un conjunto en aprendizaje: cambios = anuncio nuevo.
- Segunda ola (cuando haya costo por reunión medido): `Aporte de terreno · Quito 40-65` y `Turismo containers · zonas turísticas 40-65` (en lugar del conjunto peor).

## B. Cómo se filtra (el agente hace el trabajo sucio)
Mensaje de bienvenida corto + 3 respuestas rápidas que descartan sin fricción. El agente de n8n (iAgente 321 INMO V2) ya recibe el anuncio de origen (`lib/anuncios.ts`); falta registrar cada anuncio nuevo en Marketing → Anuncios con su producto (pendiente 27 §12).

## C. SPLIT — dividir un departamento grande en suites más pequeñas
Quién: dueño de un departamento grande en Quito que rinde poco o está vacío. El filtro está en el titular («departamento grande»).

**Concepto 1 · Pregunta directa (video, Byron en el departamento)**
- Gancho 0–3 s (texto en pantalla + voz): «¿Tienes un departamento grande que casi nadie quiere rentar?»
- Texto principal: «En Quito, un departamento de 3 dormitorios no siempre es el negocio. Dividido en suites más pequeñas puede rentar distinto. En 321 hacemos el Split: diseño, permisos y obra. Escríbenos por WhatsApp con la zona y los metros de tu departamento.»
- Titular: «Divide tu departamento en suites» · Botón: Enviar mensaje.
- Guion Byron (≈25 s): camina por un departamento grande vacío → «Este departamento tiene X dormitorios» → muestra plano con la división → «Si el tuyo es así, mándame los metros y la zona.»

**Concepto 2 · Compartir (imagen antes/después)**
- Gancho: «Mándaselo a quien tiene un departamento grande vacío.»
- Texto: «Un solo departamento grande, varias suites. Antes y después de un proyecto Split. Si conoces a alguien con un departamento así, compártele este anuncio.» (+ `[COMPLETAR: foto/plano real de un proyecto 321]`)
- Titular: «Antes: 1 departamento. Después: suites.»

**Concepto 3 · Prueba (carrusel de plano → obra → resultado)**
- Texto: «Así se ve un Split por dentro: plano, obra terminada y suite lista. ¿Tu departamento aguanta una división? Cuéntanos por WhatsApp.»
- Titular: «Revisamos tu departamento sin costo» (**solo si Byron lo confirma**; si no, «Cuéntanos tu caso»).

**Bienvenida WhatsApp:** «Hola 👋 Soy el asistente de 321. Cuéntame de tu departamento.» Respuestas rápidas: «Tengo un departamento grande en Quito» · «Quiero ver ejemplos» · «Es otra consulta».
**Calificación del agente:** zona, metros, dormitorios, ¿propio?, ¿vacío o rentado?, plazo; propone reunión solo con propietario y datos completos.

## D. ADMINISTRACIÓN AIRBNB — Quito
Quién: dueño de uno o más departamentos en Quito que quiere rentarlos por noches sin operarlos.

**Concepto 1 · Dolor (video, Byron a cámara)**
- Gancho: «Tu departamento vacío te cuesta dinero cada mes.»
- Texto: «Administramos departamentos Airbnb en Quito: publicación, huéspedes, limpieza y cobros. Tú recibes el reporte. Escríbenos con la zona de tu departamento.»
- Titular: «Airbnb sin dolores de cabeza» · Botón: Enviar mensaje.

**Concepto 2 · Compartir (imagen)**
- Gancho: «Mándaselo a tu amigo que tiene el departamento desocupado.»
- Texto: «Si conoces a alguien con un departamento en Quito que no está generando, este anuncio es para esa persona. Administración Airbnb completa.»
- Titular: «¿Departamento desocupado en Quito?»

**Concepto 3 · Cómo funciona (carrusel 4 tarjetas)**
- Tarjetas: 1 Fotos y publicación · 2 Huéspedes y limpieza · 3 Reporte mensual · 4 «Escríbenos». Texto: «Así administramos tu unidad de principio a fin.» (cuota/porcentaje: `[COMPLETAR: modelo de cobro vigente de 321]`; no se publica si Byron no lo autoriza).

**Bienvenida WhatsApp:** «Hola 👋 Cuéntame dónde está tu departamento y si ya lo rentas por noches.» Respuestas rápidas: «Tengo un departamento en Quito» · «Quiero saber cómo funciona» · «Otra consulta».
**Calificación del agente:** sector, dormitorios, ¿amoblado?, ¿ya en Airbnb?, ¿propietario o administrador?; propone reunión con propietario.

## E. CABINAS CONTAINER — Quito
Quién: quien quiere una cabina container (vivienda, oficina, hospedaje) en Quito.

**Concepto 1 · Precio (imagen o video, con «desde»)**
- Gancho: «Cabina container desde $[COMPLETAR: Catálogo 321].»
- Texto: «Fabricamos cabinas container en Quito. Mira modelos y precios y escríbenos por WhatsApp para cotizar según tu terreno.»
- Titular: «Cabinas container en Quito» · Botón: Enviar mensaje.

**Concepto 2 · Recorrido (video corto, Byron dentro de una cabina)**
- Gancho: «Esto es una cabina container por dentro.» Recorrido de 15–20 s, sin música rápida, con texto de metros y uso. Texto: «¿Para vivir, rentar o trabajar? Cuéntanos el uso y el terreno.»

**Concepto 3 · Compartir**
- Gancho: «Mándaselo a quien tiene un terreno y no sabe qué hacer con él.»
- Texto: «Una cabina container puede ser el primer paso. Compártelo con quien tenga un terreno.»

**Bienvenida WhatsApp:** «Hola 👋 ¿Para qué quieres tu cabina? Cuéntame y te mando modelos.» Respuestas rápidas: «Para vivir» · «Para rentar o hospedaje» · «Para oficina o negocio».
**Calificación del agente:** uso, ¿tiene terreno?, zona, presupuesto, plazo.

## F. Segunda ola (textos cuando entren)
- **Aporte de terreno (Quito, 40–65):** gancho «¿Tienes un terreno en Quito que no estás aprovechando?»; filtro: «tú pones el terreno, nosotros desarrollamos y compartimos el resultado»; compartir: «mándaselo a quien heredó un lote contigo». Calificar: ubicación, m², escrituras, ¿dueño único o varios?
- **Turismo con containers (zonas turísticas, 40–65):** gancho «¿Tienes terreno en zona turística?»; paraderos, mini hoteles, Airbnb, glamping con containers. Calificar: zona, m², acceso, servicios, escrituras.

## G. Qué debe grabar/preparar Byron (lista de creativos)
1. **Split:** 1 video (25 s) en un departamento grande + 1 imagen antes/después + 1 carrusel plano→obra→resultado. Necesita fotos/planos reales de un proyecto.
2. **Airbnb:** 1 video a cámara (20–25 s) + 1 imagen para compartir + 1 carrusel de 4 tarjetas.
3. **Cabinas:** 1 imagen con precio «desde» (del Catálogo 321) + 1 recorrido en video (15–20 s) + 1 imagen para compartir.
Formato: vertical 9:16 para Reels e historias y 4:5 para el feed; primeros 3 s con la pregunta en texto grande; sin letras sobre la cara; subtítulos incluidos. Los generadores del CRM (Marketing → Diseño vectorial y el motor de contenido) pueden producir las imágenes y los carruseles.

## H. Medición (semanal, solo con datos reales)
Costo por conversación · % que contesta el filtro · % que califica · reuniones · costo por reunión · frecuencia, CTR, hook rate · columna Creative Similarity. Regla de decisión en 27 §10.

## I. Estado en Meta (2026-10-22) — borradores creados, NADA PUBLICADO
- Campaña (borrador) `120253022267560220` · `321 · WhatsApp · Quito · Oct-2026 · Split+Airbnb+Cabinas`.
- Conjunto `120253022275100220` · Split · Quito 30-65 · $2/día · Conversaciones → WhatsApp · Advantage+ apagado.
- Conjunto `120253022275890220` · Administración Airbnb · Quito 30-65 · igual.
- Conjunto `120253022485720220` · Cabinas container · Quito 25-65 · $2/día · Conversaciones → WhatsApp · Advantage+ encendido (creado en la segunda llamada).
- Falta: anuncios. Meta exige imagen o video para crear el anuncio; sin ellos no se crean (no se usan marcadores de posición para no publicar algo vacío por error). Cuando Byron suba los creativos, se arman con los textos de C, D y E y se publica. Al publicar, los objetos salen ACTIVOS: lo hace Byron.
- Existe además un borrador ajeno «Clientes potenciales» (`120237363163600220`, Leads, $10/día, creado por «Creación rápida»): **no publicar**; descartar.

## J. Medición: qué hay y qué no
- Chat de WhatsApp: no hay URL ni píxel de sitio en el clic. Se mide con el `ctwa_clid` del webhook (pendiente 12-pendientes #2), el anuncio de origen que ya guarda el CRM (`leads.anuncio_id`) y Conversions API de mensajería (27 §8).
- Cuenta Le Paysage: **sin dataset/píxel propio**. Los del negocio: «321 Constructora Inmobiliaria» `698958766431367` y «321 DECO» (3) sin disparos registrados; solo «Kaiyowai - Pixel» ha disparado (sep-2026). No se asigna ninguno sin decisión de Byron.
- Nombres de campaña/conjunto/anuncio con el producto y la fecha, para cruzar con Resultados. Si algún anuncio lleva enlace a una landing, usar parámetros UTM (`utm_source=meta&utm_campaign=<oferta>&utm_content=<concepto>`).

## K. Creativos generados (2026-10-24, Higgsfield `gpt_image_2_5`, 0,25 créditos c/u, 4:5, sin texto dentro de la imagen)
Meta no puede descargar de CloudFront ni abrir el selector local desde esta sesión, así que **no están subidos a la cuenta**. Archivos entregados a Byron; el enlace de cada uno es `https://d8j0ntlcm91z4.cloudfront.net/user_3EoYQSA4kCEPgilzVgiZFXuOeB5/hf_20261024_035732_<job>.png`.
| Archivo | Conjunto | Texto a usar (sección) | Job |
|---|---|---|---|
| split-1.png | Split | C · concepto 1 | `0e1b6d5e-cc66-48a9-82a6-2a42138490fc` |
| airbnb-1.png | Airbnb | D · concepto 1 | `e2019417-7930-418f-bbe5-47d301c0848d` |
| airbnb-3.png | Airbnb | D · concepto 3 | `5e17c04d-b2af-44de-a8c2-31be654c0d1f` |
| cabinas-3.png | Cabinas | E · concepto 3 («mándaselo a quien tiene un terreno») | `79dac58f-fde6-438b-85da-bb027ce54e38` |
- **Descartada:** `eda76917-549b-472f-8c86-b787dfa881e1` (antes/después de Split): el modelo duplicó el cuarto en espejo; no sirve.
- **Pendientes de generar** (se cortó por el límite diario de Higgsfield): Split plano isométrico, Airbnb vacío, Cabinas exterior e interior. Créditos restantes ≈ 18,4 al 2026-10-24.
- Son **renders ilustrativos de IA, no un proyecto real de 321**. Meta puede mostrar etiqueta «AI info»; la declaración (`self_ai_disclosure`) la decide Byron al crear el anuncio.
- Los textos de cada anuncio ya están redactados arriba (C, D, E); botón: WhatsApp (Enviar mensaje).

## L. Animaciones para los anuncios (Marketing → Animaciones) · briefs listos para pegar (2026-10-27)
La herramienta escribe HTML+CSS+SVG sin fotos ni scripts (`lib/animacion/generar.ts`), usa **exactamente** los textos que se le dan y no inventa cifras. Se opera con sesión en el navegador y el **MP4 se exporta en el navegador de quien la usa** (Chrome o Edge; `exportar-mp4.ts`, máx. 10 s por defecto). Desde la sesión de Claude (nube) no se puede operar: no hay sesión del CRM (regla I) y se gastaría IA sin tu vista previa.
**Ajustes comunes:** formato **Vertical 9:16 (reel, historia)** para Reels e historias (para el feed, repetir en **Cuadrado 1:1**) · marca «321 Soluciones Inmobiliarias» · fondo `#0f172a` · texto `#ffffff` · acento `#e8501c` (valores por defecto de la herramienta; cambiar si Byron tiene otros colores de marca) · tipografía moderna. Con una sola momento héroe, 6–8 s, terminar en el estado final legible con el botón de «Escríbenos por WhatsApp».

| # | Oferta | Brief (campo «qué quieres animar») | Campo «textos» (exactos) |
|---|---|---|---|
| 1 | Split | Un plano de departamento grande en vista superior que se divide en suites con una línea que corta el espacio; luego aparece el titular. Sin fotos. | Titular: «¿Departamento grande que no rinde?» · Apoyo: «Lo dividimos en suites.» · Botón: «Escríbenos por WhatsApp» |
| 2 | Airbnb | Un calendario de mes cuyos días se van llenando de bloques de reserva uno tras otro; el titular entra al final. Sin cifras. | Titular: «Tu departamento, siempre atendido.» · Apoyo: «Administramos tu Airbnb en Quito.» · Botón: «Escríbenos por WhatsApp» |
| 3 | Cabinas | Una cabina container en silueta que se arma por módulos sobre un terreno verde simple y luego se enciende su luz; titular al final. | Titular: «Una cabina container para tu terreno» · Apoyo: «Mándaselo a quien tenga un lote.» · Botón: «Escríbenos por WhatsApp» |

- No pedir precios ni porcentajes en la animación hasta tenerlos de su origen (Catálogo 321, modelo de cobro vigente): la herramienta no los inventa y los textos de arriba no los llevan.
- Cada MP4 va a su conjunto de anuncios junto con el texto de las secciones C, D y E. Las animaciones **complementan** las 4 fotos generadas (§K): conceptos distintos para Andromeda.
- Después de exportar, subir el MP4 a Ads Manager (no se puede desde la sesión de Claude).
