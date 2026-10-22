# Auditoría técnica, FODA y plan de mejora continua (2026-10-21)

Objetivo: que CRM 321 sea **vendible a otras inmobiliarias (SaaS)** y **defendible ante programas de
startup visa** (Canadá SUV, EE. UU. vía O-1/E-2/EB-2 NIW/International Entrepreneur Parole, Chile, España,
Reino Unido Innovator Founder, etc.). Todo lo que sigue sale de leer el repo; las cifras son conteos reales.

## 1. Radiografía

| Métrica | Valor |
|---|---|
| Archivos TS/TSX en `src/` | 469 (≈ 82 000 líneas) |
| Rutas API | 157 |
| Usos de `getServiceClient` (salta RLS) | 395 |
| `any` / `as any` | 902 |
| Pruebas automáticas | 0 |
| CI (`.github/workflows`) | no existe |
| Linter (ESLint) | no configurado |
| Columna de empresa (`empresa_id`/tenant) | 0 tablas |
| Referencias fijas a «321 / Byron / archlab» en código | ≈ 390 |
| Archivos > 1 000 líneas | 7 (el mayor: `admin-airbnb/[id]/page.tsx`, 3 011) |
| Commits | 50 |

## 2. Hallazgos (por gravedad)

### Críticos — antes de mostrarle el sistema a nadie
1. **Clave `service_role` de Supabase escrita en el repo**: `scripts/migrate.py:13` (desde el commit `108ff8e`).
   Da acceso total a la base saltando RLS. **Rotarla ya en Supabase** (Settings → API → JWT secret / nuevas claves),
   actualizar Vercel/Railway/n8n y borrar la línea. Borrarla del archivo no basta: queda en el historial de git.
2. **No es multiempresa.** Ninguna tabla tiene `empresa_id`. Hoy solo se puede «vender» instalando una copia
   completa (Supabase + Vercel + n8n) por cliente. Para SaaS real hace falta tenant en todas las tablas + RLS por tenant.
3. **La seguridad depende solo del código de cada ruta.** 395 llamadas usan la clave de servicio; si una ruta olvida
   `verifyAuth` o filtra mal, se exponen datos de todos. Ejemplo: `GET /api/leads` trae **todos** los leads y luego
   filtra por agente en memoria (`src/app/api/leads/route.ts:18`) → lento al crecer y frágil. El filtro debe ir en la consulta y, idealmente, en RLS.

### Altos — bloquean una venta seria o una due diligence
4. **Cero pruebas y cero CI.** Ningún `npm test`, ningún flujo que corra `tsc` + `next build` al subir. Cualquier
   inversionista/evaluador técnico lo marca primero.
5. **Datos de la empresa escritos en el código** (≈ 390 menciones a 321/Byron/archlab, p. ej. `BASE` por defecto en
   `src/app/api/academy/pagar/[id]/route.ts`). Contradice la regla «Producto replicable» del propio `CLAUDE.md`.
6. **Dependencias con riesgo:** `xlsx@0.18.5` (SheetJS en npm, abandonado, con CVE de prototype pollution y ReDoS) → pasar a
   la versión del CDN de SheetJS o a `exceljs`. Hay versiones con `^` en todo `package.json`; fijar con lockfile en CI (`npm ci`).
7. **Infraestructura de plan gratis**: Supabase con Disk IO limitado ya se cayó (27-sep). Sin respaldos verificados,
   sin monitoreo de errores (Sentry o similar) ni de disponibilidad.
8. **Migraciones manuales** (`sql/NNN_*.sql` pegadas a mano, numeración arranca en 003, más `supabase/schema.sql` aparte).
   No hay forma de recrear una base nueva de cero con un comando → imposible incorporar clientes rápido.

### Medios — calidad y mantenimiento
9. 902 `any`: el tipado no protege justo donde más importa (respuestas de Supabase/Meta/Retell). Generar tipos con `supabase gen types`.
10. Archivos gigantes (3 000 líneas) mezclan UI, reglas y llamadas: partir por componente/hook/servicio.
11. Rutas públicas (`/api/publico/*`, `/api/academy/publico/*`, `catalogo-publico`) sin límite de peticiones visible
    salvo en `publico/lead`: riesgo de spam de leads y de gasto de IA. Añadir rate limit (Upstash/Vercel KV) y captcha invisible.
