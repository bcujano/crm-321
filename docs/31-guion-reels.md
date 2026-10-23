# Guion de reels: sala de guionistas, oficio y prueba de modelos (2026-10-23)

**Problema (Byron):** el dibujo y los colores gustan, pero las historias eran básicas, sin atractivo, sin conexión y sin gancho efectivo.

## Qué se encontró
1. **El modelo era viejo.** El motor escribía con `gpt-4.1`. La cuenta de OpenAI ya tiene `gpt-5.5`, `gpt-5.4`, `gpt-5.2`… y Gemini 3.x. Se probó el mismo encargo («cómo freír un huevo perfecto») en cada uno:
   - `gpt-4.1` (20 s, US$ 0,02): ganchos genéricos («¡Eso no es aceite, es mayonesa!», «¡No puede ser, otra vez pegado!»), personajes sin nombre ni deseo propio.
   - `gpt-5.4` (63 s, US$ 0,05) y `gpt-5.5` (63 s, US$ 0,10): premisas con alma y personajes con nombre y apuesta emocional («Clara quiere prepararle a su mamá enferma el huevo que ella hacía de niña, pero no recuerda el detalle…», «Rafa fríe un huevo de madrugada sin despertar a nadie»). Ganchos específicos («Si salpica, me muero.»).
   - `gemini-3.1-pro-preview`: 429 (sin cupo con la clave gratuita). `gemini-2.5-pro`: ya no está disponible para cuentas nuevas. Quedan por probar con facturación.
   - Anthropic (Claude): sin saldo (decisión de Byron); se probará cuando lo cargue.
   **Decisión:** `gpt-5.4` por defecto y `gpt-5.5` para el nivel Cortometraje. Variables: `MOTOR_MODELO_DIRECTOR`, `MOTOR_MODELO_CORTO`, `MOTOR_RAZONAMIENTO` (low/medium/high).
2. **Los repos de código abierto no traen el secreto.** MoneyPrinterTurbo (generador de shorts por tema, MIT) usa un prompt de guion mínimo («ve al grano, sin markdown, sin título») y se apoya en video de archivo; OpenShorts usa el molde gancho-problema-solución-CTA con Gemini y subtítulos estilo TikTok. Lo que hace «espectaculares» a los videos buenos es el **oficio de guion** y la producción, no una librería. Por eso se construyó la sala de guionistas.
3. **Oficio** (técnicas de sketch comedy y de video corto, ver fuentes): «el juego» que escala y se rompe en la tercera vez (regla de tres), callbacks, finales sin retruécano, estructura gancho-cuerpo-recompensa, lazos abiertos, interrupción de patrón, especificidad. Vive en `motor/oficio.py` y se inyecta en todos los prompts.

## Cómo funciona ahora (`estudio_director.crear`)
- **Básico:** un guion con el oficio (gancho, ritmo, lista de frases prohibidas).
- **Estándar:** sala de guionistas (6 conceptos distintos → un editor los puntúa con rúbrica y elige y afila el mejor, incluida la frase exacta del gancho) → guion → pulido de diálogos.
- **Avanzado y Cortometraje:** lo anterior + biblia de la historia + guion por actos (un acto por llamada) + pulido; el gancho exacto manda en la primera línea; Cortometraje usa `gpt-5.5`.
- **Prueba de modelos:** `python -m motor.probar_modelos "tema" openai:gpt-5.5 gemini:… claude:…` manda el mismo encargo a cada modelo e imprime ganchos y concepto elegido (~US$ 0,05–0,10 por modelo).
- **Costo medido:** un cortometraje de 60 s con `gpt-5.5` costó **US$ 0,38 de texto** (7 llamadas); el estimado de la pantalla usa ese dato.

## Calendario
El calendario de Marketing IA muestra **solo lo programado o publicado** (`pendiente`, `publicando`, `publicado`, `error`). Lo recién creado o por aprobar vive en su lista (pestaña Reels / «Por aprobar»), no en el calendario.

## Fuentes
- Hooks y estructura: https://kineclip.com/blog/how-to-write-viral-hooks-short-form-2026/ · https://www.socialync.io/blog/short-form-video-structure-guide-2026 · https://spikereel.com/blog/how-to-go-viral-short-video-2026 · https://eliro.pro/blog/short-form-video-hooks-script-guide-2026
- Sketch comedy (juego, regla de tres, escalada, callback): https://nofilmschool.com/how-to-write-sketch-comedy · https://nofilmschool.com/john-vorhaus-comedy-writing-tools · https://rafalreyzer.com/how-to-write-a-comedy-sketch/
- Repos: https://github.com/harry0703/MoneyPrinterTurbo · https://github.com/mutonby/openshorts · https://github.com/OStudi/short-video-generator-AI
- Nota: muchas de estas fuentes son de proveedores de herramientas; sus cifras de retención no están verificadas de forma independiente.
