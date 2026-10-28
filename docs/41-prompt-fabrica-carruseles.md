# Prompt maestro — Fábrica de carruseles (2026-10-28)

> Pégalo tal cual al iniciar una sesión nueva en `C:\dev\crm-321`.

---

Vas a construir la **Fábrica de carruseles** de 321, al mismo nivel de funcionalidad y utilidad que el Estudio de reels.
Habla siempre en español conmigo (Byron). Lee primero `CLAUDE.md`, `docs/HANDOFF.md` y tu memoria; las reglas de ahí mandan.

## Qué es
Un carrusel de Instagram (y LinkedIn/Facebook) que se pide desde el CRM, lo produce el **estudio local de mi PC** (Claude Code, plan
Max, el mismo que hace los reels) y llega a mi lista **«por aprobar»** del CRM, listo para publicar con un clic mío. Cualquier tema:
arquitectura y obra (321), plantas, inmobiliario, IA para principiantes (AiUDA Academy). Se mide en **guardados, envíos y cuántos
llegan a la última lámina**, no en likes.

## Estudia antes de escribir una línea (no preguntes qué existe: investígalo)
1. **El Estudio de reels completo**, que es el modelo a copiar en arquitectura:
   - `docs/29-estudio-de-reels.md`, `docs/34-estilos-de-reel.md`, `docs/36-viralidad.md`, `docs/31-guion-reels.md`, `docs/37-plantas-arquitectura.md`.
   - `C:\dev\postpro-321\motor\estudio_local.py` (cola, prioridades, señal de vida, recuperación), `motor/agente.py` (cómo se arma el
     ENCARGO.md: estilo, personajes, estrategia, viralidad, CTA y entregable, serie, adjuntos de la Biblioteca), `motor/estilos.py`
     (estilos como kits creados desde un video de referencia), `motor/revision.py` (la revisión fija que rechaza lo que no cumple),
     `motor/herramientas.py`.
   - CRM: `src/app/marketing/animaciones/` (`ReelsPanel.tsx`, `EstilosReel.tsx`, `Biblioteca.tsx`), las acciones de su API y la tabla
     `publicaciones_programadas` (estados `por_generar → generando → por_aprobar → aprobado/publicado`), `estudio_biblioteca`
     (originales, referencias, estilos, música) y `estudio_estado`.
2. **Lo que ya hay de carruseles** (pobre y con moldes): `postpro-321/motor/skills/carrusel.md` (estructura fija L1…Ln: es justo el
   molde que NO quiero), `motor/motor.py` y `motor/piezas.py` (láminas con foto + título), el carrusel vectorial de
   `src/app/marketing/vectorial/` y `docs/16-diseno-vectorial.md`, y la publicación en `src/app/api/post-pro/publish`.
   Decide qué se reutiliza y qué se reemplaza; una función, un lugar.

## Lo que tiene que hacer (mismo nivel que los reels)
1. **Pedido desde el CRM**: tema libre, objetivo y ángulo (los mismos de la estrategia de reels), público, estilo, personajes del
   elenco (opcional), número de láminas sugerido (no fijo), formato 4:5 (por defecto) o 1:1, marca (321 / AiUDA Academy), adjuntos de la
   Biblioteca (fotos reales de obra, plantas, capturas) y una llamada (palabra clave con entregable real, WhatsApp o enlace).
2. **Producción en el estudio local** con su propio ENCARGO.md, en la misma cola que los reels (decide la prioridad y dila).
   Láminas en HTML/SVG renderizadas a PNG con código (Playwright/HyperFrames snapshot o lo que ya exista), nada de una foto con texto
   encima como recurso principal. Las imágenes generadas por IA solo con la regla de imágenes de los reels.
3. **Estilos de carrusel como kits**, igual que los de reels: `ESTILO.md` + ejemplo aprobado + portada, creados **desde un carrusel de
   referencia** que yo subo (o de los guardados de Instagram ya en la Biblioteca: `referencia-estilo`). El kit guarda la esencia de SU
   referencia: lo visual y **«Cómo comunica»** (tono, registro, cómo engancha la portada, cómo avanza, cómo cierra). Son sesgos de CÓMO
   decir, nunca QUÉ decir.
