# HANDOFF · Higgsfield (activar y configurar)

> **LEER si** vas a encender Higgsfield, tocar `MOTOR_HIGGSFIELD`, el Soul «Byron 3.01», el avatar «Byron 2.0» o los créditos del motor.
> **Dueña:** sesión «Higgsfield». Reporta a dirección general. Regla 12: nada se le pregunta a Byron directo.
> **Tablero de pasos de Byron:** https://claude.ai/artifact/U4QthxUJxwfpqsw8ukERb6 (avance compartido, colecciones `pasos` y `estado`).

## 2026-11-29 (2) · Dos cuentas (principal + respaldo), en `main` de postpro-321 (`c66e054`, `e194d27`)
Byron tiene plan de **100 créditos al mes** y quiere una segunda cuenta de respaldo. Hecho en el motor (`motor/higgsfield.py`, `motor.py`, `api.py`):
- **Cuentas:** principal (sesión normal del CLI) y respaldo (existe si hay `HIGGSFIELD_SESSION_B64_2` o ya está guardada en su volumen). El respaldo corre el CLI con
  su propio `HOME`/`XDG_CONFIG_HOME` (carpeta `HIGGSFIELD_DIR`+«2», p. ej. `/data/higgsfield2`, y `…-home`). Sin sesión de respaldo todo funciona como antes.
- **Failover:** cada trabajo (imagen, Soul, UGC, video) prueba la principal; si tiene menos de `HIGGSFIELD_MINIMO_CUENTA` (25) créditos o falla, sale por el respaldo. Las piezas con Byron
  (Soul/avatar) solo van a una cuenta con **su** Soul y avatar (`HIGGSFIELD_SOUL_ID(_2)`, `HIGGSFIELD_AVATAR_ID(_2)`); nunca se elige otro personaje. Si ambas fallan → `ErrorHiggsfield` y el motor usa su respaldo gratis.
- **Saldo:** `creditos()` = suma de cuentas (mide el costo de la pieza); `creditos_mejor()` = la cuenta con más saldo (decide si hoy se puede usar Higgsfield). `/api/motor/estado` ahora devuelve `cuentas: [...]`. La pieza guarda `generacion.cuenta_higgsfield`.
- **Tope diario:** `MOTOR_HIGGSFIELD_TOPE_DIA` (0 = sin tope; si no puede contar, no usa Higgsfield). Recomendado **40** con el plan de 100.
- **Sesión nueva reemplaza a la vieja:** `_sembrar` compara la huella (`semilla.sha`) de la variable; antes ignoraba una sesión nueva si ya había una guardada. No pisa la rotación del token.
- **Herramienta:** `herramientas/higgsfield_sesion_b64.py` (en la PC, tras `higgsfield auth login`) crea `higgsfield_sesion.b64.txt` para pegar en Railway.
- **Probado** con un CLI falso (14 casos: principal, respaldo, sin saldo, falla, persona sin Soul, ambas sin saldo, carpeta propia del respaldo) y con datos reales de Supabase (tope). **No probado con el CLI real** (no se pudo instalar aquí): el comando de login (`higgsfield auth login`) y que el CLI respete `HOME`/`XDG_CONFIG_HOME` son supuestos; si el respaldo no toma su sesión, ese es el primer sospechoso.
- **No hecho (necesita a Byron):** login de las dos cuentas en la PC, pegar variables en Railway (no hay acceso a Railway), prueba de 0,12 créditos y reactivar el motor de n8n. Todo está en el tablero.

## Variables de Railway (postpro-321) para Higgsfield
`MOTOR_HIGGSFIELD=1` · `MOTOR_HIGGSFIELD_TOPE_DIA=40` · `HIGGSFIELD_SESSION_B64` (principal) · `HIGGSFIELD_SESSION_B64_2` (respaldo) · `HIGGSFIELD_SOUL_ID_2` y `HIGGSFIELD_AVATAR_ID_2` (opcionales; sin ellos el respaldo no hace piezas con la cara de Byron). Y antes de reactivar el motor: las 5 `R2_*`.

## 2026-11-29 · Diagnóstico sin gastar y plan de encendido

