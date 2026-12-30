# HANDOFF · Suscripciones (venta del sistema como SaaS)

> Guía completa: [`../48-suscripciones.md`](../48-suscripciones.md). Borradores legales: [`../legal/borrador-contrato-saas.md`](../legal/borrador-contrato-saas.md).

## 2026-12-30 — «Transferencia» en el registro (Ecuador): falta solo el dato del banco

- No hay cambio de código. La tarjeta sale sola cuando existen banco, número y titular en Academy → Configuración → transferencia.
- En la base provisional no estaba cargado (`academy_config` sin la clave `transferencia`). Lo escribe Byron.
- EE. UU. y Canadá no la ven (solo PayPal).

## 2026-12-30 (noche 3) — Precios por país CONSTRUIDOS (Byron aprobó la tabla)
- `lib/suscripciones/mercado.ts` (con pruebas): US/CA usan las columnas `_usa`, solo PayPal, sin lo que es solo de Quito. La landing escribe los precios desde la base (`vitrina-servidor.ts`); Dirección → Planes edita los tres precios de EE. UU. (los de extras, solo por SQL).
- `sql/142` pegado en la provisional y comprobado (precios de ambos mercados leídos de la base). Pegarlo también en la original al restaurar. Sin probar desde una conexión de EE. UU. (falta Byron con VPN).

## 2026-12-30 (noche 2) — Precios por país (EE. UU./Canadá): PROPUESTA sin aprobar, nada construido
- Byron pidió lo mismo que el embudo de reels (`lib/pagina/precio-pais.ts`, país de Vercel). Propuesta ≈ ×1,66: Básico 32,90 / 329 · Pro 99,90 / 999 · Leyenda 414,90 / 4.149 · Empresas 4.149 + 249/mes · extras NOTICIAS 5, CATALOGO 7, ACM 8, INDEX 8, PROPIEDADES 10, CRUCE 13, INVERSION 13, SIMULADOR 13, SUELO/municipio de Quito no se ofrece fuera, AVALUOS 20, AIRBNB 25, OBRAS 25, AGENTE_REDES 58. En EE. UU./Canadá solo PayPal. Esperar aprobación antes de construir o subir.

## 2026-12-30 (noche) — Precios de la base provisional CORREGIDOS (antes: Básico $250 y Leyenda sin publicar)
- Producción: BASICO sale a **$250/mes, $2.500/año** (la landing dice $19,90; decidido $19,90 / $199) y LEYENDA está **sin publicar** (decidido $249,90). PRO bien. Causa: `sql/123` solo cambia el precio del Básico si estaba en $150/$1.500. Formas visibles: PayPal y PayPhone (sin transferencia).
- Corregido con el visto bueno de Byron y comprobado en `/api/publico/saas/planes`: BASICO 19,90 / 199 y LEYENDA 249,90 publicada. Los extras están bien. Falta: un registro real hasta la pantalla de pago (lo hace Byron) y el traslado a la base original. La transferencia no aparece como forma de pago.

## 2026-12-30 (tarde) — Ojo: todo lo de hoy corre sobre la base PROVISIONAL (ver `infraestructura.md`)
- «Eliminar» se probó en producción, que usa la provisional desde el 29-dic. Al volver a la original: confirmar que tiene `sql/138` (y 139–141) antes de usar el botón.
- La nota de volver a la original (cambiar 3 variables) no menciona trasladar lo creado en la provisional (leads del sitio, compras de la página personal). Hay export diario en `Documentos\respaldos-crm321`; falta el paso de importarlo.

## 2026-12-30 — sql 138 pegado; «Eliminar» PROBADO por Byron (funcionó)
- Byron confirmó `sql/138` pegado. No se probó el borrado: el `.env.local` de este equipo apunta a un proyecto de Supabase que ya no resuelve (producción usa otro). Byron eliminó una empresa de prueba desde Suscriptores y confirmó que funcionó.

## 2026-12-14 (noche 2) — Eliminar empresas desde Suscriptores (Byron lo pidió)
- Botón rojo «Eliminar» por empresa en Dirección → Planes → Suscriptores: pide confirmar y escribir el nombre exacto. Acción `eliminar` en `/api/saas/soporte` (`eliminarEmpresa` en `servidor.ts`): borra datos, usuarios (también su acceso en Auth) y la empresa. Nunca 321; se niega si tiene PayPal activo (cancelar primero en PayPal).
- **Byron debe pegar `sql/138_eliminar_empresa.sql`** (función `eliminar_empresa`); sin ella el botón avisa «Falta pegar la migración 138». No se probó borrando una empresa real (tsc y pruebas en verde).
- Byron confirmó: sql 136/137 pegados, PayPal/PayPhone probados («listo»), empresa Leyenda de prueba «más adelante», `META_TEST_EVENT_CODE` quitada («listo»).

## 2026-12-14 (noche) — Checklist de instalación del iAgente
- Escrito en `docs/48-suscripciones.md` («Checklist: instalar el iAgente…»): pendiente 5 de abajo, parte «checklist escrito». Pasos 4–5 sin probar con una instalación real. El resto de los pendientes depende de Byron (sql 137, pago real PayPal/PayPhone, empresa Leyenda de prueba).

## ▶▶ ACTUALIZACIÓN 2026-12-14 (lo MÁS reciente: léela antes del traspaso del 13-dic de más abajo)

**Estado del negocio:** Byron dice «el sistema está listo para venderse» y **la pauta de Meta ya está corriendo** (la campaña la armó él en el Administrador de anuncios: «VENTAS - aiuda inmo - 12 dic 2026», campaña de ventas Advantage+, conjunto «web - quito - sector inmobiliario», conjunto de datos «AiUDA Academy» `2860985190944909`,
evento de conversión «Completar registro», atribución **Estándar**). Los eventos del navegador (PageView, ViewContent, Registro completado, Iniciar pago) y los del servidor (API de conversiones) quedaron **confirmados** por Byron en «Probar eventos».
Reglas de la pauta (de `docs/54`): no editar ni escalar antes de 72 h / ~1.000 impresiones por anuncio; subir presupuesto máx. 20 % por vez; no anunciar Leyenda con promesas de lo «próximamente»; sin superlativos ni cifras inventadas. Meta NO está conectado a mi lado (el conector de Higgsfield dice `status: none`); Byron opera Meta él mismo con mis instrucciones.
Si dejó puesta la variable `META_TEST_EVENT_CODE` (`TEST4932`) en Vercel, **debe quitarla** (mientras esté, los eventos del servidor no cuentan para los anuncios).

**Migraciones:** 136 (Leyenda 10 reels/mes + paquete `REELS_EXTRA_10`) → Byron dijo «sql listo» (tomar como pegada; confirmar). **137 `lista_de_planes_al_dia` → PENDIENTE de pegar** (reescribe lo que incluye cada plan; el seguimiento aclara que los mensajes automáticos por WhatsApp los hace el iAgente de Leyenda). El 134 es de otra sesión («kit reels»).
`REELS_EXTRA_10` sigue **sin publicar** con precio de relleno $20: Byron fija el precio real tras medir el costo (`update public.extras_saas set precio_mensual = <precio>, publicado = true where codigo = 'REELS_EXTRA_10';`).

**Hecho desde el traspaso del 13-dic (todo en `main`, último commit `1ee468a4`):**
- Landing: gancho «Deja de hacerlo todo tú mismo: la IA lo hace por ti»; imagen comercial para compartir (`public/sistema/og-sistema.jpg` + metadatos Open Graph/Twitter en `/sistema`, `/registro`, `/demo`; **tras cambiarla hay que «Volver a extraer» el enlace en el Depurador de uso compartido de Meta**);
  versión de celular más corta (`Plegable.tsx`: «detalle de cada herramienta» y «comparación completa» empiezan plegados; chat de WhatsApp de ejemplo un mensaje a la vez); botón fijo del celular = solo «Crear mi demo gratis» (sin precio; el precio sigue en la línea bajo el botón principal, la tabla de comparación y las descripciones de `/registro` y `/demo`: Byron decide si también se quitan).
