# 03 · Inventario

Fotografía al **2026-09-19**. Actualizar cada vez que se agregue, apague o elimine algo.

> Este documento **no contiene secretos**. Los tokens y claves viven solo en las credenciales de n8n y en las variables de Railway.

## Infraestructura · Railway (proyecto "321", entorno production)

ID del proyecto: `bce4ba8c-175f-46e5-a2c3-b9f2a256f31d` · Workspace: "Byron Cujano's Projects" · Región: us-west2

| Servicio | Qué es | Dominio público | Costo estimado/mes* | Estado |
|---|---|---|---|---|
| `Primary` | n8n (proceso principal) | primary-production-ed243.up.railway.app | ~$1.00 | Activo |
| `Worker` | n8n (ejecuta workflows) | — | ~$1.30 | Activo |
| `Postgres` | Base de datos de n8n | — | ~$0.60 | Activo |
| `Redis` | Cola de n8n | — | <$0.05 | Activo |
| `Chatwoot` | Bandeja de atención de WhatsApp | chatwoot-production-8564.up.railway.app | ~$2.05 | Activo |
| `Postgres-Kb8O` | Base de datos de Chatwoot | — | ~$0.15 | Activo |
| `Valkey` | Caché de Chatwoot | — | <$0.05 | Activo |
| `postpro-321` | Generador de contenido + **Motor de Contenido IA** (este repo, rama `main`; volumen `/data` con la sesión de Higgsfield) | postpro.321archlab.com | ~$0.20 | Activo |
| `webhook-321inmo` | Reservado para el bot Python abandonado | webhook-321inmo-production.up.railway.app | $0 | **Sin despliegue** — candidato a eliminar |

\* Estimación propia a partir del consumo de CPU, RAM, disco y red del 1 al 18 de septiembre de 2026. El estimado oficial de Railway para el proyecto completo ronda **$6–10/mes** de consumo, sin contar la suscripción del plan.

## Costos variables

| Servicio | Uso | Costo aproximado |
|---|---|---|
| OpenAI `gpt-4o-mini` | ~700 tokens por respuesta | ~$0.15 por cada 1.000 respuestas |
| APIs de Meta (Graph, webhooks) | Ilimitado dentro de los límites de uso | $0 |
| Gmail (alertas) | Unos pocos correos al mes | $0 |

## Workflows de n8n (proyecto personal de Byron)

### Redes sociales 321
| ID | Nombre | Estado | Disparador | Notas |
|---|---|---|---|---|
| `EchRf4POS9wM5jXn` | **321 INMO - Webhooks Redes** | ✅ Activo | Webhook `/meta-social` + diario 9:00 | Bot principal |
| `8L1IHgJRh8LU7Mfj` | **321 INMO - Alertas de Error** | ✅ Activo | Error Trigger | Error workflow del bot y del motor |
| `Kl0fYMqT2vCYB8Kv` | **321 Contenido IA - Motor** | ✅ Activo | Cada 10 min | Llama `POST postpro.321archlab.com/api/motor/procesar` (credencial `Motor Contenido 321`) |
| `VSiINByXjgCDpyca` | **321 Marketing iA - Director** | ⏸ Apagado hasta aplicar el SQL 032 | Lunes 8:00 (métricas) · día 24 9:00 (plan + correo) | Llama a `/api/motor/director/*` |
| `5CujrBJuBkWOIXzx` | 321 INMO - Bot Redes Sociales | ⏸ Apagado | Cada 1 min (polling) | Plan B de rollback. Tiene claves pegadas en el código |
| `jFCAj3fL3hYvblC7` | Agente Social 321 - FB & IG V2.0 | ⚠️ Activo sin uso | Webhook `/meta-321` | 0 ejecuciones; Meta no apunta ahí. Candidato a apagar |
| `EUOjH9vDVTkvaGnl` | 321 Post Pro - Publicar Programadas | ✅ Activo | Cada 2 min | ~350 ejecuciones/día |
| `tbshjX8OiBO96iwB` | Generador Contenido Redes 321 V1.0 | ⏸ Apagado | — | — |

### Leads, WhatsApp y CRM 321
| ID | Nombre | Estado | Disparador | Notas |
|---|---|---|---|---|
| `kdtUTHuszghCNPQ1` | iAgente 321 INMO V2 | ✅ Activo | Webhook `/chatwoot-inmobiliaria` | Agente de WhatsApp vía Chatwoot. Verificado por Byron el 2026-09-19 |
| `Mduk8hFNjpJXx5H1` | Meta Referral Capture | ✅ Activo | Webhook `/meta-referral` | Se ejecuta 2 veces al día a las 00:00 y 12:00; no parecen leads reales |
| `NRQQa549NaWIYh1K` | Seguimiento Automatico 321 V6.0 | ✅ Activo | Cada 2 min | — |
| `fTEWBXTrjvjf2DlK` | Mensaje Manual CRM 321 v4.0 | ✅ Activo | — | — |
| `WiaQk993IPnuiHoW` | Dashboard Semanal 321 V1.0 | ✅ Activo | — | — |
| `CNZtP1KD4EYYUJIs` | Recordatorio de Citas 24H - 321 V2.0 | ✅ Activo | — | — |
| `pfryZgQkgb0LI0RL` | Cotizador PDF 321 V1.0 | ✅ Activo | — | — |
| `a3pBRZ2mpTbtpJ3m` | Keep Alive WhatsApp Byron 321 | ✅ Activo | — | — |
| `Wzv4Roi6Fg9KhDmU` | iAgente 321 V3 - Agentes Especializados | ⏸ Apagado | — | Versión experimental |
| `mCIUWzZtyPYhtxve`, `nZ9vp8O52XPPfyzd`, `HqNtbeFAkjceNV0n` | iAgente 321 INMO + Chatwoot (+ CRM) | ⏸ Apagados | — | Versiones anteriores |
| `LW3Sb7CMpa69o2wL` | Seguimiento Automático 321 V5.2 | ⏸ Apagado | — | Versión anterior |