### Estado real (leído hoy)
- **Saldo y plan de la cuenta: sin dato.** Aquí no hay el CLI de Higgsfield ni sesión, y `MOTOR_SECRET` (Vercel) es «sensible» (no se puede leer), así que no pude llamar a `/api/motor/estado`.
  Último saldo medido: ≈ 18,6 créditos (10-oct, plan Plus). Notas de noviembre: «Higgsfield con 0 créditos» / «pide un plan pagado»
  (`anuncios-321.md`, `anuncios-aiuda.md`, `anuncios-byron.md`). Hay que leer `higgsfield account status --json` en la PC o ver el KPI de créditos en Marketing → Animaciones.
- **Dónde está configurado:** solo en el motor (Railway `postpro-321`): `MOTOR_HIGGSFIELD`, `HIGGSFIELD_SOUL_ID`, `HIGGSFIELD_AVATAR_ID`, `HIGGSFIELD_SESSION_B64`, volumen `/data/higgsfield`.
  **Vercel no tiene ninguna variable de Higgsfield** (correcto: el CRM solo le pregunta al motor). No tengo acceso a Railway: **no sé cuál es el valor vivo de `MOTOR_HIGGSFIELD`**.
  Los documentos se contradicen: `docs/30` dice «apagado, `MOTOR_HIGGSFIELD=0`»; el histórico del 25-oct dice «automático (según saldo)». Verificar en Railway antes de encender.
- **Código (postpro-321 `da607b1`, `motor/motor.py`):** `MOTOR_HIGGSFIELD` = `0` apaga, `1` siempre, vacío/`auto` = solo si hay ≥ 25 créditos (`CREDITOS_MINIMOS`, se consulta cada 10 min).
  Ese mínimo se exige también a las piezas de 0 créditos (B-9 del mapa 03).
- **Qué usa Higgsfield:** (1) retrato con el Soul «Byron 3.01» (`marca_personal`, 0,12 créditos); (2) «Byron a cámara» UGC con el avatar «Byron 2.0» (`ugc_ia`, solo se hace ahí);
  (3) imagen de «creativo IA» (`nano_banana_pro`) y su video (`kling3_0` → `veo3_1_lite` → `seedance_2_5`); (4) uno de los 7 estilos del sorteo de reels (peso 25 de 115, solo con saldo).
  Todo lo demás (fábrica, tipografía, movimiento, montaje, zoom, estudio) **no gasta créditos**.
- **Sin saldo hoy:** lo que tiene respaldo sale con el respaldo (gpt-image / Gemini / código); `ugc_ia` y `marca_personal` esperan en `por_generar` sin error ni correo y, a 24 h de publicarse, sale una pieza de respaldo sin la cara de Byron.
- **Piezas esperando Higgsfield en `publicaciones_programadas` (901 filas, leídas hoy): 0.** Las 30 `por_generar` y 83 de las 84 `error_generacion` son reels de tema libre del estudio local (no Higgsfield; ver `infraestructura.md` 26-nov: pausa y R2). Solo hay 5 `marca_personal` (4 publicadas, 1 cancelada) y 1 `ugc_ia` (cancelada, «Personaje no encontrado», 19-sep). **Higgsfield no frena nada hoy.**
- **Uso real histórico (11 piezas, `generacion.creditos`):** reel creativo imagen+Kling 5 s = 12 (una vez 22); carrusel creativo = 2; Soul retrato = 0,12; Kling 5 s suelto = 10; UGC 8 s = 40 (cancelado).

