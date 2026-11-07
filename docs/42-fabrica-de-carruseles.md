# 42 · Fábrica de carruseles (2026-10-28)

Encargo: [`41-prompt-fabrica-carruseles.md`](41-prompt-fabrica-carruseles.md). Byron: «al mismo nivel de funcionalidad y utilidad que el
Estudio de reels». Se mide en **guardados, envíos y llegada a la última lámina**, no en likes.

## Cómo funciona (de punta a punta)

1. **Pedido** — CRM → Marketing → **Carruseles** (`src/app/marketing/carruseles/`). Tema libre, estrategia (objetivo, ángulo, público,
   dolor, llamada: los mismos de los reels, `EstrategiaReel`), formato 4:5 (por defecto) o 1:1, láminas sugeridas (rango, no fijo),
   estilo de carrusel, imágenes (solo código por defecto), marca (de la Biblioteca → Marca: da la cuenta, el nombre y la marca de agua),
   adjuntos de la Biblioteca y «Recrear un carrusel o reel que viste» (enlace de Instagram). `crear_pieza` crea una fila en
   `publicaciones_programadas` con `tipo = carrusel`, `parametros.motor_imagen = carrusel`, `solo_local = true` (la nube nunca lo toma,
   no gasta API), entregables reales y palabras clave ya usadas.
2. **Producción** — el **estudio local** de la PC (`postpro-321/motor/estudio_local.py`) toma reels y carruseles de **la misma cola, por
   orden de llegada** (`_es_de_esta_pc`). Decisión: un carrusel tarda 20–40 min y no necesita adelantarse a reels que ya esperaban; los
   estilos se crean cuando la cola está vacía. `motor/carrusel.py` arma la carpeta (`ENCARGO.md`, `ENTREGABLES.md`, fuentes locales,
   `GUSTO.md` o el kit del estilo, `ARQUITECTURA.md` si dibuja plantas) y corre el mismo agente supervisado de los reels
   (`agente.ejecutar`: Claude Code con el plan Max, sin llaves, lista cerrada de comandos).
3. **Láminas con código** — el agente escribe `laminas/01.html…` (HTML/CSS/SVG, 1080×1350 o 1080×1080, fuentes OFL locales en
   `estudio_base/carrusel/fuentes/`, sin internet). El sistema las dibuja con **Playwright + el Chrome sin ventana de HyperFrames** y las
   mide en el navegador. Nada de «foto con texto encima» como recurso principal; imágenes de IA solo con la regla de imágenes de los reels.
4. **Revisión fija** (`motor/revision_carrusel.py`; el agente la corre con `python -m motor.herramientas carrusel` y el sistema la
   repite al recibir). Rechaza: texto a menos de 60 px del borde, tapado por otro elemento o cortado por su caja; letra menor a 30 px;
   contraste menor a 4,5:1 (3:1 en títulos ≥ 60 px) **medido en la imagen** contra el fondo real; láminas recargadas (> 45 palabras,
   18 en la portada, o texto > 42 % del cuadro); fuentes que no cargaron; archivos de internet; título de portada < 84 px; cifras sin
   origen (cada número dibujado se busca en `carrusel.json → cifras` y se comprueba: encargo, fuente con enlace, manual del estilo,
   planta o «EJEMPLO ILUSTRATIVO»); frases de engaño y escasez; más de dos «!»; «321» mal escrito; cuentas ajenas o nombres prohibidos
   (la cuenta de la referencia); molde de lista (frases «tres pasos… la última…» o ≥ 3 láminas numeradas) salvo lista/tutorial pedidos;
   faltas seguras de tilde o ñ (diccionario: «bano → baño»); caption sin primera línea buscable o con > 5 hashtags o genéricos;
   alt de cada lámina (20–400 caracteres); palabra clave repetida, inválida o que la última lámina no dice; planta con errores
   (`motor/planta.py`, Neufert) en carruseles de plantas. Lo no medible lo declara el agente en `salida/carrusel.json` (forma, por qué,
   tipo de gancho, portada, láminas con alt, cifras, elemento real) y se contrasta.
5. **Entrega** — marca de agua encima del contenido **por el borde** (cada lámina en otro borde y otro punto; reutiliza
   `marca_agua.dibujar`), JPG (Instagram solo acepta JPG en carruseles), subida a `contenido-ia/<id>/lamina-NN.jpg`, hoja con todas las
   láminas, caption, `alt_textos`, palabra clave, respuesta y DM (con el enlace del entregable). Estado **por_aprobar**.
