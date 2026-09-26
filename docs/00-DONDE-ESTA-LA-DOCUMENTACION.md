# ⚠️ La documentación del sistema NO está en este repositorio (todavía)

**Estado al 2026-09-26.**

Toda la documentación oficial de 321 INMO —cómo funciona el sistema, dónde quedó el trabajo, el registro de
cambios, el marco legal de avalúos y el porqué de cada decisión— vive **en el repositorio del motor**, no aquí:

```
bcujano/postpro-321  →  carpeta local: ...\321 INMO\REDES SOCIALES AUTOMATICAS\listapro\docs\
```

| Archivo | Qué es |
|---|---|
| `docs/08-mapa-del-sistema/00-LEEME.md` | Cómo funciona TODO el sistema. Se lee primero, siempre |
| `docs/06-estado-y-continuacion.md` | Dónde quedó el trabajo y qué sigue, en orden |
| `docs/11-sesion-2026-09-26.md` | El porqué de lo más reciente |
| `docs/10-sesion-2026-09-20.md` | El porqué de lo anterior (voz, mercado, obras) |
| `docs/09-marco-legal-avaluos.md` | Marco legal de avalúos y LOPDP |
| `docs/04-registro-cambios.md` | Qué cambió, por qué y cómo revertir |

## Por qué está así

Histórico: `docs/` nació dentro de `listapro/` cuando el proyecto era solo el motor de contenido, y se quedó ahí
mientras el CRM crecía hasta volverse lo principal. Lleva 22 commits en ese repositorio.

## Qué se va a hacer

**Byron decidió el 2026-09-26 mudar `docs/` a este repositorio (`crm-321`).** Se hace en la siguiente sesión, con
calma, porque hay que actualizar todas las rutas en `CLAUDE.md`, en la memoria del proyecto y en los propios
documentos. El plan paso a paso está escrito en `docs/06-estado-y-continuacion.md`, en el bloque
**«PENDIENTE 0 · mudar la documentación a crm-321»**.

Mientras tanto, este archivo existe para que nadie que clone `crm-321` se quede sin saber dónde está la brújula.
