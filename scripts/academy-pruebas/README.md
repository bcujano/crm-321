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
| `prueba-filtro.mjs` | Filtro de nivel (incl. por curso), wizard sin vacíos, `/pagar` exige diagnóstico y que la persona escriba primero, sin mensajes antes de que escriba | **Producción** (curso y personas temporales, se borran) |
| `prueba-borrados.mjs` | Borrado de cursos (protegido con pagos) y de personas en lote | Producción (temporales) |
| `agente-link.mts` | Llama al agente con un lead aprobado y comprueba que entrega el link (`DIRECCION_TELEFONO=+593000000000 ACADEMY_PIXEL_ID= npx --yes tsx --env-file=.env.local scripts/academy-pruebas/agente-link.mts`). Gasta ≈ $0,001 de IA | Local contra la base real (temporales, se borran) |
| `agente-diagnostico-chat.mts` | Agente de toda la academia: saludo sin contexto, botón de la landing, diagnóstico completo por chat (debe terminar con el link de pago) y tema ajeno (`DIRECCION_TELEFONO=+593000000000 ACADEMY_PIXEL_ID= npx --yes tsx --env-file=.env.local …`). ≈ $0,02 de IA | Local contra la base real (teléfono falso, se borra) |
| `material-ia.mjs estimar/generar` | Estima o genera un material con IA con el costo a la vista | Producción |
| `cambiar-estado.mjs <curso> <estado>` | Cambia el estado de un curso por la API (con lista de verificación) | Producción |
| `meta-activar-eventos.mjs [eventos o audiencias]` | Registra eventos de activación en el Pixel y crea audiencias/conversión (ya ejecutado el 2026-10-05: **no repetir** sin motivo) | Producción |
| `prueba-payphone.mjs` | **OBSOLETO**: exige diagnóstico y que la persona haya escrito; actualizar antes de usar | — |

**Obsoletos o a revisar:** `e2e-v1-inscripcion-pago-agente.mjs` se escribió antes del filtro de nivel, de «WhatsApp primero» y del cambio de bienvenida; probablemente falle. Actualizarlo antes de usarlo.

Notas: el e2e v1 espera el curso de prueba que él mismo crea y borra; si falla a medias, revisar que no queden filas `*Prueba*` en `academy_leads` ni cursos «Prueba … borrar».
