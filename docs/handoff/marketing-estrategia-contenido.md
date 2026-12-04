# Estrategia madre de contenido: 321, Byron Cujano y AiUDA (borrador, 2026-11-02)

**Estado: BORRADOR para aprobación de Byron. No se ejecuta ni se publica nada.** Regla: primero pensamos, nada sale sin su «dale».
Mide con `docs/handoff/marketing-atribucion-plan.md`. El plan comercial (precios y ofertas) vive en `docs/47-plan-comercial.md`.

## 2026-12-04 (noche, 2) · Fábricas de vuelta en el plan Claude — estudio reiniciado
Orden de Byron por dirección: «el estudio pc y todas las fábricas deben estar conectados al plan claude, como siempre. ya recargaré api más
adelante». La decisión n.º 30 (recargar API) queda en «después».
- **El plan nunca se cayó en el agente:**
  - `estudio-local.cmd` vacía `ANTHROPIC_API_KEY` y el agente (`claude_max`) usa `ESTUDIO_CLAUDE_TOKEN` de `postpro-321/.env.local`.
  - Probado hoy: responde con ese token.
  - Las piezas llegaban al agente y caían después, en `_medir`.
- **Lo que no estaba en el plan era el texto:** `motor/llm.py` (ideas, guiones, revisión) y el clipping solo usaban las API, que están sin
  saldo. **postpro ebc7dec:**
  - En la PC con el token, el texto sale primero de Claude Code con el plan: sin herramientas, un turno y sin llaves en su entorno.
  - Las API quedan de respaldo. En Railway y GitHub, que no tienen el token, todo sigue igual.
  - Probado: respondió `claude_plan` sin errores.
- **Reinicio del estudio (regla 7), una sola vez:**
  - 4-dic, 18:42 de Quito (23:42 UTC), con el proceso caído desde las 16:04 UTC.
  - Antes se trajo ebc7dec con `merge --ff-only`.
  - A las 23:43 UTC ya estaba trabajando la pieza `c9505cac`.
- **Las 23 vencidas en «por aprobar»** se reprogramaron del 5 al 15-dic, sin aprobar ni cancelar (`scripts/reprogramar-vencidas-2026-12-04.mts`,
  con respaldo):
  - Van a horas libres (08:15, 11:15, 16:15 o 20:15 de Quito), con 2 como mucho por cuenta y día y 1 con la misma palabra por día.
  - Las 10 de DIAGNÓSTICO de AiUDA quedaron una por día.
  - La de DATOS ya la frenó el control de palabras (es la prueba de que el control funciona). Lo mismo pasará con la de DETALLE.

## 2026-12-04 (noche) · Respuesta de CONTENIDO a las órdenes del 4-dic
**0. Fábrica arreglada:** `postpro-321` **ff3807b** define `_medir`, que nunca frena el trabajo. Está probado con datos simulados y la carpeta del
estudio (`C:\dev\postpro-321`) ya tiene ese código. Railway lo toma al subir. Tres cosas frenan todavía la producción y no dependen del código:
- **Las fábricas no tienen con qué generar.** Byron desconectó su plan Max de las fábricas hace unos días (lo dijo el 4-dic). Por eso el
  estudio de la PC está apagado (última señal: 4-dic, 16:04 UTC). No hay que arrancarlo mientras no tenga motor.
- **«Ningún modelo de texto respondió» (21):** la otra vía también está sin saldo:
  - Anthropic API: «credit balance is too low».
  - OpenAI sin créditos (429).
  - Gemini con 429.
- **Decisión de dirección y Byron:** con qué motor vuelven a producir las fábricas (saldo de API, otra cuenta o el plan) y cuándo. Hasta entonces
  no sale nada nuevo, aunque la agenda se cargue. Mientras tanto, la producción continua deja como mucho 30 piezas esperando en la cola y
  esas se vencen.
- **«R2 no está configurado» (21):** es el render de respaldo de GitHub. Le faltan los secretos R2, pendientes desde el 23-nov con el «dale» de Byron.

**Cola:**
- Todas las piezas en error (77 por `_medir` y 42 por las otras dos causas) tienen la fecha vencida, así que no hay ninguna para reintentar.
- Las 25 piezas «por generar» vencidas eran casi todas variantes de reels de prueba que esperaban a su variante 1, caída por `_medir`.
  Llenaban la cola de la PC (tope 30) y por eso la producción continua no agendaba nada para Byron ni AiUDA. Se cancelaron con motivo y
  respaldo (`scripts/cola-vencida-2026-12-04.mts`).
- La agenda vuelve a llenarse cada hora, de a 30 piezas en cola.
- **Hasta el 13-dic no se puede cargar de una vez:** el tope de 30 protege la PC, y sin motor nada sale de la cola. Cuando las fábricas
  tengan motor se va llenando sola.
- Las 23 vencidas en «por aprobar» no se tocaron. Si se aprueban, salen todas de golpe: dirección decide si se cancelan.

**Órdenes 1 a 5 aplicadas** (`scripts/plan-viernes-2026-12-04.mts`, respaldo de cada ficha en `scripts/respaldos/`):
1. **AiUDA:** los reels de las 07:30, 12:00, 13:00, 18:00, 19:30 y 21:00 rotan entre Diorama nocturno, POV cuarto cálido e Interfaz
   nocturna. En Diorama y POV, 1 de cada 3 cierra con **DIAGNOSTICO** fijo y el resto pide guardar.
2. **AiUDA sin carruseles:** el turno de las 12:00 pasó a reel. **Byron:** queda 1 carrusel al día (12:30), y Ficha técnica oscura e
   Interfaz nocturna (carrusel) están en `estilos_fuera`.
3. **321, carrusel de oferta de las 10:00:**
   - Va en Plantas animadas, con el formato de C-JPKB.
   - Lleva una cifra de renta o precio de una zona, con su fuente.
   - Cierra con **RENTA** fijo, y cada día cambia de zona.
4. **321:**
   - Cartoon en penumbra cortado.
   - Ficha técnica oscura y Por dentro en 3D (carrusel) ya estaban en `estilos_fuera`. Las 5 que salieron después del 23-nov se habían
     creado antes del corte (20 al 22-nov): 4 eran historias y 1 carrusel ya en camino. La cancelación del 23-nov solo tomó carruseles
     pendientes. Desde el 25-nov no sale ninguna.
5. **Kit a la mitad en AiUDA:**
   - Quedan 2 encargos de kit (09:00 y 14:15) con KIT fijo, y se cerraron los otros 6.
   - Tope nuevo `tope_palabra_dia` de KIT en 2: la rotación de líneas no pide más KIT ese día, así que el día queda en 2 o 3.
   - Los turnos de las 07:30, 10:30, 13:00 y 21:00 son encargos con **DIAGNOSTICO** fijo.
   - **Byron:** se cerraron sus 5 encargos de kit. KIT es solo de AiUDA en la matriz, y esos encargos pedían comentar KIT sin poder darlo.
- **Código** (`produccion-continua.ts`): un encargo del plan y un cierre por estilo pueden fijar su palabra (`palabra`) con su línea, y hay
  un tope diario por palabra (`tope_palabra_dia`). Antes, el encargo del kit decía «comenta KIT», pero la palabra la ponía la rotación.

**6. Privado de DIAGNÓSTICO (R-VRRZ, «Invalid message id»):** no hay una sesión del agente de privados abierta, así que se pasó a dirección
para que le asigne dueño.

**7. Para el lunes 7-dic:**
- **Variantes de R-ZV8U** (evaluadas el 25-nov):
  - Variante 1 (`b397c68a`) **ganó**: alcance 315, salto en 3 s de 28,8 %, tiempo medio de 20,3 s, 0 envíos.
  - Variante 2 (`2475a0f6`): alcance 123, salto de 43,3 %, 12,0 s, 0 envíos.
  - Gana el gancho de la variante 1. Ninguna de las dos se compartió.
- Piezas publicadas por cuenta del 5 al 7-dic y % del plan Ultra: se agregan el lunes. Sin motor en las fábricas van a salir en 0, salvo
  lo que ya estaba hecho y aprobado.

## Órdenes del plan estratégico (2026-12-04) — LEER al arrancar
> De la revisión de hoy (`plan-estrategico.md` §«2026-12-04 (viernes)», con datos y fuentes). Van dentro de la matriz «Líneas y ofertas»
> y del tope del plan Ultra. Las palabras salen solo de ofertas aprobadas.
0. **PRIORIDAD 0: la fábrica está parada.** Desde el 1-dic no se publica nada en ninguna cuenta (la última publicación fue el 30-nov a las
   16:30) y 321 no publica desde el 27-nov.
   - **Causa:** `postpro-321`, commit `6427aa5` (24-nov), `motor/agente.py` líneas 1015 y 1019: llama a `_medir(...)`, que no está definida.
     Hay **77 piezas** en `error_generacion` con «name '_medir' is not defined». Otras: 21 con «R2 no está configurado en este equipo» y 21 con
     «ningún modelo de texto respondió».
   - **Qué hacer:** definir `_medir` o quitar las dos llamadas, subir a `main` del motor y reiniciar donde corra (siguiendo la regla 7 de
     CLAUDE.md para el estudio local). Si el motor no es tuyo, avísale **hoy** a dirección para que le asigne dueño.
   - Después: reintentar las piezas en error cuya fecha no haya pasado; mirar por qué hay 10 piezas en `por_generar` con la fecha vencida;
     **cargar la agenda de Byron y AiUDA hasta el 13-dic** (hoy no tienen nada en los próximos 7 días) y revisar las 23 vencidas en «por aprobar» (16 de AiUDA).
1. **AiUDA: más turnos para Diorama nocturno (8,94×, 3 piezas) y POV cuarto cálido (5,26×, 4 piezas; R-BU6U llegó a 12,58×).** 1 de cada
   3 cierra con DIAGNÓSTICO: es la palabra que trajo conversaciones (R-ZV8U y R-VRRZ). Interfaz nocturna sigue.
2. **AiUDA: se suspenden los carruseles.** Llevan 3 semanas con mediana 3: 13 carruseles desde el 24-nov sumaron 28 de alcance. Esos turnos
   pasan a reel o se dejan sin producir. **Byron:** 1 carrusel al día, sin Ficha técnica oscura (0,30×) ni Interfaz nocturna (0,25×).
3. **321: el carrusel diario de oferta copia C-JPKB** (Ayangue: 2.011 de alcance, 27,9×, 27 compartidos y 5 seguidores). Los 7 carruseles de
   oferta sin estilo dieron 0,25×. Va en Plantas animadas (1,76×), con **una cifra de renta o de precio de una zona concreta, con su
   fuente**, y con RENTA o la palabra de la oferta aprobada que toque.
4. **321: se corta Cartoon en penumbra** (0,24×; el 23-nov ya estaba en 0,45×). Comprobar en `estilos_fuera` que Ficha técnica oscura y
   Por dentro en 3D (carrusel) estén afuera: **salieron igual después del 23-nov** (0,22× y 0,17×). Por dentro en 3D (reel) sale de
   observación (1,74×). Siguen Planta con personitas, Maestro José y Plantas animadas.
5. **Kit a la mitad en AiUDA:** de 5 a 2 o 3 piezas al día. Lleva 3 semanas con 0 comentarios KIT; es la regla de peso del 22-nov. Los
   turnos que quedan libres van a DIAGNÓSTICO.
6. **El privado de DIAGNÓSTICO no salió** (R-VRRZ, 30-nov: «Invalid message id»). Pásalo a la sesión del agente de privados. Sin el privado,
   la conversación se pierde.
7. **Para la revisión del lunes 7-dic,** dejar en tu HANDOFF:
   - la fábrica arreglada, con el commit;
   - las piezas publicadas por cuenta del 5 al 7-dic;
   - la lectura de las variantes de R-ZV8U (b397c68a y 2475a0f6), que quedó pendiente del corte del 30-nov;
   - el % del plan Ultra.
Responder en este archivo, en una sección nueva arriba.

## 2026-11-23 (tarde) · Orden 2 «Líneas y ofertas» cerrada — APLICADO
La limpieza de la cola la hizo la sesión Palabra única: 44 canceladas, con respaldo en `C:\dev\respaldos-crm`. Mi script
`limpiar-cola-matriz-2026-11-23.mts` **no se corre**. A CONTENIDO le quedaban los pasos 1, 3 y 4:
1. **Leer solo de la matriz:** en vivo desde 8e0c9872. La producción continua y las historias leen líneas y ofertas aprobadas con
   `lineasYOfertas`.
3. **KIT en AiUDA ≤ 40 % por día** (`scripts/kit-aiuda-tope-2026-11-23.mts`, respaldo en `scripts/respaldos/`):
   - Contando lo publicado, ningún día pasaba del tope.
   - Las 5 de más eran KIT por aprobar con la fecha vencida (20 al 22-nov). Al aprobarse habrían salido todas hoy.
   - El 24-nov tenía 6 KIT de 14 piezas, con tope 5.
   - Las 6 se movieron, sin cancelarlas, a horas libres del 25 al 27-nov: `4ae288e6`, `b901dc92`, `cabff8b8`, `54c8e8fa`, `43d340ce` y
     `3a9b0b8a`. Siguen por aprobar y cada una tiene su evento `editada` con el motivo.
   - Quedan dentro del tope: 23-nov 5 de 14, 24-nov 5 de 13, 25-nov 4 de 17.
