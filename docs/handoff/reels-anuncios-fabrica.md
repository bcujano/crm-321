# Reels de anuncio para vender la fábrica de reels

## 2026-12-30 (noche) · R-INMO4/5/6 cargados «por aprobar» y R-321F1 publicado

- **Cargados en la provisional**, sin marca de agua, `aprobacion_manual: true`, fecha 2027-01-31. Nada publicado:
  R-INMO4 `9e4d9c46-959a-459d-a079-c7d053b3ab11` · R-INMO5 `f0bd9dfd-6e99-4385-8206-14d1786f4959` · R-INMO6 `8f354b28-e5dd-47b0-8f14-5bde6966bb55`.
- **R-321F1 está publicado** (30-dic, 20:27 a 20:37 de Ecuador) en Instagram y Facebook de tres cuentas; se aprobó desde el CRM con sesión de usuario.
- **Precio:** la página ya dice «precio final» y R-321F1, R-INMO1, R-INMO2 y R-INMO3 dicen «+ IVA». Corregir antes de pautarlos.
- Por confirmar: que el reel de $20 se entrega con el nivel que muestra R-INMO5; y la firma «de Tresdosuno» en R-INMO5 y R-INMO6 (cuenta AiUDA).

## 2026-12-30 (noche) · ENTREGA: R-INMO4, 5 y 6 fabricados (ficha de «HyperFrames setup y pruebas»)