12. Cumplimiento: no hay política de privacidad / consentimiento visible ligado a la **LOPDP de Ecuador** (y GDPR/CCPA si
    se vende fuera). Se guardan teléfonos, emails, `fbp/fbc` de Meta y grabaciones de llamadas (Retell).
13. Factor bus = 1: un solo desarrollador, el conocimiento vive en `docs/` (bien escrito, pero con partes desactualizadas, según el propio `CLAUDE.md`).

### Lo que está bien (y conviene mostrar)
- Webhooks firmados: Retell (`Retell.verify`), Twilio (`firmaTwilioValida`), Hotmart (hottok), crons con `CRON_SECRET`.
- Reglas de producto originales y defendibles: «ningún número lo escribe un LLM» (C), «fuente del dato» con enlace (F),
  glosario + lecturas interpretadas (A, B). Esto es **IA explicable** aplicada a bienes raíces: es el núcleo innovador para una visa.
- Amplitud: CRM + agente WhatsApp/voz IA + ads Meta + avalúos + factibilidad + academia + catálogo. Documentación extensa.
- Sin `dangerouslySetInnerHTML`, TypeScript estricto en el resto, estructura App Router clara.

## 3. FODA

| | Positivo | Negativo |
|---|---|---|
| **Interno** | **Fortalezas**<br>• Producto real en producción con datos y clientes propios (321).<br>• IA explicable: números trazables a su fuente, sin alucinación.<br>• Integraciones difíciles ya resueltas (Meta Ads v22, WhatsApp, Retell voz, Twilio, PayPhone, Hotmart).<br>• Conocimiento de dominio: avalúos, marco legal ecuatoriano, factibilidad.<br>• Costo de operación bajo. | **Debilidades**<br>• Monoempresa; datos de 321 fijos en código.<br>• Clave de servicio expuesta en git.<br>• 0 pruebas, 0 CI, 902 `any`.<br>• Infra de plan gratis, sin monitoreo ni respaldos probados.<br>• Migraciones manuales, onboarding de cliente no automatizable.<br>• Un solo desarrollador. |
| **Externo** | **Oportunidades**<br>• LatAm: inmobiliarias pequeñas/medianas sin CRM con IA en español.<br>• Agentes IA de WhatsApp/voz son tendencia con demanda pagada.<br>• Programas de visa/aceleración valoran IA aplicada + tracción medible.<br>• Vender módulos sueltos (avalúo, factibilidad, academia) como add-ons. | **Amenazas**<br>• Competidores con capital (Wasi, Tokko Broker, HubSpot, Follow Up Boss, Lofty).<br>• Dependencia de APIs de terceros (Meta cambia reglas, costos de LLM).<br>• Fuga de datos personales → sanción LOPDP y reputación.<br>• Due diligence técnica fallida por deuda técnica. |

## 4. Startup visa: qué piden y qué falta

| Programa | Requisito clave | Estado |
|---|---|---|
| Canadá Start-up Visa | Carta de apoyo de organización designada (incubadora/aceleradora/ángel/VC), ≥10 % del capital por fundador, idioma CLB 5 | Falta: entidad, pitch, métricas, incubadora |
| EE. UU. (no existe «startup visa»): IE Parole, O-1A, E-2 (si hay tratado), EB-2 NIW | Inversión calificada de inversionistas de EE. UU., tracción, mérito/impacto nacional | Falta: entidad en EE. UU., inversión, evidencias |
| Reino Unido Innovator Founder | Aval de un *endorsing body*: innovación, viabilidad, escalabilidad | Falta: plan de negocio + escalabilidad demostrable |
| España (Ley de Startups) / Chile (Start-Up Chile) | Proyecto innovador y escalable evaluado por ENISA / CORFO | Más accesibles a corto plazo |

En todos, el evaluador busca: **innovación** (tienen: IA explicable), **escalabilidad** (falta: multiempresa),
**tracción** (falta medirla: MRR, clientes, retención) y **equipo** (falta: cofundador técnico o socio).
Requisitos legales y montos cambian: confirmarlos con un abogado de inmigración antes de aplicar.

## 5. Plan de mejora continua