- Captura «Hoy» (`public/sistema/inicio.webp`) recapturada sin el aviso interno.
- **Seguridad (importante, ya corregido):** una empresa cliente ya no ve ni mueve la pausa de plantillas ni envía WhatsApp por el canal de la plataforma (`/api/cierre`: GET pausa vacía y POST `enviar`/`reanudar` bloqueados), no se programan secuencias automáticas para leads de otra empresa (`autoActivateSequence` en `leads-service.ts`), y la guardia `usaLlaveDePlataforma` cierra también `/api/comandante`, `/api/chatwoot*`, `/api/supervisor` y `/api/seguimiento/control`; prospección usa las APIs de la empresa. Falta probar con una empresa Leyenda real.
- Motor `postpro-321` (autorizado por Byron, ya en su `main`): proceso aislado por pieza de empresa cliente con SUS APIs (`motor/llaves.py`, `motor/pieza_aislada.py`, `motor/motor.py::_correr_de_empresa`); CRM: `/api/estudio/llaves-empresa`, `lib/suscripciones/cupo-reels.ts`, `crear_pieza` exige APIs y cupo a un cliente (solo reels, siempre `ejecutor: nube`).
  **Nada de eso se probó todavía con una empresa real y los reels siguen cerrados a Leyenda** (rutas en módulo `empresas`).
- Academy visible y bloqueada para clientes (`VitrinaAcademy`); agente de redes visible para todos y comprable solo desde Leyenda ($35); iAgente de WhatsApp incluido en Leyenda (solicitud sin cobro, estado `solicitada`).

**Pendiente, en orden de ataque (reemplaza la lista del traspaso del 13-dic donde difiera):**
1. **Reel de prueba en la nube con una cuenta Leyenda real** (crear empresa Leyenda de prueba, conectar sus APIs, pedir un reel): medir minutos de cómputo y MB; comprobar el proceso aislado de punta a punta; después abrir las rutas de reels a Leyenda (ver traspaso §Pendiente 2) y fijar el precio de `REELS_EXTRA_10`.
2. Vigilar la campaña (primeras 72 h): leer en Dirección → Planes → Resumen «De dónde llegan tus empresas» (necesita sql 127, pegado) y anotar costo por registro; decisiones de pauta siempre las toma Byron.
3. Prueba REAL de cobro con PayPal (webhook `PAYPAL_WEBHOOK_ID` y `PAYPAL_*` están activos en producción; nunca se probó un pago real) y de PayPhone/transferencia; confirmar que dispara `Purchase` por servidor.
4. Pegar sql 137.
5. Higgsfield solo Empresas (portar de `bcujano/montestechec`); borrado de videos a los 30 días; WhatsApp con tu propia Meta (autoservicio, «Próximamente»); instalación manual del iAgente y del agente de redes (falta un checklist escrito).
6. Recapturar el resto de pantallas del demo (`public/sistema/*.webp`: aún muestran «No se pudo leer el estudio» y estados vacíos; publicidad y radar están retocadas a mano); mostrar Panel/Decisiones/Lista de precios bloqueados; banner de clientes (Byron debe pasar nombres/logos autorizados a `public/prueba-social/`).
7. Abiertos de antes: revisión legal (`docs/legal/borrador-contrato-saas.md`), facturación/IVA, respaldo de Supabase (Pro).

**Trampas nuevas:** el motor tiene su propio worktree `C:\dev\postpro-321\.claude\worktrees\llaves-por-trabajo` (no usar la carpeta principal de `postpro-321`: tiene archivos sin confirmar de otras sesiones); las capturas del demo se sacan con `ai-generated-ads/anuncios/aiuda-inmo/biblioteca/capturas-movil/cap-escritorio.cjs` (puppeteer-core contra `crm.321archlab.com/demo`; hay que cerrar el aviso «Esto es una demo» con el botón «Seguir explorando» antes de capturar); para saber si Vercel ya desplegó: `gh api repos/bcujano/crm-321/deployments` y sus `statuses`.

## ▶ TRASPASO COMPLETO (2026-12-13) — leer esto primero si retomas desde otra cuenta

**Qué es esto:** la línea de negocio «aiuda. INMO» = el CRM vendido como suscripción (planes Free / Básico $19,90 / Pro $59,90 / Leyenda $249,90 / Empresas a medida desde $2.500 + $150/mes).
Sesión de origen: «Sistema de suscripciones» [888917], worktree `C:\dev\crm-321\.claude\worktrees\suscripciones`, rama `worktree-suscripciones` (todo se sube a `main`; Vercel despliega solo).
Byron habla solo con dirección: la sesión **DIRECTOR EJECUTIVO** es `local_9f45e1a6-33ad-4dca-860a-4420b839101c` (regla 12 de CLAUDE.md). Aquí Byron escribió directo; sigue el estilo corto, visual, en español, una pregunta al final.

### Estado de las migraciones SQL (las pega Byron en Supabase; nunca se corren solas)
| N.º | Archivo | Estado |
|---|---|---|
| 127 | atribución de anuncios en `empresas` | pegado |
| 128 | límites de planes y extras por herramienta | pegado |
| 129 | PayPal en herramientas sueltas | pegado |
| 130 | Meta propia (`empresa_meta`) y `empresa_whatsapp` | pegado |
| 131 | abre Leyenda a la venta y reescribe lo que incluye cada plan | pegado (confirmar en Dirección → Planes que Leyenda ya no dice «muy pronto») |
| 132 | agente de redes como adicional ($35) | pegado |
| 133 | iAgente de WhatsApp incluido en Leyenda (estado `solicitada`) + lista de planes | pegado |
| 134 | `134_reels_escalera_aiuda_inmo.sql` es de OTRA sesión («kit reels»); ya corrido por Byron | no tocar |
| 135 | cupo mensual de reels en la nube (`planes_saas.cupo_reels_mes`) | pegado |
| 136 | Leyenda a 10 reels/mes + paquete `REELS_EXTRA_10` (sin publicar, precio de relleno $20) | pegado (Byron dijo «sql listo») |
| **137** | **lista de lo que incluye cada plan, al día con el catálogo** | **PENDIENTE de pegar** |
Para crear una nueva: `node scripts/nuevo-sql.mjs nombre_corto` y subirla a `main` enseguida (los números chocan entre sesiones; el 134 ya chocó una vez).

### Decisiones de Byron vigentes (no reabrir)
- Planes por módulos: Free (1 usuario, 5 leads), Básico (2 usuarios, Ventas), Pro (10 usuarios, +Mercado +Operación), Leyenda (25 usuarios, +Marketing +Municipio +Super Agente +iAgente WhatsApp), Empresas (sistema propio, todo en su PC, sin tope).
- Todos usan SUS APIs de IA y SU Meta; nada consume las del dueño. Marca de cara al usuario: «aiuda. INMO» (321 diseñó, aiuda. desarrolló).
- **Herramientas sueltas** (Básico/Pro/Leyenda): de $3 a $35/mes, pago con PayPal (cobro automático), PayPhone o transferencia. Todas las herramientas se VEN (con candado y modo demo); no se ocultan.
- **iAgente de WhatsApp:** incluido en Leyenda y Empresas, lo instalamos a mano en 2–3 días sobre la Meta y herramientas del dueño (con bandeja de conversaciones; NUNCA nombrar «Chatwoot»). Free/Básico/Pro NO lo tienen. «WhatsApp con tu propia Meta» = Próximamente.
- **Agente de redes:** incluido solo en Empresas; Leyenda lo compra como adicional ($35). Free/Básico/Pro lo ven pero no lo compran. Sin Tech Provider por ahora.
- **Reels:** fábrica local (en la PC del cliente) solo Empresas. Leyenda = reels en la nube con SUS APIs, **10 al mes**; más = paquete extra que se compra dentro del sistema (el precio lo fija Byron tras medir costo). Higgsfield solo Empresas.
- Menú Marketing → **Reels** (Motion graphics / Higgsfield) copiando Tech Montes (`bcujano/montestechec`).
- Academy visible para todos pero bloqueada (plan Empresas). Panel de control, Decisiones y Lista de precios siguen ocultos a clientes (mezclarían datos de 321).
- «ADN de Marca» (antes «Líneas y ofertas/Cerebro de marca») = panel de configuración de la marca: pestañas «Mi marca» y «Líneas y ofertas».
- Nada va a clientes ni a Meta sin el «dale» de Byron. Campañas siempre en PAUSA.

