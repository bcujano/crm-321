---
name: reels-inmo-estudio
description: Fábrica de reels virales animados para inmobiliarias, de nivel estudio. Hace un reel vertical 1080x1920 (de una propiedad, un plano, una cuenta de inversión, un consejo o una noticia del mercado) solo con motion graphics (HyperFrames) usando las fotos y videos del usuario como base - voz natural de Gemini, música y efectos que encajan con los cortes, subtítulos sincronizados, cámara y transiciones con causa - en el estilo que el usuario elija o defina. Usar cuando pidan un reel, video o TikTok para una inmobiliaria (de una propiedad, casa, departamento, terreno, local u oficina, de inversión, de consejos o de noticias del mercado), o cuando quieran crear su propio estilo de reels.
---

# Fábrica de reels virales para inmobiliarias (carpeta para tu agente)

Licencia de uso personal de {{LICENCIA}}. Sin reventa ni redistribución. Las cuentas de IA (Claude y Google) las paga quien usa el kit.
Esta carpeta funciona en Claude Code, Codex y cualquier agente con consola y archivos que lea `SKILL.md` o `AGENTS.md`. **El motor es Opus**: si estás en otro modelo, avisa al usuario y sugiérele cambiar a Opus (en Claude Code, `/model opus`) antes del paso 4: el nivel de estos reels depende de escribir cada plano a mano.

## Qué hace y qué no
- **Solo motion graphics**, con HyperFrames (HTML + GSAP renderizado cuadro por cuadro, Apache-2.0). Las **fotos y los videos del usuario son la base**; el movimiento gráfico (barras, contadores, planos que se dibujan, sellos, cámara) va encima.
- **Nada sale mudo**: voz de Gemini con la llave del usuario, música, efectos con causa y subtítulos sincronizados. El control de calidad rechaza un reel sin voz o sin música.
- **Estilos**: carpetas en `estilos/` (`ESTILO.md`). El reel nace del estilo elegido y de lo que el usuario pide. Si el usuario quiere uno propio, ver «Crear un estilo».
- **No** publica en redes, no copia estilos de otras cuentas (toma la esencia, no los dibujos ni las marcas), no genera video con IA, no mide resultados. Si lo piden: «eso lo hace la fábrica completa» y {{CTA}}.

## Instalación (una sola vez)
`python scripts/instalar.py` revisa Node 22+, Python 3.10+, ffmpeg, ffprobe y Chrome, instala numpy, edge-tts y pillow, avisa si falta la llave de Google (`GEMINI_API_KEY`, gratis en aistudio.google.com/apikey; ponla solo en el entorno, nunca en archivos del proyecto ni en pantalla) y renderiza un clip de prueba. Si algo falla, explícalo en palabras y arréglalo con permiso del usuario.

## Cómo se pide un reel (`pedido.md` y `marca.json`)
El usuario pide con sus palabras. Tomas: la propiedad (tipo, sector, ciudad, precio, metros, dormitorios, ambientes con m², lo mejor), las **fotos** (y videos) que dé, el **estilo** (si no dice, recomiendas uno según los datos), la duración (25–45 s), el objetivo (agendar visita, captar leads, mostrar), su nombre y teléfono y los datos de `marca.json` (acento, voz, tono, pronunciaciones, prohibidos). Pregunta UNA sola vez todo lo que falte. Nada que no esté en lo que dio o en una fuente que cites entra al reel.