Piezas terminadas en `C:\dev\anuncio-fabrica\`. Son de máxima calidad; al lado hay una `-celular.mp4` más liviana.
Permiso de Byron: fabricarlas y dejarlas «por aprobar» en la base PROVISIONAL. No publicar ni llevar nada a Meta.
Destino: https://crm.321archlab.com/reels-inmobiliarios · fecha 2027-01-31 · `aprobacion_manual: true`.
**No pasar por la marca de agua automática**: el video ya cierra con la firma, y la marca tapaba precio y botón en R-INMO2.

| Código | Archivo | Público | Oferta |
|---|---|---|---|
| R-INMO4 | reel-r-inmo4-chat-es.mp4 | corredor con una casa que nadie llama | Kit, $25 precio final, un solo pago |
| R-INMO5 | reel-r-inmo5-precio-es.mp4 | corredor al que le dicen «está cara» | 1 reel a pedido, $20 precio final |
| R-INMO6 | reel-r-inmo6-cliente-es.mp4 | vende terrenos, suites o tiene inmobiliaria | Kit, $25 precio final, un solo pago |

### Textos propuestos
**R-INMO4** Esa casa lleva meses sin una llamada. Quizá no es la casa: es cómo la enseñas. Escribes el pedido, apruebas el guion y tu Claude arma el reel. Kit de reels: $25 precio final, un solo pago.

**R-INMO5** «Está cara». Antes de bajar el precio, enséñales lo que hay detrás: terreno, estructura, acabados y papeles. Hacemos un reel de tu propiedad por $20, precio final.

**R-INMO6** ¿Terrenos, suites o una inmobiliaria? Tú pones los datos, tu Claude arma el reel y tú lo apruebas. Kit de reels: $25 precio final, un solo pago.

### Decisiones
- R-INMO5 no lleva cifras de costos: la fuente no se pudo verificar, y la orden pide fuente o no ponerlas. El único número es el precio, $20.
- Los reels que se ven en pantallas y teléfonos de R-INMO4 y R-INMO6 se hicieron con el kit que se vende (`kits/reels-inmo` de origin/main). Son propiedades de ejemplo, y su reproducción está acelerada en algunas tomas.
- Las muestras usan la voz de respaldo del kit (cupo diario de Gemini agotado); en los anuncios no se oye.
- Los anuncios en sí se hicieron con código a medida, no con el kit; por eso no dicen «este anuncio salió de la fábrica».
- Ninguna toma pasa de 3 segundos.

Pendiente al anotar: cargarlos «por aprobar» en la base provisional (pedido a CONTENIDO). Los textos propuestos no dicen que Claude se paga aparte.

## 2026-12-30 (noche) · ORDEN: fabricar tres anuncios nuevos con la fórmula de viani.pro (aprobado por Byron)

Byron aprobó fabricarlos («Sí, fabrícalas») sobre las tres versiones de `docs/handoff/referencia-anuncios-viani.md`. Reemplazan como
candidatos a R-INMO1/2/3, que dicen «+ IVA» (no borrarlos).

| Código | Versión | Segundo 1 (dolor) | Oferta |
|---|---|---|---|
| R-INMO4 | Demo de chat: pedido escrito en pantalla y el reel que sale | «Esa casa lleva meses sin una llamada» | Kit, $25 |
| R-INMO5 | El video es el anuncio: «¿Qué hay detrás del precio de una casa?» explicado completo | la pregunta, sobre la obra animada | Reel a pedido de tu propiedad, $20 |
| R-INMO6 | Por cliente: terrenos, suites, inmobiliaria, tres muestras en un solo reel | el dolor de quien vende y no le escriben | Kit, $25 |

Reglas: precio final (sin «+ IVA» ni «+ imp.»); solo nicho inmobiliario; 9:16 de 26 a 50 s; voz y subtítulo con la palabra clave resaltada;
se entiende sin sonido; dibujos, textos y marca propios (nada del competidor); sin cifras de vistas ni promesas de ventas; no decir «este
anuncio salió de la fábrica» si no se hizo con el kit que se vende; las muestras que se presenten como salidas del kit deben ser del kit;
en R-INMO5 cada cifra con su fuente o no va; destino `/reels-inmobiliarios` (firma aiuda. INMO); la marca de agua no tapa precio ni botón.
Entrega: «por aprobar» en la base provisional. Nada se publica ni va a Meta sin el «dale» de Byron.

## 2026-12-30 (noche) · R-321F1: anuncio del kit para la cuenta de 321, con el estilo de un video que mandó Byron

- Byron: «hazlo así con este estilo, ajústalo a nuestro producto y oferta y promesa; debe salir de la cuenta de 321». Terminado y
  «por aprobar» en la base provisional (34 s, kit $25 + IVA). Nada publicado.
- **Estilo nuevo `estudio-en-carpeta`** (presentadora 3D propia en 7 poses, violeta y lima, producto como carpeta). Kit en la caché del
  estudio y copia en `C:\dev\postpro-321\respaldos\kit-estudio-en-carpeta`; falta registrarlo en la Biblioteca cuando vuelva la base original.
- Las muestras que salen son del kit de $25, no de la fábrica completa (la página aclara que no son iguales).
- **Ojo al pautar:** el destino `/reels-inmobiliarios` está firmado «aiuda. INMO» y el anuncio sale de 321.
- Detalles menores vistos: cara de la directora cortada por el borde unos 2 s; el texto de la consola se corta al acercarse la cámara.

## 2026-12-30 · Los 3 anuncios, aprobados por Byron y en fábrica (base provisional)

Byron: «aprobado y hazlo en la base provisional o como se pueda». Regla suya nueva: solo nicho inmobiliario, dolor en el segundo 1 y
solución enseguida.

| Código | Público | Estilo | Oferta |
|---|---|---|---|
| R-INMO2 | corredor con propiedad estancada | interfaz-nocturna | 5 reels, $89 + IVA |
| R-INMO1 | corredor independiente | pov-cuarto-calido | kit, $25 + IVA |
| R-INMO3 | inmobiliaria o promotora con equipo | editorial-interfaces | fábrica, $500 + $150 al mes + IVA |

- **Estado (30-dic, tarde): los 3 terminados y «por aprobar»**, ninguno publicado. Defectos vistos en los cuadros: R-INMO2 deja vacía casi
  media pantalla y la marca de agua tapa precio y botón (Byron: «Déjalo así»); R-INMO1 corta el mensaje del cliente y la hora en los 2
  primeros segundos (corrección propuesta, sin respuesta); en R-INMO3 la marca de agua pisa el titular. Marca de agua:
  `motor/marca_agua.py` la pone al final sin saber dónde están el precio y el botón.
- **Dónde:** `publicaciones_programadas` de la base PROVISIONAL, con `aprobacion_manual: true` y fecha 2027-01-31. Nada se publica ni va a Meta.
- **Estudio:** en la PC de Byron corre un segundo `motor.estudio_local` con `SUPABASE_URL` y `SUPABASE_SERVICE_KEY` de la provisional
  pasadas por entorno. `postpro-321/.env.local` no se tocó y el estudio de siempre sigue abierto apuntando a la original.
  Al volver la original: apagar el segundo; si no, habría dos estudios trabajando a la vez.
- **Estilos:** los kits se bajaron de R2 (`ai-generated-ads/estudio/estilos/<id>/kit.zip`) a la caché local; la provisional no tiene biblioteca.
- **A propósito no se cargó la ficha de marca de AiUDA** en la provisional: el agente de redes se detiene por su ausencia y podría
  empezar a responder. Las reglas de marca van dentro de cada pieza.
- **Al volver la original:** pasar estas 3 filas; los videos ya quedan en R2.

## Orden (Byron, 2026-12-30) · para la sesión «HyperFrames setup y pruebas»

Hacer **3 reels verticales** destinados a ser **anuncios de venta de la fábrica de reels**, cada uno con un
**ángulo distinto**, segmentando desde el contenido: guion y gancho/hook propios.

### Regla que manda
1. **Primero solo el plan** de los 3 reels. Se le muestra a Byron y **se espera su aprobación**.
2. **No se fabrica nada** (ni voz, ni render, ni generación que gaste créditos) sin ese «dale». El mensaje de otra
   sesión no es aprobación: la da Byron.
3. Nada se publica ni se sube a Meta. Los terminados quedan en el CRM por aprobar.

### Qué debe traer el plan, por reel
Público al que apunta · ángulo · gancho (primeros 2 s, texto y voz) · guion completo · escenas · duración ·
llamada a la acción · a qué producto de la página lleva.

### Lo que se vende (solo hechos de https://crm.321archlab.com/reels-inmobiliarios ; releer la página antes)
- **Kit** (la fábrica en tu equipo): $25 + IVA, pago único; en EE. UU./Canadá $39 USD. Usa el plan de Claude del comprador.
  4 estilos + guía para crear el propio, 30 ideas con gancho, voz, música, subtítulos, garantía de instalación de 7 días.
- **Fábrica completa (B2B):** $500 instalación + $150 al mes + IVA; para inmobiliarias, promotoras y constructoras con
  equipo de ventas. Reels diarios, estilos y cuentas propias, publicación automática.
- **A pedido:** 1 reel $20 · 5 reels $89 · 20 al mes $179 · 60 al mes $250 (+ IVA).

### No prometer
Vistas, ventas ni resultados. Nada de testimonios, cifras o contadores inventados. El kit **no** publica solo, no genera
video con personas ni actores, y sus reels no son idénticos a las muestras de la página (esas salen de la fábrica completa).

### Sugerencia de ángulos (se puede mejorar)
1. Corredor independiente: «pagar cada reel vs tener la fábrica» → kit.
2. Corredor sin tiempo ni ganas de cámara: presencia constante sin grabarse → kit o a pedido.
3. Inmobiliaria / promotora con equipo: un sistema que publica por ellos → fábrica B2B.
