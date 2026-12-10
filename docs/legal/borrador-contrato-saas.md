# Borrador · Contrato de servicio, SLA y acuerdo de tratamiento de datos (suscripción al sistema)

> **BORRADOR PARA REVISIÓN DE ABOGADO (2026-12-10).** No es asesoría legal ni está listo para firmar. Está escrito para que el abogado
> parta de algo concreto: describe **lo que el sistema ya hace** (`docs/48-suscripciones.md`) y deja entre `[corchetes]` lo que decide
> Byron o el abogado. Ley de referencia: Ley Orgánica de Protección de Datos Personales (LOPDP, Ecuador, 2021) y su reglamento.
> Nada de aquí se publica ni se manda a clientes sin el visto bueno de Byron y del abogado.

## Parte A · Contrato de servicio (términos comerciales)

**Partes.** `[Razón social, RUC y representante de la proveedora]` («la Proveedora») y la empresa que se registra en `/registro` («la Empresa»).

**1. Objeto.** La Proveedora da a la Empresa acceso al sistema de gestión inmobiliaria (CRM, seguimiento, cotizaciones y agente de WhatsApp, según el plan) como servicio en línea, mientras la suscripción esté vigente.

**2. Plan, precio y período.** Los de la pantalla de registro al contratar. El precio queda fijo para esa Empresa mientras no cambie de plan. Cambios de precio para nuevos contratos no la afectan. `[Decidir: ¿se puede subir el precio con aviso de 30 días en la renovación?]`

**3. Cobro y renovación.**
- *PayPal:* cobro automático en cada fecha de renovación; la Empresa lo cancela cuando quiera desde PayPal o desde «Mi suscripción».
- *PayPhone o transferencia:* el sistema muestra el enlace de pago 7 días antes del vencimiento. No hay cobro sin que la Empresa pague.
- Los precios `[incluyen / no incluyen]` IVA. `[Definir tratamiento del IVA y emisión de factura electrónica.]`

**4. Falta de pago.** Pasada la fecha de vencimiento hay 5 días de gracia con aviso dentro del sistema. Luego la cuenta se **suspende** (solo puede ver su suscripción, pagar y exportar sus datos). Los datos se conservan `[90]` días desde la suspensión; después, se pueden eliminar previo aviso al correo de la cuenta `[confirmar plazo]`.

**5. Baja.** La Empresa puede pedirla en cualquier momento desde «Mi suscripción». Usa el sistema hasta el final del período ya pagado; no se le vuelve a cobrar. No hay reembolso de períodos pagados, salvo error de cobro o falla grave imputable a la Proveedora `[revisar con la regla de reembolso de consumo]`.

**6. Uso aceptable.** La Empresa usa el sistema solo para su actividad, con datos obtenidos legítimamente y con el consentimiento de sus contactos. Prohibido: enviar mensajes masivos no solicitados, suplantar identidades, probar la seguridad del sistema sin permiso, revender el acceso. La Proveedora puede suspender una cuenta que ponga en riesgo a otros (aviso inmediato).

**7. Mensajería de WhatsApp.** Las plantillas y los números de WhatsApp Business son de la Empresa y están sujetos a las políticas de Meta. La Proveedora no responde por bloqueos o límites que imponga Meta. `[Definir si en el plan Básico la Empresa conecta su propio número.]`

**8. Propiedad.** El sistema y su código son de la Proveedora. Los datos que la Empresa carga y los que genera su operación son de la Empresa.

**9. Inteligencia artificial.** Las funciones con IA generan borradores y sugerencias que la Empresa debe revisar; no sustituyen asesoría legal, tributaria ni financiera. Los números que muestra el sistema salen de los datos de la Empresa o de fuentes citadas, no de estimaciones de la IA.

**10. Limitación de responsabilidad.** La responsabilidad total de la Proveedora se limita a lo pagado por la Empresa en los `[12]` meses anteriores al hecho, salvo dolo o lo que la ley no permita limitar. `[Abogado: validar frente a la Ley Orgánica de Defensa del Consumidor.]`

**11. Vigencia y terminación.** Mientras haya suscripción activa. Cualquiera de las partes puede terminar por incumplimiento grave con aviso de `[15]` días para corregirlo.

**12. Ley y jurisdicción.** Ley de Ecuador. `[Jueces de Quito / mediación y arbitraje de la Cámara de Comercio de Quito.]`

