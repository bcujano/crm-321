# Black Friday de cargotectura · el éxito es la reserva pagada

Byron (2026-11-03): «solo la reserva o compra es evento exitoso, chat a wtpp no».

## Cómo se mide hoy (en el sistema, sin nada nuevo)

`scripts/redes/black-friday-2026/medir.py` cuenta las **reservas pagadas** por pieza, por palabra clave y por anuncio. El informe queda en
R2 `ai-generated-ads/campanas/black-friday-2026/resultados.md`.

| Paso | De dónde sale | Estado |
|---|---|---|
| Reserva pagada | `cobros` tipo reserva, `RESERVA_CARGOTECTURA`, estado pagado desde el 3-nov (un reembolso deja de contar) | existe |
| Reserva → lead | `cobros.lead_id` | existe |
| Lead → pieza | `leads.pieza_codigo` (migración 100, aplicada): la primera pieza del lead, por el código C-…/R-… del privado o el enlace | existe |
| Pieza → palabra | `parametros.palabra_clave` de la pieza | existe |
| Lead → anuncio | `leads.anuncio_id`, que guarda el agente cuando la persona llega desde un anuncio a WhatsApp | existe |
| Historias | no llevan código de pieza: lo que llega por una historia sale como «sin pieza» | límite conocido |

Para que funcione con los anuncios, cada anuncio de Meta debe llevar en su nombre el id del creativo (`bf-costa`, `bf-sierra`,
`bf-migrante`, `bf-amazonia`, `bf-comercial`, `bf-video`).

## Lo que Meta ya recibe

- Al confirmarse un cobro, el sistema manda **`Purchase` por Conversions API** (`lib/cobros/servidor.ts` → `enviarEventoMeta`): monto,
  teléfono y correo cifrados, `event_id = cobro-<id>`, `action_source: website`, al píxel `LANDINGS_PIXEL_ID` o `META_PIXEL_ID`. No se
  manda en contactos de prueba ni en demos.
- La cuenta **Le Paysage Properties** (`act_459024445362530`) puede usar el píxel **«321 Constructora Inmobiliaria»**
  (`698958766431367`). Tiene actividad hoy, pero **0 compras en los últimos 30 días**: en 30 días solo registró PageView (83),
  ViewContent (59) y Seccion (18). Falta confirmar en Vercel que `META_PIXEL_ID` sea ese mismo píxel.

## El hueco para optimizar anuncios a WhatsApp hacia la reserva

Un anuncio con botón a WhatsApp no pasa por la página: la persona escribe y paga días después. Para que Meta atribuya esa compra al
anuncio, la guía oficial de la [Conversions API for Business Messaging](https://developers.facebook.com/docs/marketing-api/conversions-api/business-messaging)
usa `action_source: "business_messaging"`, `messaging_channel: "whatsapp"` y el **`ctwa_clid`**, el id del clic que llega en el
`referral` del primer mensaje (resumen de terceros: [AWS](https://docs.aws.amazon.com/id_id/social-messaging/latest/userguide/conversions-api.html),
[Stape](https://stape.io/news/whatsapp-conversion-api)). Esos resúmenes indican además una ventana de atribución de 7 días desde el clic.

- **Hoy el agente de 321 guarda `anuncio_id`, pero no `ctwa_clid`.** El código de Academy ya lee `referral.ctwa_clid`
  (`lib/academy/agente.ts`); el de 321 no.
- **Para optimizar de verdad hacia la reserva faltan dos cosas.** Ninguna es de esta sesión y no se tocó nada:
  1. Que el agente de 321 guarde `ctwa_clid` en el lead (sesión del agente, n8n o webhook).
  2. Que `enviarEventoMeta` mande la compra como `business_messaging` con ese `ctwa_clid` cuando el lead lo tiene (dueño de cobros).

## Qué hace Meta con pocas compras y $5 al día

- **La regla oficial** está en el [Servicio de ayuda de Meta, «Aprendizaje limitado»](https://en-gb.facebook.com/business/help/269269737396981).
  Un conjunto de anuncios sale de aprendizaje con **unos 50 eventos de optimización en la semana siguiente a su último cambio
  importante**. Si no va a llegar, queda en «aprendizaje limitado», que no es una penalización.
- **Lo que Meta sugiere para salir de ahí:** subir el presupuesto o la puja, ampliar el público y juntar conjuntos. La guía de Meta para
  desarrolladores ([Meta Quest](https://developers.meta.com/vr/resources/launch-ad-campaign/)) repite el mínimo de 50 eventos en 7 días.
- **Optimizar hacia un evento más frecuente:** solo lo dicen fuentes de terceros
  ([AdNova](https://www.adnova.ai/blogs/learning-limited-facebook-ads), [Aimerce](https://www.aimerce.ai/blogs/how-to-get-out-of-facebook-ads-learning-limited)).
  Aseguran que es lo que el Administrador de anuncios recomienda en pantalla, pero no lo pude leer en Meta.
- **La cuenta con nuestros números:** $5 al día son $35 a la semana. Llegar a 50 reservas por semana es imposible: la meta de la campaña
  es cerrar 2 ventas. Un conjunto optimizado a `Purchase` quedaría en aprendizaje limitado toda la campaña, y con 0 compras en el píxel,
  Meta no tiene señal de partida.

## Opciones para que Byron decida (no se creó nada en Meta)

| Opción | Qué optimiza Meta | Qué mide el éxito | A favor | En contra |
|---|---|---|---|---|
| A. Optimizar a compra (`Purchase`) | reservas pagadas | reservas pagadas | Meta busca compradores | aprendizaje limitado seguro; sin `ctwa_clid` no atribuye la compra al anuncio de WhatsApp; puede gastar poco o mal |
| B. Optimizar a conversaciones de WhatsApp | quien escribe | **reservas pagadas** (`medir.py`) | Meta tiene señal suficiente con $5 al día; el creativo filtra el segmento y el agente califica | Meta optimiza chats, no compras; el éxito se mide aparte |
| C. B ahora y pasar a A cuando el agente guarde `ctwa_clid` y haya compras | conversaciones, luego compras | reservas pagadas | ordena el camino | depende de dos cambios de otras sesiones |

La configuración en `campana.json → anuncios_config` quedó con mensajes (opción B). Cambiarla a compra es una línea: objetivo
`OUTCOME_SALES` con el píxel `698958766431367` y el evento `Purchase`. La decisión es de Byron.