4. **Revisión fija** (como `revision.py`) que rechaza: texto fuera de zona segura o tapado, letra menor al mínimo legible, contraste
   bajo, láminas recargadas, cifras sin origen, frases de engaño, portada que no se entiende sola, palabra clave repetida, la marca
   «321» mal escrita, faltas de ortografía. Todo lo que se pueda medir, se mide; lo demás, el agente lo declara en un JSON y el sistema
   lo contrasta.
5. **Entrega en mi sistema**: las láminas, la portada, el caption (primera línea = la frase que la gente buscaría, ≤ 5 hashtags
   específicos), el texto alternativo de cada lámina, la palabra clave y su respuesta/DM. Queda en «por aprobar», con vista previa
   deslizable en el CRM, botones Aprobar / Rehacer (con indicaciones) / Cancelar, y se publica como carrusel en Instagram por la API
   cuando yo apruebo.
6. **Recrear un original**: «Recrear este carrusel» desde la Biblioteca (como «Recrear este reel»): mismo problema y misma solución,
   en nuestro estilo y en español, sin nombrar la cuenta original.
7. **Medición**: después de publicar, guardados, envíos, alcance y (si la API lo da) llegada a la última lámina, en el semáforo de
   Marketing, con su bloque `<Lecturas>`.

## Reglas que no se negocian (aprendidas con los reels)
- **Forma libre.** Prohibido el molde «N pasos / N opciones / N errores… y el último es el más…» y cualquier estructura fija de
  láminas. La forma la elige el tema: una historia lámina a lámina, un antes y después, un caso, un mito desmontado, una comparación,
  una demostración, un dato que sorprende. Una lista solo si yo la pido o el objetivo es tutorial. La revisión lo controla.
- **Lo que funciona en mi cuenta** (medido): Plantas con humor de la vida real (la carrera al baño, la suite) es lo mejor; crédito y
  precios, lo peor. Prioriza arquitectura cotidiana con humor y lo útil que se guarda. Incluye temática de IA (Academy).
- **Ningún número lo inventa un modelo**: cifras solo del encargo o de fuente con enlace; si no hay dato, no se dice. Un ejemplo con
  cifras va marcado «EJEMPLO ILUSTRATIVO».
- **Persuasión honesta** (ley del consumidor de Ecuador y Meta): nada de «últimas unidades», «solo hoy», «garantizado», escasez falsa,
  ni preguntas sobre atributos personales si va a pauta.
- «321» se escribe así y se dice «tres dos uno». Nunca se nombra la cuenta de referencia, ni arquitectos ni ciudades en los textos.
  Sin personajes con derechos de autor. Marca de agua sobre el contenido, por el borde, nunca al centro.
- **Nada sale a clientes ni a Meta sin mi «dale».** La publicación es mi clic.
- **Todo lo que generes queda en mi sistema** (por aprobar o Biblioteca), nunca solo en una carpeta local. Revisa cada carrusel
  lámina por lámina antes de mostrármelo y mándame la imagen.
- **Producto replicable**: nombres, marcas, textos y cuentas en la base o en variables, nunca en el código. Multiempresa
  (`clienteDe(auth)`), migraciones en `sql/NNN_*.sql` que yo pego, terminadas con `asegurar_empresa_id()` y `cerrar_rls()`.
  Supabase en plan gratis: escrituras en lote.
- UI en español, cada término con su `<Ayuda>` en `glosario.ts`, `<Lecturas>` cerradas por defecto, `ListaPro` y look cuidado.
- Los agentes que generan archivos no reciben llaves. No toques n8n de producción. No inicies sesión en producción.
- Código: `npx tsc --noEmit` y `npx next build` antes de subir; etiqueta de git antes y después de cada bloque; producción sale solo
  de `main` en GitHub. En `postpro-321`, subir a `main` despliega Railway (gasta lo mínimo ahí: el trabajo pesado va en mi PC).
- No lo compliques: primero un carrusel de punta a punta que funcione y se vea profesional, después lo demás.

## Cómo entregar
1. Un plan corto con lo que reutilizas y lo que construyes; luego hazlo sin pedirme permiso para cada paso.
2. Primer hito: un carrusel real de Plantas (con humor) y uno de IA para Academy, hechos por el estudio local, en mi lista «por aprobar»,
   revisados lámina por lámina, con las imágenes enviadas a mí.
3. Segundo hito: crear un estilo de carrusel desde una referencia y aprobarlo.
4. Documenta todo en `docs/42-fabrica-de-carruseles.md` y en `docs/HANDOFF.md`, con lo que queda pendiente.
