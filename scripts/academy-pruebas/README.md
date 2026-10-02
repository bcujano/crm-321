# Pruebas de Academy (de punta a punta)

Scripts de Node que crean datos y usuarios temporales, prueban y **lo borran todo al final**. Se ejecutan desde la raíz del repo, con las
variables de `.env.local`:

```bash
node --env-file=.env.local scripts/academy-pruebas/<script>.mjs
```
`BASE` cambia el servidor probado (por defecto, el de cada script).

| Script | Qué prueba | Dónde correrlo |
|---|---|---|
| `verifica-sql-044.mjs` | Tablas, columnas, bucket y migración del SQL 044 | Cualquiera (solo lectura) |
| `e2e-v2-materiales-biblioteca.mjs` | Facilitadores, organizaciones, objetivo/recargo, IA con tope de costo, materiales y permisos, exportaciones, biblioteca (subida firmada), uso de IA, landing | Producción (`BASE` por defecto). Gasta ≈ $0,002 de IA |
| `e2e-economia-permisos.mjs` | Que el facilitador no vea la economía y el admin sí | Local (`npm run dev` en 3321) o `BASE=https://crm.321archlab.com` |
| `e2e-v1-inscripcion-pago-agente.mjs` | Inscripción, diagnóstico, pago manual, cupo lleno, lista de espera, asistencia, certificado, enrutador y agente | **SOLO local**: `ACADEMY_PIXEL_ID= DIRECCION_TELEFONO=+593000000000 npx next dev -p 3322` y `BASE=http://localhost:3322`. En producción dispararía WhatsApp a dirección y eventos al Pixel real |

Notas: el e2e v1 espera el curso de prueba que él mismo crea y borra; si falla a medias, revisar que no queden filas `*Prueba*` en `academy_leads` ni cursos «Prueba … borrar».
