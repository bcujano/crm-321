# 54 · Guía de configuración de Meta Ads para vender aiuda. INMO (2026-12-12)

Para Byron, que configura todo desde Meta. Qué sí está verificado y qué no se dice al final de cada sección. Nada de aquí se enciende sin su «dale».

## 0 · Quién publicita y con qué Pixel (consulta, sin cambios)
- **Quien publicita es AiUDA.** La marca del producto es **aiuda. INMO** (hecho por inmobiliarios, para inmobiliarios; lo desarrolla 321 Soluciones Inmobiliarias S.A.S.) (login, landing, registro y demo ya la usan). 321 no publicita este sistema: 321 es la inmobiliaria y su sistema a la medida; Byron Cujano es el dueño, pero la pauta va por la marca de la línea (regla de las subsesiones de anuncios: «inmo a colegas vía AiUDA»).
- **Cuenta publicitaria, página de Facebook, Instagram y Pixel: los de AiUDA** (@aiuda.ia). La decisión final es de Byron.
- **El Pixel que carga hoy** en `/sistema`, `/registro` y `/demo` es el `2860985190944909`, que viene de la variable `ACADEMY_PIXEL_ID` (el de Academy/AiUDA). **No verifiqué en Meta a qué cuenta pertenece**: al conectar Meta se lee en la tarjeta de píxeles de la cuenta publicitaria. Si hace falta uno propio de INMO, se pone `INMO_PIXEL_ID` en Vercel y se prefiere automáticamente.
- **El dominio** hoy es `crm.321archlab.com` (de 321). Un Pixel dispara en cualquier dominio, así que técnicamente funciona. Lo que importa: (1) el dominio se verifica en **un** portafolio comercial; si 321 y AiUDA son portafolios distintos, hay que decidir quién lo verifica o compartirlo; (2) el anuncio mostrará el dominio de 321 aunque la marca sea AiUDA. Lo ideal a futuro es un subdominio de AiUDA solo para esta línea; es una decisión de Byron y no se cambió nada.

## 1 · Antes de crear la campaña (checklist de cuenta)
1. **Portafolio comercial de AiUDA** con: página de Facebook, cuenta de Instagram profesional vinculada, cuenta publicitaria con método de pago y el Pixel (dataset) asignado a esa cuenta.
2. **Verificación del dominio** en Configuración del negocio → Seguridad de la marca → Dominios (según Meta, necesaria para controlar los eventos del dominio y la vista previa del enlace). Se verifica con registro DNS TXT o metaetiqueta.
3. **API de Conversiones (servidor):** el sistema ya manda `CompleteRegistration` y `Purchase` por servidor con `META_PAGE_ACCESS_TOKEN`. Comprobar que ese token pertenece al Pixel que usarás; si el Pixel es otro, el token debe ser de un usuario de sistema con acceso a ese dataset.
4. **Probar eventos:** en el Administrador de eventos → Probar eventos, copiar el código y ponerlo en Vercel como `META_TEST_EVENT_CODE` solo durante la prueba (después se quita).
5. **Herramientas:** instalar la extensión **Meta Pixel Helper** y revisar la **Calidad de la coincidencia de eventos** de `CompleteRegistration` y `Purchase`.
6. **Pegar `sql/127`** (ver el final de esta guía): sin él no se guarda de qué anuncio vino cada empresa.

