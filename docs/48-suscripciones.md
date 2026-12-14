# Suscripciones del sistema (SaaS) — cómo funciona y cómo se enciende (2026-12-10)

Byron, 2026-12-10: «quiero empezar a vender el sistema; desde la landing se registran, compran su plan y lo pagan recurrente mensual o
anual. PayPhone: cada fecha se genera un link de pago y un recordatorio en el sistema que le lleve al pago. Si es automático, PayPal.»

## Qué hace (construido, sin probar con dinero real)
1. **`/registro`** (pública; la landing apunta aquí, p. ej. `/registro?plan=BASICO&periodo=anual`): la persona elige plan, mensual o anual, forma de pago y
   crea su cuenta. Se crea su **empresa** (aislada), su **usuario administrador** y una **suscripción pendiente**. Queda «por pagar» hasta el primer pago.
2. **Tres formas de pago** (solo se ofrecen las que están configuradas):
   - **PayPal automático:** PayPal Subscriptions cobra solo cada período. El sistema se entera por el aviso (webhook) y extiende el período.
   - **PayPhone:** 7 días antes del vencimiento el sistema crea el enlace de pago (un cobro de tipo «suscripción»), lo muestra **arriba en cualquier pantalla**
     («Tu pago vence… Pagar $X») y en **Mi suscripción**. Al pagar, PayPhone se verifica y el período se extiende solo.
   - **Transferencia:** igual, con los datos del banco; una persona confirma al ver el dinero.
3. **Estados de cuenta:** al día → vence → **5 días de gracia** (entra con aviso) → **suspendida** (solo ve «Mi suscripción», puede pagar y exportar sus datos) →
   al pagar vuelve todo. **Baja:** sigue hasta el final de lo pagado y no se le vuelve a cobrar. **Exportar mis datos:** siempre disponible.
4. **Dirección → Planes y suscripciones** (solo el superadmin de la plataforma): editar precios, publicar o dejar de vender un plan, ver empresas, estado,
   ingreso mensual recurrente y una lista de lo que falta para empezar a cobrar.
5. **Tope de usuarios** por plan (al crear un usuario en Configuración).
6. **Pasada diaria** (`/api/cron/suscripciones`, 11:00 UTC en `vercel.json`): crea los enlaces que tocan, cambia estados, consulta a PayPal si se perdió un aviso y
   cierra los registros que nunca pagaron (7 días).

## Soporte de plataforma (el superadmin de todo)
En **Dirección → Planes y suscripciones**, cada empresa tiene: **Entrar** (trabajas dentro de su cuenta con una franja roja «Estás dentro de…»; **Salir** vuelve a la tuya), **Suspender / Reactivar**,
**+ días** y **Pago recibido**. Todo queda en el registro de auditoría (`sql/121`) y la empresa lo ve en «Mi suscripción». Solo funciona para el superadmin de la plataforma; la cabecera
`x-empresa-activa` de cualquier otro usuario se ignora.

## Qué hay que hacer para empezar a vender (en este orden)
1. **Pegar `sql/120_suscripciones_saas.sql` y luego `sql/121_soporte_plataforma.sql`** en el SQL Editor de Supabase (planes, suscripciones, estado de cuenta, claves únicas por empresa; auditoría de soporte).
   El código ya subido funciona sin el SQL (no bloquea a nadie y `/registro` dice «muy pronto»).
2. **PayPal** (para el cobro automático): en developer.paypal.com crear una app en vivo; en Vercel poner `PAYPAL_CLIENT_ID` y `PAYPAL_CLIENT_SECRET`;
   crear un webhook a `https://crm.321archlab.com/api/publico/saas/paypal-aviso` con los eventos `BILLING.SUBSCRIPTION.ACTIVATED`, `.CANCELLED`, `.SUSPENDED`, `.EXPIRED`,
   `.PAYMENT.FAILED` y `PAYMENT.SALE.COMPLETED`, y poner su id en `PAYPAL_WEBHOOK_ID`. Probar antes con `PAYPAL_MODE=sandbox`.
   *Por confirmar (no lo verifiqué): que la cuenta business de PayPal de Byron en Ecuador pueda recibir cobros recurrentes. Si no, el cobro automático iría por una cuenta de PayPal de EE. UU. (ver Stripe/Atlas en `handoff/comercial.md`).*