### Fase 0 — Esta semana (seguridad)
1. Rotar la clave `service_role`, borrar `scripts/migrate.py:13`, leer la clave de variable de entorno.
2. Activar GitHub secret scanning y revisar el historial (`git log -p | grep eyJ`) por otras claves.
3. Respaldos: confirmar PITR/backup de Supabase o volcado diario a almacenamiento externo.

### Fase 1 — 30 días (base de ingeniería)
4. CI en GitHub Actions: `npm ci`, `tsc --noEmit`, ESLint, `next build` en cada push/PR.
5. Pruebas con Vitest para `lib/clasificacion.ts`, `lib/fuente-dato.ts`, `lib/academy/precios.ts`, `economia.ts` (lógica pura, alto valor).
6. Sentry + monitor de disponibilidad; plan Supabase Pro.
7. Rate limit en rutas públicas; filtros de leads en la consulta, no en memoria.
8. Reemplazar `xlsx@0.18.5`.

### Fase 2 — 60–90 días (producto vendible)
9. Multiempresa: tabla `empresas`, `empresa_id` en todas las tablas, RLS por tenant, cliente Supabase con sesión del usuario en lugar de la clave de servicio en rutas de usuario.
10. Sacar marca, precios, teléfonos, dominios y textos a una tabla `configuracion_empresa`.
11. Migraciones con Supabase CLI (`supabase/migrations`), base nueva de cero con un comando; script de alta de cliente.
12. Tipos generados de Supabase; bajar `any` 50 % y partir los 7 archivos > 1 000 líneas.
13. Política de privacidad, términos, consentimiento y exportación/borrado de datos (LOPDP/GDPR).

### Fase 3 — 3–6 meses (startup)
14. Constituir entidad, planes de precio, 3–5 inmobiliarias piloto pagando; tablero de métricas (MRR, churn, leads atendidos por IA, tiempo de respuesta).
15. Pitch deck + documento técnico de la «IA explicable» (posible propiedad intelectual / publicación).
16. Postular a una incubadora designada (Canadá) o programa accesible (Start-Up Chile, ENISA) para obtener la carta/aval.
17. SOC 2-lite: registro de accesos, roles, política de incidentes.

### Ciclo permanente (cada mes)
Medir → revisar (`docs/12-pendientes.md` + este documento) → priorizar 3 mejoras → ejecutar con CI verde → etiquetar versión → registrar en `docs/04-registro-cambios.md`.
Indicadores: pruebas que pasan, `any` restantes, incidentes de seguridad, uptime, clientes activos, MRR.

## 6. Avance (2026-10-22)
- Hecho: clave fuera de `scripts/migrate.py` (falta rotarla en Supabase), pruebas con Vitest, CI en GitHub Actions, límite de peticiones en rutas públicas, `/api/leads` filtra en la consulta, `xlsx` 0.20.3.
- Hecho: `src/lib/empresa.ts` concentra URLs y la identidad de la empresa (nombre, ciudad, WhatsApp, teléfono visible, sitio) en variables de entorno `NEXT_PUBLIC_EMPRESA_*`, `NEXT_PUBLIC_APP_URL`, `ACADEMY_URL`, `DIRECCION_TELEFONO`. Sin definirlas, quedan los valores de 321. Ver `.env.local.example`.
- Pendiente de la fase 2: multiempresa real (`empresa_id` + RLS), migraciones con Supabase CLI, tipos generados, partir archivos grandes, política de privacidad.

## 7. Avance (2026-10-22, segunda tanda)
- `sql/060_multiempresa.sql` (ya aplicada por Byron) (**la pega Byron en el SQL Editor**): tabla `empresas`, 321 como primera, `empresa_id` con valor por defecto en todas las tablas y la función `empresa_del_usuario()`. No cambia el comportamiento actual. Paso 2 pendiente: que el código escriba el `empresa_id` de la sesión y activar políticas por empresa (ejemplo comentado en el archivo; probar primero en una copia).
- `/privacidad` y `/terminos` públicas (LOPDP). **Las debe revisar un abogado** antes de depender de ellas; el correo sale de `NEXT_PUBLIC_EMPRESA_CORREO`.
- Avisos de errores: `src/instrumentation.ts` + `lib/errores.ts`. Definir `ERROR_WEBHOOK_URL` (n8n/Slack/Discord) en Vercel para recibirlos; sin ella solo queda el registro en Vercel Logs.
- Respaldo semanal: **propuesto, sin activar** (pg_dump semanal a un artefacto de GitHub con el secreto `SUPABASE_DB_URL`). Falta que Byron lo apruebe; mientras tanto usar los respaldos de Supabase Pro.
- `scripts/sync-migraciones-cli.mjs` prepara `supabase/migrations` para Supabase CLI.
- Siguen abiertos: tipos generados de Supabase (`supabase gen types`, requiere acceso a la base), Supabase Pro, rotar la clave expuesta, políticas por empresa.

