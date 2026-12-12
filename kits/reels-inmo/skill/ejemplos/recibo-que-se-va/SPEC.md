# SPEC · Casa de campo en Puembo (reel de venta, 1080×1920, 30 fps, 32,5 s = 975 cuadros)

GOAL: quien paga arriendo siente que ese dinero se pierde y ve que la misma cuota compra esta casa; escribe para agendar visita.
ONE THING: «$620 de cuota compran una casa; $750 de arriendo no compran nada». Un solo dato viaja del gancho al cierre: $750 → $9.000 → $620 → −$130.

STORYLINES (elegida la B)
- A. Recorrido de la casa con datos encima (la obvia: foto, foto, foto, precio).
- B. **El recibo que se va**: el recibo de arriendo se multiplica, se vuelve casa y termina con la cuota al lado. Mundos: recibo (mostaza) → foto → plano (azul) → barras (blanco) → cierre foto. ← ELEGIDA
- C. Plano que se construye a medida que se cuenta la vida en la casa.

LOOK
- Mundo 1 (recibos): suelo mostaza #F5B800, tinta negra #111, papel térmico blanco con borde dentado, sello rojo #D92B1F. Medio = papel y sello: las cosas se estampan, no se desvanecen.
- Mundo 2 (foto): fotos reales a pantalla completa con empuje lento 1,00→1,10; texto en barras negras (#111) con letra blanca.
- Mundo 3 (plano): cianotipo #1D4FD7, líneas blancas de 6 px, cuadrícula de 60 px al 12 %. Muros que se dibujan.
- Mundo 4 (barras): blanco #FFFFFF, barras verde #1F7A4D (cuota) y rojo #D92B1F (arriendo), 150 px de alto.
- Letra: Oswald 700 para títulos (150–340 px, 8–18 % del alto), Inter 800 para etiquetas pequeñas (≥ 38 px). Subtítulos Oswald 700 78 px, mayúsculas, barra negra 82 %, palabra activa en amarillo #FFD23F, banda y=1180–1320.
- Un acento de color por mundo; el rojo solo en lo que se pierde (arriendo, «sin escritura»), el verde solo en lo que se gana.

OBJECTS: recibo térmico (papel, borde de sierra, líneas de texto, sello PAGADO inclinado), plano (muros de 6 px, puertas, nombres), barras con valor adentro, foto real.

MOTION (curvas por rol)
- Llegadas: `power4.out` / `expo.out` 0,16–0,5 s; cámara y barridos `power2.inOut`; salidas `power3.in` 40–50 % más cortas.
- Sellos: escala 2,2→1 en 0,18 s `power4.out` + golpe de cámara 8 px.
- Texto: por palabra con desenfoque 8→0 px en 0,14 s, 0,07 s entre palabras; cada palabra clave entra EN el instante en que se dice (marcas de la voz).
- Mundos: el cambio entra por un objeto (iris desde el contador, barrido del plano) y nunca por fundido.
- Un título que aterriza queda quieto.

SHOTS
1. 0,00–4,50 · recibo $750 estampado a los 1,48 s («arriendo»); a 2,55 sale y entra «¿QUÉ ES TUYO?» palabra por palabra (2,67 / 2,80 / 3,15).
2. 4,50–10,30 · 12 recibos se estampan (4,60–5,80); contador $9.000 (6,32–7,30); sello «SIN ESCRITURA» a 8,93.
3. 10,30–13,00 · iris a foto del porche; «UNA CASA EN PUEMBO» (11,42 / 11,71 / 11,80).
4. 13,00–17,10 · plano azul: dormitorios (13,29 / 13,5 / 13,7), 120 m² cuenta (13,95–14,6), «UNA SOLA PLANTA» (15,5).
5. 17,10–20,20 · foto exterior, 1.000 m² cuenta (17,2–18,3), «Y NADIE ENCIMA» (18,53).
6. 20,20–25,50 · barras: cuota $620 crece (20,29–21,4), arriendo $750 (22,4–23,0), diferencia −$130 (22,93), impacto 22,93.
7. 25,50–32,50 · foto terraza; «LA CASA ES TUYA» (26,5–27,08); precio $168.000 (27,6); botón «AGENDA TU VISITA» (28,21); contacto (29,33); sostiene hasta el final (≥ 2 s).

SOUND: voz de narradora (reloj de todo); música «chill» por debajo (−18 dB bajo la voz); whoosh en cada cambio de mundo; ticks en cada recibo; golpe en cada sello; riser 21,1→22,93 e impacto en el pago; sonido −14 LUFS.

BANNED: fondo oscuro vacío con cosas flotando; brillo/partículas; degradados morados/azules en tarjetas; papel crema con serif y etiquetas mono; todo centrado; todo entrando con fundido+deslizamiento; tres tarjetas en fila; logo en la esquina; títulos que se siguen moviendo tras aterrizar; subtítulo con la misma frase que un título grande (el título dice la idea, el subtítulo la frase).

QA: cuadro 0 (recibo $750 visible), 1,6 (sello), 3,2 (¿QUÉ ES TUYO?), 7,2 (contador $9.000), 9,2 (sello escritura), 11,9 (casa), 14,6 (plano 120 m²), 18,2 (1.000 m²), 23,4 (barras y −$130), 27,3 (la casa es tuya), 30,5 (cierre sostenido). Subtítulos legibles a 360 px.
