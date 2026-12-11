# 51 · PayPal para las suscripciones: paso a paso (2026-12-10)

Para que el cobro mensual o anual sea **automático**. PayPhone y transferencia ya funcionan sin nada de esto (el sistema le muestra el enlace de pago a la empresa antes de cada vencimiento).
Se hace **primero en modo prueba (sandbox)** y, cuando todo funciona, se repite en vivo. Tiempo: unos 40 minutos con la cuenta ya verificada.

## 0. Antes de empezar: ¿tu cuenta puede cobrar suscripciones?
No lo pude verificar desde aquí y es lo único que puede frenar todo. Se comprueba en la cuenta real:
1. Entra a paypal.com con tu cuenta **Business** (si es personal: Configuración → «Cambiar a cuenta Business»).
2. Debe estar **verificada** (identidad y cuenta bancaria o tarjeta para retirar).
3. Entra a developer.paypal.com con la misma cuenta → **Apps & Credentials** → pestaña **Live**. Si te deja crear una app, la cuenta puede usar la API. Si muestra un aviso de país o producto no disponible, anótalo y avisa a Dirección: la alternativa es abrir la cuenta de cobros en EE. UU. (ver `handoff/comercial.md`).

## 1. Crear la app de prueba (sandbox)
1. developer.paypal.com → **Apps & Credentials** → pestaña **Sandbox** → **Create App**.
2. Nombre: `CRM suscripciones prueba`. Tipo: **Merchant**. Crear.
3. Copia **Client ID** y pulsa «Show» para copiar el **Secret**. Guárdalos en un lugar privado (nunca en el chat ni en el repo).
4. PayPal ya te creó dos cuentas de prueba: **Testing Tools → Sandbox Accounts**. Una es *Business* (la que cobra) y otra *Personal* (la que paga). Anota el correo y la contraseña de la Personal: es el comprador de prueba.

## 2. Crear el aviso automático (webhook)
PayPal le avisa al sistema cada vez que se cobra, falla o se cancela una suscripción. Sin esto el cobro automático **no se ofrece** (el sistema lo exige para que nunca quede una empresa pagando y sin activar).
1. En la misma app de prueba baja a **Webhooks** → **Add Webhook**.
2. **Webhook URL:** `https://crm.321archlab.com/api/publico/saas/paypal-aviso`
3. Marca estos eventos y nada más:
   - `Billing subscription activated`
   - `Billing subscription cancelled`
   - `Billing subscription suspended`
   - `Billing subscription expired`
   - `Billing subscription payment failed`
   - `Payment sale completed`
4. Guarda. Copia el **Webhook ID** que aparece en la lista (es un código, no la URL).

## 3. Poner las llaves en Vercel
Vercel → proyecto `crm-321` → **Settings → Environment Variables** (en *Production*):

| Variable | Valor |
|---|---|
| `PAYPAL_MODE` | `sandbox` (en vivo se borra o se pone `live`) |
| `PAYPAL_CLIENT_ID` | el Client ID de la app |
| `PAYPAL_CLIENT_SECRET` | el Secret |
| `PAYPAL_WEBHOOK_ID` | el Webhook ID del paso 2 |
| `LLAVES_IA_SECRETO` | un texto largo al azar; sirve para guardar cifradas las llaves de IA de cada empresa. Genéralo con `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` y **no lo cambies después** (si lo cambias, las llaves guardadas dejan de leerse) |

Luego **Deployments → ⋯ → Redeploy** para que tome las variables.

## 4. Comprobar que el sistema lo reconoce
Dirección → **Planes y suscripciones** → pestaña **Resumen** → «Para empezar a vender». Las tres líneas de PayPal deben salir en verde (credenciales, aviso y al menos un plan publicado).

## 5. Compra de prueba de punta a punta
1. Abre `https://crm.321archlab.com/sistema` en una ventana privada → **Crear mi cuenta** en el plan Básico, con un correo alias (por ejemplo `tunombre+prueba1@gmail.com`).
2. Elige **PayPal** → «Crear mi cuenta y pagar». Te lleva a PayPal sandbox: entra con la cuenta **Personal** de prueba y aprueba.
3. Vuelves al sistema. Debe decir que la suscripción está activa, con próximo cobro en un mes.
4. En Dirección → Planes → **Resumen** aparece el pago en «Últimos pagos» y la empresa en «Próximos cobros».
5. Prueba los casos malos: en sandbox.paypal.com (con la cuenta Personal) cancela la suscripción → la empresa debe quedar con baja pedida; y en Dirección usa **Suspender** y **Reactivar** sobre la empresa de prueba.
6. Si algo no se activa: Developer Dashboard → tu app → **Webhooks → Event logs** muestra si PayPal avisó y qué respondió el sistema (200 = bien, 401 = el Webhook ID no coincide).

## 6. Pasar a en vivo
1. developer.paypal.com → **Apps & Credentials → Live → Create App**. Copia su Client ID y Secret.
2. En esa app en vivo crea **otro webhook** con la misma URL y los mismos seis eventos. **El Webhook ID en vivo es distinto del de prueba.**
3. En Vercel cambia `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET` y `PAYPAL_WEBHOOK_ID` por los de en vivo y **borra** `PAYPAL_MODE` (o ponlo en `live`). Redeploy.
4. Haz **una compra real pequeña con tu propia tarjeta** (puedes usar el plan Básico) y confirma que se activa. Luego cancela esa suscripción desde tu PayPal y reembolsa el pago.
5. Borra la empresa de prueba suspendiéndola desde Dirección (no se elimina para conservar el historial).

## Cosas que conviene saber
- **Comisión:** PayPal descuenta su comisión de cada cobro. La tarifa vigente está en tu cuenta (Configuración → Tarifas); no la fijé aquí para no dar un número que cambie.
- **Un solo plan de PayPal por plan y período:** el sistema los crea solo la primera vez que alguien compra ese plan. Si cambias el precio de un plan, crea uno nuevo; quien ya contrató conserva su precio.
- **Si PayPal falla un cobro** la empresa tiene 5 días de gracia con aviso dentro del sistema; si no se regulariza, la cuenta se pausa (sus datos no se borran) y se reabre al pagar.
- **PayPal no maneja IVA ni factura electrónica del SRI.** Eso se resuelve con el contador (pendiente en `docs/48`).
- **Seguridad:** el Secret de PayPal y `LLAVES_IA_SECRETO` solo viven en Vercel. Nadie los pega en un chat, un correo ni un archivo del repositorio.