## 8. Avance (2026-10-22, tercera tanda)
- Unido el trabajo local de Byron (32 commits) con `main`; GitHub `main` es la única fuente de producción.
- `sql/061_empresa_id_automatico.sql` (**pendiente de pegar**): alcanza las tablas de las migraciones 056–059, crea `asegurar_empresa_id()` (se llama al final de cada migración nueva) y `tablas_con_empresa()`.
- `lib/cliente-empresa.ts`: cliente acotado a la empresa de la sesión (lectura filtrada, escritura con el `empresa_id` de la sesión). Aplicado a ~60 rutas con sesión. Se apaga solo, sin error, mientras no exista la función de la 061.
- Límites conocidos: webhooks, crons y rutas públicas siguen con el cliente de servicio (una sola empresa); `rpc()` no se acota; claves únicas globales (p. ej. teléfono) aún no son por empresa; RLS en la base sigue sin activar.

## 9. Seguridad de la base (2026-10-22)
- Hallazgo: varias tablas seguían con políticas `using (true)` (leads, catalogo_321, publicaciones, lead_interests…) y otras sin RLS: con la llave pública del navegador se podían leer o escribir por la API REST. La migración 034 cerró solo una parte.
- `sql/062_cerrar_rls_total.sql`: RLS en todas las tablas, sin políticas ni permisos para anon/authenticated, y la función `cerrar_rls()` para tablas futuras. Se verificó en el código que el navegador solo usa Supabase para auth y Storage firmado.
- Aplicada por Byron: 107 tablas con RLS, 48 políticas borradas. Verificado contra producción: con la llave pública, leads, catalogo_321, citas, agents y obras responden «permission denied»; catálogo público, login y privacidad siguen respondiendo 200.
- Pendiente: rotar la clave expuesta en el historial de git.

## 10. Avance (2026-10-22, cuarta tanda)
- Cliente por empresa en 13 rutas más (avalúo, inversión, landings, animaciones, municipio, noticias, notificaciones, obras pro, roi-units). Quedan 14 rutas en `scripts/revisar-clientes.mjs` (helpers sin sesión, crones, rutas públicas): la lista solo puede encogerse y el CI falla si una ruta nueva mezcla sesión con `getServiceClient()`.

## 11. Avance (2026-10-22, quinta tanda): cómo se sabe de qué empresa es cada llamada
- Mecanismo único: la **clave de la empresa** (`empresas.clave_api`, migración 063) en la cabecera `x-empresa-clave` o en `?e=`. Sin clave = empresa 321 (nada cambia hoy). Clave inexistente = 401. Código: `lib/empresa-solicitud.ts`.
- Conectado: `/api/webhook` (acción `new_lead`) y `/api/publico/lead`. La búsqueda de lead por teléfono ya es por empresa.
- Las filas hijas (actividades, citas, seguimientos…) heredan el `empresa_id` de su lead con un disparador (063).
- Falta conectar la clave en: demás acciones del webhook, `publico/landing`, Retell, Twilio y las tareas programadas (que deberán recorrer empresa por empresa).

## 12. Avance (2026-10-22, sexta tanda)
- Avisos de errores configurados: los errores no controlados del servidor y los de `/api/webhook` y `/api/publico/lead` llegan a la campana del CRM y por WhatsApp a dirección (máximo 5 por hora, un aviso por error y por hora). `ERROR_WEBHOOK_URL` queda como destino extra opcional. Limitación: los errores que una ruta atrapa y devuelve como 500 sin llamar a `avisarError` solo quedan en Vercel Logs.
- `scripts/sincronizar.ps1`: alinea la carpeta local con GitHub `main` sin perder nada (sube antes lo local a una rama de respaldo).
- `docs/27-producto-terminado.md`: los 4 niveles de «terminado» con criterios comprobables y `scripts/estado-producto.mjs` para medirlos.
