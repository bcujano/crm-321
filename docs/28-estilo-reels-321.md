# Estilo de marca y catálogo de formatos de reels con código (2026-10-22)

Código: `postpro-321/motor/marca.py` (tokens), `reel_tipo.py`, `reel_factory.py`, `reel_motion.py`, `reel_codigo.py`. Reglas técnicas: [`25-reels-con-codigo.md`](25-reels-con-codigo.md). Pipeline y sonido: [`26-reels-factory.md`](26-reels-factory.md).

## Estilo 321 (un solo lugar: `marca.py`)
- **Color:** naranja `#E8792B` = único acento, solo para el momento de decisión (la palabra clave, el número, el botón). Tinta casi negra, papel cálido, azul noche de fondo oscuro. Nunca blanco ni negro puros.
- **Tipografía:** Montserrat Bold (titulares) y Regular (apoyo). Máximo tres niveles + un «gigante» solo para cifras.
- **Movimiento:** *ease-out* cúbico (quíntico para golpes); salidas más rápidas que entradas; escalonado de 4 cuadros; cortinilla de 14 cuadros con filo naranja; **regla naranja de continuidad** a la izquierda que avanza con el reel; grano sutil; zona segura del 9 %; cuadro final sostenido ≥ 1 s.
- **Sonido:** música original por código con *ducking* bajo la voz, golpe en el cuadro 0, *whoosh* en cada corte; voz a **1,25×** (`MOTOR_VOZ_VELOCIDAD`, tope 1,5×); mezcla a −14 LUFS.
- **Prohibido:** degradados que cambian, vidrio, brillos/bloom, partículas decorativas, rebotes, easing lineal, texto de relleno, urgencia o escasez inventadas, cifras que no estén en la ficha.
- **Nada se corta:** toda foto o clip entra completo (fondo desenfocado) — `piezas.encuadrar` / `capas`.

## Formatos que ya existen (sorteados por el motor cuando la pieza no fija uno)
| Motor | Qué es | Necesita |
|---|---|---|
| `fabrica` (pov · mito_realidad · lista3 · proceso) | Guion + voz + música + subtítulos sobre fotos/clips | fotos |
| `tipografia` (tipografía · dato) | Frases que golpean, números que cuentan, fondos procedurales; **sin fotos** | solo la ficha |
| `movimiento` | Cabaña de contenedores en 3D que se construye con cámara orbitando; **sin fotos** | línea cargotectura |
| `montaje` | Cortes al ritmo con fotos/clips (HEIC incluido) | ≥ 3 fotos |
| `zoom` | Foto con movimiento de cámara | 1 foto |
| `higgsfield` | IA generativa (créditos del plan) | créditos |

## Hoja de ruta de formatos con código (variedad infinita; orden sugerido)
1. **Plano que se dibuja**: planta de la cabaña trazada línea a línea con cotas (de los m² reales).
2. **Antes/después con cortina** y **comparador arrastrable** (dos fotos).
3. **Tour en 3D** de otros modelos (suite, cabaña doble, local) con el mismo motor isométrico.
4. **Línea de tiempo de obra** (días 1→20) con barra de avance y hitos.
5. **Mapa/ubicación**: pin que cae en Quito/valles con la ruta (solo ubicaciones reales).
6. **Comparativa de costos** en barras animadas (solo datos del catálogo).
7. **Checklist animado** («lo que incluye») con ticks al ritmo.
8. **Pregunta y respuesta** (chat falso estilo WhatsApp con mensajes que aparecen).
9. **Cuenta regresiva real** (solo con fechas reales, nunca escasez inventada).
10. **Testimonio tipográfico** (solo con casos reales autorizados).
11. **Carrusel→reel**: las láminas de un carrusel existente animadas.
12. **Datos del mercado** (INEC/BCE) como gráfico animado con enlace a la fuente.
Cada formato nuevo = una función `render` con los mismos tokens, guion de IA con la ficha como única fuente y la misma mezcla de sonido.

## Cómo elige el motor (para explicarlo sin código)
Cada pieza programada tiene sus «parámetros». Si en ellos se **pide un motor** (`motor: "tipografia"`, por ejemplo) se usa ese. Si **no se pide ninguno**, el motor **sortea** entre los que aplican a esa pieza (por ejemplo, el 3D solo si es de cargotectura; el montaje solo si hay 3 fotos o más). Así el contenido no sale siempre de la misma fuente.

## Dónde corre
`.github/workflows/render.yml` (GitHub Actions, cada hora y bajo demanda) hace todo lo que no necesita Higgsfield. **Railway** hace lo de Higgsfield y es el **respaldo**: toma lo que GitHub no tomó en 3 horas (`MOTOR_GRACIA_GITHUB_HORAS`). Secretos del repo a cargar en GitHub → Settings → Secrets: `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `OPENAI_API_KEY`, `GOOGLE_AI_API_KEY`.