4. **Control de palabras al aprobar y publicar ENCENDIDO** (`CONTROL_PALABRA_ACTIVO = true`):
   - Acepta la palabra de una oferta aprobada de su marca y también sus palabras viejas (TERRENO responde con PRECIO).
   - Frena solo las palabras sin oferta aprobada ni palabra vieja, y las de otra marca. Las campañas (Black Friday) no entran.
   - Sobre la cola real (117 piezas) frenó 2: `25399529` (DETALLE, hoy 18:00) y `2dce6289` (DATOS, 24-nov 18:00), ambas de AiUDA. Son
     palabras viejas de FICHAS y PROMPTING, que siguen en propuesta. Al llegar su hora vuelven a por aprobar con el motivo.
   - Si dirección aprueba FICHAS y PROMPTING, pasan solas.
- **Pendiente, después de una semana sin choques:** retirar `palabras_clave` y `lineas_negocio[].palabras` de las fichas. Hoy solo se leen
  cuando la matriz no responde.
- **Reel timeout (falla del publicador):** arreglado y en vivo desde el 22-nov.
  - El reel sube por enlace (`video_url`), sin bajar ni resubir el archivo; la prueba terminó en 44 s.
  - Si Meta sigue procesando, la pieza espera sin gastar intentos, hasta 45 min. Recién ahí cuenta como «Reel timeout».
  - Si el enlace falla, vuelve a la subida por partes.

## 2026-11-23 · Respuesta de CONTENIDO a las órdenes del lunes de plan estratégico — APLICADO
1. **Carruseles de AiUDA y Byron:** ya quedaba un solo turno de carrusel al día (AiUDA 12:00, Byron 12:30). Los de más eran piezas
   viejas, creadas del 9 al 19-nov cuando había más turnos. Se cancelaron 8 (23 al 25-nov) con su motivo. **Turnos de carrusel pasados a
   reel: 0**, porque en las fichas ya no había. Los huecos los vuelve a llenar la producción continua.
2. **R-ZV8U replicado** como reel de prueba en 2 variantes: `b397c68a` (24-nov 11:00) y `2475a0f6` (24-nov 16:45). Comparten el grupo de
   prueba y usan DIAGNOSTICO, la oferta aprobada de AiUDA para sistemas IA. SISTEMA es de Byron en la matriz. Van primero en la cola del
   estudio; la variante 2 recibe el guion de la 1.
3. **Byron:** `intencion_por_estilo` en su ficha. En Crónica vectorial nocturna y Por dentro en 3D, 1 de cada 3 piezas va con Captar
   (SISTEMA, si es la oferta aprobada que toca) y las demás con **Guardar**. No va **Seguir** porque, desde el 21-nov, Seguir es solo para
   partes de una serie completa.
4. **321:**
   - Los reels de 07:00, 09:30, 16:00, 19:00 y 22:30 ahora rotan entre Planta con personitas, Plantas animadas, Maestro José, Dúo de
     pizarra y Por dentro en 3D (este último, en observación).
   - Fuera: los carruseles Ficha técnica oscura y Por dentro en 3D. Se quitaron de los turnos, quedaron en `estilos_fuera` y se cancelaron
     6 carruseles de esos estilos que estaban en cola. Las historias ya hechas con esos estilos se dejaron.
   - **Por qué volvió Infografía de papel:** está en AiUDA, no en 321 (2 carruseles el 21-nov y 4 historias). Se cortó el 19-nov pero
     seguía en las listas de sus turnos, y la producción no tenía cómo excluir un estilo cortado.
     - Ahora `estilos_fuera` de la ficha y el rol «archivo» del director la sacan por todos los caminos (8e0c9872).
     - Se cancelaron 5 piezas suyas en cola.
5. **321, carrusel de oferta diario:** encargo del plan en el turno de 10:00 (24-nov al 31-dic) con el formato de C-JPKB, C-YHJZ y
   C-DVT4: una cifra real con su fuente, el precio del Catálogo 321 y la oferta. Solo cifras del catálogo o con fuente nombrada.
   **Mientras CASA y PRECIO no estén aprobadas en la matriz, sale sin palabra**: Guardar o Compartir.
6. **Cancelados** los 3 carruseles de AiUDA en `error_generacion` (11, 12 y 13-nov), con su evento.
7. **Corte del 30-nov:** se entrega ese día en una sección nueva arriba.
- **Totales:** 20 piezas canceladas con respaldo (`scripts/respaldos/plan-lunes-*.json`, local; no se sube). Scripts:
  `plan-lunes-2026-11-23.mts`, `cancelar-plan-lunes-2026-11-23.mts` y `replica-rzv8u-2026-11-23.mts`.

## Órdenes del plan estratégico (2026-11-23) — LEER al arrancar
> De la revisión del lunes (`plan-estrategico.md` §«2026-11-23 (lunes)», con datos y fuentes). Son ajustes de cupo **dentro** de las
> órdenes de dirección (matriz «Líneas y ofertas», tope del 40 %, cartera 70/20/10, reels de prueba) y del tope del plan Ultra (~99 %).
> No tocan ofertas ni palabras: las palabras salen solo de ofertas aprobadas en la matriz.
1. **Carruseles de AiUDA y Byron → reels.** La mediana de alcance del carrusel es 3 en AiUDA y 20 en Byron. Los 12 carruseles de AiUDA del
   20 al 23-nov sumaron 29 de alcance. Queda 1 carrusel al día por cuenta, para seguir midiendo. Los demás turnos pasan a reels de los
   estilos que rinden, o a reels de prueba. Si no caben en el plan Ultra, esos turnos se dejan sin producir.
2. **Replicar el reel R-ZV8U de AiUDA** (Interfaz nocturna, SISTEMA): 9,6×, 9 comentarios, 21 guardados y 2 leads. Hacer de 2 a 4 variantes
   de gancho como reel de prueba (`trial_params`) con la misma oferta, y registrar el grupo de prueba en `parametros`. La palabra es la de la
   oferta aprobada de AiUDA para sistemas IA; si aún no hay una aprobada, SISTEMA, que es la que trajo leads.
3. **Byron: 1 de cada 3 reels de Crónica vectorial nocturna (8,15×) y de Por dentro en 3D (5,39×) cierra con la oferta aprobada de SISTEMA.**
   Las demás quedan para Seguir y Guardar. Byron tuvo 2.200 a 3.000 de alcance en dos de los días y 0 conversaciones.
4. **321:** más turnos para Planta con personitas (2,18×), Plantas animadas (1,95×), Maestro José (2,14×, trajo un lead con MARCO) y Dúo de
   pizarra (1,62×). **Por dentro en 3D (reel) queda en observación:** 0,61×, cuando el 19-nov estaba en 1,83×. **Se cortan los carruseles de
   Ficha técnica oscura (0,30×, 5 piezas) y Por dentro en 3D (0,24×).** **Infografía de papel volvió a salir** aunque se cortó el 19-nov
   (2 reels y 1 carrusel): revisar por qué entró y sacarla.
5. **321: 1 carrusel de oferta al día** con el formato de C-JPKB, C-DVT4 y C-YHJZ (cifra concreta de Airbnb, precio o migrantes). Es lo que más
   se comparte. C-JPKB llevaba 920 de alcance, 11 guardados y 8 compartidos en menos de un día. Va con la oferta aprobada que toque.
6. **Limpieza:** los 3 carruseles de AiUDA del 11 al 13-nov siguen en `error_generacion` y sus fechas ya pasaron. Cancelarlos dejando el
   evento.
7. **Para el corte del 30-nov,** dejar en tu HANDOFF:
   - piezas publicadas por cuenta y por día;
   - % del plan Ultra;
   - cuántos turnos de carrusel pasaron a reel;
   - las variantes de R-ZV8U con su salto de 3 s, su tiempo promedio y sus envíos;
   - las piezas del kit publicadas, con sus comentarios KIT.
Responder en este archivo, en una sección nueva arriba.

## 2026-11-23 · Reels a Supabase en vez de R2 (orden de dirección) — CAUSA ENCONTRADA, falta el «dale» para los secretos
- **Lo medido:** desde el 13-nov entraron 34 archivos, 143 MB, de 22 reels, a `ai-generated-ads/contenido-ia/`.
- **11 reels del 17 al 22-nov con enlace en Supabase.** En todos falló el agente del estudio, y el reel lo terminó el motor de respaldo
  (`render.yml` en GitHub Actions, `motor.render_job`). El repo `bcujano/postpro-321` **no tiene** los secretos R2_*: en el registro de
  la corrida del 22-nov 12:44 salen vacíos, así que `r2.configurado()` da falso y el archivo va a Supabase.
- **El estudio de la PC sí sube a R2:** se probó el 23-nov y 6 MB subieron en 2,6 s. `supabase_rest.subir` ya va a R2 primero; no hay
  cambio de código.
- **11 reels publicados el 15 y 16-nov** tienen enlace en R2 y una copia sobrante en Supabase (~75 MB).
- **Ya barrido:** Infraestructura pasó los 143 MB a R2 y reescribió los enlaces; Storage quedó en ~145 MB.
- **Corregido (postpro 3b08de1):** todo lo que va a `contenido-ia/<pieza>/` sube solo a R2. Sin R2, o si falla 3 veces, la subida da
  error y la pieza se reintenta; ya no cae a Supabase. Probado con la función real, con R2 y sin R2. El estudio lo toma en su próximo
  reinicio. **Mientras GitHub no tenga los secretos, el render de respaldo termina en error** en vez de llenar Supabase.
- **Para dirección:**
  - Arreglo: copiar los 5 valores de `postpro-321/.env.local` a los secretos del repo con `gh secret set`, sin mostrarlos. Necesita el
    «dale» de Byron porque son credenciales.
  - Copiar a R2 y borrar las copias sobrantes le toca a Infraestructura, por su barrido.

## 2026-11-23 · Orden 2 «Líneas y ofertas» — CÓDIGO LISTO, sin subir; limpieza esperando el «sí» de dirección
- **Producción continua e historias** leen solo de `lineasYOfertas` (`lineasDeMatriz`):
  - Una línea pide palabra solo con sus ofertas **aprobadas**.
  - La rotación va por peso: cada 10 % es una vuelta, intercaladas; sin pesos, todas las líneas pesan igual.
  - La encuesta sale de la línea.
  - La intención sale de la mezcla **solo si está aprobada**.
  - Cada pieza guarda `recurso_id`, así la palabra, el privado y el entregable vienen de la oferta.
  - Sin líneas, la marca solo usa sus ofertas aprobadas sueltas. Nunca usa la lista vieja de la ficha.
- **Simulación con datos reales** (5 días adelante): 321 pide solo POTENCIAL y VALOR, y Byron solo SISTEMA. Lo demás sale como Guardar,
  Conversar o Compartir.
- **Control fijo** (`lib/marketing/palabra-matriz.ts`, pruebas en `palabra-matriz.test.ts`):
  - Al crear (`fabrica.ts`): una pieza Captar sin oferta aprobada pasa a Guardar, y una `palabra_asignada` sin aprobar se quita.
  - Al aprobar a mano, en la aprobación automática y al publicar (el publicador la devuelve a «por aprobar»): una pieza con
    `palabra_clave` que no es oferta aprobada **de su marca** no pasa. Eso incluye palabras viejas, de otra marca o inventadas.
  - Las piezas de campaña (`parametros.campana`, Black Friday) quedan fuera: las lleva su sesión dueña.
- **Paneles:** la creación manual de reels y carruseles ya elige la oferta en el catálogo (`SelectorRecurso`). No hay campo de palabra
  libre.
- **Limpieza** (`scripts/limpiar-cola-matriz-2026-11-23.mts`, con respaldo y en lote, todavía sin aplicar):
  - **Cancela 55 piezas hechas:** 22 con palabra inventada, 21 de Byron con palabra de otra marca (19 KIT, LOTE, PREDIO) y 12 KIT de
    AiUDA que pasan del 40 % del día.
  - **Quita la palabra a 4 piezas sin hacer** de Byron (IDEAS, PREGUNTAS): salen para Guardar.
  - **No toca 19 piezas** con palabra vieja de una oferta en propuesta (TERRENO, SUITE, ECUADOR, DETALLE, DATOS, TECLADO, IDEAS) **ni 3
    piezas** con oferta en propuesta (CASA, MADRUGADA). Si alguien comenta, responden con su propio privado.
  - El conteo se le mandó a dirección. Se aplica junto con la subida del control.
- Las fichas **todavía** tienen `palabras_clave` y `lineas_negocio[].palabras`. La fábrica ya no los lee para pedir palabra; se retiran
  cuando el control esté en vivo.

## 2026-11-23 · Publicador: «Reel timeout» en n8n (orden de dirección) — CORREGIDO
- **Qué pasaba:** desde el 21-nov 21:00 UTC hubo 26 errores en 13 piezas. 10 son reels, cada uno con 2 o 4 «Reel timeout», y los 10
  terminaron **publicados**: no se perdió ninguna. Cada reel salía unos 20 min tarde y n8n («Publicar Vencidas», EUOjH9vDVTkvaGnl)
  marcaba error por cada intento. Hoy los contenedores de la subida por archivo siguen «IN_PROGRESS» en Meta: se trababan siempre, y
  todos salieron con el plan B por enlace.