6. **Aprobar** — en la tarjeta: vista **deslizable** (dedo o flechas), forma, textos alternativos, revisión del agente, texto de la
   publicación editable, cuenta, ahora/programar, Facebook, palabra clave con su entregable. **Aprobar** = publicar o programar (su clic).
   **Rehacer** acepta indicaciones (`parametros.rehacer_indicaciones`, mandan sobre el encargo). **Cancelar**.
7. **Publicación** — `post-pro/schedule` (ya publicaba carruseles en Instagram y Facebook): ahora manda el `alt_text` de cada lámina
   (si Meta lo rechaza, reintenta sin él).
8. **Medición** — semáforo de carruseles (`semaforosCarruselDe` en `lib/semaforo-viral.ts`, `GET /api/marketing/semaforo?tipo=carrusel`):
   guardados, envíos y likes por cada 100 de alcance contra la mediana de los últimos carruseles de la cuenta (48 h y alcance ≥ 100).
   **La llegada a la última lámina Instagram no la entrega por su API**: no se muestra ni se estima. Lecturas en
   `lib/lecturas-carrusel.ts` (el que más se guardó, qué forma se guarda más, cuáles rinden por debajo).

## Referentes: obras de otras empresas (2026-11-07, Byron: «que se etiquete a los proyectos referentes como tal, para que cumpla»)

Origen: el 7-nov Hawkay Glamping reclamó que 321 usaba sus fotos («Tu casa en Ecuador, aunque vivas lejos» sobre su foto, sin decir
que era un referente). Regla para **todo** lo que crea piezas de redes:

1. **De quién es cada obra: un solo lugar**, `src/data/obras-fotos.json` (obra, alias, `propia`, `cuenta`, carpetas). Propias: solo lo
   documentado (Edificio Le Paysage, fotos de Byron). Todo lo demás, y lo que no se sabe, es **referente**. En la Biblioteca, la sección
   «Referencias» es referente salvo `contenido.propia = true` o etiqueta `obra-propia` / `foto-byron` (`referenteDeArchivo`). Los bancos
   de fotos (p. ej. `scripts/redes/black-friday-2026/fotos.json`) llevan `propia` y `cuenta` por foto.
2. **En la imagen** (Byron, 2.ª vuelta: «en la foto abajo, lo más abajo y pequeño… "referencia local"; que sea casi imperceptible»):
   solo el texto `referencia local`, pegado al borde inferior de la foto, 13 px, opacidad 0,38 (se lee con zoom; a simple vista casi no
   se ve, a propósito). `<p class="referente">referencia local</p>`. La obra y su cuenta ya no van en la imagen.
3. **En el texto** de la publicación, la **última línea** (después de los hashtags): `Referente: <obra> (@cuenta). No es una obra de 321.`
   (varias: `Referente: A; B. No son obras de 321.`). «Referente» va tal cual: el agente de respuestas la reconoce (`esReferente`).
4. **En la base**: `publicaciones_programadas.parametros.referentes = [{obra, cuenta, etiqueta_visible}]` (vacío si todo es propio).
5. **Controles fijos** (una pieza que no cumple no sale):
   - Fábrica (`postpro-321/motor/revision_carrusel.py → referentes`): si una lámina usa el archivo de un adjunto referente
     (`.estudio_carrusel → referentes`, por el prefijo `biblioteca/NN-`), esa lámina tiene que tener «referencia local» (medida en el navegador:
     sin tapar, letra ≥ 11 px; no cuenta para zona segura ni contraste), el caption su línea y `carrusel.json → referentes` la obra. `entregar` guarda `parametros.referentes`.
     Prueba: `python -m motor.prueba_referentes [foto]`.
   - CRM (`lib/marketing/referentes.ts → motivoReferentes`): al **aprobar**, al **publicar/programar** desde la tarjeta y en el
     **publicador** (`api/post-pro/schedule`, junto al control de marca). Rechaza la pieza si sus textos alternativos o su nombre
     nombran una obra ajena del registro no declarada, si falta `etiqueta_visible`, la línea del caption, una obra en esa línea o si la línea no es la última.
     En el publicador queda `estado = error` con el motivo. Pruebas: `src/lib/marketing/referentes.test.ts`.
   - Black Friday (`scripts/redes/black-friday-2026/generar.py`): dibuja la etiqueta, la comprueba en el navegador antes de guardar el
     JPG (si no se ve, no hay pieza), agrega la línea al caption (historias y anuncios incluidos) y `parametros.referentes`.