### Otros (no son de 321 INMO)
`KwXcA9aLHMiJadTn` MCP Server - Control n8n · `AXvBxp20t3RoaW4o` Prospector Masivo v2 · `zo2d0zkY6DKqWKdE` Prospector emprendimientum · workflows de **Laundry VIP** (negocio separado, con sus propias credenciales).

## Credenciales en n8n (solo nombres; los valores nunca se documentan)

| ID | Nombre | Tipo | Lo usa |
|---|---|---|---|
| `9pOorsND8snIKerY` | Meta Graph 321 INMO | Header Auth (token de página, no caduca) | Bot de redes |
| `GvNmUCZRx5ZvZerQ` | OpenAi account | OpenAI | Bot de redes, Meta Referral Capture |
| `SjomWqEVtzfHtMdk` | Gmail account | Gmail OAuth2 | Alertas |
| `TGBJ53hagMcO6xZu` | Postgres account | Postgres | Meta Referral Capture, CRM |
| `Le45Kd1Lrwa2Xfuw` | Chatwoot 321 Inmo API | Header Auth | Agente WhatsApp |
| `bvhJ1tJdYoSN3Qic` | Meta WhatsApp 321 Inmo | Header Auth | Agente WhatsApp |
| `DrwRTHsXW2iYeotG` / `xWvSkTp1tmhkoaXY` | WhatsApp OAuth account / WhatsApp account | WhatsApp | — |
| `UjG3GXwNbeCwqwPg` / `Bf29cFYOZos4dYxy` / `4yTewnHVCG0bobGD` | Google Drive / Sheets / Calendar | Google OAuth2 | Varios |

## Higgsfield (plan Plus, créditos del plan vía CLI)

| Recurso | ID | Uso |
|---|---|---|
| Soul **Byron 2.0** | `a9238991-3620-4d2c-8263-7fe6ccdf045c` | Único personaje permitido (imágenes de marca personal) |
| Avatar **Byron 2.0** (Marketing Studio) | `4830213f-c56a-4770-9137-ca68110178e6` | Único avatar parlante (UGC) |
| Avatar "Byron" (viejo) | `c642740d-f0b6-4f1c-a58a-b5691a3aaf49` | En desuso; borrarlo desde la web de Higgsfield |

Costos medidos (créditos): imagen 1–2 · Soul 0,12 · reel Kling 5 s 10 · Veo 3.1 Lite 6 s 6 · Seedance 5 s 35 · UGC 8 s 40 · UGC 15 s 75.

## Variables del motor en Railway (`postpro-321`)
`SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `MOTOR_SECRET`, `OPENAI_API_KEY`, `HIGGSFIELD_SESSION_B64` (semilla de sesión; la sesión viva está en el volumen `/data/higgsfield`), `HIGGSFIELD_SOUL_ID`, `HIGGSFIELD_AVATAR_ID`, `META_INSIGHTS_TOKEN` (token del CRM para Business Discovery). En Vercel: `MOTOR_SECRET`.

## Competencia vigilada (16 cuentas, verificadas con Business Discovery el 2026-09-19)
Inmobiliario: remaxasesoriainmobiliaria, remax_ecuador, century21ec, expecuador, inmobiliarialavina, dinmo.ec, savana_bienes_raices, haus_ec, plusvaliaecuador · Cargotectura: dynhausee, romanscontainer.ec, newhomecontainer · Marca personal: jorge.bienes.raicess, hauserecuador · Referentes: importainer_sa, containerhouse.mx. Cuenta propia: tresdosuno.inmo (7.262 seguidores al 2026-09-19).

## Meta

| Recurso | Valor |
|---|---|
| App | "321 inmo bot redes sociales" · ID `934427546121953` |
| Página de Facebook | "321 Negocios Inmobiliario" · ID `108060001396487` |
| Instagram | @tresdosuno.inmo · ID `17841445688986577` |
| Webhook objeto `page` | `/webhook/meta-social` · campos `feed`, `messages`, `messaging_postbacks`, `message_echoes` |
| Webhook objeto `instagram` | `/webhook/meta-social` · campos `comments`, `messages` |
| Verify token | `inmo321-social-9f4c2a7e` (no es un secreto de acceso; solo valida la suscripción) |
| Permisos del token | `pages_show_list`, `pages_messaging`, `pages_read_engagement`, `pages_manage_metadata`, `pages_read_user_content`, `pages_manage_posts`, `pages_manage_engagement`, `instagram_basic`, `instagram_manage_comments`, `instagram_manage_messages` |
| WhatsApp | Está en **otra** app de Meta, no en esta |

## Contactos que usa el bot

- WhatsApp público para captar leads: `wa.me/593963970078`
- El bot tiene prohibido dar el número personal de Byron.

## Repositorio

- GitHub: `bcujano/postpro-321`, rama `main`. Railway despliega `postpro-321` automáticamente desde aquí.
- Carpeta local: `...\321 INMO\REDES SOCIALES AUTOMATICAS\listapro` (sincronizada con Google Drive).