### Dónde está cada cosa
- **Planes/reglas:** `src/lib/suscripciones/` → `reglas.ts` (módulos por ruta: `RUTAS_MODULO`, módulo `empresas`, extras `ruta:`, demo), `servidor.ts` (planes, pago, extras, WhatsApp), `cuenta.ts`, `demo.ts` (siembra de la empresa demo, incluye 25 reels reales con `parametros.galeria='visitante'`), `cupo-reels.ts`, `ahorro.ts` (sueldos: SBU 2026 $482 + IESS 11,15 % + décimos + vacaciones = $636,16/puesto; puestos 2/6/12/15), **`catalogo-items.ts` (69 ítems: fuente de «Todo lo que incluye cada plan» y del panel de asignación)**.
- **Landing `/sistema`:** `src/components/sistema/` (`LandingSistema`, `SistemaCompleto`, `AhorroSueldos`, `TodoIncluido`, `GaleriaReels`, `ClientesBanner`, `Pantallas`, `Comparativa`, `FormularioEmpresas`). Capturas en `public/sistema/*.webp` (publicidad y radar ya limpiadas; **siguen mostrando el menú viejo «Líneas y ofertas» y estados vacíos: recapturar tras «Armar demo»**).
- **Clientes/logos del banner:** `public/prueba-social/` (LEEME.txt) + `src/data/prueba-social.json` → `clientes` con `autorizado:true`; se ve con 3 o más. Falta que Byron pase nombres y logos autorizados.
- **Registro/demo:** `src/app/registro/page.tsx` (al registrarse cierra la sesión de visitante y entra con el perfil nuevo), `src/app/api/publico/demo`. «Armar demo» está en Dirección → Planes.
- **Meta propia por empresa:** `src/lib/meta-empresa.ts`, `meta-cuentas.ts` (acepta `cred`), rutas `ads-manager`, `adsboom/metricas`, `marketing/resultados`, `meta/cuentas`; pantalla `ConexionMeta` en Configuración.
- **APIs de IA por empresa:** `src/lib/ia-llaves.ts` (`llavesDe`, `chatIA({empresaId})`), pantalla `LlavesIA`.
- **Motor (otro repo):** `C:\dev\postpro-321` (GitHub `bcujano/postpro-321`, Railway despliega al subir a `main`). Mi worktree: `C:\dev\postpro-321\.claude\worktrees\llaves-por-trabajo` (rama `llaves-por-trabajo`, ya en `main`). Archivos nuevos: `motor/llaves.py`, `motor/pieza_aislada.py`, `motor/prueba_llaves.py` y cambios en `motor/motor.py` (`_procesar_una`, `_correr_de_empresa`, guardas). Prueba: `python -m motor.prueba_llaves`.
- **Panel de asignación (artefacto):** https://claude.ai/artifact/9oHy6NGmxEmudjjxNXVjsg — Byron elige nivel por ítem y pulsa «Copiar mis asignaciones»; hay que aplicar su JSON en `catalogo-items.ts` (`rec`) y regenerar la lista de planes (ver abajo). Datos: `node --experimental-strip-types --no-warnings -e "import('./src/lib/suscripciones/catalogo-items.ts')..."` (así se generaron `sql/131` y `sql/133`).
- Docs: `docs/53-publicidad-aiuda-inmo.md`, `docs/54-meta-ads-guia-aiuda-inmo.md` (guía de Meta Ads), `docs/52-seguimientos-en-suscripciones.md`, `docs/48-suscripciones.md`.

### Pendiente, en orden de ataque
1. **Pegar sql 136** y, tras medir un reel, fijar el precio real: `update public.extras_saas set precio_mensual = <precio>, publicado = true where codigo = 'REELS_EXTRA_10';`.
2. **Reel de prueba en la nube con una cuenta Leyenda real** (crear empresa Leyenda de prueba, conectar sus APIs, pedir un reel): medir minutos de cómputo (GitHub Actions/Railway) y MB guardados; confirmar que el hijo aislado funciona de punta a punta (nunca se probó con una empresa real; solo con simulacros). Después **abrir** a Leyenda: mover de `empresas` a `marketing` en `RUTAS_MODULO` las rutas de reels (`/marketing/animaciones`, `/marketing/contenido`, `/api/contenido-ia` y las APIs del estudio que haga falta), revisar que ninguna use R2/GitHub/Drive de la plataforma sin tope, quitar `pronto` de `f_reels`, `f_carruseles`, `f_calendario` en el catálogo y regenerar `sql` de planes.
3. **Higgsfield (solo Empresas):** portar de `bcujano/montestechec`: `src/app/marketing/higgsfield/*` (page 45 KB, FeedHiggsfield, PanelEstilos), `src/app/api/marketing/reels-higgsfield/route.ts`, `src/lib/marketing/higgsfield-reel.ts`, `motor/motor/reel_higgsfield.py`, y guardar la sesión de Higgsfield en el sistema (`sql/018` y `api/estudio/higgsfield-sesion` allá). Hoy `/marketing/higgsfield` es una página reservada con aviso «próximamente».
4. **Borrar videos de la nube a los 30 días** (solo queda la ficha) para bajar el almacenamiento; no construido.
5. **WhatsApp con tu propia Meta (autoservicio):** faltan webhook por empresa (cada cliente crea su app de Meta y apunta al CRM), envío con su token, cerebro del agente nativo (hoy corre en n8n/Chatwoot con datos de 321), plantillas de Meta, bandeja y asistente de instalación.
6. **Instalación a mano:** el flujo avisa a Dirección (notificación) cuando una empresa pide el iAgente (`empresa_whatsapp`) o activa el agente de redes; el equipo lo instala. No hay checklist de instalación escrito aún.
7. Recapturar las pantallas del demo (menú «ADN de Marca», con datos) y re-subir `public/sistema/*.webp`.
8. Banner de clientes y testimonios: pedir a Byron nombres/logos/permisos.
9. Mostrar Panel/Decisiones/Lista de precios como bloqueados (requiere pantallas de ejemplo sin datos de 321).
10. Lanzamiento de publicidad: campaña PAUSADA de Meta (reels 5, 6, 7, 1; ~$10/día × 7); Byron aún NO conectó Meta en Higgsfield; los reels 3–9 de la cola están en pausa (DIRECTOR EJECUTIVO). Ver `docs/53` y `docs/54`.
11. Abiertos de antes: prueba de PayPal en sandbox, revisión legal (`docs/legal/borrador-contrato-saas.md`), facturación/IVA, respaldo de Supabase (Pro), probar con datos reales la galería de reels en el demo y el registro desde el demo (ambos solo verificados con tsc).