6. **Calculadora** (Byron: «en historias, reels y carruseles incluir enlace a /cargotectura calculadora»): `https://crm.321archlab.com/cargotectura#arma`.
   Lo que permite la API de Instagram (Graph API, publicación de contenido): el texto de carruseles y reels **no tiene enlaces tocables**
   y la publicación de historias **no admite el sticker de enlace** (ni en Instagram ni en las historias de la página de Facebook). Por eso:
   carrusel y reel llevan la línea «Arma tu proyecto en la calculadora: https://…#arma» (se lee, no se toca) y el privado de la palabra
   clave lleva el enlace (tocable en el DM: en Black Friday el agente llena `{calculadora}` con pieza y persona; CEO, que no la traía, lleva la
   dirección fija); la historia muestra «Calculadora: crm.321archlab.com/cargotectura» legible en la imagen. **El sticker de enlace
   tocable en historias solo se puede poner a mano en la app.**
7. **Sin cubrir todavía**: reels del estudio (el agente recibe la orden con cada adjunto referente, pero no hay medición fija en
   `motor/revision.py`), el motor clásico (`motor.py`/`piezas.py`: usa fotos de fichas de propiedades, Airbnb y catálogo, no del
   registro) y Post-Pro manual (`api/post-pro/publish`). Las fotos de propiedades que 321 vende o administra no son referentes.

## Carrusel del reel (2026-10-28, Byron: «con cada reel se genera también un carrusel del mismo tema… y poder elegir»)

- En Animaciones y Reels, casilla **«Crear también su carrusel»** (el navegador la recuerda). Al crear el reel se crea su carrusel con
  `parametros.reel_de` = id del reel (mismo tema, estrategia, adjuntos y marca; en una serie, el de la parte 1).
- El estudio local no lo toma mientras el reel esté por generar o generando. Al hacerlo, `carrusel._datos_del_reel` le pasa lo que dice la
  voz del reel, su texto, su palabra clave (permitida, no cuenta como repetida), los cuadros del reel y su planta si la tiene.
- El reel muestra «Su carrusel: … · ver vista previa →» (enlace a Carruseles); el carrusel muestra «Del reel del mismo tema».
- La página Carruseles es un ítem propio del menú de Marketing (no está dentro de Animaciones y Reels) y los carruseles no salen en la
  lista de Reels.

## Estilos de carrusel (kits)

Misma tabla única que los reels: `estudio_biblioteca`, tipo `estilo`, `contenido.kit = carrusel`, estados por_crear → creando →
por_aprobar → aprobado. Se crean en la página Carruseles («Crear un estilo desde un carrusel que te guste»): láminas subidas o enlace de
Instagram (Business Discovery trae las láminas de cuentas de empresa o creador; `lib/referencia-reel.ts` ahora entiende carruseles y las
copia a Storage + Biblioteca con etiquetas `referencia`, `carrusel`). La PC escribe `estilo/ESTILO.md` (con **«Cómo comunica»** y
«Enumera pasos: sí/no»), `estilo/plantilla/base.css`, `estilo/motivos.json` y un **carrusel de ejemplo** que pasa la misma revisión;
el kit (zip) y las láminas de ejemplo se suben y el estilo queda por aprobar.

### Versión carrusel de los estilos de reel (2026-10-30, Byron: «todos los estilos disponibles de una vez»)

- Fila de estilo con `contenido.desde_estilo_reel = <id del estilo de reel>`: la referencia es el propio estilo (su ESTILO.md con «Cómo comunica»,
  10 cuadros de su reel de ejemplo, su elenco y sus reglas de plantas, que pasan al kit del carrusel). `carrusel._referencia_de_estilo_reel`.
- Se pusieron en cola los 11 estilos de reel aprobados (orden: Plantas, Maqueta en corte, José, Elenco, Infografía, Diorama, Por dentro 3D,
  Editorial, Interfaz tutorial, Ilustración neón, Interfaz nocturna), cada uno con un tema de ejemplo y su marca (321 o AiUDA).
- `python -m motor.estudio_local --estilos-carrusel`: trabajador extra que crea los estilos de carrusel en cola uno tras otro, en paralelo
  con el bucle de reels (se abrieron dos, ventanas «Estilos de carrusel 1/2»; ~1 h por estilo). Cada estilo queda «Listo para aprobar» y su
  carrusel de ejemplo, por aprobar en la lista.

- **Resultado (2026-10-30):** los 11 quedaron «Listo para aprobar», revisados lámina por lámina. Corregidos a mano antes de mostrarlos:
  Por dentro 3D (el cierre «¿Vas a ver casas?» no se entendía y luego pisaba el dibujo), Editorial con interfaces (de AiUDA con cabecera
  «321») e Ilustración neón (AiUDA mandaba al WhatsApp de redes de 321; ahora entrega el Taller de Prompting).
- **Revisión fija nueva:** AiUDA y 321 no se mezclan (la marca del pedido viaja en `.estudio_carrusel`). Sigue sin detectarse un texto encima
  de un dibujo (lo cuenta como visible): por eso la revisión a ojo lámina por lámina sigue siendo obligatoria.
