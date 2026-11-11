# HANDOFF · Infraestructura (Supabase, n8n, Railway, Vercel, Git)

> **LEER si** vas a tocar n8n, Railway, Supabase, Vercel, DNS, variables de entorno, workflows programados o el estado de `main`.
> **Dueño:** la sesión «gerente de servidores». Las demás sesiones **no editan ni publican workflows de n8n** sin avisarle
> y sin respaldo previo (guardar `get_workflow_details` antes de cualquier cambio). Código de aplicación NO es de esta área.
> Mapa base (septiembre, desactualizado en conteos): `docs/08-mapa-del-sistema/04-datos-infraestructura-n8n.md`.

## 2026-11-11 (tarde) · Supabase leído en el panel (solo lectura)
Organización «Emprendimientum», proyecto `crm-321` (rama `main`, producción). **Ya NO es plan gratis: está en Pro.** Ciclo de facturación
11-nov → 11-dic (empieza hoy; sin facturas pasadas), por lo que el 402 de la noche del 10-nov coincide con el paso de gratis a Pro (inferido, no
confirmado). CLAUDE.md regla H y varias notas aún dicen «plan gratis»: están desactualizadas.
| Medida | Valor | Límite Pro | Lectura |
|---|---|---|---|
| Base de datos | 78 MB (+96 MB WAL, 170 MB sistema) = 0,34 GB | disco 8 GB | holgado (4 %) |
| Storage (archivos) | 3,76 GB | 100 GB | holgado |
| Egress | 0,59 GB (0,40 GB en caché) | 250 GB | holgado |
| Disk IO Balance | 99 % | — | sin presión de IO |
| CPU / memoria | 6 % / 49 % | compute Micro (1 GB) | memoria a vigilar, no urgente |
| Compute | Micro, 20 h en el ciclo | $10 de crédito incluido | sin costo extra |
- **Spend cap ACTIVADO**: si alguna cuota se excediera, el proyecto pasaría a solo lectura / lentitud en vez de cobrar. Con el uso actual no hay riesgo;
  decisión de Byron si quiere desactivarlo para no tener nunca un corte.
- No hace falta recortar nada en la base. Las reglas de «escrituras en lote» (H) siguen siendo buena práctica, pero ya no es una emergencia.

## 2026-11-11 · Primera auditoría (solo lectura, nada modificado)

### Piezas y estado
| Pieza | Estado | Nota |
|---|---|---|
| Railway `321` (Primary, Worker, Postgres, Redis, Chatwoot, Valkey, postpro-321) | SUCCESS | `webhook-321inmo` sin despliegue: abandonado, a propósito |
| n8n (`primary-production-ed243.up.railway.app`) | `/healthz` 200 | 33 workflows |
| CRM Vercel (`crm.321archlab.com`) | 200 | despliega solo desde `main`, varios despliegues por hora |
| Academy (`academy.321archlab.com`) | 200 | |
| Chatwoot | 200 | |
| `postpro.321archlab.com` | `/` da 404 **a propósito** | ver abajo |

### `postpro.321archlab.com` da 404: NO es una falla
`postpro-321/main.py` tiene `SoloMotorMiddleware` (hardening): solo deja pasar `/api/motor/*` y `/salud`; todo lo demás devuelve 404 para que nadie gaste OpenAI
sin autenticación. `/salud` → `{"ok":true}` y `POST /api/motor/procesar` responde 200 a n8n (logs de Railway). Para reactivar las rutas viejas hay
que poner `POSTPRO_LEGACY=1` en Railway, **no** hacerlo sin necesidad. Para comprobar que está vivo usar `/salud`, no `/`.

### Fallos de n8n del 10–11 nov (129 ejecuciones con error) y su causa
1. **Supabase `crm-321` respondió `402 Payment Required`** el 10-nov ~19:30 hora local (00:26–00:46 UTC del 11-nov; visto en el Motor de Contenido
   y «Obtener Seguimientos»). Es el límite del plan gratis (regla H). Hoy responde bien (REST 170–300 ms). **Pendiente:** ver en el panel
   de Supabase → Settings → Billing/Usage qué cuota se pasó (egress, disco, IO) y decidir plan Pro o recorte. Requiere que Byron inicie sesión en
   supabase.com (la sesión del navegador no la tiene) o dé un Access Token.
2. **DNS `EAI_AGAIN`** en el n8n de Railway 04:46–05:32 UTC del 11-nov (~45 min) → fallaron Motor, Academy y Post Pro. Se recuperó solo. Los
   reintentos del nodo no ayudan en un corte de 45 min.