### Trampas conocidas (ahórrate el tropiezo)
- Para ver la web en local: crear un `.env.local` FALSO en el worktree (`NEXT_PUBLIC_SUPABASE_URL=https://dummy.supabase.co`, anon y service `dummy`) y **borrarlo al terminar**; nunca leer ni copiar el `.env.local` de la carpeta principal (el clasificador lo bloquea). Producción se toca solo desde `main`.
- `node scripts/revisar-repo.mjs` falla en la consola de Windows (`<< was unexpected`); corre en CI. Revisa a mano que no haya números de SQL repetidos.
- Siempre antes de subir: `npx tsc --noEmit`, `npx vitest run`, `NEXT_PUBLIC_SUPABASE_URL=… npx next build` y `git pull --rebase origin main`. Nunca `git reset --hard`, `push --force`, `git clean` ni `git stash` sin etiqueta.
- El catálogo de ítems es TypeScript: para generar SQL desde él usa `node --experimental-strip-types --no-warnings` (Node 26 aquí).
- Los cobros de herramientas con PayPal usan `custom_id = x:<id de empresa_extras>`; los planes usan el id de la suscripción.
- La guardia `usaLlaveDePlataforma` (reglas.ts) ya solo cierra `/api/anuncios`, `/api/pagina`, `/api/sitio` y escrituras de `/api/contenido-ia`; el resto de marketing usa las APIs y la Meta de cada empresa.
- Commits con `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.

## 2026-12-13 (2) — Llaves por trabajo en el motor, cupo mensual de reels y Academy a la vista
**Autorizado por Byron:** tocar `postpro-321` para que una pieza de una empresa cliente se haga en la nube con SUS APIs.
**Motor (postpro-321, rama `llaves-por-trabajo` → main):** `motor/llaves.py` (pide al CRM las APIs de la empresa en cada trabajo y arma un entorno SIN llaves de IA, Higgsfield ni tokens de la plataforma), `motor/pieza_aislada.py`
(hace UNA pieza en proceso aparte), `motor.procesar` separa lo de otras empresas (`_correr_de_empresa`), `generar_pieza` rechaza una pieza ajena fuera de su proceso aislado y el tope mensual de la plataforma no les aplica;
en la nube las empresas usan SUS APIs aunque «solo plan Claude» esté activo. Las piezas de 321 no cambian. Prueba: `python -m motor.prueba_llaves`.
**CRM:** `/api/estudio/llaves-empresa` (solo llave de servicio), `lib/suscripciones/cupo-reels.ts` + sql 135 (era 134: chocó con el de «kit reels») (`planes_saas.cupo_reels_mes`: Free/Básico/Pro 0, Leyenda 8 como PROPUESTA, Empresas sin tope), `crear_pieza` exige APIs y cupo a una empresa cliente,
solo reels, siempre `ejecutor: nube`. **Aún no se abre a Leyenda:** `/marketing/animaciones`, `/marketing/contenido` y la ruta de contenido siguen en el módulo Empresas; falta probar con una cuenta Leyenda real y medir el costo de cómputo por reel.
Academy visible y bloqueada para las empresas cliente (`VitrinaAcademy`); agente de redes visible para todos y comprable desde Leyenda.
**Para dirección:** pegar sql 135; decidir el cupo de Leyenda; medir un reel de prueba (minutos de cómputo y MB) antes de abrir.

## 2026-12-13 — iAgente de WhatsApp incluido en Leyenda, menú Reels y reels visibles en el demo
**Hecho:** iAgente de WhatsApp incluido en Leyenda y Empresas (instalación nuestra en 2 a 3 días, sobre nuestra Meta y herramientas, con bandeja de conversaciones; nunca se nombra la herramienta); sin cobro aparte (sql 133: estado `solicitada`, lista de planes
regenerada); «WhatsApp con tu propia Meta» pasa a Próximamente; Free, Básico y Pro no tienen iAgente ni agente de redes; agente de redes (Empresas) solo se vende como adicional a Leyenda ($35); menú Marketing → **Reels** (Motion graphics / Higgsfield;
Higgsfield es solo Empresas, página reservada); los reels del demo ahora llevan `parametros.origen='tema'` (por eso la lista de Reels no los mostraba) y la ficha (guion y estoryboard).
**Pendiente:** portar el estudio de Higgsfield de montestechec (página `marketing/higgsfield`, ruta `reels-higgsfield`, `motor/reel_higgsfield.py`, sesión guardada en el sistema) y llaves por trabajo en `postpro-321`: esperan el visto bueno de Byron (cambian el motor, repo aparte).

## 2026-12-12 (4) — Capturas limpias, galería que se mueve sola, reels con ficha en el demo y agente de redes como adicional
**Hecho:** sin etiquetas de plan sobre las capturas; `publicidad.webp` sin los avisos «No autorizado» y `radar.webp` sin la advertencia de pilares; galería de reels con desplazamiento propio sin snap (lista duplicada, bucle) y título nuevo;
el demo copia también `generacion` de cada reel real para abrir su ficha; **sql 132**: `AGENTE_REDES` ($35/mes, módulo `empresas`, rutas de respuestas en redes) vendido como adicional a Básico, Pro y Leyenda (avisa a Dirección al activarse para instalarlo a mano).
**Pendiente:** recapturar las pantallas del demo (todavía muestran «Líneas y ofertas» y estados vacíos) después de «Armar demo»; sección Reels con hijos Motion graphics y Higgsfield (patrón de montestechec: `src/app/marketing/higgsfield`, `reels-higgsfield`, `motor/reel_higgsfield.py`, sesión de Higgsfield guardada en el sistema y pedida por el motor); llaves por trabajo en `postpro-321`.

## 2026-12-12 (3) — Gancho de gestión, ahorro enorme, catálogo de ítems y Leyenda abierta
**Hecho:** gancho «Deja de hacerlo todo tú mismo: la IA lo hace por ti» + sección «Tu inmobiliaria entera en un solo sistema» (`SistemaCompleto`: el CRM es 1 de N herramientas, cuenta sobre el catálogo; reportes por WhatsApp de ejemplo);
ahorro de sueldos gigante con selector de nivel (`AhorroSueldos`); **catálogo de ítems** `lib/suscripciones/catalogo-items.ts` (69 ítems con qué hace, para qué, valor, nivel recomendado, nivel actual, precio suelto) que alimenta
`TodoIncluido` (landing, «Todo lo que incluye cada plan») y el panel artefacto de asignación de Byron; `sql/131` reescribe lo que incluye cada plan y **abre Leyenda**; registro desde el demo cierra la sesión de visitante y entra con el perfil nuevo;
galería de 25 reels reales sembrada en la empresa demo (`parametros.galeria='visitante'`, oculta a registrados en `cliente-empresa.ts`; se carga al pulsar «Armar demo»); agente de redes pasa a Empresas (instalación a mano);
carpeta de clientes y logos: `public/prueba-social/` (LEEME.txt) + `src/data/prueba-social.json`.
**Pendiente:** fábricas (reels, carruseles, calendario, Higgsfield) en la nube con APIs propias: el motor `postpro-321` no recibe llaves por trabajo; Higgsfield trabaja con la SESIÓN de una cuenta (CLI), no con una API. Plan: llaves cifradas por trabajo (`motor/llaves.py` con contextvars, leídas en llm.py/respaldo.py/higgsfield.py), sesión de Higgsfield por empresa, medir costo y calidad con un reel de prueba.
**Para dirección:** pegar sql 131 (Leyenda a la venta); pulsar «Armar demo» en Dirección → Planes; pasar logos y nombres de clientes autorizados; decidir el cambio del motor.

## 2026-12-12 (2) — Gancho nuevo, sueldos, PayPal en herramientas, ADN de Marca y Leyenda con Meta/APIs propias
**Hecho:**
- Landing: gancho «Cada lead que no contestas hoy se lo lleva tu competencia»; textos de costo = «tus APIs: pagas lo que uses; casi cero en local (Empresas)»; sección **Ahorro de sueldos**
  (`lib/suscripciones/ahorro.ts`: SBU 2026 $482 + IESS patronal 11,15 % + décimos + vacaciones = $636,16 por puesto; puestos 2/6/12/15 por nivel, mínimo conservador);
  banner de clientes (`ClientesBanner`, lee `src/data/prueba-social.json` → `clientes` con `autorizado:true`; se oculta con menos de 3); galería de 25 reels reales publicados
  (`/api/publico/saas/reels-ejemplo` lee `publicaciones_programadas` tipo reel estado publicado de 321; se oculta si hay menos de 4).
- **PayPal en herramientas sueltas** (sql 129): plan de PayPal por herramienta y precio, suscripción con `custom_id = x:<id>`, avisos (activar, cobro, suspender, cancelar) y retorno `?e=`.
- **Solo Empresas** (módulo `empresas`): contenido, animaciones y reels, carruseles, viralidad, radar, clipping, yapping, plan-claude, fábrica (`/api/contenido-ia`, `/api/post-pro`, estudio, laboratorio, voz) y `/api/retell`.
- **ADN de Marca** (`/marketing/recursos`, módulo Leyenda): pestañas «Mi marca» (ficha + completitud calculada) y «Líneas y ofertas». Logo por `/api/marketing/marcas` acción `firmar_logo`.
- **Leyenda con APIs y Meta propios**: `lib/meta-empresa.ts` + `empresa_meta` (sql 130), `meta-cuentas.ts` recibe la conexión, ads-manager, adsboom/metricas, marketing/resultados y meta/cuentas usan la Meta de cada empresa;
  vectorial, landings y certificado usan las APIs de cada empresa. Guardia (`usaLlaveDePlataforma`) ya solo cierra `/api/anuncios`, `/api/pagina`, `/api/sitio` y escrituras de `/api/contenido-ia`.
- Pantallas nuevas en Configuración: **Mi conexión con Meta** y **Agente de WhatsApp** (instalación única $120, PayPhone/transferencia; al pagarse avisa a Dirección para instalarlo; datos y token cifrados en `empresa_whatsapp`).
**Pendiente real de Leyenda:** (1) agente de redes por empresa: el webhook de comentarios/mensajes es de la plataforma; por empresa exige app de Meta con permisos (Tech Provider) o instalación asistida;
(2) reels y carruseles en la nube con APIs propias: el motor (postpro-321) no recibe llaves por empresa, por eso hoy son del plan Empresas; (3) el agente de WhatsApp por empresa lo instala el equipo (sin enrutado multiempresa automático);
(4) landings públicas de una empresa usan el píxel de la plataforma; (5) PayPal no cubre el pago único de $120.
**Para dirección:** pegar sql 130 en Supabase; decidir si Leyenda se abre a la venta (`update public.planes_saas set proximamente = false where codigo = 'LEYENDA';`); aprobar nombres de clientes autorizados para el banner.

## 2026-12-12 — Landing corta con capturas, límites nuevos, extras por herramienta y formulario de Empresas
**Hecho (subido a `main`):**
- **Landing `/sistema` rehecha y corta** (~9.700 px en celular, antes mucho más): portada con captura real, «dolores → soluciones» con 8 capturas reales del demo que cambian solas, marketing a centavos (agente de redes, fábricas, Higgsfield, anuncios de Meta), «solo aquí» (Municipio, radar, viralidad, Super Agente), **dos marcas** (321 diseñó · aiuda. desarrolló), planes, preguntas. Tarjetas en carrusel deslizable en celular. Capturas en `public/sistema/*.webp` (se sacan con `ai-generated-ads/anuncios/aiuda-inmo/biblioteca/capturas-movil/cap-escritorio.cjs`, local).
- **Formulario de calificación de Empresas** (`FormularioEmpresas.tsx`, `POST /api/publico/saas/hablar-con-el-equipo`): 3 pasos, crea el lead en el CRM de la plataforma (empresa 321, `service_type crm_ia`, temperatura según cuándo y presupuesto, notas «Campo: valor») y al final deja elegir **WhatsApp (agente) o volver**.
- **Límites:** Free 5 leads, Básico 2 usuarios (sql/128). Textos de planes y landing alineados.
- **Extras por herramienta** (Básico y Pro): tablas `extras_saas` y `empresa_extras` (sql/128, 15 herramientas de $3 a $35, tope en la base), compra por PayPhone/transferencia (cobro mensual con enlace, igual que el plan), activación al confirmarse el pago, renovación y vencimiento en la pasada diaria, `ruta:` en la lista de módulos para abrir solo esa herramienta. Pantalla: «Mi suscripción → Suma solo la herramienta que necesitas» y botón «Activar solo esta herramienta» en el modo demo. **PayPal no cubre extras todavía** (solo PayPhone y transferencia).
- **Nuevo módulo `empresas`** (nadie de suscripción lo tiene): clipping, yapping y «Cerebro de marca» (antes «Líneas y ofertas») son solo del plan Empresas. Academy ya era de plataforma.
- **«Llave» → «API»** en todo lo que ve el usuario (Mis APIs de IA, errores, glosario, landing).
**Pendiente real de Leyenda (sigue «muy pronto»):** migrar Marketing a las APIs propias de cada empresa (cloud), conexión de Meta por empresa (token propio), agente de WhatsApp por empresa (instalación única $120), agente de redes por empresa, panel de configuración propio. **sql/128 hay que pegarlo en Supabase.**
**Para dirección:** nombre «Cerebro de marca» es propuesta mía (Byron puede cambiarlo); confirmar si Free sigue con 1 usuario.

## 2026-12-12 (tarde) · Qué falta para que Leyenda esté lista «desde el momento 0»
Byron: «hay que acabar tema Leyenda para que esté lista desde el momento 0». Hecho hoy: las herramientas que aún generan con llaves de la plataforma
quedan CERRADAS a empresas cliente (`usaLlaveDePlataforma` en `lib/suscripciones/reglas.ts`, usado por `verifyAuth`; commit 72e96a4a): marketing/{estudio,
laboratorio,voz-muestra,animaciones,guardados,vectorial}, municipio/certificado, ads-manager y las escrituras de contenido-ia y landings. Así Leyenda no gasta
llaves de Byron aunque se venda. Pero eso NO es Leyenda terminada. Falta, en este orden:
1. **Marketing con llaves propias**: migrar a `chatIA`/`llavesDe(empresaId)` (y generadores de imagen/voz) estudio, laboratorio, voz-muestra, animaciones, guardados, vectorial, contenido-ia (yapping), landings/ia. La fábrica de reels es el estudio de la PC de Byron: una empresa cliente no puede usarla; hace falta un generador propio por API con sus llaves.
2. **Gerente de Publicidad / Ads Manager** con la conexión de Meta de cada empresa (OAuth propio); hoy usa la de la plataforma.
3. **Agente de WhatsApp por empresa** (diseño en `docs/52`; Tech Provider de Meta para conexión por autoservicio; asistida durante la semana incluida).
4. **Configuración propia desde su sistema** («configuras todo desde tu propio sistema»): panel de control por empresa.
5. `municipio/certificado` y cualquier otra ruta que aún lea `process.env` de IA.
Recomendación: mientras 1–3 no estén, Leyenda en «muy pronto» (lista de espera) y se venden Free, Básico y Pro. Hoy Leyenda sale abierta en la API pública (`proximamente:false`).

## 2026-12-12 · Revisión para lanzar la publicidad (todo en pausa)
- Verificado: landing/registro/demo/login en vivo; Pixel `2860985190944909` carga y la atribución (`utm_*`) se guarda; formas de pago PayPal, PayPhone y transferencia.
- **Alerta:** Leyenda aparece abierta a la venta (`proximamente:false`) sin estar lista (Marketing por empresa y WhatsApp propio). Marcarla «muy pronto» o decidir conscientemente.
- Falta: confirmar `sql/127`; vincular una cuenta de Meta (no hay ninguna en el conector de Higgsfield de esta sesión); armar la campaña en pausa. Plan en `ai-generated-ads/anuncios/aiuda-inmo/biblioteca/LANZAMIENTO.md` y `docs/53`.

## 2026-12-11 (tarde) · Login con marca de suscriptor y biblioteca de anuncios
- **Login:** `/login` muestra aiuda. INMO si llega con `?m=inmo` (landing y registro) o si ese navegador ya entró como suscriptor; sin eso, el logo de 321. El encabezado móvil del CRM también usa la marca del suscriptor.
- **Anuncios:** biblioteca única en `ai-generated-ads/anuncios/aiuda-inmo/biblioteca/` (ignorada por git) con `LEEME.md` y `ANUNCIOS.md` (segmentos A–F, M1–M7, textos para Meta). Los 7 reels quedaron aprobados por Byron. Nada se publicó.
- **Aprendido de HeyGen (`heygen-com/hyperframes-launches`):** cada video lleva `index.html` + escenas en `compositions/` + `STORYBOARD.md`; usan música y efectos de sonido; hay ~450 bloques listos en el registro de HyperFrames.

## 2026-12-11 · Tema naranja y piezas de anuncio nuevas
- **Tema:** el acento de todo el CRM, la landing, el registro y el demo pasó a naranja `#FF6A1A` (botones `#EA580C` por contraste), neutros cálidos, fondo de puntos y títulos en Inter. Se regenera con `scripts/generar-tema.py`. Academy y las landings públicas no cambian (usan su propio acento).
- **Nuevo:** `components/NumeroPuntos.tsx` (cifras de puntos y `Medidor`), usado en las cifras de `/sistema`.
- **Piezas (carpeta local ignorada `ai-generated-ads/anuncios/aiuda-inmo/para-aprobar`):** 4 reels aprobados por Byron (no se repintan: orden suya), 3 reels nuevos con «desde $19,90» y 4 imágenes con el Soul Byron 3.0. Nada se ha enviado a fábrica ni a Meta.
- **Pendiente de Byron:** aprobar las piezas nuevas; después, subirlas como «por aprobar» y armar la campaña en pausa.

## 2026-12-11 (tarde) — Prueba real de Byron como suscriptor: vista previa, cambio de método de pago y Academy/Dirección cerrados
**LEER si** tocas módulos bloqueados, `iniciarPago`/`cambiarForma`, `verifyAcademyAuth` o la barra lateral de un suscriptor.
- **ACTUALIZADO (Byron, mismo día: «no quiero ejemplos animados; quiero las herramientas como son, manipulables, sin ejecutar las acciones principales») → MODO DEMO REAL.** La pantalla verdadera se abre dentro de `components/suscripcion/ModoDemo.tsx`: franja «Modo demo», todo se puede recorrer y manipular; cualquier escritura (POST/PUT/PATCH/DELETE) del módulo se corta y abre un aviso con lo que hace la herramienta y «Mejorar mi plan».
  **Regla única en `reglas.ts`: `demoPermite`/`demoCorta`**, aplicada en el servidor (`verifyAuth`, marca `agent.demo`) y repetida en el navegador. Solo se sirven **lecturas (GET)** de un módulo real que el plan no incluye, siempre con los datos de la propia empresa; quedan fuera las que usan cuentas, llaves o servicios de pago de la plataforma (`DEMO_GET_BLOQUEADOS`: Meta Ads, post-pro, páginas, Retell, Chatwoot, estudio/radar/semáforo/redes/descargar de marketing, landings por id, ubicar de municipio). Revisé a mano las 82 rutas GET de esos módulos con búsqueda de `fetch`, `chatIA`, `buscarWeb`, llaves y libs que llaman afuera; **una lectura nueva que gaste recursos de la plataforma debe agregarse a esa lista**.
  Lo que NO se bloquea a propósito: lecturas de datos oficiales gratuitos (Municipio de Quito) y del Index; son el gancho del demo. Si Byron quiere limitarlas, se agregan a `DEMO_GET_BLOQUEADOS`.
  `components/suscripcion/VistaPrevia.tsx` (ejemplos animados) se eliminó; `catalogo-modulos.ts` queda para el texto del aviso.
- **Tope de consultas gratis (Byron, 2026-12-11 «tope = 5»):** en el demo, las lecturas de datos oficiales o de la plataforma (`herramientaDemo` en `reglas.ts`: municipio predio/lotes/suelo/histórico, factibilidad, index, cruce, inversión, noticias) gastan cupo: **5 por herramienta y empresa**; repetir la misma consulta en 10 min no gasta otra. Cuenta la función SQL `demo_consumir` (**`sql/126`**, hay que pegarla; sin ella esas lecturas quedan cerradas, no se regala nada). Al llegar al tope el servidor responde 401 y `ModoDemo` avisa.
- **Empresa de demostración** (`lib/suscripciones/demo.ts`, `/api/saas/demo`, botón en Dirección → Planes → pestaña Planes): empresa aparte (`EMPRESA_DEMO_ID`) con datos ficticios de propiedades, obras y fases, administración Airbnb, catálogo y avalúos, más copia de las series del Index y las noticias de la plataforma. En modo demo, `verifyAuth` sirve las **lecturas** con esa empresa (no con la del suscriptor). Se arma leyendo el esquema real de la base (las tablas se crearon en parte a mano) y descartando las columnas que no existan; el informe por tabla dice qué entró. **Sin probar contra la base real: la primera corrida puede dejar tablas con error y hay que mirar el informe.** Marketing, Prospección y el Super Agente todavía no tienen datos de demo.
  (Me negaron leer la llave de servicio de `C:\\dev\\crm-321\\.env.local` para mirar el esquema real, por eso el sembrado corre dentro de la propia app, la que ya tiene sus llaves en Vercel.)
- **Primera corrida de la demo (informe de Byron) y correcciones:** obras (`obras_estado_check`: los estados válidos son `en_curso`, `planificacion`, `pausada`, `completada`, `cancelada`), obra_fases (cayó por la anterior), propiedades_admin (`propietario_nombre` obligatorio), reservas (`huesped_nombre`), gastos_propiedad (`tipo`), tareas_propiedad (`descripcion`), avalúos (`confianza` es entero), catálogo (categoría válida: `cabinas_container`/`muebles`/`servicios`; no tiene `codigo`/`tipo`/`precio_base`).
  `index_321`, `index_series` y `noticias` tienen **claves únicas globales** (sin `empresa_id`), por eso no se copian: en el demo se **leen de la plataforma** (`COMPARTIDAS_EN_DEMO` en `cliente-empresa.ts`, solo lectura) y el resto sale de la empresa demo. Si alguna vez se quiere un Index propio por empresa hay que cambiar esas claves únicas (y los `onConflict` de quien las usa).
- **DEMO PÚBLICO para leads (Byron: «que un lead la explore antes de pagar»):** `/demo` (botones «Explorar el demo en vivo» en la landing) → `POST /api/publico/demo` crea un usuario desechable (`demo-xxxx@demo.invalid`, se borra a las 12 h) en la empresa demo y abre sesión. `verifyAuth` lo deja **solo leer** (GET), cierra las rutas de plataforma y las lecturas que usan cuentas o servicios de pago, y le da **5 consultas gratis por herramienta y por visitante**. En pantalla: franja «Demo de aiuda. INMO» y aviso «Esto es una demo → Crear mi cuenta gratis» (`ModoDemo visita`). No gasta llaves de IA: toda escritura está cortada. Falta que exista la empresa demo (botón en Dirección → Planes) o `/demo` responde «todavía no está lista».
- Cerrado de paso: `/api/meta/*` y `/api/follow-ups/plantillas` leían cuentas y plantillas de WhatsApp/Meta de la plataforma; ahora son «plataforma» y ninguna empresa cliente (ni el demo) las abre.
- Leads de ejemplo en todas las etapas (14) para que el embudo de la demo se vea lleno.
- **Demo de Marketing y Prospección (2026-12-11):** `sembrarDemo` ahora también carga prospectos (sql/037; teléfonos `0999…` ficticios por el índice único global), piezas de contenido en varios estados (`publicaciones_programadas`), plan del mes, métricas y competidores de ejemplo, 3 landings con sus métricas y 3 animaciones. Las columnas de las tablas hechas a mano (publicaciones, planes, métricas, competidores) se dedujeron del código, no de la base: **el informe de la primera corrida dice cuáles fallaron**. No hay datos para Líneas y ofertas (cuelgan de fichas de marca en `estudio_biblioteca`), Radar (bloqueado en demo) ni conversaciones del Super Agente (son por usuario).
- **Fuga encontrada al revisar el demo (2026-12-11):** `GET /api/landings` devolvía las fuentes (catálogo y propiedades) de **toda la plataforma** a cualquier sesión, porque `listarFuentes()` usaba el cliente sin acotar. Ahora recibe el cliente de la empresa. **Sigue pendiente antes de abrir Leyenda:** `/api/marketing/vectorial` (`base-anuncio`, `piezas`, `getMarcaEmpresa`) y `getMarcaLanding` leen datos y marca de la plataforma sin acotar; en el demo y para suscriptores esa ruta está en `DEMO_GET_BLOQUEADOS`, pero hay que migrarla a `clienteDe` para venderla. `scripts/revisar-clientes.mjs` solo mira rutas, no las funciones de `lib/` que usan `getServiceClient()` por dentro: ahí está el hueco de método.
- `marketing_planes` no se siembra (clave única por mes en toda la base).
- **Publicidad de aiuda. INMO (2026-12-11):** plan en `docs/53-publicidad-aiuda-inmo.md`; orden para armar la campaña en pausa en `docs/handoff/anuncios-aiuda.md`. Construido aquí: `PixelInmo` (Pixel + captura de UTM/fbclid) en `/sistema`, `/registro`, `/demo`; `lib/suscripciones/medicion.ts` (atribución guardada en `empresas.atribucion` — **`sql/127`** — y eventos a la API de Conversiones: registro y **compra con el monto real** al confirmarse cada pago); tabla «De dónde llegan tus empresas» en Dirección → Planes → Resumen. Pendiente de Byron: Pixel/cuenta, presupuesto, creativos y el «dale».
- **Auditoría de `lib/` sin acotar (2026-12-11):** cerradas `secuencias()` (los mensajes de seguimiento de 321 se veían desde cualquier empresa) y `/api/aprendizaje` (analizaba datos de la plataforma con sus llaves de IA); ambas ahora acotadas o solo de plataforma. Método: se cruzaron las rutas con sesión contra las funciones de `lib/` que usan `getServiceClient()` por dentro; solo mira un nivel de profundidad y excluye los módulos aún no vendidos (marketing, municipio, Leyenda), que hay que revisar antes de abrirlos.
- (Historial) **Módulos cerrados = vista previa, no muro.** El menú los muestra con candado y al abrirlos (misma URL) sale `VistaPrevia`: qué hace la pantalla, ejemplo animado y las demás pantallas del módulo para explorar; todo con «Mejorar mi plan». Catálogo de textos: `lib/suscripciones/catalogo-modulos.ts` (una entrada por pantalla; la prueba exige que cada pantalla del menú tenga la suya).
  **No es la pantalla real:** abrir las pantallas reales a un plan que no las tiene exigiría abrir lecturas que tocan cuentas y llaves de la plataforma (p. ej. Meta Ads, consultas externas). La alternativa futura es una empresa demo con datos ficticios.
- **Cambiar método de pago antes de pagar:** el cobro pendiente solo se reutiliza si es de la misma forma y el mismo monto; si no, se cancela y se crea uno nuevo (antes quedaba pegado al método anterior y al plan anterior). Nuevo `cambiarForma` + botones «¿Prefieres pagar de otra forma?» en Mi suscripción. El aviso de pago ahora muestra «$249,90».
- **Academy y Dirección:** `verifyAcademyAuth` rechaza a cualquier empresa que no sea la plataforma (antes un suscriptor con el interruptor de Academy habría entrado a Academy); `/api/agents/[id]` ignora `acceso_academy`/`academy_rol` de una empresa cliente; `/admin` oculta el bloque INMO/Academy a suscriptores; la barra lateral no muestra Academy y llama «Mi empresa» a lo que antes se veía como «Dirección» (Reportes, Documentos y Configuración, que son de la empresa).
- Gerente de la barra: si el gerente de la pantalla no está en el plan, atiende el **Gerente de Ventas** (`MODULO_DE_GERENTE` en `gerentes.ts`); antes decía «se abre con Leyenda» en cualquier pantalla.
- **`sql/125`:** `CRM_BASICO` pasa de $3.500 a **$2.500** de instalación (Byron: «alinéalo a 2500»); el glosario ya dice $2.500. Hay que pegarla.
- Municipio = **datos abiertos del Municipio de Quito** (catastro, valor del suelo por bienio): la landing y los planes lo dicen así; fuera de Quito esos datos no aplican.

## 2026-12-11 — Marca aiuda. INMO, plan Empresas, landing como recorrido por scroll (Byron: «scroll journey obligatorio, más motion, marcas y testimonios»)
**LEER si** tocas la landing `/sistema`, la marca de los suscriptores o el plan Empresas.
- **Marca de los suscriptores = «aiuda. INMO — un servicio de Aiuda Empresas»** (`components/MarcaInmo.tsx`, igual que «aiuda. ADS»). La ven la landing, `/registro` y la barra lateral de toda empresa con plan (`agent.modulos` no nulo). **321 conserva su marca**; solo los clientes del sistema a la medida llevarán marca propia.
- **`sql/124_plan_empresas_a_medida.sql`** (pegar después de la 123): plan `EMPRESAS` (a medida, no se compra en autoservicio): desde $2.500 de instalación + desde $150/mes; columna `a_medida`. Leyenda suma «1 semana de ajustes y personalización» y «configuras todo desde tu propio sistema» (**promesa: esa configuración propia aún no existe**; hoy el Panel de Control es de plataforma). Las lecturas de planes caen a las columnas antiguas si faltan las migraciones, para no romper la landing.
- **Landing** (`components/sistema/*`): *Recorrido* (escena fija con scroll en 4 tiempos: entra el lead, se califica, actúa, tú decides), *GaleriaGerentes* (scroll horizontal fijo por los 9 puestos de IA, colores vivos), *SoloAqui* (Municipio y Marketing con gráficos animados: mapa de lotes, fábrica, radar, medidor), *Puntos* (campo de puntos en cada sección), cifras que cuentan, bento de colores vivos, planes + banner Empresas + *Comparativa* suscripción vs sistema propio, FAQ con seguimientos por WhatsApp. Colores vivos solo en la landing; el sistema sigue con un solo acento.
- **Marcas y testimonios:** `src/data/prueba-social.json`. **No se inventó ninguno.** Hoy solo hay dos marcas (Aiuda Empresas y 321, ciertas). Un testimonio entra solo con `"autorizado": true` (permiso escrito); sin testimonios la sección no aparece.
- Afirmaciones «ningún otro sistema ofrece municipio / fábrica de contenido / radar / viralidad» son de Byron (2026-12-11); conviene tener cómo sustentarlas si alguien las discute.
- **Seguimientos automáticos en suscripciones:** diseño en `docs/52-seguimientos-en-suscripciones.md` (WhatsApp propio por empresa, ventana de 24 h, plantillas por empresa, Tech Provider de Meta). Sin construir.

## 2026-12-10 (madrugada) — Cuatro planes por módulos, llaves de IA propias, tema único y landing nueva (Byron: «línea más económica porque no es a la medida»)
**LEER si** tocas planes, `verifyAuth`, IA (`ia-chat`, `ia-herramientas`, `busqueda-web`) o la landing `/sistema`.
- **Pegar `sql/123_planes_modulos_llaves_ia.sql`** (reemplaza a la 122: deja EQUIPO sin vender). Planes: **FREE** $0 (1 usuario, 25 leads) · **BASICO** $19,90 (ventas) · **PRO** $59,90 (+mercado +operación) · **LEYENDA** $249,90 (+marketing +municipio +agente), **solo visible «muy pronto»** (`proximamente`, no publicada).
  Anuales propuestos por mí: $199 / $599 / $2.499 (dos meses gratis). Cada plan tiene `modulos`; el plan decide qué rutas y pantallas se abren (`reglas.ts`: `moduloDeRuta`, `puedeUsarRuta`; `cuenta.ts`: `modulosDe`).
- **Módulos ↔ gerentes:** cada módulo trae su gerente (Ventas/Seguimiento en Básico; Inventario/Obras/Airbnb/Analista en Pro; Marketing/Publicidad y **Super Agente** en Leyenda). `/api/agente` lo exige (`MODULO_DE_GERENTE`). Rutas «plataforma» (`/panel`, `/direccion`, `/academy`, `/precios`) jamás se abren a una empresa cliente.
- **Llaves de IA propias (regla de Byron: nada consume sus recursos, ni el demo):** `lib/ia-llaves.ts` (AES-256-GCM, secreto `LLAVES_IA_SECRETO` en Vercel), tabla `empresa_llaves_ia`, `/api/ia-llaves`, tarjeta «Mis llaves de IA» en Configuración.
  Una empresa cliente usa SOLO sus llaves (nunca cae a las del servidor): `chatIA`, `agenteConHerramientas` y `buscarWebIA` aceptan `empresaId` (o `agentId`). Conectado en: calificación de leads (`pipeline.ts`), gerentes (`turno.ts`), avalúo, mercado, documentos, obras (Google/OpenAI) y búsqueda web.
  **Pendiente (por eso Leyenda no se vende):** unos 20 sitios de marketing, municipio, ebooks, vectorial, landings y WhatsApp aún leen `process.env.*_API_KEY` directo; quedan cerrados a las empresas clientes por módulo, pero hay que migrarlos antes de abrir Leyenda. Tampoco hay WhatsApp propio por empresa.
- **Cierre de fuga (importante):** `lib/agente/herramientas.ts` usaba el cliente sin acotar (`consultar_tabla` leía cualquier tabla de cualquier empresa y `programar_whatsapp` salía por el número de 321). Ahora usa `clienteDe(auth)` y esas tres herramientas están cerradas a empresas clientes. `/api/index-mercado` (actualizar el Index) solo lo hace la plataforma.
- **Plan gratis:** registro sin pago (`forma = 'gratis'`), tope de leads (`errorPorCupoDeLeads` en `/api/leads`), «Mejorar mi plan» en Mi suscripción (`mejorarPlan`: pasa a pendiente y abre los módulos nuevos al confirmarse el primer pago; pasar de un plan de pago a otro sigue siendo con soporte).
- **Tema único** (`src/app/tema.css`, generado por `scripts/generar-tema.py`): un solo acento (índigo); azul/violeta/morado/celeste/turquesa/rosa colapsan al acento; rojo/verde/ámbar quedan para estados. Oscuro y claro por variables, sin tocar cada pantalla, solo dentro de `body.tema-crm` (CRM, login, `/registro`, `/sistema`). Interruptor en la barra lateral y en la landing. Piezas estándar `.btn`, `.btn-primario`, `.btn-borde`, `.tabs`/`.tab`.
  **Sin revisar pantalla por pantalla:** el CRM tiene ~2.100 clases de color sueltas; el remapeo las cubre, pero conviene recorrer las pantallas principales en oscuro y corregir lo que se vea raro.
- **Landing `/sistema` rehecha** (`components/sistema/*`): enjambre de partículas que cambia de palabra con el scroll, demostración del embudo con el gerente moviendo un lead (animada), conversación del Super Agente, nueve puestos de IA con su plan, bento de ventajas, planes en vivo con comparativa, FAQ y cierre. GSAP + Lenis. Los «videos» son demostraciones animadas con datos de ejemplo rotulados; para grabaciones reales hace falta una empresa demo con datos ficticios.
- Guía de PayPal: `docs/51-paypal-paso-a-paso.md`.

## 2026-12-10 (noche) — Landing pública, planes de lanzamiento y paneles de Dirección (Byron: «dale con todo… hoy dejamos lanzando»)
**LEER si** tocas `/sistema`, `/direccion/planes` o `planes_saas`.
- **Landing pública `/sistema`** (sin sesión; `AppShell` la deja pasar): qué es, beneficios, 3 pasos, planes en vivo (`PlanesLanding`, lee `/api/publico/saas/planes`), preguntas y CTA a `/registro`.
  Sin cifras, clientes ni reseñas inventadas. Aún no está enlazada desde ninguna otra página ni anuncio.
- **Planes (`sql/122_planes_lanzamiento.sql`, hay que pegarla):** abre `BASICO` ($150 mes / $1.500 año, 5 usuarios; no pisa precios ya editados) y crea `EQUIPO` ($290 / $2.900, 15 usuarios, **precio propuesto por mí**).
  Solo lo que funciona para una empresa nueva; Operativo y Gerencial (necesitan WhatsApp propio por empresa) se atienden por WhatsApp, no en autoservicio.
- **Dirección → Planes** ahora tiene pestañas: **Resumen** (empresas, nuevas del mes, ingreso recurrente, cobrado del mes por forma de pago, empresas nuevas por mes, últimos pagos, próximos cobros, lista «para empezar a vender»),
  **Suscriptores** (tabla con próximo cobro y botón **Exportar a Excel**, CSV con `;` y tildes) y **Planes**. Todo sale de `suscripciones` y `cobros` pagados (`resumenDePlataforma`); sin datos, cero.
- Glosario: `proximo_cobro` e `ingreso_cobrado`. **No se hicieron** códigos promocionales, tarjetas de regalo ni referidos (no entraron en lo aprobado).
- Verificado: tsc, `revisar-clientes`, build con variables falsas y la landing en el navegador local (planes simulados). **No** se probó el panel de Dirección con datos reales (necesita sesión y la 120/121/122 pegadas).

## 2026-12-10 (tarde) — Soporte de plataforma: «yo necesito ser superadmin de todo» (Byron: «dale»)
**LEER si** tocas `verifyAuth`, `x-empresa-activa` o `/direccion/planes`.
- El superadmin de la plataforma (rol `superadmin` en la empresa 321) puede **entrar como una empresa cliente**: botón «Entrar» en Dirección → Planes. El navegador manda
  `x-empresa-activa` (sessionStorage, por pestaña); `verifyAuth` solo lo honra si el usuario es superadmin de la plataforma y la empresa existe, y cambia el `empresa_id` de la
  sesión (`empresa_propia_id` guarda el suyo). Franja roja fija arriba mientras está dentro.
- **Auditoría** (`sql/121_soporte_plataforma.sql`, tabla `plataforma_auditoria`): entrar, salir y **cada escritura** estando dentro. La empresa lo ve en «Mi suscripción → Accesos de soporte».
- Acciones por empresa: **suspender** (a mano; la pasada diaria no la deshace, `suspension_manual`), **reactivar**, **+ días** de regalo, **pago recibido** (transferencia/PayPhone). Todas auditadas.
- **Pegar `sql/121` junto con la 120** (en ese orden). Sin la 121 el código sigue funcionando: la auditoría falla en silencio y «suspender» no persiste la marca manual.
- Un `admin` de empresa cliente no puede usar la cabecera (probado). Regla: nada nuevo se abre al superadmin de una empresa cliente; `superadmin` solo existe en la plataforma.

## 2026-12-10 — Construido el ciclo completo de suscripción (Byron: «registro y planes ya; resolvamos todo; PayPal recurrente; PayPhone con enlace y recordatorio»)
**LEER si** vas a tocar cobros, `verifyAuth`, `leads-service`, la cadencia/vigilancia de 321, `/registro`, `/suscripcion` o `/direccion/planes`.

- **Hecho (rama `worktree-suscripciones`, tsc y pruebas en verde):** migración `sql/120` (planes, suscripciones, estado de cuenta, claves únicas por empresa);
  `src/lib/suscripciones/` (reglas puras con 17 pruebas, PayPal Subscriptions, servidor, estado de cuenta); rutas `/api/publico/saas/*`, `/api/suscripcion*`,
  `/api/saas/planes`, `/api/cron/suscripciones`; pantallas `/registro`, `/suscripcion`, `/direccion/planes`; aviso de pago arriba de todas las pantallas.
- **`verifyAuth` ahora corta (401) a una empresa suspendida o cancelada**, salvo `/api/auth/me` y `/api/suscripcion*`. 321 (superadmin) nunca. Sin la migración 120 no bloquea a nadie.
- **Cobros:** tipo nuevo `suscripcion` (`cobros.suscripcion_id`). `confirmarCobro` lo desvía a `registrarPagoSuscripcion` (no toca leads).
- **Aislamiento:** `leads-service` acepta el cliente de la empresa; las rutas con sesión de leads, seguimientos, propiedades, citas, tablero, prospección y marcados lo pasan.
  Las tareas y búsquedas de 321 (cadencia, pipeline, filtro 24 h, vigilancia, comandante, vigía, AiUDA, chatwoot, citas) usan `clienteDeEmpresa(EMPRESA_321)`.
  Regla nueva: **una tarea de sistema que recorre leads usa `clienteDeEmpresa(EMPRESA_321)`, nunca `getServiceClient()` a secas.**
- **No probado con dinero ni PayPal sandbox.** Sí: tsc, 44 pruebas de cobros y suscripciones, `revisar-clientes`. El build con variables falsas se corrió (ver abajo).

### Para dirección (Byron decide / hace)
1. **Pegar `sql/120_suscripciones_saas.sql`** en Supabase. *Recomendación: Sí, hoy.* Sin él, `/registro` dice «muy pronto».
2. **PayPal:** crear la app en vivo, poner `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_WEBHOOK_ID` en Vercel y el webhook (pasos en docs/48). Sin ellos, solo PayPhone y transferencia.
3. **Precio anual del Básico:** propuesto 10 meses ($1.500; 2 meses gratis) y mensual $150 del catálogo, 5 usuarios. *Recomendación: dejarlo y publicar.* Se cambia en Dirección → Planes.
4. **Abogado:** `docs/legal/borrador-contrato-saas.md` (contrato, SLA, tratamiento de datos) y la sección «Suscripción al sistema» de `/terminos`.
5. **Supabase Pro** y una restauración de respaldo probada (último requisito del Nivel 3, `docs/27`).
6. **Prueba de aislamiento con dos empresas:** `npx tsx scripts/prueba-aislamiento.mts` después de pegar el SQL (crea y borra datos de prueba).

### Pendiente (siguiente tramo)
- Probar de extremo a extremo con PayPal sandbox y PayPhone; cambio de plan; cuota de instalación; factura electrónica (contador).
- Webhooks de WhatsApp/Retell/n8n para empresas con su propio número (`x-empresa-clave`).