3. **PayPhone** ya está configurado (el mismo de los cobros).
4. En **Dirección → Planes y suscripciones**: revisar el plan Básico (precio del catálogo, anual propuesto = 10 meses), ajustar y **Publicar y vender**.
5. **Prueba de extremo a extremo** antes de anunciar: registrar una empresa de prueba, pagar con PayPal sandbox y con PayPhone, ver que se activa, renovar, suspender y
   exportar. Correr `npx tsx scripts/prueba-aislamiento.mts` (dos empresas de prueba; limpia lo que crea).
6. Revisar con el abogado `docs/legal/borrador-contrato-saas.md` (contrato, SLA y tratamiento de datos) y la sección «Suscripción al sistema» de `/terminos`.
7. Supabase Pro y una restauración de respaldo probada (Nivel 3 de `docs/27`).

## Aislamiento entre empresas (lo que se cerró hoy)
- Las rutas con sesión que leían todas las empresas por funciones compartidas (`leads-service`: seguimientos, propiedades, citas, tablero, leads por id) ahora usan el
  cliente de la empresa de la sesión.
- Las tareas de 321 (cadencia, reordenar y reactivar pipeline, filtro de 24 h, vigilancia, comandante, vigía, seguimiento de AiUDA, búsquedas por teléfono de WhatsApp)
  quedan acotadas a la empresa 321: **la automatización de 321 nunca escribe a los leads de un cliente**.
- Claves únicas por empresa (predios marcados, prospectos, secuencias, notificaciones, aliados) en la migración 120.
- **No se agregó RLS por empresa dentro de la base:** todas las tablas están cerradas a `anon` y `authenticated` (062) y solo se entra con la llave de servicio, que ignora RLS;
  una política no protegería nada. El aislamiento vive en el código (`cliente-empresa.ts`) y se prueba con `scripts/prueba-aislamiento.mts`.

## Checklist: instalar el iAgente de WhatsApp a una empresa Leyenda (manual, 2 a 3 días)
Lo que el código ya hace (verificado en `src/app/api/webhook/route.ts` y `src/lib/empresa-solicitud.ts`): el webhook acepta `x-webhook-secret` + la clave de la empresa en `x-empresa-clave` (o `?e=`) y guarda cada lead con SU `empresa_id`; sin clave cae en 321; con clave inexistente responde 401.
1. **Solicitud:** la empresa la pide en «Mi suscripción → iAgente de WhatsApp»; queda en `empresa_whatsapp` con estado `solicitada` (nombre del negocio, número, notas).
2. **Antes de tocar nada:** confirmar que la empresa ya conectó SUS APIs de IA y SU Meta (nada del agente puede usar llaves de 321). Si no, pedírselo.
3. **Clave de la empresa:** leer `empresas.clave_api` en Supabase (no se muestra en pantalla). No pegarla en chats ni en el repo.
4. **Flujo en n8n:** clonar el flujo del agente de WhatsApp (nunca editar el de producción; respaldo primero, regla de n8n), cambiar número y credenciales por los de la empresa, y que todo POST al CRM lleve `x-empresa-clave`. El clon lo activa Byron.
5. **Pasar el estado** a `instalando` y, al terminar, a `activa` (hoy es un `update` en Supabase; no hay pantalla).
6. **Prueba:** escribir al número desde otro teléfono → el lead debe aparecer en el CRM de ESA empresa y no en el de 321.
7. **Cerrar:** avisar a la empresa; anotar la instalación en `docs/handoff/suscripciones.md`.
Falta confirmar con una instalación real los pasos 4–5 (el flujo de n8n no se revisó en esta sesión).

## Lo que NO está hecho (honesto)
- **No se probó con dinero real ni con PayPal sandbox** (no hay credenciales en esta sesión). La lógica pura tiene pruebas (17); el flujo de PayPal está escrito contra su API documentada.
- **Cambio de plan** (subir de Básico a otro) y **cobro de una cuota de instalación** por PayPal: el plan tiene el campo, pero hoy solo hay un plan y la instalación va en 0.
- **Más rutas de sistema** (webhook de WhatsApp, Retell, n8n) siguen atendiendo solo a 321 por defecto: una empresa cliente con su propio WhatsApp necesitará su `x-empresa-clave`
  (docs/25 §11) y su propio número; hoy el plan Básico no promete número propio.
- **Correo/WhatsApp de recordatorio:** el recordatorio es dentro del sistema (como pidió Byron). No se envía nada por fuera.
- **Factura electrónica** de las suscripciones y tratamiento del IVA: pendiente de contador.