## Parte B · Nivel de servicio (SLA) — propuesta a confirmar por Byron

Estas cifras son **metas propuestas**, no hechos medidos. Antes de publicarlas hay que medir (panel de salud, `docs/27` Nivel 4) y confirmar que se pueden cumplir.

| Tema | Propuesta |
|---|---|
| Disponibilidad mensual del sistema | `[99,5 %]`, sin contar mantenimientos avisados con 24 h ni fallas de terceros (Supabase, Vercel, Meta, PayPal, PayPhone) |
| Mantenimiento programado | Fuera del horario laboral de Ecuador, con aviso dentro del sistema |
| Soporte | Por WhatsApp, lunes a viernes `[9:00 a 18:00]` hora de Ecuador |
| Primera respuesta | Falla que impide trabajar: `[4 horas hábiles]`. Consulta o mejora: `[2 días hábiles]` |
| Respaldos | `[Diarios]` de la base de datos; restauración probada al menos `[una vez al trimestre]` (hoy pendiente: Supabase Pro) |
| Compensación por incumplimiento | `[Crédito de X % del mes afectado, a pedido]` |

## Parte C · Acuerdo de tratamiento de datos personales (la Empresa es responsable; la Proveedora es encargada)

**1. Roles.** Los datos de los clientes y contactos de la Empresa («Datos de la Empresa») los decide y controla la Empresa (**responsable del tratamiento**). La Proveedora los trata solo por encargo, para prestar el servicio (**encargada del tratamiento**), conforme a la LOPDP.

**2. Instrucciones.** La Proveedora trata los datos únicamente según este acuerdo y las instrucciones de la Empresa (usar el sistema). No los usa para fines propios, no los vende ni los mezcla con los de otras empresas.

**3. Separación.** Los datos de cada empresa se guardan con su identificador de empresa y el sistema solo muestra a cada usuario los de su empresa. La Proveedora **no usa** los datos de una empresa para entrenar modelos ni para mejorar el servicio de otra `[confirmar con el uso de IA de terceros]`.

**4. Seguridad.** Acceso con usuario y contraseña; tablas cerradas al público (sin acceso directo desde el navegador); copias de seguridad; registro de errores. `[Agregar: cifrado en tránsito y en reposo del proveedor de base de datos, control de accesos del personal de la Proveedora, política de contraseñas.]`

**5. Subencargados.** La Empresa autoriza el uso de: Supabase (base de datos y archivos), Vercel (alojamiento), Meta (WhatsApp), PayPal y PayPhone (pagos), proveedores de IA (Anthropic y/u OpenAI, para las funciones con IA) `[lista final y países de tratamiento]`. Aviso previo de `[15]` días ante un cambio.

**6. Transferencia internacional.** Algunos subencargados están fuera de Ecuador. La Proveedora exigirá a cada uno garantías adecuadas `[abogado: LOPDP arts. sobre transferencias]`.

**7. Derechos de los titulares.** La Proveedora ayudará a la Empresa a atender acceso, rectificación, eliminación y portabilidad. La Empresa **puede exportar todos sus datos** (archivo JSON) desde «Mi suscripción», también con la cuenta suspendida.

**8. Incidentes.** La Proveedora avisa a la Empresa sin demora injustificada, y como máximo en `[72 horas]`, de una violación de seguridad que afecte sus datos, con lo que sepa del alcance y de las medidas.

**9. Fin del servicio.** Al terminar y pasado el plazo de conservación del contrato (Parte A, punto 4), la Proveedora elimina los Datos de la Empresa o los devuelve, y lo confirma por escrito si se pide.

**10. Auditoría.** La Empresa puede pedir información razonable sobre las medidas de seguridad, una vez al año `[o tras un incidente]`.

## Lo que el abogado debe decidir o validar (resumen)
1. IVA y facturación electrónica de las suscripciones.
2. Reembolsos y derecho de retracto en contratos en línea.
3. Plazo de conservación tras suspensión y eliminación.
4. Tope de responsabilidad y compensaciones del SLA.
5. Transferencias internacionales y lista final de subencargados (incluida la IA).
6. Si el registro debe incluir aceptación expresa de este contrato (hoy el formulario acepta «términos» y «privacidad», y los términos tienen una sección de suscripción en palabras simples).
7. Si Byron vende desde una persona natural o desde una sociedad (afecta al «Proveedora» y a PayPal/Stripe).