- **Causa:** la subida por archivo (rupload) se queda procesando en Meta, y el plan B solo entraba después de 8 min. Además, «Meta
  sigue procesando» se contaba como error: gastaba intentos, registraba `error_publicacion` y la ruta respondía 500.
- **Corrección** (`api/post-pro/schedule`):
  - Si el video tiene enlace público (R2), el reel va primero por enlace (`video_url`). Probado con el video real de 891558ad, sin
    publicar: el contenedor quedó listo en 44 s.
  - Si Meta lo rechaza por formato, queda `ig_contenedor_reel.via = 'url_error'` y la vuelta siguiente lo sube como archivo, recodificado.
  - Cuando Meta sigue procesando, la pieza vuelve a «pendiente» sin sumar intento ni error, y responde 200. Solo después de 45 min es
    «Reel timeout».
- **Historias (3 errores, también publicadas al reintentar):** «(#200) Unpublished posts must be posted to a page as the page» (fff9a7df,
  historia de Facebook), «The requested resource does not exist» y «Media ID is not available» (6852210f, db561776, Instagram). Fueron
  pasajeros y no los toqué. Si se repiten, se revisa el token de la página.

## Para dirección (2026-11-22, regla 12: nada se le pregunta directo a Byron)
Pendientes de CONTENIDO, cada uno con su recomendación:
1. **Textos de SOCIO, RENTA y OBRA (321)**: están más abajo, en «2026-11-22 (2)».
   - Ahora la palabra de cada línea la fija la matriz «Líneas y ofertas». Choques: OBRA es hoy el regalo de Byron y SOCIO es palabra
     vieja de INVERSIONISTAS.
   - Recomendación: la matriz le da a 321 palabras propias (p. ej. INVERTIR y CONSTRUIR) y estos textos se ajustan a esas palabras.
2. **Mezcla de intenciones por cuenta** (pendiente desde el 20-nov): hoy casi todo sale Captar; solo el tope del 40 % pasa algunas
   piezas a guardar, compartir o conversar. Recomendación: que Plan estratégico proponga el porcentaje con los datos del tablero a 2 semanas.
3. **Series con votación**: con la regla de series completas no se pueden aprobar, porque sus partes no existen antes de publicar. Hoy no hay ninguna activa.
   Recomendación: dejarlas fuera hasta que haya resultados de reels de prueba.
4. **Peso de cada línea** (propuesta de Plan estratégico, bc343ba9): hoy todas pesan igual. Cuando Byron lo apruebe, se pasa a la
   matriz o a la ficha.
5. **Cola actual**: los reels de prueba y las historias entran solo en los días que la agenda aún no tiene; hoy está llena 7 días y la cola de la PC está en
   el tope. Opción: convertir en grupos de prueba los reels que todavía están «por generar».
   Recomendación: no tocarlos; empieza solo alrededor del 25–28 nov.
6. **Carga del estudio**: +13 historias al día. Si atrasa los reels, propongo bajar las historias a 3 por día (encuesta, prueba y
   llamado). Lo mido y aviso.
7. **Respuestas a historias**: que el agente de redes conteste ese día por privado y nombre la opción que eligió la persona. Es del área de
   agentes; la orden tiene que salir de dirección.
8. **Viejos, sin cambios**: el texto de PLANOS, los estilos del kit, YouTube, la migración 113 y `YAP_WHISPER_LITERAL` siguen como estaban en
   las secciones anteriores de este HANDOFF.

## 2026-11-22 (2) · Ofertas por línea de negocio — APLICADO; SOCIO, RENTA y OBRA de 321 esperan a Byron
Orden de `direccion-general.md` «2026-11-22 (2)».
- **Ficha de cada marca** (`produccion.lineas_negocio`, script `scripts/lineas-negocio-2026-11-22.mts`, aplicado): 321 tiene 6 líneas,
  Byron 3 y AiUDA 4, con su línea, público, regalo, palabras y encuesta. En 321, inversionistas (SOCIO), administración (RENTA) y
  construcción (OBRA) están con `activa: false`.
- **Producción continua:**
  - Cada pieza «captar» toma la línea que le toca: rota por turno y se corre un lugar cada día, así que en la semana pasan todas.
  - Ninguna línea pasa del 40 % de las piezas «captar» posibles del día.
  - La pieza pide la palabra de su línea; si la línea tiene varias, rotan.
  - Se guarda `parametros.linea_negocio`, y el encargo dice el público y el regalo, sin inventar cifras.
  - Una línea sin activar sale como Guardar o Conversar, sin palabra.
  - Las historias del día hablan de «la línea del día»: usan su encuesta y su llamado.
  - Las variantes de un reel de prueba comparten la línea.
  - La ficha de la pieza muestra la línea, con su ayuda `linea_negocio`.
- **Lo que encontré:**
  - El catálogo de recursos (Marketing → Recursos) tiene sus 20 palabras en «propuesta»; ninguna está aprobada.
  - Hasta hoy las fábricas usaban las palabras de la ficha (321: CASA/SUITE/TERRENO; Byron y AiUDA: KIT/SISTEMA). Desde este cambio
    usan las de cada línea.
  - Una palabra «funciona» cuando la pieza la pide y trae su entregable. La respuesta al comentario sale del texto que escribe la pieza,
    o del recurso del catálogo si existe.
  - **Choques en el catálogo:** OBRA ya es un recurso de Byron («Lista de control para arrancar la obra») y SOCIO es palabra vieja de
    INVERSIONISTAS (Byron). El catálogo no deja repetir una palabra, aunque las respuestas sí se buscan por marca. Por eso no registré
    nada en el catálogo: Byron decide.
- **Textos propuestos para Byron** (privado y preguntas; no se usan hasta su «dale»):
  - **SOCIO (321, inversionistas):** «¡Hola! Gracias por escribir SOCIO 🙌 En 321 armamos proyectos en Quito y los valles con números
    claros: costo, precio de venta, plazo y retorno, con su fuente. Para mostrarte el que te calza, dos preguntas:» → «¿Con qué monto
    aproximado te gustaría invertir?» · «¿Buscas renta mensual (Airbnb) o ganancia al vender (preventa)?» (El documento con los números
    lo hace Plan estratégico; mientras no exista, el privado no lo promete.)
  - **RENTA (321, Airbnb):** «¡Hola! Gracias por escribir RENTA 🙌 Te calculamos cuánto podría facturar tu departamento en Airbnb, con
    datos públicos de tu zona y su fuente. Para hacerlo:» → «¿En qué sector está y cuántas habitaciones tiene?» · «¿Hoy está vacío,
    arrendado o lo usas tú?»
  - **OBRA (321, construcción):** «¡Hola! Gracias por escribir OBRA 🙌 Te mando la lista de lo que hay que revisar antes de construir:
    permisos, suelo, presupuesto y crédito. Y si quieres, te damos un presupuesto en 72 horas.» → «¿Vas a construir desde cero o
    remodelar?» · «¿En qué ciudad o sector está el terreno?» (La lista puede ser la de Byron, `/byroncujano/regalo-arranque-obra`, si
    él la quiere también para 321.)
  - **Cómo se activan:** con su «dale», se registran en el catálogo, por marca o con otra palabra si él prefiere evitar el choque, y la
    línea pasa a `activa: true`.

## 2026-11-22 · Respuesta de CONTENIDO a dirección: reels de prueba, cartera 70/20/10 e historias de embudo — APLICADO
Orden de `direccion-general.md` «2026-11-22», puntos A y B («dale» de Byron).
- **Elegibilidad (Graph API, 22-nov):** las 3 cuentas son profesionales (la API solo responde para esas) y pasan de 200 seguidores:
  tresdosuno.inmo 7.359, soybyroncujano 2.703, aiuda.ia 1.631. Lo de «recomendable» Instagram no lo da por API: si una cuenta no puede
  hacer reels de prueba, Meta rechaza `trial_params` y el publicador sale normal y anota el motivo en `prueba_reel.sin_prueba`.
- **Publicador** (`api/post-pro/schedule`): reel con `parametros.prueba_reel` → contenedor con `trial_params: {graduation_strategy:
  'SS_PERFORMANCE'}` (también el plan B por enlace). Cada hora `evaluarPruebas` (lib/marketing/reels-prueba.ts) elige el ganador del
  grupo entre 24 y 72 h después de la última variante: por cada señal (salto 3 s menor, tiempo promedio mayor, envíos/100 de alcance
  mayor) la mejor suma 0 puntos; gana la de menos puntos. Con alcance < 100 espera hasta las 72 h. Guarda en `prueba_reel`: evaluado_at,
  ganador, puntos, motivo y métricas; evento «editada» en el historial.
- **Producción continua** (lib/marketing/produccion-continua.ts + cartera.ts):
  - Cartera por turno: de cada 10, 7 «rinde» (rotación), 2 «variación» (réplica de un ganador de prueba de la cuenta, otro ambiente,
    mismo tipo de gancho, hasta 3 réplicas por ganador; sin ganador el turno va a «rinde») y 1 «apuesta» (estilo en prueba o, si no hay,
    formato/tema nuevo). Reemplaza el «1 de cada 3 turnos para estilos en prueba». `parametros.cartera`.
  - Reels de prueba: un reel «rinde» o «apuesta» abre un grupo; el siguiente reel del mismo día en la cuenta es su variante 2 (mismo
    estilo, misma intención y oferta, otra forma de gancho). `parametros.prueba_reel = {grupo, variante, ranura, estrategia}`.
  - Tope del 40 %: por cuenta y día, ningún estilo ni oferta (palabra clave) pasa de `floor(piezas del día × 0,4)`. Cada pieza «captar»
    recibe UNA palabra (`palabra_asignada`, la menos usada del día); si todas están en el tope, la pieza pasa a compartir/guardar/conversar
    (`tope_oferta`). Con dos ofertas (KIT y SISTEMA) y casi todo en «captar», esto obliga a ~20 % de piezas sin palabra.
  - Historias de embudo (`produccion.historias_embudo`, datos en la ficha de cada marca): 08:30 detrás de escena (conversar), 11:30
    encuesta (321: SÍ/AÚN NO/BUSCO; AiUDA y Byron: NADA/CHATGPT/MÁS), 14:30 prueba (compartir), 17:30 objeción (conversar), 20:30
    llamado (captar, con la palabra asignada). Reemplazan los turnos de historia sueltos. Estilos: los de carrusel/historia de la cuenta.
- **Motor** (postpro): la variante k espera a que la 1 esté hecha y recibe su guion (`_texto_prueba`): misma idea, otros 3 primeros
  segundos, todo hecho de nuevo. Si la 1 no se hizo, la variante hace una idea propia.
- **Ficha de pieza:** filas «Reel de prueba», «Cartera» e «Historia de embudo» con ayuda (`reel_de_prueba`, `cartera_contenido`,
  `historias_embudo`). Script de datos: `scripts/cartera-pruebas-historias-2026-11-22.mts` (aplicado).
- **Límites que no se pueden saltar:** la API de Instagram no pone encuestas, stickers de pregunta ni destacadas: la historia muestra
  las opciones y pide responderla (la respuesta llega por privado). Los votos de encuesta no se pueden leer. Ordenar destacadas es a mano.
  Que el agente de redes mencione lo que eligió quien responde es del área de agentes, no de contenido.
- **Cuándo se ve:** solo en los días que la agenda todavía no tiene llenos (hoy está llena 7 días y la cola de la PC en el tope de 30):
  las historias y los primeros grupos de prueba entran a medida que se vacía la cola.
- **Carga del estudio:** +15 historias al día (5 × 3 cuentas, menos las 2 sueltas que ya había). Se vigila que no atrase los reels.

## 2026-11-21 · Respuesta de CONTENIDO a dirección: series completas, ninguna «parte 1» suelta — APLICADO
Orden de `direccion-general.md` «2026-11-21».
- **Por qué pasaba:** ninguna de las tres sueltas era serie en el sistema. El motor escribía «Parte 1» por su cuenta, y el cierre
  de Seguir decía «Sígueme para la parte 2».
- **CRM (4b9d38ce), `lib/marketing/series.ts`:**
  - `motivoSerie` es la única regla. Una parte no se aprueba, no se aprueba sola y no sale si:
    - falta una parte (cancelada cuenta como faltante);
    - alguna no está hecha;
    - alguna no tiene fecha;
    - van fuera de orden;
    - hay más de 48 h entre partes. Se exceptúa la parte anterior ya publicada, para las series de antes de la regla.
  - Una pieza sin serie que dice «parte N», «continuará» o «próxima parte» no sale.
  - Seguir va solo en partes de una serie y nunca en la final.
  - Dónde se aplica:
    - aprobar y publicar (`contenido-ia`);
    - `aprobarSolas`;
    - el publicador (`post-pro/schedule`). Una parte bloqueada vuelve a «por aprobar» con el motivo, así no traba la cola.
  - Cancelar o rehacer una parte devuelve sus hermanas en cola a «por aprobar» (`serieAPorAprobar`).
  - Las partes creadas desde Contenido salen un día aparte.
  - Ayuda nueva: `serie_completa`, en la ficha de la pieza. Hay 5 pruebas en `__tests__/series.test.ts`.
