# AiUDA: alcance orgánico y ganchos

> Pedido de Byron (2026-11-08): «resuelve el tema de AiUDA y alcance con contenido orgánico, solo bajo mi aprobación… que sea viral…
> no tomes como referencia mis propios títulos y ganchos: aprende profesionalmente y créalos».
> Decisiones de Byron (2026-11-08): **A no · B sí · C sí** («¿por qué solo produce explicadores? debería tener libertad en creatividad») **· D sí ·
> E** responder al instante por webhook de n8n. Los 12 ganchos escritos a mano de la primera versión se descartaron («más malos que mi abuela
> jugando en la NBA»): en su lugar, la dirección creativa sale de los virales reales del nicho (§3). Sin pauta. Toda pieza sigue por aprobar.

## 1. Diagnóstico (Instagram, 2026-11-08)
- 1 630 seguidores; 26 publicaciones (10 de 2021, 16 desde el 27-oct). Reels: alcance 24–165 (1,5 %–10 % de los seguidores). Carruseles: alcance 2–4.
- **0 comentarios en las 16 piezas recientes.** Sin comentarios no hay conversación que el agente pueda atender ni señal para Instagram.

## 2. Por qué solo producía explicadores (causa en el sistema, no en el agente)
1. `src/lib/marketing/produccion-continua.ts` (`parametrosBase`) mandaba a **toda** pieza `objetivo: 'educar'`; el motor lo escribe en el
   encargo como «Estrategia elegida por Byron… EDUCAR: enseña algo útil y concreto» (`postpro-321/motor/agente.py`, `_OBJETIVO`/`_texto_estrategia`).
2. El encargo de tema libre decía «el tema que **más le sirva** a su público hoy» (sesgo a utilidad).
3. El motor pide «Caption: la primera línea con lo que la gente **buscaría**» (`agente.py`, `REGLAS_VIRAL`) y en carruseles «primera línea = la
   frase que la gente buscaría (p. ej. «cómo distribuir un baño pequeño»)» (`carrusel.py`): de ahí los «Cómo…» y «cómo…» en minúscula.
4. La guía de ganchos del motor (`motor/skills/hooks.md`) tiene 15 fórmulas **todas inmobiliarias** (precio-zona, contenedor, terreno): a AiUDA no le sirve.
5. Los pilares de AiUDA empiezan por «IA desde lo básico: chat, textos, imágenes y prompts que funcionan».

## 3. Lo que hace viral al nicho de IA en español (radar de AiUDA y Byron, nov-2026)
`scripts/copiloto-virales.mjs` (solo lectura): «me gusta» de cada publicación ÷ mediana de su cuenta. Confianza **baja-media**: cuentas de
terceros y «me gusta» (no alcance), pero son virales comprobados del mismo nicho y público.
| Forma | Ejemplos reales (× su mediana) |
|---|---|
| La frustración del usuario, en pregunta y con sus palabras (muchas de **usted**: público mayor) | «¿ChatGPT le responde cualquier cosa?» 322× · «¿Su ChatGPT no le entiende lo que le pide?» 76× · «¿ChatGPT le cambia el rostro cuando edita sus fotos?» 28× |
| La revelación | «Ninguno de esos videos lo hace una persona» 347× · «¿A que no sabes que este vídeo lo hizo Claude?» 162× |
| Lo que pasa por dentro de algo cotidiano | «Qué pasa en tus piernas cuando chutas un balón» 603× · «cómo funciona de verdad el teclado de tu celular» 179× · «decide a quién le sale tu anuncio, y casi nadie sabe cómo piensa» 527× |
| Novedad con metáfora humana | «OpenAI presentó un "empleado" que nunca duerme» 232× |
| Lo que está en juego para su generación | «los de 14 años van a ganar más que muchos adultos porque entienden la IA» 218× |
| Historia con emoción | «¿Esa era su abuelita?» 91× |
| Regalo por comentar | «Comentá "SILLÓN" y te envío el prompt» 27× · «Comentá VIDEO» 36× |

Lo que **no** aparece entre los virales: títulos de explicador «Cómo hacer X con IA». Es justo lo que producía AiUDA.

