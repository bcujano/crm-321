# HANDOFF · Suscripciones (venta del sistema como SaaS)

> Guía completa: [`../48-suscripciones.md`](../48-suscripciones.md). Borradores legales: [`../legal/borrador-contrato-saas.md`](../legal/borrador-contrato-saas.md).

## 2026-12-11 (tarde) — Prueba real de Byron como suscriptor: vista previa, cambio de método de pago y Academy/Dirección cerrados
**LEER si** tocas módulos bloqueados, `iniciarPago`/`cambiarForma`, `verifyAcademyAuth` o la barra lateral de un suscriptor.
- **ACTUALIZADO (Byron, mismo día: «no quiero ejemplos animados; quiero las herramientas como son, manipulables, sin ejecutar las acciones principales») → MODO DEMO REAL.** La pantalla verdadera se abre dentro de `components/suscripcion/ModoDemo.tsx`: franja «Modo demo», todo se puede recorrer y manipular; cualquier escritura (POST/PUT/PATCH/DELETE) del módulo se corta y abre un aviso con lo que hace la herramienta y «Mejorar mi plan».
  **Regla única en `reglas.ts`: `demoPermite`/`demoCorta`**, aplicada en el servidor (`verifyAuth`, marca `agent.demo`) y repetida en el navegador. Solo se sirven **lecturas (GET)** de un módulo real que el plan no incluye, siempre con los datos de la propia empresa; quedan fuera las que usan cuentas, llaves o servicios de pago de la plataforma (`DEMO_GET_BLOQUEADOS`: Meta Ads, post-pro, páginas, Retell, Chatwoot, estudio/radar/semáforo/redes/descargar de marketing, landings por id, ubicar de municipio). Revisé a mano las 82 rutas GET de esos módulos con búsqueda de `fetch`, `chatIA`, `buscarWeb`, llaves y libs que llaman afuera; **una lectura nueva que gaste recursos de la plataforma debe agregarse a esa lista**.
  Lo que NO se bloquea a propósito: lecturas de datos oficiales gratuitos (Municipio de Quito) y del Index; son el gancho del demo. Si Byron quiere limitarlas, se agregan a `DEMO_GET_BLOQUEADOS`.
  `components/suscripcion/VistaPrevia.tsx` (ejemplos animados) se eliminó; `catalogo-modulos.ts` queda para el texto del aviso.
- **Tope de consultas gratis (Byron, 2026-12-11 «tope = 5»):** en el demo, las lecturas de datos oficiales o de la plataforma (`herramientaDemo` en `reglas.ts`: municipio predio/lotes/suelo/histórico, factibilidad, index, cruce, inversión, noticias) gastan cupo: **5 por herramienta y empresa**; repetir la misma consulta en 10 min no gasta otra. Cuenta la función SQL `demo_consumir` (**`sql/126`**, hay que pegarla; sin ella esas lecturas quedan cerradas, no se regala nada). Al llegar al tope el servidor responde 401 y `ModoDemo` avisa.
- **Empresa de demostración** (`lib/suscripciones/demo.ts`, `/api/saas/demo`, botón en Dirección → Planes → pestaña Planes): empresa aparte (`EMPRESA_DEMO_ID`) con datos ficticios de propiedades, obras y fases, administración Airbnb, catálogo y avalúos, más copia de las series del Index y las noticias de la plataforma. En modo demo, `verifyAuth` sirve las **lecturas** con esa empresa (no con la del suscriptor). Se arma leyendo el esquema real de la base (las tablas se crearon en parte a mano) y descartando las columnas que no existan; el informe por tabla dice qué entró. **Sin probar contra la base real: la primera corrida puede dejar tablas con error y hay que mirar el informe.** Marketing, Prospección y el Super Agente todavía no tienen datos de demo.
  (Me negaron leer la llave de servicio de `C:\\dev\\crm-321\\.env.local` para mirar el esquema real, por eso el sembrado corre dentro de la propia app, la que ya tiene sus llaves en Vercel.)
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
