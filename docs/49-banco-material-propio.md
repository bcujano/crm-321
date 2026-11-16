# 49 · Banco de material propio (2026-11-09)

> Byron, 2026-11-09: «cómo gestionamos la materia prima de mi contenido, es decir mis fotos, videos, heic, etc. para que entren a las
> fábricas y sean cosas virales». Antes de esto la Biblioteca tenía 65 archivos y **0** marcados como propios: las fábricas vivían de
> referencias ajenas y de imágenes de IA.

## Cómo lo usa Byron

1. **Desde el iPhone:** app de Google Drive → carpeta **«Material 321»** → **+** → Subir → elige fotos y videos (HEIC, Live Photos, MOV
   largos; también JPG/MP4 de cámara o dron). Sin tope de peso.
   - Opcional: una subcarpeta con el nombre de la obra («Material 321/Le Paysage/…») le dice al sistema de qué obra es. Ese dato manda
     sobre lo que adivine el modelo.
2. **Ya no se sube desde el CRM** (2026-11-11, Byron: «supa se usa para lo estrictamente necesario»). Todo entra por Drive y se queda
   en Drive: lo procesado va a la subcarpeta `_procesado`; en Supabase solo queda la ficha (etiquetas, puntaje, enlace).
3. A la hora aparece en **Material propio**, clasificado, con su marca, su puntaje y, si habla, lo que dice. Ahí Byron puede corregir la
   obra, las marcas, autorizar un video con caras de clientes o descartar.
4. Las fábricas de reels y carruseles lo toman solas (ver abajo). **Nada se publica solo**: las piezas siguen quedando «por aprobar».

## Cómo funciona

| Paso | Dónde | Qué hace |
|---|---|---|
| Puerta | `G:\My Drive\Material 321` (Drive para escritorio en la PC de Byron, cuenta brncjn) | Drive sincroniza lo que sube el teléfono |
| Revisión cada hora | Tarea de Windows **«Material 321»** → `postpro-321: python -m motor.material` | Procesa solo lo nuevo (huella de cada archivo); se omite lo que Drive todavía está bajando |
| Conversión | ffmpeg + pillow-heif | HEIC → JPG (2048 px); el original **se queda en Drive** (no se duplica en Storage). Live Photo (HEIC + MOV del mismo nombre) → foto + clip. Video → MP4 vertical 1080×1920 y horizontal 1920×1080 (720 p si dura más de 90 s), guardados en `Material 321/_procesado` (Drive, no Supabase), HDR del iPhone pasado a SDR. De un video de más de 10 min se procesan los primeros 10 |
| Medidas (cuentas, regla C) | `medidas_imagen` | Luz media (0–255) y nitidez (varianza del laplaciano a 1024 px). **Movida si nitidez < 80; oscura si luz < 50** (calibrado con las fotos de «FOTOS BYRON»: la movida dio 46, las nítidas 120–1 100) |
| Voz | OpenAI `gpt-4o-mini-transcribe` | Si el sonido pasa −50 dB se transcribe; **«tiene voz» = 6 palabras o más** |
| Etiquetas (modelo) | Gemini Flash gratis (`gemini-3-flash-preview` → `gemini-flash-latest`); respaldo OpenAI `gpt-5-mini` | Con dos retratos de Byron de referencia: quién aparece (byron, equipo, cliente, niño, desconocido, con la caja de su cara), escena, obra (solo del registro), problemas, marcas, patrones. **El modelo solo etiqueta** |
| Reglas fijas | `decidir()` | Calidad, privacidad, obra, marcas, patrones válidos y puntaje (abajo) |
| Guardado | `estudio_biblioteca` (tipo «archivo», etiqueta `material-propio`), en lotes de 10 con pausa (regla H) | Archivos en `ai-generated-ads/estudio/material/AAAA-MM/` |
| Estado | `estudio_estado` clave `material_propio` | Última corrida, totales, errores y la lista «qué grabar» |

**No hizo falta migración:** el banco vive en la misma tabla de la Biblioteca, así la sección «Referencias», el adjuntar de los reels y la
regla de referentes (`lib/marketing/referentes.ts`) lo entienden sin cambios.

### Obra y referentes
- Subcarpeta con el nombre de una obra del registro (`src/data/obras-fotos.json`) → esa obra.
- Si no, la obra que diga el modelo **solo si está en el registro**.
- Escena de obra (en proceso, terminada, detalle, dron, antes/después) y obra desconocida → **referente «obra sin identificar»** (regla
  de Byron: si no se sabe, referente). Byron lo corrige en la tarjeta («Obra de 321» o una del registro).
- Escena sin obra (Byron, su oficina, un evento) → propio.

### Calidad
Descartado, con su motivo en la tarjeta: movido u oscuro (por las medidas), foto personal (íntima: sin camisa, cama, familia en casa;
una selfie de Byron vestido **no** es personal), animación/render/pieza ya editada, captura de contenido ajeno. Byron puede «Recuperar».
Un video descartado no se convierte (si se recupera, queda sin MP4 hasta reprocesarlo: borrar la fila y la PC lo vuelve a tomar).

### Privacidad
**Nada se difumina** (Byron, 2026-11-15: «no quiero que blurrees nada. dejalas originales. tal cual las subi»). Las **fotos** quedan
originales; si aparecen clientes, desconocidos, niños o placas, la tarjeta solo lo avisa. Un **video** con eso queda «espera permiso» y
ninguna fábrica lo usa hasta que Byron pulse «Tengo su permiso».