3. **«Seguimiento Automático 321 V6.1» (`xBmNcOiaWP9YxBCP`)**: ~11 % de corridas fallan en «Marcar Enviado CRM»: `/api/webhook`
   `mark_follow_up_done` responde 500 con `PGRST102 Empty or invalid json` (intermitente, PostgREST/Supabase). **El follow-up sí queda marcado
   `sent`** (verificado con el id `b0d582af…`), por eso no hay doble envío; se puede perder la actividad del lead y el contador. Arreglo = código
   (idempotente + try/catch aparte) en `src/app/api/webhook/route.ts`: es del área Agente/Seguimiento. **RESUELTO el 2026-11-11** por esa sesión
   (commit `08b63baa`, verificado en `origin/main`): ahora responde 200 aunque falle Supabase al registrar actividad/lead. Falta comprobar que en
   las próximas corridas de V6.1 ya no aparezca el error en «Marcar Enviado CRM».
4. **«Post Pro – Publicar Programadas» (`EUOjH9vDVTkvaGnl`)**: `GET /api/post-pro/schedule` → 500 «Reel timeout». El reel tarda más que el límite.
   Del área Marketing (avisada).
5. **Google Sheets**: `appendFollowUpLog: The caller does not have permission` (no bloqueante). La service account perdió permiso sobre la hoja
   «DATA 321 INMO». Pendiente de Byron: volver a compartir la hoja con la service account (o desactivar ese log).

No se editó ningún workflow: las causas son cuota de Supabase, DNS del proveedor y código de aplicación, no la lógica de los workflows.

### Sesiones avisadas (2026-11-11)
Seguimiento/Agente/Citas, Fábrica de reels, AiUDA, Redes (revisión continua): reciben los puntos 1–5 y la regla de no tocar n8n sin avisar.

### Orden de la casa (Git)
- `main` del checkout principal estaba 14 commits atrás de `origin/main` (normal: se trabaja en worktrees).
- 31 worktrees en `.claude/worktrees/`: varios de ramas viejas (`agent-*`, `ecstatic-wright`, `nostalgic-wing`, `reverent-carson`…). **Limpiar solo con
  permiso de cada dueño** (regla 3 de CLAUDE.md); no se borró ninguno.
- `.git` pesa 245 MB; 4 archivos `tmp_pack_*` huérfanos (~4,7 MB) en `.git/objects/pack/`: seguros de borrar cuando ninguna sesión esté
  haciendo `git fetch/gc`. 2 entradas en la pila de stash (ajenas, no tocar).
- 52 archivos sin seguir en `docs/capturas/` (PNG/JPG de otras sesiones): ocupan espacio; deciden sus dueñas.
- CI: `.github/workflows/ci.yml`. No hay `gh` instalado en esta PC: no pude leer el último resultado de Actions (regla 9). Pendiente instalar `gh` o
  revisar en GitHub → Actions.

### Cómo auditar Supabase hoy (lo que SÍ se puede hacer)
- Con `SUPABASE_SERVICE_ROLE_KEY` de `.env.local` por REST: conteos exactos y latencia. Conteos al 2026-11-11: `leads` 247, `lead_activities` 4 070,
  `scheduled_follow_ups` 4 103, `follow_up_logs` 672, `publicaciones_programadas` 475.
- Lo que NO se puede por REST: tamaño en disco, índices, IO, consultas lentas, cuotas. Necesita el panel (Reports/Usage) o un Access Token de
  Supabase (Account → Access Tokens) para la API de gestión.

### Pendientes de esta área (en orden)
1. ~~Leer cuota/uso de Supabase~~ HECHO (tabla de arriba): Pro, todo holgado, el 402 fue el cambio de plan.
2. Decidir si se desactiva el spend cap (hoy activo) y corregir «plan gratis» en CLAUDE.md (regla H) — CLAUDE.md lo cambia quien tenga permiso de Byron.
3. Re-compartir hoja «DATA 321 INMO» con la service account.
4. Instalar `gh` para ver Actions.
5. Alertas: confirmar que «321 INMO – Alertas de Error» (`8L1IHgJRh8LU7Mfj`) cubre Seguimiento, Motor y Post Pro (hoy cada falla se enteró por revisión manual).
6. Actualizar el mapa `04-datos-infraestructura-n8n.md` (conteos de septiembre).