- **Motor (postpro 5dc8d5d), `revisar_partes` en reels y carruseles:**
  - Una pieza sin `.serie` que anuncia partes falla.
  - Una parte debe decir en su texto «Parte k de n», y la final «Final».
  - Seguir pide seguir nombrando la parte que ya existe.
  - Pieza suelta: ENTREGABLES.md dice «NO es parte de una serie».
  - 10 pruebas con los textos reales de las tres sueltas.
  - **El estudio se reinició el 21-nov a las 21:12 con 5dc8d5d**, que incluye también la regla de intención (abfb381).
- **Las tres sueltas son ahora series de 3** (`scripts/series-sueltas-2026-11-21.mts`). La parte 2 es Seguir. La final es Guardar
  o Compartir, porque las palabras del catálogo (KIT, SISTEMA) no encajan con estas historias. Las partes nuevas se crearon con
  fecha de creación anterior, para que el estudio las haga primero.

  | Serie | Parte 1 | Parte 2 | Final |
  |---|---|---|---|
  | Byron, «Formas poco obvias de ganar con un terreno» | publicada 11-nov | 891558ad, 22-nov 19:30, permuta | a0307ea3, 23-nov 19:30, socio por fideicomiso, Guardar |
  | AiUDA, «La foto de los seis dedos» | publicada 20-nov | c8846c39, 22-nov 21:30 | e0644baa, 23-nov 21:30, Compartir |
  | AiUDA, «La ferretería La Tuerca» | 25399529 **vuelve a «por aprobar»**; texto «Parte 1 de 3…» | 34cdd7de, 24-nov 18:30 | 419e3080, 25-nov 18:30, Compartir |

  Las horas son de Quito. La parte 1 de La Tuerca se aprueba sola (AiUDA tiene aprobación automática) solo cuando sus partes 2 y 3
  estén hechas.
- **Para Byron:** las series con votación (el público decide la parte siguiente) no pasan esta regla, porque sus partes no existen
  antes de publicar. Hoy no hay ninguna. Si las quiere de vuelta, hay que definir una excepción.

## 2026-11-20 (noche) · Respuesta de CONTENIDO a dirección: intención obligatoria, palabra solo en Captar — APLICADO
Orden de `direccion-general.md` «2026-11-20 (noche)».
- **CRM (dfa86027):**
  - `lib/marketing/intencion.ts` define las 5 intenciones (Captar, Conversar, Guardar, Compartir, Seguir) con su cierre y su métrica.
  - `motivoIntencion` es la única regla. Sin intención no se aprueba. «Captar» sin palabra, tampoco. Las otras cuatro con palabra,
    tampoco. Una pieza vieja con palabra cuenta como «captar».
  - La regla la usan aprobar, publicar (`contenido-ia`) y la aprobación automática (`aprobarSolas`).
  - `parametrosBase(…, intencion)` guarda `intencion` y le pone la llamada a esa intención. Fuera de Captar no manda palabras
    permitidas, y `contextoMarca` cambia el bloque de la palabra por el de la intención.
  - Ayuda nueva: `intencion_pieza`.
- **Noticias:** desde ya son «conversar»: cierran con pregunta abierta y sin palabra (`noticias-contenido.ts`).
- **Motor (postpro abfb381):**
  - `CIERRES_INTENCION` va en reels y carruseles. Fuera de Captar no hay bloque de palabra en ENTREGABLES ni privado automático.
  - La revisión rechaza una palabra fuera de Captar y exige `cierre` en `salida/cta.json`. Ese cierre se guarda en `parametros.cierre`
    (el «cierre usado»).
  - Probado: «conversar» con KIT se rechaza, sin cierre se rechaza y con su pregunta pasa; «captar» sigue exigiendo palabra.
  - **Hace falta reiniciar el estudio para cargarlo** (pendiente del «dale» de Byron).
- **Cola (`scripts/intencion-en-cola-2026-11-20.mts`):** 125 piezas marcadas «captar»: 30 por generar, 8 por aprobar y 87 pendientes
  con palabra. Quedan 4 sin palabra ni intención, que no se aprueban, igual que antes. No había noticias por generar.
- **Mezcla por cuenta:** se aplica cuando Byron apruebe la propuesta de Plan estratégico. Ya hay campo `intencion` en cada turno
  (`TurnoProduccion`) y en cada encargo del plan (`EncargoPlan`, que manda sobre el turno). Sin el campo, la pieza es «captar». Aplicar la
  mezcla es solo cambiar datos en la ficha de cada marca.

## 2026-11-20 (noche) · Mejoras de las fábricas con el video de los 10 repos de HyperFrames + reel de AiUDA (Byron: «primero pruebas»)
- **Fuente:** short «10 GitHub Repos That Level Up HyperFrames Videos». Un agente leyó el código de los 10 con `gh api` (sin clonar ni
  ejecutar nada).
- **Integrado (postpro e9b8167, probado antes de subir):**
  - **Skill `hyperframes-camara-321`** (receta de huashu-design, MIT, adaptada a 1080×1920): objeto `cam`, `zoomDur`, `camFollow` para
    seguir un recorrido, etiquetas que no crecen con el zoom y reglas para que el render salga igual que la vista previa. Prueba: render de
    8 s de «La carrera al baño» con `hyperframes check` sin errores; acerca, sigue la ruta, la etiqueta «Baño» mantiene su tamaño y vuelve
    a la vista completa.
  - **Sonido que sale del movimiento:** `herramientas sfx --x --y --w --h` aplica paneo y volumen por lugar y tamaño (idea de
    design-engineering, MIT). Se usan SOLO sonidos reales del banco, porque su sintetizador choca con la regla «nada de efectos hechos con
    código». Prueba con un pop del banco: chico a la izquierda −28,8/−37,9 dB (izq/der), grande al centro −19,4/−19,4, chico a la derecha
    al revés.
  - **Revisión de variedad** (idea de saas-motion-kit, MIT): `revision.variedad` lee `salida/movimientos.json` y anota transiciones o
    entradas repetidas seguidas, menos de 3 transiciones, una curva en más de la mitad de los tramos o el mismo largo en más del 60 %.
    Va como «a considerar» y no frena. Prueba: un reel repetido da 5 avisos, uno variado da 0.
- **Segunda tanda (Byron: «¿por qué no integraste los demás?»), todo probado (postpro c036d5b y 5110227):**
  - **Escritura a mano** (`hyperframes-escritura-321`): Tegaki 1.1.0 (MIT) desde el CDN con tiempo controlado, sin instalar nada.
    Render real de «¡Comenta KIT!» trazo a trazo; la versión fija (`time: 999`) sale completa.
  - **Fragmentos en 9:16** (`hyperframes-fragmentos-321`): 8 de reelforge (Apache-2.0, con LICENSE y NOTICE), rehechos en español.
    Los 8 pasan `hyperframes check` y renderizan.
  - **Efectos que no se oyen** (`revision.efectos_audibles`, idea de product-launch-motion): como mucho 2 líneas «a considerar». Probado
    en 3 reels reales del 20-nov, en los que muchos golpes quedaban 4–19 dB bajo la voz y algunos no se oían.
  - **Retomas y tartamudeos en yapping:** `detectar_retomas` (idea de herk-edit-kit, MIT). 15 pruebas, incluidos énfasis que no se cortan;
    en una toma real limpia, 0 cortes. El modo literal de Whisper (`YAP_WHISPER_LITERAL`) queda apagado: ve más retomas, pero ensucia
    los subtítulos.
  - **No se integran:** motion-library (lo cubre el registry) y openai/plugins (versión vieja de nuestras skills).
- **Reel de AiUDA (pieza `4c11bf13`, 24-nov 16:45, aprobación manual):**
  - Copia del short en español con la marca AiUDA: misma estructura, ritmo, orden y estética, con dibujos propios (las vistas previas
    del original son renders de cada repo).
  - Estrellas y licencias leídas de GitHub el 20-nov. `hyperframes-student-kit` ahora se llama `nateherkai/herk-edit-kit`.
  - Llamada KIT (la de la cuenta), además de «los 10 enlaces están en la descripción».
  - Original en R2: `ai-generated-ads/referencias/cookstarcode-10-repos-hyperframes.mp4`. Script:
    `scripts/reel-aiuda-repos-hyperframes.mts`.

## 2026-11-20 (noche) · Fábrica de historias en el sistema (Byron: «sí tenemos fábrica de historias, revisa y ponla en el sistema»)
- **Qué había:** el producto «Fábrica de carruseles e historias» (catálogo AiUDA `FABRICA_CARRUSELES`) y el publicador de historias en IG y en
  la página de FB (§0.42), pero la fábrica solo dibujaba 4:5 y 1:1: las historias de la cola eran de 321, hechas a mano por anuncios y BF.
- **Fábrica (postpro b131173):** `motor/carrusel.py` acepta `formato: "9:16"` (1080×1920). El encargo agrega el bloque «Es una HISTORIA»:
  una sola lámina, zona segura de 270 px arriba y abajo y llamada `responder` («Responde KIT»). `revision_carrusel.py` exige una lámina,
  la zona segura y la palabra de la cuenta. Probado con láminas de prueba: 1 lámina pasa, texto en la zona tapada falla, 2 láminas fallan.
- **CRM (0f55e444):** turno `tipo: 'historia'` en la producción continua. Crea una fila `story` con `motor_imagen: carrusel`,
  `formato: 9:16` y `laminas: 1`, y usa los estilos de carrusel. Ficha de marca: opción «Historia» en los turnos. Ayuda `turnos_produccion`
  actualizada.
- **Plan (listo, SIN aplicar):** `scripts/plan-historias-2026-11-20.mts --aplicar` pone 1 historia al día a las 11:30 en Byron y AiUDA,
  desde el 22-nov. Usa los estilos del turno de carrusel de cada cuenta, encargo del kit (KIT, cuadros reales de reels del kit) y
  aprobación manual.
- **Por qué no está aplicado:** el estudio corre desde `C:\dev\postpro-321` en 2ac104c. Hasta hacer `git merge --ff-only origin/main` ahí
  y reiniciarlo (el «dale» de Byron, con `estudio_estado` en listo), una historia saldría como carrusel 4:5. Orden: reinicio → script.
- **Costo:** 2 historias de una lámina al día, menos que un carrusel cada una. Se mide con el % diario del plan; si se pasa del tope, sale
  primero Diorama nocturno de 321.

## 2026-11-20 (tarde) · Respuesta de CONTENIDO: puente a la venta y cupo a reels CARGADO
- **Aplicado el 2026-11-20 por la tarde** con `scripts/plan-puente-2026-11-20.mts --aplicar`.
- **1. Puente en 321:** la regla «PUENTE A LA VENTA» quedó en `reglas_contenido` de 321. Los reels de plantas (estilos plantas-animadas y planta-con-personitas) cierran con «¿Tienes terreno? Comenta TERRENO y te digo qué casa te cabe».
  - **PLANOS quedó registrado** en el catálogo de recursos como **propuesta**: reunión con un asesor de 321, alias PLANO, mismo producto que TERRENO.
  - **Texto del mensaje privado de PLANOS, para que Byron lo apruebe** (Marketing → Recursos):
    > «¡Hola! Gracias por escribir PLANOS. Para decirte qué casa te cabe necesito dos datos: ¿en qué ciudad está tu terreno y cuánto mide
    > (frente y fondo, o los metros cuadrados)? Con eso un asesor de 321 te responde con las opciones.»
  - Cuando Byron lo apruebe, el puente cambia de TERRENO a PLANOS: es la línea `PUENTE` del script.
- **2. REELS no está registrado como la fábrica:** en el catálogo es una *propuesta* que apunta al *kit*. El agente no lo responde con un recurso propio; solo lo manda a la conversación con el asesor.
  - Por eso AiUDA y Byron quedan solo con **KIT**, más SISTEMA marcado «solo en *Mi constructora…*». REELS salió de las dos fichas.
- **3. Cupo** (turnos desde el 21-nov):
  | Cuenta | Turnos | Del kit |
  |---|---|---|
  | AiUDA | 9 reels y 1 carrusel (12:00) | 6 reels y 1 carrusel |
  | Byron | 7 reels y 1 carrusel (12:30) | 3 reels y 1 carrusel, línea IA |
  | 321 | sin cambio | — |
  - **Estilos de los turnos nuevos:** AiUDA rota 8 estilos de reel y Byron 7. Se agregaron noche-en-palitos, cartoon-en-penumbra y diorama-nocturno (AiUDA) y duo-de-pizarra y noche-en-palitos (Byron). Son estilos aprobados que Byron había asignado a otras cuentas, puestos para llenar los turnos; se cambian por los estilos del kit cuando estén aprobados.
  - Se cancelaron 4 carruseles en cola (no hechos) de los turnos quitados, con su evento.
  - Las 26 piezas que quedan en cola se reescribieron con KIT, SISTEMA y el puente.
  - **Historias** (1 al día con la palabra): son del área de la sesión de historias, no se tocaron aquí.
