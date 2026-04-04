# AdsBoom Reel Pro — Plan de Implementación

## Estado Actual (v1.1-adsboom-reel-working)

El reel genera un MP4 real con ffmpeg (imágenes + transiciones fade). Funciona y se publica correctamente en Meta Ads Manager. Falta: texto overlay, voiceover y subtítulos.

## Objetivo

Generar Reels profesionales como 321 Post Pro: imágenes con texto animado, voz en off narrando el guión, y subtítulos sincronizados. Todo automático desde AdsBoom.

---

## Arquitectura

```
IA genera guión (GPT-4.1-mini)
    ↓
OpenAI TTS genera voiceover MP3 (tts-1)
    ↓
ffmpeg combina todo:
  - Imágenes (1080x1920, 9:16)
  - Texto overlay por slide (título, precio, datos)
  - Subtítulos del guión sincronizados
  - Audio voiceover
    ↓
MP4 final → Upload a Meta → Reel Ad
```

---

## Archivos a Modificar/Crear

| Archivo | Cambio |
|---|---|
| `src/lib/video-generator.ts` | Agregar: texto overlay, audio merge, subtítulos |
| `src/app/api/ads-manager/route.ts` | Agregar: acción `ai_generate_reel_script`, llamada a TTS, pasar guión a video-generator |
| `src/app/ads-manager/page.tsx` | UI: paso de guión en ReelBuilder, preview de texto por slide |

---

## Paso 1: Generar Guión con IA

Nueva acción `ai_generate_reel_script` en route.ts:

```ts
// Input: source_data (propiedad), num_slides
// Output: array de slides con texto
{
  slides: [
    { text_overlay: "Edificio Premium\n$600,000", narration: "Descubre este edificio premium en Conocoto con 4 departamentos de lujo." },
    { text_overlay: "4 Departamentos\nVista Panorámica", narration: "Cuatro departamentos con acabados de primera y vista panorámica." },
    { text_overlay: "Cocina Americana\nÁrea BBQ", narration: "Cocina americana abierta y área de BBQ para compartir en familia." },
    { text_overlay: "Inversión Segura\nDesde $150,000", narration: "Una inversión segura desde ciento cincuenta mil dólares." },
    { text_overlay: "Agenda Tu Visita\n321 Soluciones", narration: "Agenda tu visita hoy con 321 Soluciones Inmobiliarias." }
  ],
  full_narration: "Descubre este edificio premium... (todo junto para TTS)"
}
```

Prompt para GPT-4.1-mini:
- Rol: experto en reels inmobiliarios virales
- Cada slide: max 3 líneas de texto overlay (corto, impactante)
- Narración: natural, conversacional, con datos clave
- Último slide siempre es CTA

---

## Paso 2: Generar Voiceover con OpenAI TTS

```ts
const ttsRes = await fetch('https://api.openai.com/v1/audio/speech', {
  method: 'POST',
  headers: { Authorization: `Bearer ${openaiKey}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({
    model: 'tts-1',
    voice: 'onyx', // voz masculina profesional (o 'nova' femenina)
    input: fullNarration,
    response_format: 'mp3',
    speed: 0.95,
  }),
})
const audioBuffer = Buffer.from(await ttsRes.arrayBuffer())
```

Voces disponibles: alloy, echo, fable, onyx, nova, shimmer
Costo: ~$0.015 por 1000 caracteres

---

## Paso 3: Video Generator con Texto + Audio

Actualizar `src/lib/video-generator.ts`:

### Texto Overlay (drawtext filter)
```
drawtext=text='Edificio Premium':fontsize=64:fontcolor=white:
  borderw=3:bordercolor=black:x=(w-tw)/2:y=h*0.7:
  enable='between(t,0,5)'
```

Para cada slide, agregar un `drawtext` con `enable='between(t,start,end)'` sincronizado.

### Subtítulos
Mismo drawtext pero en posición inferior (y=h*0.85), fuente más pequeña (fontsize=36), con el texto de narración.

### Audio Merge
```
ffmpeg -i video.mp4 -i voiceover.mp3 -c:v copy -c:a aac -shortest output.mp4
```

O en un solo paso con `-filter_complex`:
```
[0:v]drawtext=...,[1:a]amerge[aout]
```

### Fuente
Usar fuente del sistema o incluir una .ttf en el proyecto:
- `/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf` (disponible en Vercel Linux)
- O incluir una fuente custom en `public/fonts/`

---

## Paso 4: UI — ReelBuilder Pro

Agregar al ReelBuilder en page.tsx:

1. **Botón "Generar Guión IA"** — llama `ai_generate_reel_script`
2. **Editor de guión por slide** — texto editable para overlay y narración
3. **Selector de voz** — dropdown con las 6 voces de OpenAI
4. **Preview** — muestra texto sobre cada imagen en el slideshow animado
5. **"Crear Reel Pro"** — genera video completo con texto + voz + subtítulos

---

## Flujo Completo del Usuario

1. Selecciona propiedad → elige Reel
2. Selecciona imágenes (3-8)
3. Click "Generar Guión IA" → IA crea texto por slide + narración
4. Edita textos si quiere
5. Elige voz (onyx/nova/etc)
6. Click "Crear Reel Pro"
7. Backend: genera audio TTS → genera video con ffmpeg → sube a Meta
8. Anuncio creado como Reel real con voz y subtítulos

---

## Estimaciones

- Tiempo de generación: ~30-45 segundos (TTS ~3s, ffmpeg ~15-25s, upload ~5s)
- Costo por reel: ~$0.02-0.05 (TTS + GPT prompt)
- Límite Vercel: maxDuration=60, debería alcanzar

---

## Dependencias Existentes

- ✅ ffmpeg-static (ya instalado)
- ✅ OpenAI API key (ya configurado)
- ✅ video-generator.ts (ya funciona para slides básicos)
- ✅ Meta video upload (ya funciona)
- Nuevo: solo agregar drawtext filters y audio merge a ffmpeg command
