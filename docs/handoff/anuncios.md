# HANDOFF · Anuncios (pauta en Meta de las 3 marcas)

> Área nueva (2026-11-08). Sesión madre «ADS» (especialista de anuncios) + tres subsesiones que **no se cruzan**:
> **Anuncios 321** (`docs/handoff/anuncios-321.md`), **Anuncios Byron Cujano** (`anuncios-byron.md`), **Anuncios AiUDA** (`anuncios-aiuda.md`).
> La madre lleva lo común a las tres: medición (píxel, CAPI, ctwa_clid, datasets), cuentas y reglas. Cada subsesión lleva la pauta de su marca.
> Regla: nada se activa, gasta, publica ni se envía a clientes sin el «dale» de Byron.

## 2026-11-08 (noche) · Presupuesto de arranque y fin de Black Friday
- **Techo de arranque y prueba: $6/día entre las tres marcas** (Byron: «cuando ya sepamos que funcione le metemos más dinero»). Reparto: 321 Black Friday $3 · Byron Cujano $1,50 · AiUDA $1,50. Un solo conjunto por marca con todos sus creativos dentro (con poco dinero no se reparte en varios conjuntos), optimizado a conversaciones de WhatsApp.
- **Black Friday termina el 27-nov 23:59 (Ecuador).** Desde el 28 todo vuelve a la normalidad sin romperse: fecha de fin en Meta, el agente responde a palabras de BF que la promo terminó y sigue con la oferta normal, las landings de BF dejan de mostrar la promo vencida y el contenido orgánico vuelve a lo normal.
- Las tres campañas se arman **en pausa**: antes de encender, Byron ve y aprueba los creativos (memoria «nada a clientes ni Meta sin su dale»).
- AiUDA: Byron dio el permiso del WhatsApp; el token ya ve la WABA `1884555459580529` y se creó su dataset **`1146299174462628`**. Los eventos de AiUDA ya salen. La página «Aiuda Academia de Inteligencia Artificial» (`835033990167463`) está conectada a @aiuda.ia pero todavía no aparece entre las páginas que la cuenta AiUDA puede promocionar; si Meta rechaza el anuncio, conectarla en Cuentas publicitarias → AiUDA → Conectar activos.

## 2026-11-08 (tarde) · Medición de 321 EN VIVO
- Migración 105 pegada por Byron y comprobada (`leads.ctwa_*` y `meta_eventos` responden).
- n8n `kdtUTHuszghCNPQ1` publicado: versión activa `dff4dd5a-aeb2-4df3-9cc0-c9e2ba706b45` (salió también `tiene_terreno` del 1-nov). Volver atrás: publicar `a6c7f527-7cf3-4a12-a87f-cd46f9276fe0`.
- Píxel 321: coincidencia automática avanzada **encendida** por API (em, ph, fn, ln, ge, db, ct, st, zp, country, external_id).
- @aiuda.ia ya está en la cuenta publicitaria AiUDA.
- **Sigue pendiente (AiUDA):** el token del sistema es un token de usuario de Byron para la app «N8N iA 321 Soluciones Inmo» y solo tiene permiso sobre las WABA `1425791645110899`, `869465456066904` (INMO), `499018113304409` y `227464783772042`. La de AiUDA (`ACADEMY_WA_WABA_ID` = `1884555459580529`) no está. Arreglo: Facebook → Configuración y privacidad → Configuración → Integraciones empresariales → «N8N iA 321 Soluciones Inmo» → Ver y editar → marcar la cuenta de WhatsApp de AiUDA → Guardar. Hasta entonces los eventos de AiUDA quedan como fallidos en `meta_eventos` y el cron los reintenta (3 intentos).
- Siguiente: el primer lead que entre por un anuncio de 321 debe tener `ctwa_clid` y su `LeadSubmitted` enviado en `meta_eventos`.

## 2026-11-08 · Arranque y medición de anuncios a WhatsApp (LEER si vas a pautar o tocar la medición)

### Decisiones de Byron (no reabrir)
- Una subsesión por marca, ninguna se cruza.
- **Black Friday 321 = equipo orgánico + pauta**: la dueña del orgánico («Black Friday redes cargotectura (dueña única)») sigue con las piezas; la pauta la lleva Anuncios 321. Una sola medición (`medir.py`, reservas pagadas). Orgánico que gana a las 72 h → pauta; lo que aprende la pauta → orgánico. No perder tiempo: se activa en cuanto la medición esté en vivo.
- **Socios/inversionistas**: no se levanta capital por redes. Se pauta **obligatoriamente** contenido de valor (educación, proyectos) para ser atractivos como socios.
- **Sistema inmobiliario para colegas**: lo vende Byron actuando a través de la marca **AiUDA** (lo pauta Anuncios AiUDA).
- **Split y flipping**: servicio de consultoría y obra de **321**.
- Anuncios **regalones** (dar valor real para enganchar; intención en docs/35 §29) y **variedad total de creativos**: cada uno como de otro diseñador, nada dice lo mismo; solo se mantiene la identidad de marca.
- La cuenta «321 Arquitectura» ya no debe (pagado). La pauta de 321 sale por Le Paysage Properties.
- Borrador de octubre en Le Paysage («321 · WhatsApp · Quito · Oct-2026 · Split+Airbnb+Cabinas», 1 campaña, 3 conjuntos, 1 anuncio) **borrado** el 2026-11-08 por orden de Byron.

