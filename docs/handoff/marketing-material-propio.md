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
- **Banco:** 95 archivos de Byron (carpeta «FOTOS BYRON» de Descargas, procesada con `--carpeta`, y 2 MP4 del iPhone dejados en
  `G:\My Drive\Material 321`, que la corrida normal tomó sola). 79 listos (57 retratos de Byron, 9 de obra en proceso, 2 de equipo, 1 de
  oficina…), 16 descartados con su motivo (9 fotos personales, 4 movidas con nitidez 40–66, 2 capturas ajenas, 1 animación ya editada).
  Byron reconocido con sus retratos. Con el ajuste «el patrón cuenta solo si el modelo lo propone y se cumple la condición», solo 3 fotos
  tienen patrón (2 «detalle de obra» 47, 1 «humor de obra» 40): **falta material para todos los patrones** (la lista «Qué grabar» lo dice).
  Ningún video con voz todavía: esa tanda no los tenía.
- **Fábrica:** pieza de prueba `9a2e6c4c…` (carrusel de 321, estilo plantas-animadas, fecha 30-dic, **por aprobar**, nada publicado). La
  fábrica adjuntó sola 4 fotos propias de 321; la lámina 8 usa la foto real de Byron con casco en la obra. Su texto cierra con «Referente:
  obra sin identificar.» porque esas fotos de obra no tienen obra conocida: **Byron debe poner la obra en la tarjeta** (o soltarlas en una
  subcarpeta con el nombre de la obra) para que salgan como obra de 321. Él decide si la aprueba o la cancela.
  El primer intento se trabó (el agente no escribió láminas en 15 min) por correr la fábrica desde dentro de una sesión de Claude; el
  segundo, con el entorno limpio como el de la PC, salió en 10 min. Desde ese fallo, una pieza que falla libera sus tomas (`material.liberar`).
- **CRM:** API en local con la sesión de Byron (`material`, `material_ajustar`: obra referente con su cuenta, obra de 321, marcas) y la
  pantalla vista en el navegador integrado con las fotos reales. Sesión de prueba cerrada (logout 204). CI de `main` en verde (79f9ddc).
- **Tarea de Windows «Material 321»:** creada, cada hora desde `C:\dev\postpro-321` (registro en `material.log`).

**Pendiente / ojo:**
- **Estudio local sin reiniciar:** `C:\dev\postpro-321` ya está en `main` (9f629eb), pero el estudio que corre tiene el código anterior.
  Hasta su reinicio (entre trabajos, regla 7, lo hace la sesión que lo lleva o Byron) las piezas de la cola **no** toman material propio.
  La tarea de cada hora sí corre con el código nuevo.
- La fábrica marca como usadas las tomas que adjunta, aunque el agente use solo una (criterio conservador: no repetir entre marcas).
- Gemini gratis a veces tarda o se cuelga: espera 90 s y pasa al siguiente modelo; si se acaba la cuota, etiqueta OpenAI `gpt-5-mini` (de pago, centavos).
- Un video descartado no se convierte; si Byron lo recupera queda sin MP4 (borrar la fila y la PC lo reprocesa).
- Videos con caras de clientes/niños: no se difuminan (solo fotos); quedan «esperan permiso».
- El Radar no guarda vistas: no entra al puntaje hasta que las guarde.
