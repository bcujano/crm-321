# HANDOFF · Marketing: banco de material propio

> Fotos y videos reales de Byron → fábricas de reels, carruseles y anuncios. Lo más nuevo arriba. Doc completo:
> [`docs/49-banco-material-propio.md`](../49-banco-material-propio.md).

## 2026-11-09 — Banco de material propio en marcha (LEER si tocas la Biblioteca, las fábricas o las fotos de Byron)

**Qué quedó:**
- **Puerta:** carpeta de Google Drive **«Material 321»** (creada; en la PC es `G:\My Drive\Material 321`). Byron suelta todo desde la
  app de Drive del iPhone. Segunda puerta: Biblioteca → **Material propio** → «Subir desde aquí» (por partes de 40 MB, sin tope).
- **Procesador:** `postpro-321/motor/material.py`, tarea de Windows **«Material 321»** cada hora (aparte del estudio local: no necesita
  reiniciarlo). Convierte, mide, transcribe, etiqueta (Gemini gratis → OpenAI de respaldo), aplica reglas fijas de calidad, privacidad,
  obra/referente y puntaje, y guarda en `estudio_biblioteca` con la etiqueta `material-propio` (sin migración).
- **Puntaje:** `src/data/patrones-virales.json`, sacado de la tabla de guardados del 2026-11-09 (`handoff/anuncios.md`). Fórmula y tabla en el doc 49.
- **Fábricas:** `agente.producir_pieza` y `carrusel.producir` adjuntan primero el material propio de la marca de la pieza
  (`material.para_pieza`) y la portada con foto de los reels toma un retrato de Byron del banco (`material.foto_para_portada`). Cada
  uso queda en `contenido.usado_en`; una toma usada por una marca no sale en otra. **Necesita `git pull` y reinicio del estudio local
  (entre trabajos, regla 7) para entrar en vigor.**
- **Pantalla:** Marketing → Animaciones (o Carruseles) → Biblioteca → **Material propio**: estado de la última revisión, «Qué grabar esta
  semana», lecturas, filtros (listos, ya usados, esperan permiso, descartados, en cola) y por marca; en cada tarjeta Byron corrige marcas
  y obra, autoriza un video con caras ajenas o descarta/recupera.
- **Glosario:** `material_propio`, `puntaje_viral`, `que_grabar`, `privacidad_material`, `subida_por_partes`, `usado_en_material`.

**Probado con datos reales (2026-11-09):**
- 40 fotos de «FOTOS BYRON» (Descargas) y 2 videos del iPhone: HEIC convertidas, Byron reconocido con sus retratos, selfies → «Retrato
  de Byron», fotos de obra → «Obra en proceso · 321 · puntaje 40 (humor de obra)», foto movida descartada por nitidez (46 < 80), foto íntima
  descartada, una animación ya editada descartada («no es material grabado»). Detalle en la sección de abajo cuando termine.
- API en local con la sesión de Byron: `material`, `material_ajustar` (obra referente con su cuenta, obra de 321, marcas). Pantalla vista
  en el navegador integrado con las fotos reales.

**Pendiente / ojo:**
- Gemini gratis a veces tarda o se cuelga: espera 90 s y pasa al siguiente modelo; si se acaba la cuota, etiqueta OpenAI `gpt-5-mini` (de pago, centavos).
- Un video descartado no se convierte; si Byron lo recupera queda sin MP4 (borrar la fila y la PC lo reprocesa).
- Videos con caras de clientes/niños: no se difuminan (solo fotos); quedan «esperan permiso».
- El Radar no guarda vistas: no entra al puntaje hasta que las guarde.
