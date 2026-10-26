# Motion graphics: el nivel mínimo (2026-10-24)

Análisis de 3 reels de referencia que Byron pasó (de @danielbrown.ia, hechos con Claude Code + Remotion) y del
perfil de @speedy_devv. Dice **qué tienen**, **por qué se ven pro** y **qué le falta al estudio** para llegar ahí
sin referencia. Fotogramas analizados: 1 por segundo en los 3 videos y 10 por segundo en las transiciones.

## 1. El hallazgo principal

**El nivel no sale del prompt: sale de un formato.** Dos de los tres videos (el de fondo blanco y el oscuro) son el
**mismo reel** con otro tema de color: los mismos 4 pasos, las mismas piezas, los mismos tiempos. O sea, el autor
tiene un *kit* fijo (paleta, tipografías, piezas de interfaz, subtítulos, transición, sonidos) y Claude solo lo
llena con el contenido nuevo.

@speedy_devv (176 mil seguidores) confirma lo mismo: vende ese kit. Su herramienta, **Keyframes**
(getkeyframes.com), son «packs» que se instalan en Claude Code o Codex: *Full Visual* (explicador sin grabar
nada, US$ 99), *Talking Head* (edita tu toma, US$ 59) y *Product Demo* (US$ 39). La promesa es «una frase entra,
sale un reel terminado», con 9 millones de vistas en 14 días.

Por eso nuestros reels salen «iguales, de medio pelo»: hoy le damos al agente libertad total y las skills
genéricas, y sin un kit cada reel se improvisa desde cero.

## 2. Qué tiene cada video

| | Video 1: «Construye tu Jarvis OS» | Videos 2 y 3: «Crea videos motion graphics» (claro y oscuro) |
|---|---|---|
| Duración | 53 s | 51 s y 48 s |
| Cortes reales | 3 (cambios de capítulo) | 1 o 2 (transición diagonal); el oscuro no tiene ninguno |
| Fondo | papel cuadriculado blanco que se mueve, globo 3D de alambre girando | blanco con manchas de color difusas / gris carbón con aurora arriba a la derecha |
| Estructura | gancho → ¿qué es? → ¿cómo funciona? → 4 partes → pasos 1-4 → un día real → tarjeta de perfil + CTA | gancho → índice «4 pasos» → paso 1…4 con barra «PASO X DE 4» → prueba («este video lo hice así») → CTA |
| Subtítulos | no (el texto en pantalla hace de guion) | **karaoke palabra por palabra**: la palabra que suena va en una pastilla coral y las demás se apagan |

## 3. El kit, pieza por pieza (esto es lo que hay que construir)

### A. Sistema de diseño fijo
- **2 tipografías**: *Anton* (titulares condensados, mayúsculas) y *Poppins* (texto y subtítulos).
- **3 colores + fondo**: coral (acento, pastillas, sellos), índigo→azul en degradé (palabra clave del título) y
  negro o blanco. Nada más en todo el video.
- **Composición fija**: el titular siempre en el mismo sitio (arriba, alineado a la izquierda o centrado), la
  etiqueta de capítulo en una píldora («• PASO 01»), la barra de progreso de 4 segmentos y el número gigante
  fantasma detrás (01, 02…). El ojo nunca busca dónde leer.

### B. Texto que se mueve (en lugar de cortar)
- Titular que entra palabra por palabra, subiendo detrás de una máscara.
- Cambio de titular **sin corte**: «¿Qué es esto?» se transforma en «¿Cómo funciona?» en el mismo lugar.
- Subrayado y **círculo hecho a mano** que se dibujan sobre una palabra («Tú *hablas*»).
- Tachado de un concepto viejo («PROMPT GIGANTE» con una raya).
- Lista de ventajas que se marca una por una.
- **Sellos y stickers** inclinados que caen con rebote y sombra: «CERO PESTAÑAS», «100 % TUYO», «SI NO ESTÁ EN LA
  BÓVEDA, NO PASÓ», «PROFESIONAL», «PREMIUM». Es el recurso que más «pro» se ve y es puro CSS.
- Papel con cinta adhesiva para citas cortas.