- **Cada marca con su WhatsApp (2026-10-30):** `lib/entregables.ts` suma `whatsapp:academy` con el número de Academy → Configuración (`academy_config.marca.whatsapp`) y `entregablesDeMarca` deja a cada pieza solo el WhatsApp de su marca (AiUDA → el de Academy; 321 → el de redes). Lo usan reels y carruseles al crearse; el motor nombra ese id en ENTREGABLES.md.

## Publicar: colaboradores, personas etiquetadas, etiqueta y cuenta (2026-10-30)

- Al aprobar: colaboradores (hasta 3, `collaborators` en el contenedor CAROUSEL) y personas etiquetadas por lámina tocando la imagen
  (`parametros.personas_etiquetadas` = [{usuario, lamina, x, y}] → `user_tags` de cada lámina). Si una cuenta no existe, Meta rechaza el carrusel.
- Etiqueta ads / orgánico y cuenta del contenido (`lib/marketing/etiquetas.ts`, componente `EtiquetasContenido` de Reels) en el encargo y en cada
  tarjeta; el panel de publicar trae la cuenta del contenido. `parametros.etiquetas` es SOLO ads/orgánico.

## Recrear

- Enlace de Instagram en el formulario (carrusel o reel) o botón **«Recrear este carrusel»** en la Biblioteca (originales `original-*` y
  referencias). El agente recibe todas las láminas (`adjuntos[].urls`) y la orden de recrear: mismo problema, misma solución, nuestro
  estilo, sin nombrar la cuenta.

## Archivos

- `postpro-321`: `motor/carrusel.py`, `motor/revision_carrusel.py`, `estudio_base/carrusel/` (GUSTO.md, fuentes), `requirements-estudio.txt`
  (playwright, pyspellchecker: solo PC), `motor/agente.py` (`escribir_entregables` compartido, `_validar` del carrusel, orden por carpeta,
  láminas de adjuntos), `motor/estudio_local.py` (cola común, `--pieza <id>` y `--estilo <id>` para hacer uno ya sin cortar el bucle),
  `motor/herramientas.py` (`carrusel`).
- `crm-321`: `src/app/marketing/carruseles/` (page, CarruselesPanel, EstilosCarrusel), `api/contenido-ia` (carrusel, rehacer con
  indicaciones), `api/marketing/estudio` (referencia de carrusel, crear estilo de carrusel), `api/post-pro/schedule` (alt_text),
  `lib/semaforo-viral.ts`, `lib/lecturas-carrusel.ts`, `lib/glosario.ts` (10 términos), menú «Carruseles».
- Sin SQL nuevo: todo cabe en `publicaciones_programadas` y `estudio_biblioteca`.

## Estado al cierre (2026-10-28)

- Hito 1, por aprobar: `bdb2ff52` AiUDA «La IA me dio cualquier cosa para cenar» (7 láminas, CENA → Taller de Prompting) y `297a39a9`
  321 Plantas «Un solo baño para toda la familia» (8 láminas, DUCTO → WhatsApp), rehecho una vez con indicaciones (planta completa, baño
  de chicos al pasillo, «Cocina-comedor»). Los dos revisados lámina por lámina.
- Hito 2: estilo **«Ficha técnica oscura»** (`ficha-tecnica-oscura`, fila `86b066c9`) desde el carrusel «Todo edificio esconde esto»;
  «Listo para aprobar» en Carruseles → Estilo. Su ejemplo (`12734c14`, «El baño que se oye desde la mesa», VISITAS) también está por aprobar.
- Subido a `main` en los dos repos (etiquetas `antes-` y `despues-fabrica-carruseles-2026-10-28`). El estudio local no se reinició
  (estaba libre, pero matar el proceso quedó bloqueado): reiniciarlo una vez para que `agente.py` baje todas las láminas de un carrusel adjunto.

## Lo que queda (ver también HANDOFF)

1. Ver funcionar la primera publicación real de un carrusel con `alt_text` (Byron publica; si Meta lo rechaza, sale sin alt).
2. El diccionario español de `pyspellchecker` no conoce muchas conjugaciones («hay», «niños»): solo bloquea faltas seguras de tilde/ñ;
   lo demás va como aviso. Mejorar con un diccionario hunspell es-EC si hace falta.
3. Las reglas automáticas del motor clásico siguen haciendo su carrusel de foto+título (`motor.py`/`piezas.py`, skill `carrusel.md`);
   no se tocaron (lo publicado no se saca). Pasarlas a la Fábrica cuando Byron lo diga.
4. Personajes del elenco: el formulario de carrusel no los muestra todavía (el motor ya los acepta si el estilo trae `elenco.json`).
