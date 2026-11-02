# HANDOFF · Comercial (dirección comercial, marketing y ventas)

> Lo vigente de esta área, lo más nuevo arriba. Plan completo, inventario de repos, precio único, botones de pago y actas:
> [`../47-plan-comercial.md`](../47-plan-comercial.md).

## 2026-11-02 — Cobros y clientes (sesión «Cobros y clientes», docs/47 §4–5)

**Qué quedó.** Un solo motor de cobro para 321 y AiUDA (`src/lib/cobros/`): PayPhone (link de un uso con el monto exacto, verificado
con `consultarVenta`) y transferencia (la confirma una persona). Al confirmarse un pago, la venta se registra sola en el lead:
`monto_cerrado` **sumado**, `fecha_cierre`, etapa «Cerrado ganado», actividad «pago» y aviso en la campana (WhatsApp a dirección; en
una demo solo campana). Un reembolso (que Byron hace en PayPhone) se registra y resta. Nada se le envía al cliente: el sistema da el
enlace y el texto de WhatsApp, y la persona lo revisa y lo manda.
- **Migración `sql/097_cobros.sql` — la pega Byron.** Tablas `cobros` y `cliente_documentos` y el bucket **privado** `clientes-documentos`.
  Sin ella, la ficha muestra «Falta pegar la migración 097».
- **Enlace estable `/cobro/<token>`.** Es lo que va por WhatsApp. El link de PayPhone dura 24 h; al abrir el enlace se reutiliza
  (menos de 12 h) o se crea otro, y se guardan todas las referencias para verificar cualquiera. Al abrir la página se verifica el pago.
- **Notificación de PayPhone:** la misma URL de siempre (`/api/academy/payphone`) reconoce las referencias «CB…» y verifica con PayPhone.
- **CRM:** sección «Cobros» en la ficha del lead con el botón **Cobrar** (monto del Catálogo 321, del de AiUDA o a mano; si cambia el
  monto, el motivo es obligatorio), verificar, marcar transferencia, cancelar y reembolsar. **Cobrar** también en la cotización enviada
  (total de la opción recomendada, o el primer hito como anticipo). Lecturas en `lib/lecturas-cobros.ts`; términos en `glosario.ts`.
- **Documentos del cliente** (ficha de un lead «Cerrado ganado»): las 7 piezas de docs/47 §5. El navegador sube con URL firmada y abre
  con otra de 5 minutos. **«Caso publicable»** se marca solo con acta (archivo) + autorización (archivo y alcance) + métricas con fuente.
- **Creator:** `POST /api/externo/cobros` con cabecera `x-cobros-clave` = `COBROS_CLAVE_EXTERNA` (crear en Vercel y en creator, mínimo 24
  caracteres). Cuerpo `{ telefono, nombre, email?, concepto, acuerdo_ref, anticipo, cuotas: [{ monto, vence_el }] }` → enlace del anticipo
  y de cada cuota (la cuota crea su link al abrirse). `GET ?acuerdo_ref=` devuelve qué está pagado. Repetir el mismo `acuerdo_ref` no
  duplica. **Creator no se tocó**: falta la llamada desde creator (con sus pruebas y su CI) cuando Byron cree la clave.
- **Medición de la reserva:** `GET /api/cobros?medicion=reserva&dias=60` (admin): por canal, visitas, clics en «Reservar» y en la
  videollamada (rastreo de /cargotectura, eventos `reserva_clic` y `reserva_videollamada`), reservas pedidas, pagadas, reembolsadas y cobrado.

### Reserva de cargotectura: lista para entrar en /cargotectura (espera a «Precio único»)
- **Monto desde el catálogo:** el motor lee el ítem de `catalogo_321` con `especificaciones.codigo = "RESERVA_CARGOTECTURA"` y `activo`.
  `precio` = monto ($600), `especificaciones.dias_congelado` (si falta, 30) y `especificaciones.reembolso` (texto de la regla). **Sin ese
  ítem no aparece el botón de reservar** (solo la videollamada). → **«Precio único»: carga el ítem con ese código.**