### C. Interfaces dibujadas con código (el 60 % del video)
Nada es captura de pantalla; todo es HTML/React animado:
- Terminal de Claude Code escribiendo un comando o pegando el prompt, con barra de avance del render.
- Archivo `prompt.md` que se va llenando con marcas de verificación por línea.
- Paneles de marca: muestras de color, tipografía y estilo (Premium / Dinámico / Minimal) que se seleccionan.
- Remotion Studio con línea de tiempo, onda de audio, pistas de voz/SFX/subtítulos y cabezal moviéndose.
- Tablero tipo HUD con contadores que suben (135K, 202K), lista de comandos y agenda.
- Gráfico de notas enlazadas (puntos y líneas tipo Obsidian) creciendo.
- Teléfono con el propio reel adentro.
- **Tarjeta de perfil de Instagram**: un cursor animado pulsa «Seguir», se escribe «CLAUDE» en los comentarios y
  se abre un candado de «Masterclass gratis». El CTA *se actúa*, no se lee.

### D. Diagramas e iconos
- Iconos de línea (estilo Lucide) dentro de botones redondos, conectados por una línea punteada con un nodo de
  verificación (Claude Code → Remotion).
- Ciclo circular con etiquetas que van apareciendo (voz → Claude → habilidad → respuesta).
- Bombillo central con etiquetas que salen en órbita (TEMA, MENSAJE, AUDIENCIA).
- Reloj de anillo («~15 minutos»), onda de voz, micrófono que pulsa, reloj del día (07:00 → 14:00 → 19:00).

### E. Transiciones
- **Una sola transición fuerte** entre capítulos: una banda diagonal en degradé índigo-turquesa con una raya coral
  que barre la pantalla (unos 0,4 s).
- Dentro de cada capítulo **no hay cortes**: las piezas se construyen, se reacomodan y salen con desenfoque.
- Recursividad: todo el cuadro se encoge hasta volverse una tarjeta («así como este video») o un teléfono.
- Movimiento de cámara suave y constante (acercamiento lento), para que nunca haya un cuadro quieto.

### F. Ritmo y sonido
- **Algo nuevo cada 0,5 a 1 segundo.** Nunca hay un segundo quieto.
- Voz en off, música de fondo baja y **un efecto de sonido por cada aparición**: pop, clic, tecleo, *whoosh* en la
  transición y *ding* en cada verificación.

## 4. Qué le falta hoy al estudio

| Falta | Hoy | Necesario |
|---|---|---|
| Kit de piezas | el agente inventa cada pieza | biblioteca de unos 25 componentes listos (sección 3) que el agente combina y llena |
| Sistema de diseño | colores y fuentes a criterio del agente | tema con tokens (claro y oscuro) y marca de la empresa desde la Biblioteca |
| Subtítulos karaoke | sin tiempos por palabra | tiempos de cada palabra (transcribir la voz) y un componente de karaoke |
| Sonido | música genérica | mapa de efectos: cada aparición dispara su sonido |
| Estructura | guion libre | plantillas de formato: gancho → índice → pasos con progreso → prueba → CTA actuado |
| Control de calidad | el agente revisa si «se ve bien» | lista de verificación: nunca 1 s quieto, máximo 3 colores, titular siempre en su sitio, sin emojis |

## 5. Cómo llegamos (propuesta)

1. **Kit Motion 321 para Remotion**: los 25 componentes de la sección 3, un tema claro/oscuro con tokens, el
   karaoke y la transición diagonal. Va en `estudio_base/remotion/src/kit/` y se copia a cada reel.
2. **Skill «formato-explicador»**: le dice al agente la estructura, el ritmo, qué pieza usar para cada idea y la
   lista de verificación. Es lo que hace que un prompt de una línea salga a este nivel.
3. **Tiempos por palabra**: después de generar la voz, se transcribe para obtener el tiempo de cada palabra
   (karaoke y sincronía de los efectos).
4. **Banco de efectos de sonido** gratis y con licencia comercial, con su mapa (pop, clic, tecleo, whoosh, ding).
5. **Prueba con el mismo tema** de los videos de referencia para comparar lado a lado, y luego con temas de 321.
6. **El mismo kit en HyperFrames** cuando el de Remotion esté aprobado.