### Clip de Live Photo (2026-11-15, corregido el 16)
Byron: «necesito que heic se use para clips» y luego «solo quiero que se use las fotos live». Solo una **Live Photo** trae clip
(`contenido.url_clip`, `clip_de = "live_photo"`): su movimiento real. Una foto sola no lleva clip inventado (los 191 de 3 s hechos el 15-nov
se quitaron). La fábrica recibe la foto y el clip (`assets/biblioteca/NN-archivo-clip.mp4`) para usarlo como toma de 2–4 s; la tarjeta de
la Biblioteca lo reproduce al pasar el cursor.

**La app de Google Drive del iPhone sube solo la foto fija** (el movimiento de la Live Photo se pierde: la tanda del 11-nov llegó así,
112 HEIC sin ningún MOV). Para que llegue el movimiento, la Live Photo tiene que entrar como **HEIC + MOV del mismo nombre**:
- **iCloud para Windows / icloud.com en la PC**: al bajar una Live Photo baja los dos archivos; se sueltan juntos en «Material 321».
- **En el iPhone**: Fotos → Live Photo → Compartir → «Guardar como video» y subir ese video a «Material 321» (entra como video corto).
Si la foto ya estaba en el banco (subida antes sin movimiento), el procesador reconoce la misma foto (misma huella, o mismo nombre y misma
hora de toma) y le agrega el clip a su ficha, sin duplicarla.

### Puntaje de materia prima viral
Patrones en `src/data/patrones-virales.json`, sacados de la tabla de guardados medida el 2026-11-09 (`docs/handoff/anuncios.md`):
**viral = vistas ≥ 10 × seguidores del autor**. Fuerza de un patrón = mediana de vistas ÷ seguidores de sus ejemplos.
**Puntaje = 100 × log10(fuerza) ÷ 3** (1 000× = 100). Un archivo toma el puntaje del patrón más fuerte que alimenta; el modelo propone
patrones, pero solo cuentan si se cumplen sus condiciones fijas (escena, Byron en cuadro, voz, video).

| Patrón | Marca | Ejemplos (× seguidores) | Fuerza | Puntaje |
|---|---|---|---|---|
| IA manejando un programa que el público ya usa | AiUDA | lalo.construye 96, matisenese 95, the.invest.room 65 | 95 | 66 |
| Obra + IA | AiUDA | altior.academia 120 | 120 | 69 |
| El inmueble mostrado tal cual | 321 | fiallosinmobiliaria 98 (golpe aislado) | 98 | 66 |
| ¿Cómo va la obra esta semana? | 321 | antorr.co 62 | 62 | 60 |
| Detalle de obra que nadie entiende | 321 | stupy.doo 26 | 26 | 47 |
| Byron, CEO, hablando a cámara | Byron | el.lado.sucio 60, bolsaolavida 50, nextai.pro 20, eventos_aprender 16, jaimejjat 13,5 | 20 | 43 |
| Humor de obra | 321 | arqalejandroguzman 16 | 16 | 40 |
| Dato de diseño | 321 | re.arq 10,5, martilleropro 18 | 14,25 | 38 |
| Antes y después | 321 | — | sin dato | — |

El Radar (`radar_publicaciones`) no guarda vistas (solo me gusta y comentarios), así que no entra al puntaje: con me gusta no se puede
medir «vistas ÷ seguidores». Cuando el Radar guarde vistas, sus virales se agregan como ejemplos del patrón y la fuerza se recalcula sola.

## Las fábricas usan primero lo propio

`agente.producir_pieza` (reels de HyperFrames/Remotion) y `carrusel.producir` llaman a `material.para_pieza` antes de armar el encargo:
- Marca de la pieza: su marca de agua o su cuenta (321 / Byron Cujano / AiUDA).
- Candidatos: de esa marca, listos, con archivo, sin «espera permiso», **nunca usados por otra marca** y no usados por la misma en 30 días.
- Orden: puntaje y, a igual puntaje, parecido con el tema. Reel: 3; carrusel: 4.
- Se adjuntan como «MATERIAL PROPIO de Byron… úsalo PRIMERO, antes que cualquier imagen de IA», con lo que dice si habla. Si la obra
  es referente, el adjunto lleva su `referente` y la pieza sale con la etiqueta y la línea «Referente: …» de siempre.
- Cada uso queda en `contenido.usado_en` ({pieza_id, marca, fecha, motor}). No se agrega si la pieza ya trae material propio adjunto o si
  pide `parametros.sin_material_propio`.

Los anuncios toman el material desde la Biblioteca adjuntándolo (mismo `usado_en` cuando lo hace una fábrica).

## Qué grabar esta semana
Cada corrida cuenta, por patrón, las tomas propias disponibles **y sin usar**. Menos de 3 → entra a la lista con la toma concreta del
patrón (campo `toma` del JSON), lo más fuerte primero. Se ve en Material propio, filtrable por marca. Nada se le envía a Byron.

## Operación
- Instalar o reinstalar la tarea: `cd C:\dev\postpro-321 && python -m motor.material --instalar` (tarea «Material 321», cada hora, con
  la sesión de Byron porque Drive para escritorio vive en su sesión). Registro: `postpro-321/material.log`.
- Correr a mano: `python -m motor.material` · otra carpeta: `--carpeta "D:\fotos"` · cuántos por corrida: `--limite 60` (por defecto 30
  o 50 min).
- La tarea es **aparte del estudio local**: no hace falta reiniciarlo para que el banco procese. Para que las fábricas tomen el material
  propio, el estudio local sí necesita `git pull` y reinicio (entre trabajos, regla 7).
- Costo: Gemini gratis para etiquetar; si se acaba la cuota, OpenAI `gpt-5-mini` (centavos por archivo). Transcripción ≈ US$0,003 por
  minuto de video.