- **Componente** `src/components/proyectos/ReservaCargotectura.tsx` (no montado). Precio cerrado de su configuración (lee
  `cotizacionArmada()`), qué compra la reserva, quién construye, obras, planos, garantía y forma de pago de la cotización, preguntas
  frecuentes y los dos caminos: «Reservar $600» y «Ver una obra o videollamada con Byron». Al reservar, `POST /api/publico/reserva` crea
  el lead (etapa «Negociación») y el cobro con su fuente, y lleva directo a PayPhone.
- **Para montarlo**, cuando «Precio único» avise aquí que terminó con `/cargotectura`, `Embudo.tsx` y `cotizacion-cargotectura-pdf.ts`:
  `<ReservaCargotectura obrasHref="#obras" planosHref={…} utm={utm} onPdf={descargar} />` debajo de la calculadora, y en el PDF una
  línea «Reserva tu precio: <sitio>/cargotectura#reservar». Después de la videollamada se usa **Cobrar → Reserva** en el lead: es el mismo cobro.
- **Regla de reembolso — propuesta para Byron (no está publicada; la confirma él y se escribe en el catálogo):** «Si decides no firmar
  dentro de los 30 días, te devolvemos los $600 completos: solo pídelo por escrito por WhatsApp antes de que venza el plazo. Si firmas,
  se descuentan del valor total.» Razón: quien paga sin ver el producto necesita poder arrepentirse sin perder; la comisión de PayPhone
  del reembolso la absorbe 321. Alternativa más dura: reembolsable menos la comisión de la pasarela.