Atajo opcional: comprar el pack *Full Visual* de Keyframes (US$ 99, uso comercial incluido) y estudiar cómo está
hecho. Construir el kit propio no depende de comprarlo.

---

# Parte 2 — Lo aprendido de 19 videos (2026-10-25)

Además de los 3 de Daniel Brown: 4 de @speedy_devv, «Probé HyperFrames» (Polo Labs), «Metro de la CDMX», 4 de
«Claude Motion Tips» y 6 con personaje (Finn y Jake; Homero). Todos analizados cuadro a cuadro.

## Cuatro tipos de formato (los cuatro se pueden hacer con código)
| Tipo | Ejemplo | Cómo se ve | Arte |
|---|---|---|---|
| Tutorial con interfaces | Daniel Brown | lienzo fijo, interfaces dibujadas, sellos, diagramas | código puro |
| Tutorial editorial | Polo Labs (HyperFrames) | capítulos con contador, fondo carbón ↔ crema, capturas reales etiquetadas | código + capturas |
| Explicador de un mundo | Metro CDMX, speedy | un mundo coherente; la cámara viaja por él y entra en los objetos | código (Metro) o código + arte generado (speedy) |
| Presentador + pizarra | Homero, Finn y Jake | personaje abajo con ~15 poses, pizarra al centro, una metáfora que vuelve | código + hoja de poses hecha una vez |

## Reglas que se repiten en todos
1. **Formato fijo** (reglas, paleta corta, composición fija). El prompt solo pone el tema.
2. **El ritmo lo manda la voz o la música.** Cada cambio en pantalla cae sobre una palabra o un golpe; 0 a 4 cortes por minuto.
3. **Subtítulo de 1 a 4 palabras** con la palabra clave resaltada.
4. **Un solo acento de color.**
5. **El concepto se ve moviéndose** (las vías se ondulan, la máquina de dinero suelta monedas); no se escribe.
6. **Etiquetas honestas**: «ilustrativo», «captura real».
7. **El agente revisa y corrige antes de entregar** (fotogramas, saltos, textos cortados).
8. **Llamado a la acción actuado** (cursor que pulsa, comentario que se escribe) o «mándaselo a…».

## Cómo dirigen a Claude los que lo hacen bien
- **Una frase clara en una carpeta vacía** (Opus 5.5, esfuerzo medio): Claude arma su propio motor (HTML, Canvas, GSAP,
  Three.js, Web Audio → Playwright → FFmpeg), revisa fotogramas, corrige transiciones y compone la música atada a los
  golpes. Unos 10 minutos para 10 s en el plan Pro.
- **Informe de gusto** (`gusto.md`): Claude recorre las referencias guardadas y escribe la estética. Con el informe
  cambia todo, hasta el encuadre.
- **Efectos de código abierto** por enlace: p5.js + p5.brush, thinking-orbs, PixiJS + filtros, Anime.js.
- **Dirigir el tiempo**: «la aparición principal en el primer tiempo fuerte, el acercamiento en el siguiente golpe».
- **Biblia de estilo** + «momentos que sí o sí quiero» + reglas.
- Carpeta de reglas (speedy): `hook-rules.md`, `voice-timing.md`, `sync-rules.md`; plan de escenas; revisión
  cuadro por cuadro que marca saltos.

## Personajes
Homero, Finn y Jake tienen derechos de autor: **no se usan en piezas de 321** (Meta baja anuncios y hay riesgo
legal). Lo que se toma es el formato, con personajes propios: una hoja de poses hecha una vez (habla, piensa,
señala, celebra, se asusta, duda) y luego cada reel es solo código. El diálogo presentador + cliente que objeta
encaja con 321 («¿y si no me aprueban el crédito?»).

## Qué se cambió en el estudio
Se agregó **«Dirección libre»** como segundo modo del agente; el modo actual («Encargo completo») queda igual.
Ver `postpro-321/motor/agente.py` y `postpro-321/estudio_base/gusto-321.md`.