## 2 · Eventos del sitio (lo que el sistema ya manda)
| Paso | Evento | Dónde | Datos que lleva |
|---|---|---|---|
| Entra a la landing | `PageView` + `ViewContent` | Pixel (navegador) | `content_name` = «Landing aiuda INMO» |
| Abre el demo | `Lead` | Pixel | `content_name` = «Demo aiuda INMO» |
| Se registra | `CompleteRegistration` | Pixel **y** servidor (API de Conversiones) | `content_name` = plan, `value` = precio del plan (0 si es gratis), `currency` = USD, **mismo `event_id`** |
| Elige un plan de pago | `InitiateCheckout` | Pixel | `content_name`, `value`, `currency` |
| Paga | `Purchase` | Servidor | monto real confirmado, `event_id` propio; correo, teléfono y nombre con hash; `fbp`/`fbc` si se guardaron al registrarse |
- **Deduplicación:** Meta solo une el evento del navegador con el del servidor si el nombre es idéntico y el `event_id` coincide (ventana máxima de 48 horas, y cada evento necesita su propio `event_id`). El registro ya lo hace así. Fuente: [Handling Duplicate Pixel and Conversions API Events](https://developers.facebook.com/documentation/ads-commerce/conversions-api/deduplicate-pixel-and-server-events).
- **`Purchase` llega a veces con horas de retraso** (PayPhone y transferencia se confirman a mano). Es aceptable si trae `event_id`; en Meta se verá como compra tardía.
- **Eventos recomendados que NO existen todavía** (propuestos, hay que construirlos si se quieren): `Subscribe` en lugar de `Purchase` para el cobro recurrente; y `Schedule`/`Contact` para «Habla con nosotros».

## 3 · Eventos de la app (lo que pasa dentro del producto) — propuestos, no construidos
El producto es web (no hay app móvil); estos eventos se mandarían por el servidor con `action_source: website`, como eventos personalizados, para optimizar por **activación** y no solo por registro:
| Evento | Cuándo | Para qué sirve |
|---|---|---|
| `ActivoPrimerLead` | La empresa crea o importa su primer lead | Mide quién realmente prueba el CRM |
| `ConectoIA` | Guarda su primera llave de IA | Mide quién activa el diferenciador |
| `InvitoUsuario` | Invita a un segundo usuario | Señal de equipo, mayor valor |
| `VolvioDia7` | Entra otra vez a los 7 días | Retención, predice el pago |
| `MejoroPlan` | Pasa de Free a un plan de pago | Es el `Purchase`, con el plan |
- Sirven para audiencias personalizadas («registrados que no activaron») y para saber **qué anuncio trae empresas que se quedan**, no solo registros baratos.

## 4 · Parámetros de URL (qué poner en cada anuncio)
En el campo **Parámetros de URL** del anuncio (Configuración de seguimiento), una sola vez por anuncio:
```
utm_source=meta&utm_medium=paid&utm_campaign={{campaign.name}}&utm_term={{adset.name}}&utm_content={{ad.name}}
```
- Meta documenta los macros `{{campaign.id}}`, `{{adset.id}}`, `{{ad.id}}`, `{{campaign.name}}`, `{{adset.name}}` y `{{ad.name}}`. Meta guarda el nombre que tenía al **publicar** el objeto: si lo renombras después, el enlace sigue con el nombre viejo. Fuente: [Use URL Tags for Tracking](https://developers.facebook.com/documentation/ads-commerce/instagram/ads-api/guides/url-tags-for-tracking).
- El sistema guarda `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term` y `fbclid` de la **primera visita** y los pega a la empresa al registrarse (`empresas.atribucion`, tras `sql/127`). Aparece en Dirección → Planes → Resumen → «De dónde llegan tus empresas».
- **Convención de nombres** (porque el nombre viaja en la URL): campaña `inmo|registro|dic26`; conjunto `corredores-ec|adv+`; anuncio `r5-responde-segundos|v1`. Sin espacios ni tildes.
- Destino: `https://crm.321archlab.com/sistema` (la landing). Para el reel «De cero a vender hoy», probar también `/demo`.
- **No verificado:** los macros `{{site_source_name}}` y `{{placement}}` no aparecieron en la documentación que consulté; probarlos en el Administrador de anuncios antes de usarlos.

## 5 · Estructura de campaña recomendada
- **Objetivo:** «Clientes potenciales» o «Ventas» con ubicación de conversión **Sitio web**, evento de conversión **`CompleteRegistration`** (frecuente y barato). Cuando haya volumen de pagos, pasar a `Purchase`.
- **Público:** Ecuador, 25–60, español. Con Advantage+ el algoritmo amplía; la segmentación real la hace el creativo (imagen, etiqueta «PARA CORREDORES…», titular y llamado).
- **Un conjunto, 3–4 anuncios** (los reels aprobados) al inicio; no abrir más conjuntos hasta tener datos.
- **Presupuesto a nivel de campaña.** Propuesta: $10/día × 7 días.
- **Fase de aprendizaje:** Meta pide unos **50 eventos de optimización por semana por conjunto** para salir del aprendizaje, y pasar a «aprendizaje limitado» si no los alcanza; pausar o cambiar el evento, el público o el creativo cuenta como edición significativa y puede reiniciarla. Fuente: [Acerca de la fase de aprendizaje](https://es-la.facebook.com/business/help/112167992830700).
- **La cuenta, sin supuestos:** días para salir del aprendizaje = 50 × (costo por registro) ÷ (presupuesto diario). No hay un costo por registro medido todavía: la primera semana sirve para medirlo. Si es alto, bajar la exigencia: optimizar por un evento más alto en el embudo (por ejemplo `Lead` al abrir el demo) mientras se acumula volumen.
- **Reglas de decisión:** no apagar ni escalar antes de 72 horas ni de ~1.000 impresiones por anuncio; subir el presupuesto máximo 20 % por vez; no editar a mitad de semana.

## 6 · Audiencias para la segunda semana
1. Visitantes del demo (`Lead`) de los últimos 30 días que no se registraron → retargeting con «Mira el demo funcionando».
2. Registrados que no activaron (cuando exista `ActivoPrimerLead`) → mensaje de activación.
3. Quienes pagaron → excluirlos de todo y crear una **audiencia similar** cuando haya una lista suficiente (Meta recomienda una fuente de al menos 100 personas).
4. Excluir siempre a las empresas ya registradas de las campañas de captación.

## 7 · Creativos y texto
- Reels aprobados con sonido: R5, R6, R7 y R1 (carpeta `reels-con-sonido/`). Formato vertical 9:16, 16 s, cierre con «CRM con IA desde $19,90 al mes» y «Pruébalo gratis».
- **Texto principal:** «¿Y si tu CRM tuviera un gerente de IA que te dice a quién llamar primero? aiuda. INMO califica tus leads, mueve tu embudo y programa tus seguimientos. Pruébalo gratis, sin tarjeta.» · **Titular:** «CRM con IA desde $19,90/mes» · **Botón:** «Más información» o «Registrarte».
- **Prohibido en el anuncio:** superlativos comparativos («el único», «el mejor»), cifras o testimonios inventados, y promesas de resultados. Sí se puede decir «desde $19,90» porque es el precio publicado.
- No anunciar **Leyenda** hasta que esté lista y abierta de verdad.

## 8 · Privacidad y consentimiento
- El sistema guarda el origen de la visita en el navegador y manda correo y teléfono con hash al registrarse. `/privacidad` lo menciona. Revisar con el abogado el aviso de cookies y la base de consentimiento bajo la Ley Orgánica de Protección de Datos Personales de Ecuador. Esto no es asesoría legal.

## 9 · Lista de verificación el día de salir (todo en pausa primero)
1. Prueba end-to-end con `META_TEST_EVENT_CODE`: entrar con un enlace con UTM → abrir demo → registrarse → ver `Lead` y `CompleteRegistration` (navegador y servidor, deduplicados) en «Probar eventos».
2. Revisar en Dirección → Planes que la empresa de prueba trae su origen (necesita `sql/127`).
3. Vista previa del anuncio en Facebook e Instagram (reel, historias y feed).
4. Encender la campaña **un lunes por la mañana** y no editar nada durante 72 horas.
5. Anotar el costo por registro y por activación en la bitácora de Dirección.

## Fuentes
- [Handling Duplicate Pixel and Conversions API Events](https://developers.facebook.com/documentation/ads-commerce/conversions-api/deduplicate-pixel-and-server-events)
- [Conversions API — Best Practices](https://developers.facebook.com/documentation/ads-commerce/conversions-api/best-practices)
- [Use URL Tags for Tracking](https://developers.facebook.com/documentation/ads-commerce/instagram/ads-api/guides/url-tags-for-tracking)
- [Acerca de la fase de aprendizaje](https://es-la.facebook.com/business/help/112167992830700)
- [Acerca del aprendizaje limitado](https://en-gb.facebook.com/business/help/269269737396981)

**No verificado en esta guía:** el estado actual de la verificación del dominio, a qué portafolio pertenece el Pixel `2860985190944909` y el comportamiento exacto de la medición agregada de eventos en 2026 (la búsqueda no devolvió nada sobre eso). Revisar en el Administrador de eventos al conectar Meta.
