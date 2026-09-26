> **Ojo:** la documentación del sistema (docs 01 al 11) **no está en este repositorio todavía**: vive en
> `bcujano/postpro-321`, carpeta `listapro/docs/`. Ver `docs/00-DONDE-ESTA-LA-DOCUMENTACION.md`.
> Byron decidió mudarla aquí el 2026-09-26; el runbook está en `listapro/docs/06-estado-y-continuacion.md`.

# CRM 321 Soluciones Inmobiliarias

> **LEER PRIMERO:** el mapa completo y vigente del sistema está en
> `G:/Other computers/Workstation DELL/DELL-BYRONCUJANO/Escritorio/Eccentric Inc/AiUDA/PROYECTOS/321 INMO/REDES SOCIALES AUTOMATICAS/listapro/docs/08-mapa-del-sistema/00-LEEME.md`
> (auditoría del 2026-09-19). Este archivo tiene partes desactualizadas; si algo choca, manda el mapa.
> Nunca preguntarle a Byron qué existe: investigar el código, n8n, Supabase, Railway y Vercel.

## Reglas
1. Leer archivos existentes ANTES de escribir código.
2. Investigar a fondo ANTES de implementar. No parches a ciegas.
3. Preferir editar sobre reescribir archivos completos.
4. Probar el código antes de declarar terminado.
5. Sin texto de relleno. Directo al punto.
6. Toda la UI en español con tildes y ñ correctas.
7. Las instrucciones del usuario siempre tienen prioridad.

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
