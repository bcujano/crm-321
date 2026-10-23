# APIs para generar contenido: cuáles, cuánto cuestan y cómo conseguirlas (2026-10-22)

> Los precios y cupos gratuitos cambian seguido y las fuentes que encontré **no coinciden** entre sí: confírmalos en la página oficial al crear cada cuenta. Lo marcado «verificar» es lo que más cambia.
> Dónde se cargan: **CRM** (Vercel → Settings → Environment Variables) y **motor** (GitHub → postpro-321 → Settings → Secrets → Actions; y Railway → servicio `postpro-321` → Variables, solo para el respaldo). Nunca se pegan en el código ni en el chat.

## Orden de los modelos de texto (desde 2026-10-22)
**Claude (Anthropic) es el principal** para guiones, captions, planes y animaciones; **OpenAI es el respaldo automático** (si Claude no tiene saldo, no responde o devuelve algo roto, la misma petición sale por OpenAI y queda en el registro). Variables del motor: `ANTHROPIC_API_KEY` (principal), `OPENAI_API_KEY` (respaldo y voz), `MOTOR_LLM_PRINCIPAL=openai` para invertir el orden, `MOTOR_MODELO_CLAUDE` / `MOTOR_MODELO_OPENAI` para cambiar de modelo. La voz en off sigue siendo de OpenAI.

## Lo imprescindible hoy (para producir ya)
| Para qué | Servicio | Variable | Dónde se consigue | Costo orientativo |
|---|---|---|---|---|
| Guion del reel (director IA), voz en off, animaciones de respaldo | **OpenAI** | `OPENAI_API_KEY` | platform.openai.com → **API keys** → *Create new secret key*. Antes: **Billing** → cargar saldo (prepago, desde US$ 5). La suscripción de ChatGPT **no** incluye API. | Guion: centavos por reel. Voz (`gpt-4o-mini-tts`): centavos por reel. Verificar tarifas en su página de precios. |
| Imágenes, respaldo y pruebas | **Google AI Studio (Gemini)** | `GOOGLE_AI_API_KEY` | aistudio.google.com/apikey → *Create API key* (cuenta de Google). Tiene cupo gratis; si lo superas hay que activar facturación en Google Cloud. | «Nano Banana» = `gemini-2.5-flash-image` (≈ US$ 0,04/imagen pagada; **verificar** el cupo gratis actual). «Nano Banana Pro» = `gemini-3-pro-image-preview` (≈ US$ 0,13/imagen 2K). Imagen 4 ≈ US$ 0,04. |
| Animaciones con mejor criterio de diseño | **Anthropic (Claude)** | `ANTHROPIC_API_KEY` | console.anthropic.com → API Keys; cargar saldo en Billing. | Centavos por animación. Ya usado por «Animaciones» (con respaldo OpenAI). |

## Gratuitas o de bajo costo para ir probando (el Laboratorio las compara)
| Servicio | Variables | Dónde se consigue | Notas |
|---|---|---|---|
| **Cloudflare Workers AI** (FLUX.1 schnell) | `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` | dash.cloudflare.com → cuenta gratis → *Workers AI* → *Use REST API* → crear token con permiso «Workers AI». El Account ID está en la barra lateral. | Cupo diario gratis (≈ 10.000 «neurons» al día, **verificar** si FLUX schnell entra). FLUX.1 schnell es Apache 2.0 (uso comercial permitido). |
| **Hugging Face** (FLUX.1 schnell vía Inference Providers) | `HF_TOKEN` | huggingface.co/settings/tokens → *Create new token* (tipo *Read/Inference*). | Cupo gratis mensual limitado. Los endpoints cambian de nombre: si falla, es lo primero a revisar. |
| **Pollinations** | `POLLINATIONS_API_KEY` (opcional) | pollinations.ai | Las fuentes **discrepan**: unas dicen que no pide clave, otras que ya usa créditos. El Laboratorio lo prueba sin clave. |
| **edge-tts** (voz de Microsoft Edge, ya en `requirements.txt`) | ninguna | — | Voces en español gratuitas; es un respaldo de voz si se acaba el saldo de OpenAI (no integrado aún). |
| **Pexels / Pixabay** (fotos y video libres) | `PEXELS_API_KEY` | pexels.com/api → *Get Started* (gratis). | Para el futuro banco multimedia: clips de apoyo con licencia libre. |

## Video generativo (más caro; por ahora NO)
- **Higgsfield**: apagado por decisión de Byron (`MOTOR_HIGGSFIELD=0`). Para reactivarlo: `MOTOR_HIGGSFIELD=1` en Railway.
- **Veo (Google)**: de pago, por segundo; se activa con `RESPALDO_VIDEO_VEO=1`. **OpenAI Sora**: una fuente dice que la API se apaga el 24-sep-2026 → no construir sobre ella (verificar).
Los reels del Estudio no lo necesitan: se dibujan con código.

## Cómo se prueba cada una (Laboratorio)
Marketing → **Animaciones y Reels** → pestaña **Laboratorio de motores**: aparecen los motores; los que tienen clave puesta se pueden marcar; «Probar» manda el mismo pedido a todos y muestra imagen, tiempo y costo. Con **Sirve / Descartar** anotas tu decisión. Los que falten dicen qué clave cargar y dónde conseguirla.

## Orden sugerido para arrancar hoy
1. `OPENAI_API_KEY` (con US$ 10 de saldo alcanza para muchas piezas) → guion + voz + animaciones.
2. `GOOGLE_AI_API_KEY` (gratis para empezar) → imágenes de respaldo y pruebas.
3. `ANTHROPIC_API_KEY` → mejores animaciones.
4. Cloudflare y Hugging Face (gratis) → comparar calidad en el Laboratorio.
5. Cargar las claves 1–2 también como **secretos de GitHub** (`SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GOOGLE_AI_API_KEY`) para que el render salga de GitHub y no de Railway.
