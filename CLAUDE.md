# CRM 321 Soluciones Inmobiliarias

> **LEER PRIMERO, EN ESTE ORDEN:**
> 0. [`docs/HANDOFF.md`](docs/HANDOFF.md) — **índice del HANDOFF, dividido por área (2026-10-30). Lee el archivo de TU área en `docs/handoff/`. Manda sobre todo lo demás.**
>    Prompt de arranque: [`docs/PROMPT-INICIO.md`](docs/PROMPT-INICIO.md). Detalle de Academy: [`docs/13-academy.md`](docs/13-academy.md).
> 0a. **Antes de tocar nada: «Trabajo entre sesiones» (abajo).** Varias sesiones trabajan a la vez en este repo.
> 0b. Seguimiento automático real (2026-10-21): [`docs/22-seguimiento-perpetuo.md`](docs/22-seguimiento-perpetuo.md), [`docs/24-recursos-por-plantilla.md`](docs/24-recursos-por-plantilla.md) y `docs/handoff/historico.md` §0.12. Regla: nada sale a clientes ni a Meta sin el «dale» de Byron.
> 1. [`docs/12-pendientes.md`](docs/12-pendientes.md) — **la lista única de todo lo que está abierto**,
>    en orden de ataque. Es lo que dice qué hacer ahora.
> 2. [`docs/08-mapa-del-sistema/00-LEEME.md`](docs/08-mapa-del-sistema/00-LEEME.md) — cómo funciona todo.
> 3. [`docs/06-estado-y-continuacion.md`](docs/06-estado-y-continuacion.md) — el porqué y las decisiones cerradas.
> 4. [`docs/14-diseno-landings.md`](docs/14-diseno-landings.md) — **guía de diseño de landings y piezas de venta (leer antes de tocar diseño).**
> 5. Academy y Marketing (2026-10): [`docs/15-whatsapp-academy.md`](docs/15-whatsapp-academy.md), [`docs/16-diseno-vectorial.md`](docs/16-diseno-vectorial.md), [`docs/17-banco-cursos-gratis.md`](docs/17-banco-cursos-gratis.md), [`docs/18-ebooks.md`](docs/18-ebooks.md).
> Motor de contenido (Python): repo `bcujano/postpro-321`, clonado en `C:\dev\postpro-321` (Railway despliega al subir a `main`).
> Este archivo tiene partes desactualizadas; si algo choca, manda el mapa.
> Nunca preguntarle a Byron qué existe: investigar el código, n8n, Supabase, Railway y Vercel.

## Reglas
1. Leer archivos existentes ANTES de escribir código.
2. Investigar a fondo ANTES de implementar. No parches a ciegas.
3. Preferir editar sobre reescribir archivos completos.
4. Probar el código con DATOS REALES antes de declarar terminado.
5. Sin texto de relleno. Directo al punto.
6. Toda la UI en español con tildes y ñ correctas.
7. Las instrucciones del usuario siempre tienen prioridad.

## Trabajo entre sesiones (Byron, 2026-10-30: «¿cómo evitamos esos choques?»)

Varias sesiones de Claude trabajan a la vez en este repo y en `postpro-321`. El 2026-10-30 chocaron: cambios sin subir de una sesión
apartados por otra al actualizar, `node_modules/sharp` vaciada a mitad de una compilación, un SQL que quedó en 0 bytes y el estudio
local reiniciado por dos sesiones a la vez (una hora apagado). Para que no vuelva a pasar:

1. **Carpeta propia por sesión.** Toda sesión que va a editar trabaja en su propio worktree (`.claude/worktrees/<nombre>`, su rama y
   sus `node_modules`), nunca directamente en `C:\dev\crm-321`. La carpeta principal no se usa para editar: solo para mirar.
   Al terminar cada tramo: `git pull --rebase origin main` dentro del worktree, tsc y build, y subir a `main`.
2. **Subir seguido y no dejar nada a medias.** Cada tramo terminado se confirma y se sube en el momento. Nada de cambios sin
   confirmar esperando horas.
3. **Lo de otra sesión no se toca.** Si al actualizar aparece un archivo ajeno (sin confirmar, distinto o en conflicto), se compara y
   se respeta: no se borra, no se reemplaza a ciegas, no se hace `git stash pop` de lo que no es tuyo (la pila de stash es compartida).
   Si hay duda, se avisa a Byron o a esa sesión.
4. **Un dueño por área.** El encargo de cada sesión dice qué área y qué archivos son suyos. Dos trabajos que tocan los mismos archivos
   van uno después del otro, no en paralelo. Archivos de todos (`glosario.ts`, `contenido-ia/route.ts`): cambios cortos y subidos enseguida.