### Mapa de cuentas (verificado por API 2026-11-08)
| Marca | Cuenta publicitaria | Página / IG | Píxel / dataset | WhatsApp |
|---|---|---|---|---|
| 321 | Le Paysage Properties `459024445362530` | 321 Negocios Inmobiliario `108060001396487` · @tresdosuno.inmo | Píxel «321 Constructora Inmobiliaria» `698958766431367` (web) · dataset del WhatsApp de 321 `1708446220938385` (creado hoy) | +593 96 397 0078 (WABA `INMO_WA_WABA_ID`) |
| Byron Cujano | Publicidad Byron Cujano `439553886834260` (nunca gastó) | @soybyroncujano (hoy aparece en Le Paysage) | Hoy usa el píxel de 321 (`/byroncujano`): separar | Comparte +593 98 566 3057 con AiUDA: resolver |
| AiUDA | AiUDA `146375004761568` | **@aiuda.ia no está conectado** (solo @iadefagal, @tumapaviajero) | «AiUDA Academy» `2860985190944909` | +593 98 566 3057 (WABA `ACADEMY_WA_WABA_ID`) |

El token del sistema (`META_PAGE_ACCESS_TOKEN`) puede enviar eventos al píxel 321 y al dataset de WhatsApp de 321 (probado con eventos de prueba). Con el token actual **no se puede leer el WhatsApp Business de AiUDA** (error de autorización): el dataset de AiUDA se pide solo cuando haya permiso; hasta entonces los eventos de AiUDA quedan registrados como fallidos (no rompe nada).

### Qué se construyó (commits `8e13b38`, `084940a`)
- **Migración `sql/105_meta_eventos_whatsapp.sql`** (la pega Byron): `leads.ctwa_clid`, `ctwa_at`, `ctwa_canal` y tabla `meta_eventos` (registro único por evento: Meta no elimina duplicados en esta API).
- **`src/lib/meta-eventos-whatsapp.ts`**: por cada lead con clic de anuncio manda a Meta, una sola vez, `LeadSubmitted` (registrado), `QualifiedLead` (calificado o más) y `Purchase` (cada cobro pagado con su monto, o el monto cerrado si ganó sin cobro). Va al dataset del WhatsApp Business por el que entró (`action_source: business_messaging`, `messaging_channel: whatsapp`, `ctwa_clid`). Ningún evento con fecha anterior al clic. Guía: https://developers.facebook.com/docs/marketing-api/conversions-api/business-messaging
- **Captura del clic**: `/api/webhook` (n8n de 321, campo `ctwa_clid`) y `/api/academy/agente` (AiUDA, `referral.ctwa_clid` de Chatwoot). Se guarda el clic más reciente (Meta atribuye al último).
- **Disparo**: al llegar cada mensaje (después de mover la etapa), al confirmarse un cobro (`lib/cobros/servidor.ts`) y en el cron diario `/api/cron/anuncios` (respaldo, últimos 60 días).
- **n8n «iAgente 321 INMO V2»** (`kdtUTHuszghCNPQ1`): «Preparar CRM Body» ahora manda `ctwa_clid`, `ctwa_at`, `ctwa_canal='inmo'` (solo si el clic es de las últimas 24 h, igual que `anuncio_id`). Guardado como versión nueva, **sin publicar**. Volver atrás: versión `2e7bae95-eed6-4af5-98fc-65a2a78b3a71`; la publicada sigue siendo `a6c7f527-7cf3-4a12-a87f-cd46f9276fe0`. Ojo: al publicar también sale el cambio del 2026-11-01 (`tiene_terreno=false`), que estaba guardado y sin publicar.
- Prueba: `npx tsx --env-file=<.env.local> scripts/prueba-meta-eventos-whatsapp.ts` → OK.

### Falta para que corra (en este orden)
1. Byron pega `sql/105_meta_eventos_whatsapp.sql` en el SQL Editor de Supabase.
2. Publicar la versión nueva del workflow de n8n (Byron o esta sesión con su «dale»).
3. Prueba real: un clic propio en un anuncio a WhatsApp (o el primer lead real) → el lead tiene `ctwa_clid` → `meta_eventos` con `LeadSubmitted` enviado → visible en el Administrador de eventos (dataset `1708446220938385`).
4. Con eso, Black Friday se activa optimizando a conversaciones y Meta ya recibe calificados y compras. Pasar la optimización a compra cuando haya volumen.

### Hallazgos
- El píxel 321 recibe solo eventos del navegador (PageView, ViewContent, Seccion); nunca le había llegado un evento del servidor. El envío por servidor funciona (probado hoy): simplemente no hubo formularios ni cobros que lo dispararan. La coincidencia automática avanzada está apagada (activarla en el Administrador de eventos).
- Las páginas /cargotectura, /byroncujano y /sitio cargan el píxel 321.
- CRM al 2026-11-08: 220 leads reales, 213 con teléfono, 113 vinieron de anuncio, 0 con monto cerrado.