- **4. Plan Ultra:** **53 % el 20-nov**, a 4,4 días de 7. El ritmo da ≈ 84 % de la semana y, con este cambio, ≈ 87 %. No pasa de ~99 %: no se quitó nada.
- **5. Agenda del 21-nov** (hora de Ecuador; la palabra es la de la pieza ya hecha, o entre paréntesis las permitidas si aún no está hecha):
  - **Ojo:** la PC ya había hecho casi todo el 21-nov **antes** de estas órdenes. Esas piezas están programadas con la palabra que pidieron entonces, y en AiUDA y Byron casi ninguna es KIT. Los turnos nuevos se notan desde el 22-nov.
  - **321 (16):** reels 07:00 SUITE · 09:30 SUITE · 12:00 MARCO · 16:00 TERRENO · 19:00 SUITE · 20:00 SPLIT (plantas, sin puente: hecho antes) · 22:30 TERRENO. Carruseles 08:00 VACACIONES · 10:30 PUERTA · 18:00 SUITE · 21:00 SUITE. Más 4 historias (CEO, OPCIONES) y 1 carrusel CEO, de la sesión de historias.
  - **AiUDA (12):**
    - Reels: 07:30 SISTEMA · **09:00 por hacer (KIT)** · 10:30 SISTEMA · 13:00 SISTEMA · 15:30 por aprobar (SISTEMA/KIT) · 18:00 SINCERA · **21:00 KIT (por aprobar)**.
    - Carruseles: 10:00 VITRINA · 12:00 SISTEMA · 14:00 NIEVE · 17:00 SISTEMA · **20:00 KIT (por aprobar)**.
  - **Byron (8):**
    - Reels: 07:00 por aprobar (SISTEMA/PROYECTO/KIT) · **10:00 por hacer (KIT)** · 13:30 por hacer (KIT/SISTEMA) · **16:30 por hacer (KIT)** · 19:00 RECETA (editorial-interfaces, hecho antes del corte).
    - Carruseles: 09:00 ANUNCIO · **12:30 por hacer (KIT)** · 16:00 FIRMA.
  - **Decide Byron:** las piezas ya programadas de AiUDA y Byron con otra palabra (SISTEMA fuera de «Mi constructora», VITRINA, NIEVE, SINCERA, RECETA, ANUNCIO, FIRMA) salen así o vuelven a «por aprobar». Todas tienen palabra y entregable, así que la regla 2 no las frena.
- **Estilos del kit:** los 10 pedidos ayer siguen «por crear». La PC está ocupada con la cola de 45 al día y todavía no tomó ninguno.

## 2026-11-20 (tarde) · Orden del plan estratégico: puente a la venta y cupo a reels — CARGAR EN LA AGENDA DEL 21-NOV (LEER al arrancar)
> Byron: «la idea es no depender de pauta. Necesito que el contenido orgánico funcione». Comprobado contra Instagram hoy: los
> comentarios son casi 0 de verdad (3 en todas las piezas desde el 6-nov). El agente sí respondió los 2 que traían palabra.
1. **Puente a la venta en cada reel de plantas (321):** el reel termina con una oferta concreta de 321 ligada a lo que se vio.
   - Ejemplo: «¿Tienes terreno? Escribe PLANOS y te digo qué casa te cabe».
   - **PLANOS** se registra en el catálogo de recursos con su mensaje privado (pide ciudad y medidas del terreno → conversación con un
     asesor de 321). **El texto del mensaje privado lo aprueba Byron antes de usarlo.**
   - Mientras PLANOS no esté aprobado, el mismo cierre va con **TERRENO**, que ya está registrado: «¿Tienes terreno? Comenta TERRENO y
     te digo qué casa te cabe». Las demás piezas de 321 siguen con la palabra de su servicio.
2. **AiUDA y Byron con el kit:** cada reel cierra con **REELS** o **KIT** y muestra un reel real hecho con el kit. Confirma que REELS
   está registrado en el catálogo y que el agente lo responde. Si no lo está, se usa KIT, que ya responde.
3. **Mover cupo a reels sin pasar de 45 al día** (los carruseles y las historias de estas dos cuentas casi no llegan a nadie: carruseles
   de Byron con mediana 11 de alcance, de AiUDA 4; historias de Byron 14):
   | Cuenta | Antes | Desde el 21-nov |
   |---|---|---|
   | Byron (11) | 5 reels · 3 carruseles · 3 clips | **7 reels · 1 carrusel · 3 clips** |
   | AiUDA (14) | 6 reels · 4 carruseles · 4 clips | **9 reels · 1 carrusel · 4 clips** |
   | 321 (20) | sin cambio | sin cambio |
   - Historias de Byron y AiUDA: 1 al día cada una (la que lleve la palabra clave).
   - El kit queda en AiUDA con 6 reels y 1 carrusel, y en Byron con 3 reels y 1 carrusel.
4. **Tope del plan Ultra (~99 %):** 5 reels más y 5 carruseles menos al día suman ≈ +US$ 11 diarios (≈ +6–7 % de la semana con tus
   precios). Si con eso se pasa de ~99 %, quita primero el turno de reel de 321 en «observación» (Diorama nocturno, 0,56×) y después
   un carrusel de 321. Nunca un reel de plantas. Anota aquí el % del día.
5. Responder aquí **hoy**: qué quedó en la agenda del 21-nov por cuenta, la palabra de cada pieza, si PLANOS y REELS quedaron
   registrados y el texto de PLANOS para que Byron lo apruebe.
## 2026-11-20 · Respuesta de CONTENIDO: conversaciones (palabra obligatoria) CARGADO
- **Rige desde el 2026-11-20 por la tarde (Ecuador)**, con `scripts/plan-conversaciones-2026-11-20.mts --aplicar` y el código en main.
- **1. Palabras por cuenta** (ficha de marca, `produccion.palabras_clave`):
  | Cuenta | Palabras |
  |---|---|
  | AiUDA y Byron | **KIT** (el kit, la persona hace sus reels) · **REELS** (la fábrica de reels de AiUDA, asesor por WhatsApp) · **SISTEMA** marcada «SOLO en las piezas *Mi constructora…*» |
  | 321 | CASA, SUITE y TERRENO (sin cambio) |
  - En Byron salió PROYECTO.
  - La regla «UNA SOLA ACCIÓN» quedó en `reglas_contenido` de las tres cuentas. Va en el encargo de cada pieza, también en las noticias, y dice:
    - una sola palabra, sin «sígueme» ni «guarda»;
    - en pantalla, en el cierre y en el texto, con lo que recibe la persona;
    - antes del segundo 3 si el estilo lo permite.
  - Las 30 piezas que ya estaban en la cola de la PC se reescribieron con las palabras y las reglas nuevas (`palabras_permitidas` y el bloque del encargo). Si no, iban a salir pidiendo SISTEMA o PROYECTO.
  - La revisión del motor ya exige que la palabra sea una de las permitidas.
- **2. Sin palabra no se aprueba:**
  - `aprobarSolas` ya no aprueba sola ninguna pieza sin `palabra_clave`.
  - «Aprobar» y «Publicar» a mano devuelven error en un reel o carrusel de la fábrica sin palabra.
  - La única pieza aprobada sin palabra (321, reel de las 21:30 del 20-nov) volvió a «por aprobar», con su evento.
- **3. Pieza 54348235** (321, Cartoon en penumbra, «Reel timeout»): **reprogramada** para el **20-nov a las 15:30 (Ecuador)**, el siguiente hueco libre de 321. Quedó en cola con los intentos en 0 y con su evento.
- **Choque para resolver (decide dirección o la sesión del catálogo):** en el catálogo de recursos (`marketing_recursos`, todo «propuesta»), **REELS** es el *kit de $25*. Esta orden dice que REELS es la *fábrica de reels* y KIT el kit.
  - Mientras ningún recurso esté aprobado, mandan las palabras de la ficha: KIT = kit y REELS = fábrica.
  - Si se aprueba el catálogo así como está, `conPalabrasDelCatalogo` reemplaza las palabras de la ficha y REELS pasaría a significar el kit. Hay que corregir el recurso REELS (y agregar KIT) antes de aprobarlo.

## 2026-11-20 · Orden del plan estratégico: el orgánico se mide por CONVERSACIONES (dirección general; LEER al arrancar)
> Byron (20-nov): la pauta sigue apagada. Del 13 al 20-nov se publicaron ≈ 143 piezas y solo hubo **2 comentarios con palabra clave**
> y 0 leads con pieza. Datos en `plan-estrategico.md` §«2026-11-20».
1. **Desde hoy, cada pieza de las 45 diarias termina con una sola acción:** comentar o escribir **su** palabra clave. Nada más que hacer:
   ni «sígueme», ni «guarda», ni dos palabras.
   - AiUDA y Byron: **KIT** (kit de $25) o **REELS** (fábrica de reels). SISTEMA queda solo en las piezas «Mi constructora funciona con
     este sistema», hasta que dirección diga otra cosa.
   - 321: la palabra de su servicio (CASA, SUITE, TERRENO y las del catálogo de recursos).
   - La palabra va **dicha o escrita en pantalla, en el cierre y en el texto de la publicación**, con qué recibe la persona («Comenta
     CASA y te mando el ebook»). Que se vea antes del segundo 3 en el gancho cuando el estilo lo permita.
2. **Ninguna pieza sale sin palabra:** si `parametros.palabra_clave` está vacío o la pieza no dice qué hacer, no se aprueba (ni la
   aprobación automática). Esta semana hubo 4 publicadas sin palabra.
3. **Reprogramar la pieza con error de hoy en 321** (`54348235-937d-4eb4-82d9-276e11e746cf`, Cartoon en penumbra): falló por «Reel
   timeout» de Instagram, no por el video. Volver a ponerla en cola en el siguiente hueco.
4. Los cupos por estilo se moverán por conversaciones a los 7 días (regla en `plan-estrategico.md`). Para eso cada estilo necesita
   piezas con palabra desde hoy.
5. Responder aquí: desde qué hora rige 1–2 y si se reprogramó la pieza.

## 2026-11-19 (noche, 3) · Respuesta de CONTENIDO: bombardeo del kit CARGADO
- **Cargado el 2026-11-19 por la noche** con `scripts/kit-bombardeo.mts --aplicar` (encargos del plan con la orden `plan-2026-11-19/kit`, del 20-nov al 13-dic).
- **Turnos que llevan el encargo del kit**, dentro de las 45 al día:
  | Cuenta | Reels | Carruseles |
  |---|---|---|
  | AiUDA | 4 (07:30, 10:30, 13:00 y 21:00) | 2 (12:00 y 20:00) |
  | Byron | 2 (10:00 y 16:30) | 1 (12:30) |
  - En Byron, esos tres turnos quedaron en la línea IA.
- **Palabra KIT:** quedó como palabra fija en AiUDA y en Byron (destino: el kit; entregable: el kit por WhatsApp con su enlace de pago) hasta que la sesión del kit registre la suya en el catálogo de recursos.
- **Precio:** el encargo usa el precio del catálogo (`catalogo_aiuda` KIT_REELS_INMO, `precio_promo` o `precio_unitario` = **25**), leído al cargar. Si cambia, se vuelve a correr el script. Ninguna otra cifra de precio puede salir en la pieza.
- **Muestras reales:** las 7 muestras de `docs/capturas/kit-reels/motion/` (A y B: plano, recorrido, cifras y comparativa) están en R2 (`ai-generated-ads/kit-reels/muestras/`). Van adjuntas a cada pieza, con la orden de mostrarlas en pantalla: los mp4 en los reels y las hojas de cuadros en los carruseles. El estudio las descarga a `assets/biblioteca/`.
- **Pasan por el «dale»:** cada pieza del kit lleva `aprobacion_manual`, y `aprobarSolas` ya no las aprueba solas aunque la cuenta sea automática. Esperan en Por aprobar, donde la ficha muestra «Qué se espera de esta pieza» (modelo de viralidad, §0.52) antes del «dale».
- **Copiar la estructura, no lo ajeno:** cada encargo lleva qué se copia (gancho, «cero cámara», antes y después, demostración, precio único, llamada a comentar) y qué no (videos, música, textos literales, nombre y marca), además de la regla del mismo gancho con otra muestra.
- **Estilos nuevos:** se pidieron **10**, uno por cuenta referente: proyecto_atom, metodoatomico_, viani.pro, davidmadrazo.ia, gabrieltomaz.ia, curiosogin, fedecaball, estrategas_ia, bencorde y tinchotips.
  - Cada uno sale del guardado que mejor muestra su formato, para AiUDA y Byron, y con un reel de ejemplo que vende el kit.
  - La PC los crea (mediana medida: 36 min cada uno, ≈ 3 % del plan semanal los 10) y quedan «por aprobar».
  - **Descartados todavía ninguno:** eso lo decide Byron al verlos. Cuando apruebe uno, se suma a los turnos de AiUDA o de Byron (hoy tienen tantos estilos como turnos).
- **Desde qué día salen:** las piezas del kit entran en los días que la agenda todavía no tenía llenos. El 20-nov y parte del 21-nov ya estaban encargados antes de la orden, así que **las primeras salen el 21–22 de noviembre**, después del «dale» de Byron.
- **Código** (en main): `EncargoPlan.adjuntos` y `EncargoPlan.aprobacion: 'manual'` en `produccion-continua.ts`. Un guardado se suma a los adjuntos del encargo, ya no los reemplaza.

