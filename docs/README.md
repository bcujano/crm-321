# Documentación del sistema 321 INMO

Sistema integral de **321 Soluciones Inmobiliarias** (Byron Cujano): CRM, mercado y avalúos, datos abiertos del
Municipio de Quito, voz con IA, Marketing iA y las automatizaciones de n8n.

**Vive en el repositorio `bcujano/crm-321`, carpeta `docs/`.** Se mudó aquí el **2026-09-26** desde
`bcujano/postpro-321` (el repo del motor de contenido), donde había nacido cuando el proyecto era solo el motor.

Responsable: Byron Cujano · Última revisión: 2026-09-26

## Orden de lectura al retomar el proyecto

1. [`08-mapa-del-sistema/00-LEEME.md`](08-mapa-del-sistema/00-LEEME.md) — **cómo funciona todo**: CRM, voz
   Retell + Twilio, WhatsApp/Chatwoot, n8n, Supabase, motor, Meta y la navegación vigente.
2. [`12-pendientes.md`](12-pendientes.md) — **LA LISTA ÚNICA de todo lo que está abierto**, en orden de
   ataque. Es el documento que dice qué hacer ahora.
3. [`06-estado-y-continuacion.md`](06-estado-y-continuacion.md) — el **porqué y el contexto**: cómo se
   llegó hasta aquí, los 25 encargos del recorrido de Byron y las decisiones ya cerradas.
4. [`11-sesion-2026-09-26.md`](11-sesion-2026-09-26.md) — el **porqué** de lo más reciente: Municipio, Index,
   navegación, los bugs con su causa raíz y las decisiones que Byron ya cerró.
5. [`10-sesion-2026-09-20.md`](10-sesion-2026-09-20.md) — el porqué de lo anterior: voz reparada, mercado,
   obras, prospección, Panel.
6. [`09-marco-legal-avaluos.md`](09-marco-legal-avaluos.md) — marco legal de avalúos, corretaje y LOPDP.
   Byron **sí** emite avalúos: el foco es la precisión, no los descargos.

**Nunca preguntarle a Byron qué existe o dónde está algo.** Se investiga (código, n8n por MCP, Supabase por
OpenAPI, `railway` / `vercel` CLI) y se documenta en el mapa.

## Todos los documentos

| # | Documento | Para qué sirve |
|---|---|---|
| 01 | [Arquitectura](01-arquitectura.md) | Cómo está armado el sistema de redes y por qué se decidió así |
| 02 | [Runbook de operación](02-runbook-operacion.md) | Qué hacer ante una alerta, cómo revertir, cómo cambiar cosas |
| 03 | [Inventario](03-inventario.md) | Servicios, workflows, credenciales, IDs y costos |
| 04 | [Registro de cambios](04-registro-cambios.md) | Qué se cambió, cuándo y por qué. Lo más reciente arriba |
| 05 | [Riesgos y pendientes](05-riesgos-y-pendientes.md) | Deuda técnica y tareas priorizadas |
| 06 | [**Estado y continuación**](06-estado-y-continuacion.md) | **Dónde quedó el trabajo y qué sigue. Leer al retomar** |
| 07 | [Plan del CRM agéntico](07-plan-crm-agentico.md) | Las fases del CRM con agentes IA |
| 08 | [**Mapa del sistema**](08-mapa-del-sistema/00-LEEME.md) | **Fuente de verdad**: auditoría completa en 6 archivos |
| 09 | [Marco legal de avalúos](09-marco-legal-avaluos.md) | Normativa ecuatoriana de avalúos, corretaje y LOPDP, con 21 fuentes |
| 10 | [Sesión 2026-09-20](10-sesion-2026-09-20.md) | Voz reparada, mercado, obras, prospección: el razonamiento |
| 11 | [Sesión 2026-09-26](11-sesion-2026-09-26.md) | Municipio, Index, navegación, bugs y decisiones cerradas |
| 12 | [**PENDIENTES**](12-pendientes.md) | **La lista única de todo lo abierto. Se lee antes de trabajar** |

Fuera de esta serie, en la misma carpeta: `ADSBOOM-REEL-PRO-PLAN.md`, `retell-agent-prompt.md`,
`Manual_Usuario_CRM_321.docx` y `generate-manual.js`.

## Dónde vive cada cosa

```
C:\dev\crm-321                (repo GitHub bcujano/crm-321) ← el CRM y ESTA documentación
├── docs/                     Documentación del sistema completo (esta carpeta)
├── src/                      Next.js: app, components, lib
└── sql/                      Migraciones, se ejecutan a mano en Supabase

…\REDES SOCIALES AUTOMATICAS\listapro   (repo GitHub bcujano/postpro-321) ← el motor de contenido
├── motor/                    Motor que produce las piezas (Railway `postpro-321`)
├── n8n/workflows/            Respaldo exportado de los workflows de n8n
├── docs/README.md            Solo un aviso: la documentación se mudó a crm-321
└── legacy/                   Código abandonado, solo como referencia
```

## Reglas del proyecto

1. **Costo mínimo.** Toda decisión técnica se evalúa primero por su costo mensual; decirlo antes de proponer.
2. **Todo número con fuente verificable.** Solo fuentes oficiales abiertas, búsqueda con citas y datos propios
   del CRM. Nada de raspar portales inmobiliarios.
3. **Nada de claves en el código.** Los secretos van en variables de entorno o en credenciales de n8n.
4. **Probar antes de activar:** datos simulados → activar → verificar con un evento real → registrar en
   [04-registro-cambios.md](04-registro-cambios.md) → re-exportar el workflow afectado.
5. **Punto de restauración con etiqueta de git antes y después de cada bloque**, y subirla.
6. Al decir «commiteado» o «subido», **nombrar el repositorio y la carpeta**.
