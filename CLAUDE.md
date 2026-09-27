# CRM 321 Soluciones Inmobiliarias

> **LEER PRIMERO, EN ESTE ORDEN:**
> 1. [`docs/12-pendientes.md`](docs/12-pendientes.md) — **la lista única de todo lo que está abierto**,
>    en orden de ataque. Es lo que dice qué hacer ahora.
> 2. [`docs/08-mapa-del-sistema/00-LEEME.md`](docs/08-mapa-del-sistema/00-LEEME.md) — cómo funciona todo.
> 3. [`docs/06-estado-y-continuacion.md`](docs/06-estado-y-continuacion.md) — el porqué y las decisiones cerradas.
> Este archivo tiene partes desactualizadas; si algo choca, manda el mapa.
> Nunca preguntarle a Byron qué existe: investigar el código, n8n, Supabase, Railway y Vercel.

## Reglas
1. Leer archivos existentes ANTES de escribir código.
2. Investigar a fondo ANTES de implementar. No parches a ciegas.
3. Preferir editar sobre reescribir archivos completos.
4. Probar el código con DATOS REALES antes de declarar terminado.
5. Sin texto de relleno. Directo al punto.
6. Toda la UI en español con tildes y ñ correctas.
7. Las instrucciones del usuario siempre tienen prioridad.

## Reglas de producto que no se negocian

Estas cuatro salieron de revisiones de Byron y aplican a **todo** lo que se construya de aquí en
adelante. Si una pantalla nueva no las cumple, no está terminada.

**A. Todo término lleva su icono de ayuda.** *(Byron, 2026-09-27: «quiero establecer una regla para
desarrollo de este sistema: todo debe tener su icono ayuda y su explicación».)*
Cada palabra técnica que aparece en pantalla se define en `src/lib/glosario.ts` con las cuatro líneas
—qué es · de dónde sale · cómo afecta · ejemplo— y se muestra con `<Ayuda termino="clave" />`.
Un término en pantalla sin su ayuda es un error, igual que un `any` sin justificar.

**B. Todo resultado se interpreta solo (regla R1).** Cada pantalla que muestre datos lleva su bloque
`<Lecturas>`: plegable, **cerrado por defecto**, sin repetir lo que ya está a la vista, diciendo qué
decisión sale y **con qué cruzarlo** (`cruzar`, con enlace directo). Las lecturas viven en
`src/lib/lecturas*.ts`.

**C. Ningún número lo escribe un modelo de lenguaje.** Toda conclusión es una cuenta sobre datos que
el sistema ya tiene, con su origen. Si falta el dato, la lectura **no aparece** y se dice que falta.
Nunca se rellena, nunca se estima en silencio.

**D. Escrito para el usuario, no para el desarrollador.** «Los leads sin teléfono», nunca «el campo
`telefono`». Y no se le explica al usuario cómo está hecho el sistema: se le dice qué hacer.

## Stack
Next.js 15 App Router, React 19, TypeScript, Tailwind CSS, Supabase (PostgreSQL + Storage), Meta Marketing API v22.0, OpenAI (gpt-4.1-mini, gpt-image-1, tts-1), Google Imagen 3, Retell AI, ffmpeg-static, n8n.

## Producción
- URL: https://crm.321archlab.com
- Repo: github.com/bcujano/crm-321
- Deploy: Vercel (auto-deploy en push a main)
- Checkpoint actual: tag v1.4-seguimientos-chatwoot-fix

## Módulos
- **Ventas**: Dashboard, Pipeline Kanban, Leads, Seguimientos, Citas
- **Catálogo**: Propiedades, Base Precios CAMICON, Catálogo 321, Catálogo Público
- **Operaciones**: Obras (fases, personal, pagos), Admin Airbnb (reservas, gastos), 321 Post Pro (contenido IA + Instagram), **321 AdsBoom** (Meta Ads)
- **Análisis**: Reportes Ventas, Reportes Post Pro
- **Admin**: Agentes, Configuración, Calculadora ROI

## AdsBoom (funcional v1.1)
- Flujos: IA (GPT genera plan completo) y Manual (paso a paso)
- Formatos: imagen, carousel, reel (MP4 real via ffmpeg)
- Destinos: WhatsApp, Web, Formulario CRM
- Targeting: ciudades Ecuador, intereses Meta API, Advantage+ audience
- Generación de imágenes: OpenAI gpt-image-1 / Google Imagen 3
- Métricas: sync desde Meta (reach, impressions, clicks, spend, CTR)
- Reel Pro: texto overlay (Canvas browser) + voiceover TTS + descarga MP4
- Texto renderizado en browser Canvas (no depende de fuentes del servidor)
- Audio auto-ajustado a duración del video (ffprobe)

## Archivos clave AdsBoom
- `src/app/api/ads-manager/route.ts` — Backend API (todas las acciones Meta)
- `src/app/ads-manager/page.tsx` — Frontend UI completo
- `src/lib/video-generator.ts` — Generador MP4 con ffmpeg
- `next.config.ts` — serverExternalPackages: ffmpeg-static

## Variables de entorno
META_PAGE_ACCESS_TOKEN, META_AD_ACCOUNT_ID, META_PAGE_ID, META_PIXEL_ID, META_IG_USER_ID, OPENAI_API_KEY, GOOGLE_AI_API_KEY, SUPABASE_SERVICE_ROLE_KEY, RETELL_API_KEY

## Notas Meta API v22.0
- advantage_audience=1 obligatorio → age_min max 25, age_max fijo 65
- WhatsApp CTA: { type: 'WHATSAPP_MESSAGE', value: { app_destination: 'WHATSAPP' } } SIN link
- ABO requiere is_adset_budget_sharing_enabled=false explícito
- CBO requiere budget_rebalance_flag=true + daily_budget en campaña
- Las imágenes de Google Drive necesitan conversión a URL directa (toDirectUrl)
- slideshow_spec de Meta NO funciona → usar ffmpeg para generar MP4 real
