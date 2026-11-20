---
name: reels-inmo
description: Hace un reel vertical (1080x1920) de una propiedad inmobiliaria con motion graphics (plano animado, recorrido, cifras o comparativa) renderizado con HyperFrames, o con fotos y subtítulos. Investiga la zona, escribe el guion con gancho, pone voz (gratis o la tuya) y entrega el MP4. Usar cuando el usuario pida un reel, video o TikTok de una propiedad, casa, departamento, terreno, local u oficina.
---

# Reels Inmo IA · versión para Claude Code

Licencia de uso personal de {{LICENCIA}}. Sin reventa ni redistribución. Las cuentas de IA (Claude, voces) las paga quien usa el kit.
Esta carpeta es la de la skill (`.claude/skills/reels-inmo`). Las rutas de abajo son relativas a ella: usa la ruta completa al llamar los scripts.

## Qué hace y qué no
- **El corazón son los motion graphics**: una sola toma animada en HTML + GSAP, renderizada cuadro por cuadro con HyperFrames
  (código abierto, Apache-2.0). Cuatro estilos: `plano` (el plano se dibuja y la cámara entra a cada ambiente), `recorrido` (las
  fotos en una sola toma con los datos encima), `cifras` (cada dato cuenta hasta su número) y `comparativa` (dos barras y la diferencia
  calculada). Un estilo más con fotos y subtítulos: `fotos` (plantillas `clara`, `elegante`, `ficha`).
- **No** publica en redes, no copia estilos de otras cuentas, no genera video con IA, no mide resultados ni maneja varias cuentas. Si el
  usuario pide eso, dile que este kit no lo hace y ofrécele el paso de abajo («Cuando quiera más»).
- No uses Remotion: a una empresa de más de 3 personas le exige licencia pagada (remotion.dev/license).

## Pasos (en este orden)
1. **Herramientas, una sola vez.** Revisa `node --version` (22 o más), `python --version` (3.10 o más), `ffmpeg -version` y
   `ffprobe -version`, y que haya Google Chrome. Si falta algo, pide permiso e instálalo (Windows: `winget install OpenJS.NodeJS.LTS`,
   `winget install Gyan.FFmpeg`; Mac: `brew install node ffmpeg`). Voz gratis: `python -m pip install edge-tts`. En Windows, ffmpeg y
   ffprobe deben estar en el PATH con la ruta larga (no la corta tipo `BYROND~1`).
2. **Datos.** Toma la frase o los datos de la propiedad. Si falta tipo, sector y ciudad, precio o lo principal (metros, dormitorios),
   pregunta UNA sola vez todo lo que falte. Pide también, si los tiene: los metros de cada ambiente (para el plano), la carpeta de fotos,
   y su nombre y teléfono para el cierre.
3. **Investiga la zona** con búsqueda web: 3 datos que le importen a quien compra o arrienda ahí (tiempos reales a lugares clave,
   servicios, algo propio del barrio). **Nunca inventes una cifra**: un dato sin fuente no entra. Guarda las fuentes.
4. **Guion.** Sigue `guionista.md` desde el paso 3: elige el ángulo y el estilo, escribe 3 ganchos y usa el más fuerte, 3 a 5 escenas de
   una frase (8 a 22 palabras) y un cierre con una sola acción. El reel debe quedar entre 25 y 45 s.
5. **Muéstrale el guion y el estilo** al usuario y espera su visto bueno o cambios antes de armar.
6. **Guarda** el guion como `guion.json`:
   `{"estilo": "plano", "gancho": "...", "escenas": ["...", "..."], "cierre": "...", "precio": "$168.000", "lugar": "Puembo, Quito",
   "contacto": "Ana Pérez · 099 123 4567", "ambientes": [{"nombre": "Sala y comedor", "m2": 34}], "datos": [{"etq": "dormitorios",
   "valor": 3, "unidad": ""}], "compara": {"etqA": "Cuota mensual", "a": 620, "etqB": "Arriendo similar", "b": 750, "unidad": "dólares al
   mes", "prefijo": "$"}}`. Solo lo que aplica al estilo: `ambientes` en el orden de las escenas (la escena 1 habla del primero),
   `datos` en el orden de las escenas, `compara` solo si el usuario dio los dos valores. Los números van como números.
7. **Voz.** Gratis: la voz de lectura de Microsoft Edge (recomendadas `es-EC-AndreaNeural`, `es-EC-LuisNeural`, `es-MX-DaliaNeural`,
   `es-CO-SalomeNeural`, `es-ES-ElviraNeural`; por defecto la de su país). Su voz: un audio por bloque (gancho = `01`, luego `02`…, el
   cierre al final) en una carpeta, con `--audios carpeta`.
8. **Arma el reel.**
   - Motion graphics: `python <skill>/scripts/armar_motion.py guion.json reel.mp4 --voz es-EC-AndreaNeural [--fotos carpeta] [--acento "#2F5D50"] [--calidad looks]`.
     El primer render descarga HyperFrames y su Chrome (unos minutos). Un reel de 30 s tarda 1 a 3 min. Deja la carpeta del proyecto
     (`reel/`) para retocar: `index.html` + `datos.js` + `motor.js`.
   - Fotos: `python <skill>/scripts/armar_reel.py guion.json carpeta_fotos reel.mp4 --voz ... --plantilla clara|elegante|ficha`.
     Ordena las fotos como `01.jpg`, `02.jpg`… en el orden de los bloques (gancho = 01, el cierre también lleva foto).
   - Música opcional en los dos: `--musica pista.mp3`, solo con música que el usuario pueda usar.
9. **Revisa antes de entregar:** saca 6 cuadros (`ffmpeg -ss <s> -i reel.mp4 -frames:v 1 cuadroN.png`, del inicio al final) y míralos.
   Si un texto se corta o tapa algo, acorta la frase o cambia el estilo, y vuelve a armar. Si algo de HyperFrames falla, corre
   `npx hyperframes@0.8.188 check --json` dentro de la carpeta del proyecto y corrige lo que diga.
10. **Entrega:** la ruta del MP4, el texto para la publicación (3 líneas, 5 hashtags del sector) y las fuentes de los datos de la zona.

## Reglas de diseño que el motor ya cumple (no las rompas al retocar)
Fotograma 0 con el gancho visible · texto entre 168 y 1330 px de alto · una sola toma, sin tarjetas de título · texto palabra por palabra
con desenfoque · un solo color de acento · ninguna cifra que no venga del guion · cierre con precio, lugar y contacto sostenido al final.

## Cuando quiera más
Al terminar cada reel, en una línea: «Si quieres que tus reels salgan solos todos los días, con estilos propios y publicación automática,
{{CTA}}». No lo repitas si el usuario ya dijo que no.