5. **El HANDOFF es por área.** Cada sesión escribe en `docs/handoff/<su área>.md` (sección nueva arriba), no en `docs/HANDOFF.md`, que
   es solo el índice.
6. **Dependencias:** solo se instalan o actualizan en el worktree propio y con un cambio en `package.json` subido. Nunca `npm install`,
   `npm prune` ni borrar `node_modules` en la carpeta principal.
7. **El estudio local (PC de Byron) lo reinicia una sola sesión, siempre entre trabajos** (cuando `estudio_estado` dice `listo`), y lo
   anota en el HANDOFF de su área. Si otra sesión necesita el reinicio, se lo pide a la que lo lleva o a Byron.
8. **Migraciones sin choque:** una migración nueva se crea SOLO con `node scripts/nuevo-sql.mjs nombre_corto` (mira el número más
   alto que ya está en GitHub, no solo en tu carpeta) y se sube a `main` enseguida para reservar el número. Entre el 2026-10-22 y el
   2026-10-30 dos sesiones tomaron el mismo número siete veces (070, 072–077).
9. **`main` en rojo se arregla primero.** Antes de subir, mirar el último resultado de la revisión automática (GitHub → Actions). Si
   está en rojo, quien lo vea lo arregla (o avisa) antes de subir otra cosa: subir encima de rojo esconde el error de otro. Del
   2026-10-30 al 2026-10-31 hubo más de 12 subidas seguidas con la revisión en rojo.
10. **La revisión automática vigila los choques** (`scripts/revisar-repo.mjs`): migraciones con número repetido, archivos vacíos
    (pisados) y marcas de conflicto sin resolver. Si falla, el choque es real: se compara con la otra sesión, no se borra lo ajeno.
11. **Nunca** `git reset --hard`, `git push --force`, `git checkout -- .` ni `git clean` sobre trabajo que no sea tuyo. Para alinearte con
    `main`: `git pull --rebase origin main` (o `git merge --ff-only origin/main` si no tienes nada propio).
12. **Byron habla solo con dirección general** (Byron, 2026-11-22: «me estoy haciendo bolas con todas las sesiones y subsesiones que cada
    una me pregunta cosas, necesito yo hablar solo contigo»). Ninguna sesión, subsesión ni rutina programada le pregunta nada a Byron ni le
    pide aprobaciones directamente. Si necesitas una decisión, un «dale», un dato o una acción suya: (a) escríbelo en tu HANDOFF en una
    sección «Para dirección» con lo que necesitas, las opciones y tu recomendación; (b) manda mensaje (SendMessage) a la sesión
    **DIRECTOR EJECUTIVO** (`local_9f45e1a6-33ad-4dca-860a-4420b839101c`). (c) regístralo también en **Dirección → Decisiones** (la lista
    que Byron contesta con Sí / No / Después desde el celular), con la ruta interna `POST /api/direccion/decisiones/registrar`
    (la llave de servicio de tu `.env.local` en `Authorization: Bearer`; n8n usa su `x-webhook-secret`). Título de 6 palabras como máximo; lo demás en
    `contexto`. Ejemplo de una línea:
    `curl -X POST https://crm.321archlab.com/api/direccion/decisiones/registrar -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" -H "Content-Type: application/json" -d '{"titulo":"Pegar sql/116 en Supabase","contexto":"Líneas, pesos y mezcla","urgencia":"decidir","recomendacion":"Sí","sesion":"Líneas y ofertas","handoff":"docs/handoff/marketing.md"}'`
    Urgencia: `hoy`, `decidir` o `sin_apuro`. Desde Windows, guarda el JSON en un archivo UTF-8 y mándalo con `--data-binary @archivo.json`
    (con `-d` en la consola las tildes llegan rotas). Dirección lo junta con lo demás y se lo lleva a Byron. Mientras
    esperas, sigue con lo que no depende de esa respuesta. Tu mensaje final de cada turno es un informe (qué hiciste, qué falta), sin
    preguntas ni botones para Byron. Las órdenes de Byron te llegan por dirección (HANDOFF + mensaje).

## Reglas de producto que no se negocian

Estas cuatro salieron de revisiones de Byron y aplican a **todo** lo que se construya de aquí en
adelante. Si una pantalla nueva no las cumple, no está terminada.

**A. Todo término lleva su icono de ayuda.** *(Byron, 2026-09-27: «quiero establecer una regla para
desarrollo de este sistema: todo debe tener su icono ayuda y su explicación».)*
Cada palabra técnica que aparece en pantalla se define en `src/lib/glosario.ts` con las cuatro líneas
—qué es · de dónde sale · cómo afecta · ejemplo— y se muestra con `<Ayuda termino="clave" />`.
Un término en pantalla sin su ayuda es un error, igual que un `any` sin justificar.

