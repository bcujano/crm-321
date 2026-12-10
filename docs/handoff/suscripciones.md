# HANDOFF · Suscripciones (venta del sistema como SaaS)

> Guía completa: [`../48-suscripciones.md`](../48-suscripciones.md). Borradores legales: [`../legal/borrador-contrato-saas.md`](../legal/borrador-contrato-saas.md).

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
