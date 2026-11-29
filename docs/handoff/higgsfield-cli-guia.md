# Guía del CLI de Higgsfield para el sistema 321 (2026-11-29)

> Fuentes: README y MODELS.md del repo oficial `higgsfield-ai/cli` (leídos hoy) + comandos reales corridos en la PC de Byron. **No hay precios en créditos en esos documentos**: los costos son medidos (octubre) o de reseñas de terceros que no coinciden entre sí. Regla C: lo que no está medido va como «sin dato».
> Instalar/actualizar: `curl -fsSL https://raw.githubusercontent.com/higgsfield-ai/cli/main/install.sh | sh` (o `brew install higgsfield-ai/tap/higgsfield`, `npm i -g @higgsfield/cli`); fijar versión con `--tag v1.1.2`. Errores: github.com/higgsfield-ai/cli/issues (con `higgsfield version`).

## Lo que ya sabemos que funciona en esta cuenta (29-nov, PC de Byron)
- `higgsfield auth login` abre el navegador. `account status --json` falló con `workspace_membership_required` hasta correr `higgsfield workspace set <id>` (workspace «Private», plan `lite`, 92,88 créditos). La elección se guarda en la carpeta del CLI (`C:\Users\<usuario>\.config\higgsfield`: `credentials.json`, `config.json`, `credentials.json.lock`).
- `herramientas/higgsfield_sesion_b64.py` (postpro-321) empaqueta esa carpeta para Railway.

## Comandos útiles (documentados)
- Saldo: `account status --json` (usa el motor) · `account` (saldo y transacciones). Workspace: `workspace list|set|status|unset`.
- Modelos: `model list` (catálogo vivo) · `model get <modelo>` (parámetros exactos). Crear: `generate create <modelo> --prompt … [flags] --wait [--wait-timeout 10m --wait-interval 3s] [--json]`. Seguir: `generate get|wait <job>`, `generate list --json`.
- **Costo antes de gastar:** solo `generate cost workflow <flujo> --duration <n> --resolution <r>` está documentado (para workflows). Para modelos sueltos hay que probar `generate cost --help`.
- Entradas: `--image`, `--start-image`, `--end-image`, `--video`, `--audio` y sus `*-references` aceptan una ruta local (se sube sola) o un id.
- Soul: `soul-id create --name … --soul-2 --image a.jpg --image b.jpg …` · `soul-id wait <id>` · usar con `--soul-id` (alias `--custom-reference-id`) en `text2image_soul_v2` o `soul_cinematic`.
- UGC/anuncios: `marketing_studio_video` (`--mode ugc`, `--avatars`, `--product_ids`, `--ad_reference_id`, `--hook_id`, `--duration`, `--resolution 480p|720p|1080p`, `--generate_audio`). `marketing-studio …` y `product-photoshoot` tienen su `--help`.

## Modelos que usa el motor y lo que dice MODELS.md
| Motor usa | En MODELS.md | Nota |
|---|---|---|
| `nano_banana_pro` | **no aparece**; «Nano Banana Pro» figura como `nano_banana_2` | Comprobar con `model get nano_banana_pro`. Si no existe, `imagen()` falla y el motor cae al respaldo |
| `text2image_soul_v2` | sí (`--quality 1.5k|2k`, `--soul-id`) | Retrato ≈ 0,12 créditos (medido) |
| `kling3_0` | sí (`--mode std|pro|4k`, `--sound on|off`, default **on**) | El motor no pasa `--sound`: el sonido está encendido. Reseñas: ≈7 créditos/5 s sin sonido, ≈10 con sonido (sin confirmar) |
| `veo3_1_lite` | sí (`--generate_audio` default false) | Medido 6 créditos / 6 s |
| `seedance_2_5` | **no está en MODELS.md** (sí en el README, `--mode t2v`) | Medido 35 créditos / 5 s: es el más caro de la cadena |
| `marketing_studio_video` | sí | Medido 40 (8 s) y 75 (15 s) |

## Cómo exprimirlo con 92,88 créditos al mes (propuesta; costos por confirmar)
1. **Retratos con Soul** casi no cuestan (0,12): tu cara en portadas, carruseles y posts de marca personal, y moverlos con zoom/ken burns por código ($0) en vez de pagar video.
2. **Video generado solo cuando vende:** un video a cámara de 8 s (40) para un anuncio al mes; el resto de los reels siguen saliendo de las fábricas por código ($0).
3. **Quitar el gasto escondido:** `--sound off` en Kling (si el reel lleva su propia voz/música) y sacar Seedance de la cadena automática (35 en lugar de ~10).
4. **Medir antes de gastar:** pedir el costo antes de cada trabajo y rechazar si supera el tope diario (`MOTOR_HIGGSFIELD_TOPE_DIA`). Pendiente de confirmar que `generate cost <modelo>` existe.
5. **Probar una vez** `brain_activity` («Virality Predictor», `--video`): puntúa un video terminado antes de publicarlo. Costo: sin dato.

## Riesgos
- **Sesión sin llave de API:** no hay token de servidor documentado; el acceso por token es «de corta vida» y se renueva con `auth login`. El motor guarda la sesión rotada en el volumen de Railway; si caduca, hay que repetir el login en la PC y pegar la sesión nueva (la huella cambia → el motor la toma). Hay que vigilar `/api/motor/estado` y avisar a dirección si dice «error».
- **Sin documentar:** límites de velocidad, concurrencia y envío por lote. El motor trabaja una pieza a la vez.
- Los números de terceros (precios de plan y costos por modelo) se contradicen; no se usan como dato.
