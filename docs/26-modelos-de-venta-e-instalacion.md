# Modelos de venta e instalación (2026-10-22)

El mismo código se vende de dos maneras. Las dos usan el mismo repositorio (`main`); cambia dónde vive la base y quién la administra.

| | Suscripción (SaaS) | Licencia (sistema propio) |
|---|---|---|
| Dónde corre | Plataforma de 321 (un Supabase y un Vercel compartidos) | Instalación aparte del cliente: su Supabase, su Vercel, su n8n |
| Separación de datos | `empresa_id` en cada fila + acceso solo por el servidor (migraciones 060–062) | Total: la base es solo de ellos |
| Cobro | Mensual/anual por plan o por usuario; prueba gratis | Instalación (una vez) + licencia anual con soporte y actualizaciones |
| Actualizaciones | Automáticas para todos | Por versión, con el contrato de soporte |
| Para quién | Inmobiliarias pequeñas y medianas | Cadenas y quien exige datos aparte |

## Qué ya está listo
- Identidad por variables de entorno (`lib/empresa.ts`, `.env.local.example`): nombre, ciudad, WhatsApp, sitio, dominios.
- Aislamiento por empresa en las rutas con sesión (`lib/cliente-empresa.ts`).
- Todas las tablas cerradas a la llave pública (062).
- Política de privacidad y términos (`/privacidad`, `/terminos`) — **revisar con abogado**.
- Revisión automática (CI), pruebas, avisos de error (`ERROR_WEBHOOK_URL`).

## Qué falta para vender SaaS
1. Conectar la clave de empresa (`x-empresa-clave`, ver docs/25 §11) en el resto de webhooks, rutas públicas y tareas programadas (hoy solo están `/api/webhook` y `/api/publico/lead`).
2. Registro de empresa nueva, plan, cobro automático y baja.
3. Claves únicas por empresa (p. ej. teléfono del lead) y RLS por empresa dentro de la base.
4. Contrato de servicio (SLA), acuerdo de procesamiento de datos y términos comerciales, hechos por un abogado.
5. Supabase Pro, respaldos probados y monitoreo.

## Instalación de una licencia (runbook)
1. Crear proyecto Supabase, proyecto Vercel (conectado a una copia privada del repo) y n8n del cliente.
2. Generar el SQL: `node scripts/armar-instalacion.mjs` → `instalacion/base-completa.sql`; pegarlo en el SQL Editor del cliente.
3. Definir las variables de entorno del cliente (`.env.local.example`): Supabase, nombre, ciudad, WhatsApp, dominios, Meta/WhatsApp/OpenAI propias.
4. Crear el primer usuario administrador en Supabase Auth y su fila en `agents` con `role = 'superadmin'`.
5. Cargar su catálogo, plantillas y datos (no se instalan datos de 321).
6. Probar: login, crear lead, cotización PDF, landing, WhatsApp de prueba.
7. Entregar con el contrato de licencia y soporte.

### Foto del esquema (sin terminal)
La reconstrucción desde `sql/` da 16 errores conocidos porque la base de 321 tiene tablas creadas a mano en el panel (`meta_referrals`) y columnas viejas (`properties.fotos_url`, `scheduled_follow_ups.step_number`), y un orden que no coincide. Para una instalación limpia se usa una foto del esquema real, sin datos:
1. Supabase → SQL Editor → New query → pegar el contenido de `scripts/exportar-esquema.sql` → Run. Devuelve una sola celda `esquema`.
2. Copiar la celda (clic en la celda → copiar).
3. GitHub → repositorio → Add file → Create new file → nombre `instalacion/esquema-base.sql` → pegar → Commit changes a `main`.
Su primera línea dice `-- baseline: 063`: `armar-instalacion.mjs` lo usa como base y suma solo las migraciones posteriores.
Probado: el generador se ejecutó contra una base reconstruida (98 tablas, 1413 columnas, 324 índices, 375 restricciones, 55 funciones) y el resultado, cargado en una base vacía, dio 0 errores y los mismos conteos.

## Estándares a cumplir, por etapa
- Ya: LOPDP (privacidad, derechos del titular), OWASP básico (llave pública cerrada, webhooks firmados, límites de peticiones).
- Siguiente: GDPR/CCPA si se vende fuera de Ecuador, SLA, DPA, prueba de penetración externa, registro de accesos.
- Después: SOC 2 Tipo I → II o ISO 27001.