## 4. Qué se hizo (2026-11-08)
- **C — libertad creativa + método** (código, de datos de la ficha; otra marca lo usa cambiando su ficha):
  - `ProduccionMarca.objetivo`: «libre» = sin objetivo impuesto (el agente elige forma y ángulo). Sin el campo sigue «educar» (321 y Byron no cambian).
  - `ProduccionMarca.direccion_creativa`: va en el encargo de cada pieza (también en las noticias) y **manda sobre** la regla de «primera línea =
    lo que la gente buscaría». La de AiUDA: las 7 formas de §3, prohibido el formato explicador («Cómo…») en título, portada y primera línea,
    gancho en el primer segundo y promesa a los 3 s, palabras de una persona de 35–60 que no sabe de IA, nada inventado.
  - Ficha de AiUDA: `objetivo: libre`, `direccion_creativa`, `ganchos_prueba` (7 formas).
- **D — prueba medida:** 3 de cada 10 turnos seguidos de la cuenta llevan una forma de gancho fija (`parametros.gancho_prueba` y
  `viral.json → tipo_gancho`), rotando las 7 formas; los otros 7 de 10 son libres. Comprobado: 36 de 120 turnos, 5–6 por forma.
- **B — co-publicación con @soybyroncujano:** `redes.colaboradores` en la ficha → cada pieza nueva lleva el colaborador; agregado también a las
  12 piezas de AiUDA que aún no salen. **Byron acepta cada invitación en su app de Instagram** (si no la acepta, la pieza sale solo en AiUDA).
- **E — respuesta inmediata:** ya funciona. Meta → n8n «Redes · Respuestas multimarca» (webhook, activo) → `/api/meta/palabra-clave` y
  `/api/meta/responder`; cada evento se atiende en ~1 s (ejecuciones del 8–9 nov). AiUDA está activa en la ficha de respuestas. No respondió
  nada porque **no ha recibido ni un comentario**. Chequeo diario a las 9:00 en n8n avisa si la página se desconecta. Nada que cambiar en n8n.
- **A — no:** los carruseles siguen.

## 5. Límites y pendientes
- Las **12 piezas ya encargadas** se hicieron con la regla vieja (explicadores). La dirección nueva rige desde el próximo llenado de agenda.
  Byron puede «Rehacer» las que quiera desde Por aprobar.
- La guía de ganchos del motor (`postpro-321/motor/skills/hooks.md`) sigue siendo solo inmobiliaria y el motor sigue pidiendo «primera línea =
  lo que buscaría». La dirección creativa de la ficha manda sobre eso en AiUDA; cambiarlo en el motor es de la sesión de reels (solicitud abajo).
- Medición a los 7 y 14 días: alcance ÷ seguidores (hoy mediana ~5 %), compartidos ÷ alcance, comentarios (hoy 0), por `gancho_prueba`.
  Una forma necesita ≥10 piezas para concluir.

## 5-b. Rehechas (2026-11-08, Byron: «sí, rehaz»)
Las 12 piezas de AiUDA (por aprobar y pendientes) volvieron a «por generar» con el encargo nuevo (dirección creativa, sin objetivo
«educar», indicación de rehacer sin explicador). La versión anterior queda en el historial de cada pieza (evento `rehacer`). La del 5-nov
tenía fecha pasada: al volver a «por aprobar» hay que darle fecha nueva.

## 5-c. Guardados de Instagram → referencias y estilos (2026-11-08)
Byron: «quiero que mi sistema detecte los post que guardo en cada cuenta y tome esos posts… como referencia para hacerlo, y si es motion
graphics tome como estilo; si se repite no hace dos veces el mismo estilo».
- **Lectura:** la API oficial no da guardados. `scripts/guardados/leer-guardados.js` corre en la página de Instagram con la sesión de la
  cuenta (llamada interna de la web, con pausa) y para en los ya vistos. `scripts/guardados/enviar-guardados.mjs` lo manda al CRM.
- **CRM:** `POST /api/marketing/guardados` → `lib/marketing/guardados.ts`: descarta vistos (por código), clasifica cada uno con un modelo
  (motion graphics o contenido + tema; solo etiqueta, ningún número), copia miniatura, video (≤30 MB) o láminas a Storage y crea la ficha en
  la Biblioteca (`guardado`, `guardado:<cuenta>`, `referencia` o `referencia-estilo`, tema, formato).