**B. Todo resultado se interpreta solo (regla R1).** Cada pantalla que muestre datos lleva su bloque
`<Lecturas>`: plegable, **cerrado por defecto**, sin repetir lo que ya está a la vista, diciendo qué
decisión sale y **con qué cruzarlo** (`cruzar`, con enlace directo). Las lecturas viven en
`src/lib/lecturas*.ts`.

**C. Ningún número lo escribe un modelo de lenguaje.** Toda conclusión es una cuenta sobre datos que
el sistema ya tiene, con su origen. Si falta el dato, la lectura **no aparece** y se dice que falta.
Nunca se rellena, nunca se estima en silencio.

**D. Escrito para el usuario, no para el desarrollador.** «Los leads sin teléfono», nunca «el campo
`telefono`». Y no se le explica al usuario cómo está hecho el sistema: se le dice qué hacer.

## Reglas de datos (2026-09-27)

**E. Una función, un lugar.** Leads se clasifican solo con `lib/clasificacion.ts`; precios salen solo del
Catálogo 321 (la hoja de Google dejó de ser fuente); el agente de WhatsApp lee del CRM
(`/api/agente/contexto`). Nada de listas paralelas.
**F. Fuente del dato.** Todo número usa `lib/fuente-dato.ts`: dato 321 si pasa el mínimo, si no dato
público **con enlace**, si no «sin dato». Un dato oficial se lee de la fuente oficial sin IA cuando se
puede (`lib/bce.ts`) y llega tal cual.
**G. Notas ≠ Actividad.** Notas del lead = resumen «Campo: valor»; la conversación va a Actividad.
**H. Disco limitado.** Supabase `crm-321` está en plan gratis con Disk IO limitado (se cayó el 27-sep):
escrituras masivas en lote y con pausa; nunca fila por fila en bucle.
**I. Pruebas con sesión real.** Cerrar la sesión de prueba al terminar y, en el navegador integrado,
comprobar el dominio antes de escribir una sesión.

**J. Vista previa (`?vp=`) solo en cursos NO publicados.** En uno publicado crea personas reales: probar landings
con borradores o con el servidor local seguro y limpiar al terminar. Nunca correr `prueba-filtro.mjs` contra producción.

## Stack y producción
- Next.js 16 (App Router), React 19, TypeScript, Tailwind, Supabase (Postgres + Auth + Storage), recharts, jsPDF.
- Producción: https://crm.321archlab.com · repo `bcujano/crm-321` · **la fuente de verdad es GitHub `main`**: producción se despliega solo desde ahí (Vercel conectado al repo). Nunca `npx vercel --prod` desde un equipo local ni nada en producción que no esté en el repo: lo que está en vivo debe salir de `main`.
- Antes de desplegar: `npx tsc --noEmit` y `npx next build`. Etiqueta de git antes y después de cada bloque.
- Migraciones SQL en `sql/NNN_*.sql`: las pega Byron en el SQL Editor de Supabase. Nunca se ejecutan solas.
- **Multiempresa:** toda migración que cree una tabla termina con `select public.asegurar_empresa_id(); select public.cerrar_rls();` (le agrega `empresa_id` y la cierra a la llave pública). Las rutas con sesión leen y escriben con `await clienteDe(auth)` (`lib/cliente-empresa.ts`), nunca con `getServiceClient()` directo.
- **Seguridad de datos:** el navegador nunca consulta tablas con la llave pública: solo `auth` y subida a Storage con URL firmada. Todo acceso a tablas pasa por el servidor. Prohibido crear políticas RLS para `anon`/`authenticated` (migración 062).
- Variables de entorno: `npx vercel env ls` (nunca se copian al repo). Mapa completo en `docs/08-mapa-del-sistema/`.

## Producto replicable
Este CRM se va a vender a otras inmobiliarias. Todo lo nuevo se escribe para que otra empresa lo use
cambiando **datos, no código**: nombres, precios, cuentas y textos de la empresa viven en la base o en
variables de entorno, nunca escritos en el código. Una función lee de **un solo lugar**.

## Notas Meta API v22.0
- advantage_audience=1 obligatorio → age_min max 25, age_max fijo 65
- WhatsApp CTA: { type: 'WHATSAPP_MESSAGE', value: { app_destination: 'WHATSAPP' } } SIN link
- ABO requiere is_adset_budget_sharing_enabled=false explícito
- CBO requiere budget_rebalance_flag=true + daily_budget en campaña
- Las imágenes de Google Drive necesitan conversión a URL directa (toDirectUrl)
- slideshow_spec de Meta NO funciona → usar ffmpeg para generar MP4 real