### Stripe (solo explorado, nada creado ni aceptado) — fuentes oficiales leídas el 2026-11-02
- **Como persona no se puede:** la cuenta «Individual / Sole Prop» de EE. UU. exige representante estadounidense con SSN o ITIN
  ([soporte](https://support.stripe.com/questions/business-rep-owner-tax-id-requirements-for-us-companies-sole-proprietorship-accounts)).
  Ecuador no está entre los países de Stripe ([global](https://stripe.com/global)). La cuenta bancaria debe estar a nombre del titular
  de la cuenta Stripe ([soporte](https://support.stripe.com/questions/verify-your-bank-account-ownership)): la cuenta personal de Byron no
  sirve para cobrar como LLC; habría que abrir la de la LLC.
- **Camino: Stripe Atlas** ([atlas](https://stripe.com/atlas)): $500 una vez + $100/año de agente registrado; LLC de un solo dueño en
  Delaware, EIN, cuenta Treasury. Obligaciones: formulario 5472 + 1120 pro forma cada año, tasa de Delaware $300 (1 de junio)
  ([impuestos](https://docs.stripe.com/atlas/business-taxes)). **No confirmado en fuente oficial:** que Atlas acepte a un fundador ecuatoriano
  (sus términos solo excluyen países sancionados) → preguntar a atlas@stripe.com.
- **Comisiones EE. UU.** ([precios](https://stripe.com/pricing)): 2,9 % + 30¢; +1,5 % tarjeta internacional; +1 % conversión; disputa
  $15; el reembolso no devuelve la comisión. **Pagos:** el primero a los 7–14 días ([payouts](https://docs.stripe.com/payouts)).
- **Riesgos** ([restringidos](https://stripe.com/legal/restricted-businesses)): inversiones y préstamos inmobiliarios y escrow requieren
  aprobación; la reserva de algo que se fabrica después se acepta con plazos realistas y efectivo para reembolsos
  ([preventas](https://support.stripe.com/questions/accepting-payments-for-pre-orders)). Cobros grandes en cuenta nueva = riesgo de retención.
- **Pasos de Byron:** 1) escribir a atlas@stripe.com (fundador ecuatoriano, giro inmobiliario e IA); 2) Atlas → LLC; 3) cuenta bancaria
  de la LLC; 4) activar Stripe con sitio y política de reembolso publicados; 5) contador para 5472/1120 y Delaware.
- **Cómo entra al motor (sin llaves en el repo):** la forma `stripe` ya existe en la tabla y en `reglas.ts` y hoy no se ofrece.
  Activarla = `lib/cobros/stripe.ts` con Checkout Session (`client_reference_id` = id del cobro, monto en centavos, USD), webhook
  `checkout.session.completed` con firma (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` en Vercel) que llama a `confirmarCobro`, y
  agregar `stripe` a `formasActivas()` cuando exista la llave.

### Prueba con datos reales y paso de Byron
- (ver la sección de prueba más abajo en este mismo bloque cuando se complete)

## 2026-11-02 — Arranque del área (LEER si vas a vender, fijar precios, cobrar o armar un caso de cliente)

**Principio:** 30 días sin construir nada nuevo salvo lo que haga falta para cobrar. Una oferta núcleo por marca. Canales gratis primero.
Todo cierre queda en el CRM con su monto.

### Ofertas (precios «propuesta» los decide Byron; el resto, del catálogo)
- **AiUDA, núcleo:** «iAgente en 14 días» (iAgente WhatsApp + Chatwoot, $2.500 + $190/mes del catálogo). Piloto para 3 clientes:
  propuesta $1.500 a cambio de caso y testimonio. Entrada: diagnóstico gratis (creator) y revisión $60. Subida: CRM IA $3.500 / $6.500 /
  $12.000. Cierre en la reunión con creator.
- **Byron, speaker:** charla in-company de 90 min (propuesta $600–1.200); taller cerrado por empresa (propuesta $1.500–3.000).
  Canales: ACBR Pichincha / FENACBRE, Cámara de la Construcción de Quito, CAPEIPI, Cámara de Comercio de Quito, universidades, BNI.
- **Webs premium (AiUDA):** landing de proyecto en 7 días (propuesta $1.500–2.500), sitio para inversionistas ($2.200, catálogo),
  sitio de autor o desarrolladora (propuesta $4.500–8.000 + $150/mes). Portafolio: sitio 321, /cargotectura, /byroncujano.
- **321:** cargotectura en preventa con reserva; comprador migrante en EE. UU. (licencia + constructora + portal de obra + agente 24/7);
  servicios técnicos (inspección $200–1.500, auditoría $1.500–4.000, informe de predio $65); captación de exclusivas.

### Canales, por costo
1. Reactivar los 195 leads de abril–mayo con una plantilla (Ecuador ≈ $0,074 por mensaje de marketing: ≈ $15). Texto con «dale» de Byron.
2. 10 mensajes personales al día de Byron a su red (diagnóstico).
3. Alianzas: cámaras y asociaciones.
4. Reels con una sola llamada a la acción por semana.
5. Pauta solo para la oferta que ya convierte (pagar antes los $18,03 de la cuenta 321).

### Medición
Embudo por línea: conversación → diagnóstico → propuesta → pago → entregado. Tabla semanal: conversaciones, diagnósticos, propuestas,
cierres, dólares cobrados, recurrente mensual, costo por lead. Lunes 30 min (números + 3 acciones), viernes 15 min (cumplimiento).

### Metas (objetivos, no predicciones)
- Días 1–7: catálogo limpio y precio único; plantilla de reactivación aprobada; 50 mensajes personales; 3 cámaras contactadas.
- Días 1–30: 15 diagnósticos, 2 pilotos AiUDA, 1 charla pagada, 3 reservas de cargotectura, 1 web.
- Días 31–60: 3 casos con acta, autorización y métricas; pilotos a precio completo; $1.000/mes recurrente.
- Días 61–90: embudo del comprador migrante; 1 taller cerrado al mes; recurrente > $2.000/mes.

### Sesiones encargadas (2026-11-02)
- **Precio único** (docs/47 §3) y **Cobros y clientes** (docs/47 §4–5). Cada una escribe aquí al terminar.

### Pendientes de Byron
Pagar $18,03 de la cuenta 321 · confirmar precios «propuesta» · monto de la reserva de cargotectura · credenciales de PayPal ·
autorizaciones de TIEME, SIP, VIP Laundry, DKB Courier y Fagal para usarlos como caso · 30 contactos para los mensajes personales.
