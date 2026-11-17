# HANDOFF · Marketing: banco de material propio

> Fotos y videos reales de Byron → fábricas de reels, carruseles y anuncios. Lo más nuevo arriba. Doc completo:
> [`docs/49-banco-material-propio.md`](../49-banco-material-propio.md).

## 2026-11-16 — Clip solo de Live Photos

- **Byron:** «solo quiero que se use las fotos live». Se quitaron los 191 clips de 3 s hechos de fotos (fichas y archivos; ninguna pieza los
  usaba). Quedan 7 con clip, todos de Live Photo. postpro `706c60f`.
- **Hallazgo:** la app de Drive del iPhone sube solo la foto fija. «Material 321» no recibió nada después del 11-nov (133 archivos: 112
  HEIC sin MOV, 4 videos sueltos). Para el movimiento: bajar las Live Photos con iCloud (HEIC + MOV) a «Material 321», o «Guardar como
  video» en el iPhone. Si llega el MOV de una foto que ya está en el banco, se pega a su ficha (probado con una foto real; prueba deshecha).

## 2026-11-15 — Fotos originales (nada difuminado) y un clip por foto

- **Orden de Byron:** «no quiero que blurrees nada. dejalas originales. tal cual las subi» y «necesito que heic se use para clips».
- **Procesador** (postpro `98939d8`): ya no difumina. Toda foto buena sale con su clip: Live Photo → su MOV; foto sola → 3 s con
  movimiento lento (`clip_de_foto`). `para_pieza` manda `clip` en el adjunto y `agente._adjuntos` lo deja en `assets/biblioteca/…-clip.mp4`.
  Los videos con caras ajenas siguen en «espera permiso» (no se tocó).
- **Lo ya procesado (hecho el 15-nov):** 39 fotos devueltas a su original (0 quedan difuminadas) y 198 de 198 fotos listas con clip (191 de 3 s, el resto de Live Photo). Comando: `python -m motor.material --rehacer --carpeta "<FOTOS BYRON>"` devuelve a su original las fotos difuminadas
  (mismo nombre de archivo: las piezas que ya las adjuntan reciben el original) y saca el clip de toda foto lista que no lo tenga.
  El navegador puede mostrar la versión difuminada hasta el día siguiente (caché del enlace firmado): con Ctrl+F5 se refresca.
- **CRM** (`1118df76`): la tarjeta reproduce el clip al pasar el cursor y dice «Clip 3 s» o «Clip Live Photo»; el aviso de privacidad dice
  «foto original, sin difuminar»; glosario `clip_de_foto` y `privacidad_material` actualizados.
- **Ojo:** la revisión automática de GitHub (Actions) no arranca desde el 15-nov: «recent account payments have failed or your spending
  limit needs to be increased». No es el código; lo arregla Byron en GitHub → Billing. Afecta también al render de cada hora en Actions.

## 2026-11-11 — Los archivos del banco viven en Drive, no en Supabase (LEER antes de tocar el banco)

**Orden de Byron (vía la sesión de anuncios):** «banco de materiales no debe estar en supa cargado, debería jalar del drive, mientras menos
use supa menos pago, supa se usa para lo estrictamente necesario. lo demás son por fuera.»

- **Tarea «Material 321» arreglada.** Nunca había corrido (9 al 11-nov, «No module named 'httpx'»): los paquetes `pip --user` instalados
  desde la app de Claude quedan en una carpeta virtual de la app (`AppData\Local\Packages\Claude_…\LocalCache\Roaming\Python`) que el
  Programador de tareas no ve. Ahora la tarea usa `C:\dev\postpro-321\.venv` (el mismo Python del estudio local). Ojo para cualquier
  tarea de Windows nueva: usar el `.venv`, nunca el Python del sistema con paquetes de usuario.
- **Dónde está cada cosa:** lo procesado (JPG 2048, vista previa 640, MP4 vertical/horizontal, clip de Live Photo) se escribe en
  `G:\My Drive\Material 321\_procesado\` (Drive para escritorio lo sube). La ficha en `estudio_biblioteca` guarda la URL del CRM
  `/api/marketing/estudio/material/archivo?a=_procesado/<archivo>` y `contenido.almacen = "drive"`.
- **CRM:** esa ruta busca el archivo por nombre en Drive con la cuenta de servicio (`lib/google-drive.ts → flujoPorNombre`) y lo entrega
  con rango (los videos se adelantan). La lista del banco firma cada enlace (`lib/material-firma.ts`, vence en 1–2 días) porque `<img>`
  y `<video>` no mandan la sesión. Se quitó «Subir desde aquí» (subía por partes a Supabase); queda «Abrir la carpeta en Drive»
  (`estado.carpeta_url`, de `MATERIAL_CARPETA_URL` en el `.env.local` de postpro-321). Las acciones `material_firmar`/`material_registrar`
  siguen en la API sin uso.
- **Fábricas:** `material.ruta_local(url)` → el archivo en el disco de la PC; `agente._adjuntos` y la portada con foto lo leen de ahí, sin
  internet. Una fábrica fuera de esta PC no puede leer el banco.
- **Requisito:** la carpeta «Material 321» debe estar compartida (lector) con la cuenta de servicio del CRM para que las fotos se vean en
  la pantalla. Sin eso, las tarjetas salen sin imagen (las fábricas funcionan igual).
- **Tanda del iPhone del 11-nov (133 archivos), procesada:** 131 fichas (las Live Photos van juntas): 122 listas y 9 descartadas
  (4 capturas ajenas, 2 que no son material grabado, 2 oscuras, 1 movida). 0 esperan permiso; 26 fotos salieron con caras difuminadas.
  Escenas: 73 obra en proceso, 13 oficina, 13 equipo trabajando, 7 detalle técnico, 7 obra terminada, 4 retratos, 1 Byron a cámara.
  Marcas sugeridas: 321 → 100, Byron → 30, AiUDA → 4. Patrones: 43 «detalle de obra» (47), 3 «humor de obra», 1 «¿cómo va la obra?» (60).
  83 de obra dicen «obra sin identificar» (Byron pone la obra en la tarjeta o usa subcarpetas). 4 videos, ninguno con voz.
  A mitad de la corrida Drive para escritorio se reinició (15:38) y G: desapareció: ahora la corrida se corta limpia y sigue la hora siguiente.
- **Lo del 9-nov:** `python -m motor.material --a-drive` lo copia a `_procesado` y cambia las URL; **no borra** nada de Supabase: deja la
  lista en `postpro-321/material-a-borrar.txt`. Borrar solo con el visto bueno de Byron.
- **Borrado hecho (2026-11-11, con el «sí, bórralas» de Byron):** antes de borrar, 10 piezas de la cola (7 pendientes, 3 por aprobar)
  tenían en `parametros.adjuntos` 34 de esas URL de Supabase; se cambiaron a la ruta del CRM `…/archivo?a=_procesado/<archivo>` (los 34
  archivos estaban en Drive). Luego se borraron las 195 copias de `ai-generated-ads/estudio/material/2026-11/` (unos 48 MB): quedan 0.
  Comprobado: las 226 fichas del banco apuntan a 457 archivos y los 457 están en `_procesado`; ninguna tabla apunta ya a esa carpeta.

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
