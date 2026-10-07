# Pruebas de Academy (de punta a punta)

Scripts de Node que crean datos y usuarios temporales, prueban y **lo borran todo al final**. Se ejecutan desde la raíz del repo, con las
variables de `.env.local`:

```bash
node --env-file=.env.local scripts/academy-pruebas/<script>.mjs
```
`BASE` cambia el servidor probado (por defecto, el de cada script).

| Script | Qué prueba | Dónde correrlo |
|---|---|---|
| `dev-seguro.mjs` | Servidor local en 3322 sin Pixel y con dirección falsa, para recorrer la landing y el CRM sin disparar nada real | Local (`crm-321-seguro` en launch.json) |
| `verifica-sql-044.mjs` | Tablas, columnas, bucket y migración del SQL 044 | Cualquiera (solo lectura) |
| `e2e-v2-materiales-biblioteca.mjs` | Facilitadores, organizaciones, objetivo/recargo, IA con tope de costo, materiales y permisos, exportaciones, biblioteca (subida firmada), uso de IA, landing | Producción (`BASE` por defecto). Gasta ≈ $0,002 de IA |
| `e2e-economia-permisos.mjs` | Que el facilitador no vea la economía y el admin sí | Local (`npm run dev` en 3321) o `BASE=https://crm.321archlab.com` |
| `e2e-v1-inscripcion-pago-agente.mjs` | Inscripción, diagnóstico, pago manual, cupo lleno, lista de espera, asistencia, certificado, enrutador y agente | **SOLO local**: `ACADEMY_PIXEL_ID= DIRECCION_TELEFONO=+593000000000 npx next dev -p 3322` y `BASE=http://localhost:3322`. En producción dispararía WhatsApp a dirección y eventos al Pixel real |

| `usuario-temporal.mjs crear/borrar <archivo>` | Crea/borra un superadmin temporal para recorrer pantallas en el navegador (credenciales solo en el archivo) | Cualquiera |
| `prueba-filtro.mjs` | Filtro de nivel (incl. por curso), wizard sin vacíos, `/pagar` exige diagnóstico y que la persona escriba primero, sin mensajes antes de que escriba | **Producción** (curso y personas temporales, se borran) | · **Desde 2026-10-06 usa el diagnóstico de 2 preguntas y la escala 0/25/60/100; 18/18. NO correrla contra producción** (un apto dispara `LeadCalificado` al Pixel real): `BASE=http://localhost:3322`.
| `prueba-borrados.mjs` | Borrado de cursos (protegido con pagos) y de personas en lote | Producción (temporales) |
| `agente-link.mts` | Llama al agente con un lead aprobado y comprueba que entrega el link (`DIRECCION_TELEFONO=+593000000000 ACADEMY_PIXEL_ID= npx --yes tsx --env-file=.env.local scripts/academy-pruebas/agente-link.mts`). Gasta ≈ $0,001 de IA | Local contra la base real (temporales, se borran) |
| `agente-diagnostico-chat.mts` | Agente de toda la academia: saludo sin contexto, botón de la landing, diagnóstico completo por chat (debe terminar con el link de pago) y tema ajeno (`DIRECCION_TELEFONO=+593000000000 ACADEMY_PIXEL_ID= npx --yes tsx --env-file=.env.local …`). ≈ $0,02 de IA | Local contra la base real (teléfono falso, se borra) |
| `material-ia.mjs estimar/generar` | Estima o genera un material con IA con el costo a la vista | Producción |
| `cambiar-estado.mjs <curso> <estado>` | Cambia el estado de un curso por la API (con lista de verificación) | Producción |
| `meta-activar-eventos.mjs [eventos o audiencias]` | Registra eventos de activación en el Pixel y crea audiencias/conversión (ya ejecutado el 2026-10-05: **no repetir** sin motivo) | Producción |
| `prueba-payphone.mjs` | PayPhone automático: crea el link de $1,06 (precio × 1,06), lo reutiliza, rechaza notificaciones sin secreto y no marca pagada una notificación falsa. Crea diagnóstico y «escribió primero». Deja **un** evento InitiateCheckout en el Pixel real (con datos falsos) | **Producción** (curso y persona temporales, se borran) · 6/6 |
| `prueba-gratis.mjs [slug]` | Curso gratuito: sin diagnóstico no confirma, exige escribir primero, `/pagar` confirma sin cobrar (monto 0, forma «gratis», sin pago ni link) | **Servidor local seguro** (`BASE=http://localhost:3322`); persona temporal que se borra · 9/9 |
| `limpiar-pruebas.mjs <teléfonos…>` | Borra personas por teléfono con todo lo que cuelga (cascada) y verifica que no queden huérfanos | Cualquiera (pide cuidado: borra de verdad) |

**Obsoletos o a revisar:** `e2e-v1-inscripcion-pago-agente.mjs` se escribió antes del filtro de nivel, de «WhatsApp primero» y del cambio de bienvenida; probablemente falle. Actualizarlo antes de usarlo.

Notas: el e2e v1 espera el curso de prueba que él mismo crea y borra; si falla a medias, revisar que no queden filas `*Prueba*` en `academy_leads` ni cursos «Prueba … borrar».

## Otros scripts del repo (fuera de esta carpeta)
| Script | Para qué |
|---|---|
| `scripts/vectorial-prueba.mts` | Piezas de ejemplo del generador vectorial en `tmp-vectorial/` (no se sube) |
| `scripts/vectorial-curso.mts` | Piezas con los datos reales del Taller (solo lectura) |
| `scripts/vectorial-estilos.mts [plantilla] [formato]` | La misma pieza en los 10 estilos de las landings |
| `scripts/vectorial-fuentes.mts` | Una pieza de cada fuente real (propiedad, Airbnb, catálogo) |
| `scripts/ebook-prueba.mts [1\|2] [estilo]` | Genera el ebook del Taller en `tmp-ebook/` sin subir a Storage (el nivel 2 gasta ≈ $0,004 de IA) |
| `scripts/academy-banco/crear-banco.mts [--estimar] [--solo=título]` | Crea el banco de 23 cursos gratis (idempotente). **Ya ejecutado el 2026-10-07: no repetir** salvo para agregar cursos |

Nota: `limpiar-pruebas.mjs`, `usuario-temporal.mjs` y los `tmp-*` no deben dejar nada: al terminar, `academy_leads` debe tener solo personas reales (ver HANDOFF §0.2).