- **Motion graphics → estilo:** pide a la PC un estilo nuevo (`por_crear`) **uno por creador**: si ya hay un estilo sacado de ese creador
  (pedido, creado o retirado) no se pide otro; el guardado queda como referencia extra (`estilo: repetido`). Máximo 2 por tanda; el agente
  recibe la lista de estilos existentes y debe marcar «DUPLICADO DE» si el lenguaje visual es el mismo.
- **Contenido → producción:** `rellenarAgenda` toma el guardado sin usar más antiguo que le sirve a la cuenta (guardado por esa cuenta o de un
  tema de su línea: IA → AiUDA/Byron; arquitectura/obra/inmobiliario → 321/Byron) y lo adjunta como referencia a recrear; queda marcado
  `usado_en` para no recrearlo dos veces.
- **Primera lectura real (2026-11-10, navegador integrado de Claude, sesión iniciada por Byron):** @soybyroncujano 40 (21 contenido,
  19 motion graphics) y @tresdosuno.inmo 40. Instagram ya no responde JSON en `accounts/current_user` y da 429 en `users/<id>/info`:
  la cuenta se lee del HTML de la página (`leer-guardados.js`). La página de Instagram no deja enviar a otro servidor (CSP): los datos se
  pasan navegando a un receptor local (`http://127.0.0.1:<puerto>/#<json>`) que los guarda en un archivo y luego `enviar-guardados.mjs`.
  Ojo: el tope de 2 estilos es **por tanda de 10**, no por día: la primera lectura pidió 14 estilos a la PC.
- **Reparto por cuenta (Byron, 2026-11-10):** «en la cuenta de Byron está lo útil para todas las marcas; en 321 guardo cargotectura,
  ejemplos de anuncios para replicar a nuestro negocio y cosas de IA». Ficha de Byron `guardados.para_todas: true`. `sirveA()`: de una
  cuenta «para todas», cada tema va a las marcas de su línea (sin línea → a cualquiera); de otra cuenta, lo de su línea y lo sin línea se quedan
  en ella (los **anuncios** se replican para su negocio), y lo de otra línea (IA en 321, anuncio o no) va a las marcas de esa línea.
  Primera re-clasificación: de 34 sin usar, 18 son anuncios guardados en 321 (6 de cargotectura). Tema nuevo `cargotectura` y marca `anuncio`
  (el agente replica la estructura del anuncio vendiendo lo nuestro, con precios reales o sin cifras). `--reclasificar` re-etiqueta los
  ya guardados sin usar.
- **Noticias del día sin aprobación (Byron, 2026-11-10 y 11):** «reels y carruseles de noticias del día de todas las cuentas deben
  publicarse sin aprobación». Ficha `produccion.noticias.publicar_al_terminar { reel: true, carrusel: true }` en 321, AiUDA y Byron; el
  motor las publica apenas pasan su revisión. Las 15 que esperaban se aprobaron (las vencidas, a turnos de noticias libres del 12 al 17-nov).
- **Estilos desde guardados, en pausa (Byron, 2026-11-11):** «si por cada guardado creas un estilo vamos a llenarnos de estilos y no de
  contenido… hay que pensarlo mejor». `procesarGuardados` ya no llama a `pedirEstilos`; los 8 estilos `por_crear` quedaron `retirado`
  (reactivables desde Estilos); los 7 ya creados están en «Por aprobar». La regla nueva está por acordar con Byron.
- **Falta:** sesión de Instagram en el navegador de la tarea para cada cuenta (no se pueden escribir contraseñas por Byron) y la tarea
  programada diaria. Resumen: `node --env-file=C:/dev/crm-321/.env.local scripts/guardados/enviar-guardados.mjs --resumen`.

## 6. Solicitudes a otras áreas
| Para | Qué |
|---|---|
| Sesión de reels / motor (`postpro-321`) | `skills/hooks.md` tiene solo fórmulas inmobiliarias: que cada marca use las suyas (o la dirección creativa de su ficha). Revisar «primera línea = lo que la gente buscaría» en `agente.py` y `carrusel.py`: produce títulos de explicador. |
| Sesión de producción continua / panel de marca | Mostrar y editar en la ficha de la marca `objetivo`, `direccion_creativa`, `ganchos_prueba` y `colaboradores` (hoy solo en datos), con su `<Ayuda>`. |