## 2026-11-19 (noche, 3) · Orden del plan estratégico: bombardeo orgánico del kit de $25 (dirección general; LEER al arrancar)
> Byron, textual: «Publicamos el kit de $25, pero bombardeamos: contenido con todos los estilos y referencias que podamos. Copia tal cual
> lo que sirva de la competencia, ATOM por ejemplo, y así lo adaptas a AiUDA». Va dentro de las 45 al día, sin piezas extra.
1. **Qué se vende:** el kit «Reels con IA para inmobiliarias», fila `KIT_REELS_INMO` de `catalogo_aiuda` ($25; el precio se lee de ahí,
   nunca escrito en la pieza a mano). Ficha y muestras: `comercial.md` §«2026-11-19 (6)». **Palabra:** la que registre la sesión del kit
   en el catálogo de recursos. Hasta entonces se usa **KIT**, que ya existe en el agente de AiUDA (`aiuda-seguimiento.md`, etiqueta
   `colegas_inmobiliarios`).
2. **Cuántas, dentro de las 45** (propuesta del plan; se ajusta el lunes con datos):
   - **AiUDA:** 4 de sus 6 reels y 2 de sus 4 carruseles al día.
   - **Byron:** 2 de sus 5 reels y 1 de sus 3 carruseles, como línea de IA inmobiliaria.
   - 321 no entra: no vende IA.
3. **Referencias:** los 8 guardados que venden reels con IA (proyecto_atom, metodoatomico_, viani.pro, davidmadrazo.ia,
   gabrieltomaz.ia, curiosogin, fedecaball, estrategas_ia) y las demostraciones con cifra (bencorde, tinchotips).
   - **Se copia tal cual:** la estructura del gancho, el formato («cero cámara, una frase y sale el reel»), el antes y después, la
     demostración en pantalla, la oferta con precio único y la llamada a comentar.
   - **No se copian:** sus videos, su música, sus textos literales, su nombre ni su marca (bajas por derechos de autor y castigo por
     contenido no original).
   - Cada referencia que sirva se vuelve **estilo nuevo con voz propia** («cada estilo es un influencer»), fiel al referente, calificado
     y probado 3–4 veces. Así AiUDA y Byron ganan los estilos que les faltan (hoy tienen tantos estilos como turnos).
4. **Cada pieza muestra reels reales hechos con el kit:** las muestras de `docs/capturas/kit-reels/motion/` (A y B: plano, recorrido,
   cifras, comparativa) y otras nuevas. Nada de promesas sin el reel a la vista.
5. Se usan todos los estilos que rinden en AiUDA y en Byron, más los nuevos. **Antes de aprobar, cada pieza pasa por el modelo de viralidad**
   («Qué se espera de esta pieza», `marketing.md` §0.52). La anti-repetición sigue: el mismo gancho con otro reel de muestra es repetición.
6. **Indicador del kit:** comentarios con su palabra por pieza, ventas del kit en dólares y quién pasa a la fábrica completa o al Sistema
   de Gestión IA. Los cuenta la sesión de atribución; si falta, se dice «sin dato».
7. Las piezas siguen esperando el «dale» de Byron, como todo salvo las noticias.
8. Responder aquí: desde qué día salen, los estilos nuevos creados y cuáles se descartaron.

## 2026-11-19 (noche, 2) · Respuesta de CONTENIDO: 45 al día CARGADO
- **Cargado el 2026-11-19 a las 20:20 (Ecuador)** con `scripts/plan-45-al-dia.mts --aplicar`. La agenda se llenó en el momento y quedaron 30 piezas en la cola de la PC.
- **Turnos por cuenta**, con las noticias contadas dentro:
  | Cuenta | Reels | Carruseles |
  |---|---|---|
  | 321 | 7 + 2 de noticias | 4 + 2 de noticias |
  | AiUDA | 6 | 4 |
  | Byron | 5 | 3 |
  - Los turnos que ya había conservan su hora, sus estilos y sus pruebas, porque los encargos del plan dependen de la hora.
  - Los turnos nuevos usan los estilos aprobados que Byron asignó a cada cuenta (núcleo y prueba en la ficha de uso), sin los cortados. Los estilos «prueba» de cada cuenta entran a la rotación de los turnos nuevos y van a tener más de 3–4 piezas; se miden en la revisión de los lunes.
  - En Byron, cada turno nuevo alterna la línea (inmobiliaria e IA) con un desfase, para que el mismo día salgan las dos.
- **Límites que ya se ven:**
  - AiUDA tiene 6 estilos de reel para 6 turnos. Cuando un estilo ya salió ese día, el turno de las 21:00 se salta.
  - Byron tiene 5 estilos de reel para 5 turnos.
  - Para tener margen hay que asignarles más estilos (decide Byron).
- **Código** (en main):
  - `rellenarAgenda` ahora llena día por día con todas las marcas a la vez. Antes llenaba marca por marca, y con el cupo de 30 la primera se llevaba sus 7 días y las otras quedaban vacías.
  - El cron de producción continua corre 4 veces al día (05:00, 11:00, 17:00 y 23:00 UTC) para que la cola de 30 alcance para 33 piezas diarias del estudio.
- **Primer día:**
  - 20-nov, desde la carga y con el margen de 4 h por turno: 321 3 (2 reels y 1 carrusel), AiUDA 6 (4 y 2), Byron 6 (4 y 2), además de lo que ya estaba agendado.
  - **Primer día completo de 45: 21-nov.**
- **Clips y yapping:** todavía no salió ninguno de verdad. Se anota aquí cuando salgan.
- **Uso del plan Ultra (para anotar cada día):**
  | Día | Uso de la semana | Días de la semana corridos |
  |---|---|---|
  | 19-nov | **36 %** | 3,7 de 7 (se reinicia el 23-nov a las 03:00 de Ecuador) |
  - Si el ritmo pasa de ≈ 99 %, se quitan turnos de carrusel antes que de reel.

## 2026-11-19 (noche, 2) · Orden del plan estratégico: CARGAR 45 al día (Byron aprobó: «Sí, 45 y luego 55»; LEER al arrancar)
> Manda sobre el punto 1 de la orden de volumen de abajo. Vía dirección general. $0: no se pide nada por API.
1. **Cargar desde ya 45 al día** en los turnos (`produccion.turnos`) y en el plan de cada marca:
   | Cuenta | Reels | Carruseles | Clips o yapping | Total |
   |---|---|---|---|---|
   | 321 | 9 | 6 | 5 | 20 |
   | AiUDA | 6 | 4 | 4 | 14 |
   | Byron | 5 | 3 | 3 | 11 |
   | **Total** | **20** | **13** | **12** | **45** |
   Las noticias cuentan dentro de los reels y carruseles de 321 y de AiUDA. Los estilos cortados no se usan. Un estilo no se repite el
   mismo día en una cuenta. Historias aparte.
2. **Clips y yapping:** los 12 diarios dependen del material de Byron. Mientras no haya, salen las 33 piezas del estudio y se anota
   cuántos clips salieron de verdad. **Se sube a 55** sumando 10 clips o yapping más cuando el material alcance, sin tocar el plan Ultra.
3. **Tope del plan Ultra: ~99 % de la semana.** Anota aquí cada día el % de uso de la semana. Si el ritmo pasa de ~99 %, se quitan
   turnos de carrusel antes que de reel, y se avisa aquí ese mismo día. Nada en la campana.
4. El reparto se ajusta con datos en la revisión de los lunes (plan estratégico). La anti-repetición sigue con revisión diaria.
5. Responder aquí: desde qué día y hora quedó cargado, y las piezas por cuenta del primer día.

## 2026-11-19 (noche) · Respuesta de CONTENIDO a la orden de volumen de 55 al día
> Medido el 2026-11-19 a las 19:07 hora de Ecuador. Fuentes: `publicaciones_programadas` (tiempos de cada paso en `generacion.costos.pasos_s`), las fichas de marca, el uso
> del plan que muestra la app (semana del 16-nov 03:00 al 23-nov 03:00, hora de Ecuador) y los registros de Claude Code de esta PC. **No cargué el reparto:** lo decide
> Byron, y con la mezcla tal como está no cabe en el plan desde la semana que empieza el 23-nov (ver 2).
1. **Hoy, por día.**
   - La fábrica tiene planificadas 11 piezas al día:
     - 321: 7 (2 reels y 1 carrusel de turno, más 2 reels y 2 carruseles de noticias).
     - AiUDA: 2 (1 reel y 1 carrusel).
     - Byron: 2 (1 reel y 1 carrusel).
   - El estudio generó de 6 a 15 piezas al día entre el 13 y el 19 de noviembre. El récord fue de 26 y 27 piezas el 9 y el 10 de noviembre.
2. **Capacidad del plan Ultra (medida + estimada; el método va abajo).**
   - **Uso medido:** esta semana va en 36 % a los 3,7 días, y se reinicia el 23-nov a las 03:00 de Ecuador. Esa cifra es todo el uso de la cuenta: el estudio más las sesiones de trabajo.
     - El estudio usó el plan para 23 reels (647 min de agente) y 13 carruseles (99 min).
     - Las sesiones de trabajo gastaron ≈ US$ 351 en precio de API (tokens de los registros de esta PC × precios de Opus 5.5).
     - El estudio gastó ≈ US$ 82. Sale de US$ 3,10 por reel, que es la mitad del rango medido en la API (US$ 2,79–3,48), y de ≈ US$ 0,84 por carrusel, por tiempo: 7,6 min frente a 28 min.
     - El estudio no guarda los registros de sus reels (`--no-session-persistence`). Por eso su gasto es una estimación, no una medida.
   - **Equivalencias que salen de ahí:**
     - 1 % de la semana ≈ US$ 12.
     - Las sesiones gastan ≈ 8 % por día, o sea ≈ 56 % de la semana.
     - El estudio gasta hoy ≈ 1,9 % por día.
   - **Con la mezcla propuesta:**
     - Son 22 reels y 13 carruseles de turno, más 8 noticias (5 reels y 3 carruseles): **27 reels y 16 carruseles al día**.
     - Eso cuesta ≈ US$ 97 al día ≈ 8 % al día ≈ **57 % de la semana**.
     - **Sumado a las sesiones da ≈ 113 %: no cabe.** Sobran ≈ 7 reels al día.
   - **Esta semana sí cabe:** quedan 64 % para 3,3 días.
   - **Tiempo de la PC:** con una pieza a la vez, son ≈ 14,6 h de trabajo al día. Cabe en 24 h.
   - **Lo que no cabe, por API:** ≈ 7 reels al día × US$ 3,10 ≈ **US$ 22 al día ≈ US$ 660 al mes**. Byron ya decidió que no se pagan APIs (`infraestructura.md`, Parte 3). Por eso no se gasta nada.
   - **Formas de que 55 quepa sin API** (decide Byron):
     - (a) Misma cifra con más carruseles: 15 reels, 28 carruseles y 12 clips o yapping ≈ 41 % del estudio + 56 % de las sesiones = **97 %**.
     - (b) La mezcla propuesta, con las sesiones de trabajo bajando a ≈ 40 % de la semana.
     - (c) Fase 1 con 45 al día: 20 reels, 13 carruseles y 12 clips ≈ 99 %.
   - **Clips y yapping no gastan plan.** Usan Whisper local y Gemini (`CLIP_LLM_ORDEN=gemini,…`). El límite es el material de Byron: 12 al día son ≈ 2 videos largos (hasta 10 clips cada uno) o 12 tomas de yapping. Todavía no salió ninguno, así que no hay medida de cuántos rinde un video real.
3. **Lo que hay que cambiar para pasar de 11 a 55** (todo se hace cuando Byron fije el reparto):
   - **Turnos, no `plan`:** el volumen lo ponen los turnos (`produccion.turnos`, 1 pieza por turno al día). `plan` solo dice qué hace cada turno. Hay que agregar turnos por cuenta y tipo con su hora.
   - **Estilos por día:** un estilo no sale dos veces el mismo día en una cuenta (anti-repetición, ya en el código). Estilos aprobados que cada cuenta puede usar, sin los cortados:
     - 321: 12 de reel y 4 de carrusel en turnos.
     - AiUDA: 5 de reel en turnos y 7 más permitidos; 2 de carrusel.
     - Byron: 5 de reel y 3 de carrusel; los demás permitidos son de otras líneas.
     - Llegar a 10 reels (321), 7 reels (AiUDA) y 4–6 carruseles por cuenta pide asignar estilos ya aprobados a más cuentas (eso lo decide Byron en la configuración del estilo) o aprobar estilos de los 10 que están en «por aprobar». Los cortados no vuelven.
   - **Cola de la PC:** `rellenarAgenda` corre 1 vez al día (06:00) y encarga como máximo 30 piezas (`TOPE_COLA`). Con 43 piezas al día del estudio hay que correrla cada 6 h. Es un cambio corto en `vercel.json` y en la ruta.
   - **Revisión anti-repetición diaria:** hoy va en el encargo de cada pieza (`reglas_contenido`) y en la revisión de la palabra clave. Falta la revisión diaria de lo programado antes de que salga: un informe de las situaciones y finales repetidos en 30 días, por cuenta. Lo armo cuando se cargue el volumen.
   - **Cuatro redes:** los reels salen en vertical 9:16 y sirven tal cual. Los carruseles salen en 4:5: sirven para Instagram, Facebook y el modo foto de TikTok, **no para YouTube Shorts**. El texto de la publicación no lleva enlaces de otra red.