### Precios (Regla C: no son oficiales del todo)
- **No pude abrir higgsfield.ai** (el entorno bloquea el dominio). Lo que sigue sale del resumen de búsqueda de su blog oficial, leído el 2026-11-29; **Byron/dirección debe confirmarlo en la página de precios antes de pagar**:
  [blog oficial](https://higgsfield.ai/blog/higgsfield-pricing-explained) · [guía oficial](https://geo.higgsfield.ai/higgsfield-ai-pricing-guide).
  - Starter **$19/mes, 270 créditos** · Plus **$59/mes, 1.200 créditos** (todos los modelos) · Ultra **$129/mes, 3.000 créditos** (opciones de 6.000 y 9.000 más caras).
  - Los créditos del plan **no se acumulan** de un mes a otro. La facturación anual baja el precio mensual (se cobra el año entero). Posts viejos dicen $15/200 y $49/1.000: ya no valen.
  - Fuentes de terceros discrepan (hay una con Basic $9/120, Pro $29/600, Max $79/1.800 al 4-nov): por eso se confirma en la página oficial.
- **Costo por pieza** (medido en octubre, pueden haber cambiado): Soul 0,12 · imagen 1–2 · Kling 5 s 10 · Veo lite 6 s 6 · Seedance 5 s 35 (la cadena puede caer ahí) · UGC 8 s 40 · UGC 15 s 75. Reel creativo completo real: 12.
- **Piezas por mes** (cuenta sobre esos costos, sin inventar): Starter 270 → 6 UGC de 8 s, o 22 reels creativos de 12, o más de 2.000 retratos Soul. Plus 1.200 → 30 UGC de 8 s, o 100 reels de 12.
  (No sobra: el motor se frena bajo 25 créditos.)

### Para qué sirve en ventas, en dólares
- Los reels y carruseles de las fábricas ya salen a $0 de Higgsfield (código, fotos reales, respaldo). Higgsfield solo aporta **dos cosas que nada más hace**: Byron hablando a cámara (avatar UGC) y su retrato (Soul). No hay dato de ventas atribuidas a ninguna de las dos (sin dato), así que **no hay retorno medido**.
- Recomendación: **no pagar todavía**. Si Byron quiere videos suyos a cámara para anuncios/orgánico, **Starter ($19)** alcanza para ~6 al mes; Plus ($59) solo si se van a hacer ≥ 20 al mes. Probar con 1 UGC de 8 s (40 créditos) y medir si ese video trae conversaciones antes de subir de plan.

### Configuración lista para encender (nada de esto gasta)
1. **Tope diario de créditos** (nuevo, en el motor): parche `docs/handoff/higgsfield-parche-tope-dia.patch` (variable `MOTOR_HIGGSFIELD_TOPE_DIA`, 0 = sin tope; si no puede contar, no usa Higgsfield).
   Probado con datos reales de Supabase (hoy 0 créditos) y con casos de prueba (12+12 contra tope 20 → frena; falla de lectura → frena). **No está subido a `postpro-321`**: esta sesión no tiene permiso de escritura en ese repo. Aplicar con `git apply` en el motor y subir a `main` (Railway despliega; con el tope en 0 el comportamiento no cambia).
2. **Al pagar, en Railway → postpro-321 → Variables:** `MOTOR_HIGGSFIELD` = vacío (automático) · `MOTOR_HIGGSFIELD_TOPE_DIA` = **45** (un UGC de 8 s + un reel, recomendación mía) · `HIGGSFIELD_SOUL_ID` = `46e6679a-5e7d-4c51-83fd-956182152091` («Byron 3.01») y `HIGGSFIELD_AVATAR_ID` = `4830213f-c56a-4770-9137-ca68110178e6` («Byron 2.0») (ya son los valores por defecto del código; no hace falta tocarlos).
3. **Sesión del CLI:** `HIGGSFIELD_SESSION_B64` y el volumen `/data/higgsfield` deben seguir válidos. Si el plan estuvo vencido, puede pedir nuevo inicio de sesión (`higgsfield auth login` en la PC y regenerar el B64).
4. **Orden de encendido:** (a) pagar plan; (b) `higgsfield account status --json` ≥ 25 créditos; (c) pegar el tope; (d) comprobar KPI en Marketing → Animaciones; (e) recién ahí, con el «dale», reactivar el motor `Kl0fYMqT2vCYB8Kv` junto con lo de `infraestructura.md` (R2 en Railway y reprogramar los reels atrasados).

### Para dirección
- **Decidir:** ¿se paga un plan de Higgsfield? Opciones: no pagar (recomendado hoy, costo $0); Starter $19/mes; Plus $59/mes. Costo de la prueba mínima: 40 créditos (un UGC de 8 s).
- **Pedir a quien tenga acceso:** (1) leer `higgsfield account status --json` en la PC y el valor vivo de `MOTOR_HIGGSFIELD` en Railway; (2) confirmar precios en higgsfield.ai/pricing; (3) dar permiso de escritura sobre `postpro-321` o aplicar el parche.
- Nada se pagó, ninguna pieza se generó y el motor sigue desactivado.