## Pasos (en este orden; no saltes ninguno)
1. **Proyecto.** Crea una carpeta de trabajo `reel-<nombre>/` y trabaja siempre con la ruta de esa carpeta. Fotos: `python scripts/fotos.py <carpeta de fotos del cliente> reel-<nombre>` las convierte a `assets/foto0.jpg`, `foto1.jpg`… y saca `hoja_fotos.jpg`: **míralas antes de decidir cuáles usar y en qué orden**. Videos: `assets/clip0.mp4` (ver HyperFrames para `<video>`). Si el cliente no da una foto para un plano, el plano se resuelve con movimiento gráfico, no con una foto inventada.
2. **Lee, en este orden:** `referencias/metodo.md` (el método completo, manda sobre todo), `referencias/bloques.md`, el `ESTILO.md` del estilo elegido y su ejemplo en `ejemplos/` si existe.
3. **Zona.** Si el estilo o el pedido lo piden, busca en internet 2 o 3 datos del sector con fuente (tiempos a lugares clave, servicios, algo propio). Guarda las fuentes en `FUENTES.md`. Un dato sin fuente no entra.
4. **Historia.** Escribe `STORYLINES.md` con 3 historias distintas (mundo, qué ve y siente el espectador, los 2 primeros segundos, planos en una línea, sonido en una línea); la tuya recomendada va primero. Si el usuario quiere elegir, se las muestras y esperas; si no, tomas la recomendada y nombras las otras dos en una línea.
5. **Guion hablado** (si el pedido trae una promesa que `marca.json` prohíbe, dila como pregunta o como dato con su fuente, «según el propietario», y anótalo en `REVIEW.md`) → `guion.json` (planos con `id` y `texto`, ≤ 12 palabras por plano, números en palabras; `voz`, `tono` y `pronunciacion` de `marca.json`) dentro de `reel-<nombre>/` y corre `python scripts/voz.py reel-<nombre>/guion.json` (todos los scripts toman la carpeta del proyecto de sus archivos; no importa desde dónde los corras). Esto escribe `voz.json` con el segundo exacto de cada plano y de cada palabra. **El reel se escribe después, con esos tiempos.** Muestra el guion al usuario y espera su visto bueno si no pidió «sin paradas».
6. **SPEC.md** con números (ver el método §2): fondos, tintas y el acento, tipografía en px, curvas por rol, tabla de planos con la palabra ancla de cada cambio, el sonido de cada corte y los PROHIBIDOS por nombre.
7. **Escribe `index.html` a mano**, plano por plano, con los bloques del método y los tiempos de `voz.json`. Subtítulos: `python scripts/subtitulos.py voz.json` y pegas lo que genera. Sonido: escribe `sonido.json` (cortes, golpes de sello, ticks, riser + impacto una vez, música del estilo) y corre `python scripts/sonido.py sonido.json`.
8. **Revisa.** `python scripts/revisar.py reel-<nombre>` (contrato de HyperFrames, voz, sonido). Arregla todos los errores. Renderiza en borrador: `python scripts/render.py reel-<nombre> --calidad draft`, luego `python scripts/revisar.py reel-<nombre> --video reel.mp4`. Abre `planos.jpg` (la hoja de planos: cada plano al empezar y a la mitad) y revísala como director duro (método §7): describe cada cuadro como un desconocido, anota P0/P1/P2, corrige, vuelve a mirar solo lo que cambiaste. Escribe `REVIEW.md` (lo que mediste, lo que solo miraste, lo más débil). Corrige los tramos quietos.
9. **Entrega.** Render final `python scripts/render.py reel-<nombre> --calidad looks` (o `delivery`). Entrega: la ruta del MP4, el texto para publicar (3 líneas y 5 hashtags del sector, escritos por ti), las fuentes y la nota de revisión. Di que el sonido se midió, no se escuchó.

## Crear un estilo propio
Cuando el usuario trae un reel de referencia (o describe uno): míralo (cuadros cada 0,5 s y `npx hyperframes transcribe` si habla), separa **la esencia** (el formato, el ritmo, el tipo de mundo, cómo comunica) de **lo que no se copia** (sus personajes, su marca, su firma, sus dibujos) y escribe `estilos/<nombre>/ESTILO.md` con las secciones de los estilos que ya existen: para qué sirve · lo fijo · lo nuevo en cada reel · look en números · planos con porcentajes · voz y sonido · prohibido · QA. Haz un reel de prueba con él y guarda su `index.html` como ejemplo. Los estilos del kit no se copian de nadie: los hereda el usuario para su marca.

## Reglas que no se rompen
Cuadro 0 con el gancho · todo lo que se lee entre y=168 y y=1330 · una sola toma, sin tarjetas de título · cada palabra clave entra en el instante en que se dice · cada efecto de sonido con su causa en pantalla · ninguna cifra que no venga de la ficha o de una fuente · cierre con una sola acción y el contacto, sostenido ≥ 2 s.