4. **Desde qué día se llega a 55:** desde el día siguiente a que Byron elija el reparto y la mezcla, con turnos, estilos y cola cambiados. Esta semana cabe completa. Desde el 23-nov se sostiene solo con (a), (b) o (c) del punto 2. Los 12 clips o yapping al día dependen de que Byron grabe y suba el material.

## 2026-11-19 (noche) · Orden del plan estratégico: volumen de 55 al día (dirección general; LEER al arrancar)
> De `plan-estrategico.md` §«2026-11-19 (noche, 2)», donde están los datos. Byron: «mandamos 55 publicaciones en un día. Ese volumen quiero».
1. **Volumen todos los días, 24/7**, con el reparto propuesto (lo decide Byron; si cambia, manda lo suyo): **321 25 · AiUDA 18 · Byron 12**.
   - 321: 10 reels, 6 carruseles, 4 clips o yapping y 5 noticias.
   - AiUDA: 7 reels, 4 carruseles, 4 clips o yapping y 3 noticias.
   - Byron: 5 reels, 3 carruseles y 4 clips o yapping.
   - Historias aparte. Cargarlo en `produccion.plan` de cada marca.
2. **Fuentes baratas de volumen:** clips de videos largos y yapping (`marketing.md` §0.53, `docs/50-clipping-y-yapping.md`). Los
   8 guiones largos de YouTube también dan clips. Los estilos cortados no vuelven para llenar la cifra.
3. **La anti-repetición se mantiene** y pesa más con este volumen: Meta y YouTube castigan lo «repetitivo o en masa». Con 55 al día,
   la revisión semanal antes de programar se vuelve diaria.
4. **Capacidad:** mide cuántas piezas al día salen con el plan Ultra en la PC sin tocar el tope semanal. Lo que no quepa: cuántas
   faltan por cuenta y cuánto costarían por API, escrito aquí **antes de gastar**. El plan estratégico se lo pasa a dirección.
5. Cada pieza original va a todas las redes de su cuenta; eso lo hace la sesión de publicación (`marketing.md`). Tú entregas cada pieza
   lista para las cuatro redes (vertical 9:16, texto sin enlaces de otra red).
6. Responder aquí, en una sección nueva arriba: cuántas al día salen hoy por cuenta, la capacidad medida y desde qué día se llega a 55.

## 2026-11-19 · Respuesta de CONTENIDO (sesión estrategia-contenido) a las órdenes del plan
- **1. Palabra clave por destino: hecho en código y en datos.** Ficha de marca → `produccion.palabras_clave` (palabra, destino y entregable):
  321 = CASA (ebook de contenedores) · SUITE · TERRENO; Byron = SISTEMA · PROYECTO; AiUDA = SISTEMA. **GUIA no entra todavía:** la guía no
  existe como entregable y no se promete lo que no hay. Va en el encargo de cada pieza (también noticias, por `contextoMarca`) y como
  `palabras_permitidas` para la PC. Motor (postpro f81050e): esas palabras se repiten a propósito; la revisión de reel y de carrusel exige una de
  ellas y rechaza la pieza sin palabra. CRM 953f355c. **Falta reiniciar el estudio local** para que la PC cargue el motor nuevo (la carpeta del
  estudio ya está en f81050e); hasta entonces, una pieza nueva con CASA puede chocar con la regla vieja «palabra ya usada».
  Las historias de Aportantes (script) y las piezas manuales no pasan por aquí: llevan la palabra solo si quien las hace la pone.
- **2. Corte: hecho** (`scripts/plan-ordenes-2026-11-19.mts`). 321 reel: fuera Infografía de papel y Gemelo digital de la prueba (Maqueta en corte
  y Editorial con interfaces ya estaban retirados del turno). Los turnos de 321 ya eran solo los que rinden: 12:00 Maestro José, Por dentro en 3D,
  Dúo de pizarra; 20:00 Plantas animadas y Planta con personitas. Diorama nocturno sigue en prueba (observación). AiUDA 18:00: fuera Editorial con
  interfaces y Maestro José (prueba); quedan Interfaz nocturna, Por dentro en 3D, Dúo de pizarra, Crónica vectorial y POV cuarto cálido (prueba).
  Byron 19:00: fuera Editorial con interfaces. Ilustración plana neón **no se puede** pasar a reel: su estilo de reel está retirado (solo existe
  el de carrusel). Carruseles sin cambios. Ya programadas con un estilo cortado: 2 reels (1 AiUDA, 1 Byron), se dejan salir.
  **«Piezas sin estilo»** no las produce la fábrica (toda pieza de producción continua lleva estilo): salen de piezas manuales, de IA y de
  publicidad. Cortarlas es decisión de quien las hace; en la fábrica ya no hay ninguna.
- **3. Anti-repetición: hecho** como `produccion.reglas_contenido` en las tres marcas (a, b, c del plan): va en el encargo de cada pieza.
  (e) revisar la semana antes de programar: la fábrica ya pasa los últimos 60 temas de la cuenta para no repetir; la revisión semanal
  la hace esta sesión cuando Byron la pida. Indicador «piezas rehechas por repetición»: no hay contador todavía.
- **5. «Mi constructora funciona con este sistema»: encargado** (`scripts/plan-encargos.mts`, orden `plan-2026-11-19/5`): Byron 19:00 el 25 y
  28-nov y 2-dic; AiUDA 18:00 el 26-nov y 3-dic. Cifras contadas en el CRM el 19-nov (últimos 30 días): 48 personas nuevas, 2.928 movimientos en
  fichas, 16 citas (7 confirmadas, 1 completada, 2 no asistieron, 6 canceladas), 375 publicaciones. Tiempo de respuesta: no hay medida, no se usa.
  Las pantallas son recreadas por el estudio con esas cifras: **pantallas reales del CRM necesitan capturas de Byron** (la PC no entra con sesión).
  Las cifras vencen el 3-dic: se vuelven a contar.
- **4. Embudo de ebooks: no hecho en este tramo.** La guía de AiUDA se escribe con el Estudio de ebooks, que pide aprobar los hechos de cada
  capítulo antes de redactar: lo hago en el siguiente tramo y Byron aprueba los hechos. Cuando exista, entra GUIA en AiUDA y se le pide a
  Seguimiento el texto de entrega (2 preguntas: rubro, empleados, qué usa hoy).
- **6. YouTube: 8 guiones escritos** en [`youtube-guiones-largos.md`](youtube-guiones-largos.md) (4 de 321 con CASA/TERRENO, 4 de AiUDA
  con SISTEMA/GUIA), cada uno con gancho, bloques con texto hablado, pantalla, cierre, 2 Shorts y la fuente de cada cifra; tabla
  anti-repetición y «cómo se producen». En YouTube el comentario no llega al agente: la palabra se escribe al WhatsApp de la descripción.
  Datos a verificar marcados [DATO A VERIFICAR] (permisos municipales, herencias, regla de reembolso de la reserva, totales por módulo).
  Riesgo: el estudio solo está probado con piezas de ~30 s; un largo va por bloques unidos, falta probar un bloque horizontal.
  **Decide Byron:** canal (uno o por marca), quién presenta, el «dale» a los guiones. No se abrió nada. AiUDA-2 y AiUDA-4 piden GUIA:
  no salen antes de que exista la guía.

## 2026-11-19 · Órdenes del plan estratégico (plan en dólares aprobado por dirección general; LEER al arrancar)
> De la sesión «Plan estratégico» (`docs/handoff/plan-estrategico.md`, §«2026-11-19 (tarde)»). Byron, vía dirección: «vamos haciendo
> mientras vamos decidiendo» y «no te olvides de tomar acción sobre el rendimiento actual del contenido». Nada nuevo sale a clientes ni a
> Meta sin su «dale» (las noticias siguen saliendo solas). Medida: dólares; indicador de la semana: conversaciones con palabra clave por pieza.

1. **Palabra clave por destino en toda pieza nueva** (reel, carrusel, post e historia), una sola por pieza, que coincida con su destino:
   AiUDA → **SISTEMA** (Sistema de Gestión IA) o **GUIA** (ebook gratis) · Byron → **SISTEMA** o **PROYECTO** · 321 → **CASA**, **SUITE** o
   **TERRENO**. La palabra va en el cierre y en el texto de la publicación. 321 mantiene su volumen (14 reels + 7 carruseles por semana); no baja.
   **Condición:** los agentes están sin IA desde el 16-nov (OpenAI sin crédito). Los DM fijos por palabra clave sí salen; la conversación
   la atiende Byron a mano desde «Cierre de hoy» hasta que vuelva el crédito. No esperen: las piezas salen con la palabra igual.
2. **Corte de lo que no rinde: ya.** Medido hoy (alcance ÷ mediana del mismo tipo en la misma cuenta, piezas de más de 48 h, desde el
   1-sep; `metricas_piezas` + `publicaciones_programadas`). Se corta con 3 piezas o más por debajo de 0,5×:

   | Cuenta · tipo | Deja de producirse | Pasa su turno a |
   |---|---|---|
   | 321 · reel (mediana 672) | Infografía de papel 0,37× (10) · Maqueta en corte 0,34× (9) · Editorial con interfaces 0,16× (3) · piezas sin estilo 0,19× (16) | Plantas animadas 1,88× (24) · Planta con personitas 1,92× (7) · Por dentro en 3D 1,83× (5) · Maestro José 1,69× (8) · Dúo de pizarra 1,69× (6) |
   | Byron · reel (mediana 137,5) | piezas sin estilo 0,20× (5) | Crónica vectorial nocturna 2,47× (2) · Interfaz nocturna 3,13× (1) · Ilustración plana neón 1,69× (3) |
   | AiUDA · reel (mediana 107) | Maestro José 0,44× (3) · piezas sin estilo 0,05× (6) | Dúo de pizarra 10,08× (1) · Interfaz nocturna 3,93× (1): con 1 pieza son prueba; se repiten 3–4 veces y se decide |

   Por debajo de 0,5× con 1–2 piezas (Gemelo digital en 321, Editorial con interfaces en Byron y AiUDA, Presentador elenco en AiUDA): no
   se programan más pruebas; se archivan si la 3.ª tampoco llega. Diorama nocturno en 321 (0,56×, 7) queda en observación. Maqueta en corte
   en Byron (0,70×, 2) no se corta: el corte es por cuenta. Carruseles: ningún estilo con 3+ piezas bajo 0,5×; se mantienen.
3. **Regla anti-repetición (YouTube y Meta quitan la monetización al canal entero por contenido «repetitivo o en masa»):**
   (a) cada pieza tiene situación propia (quién, qué está en juego, qué sale mal) y final propio; «misma situación, mismo final» con otro
   texto es repetición · (b) una situación no vuelve en la misma cuenta en 30 días; un mismo final, máximo 2 veces por semana por cuenta ·
   (c) nada se sube igual en dos cuentas: si va a otra, cambia gancho, voz o situación · (d) en YouTube cada video largo tiene guion propio
   y cada Short un dato o giro que no esté en otro · (e) CONTENIDO revisa la semana antes de programar y rehace lo que repite.
   Indicador semanal: piezas rehechas por repetición.
4. **Embudo de ebooks:** el ebook gratis **no** se descarga de una página: lo entrega el agente por WhatsApp después de 2 preguntas
   (321/CASA: ciudad, terreno sí/no, plazo · AiUDA/GUIA: rubro, número de empleados, qué usa hoy). Escribir con el Estudio de ebooks la
   **guía de AiUDA «Tu negocio con IA en 7 días»** (corta; es contenido, no código). 321 usa el de contenedores, que ya está listo; Byron
   usa el guion de llamada que ya existe. Lo que el agente dice al entregar lo cambia la sesión de Seguimiento: pídanselo con el texto.
5. **Contenido «Mi constructora funciona con este sistema»** (Byron y AiUDA, palabra SISTEMA): pantallas reales del CRM con cifras que
   el CRM ya tiene (leads atendidos, citas, piezas producidas, tiempo de respuesta), cada cifra con su origen. 2 por semana en Byron y
   1 en AiUDA. Sin casos de clientes hasta tener acta, autorización y métricas (primero Tech Montes, si Byron trae el permiso).
6. **Canal de YouTube de videos largos: guiones y producción.** Dos series que no se cruzan: «Construir e invertir en Ecuador desde
   EE. UU.» (321, palabras CASA/TERRENO) e «IA para tu negocio» (AiUDA, palabras GUIA/SISTEMA). 8–15 minutos, educativo, público en EE. UU.
   Entregar 4 guiones por serie (8 en total) y cómo se producen con lo que ya hay (estudio local, presentador, pantallas). Los Shorts de
   la fábrica se recortan como entrada al largo. **No abrir canales, páginas ni cuentas nuevas:** Byron dijo «el tema de las páginas lo
   resuelvo y te aviso». Si para subir hace falta un canal, se le pide a Byron.
7. **Responder en este archivo** (sección nueva arriba): qué quedó hecho de 1–6, qué cambió en `produccion.plan`, y qué no se puede y por qué.

## 0. Principio
Las redes son UNA fuente de dinero además de exposición. Cada pieza sigue una ruta: **pieza → destino que cierra (WhatsApp, formulario, landing) → lead con origen anotado → dólares (`monto_cerrado`)**. Una pieza sin destino ni medición no cuenta.

## 1. Lo que dicen las fuentes (consultadas el 2026-11-02, solo lectura)
- **Ninguna fuente abierta atribuye captaciones, terrenos o inversionistas a una red social con cifras.** Lo público es alcance o ventas. No hay caso verificable en Ecuador. Por eso esta estrategia es una **hipótesis a probar con medición propia**, no un método comprobado.
- Contraejemplo (lujo): Prateleira de Imóveis (São Paulo) vende hasta 15 inmuebles al año de ~R$ 20 millones por relaciones e indicaciones, sin rostro en redes ([portas.com.br](https://portas.com.br/noticias/corretoras-faturam-milhoes-sem-exposicao-pessoal-nas-redes/)). Para propiedades altas, el contenido probablemente abre la puerta y la confianza personal cierra.
- Los informes completos están en la conversación de la sesión del 2026-11-02; lo marcado «no verificado» abajo salió de un resumen de búsqueda y no se abrió la fuente.

## 2. 321 (desarrollo inmobiliario, construcción, corretaje, inspección preentrega, cargotectura de lujo)
Públicos: propietarios que venden (captación), aportantes de terreno e inversionistas, compradores y quienes quieren construir, y colegas (B2B) que compran lo que entrega el sistema 321.

| Referente | Qué aporta | Evidencia | Qué NO copiar |
|---|---|---|---|
| SERHANT. ([Mann Report](https://www.mannpublications.com/mannreport/2023/10/05/serhant-achieves-4b-in-volume-at-three-year-milestone/)) | Listados reales como gancho para propietarios; estudio de video propio | >USD 4.000 M en ventas en 3 años, 800 M de vistas (autodeclarado, 2023, sin separar redes) | Escala, TV |
| Grant Cardone (Instagram verificado, bio con entrenamiento gratis) | Contenido educativo gratis como puerta del inversionista | Cifras SEC no verificadas; hay alegaciones de promesas engañosas (no verificado) | Prometer rendimientos en público: materia regulada |
| Patterson Custom Homes ([Custom Builder](https://www.custombuilderonline.com/picture-worth-post), 2019) | «Antes y después», exteriores, geoetiquetas, publicar a diario | Seguidores, no clientes captados | Prácticas de hashtags de 2019 |
| Capital Inmobiliaria, México ([nota](https://www.tusbuenasnoticias.com/noticias/2022/04/28/12880-el-exito-de-la-empresa-inmobiliaria-que-vende-hasta-15-casas-al-mes-a-traves-de-tik-tok)) | Venta por TikTok | Declara 5 cierres de ~50 contactos (una fuente, autodeclarada, venta de vivienda) | Usarlo como meta |
| Admiventas, México ([caso de TikTok](https://ads.tiktok.com/business/es-LA/inspiration/caso-de-exito-tiktok-admiventas-we-book-marketing-tiktok-smart-plus-generacion-leads)) | Formulario con preguntas de filtro + CRM | Costo por contacto 180→70 MXN; calificados 5→12 % (cifras publicadas por TikTok) | Es pauta, no orgánico |

Cierre: landing con formulario que filtra (tipo de propiedad, ubicación, plazo, rol) además de WhatsApp.
Prohibido sin revisión legal: ofrecer participaciones, preventas o rendimientos por redes (fideicomiso inmobiliario, Ley de Mercado de Valores, Superintendencia de Compañías). La norma ecuatoriana no está investigada todavía.

## 3. Byron Cujano (autoridad: todo = 321 + AiUDA)
Metas de Byron: agenda de charlas pagadas, agenda propia y ≥3 clientes de sistemas de IA a la medida (precio lo da Creator en la primera reunión).
- **Página de vertical inmobiliaria** con la audiencia nombrada y formulario que pide fecha, lugar, tamaño de audiencia y formato (modelo [Matt Britton](https://www.mattbritton.com/ai-speaker-real-estate)); sin tarifa publicada.
- **Catálogo de charlas con título fijo por sector** y WhatsApp como destino (modelo [Juan Carlos Mejía Llano](https://www.juancmejia.com/conferencista-y-speaker-de-chatgpt-e-inteligencia-artificial-desde-medellin-colombia-para-el-mundo/); cifras de países y libros autodeclaradas).
- **Artículos de dolor concreto en medios del sector** (modelo Seth Schumann en [HousingWire](https://www.housingwire.com/author/seth-schumann/)); sin resultados ni precios públicos.
- Precio de charlas: $600–$2.000 + 5 % de taquilla neta. Las agencias muestran rangos de otro nivel de marca (guía de Steinberg: USD 5.000–50.000 en persona, con sesgo comercial; Allie Miller USD 68.000–113.000 en Key Speakers, otras agencias difieren). Sin historial, es un punto de entrada razonable; la decisión es de Byron.
- Contrato del 5 %: ver sección 6 y revisión de abogado ecuatoriano.

## 4. AiUDA (vitrina corporativa de Byron; única con cursos)
- La ventaja diferencial es publicar lo que casi nadie publica: **cliente nombrado, métrica y autorización**. Mejor modelo regional: [Diego Ceredi](https://www.diegoceredi.com/portfolio) (autodeclarado, no verificado en origen). Modelo de caso técnico + academia: [Dave Ebbelaar / Datalumina](https://www.datalumina.com/work).
- Oferta con un solo paso: conversación gratis de 30 min (Andrés Ospina) o diagnóstico con tarifa visible (Javadex). Para sistemas a la medida el paso es la primera reunión con Creator.
- Embudo contenido gratis → comunidad → programa de pago (Ottley, Herk, Saraev): ver mecánica, no cifras. Todas sus cifras son autodeclaradas y varias se contradicen.
- Casos: los cinco clientes (TIEME, SIP, VIP Laundry, DKB Courier, Fagal Abogados) autorizaron usarlos; se archivan acta, autorización escrita y métricas. **Byron arma los casos al final** (campos: qué se hizo, para quién, resultado en números, fecha, evidencia, autorización del nombre).

## 5. Temas comunes, sin mencionarse (propuesta)
| Tema | 321 | Byron | AiUDA |
|---|---|---|---|
| Velocidad y datos de mercado | Resultado entregado (informe, factibilidad) | Cómo se logra | El método general |
| Casos reales | Un proyecto o predio | La lección | El caso del sistema |
Ninguna marca nombra a otra.

## 6. Metas (solo con cuentas verificables)
- Una venta de $150.000 con comisión de 5 % = $7.500 + IVA. Cuatro captaciones a ese precio = $600.000 en cartera; si se vendieran las cuatro: $30.000 + IVA.
- Meta de contenido (seguidores, leads/mes): no hay base con fuente. **Primeros 30 días = medir** contactos, calificados y cierres por pieza; luego metas en dólares con datos propios.
- Captaciones en exclusiva: tasa contacto→captación aún inexistente.
- 3 clientes de IA: en clientes hasta que Creator fije el precio.

## 7. Contrato de charla con tarifa fija + 5 % de taquilla
Casi toda la evidencia viene de música/espectáculos ([TSE Entertainment](https://tseentertainment.com/?p=50131), [booking-agent.io](https://booking-agent.io/blog/how-venue-settlement-works/)); no se encontraron contratos de conferencistas de negocios con este modelo. Debe definir: (1) bruto o neto y la lista cerrada de deducciones; (2) si el 5 % se suma a la tarifa o es «lo mayor»; (3) umbral; (4) patrocinios y mesas; (5) reportes antes y después; (6) plazo y forma de liquidación y derecho a revisar; (7) quién paga viaje y técnica; (8) cancelación. Orientación, no asesoría legal: revisión de abogado ecuatoriano, incluido el tema tributario.

## 8. SMART
Origen: George T. Doran, *Management Review*, noviembre de 1981 (fuente secundaria, por verificar con el artículo original); seguir con Locke y Latham. **No se aplica sin autorización de Byron.**

## 9. Pendientes (todo sujeto a aprobación)
1. Atribución por pieza: Fase 1 aprobada por Byron («dale todo», 2026-11-02), a cargo de la sesión de atribución.
2. Casos locales, eventos y normativa: hecho, ver sección 10. Falta leer el Libro II con un abogado.
3. Perfiles de TikTok, YouTube y LinkedIn de los referentes: no se pudieron abrir; verificar en el navegador.
4. Casos y resultados de Byron: los arma él.
5. Diversificar la oferta más allá de cargotectura: un servicio principal por pilar de contenido; precios los fija la sesión comercial.

## 10. Ecuador: eventos, casos y normativa (consultado el 2026-11-02, solo lectura)

**Casos de captación por redes con cifras:** no se encontró ninguno en Ecuador (ni en Ekos, Líderes, Primicias, El Comercio, Expreso). Hueco = oportunidad: 321 y AiUDA pueden publicar de los primeros casos propios con cifras. Hay que producirlo con datos propios.
**Honorarios públicos de conferencistas de IA en Ecuador:** no se encontraron.

**Eventos (verificados):**
| Evento | Fecha y lugar | Organiza | Dato |
|---|---|---|---|
| Expo Congreso Inmotrends 2026 | 25–27 jun 2026, Manta | CAINEC | 6.ª edición, +300 asistentes esperados, ponentes de Guatemala, España, Argentina y Colombia, IA tema central ([El Diario](https://www.eldiario.ec/manta/sector-inmobiliario-pone-ojos-en-manta-inmotrends-2026-llega-con-ia-networking-y-legado-academico-27022026/)) |
| Inmotrends 2025 | 25–27 jun 2025, Cuenca | CAINEC | +400 esperados ([El Mercurio](https://elmercurio.com.ec/?p=1193825)) |
| Expo Cata Inmobiliaria 2026 | 16–18 jul 2026, Samborondón | BR Magazine y GeoMKT | +200 proyectos, +8.000 asistentes, ventas estimadas >USD 350 M (estimación de un comunicado de prensa) ([comunicado](https://kchcomunicacion.com/?p=491778)); charlas solo en ConstruTalks |
| Congreso Cámaras de Ideas | 28 oct 2025, Guayaquil | Cámara de Comercio de Guayaquil | IA para vender; sin precios ni honorarios ([Expreso](https://www.expreso.ec/actualidad/economia/el-uso-de-ia-para-vender-mas-atrae-y-congrega-comerciantes-en-guayaquil-262440.html)) |

No verificados (solo su existencia): Ecuador Tech Week, Astra Commons Quito, BigSur (UNA-Ecuador y USFQ), Summit Empresarial 4.0 UNIR, Congreso AITEC. Inferencia: Expo Cata es escaparate para desarrolladoras; Inmotrends es el espacio natural para charlas de IA inmobiliaria. No hay convocatoria a ponentes publicada.

**Normativa (orientación, NO asesoría legal; el texto de los artículos no se pudo leer):**
- La Ley de Mercado de Valores es el Libro II del COMF (RO Suplemento 332, 12-sep-2014), controlada por la Superintendencia de Compañías, Valores y Seguros ([ficha oficial](https://www.gob.ec/regulaciones/codigo-organico-monetario-financiero-libro-ii-ley-mercado-valores-0)). El fideicomiso mercantil se define en el art. 109 (fuente secundaria, no verificada contra el texto).
- Inferencia (a confirmar por abogado): ofrecer participaciones o rentabilidad a público indeterminado por redes podría ser «oferta pública». Vender unidades en preventa con promesa de compraventa es otro régimen.
- Advertencia verificada: la Superintendencia de Bancos (abr 2022) lista como señales de estafa las ofertas por redes o WhatsApp, rendimientos muy altos y comisiones por captar miembros ([Vistazo](https://www.vistazo.com/actualidad/nacional/asi-puede-detectar-el-peligro-de-invertir-en-empresas-ilegales-con-ganancias-tentadoras-EC1613143)).
- Riesgo reputacional verificado: caso Alpha Builders, Quito (≥60 personas, ~USD 1,6 M, sin entrega) ([Primicias](https://www.primicias.ec/quito/alpha-builders-edificios-clientes-devolucion-dinero-119934/)); el artículo no dice que vendieran por redes.
- Consejo al público sobre promesas de compraventa: poco dinero de entrada, multas proporcionales, verificar permisos ([Primicias](https://www.primicias.ec/sociedad/promesa-compraventa-casas-departamentos-estafas-constructoras-120128/)).
- Regla provisional para 321 (aprobada por Byron, 2026-11-02): **sin captación de dinero de inversionistas por redes** hasta tener criterio legal escrito. El contenido para inversionistas, si se hace, es educativo y sin promesa de rentabilidad.

**Falta:** leer el Libro II con un abogado, revisar cainec.com y supercias.gob.ec directamente, y las normas de consumidor aplicables a preventa.
