# Manual de ejecución de 30 días: 321 · Byron Cujano · AiUDA (2026-11-03 → 2026-12-02)

> Encargo de Byron (2026-11-03): estrategia → plan → manual paso a paso, y un agente que lleve la ejecución de la mano mientras él la hace
> en la vida real. Este manual se apoya en `marketing-estrategia-contenido.md` (la estrategia), `marketing-atribucion-plan.md` (cómo se mide)
> y `docs/47-plan-comercial.md` + `comercial.md` (precios, ofertas, metas 30/60/90 de la sesión comercial). Si algo choca, manda la sesión
> comercial en precios y ofertas.
> **Reglas (versión del 2026-11-03, tras la corrección de Byron):**
> 1. **El contenido es el motor, siempre.** Todo lo demás (mensajes directos, cámaras, reactivación, pauta) alimenta o amplifica el contenido; no lo reemplaza.
> 2. **Nada sale ni se hace sin el «dale» de Byron**, tampoco el agente: ni mensajes, ni publicaciones, ni gasto, ni cambios.
> 3. **Todo medido y medible:** cada acción y cada oferta tiene su métrica (§2 y §7). Lo que no se puede medir se marca «sin dato» y se arregla.
> 4. **Ninguna cifra la escribe un modelo.** Metas: las del plan comercial. Referentes: muestran el camino y las formas, no la meta.
> 5. **Todas las ofertas están activas** (avalúo, informe de predio, factibilidad, presupuesto, control de obra, cargotectura, AiUDA, charlas). Se vende todo; se cuida la forma de entrega (§7).
> 6. **Pauta: sí, cuando sepamos qué y a quién** (condiciones medibles en §8). Siempre con el «dale» de Byron.
> 7. **Inversionistas: jamás se recibe dinero de inversión por redes.** Las redes generan interés y deseo e informan; el dinero, si llega, se maneja fuera de las redes y con abogado.

## 0. De dónde partimos (tablero real del 2026-11-03, `scripts/copiloto-tablero.mjs`)

| Dato | Valor | Lectura |
|---|---|---|
| Leads reales | 201 | La base ya existe |
| Leads nuevos | 2 en 7 días · 4 en 30 días | **El flujo nuevo es casi cero**: en 30 días el contenido no va a llenar el embudo solo |
| Abiertos por etapa | nuevo 82 · contactado 63 · calificado 44 · cotizado 3 · negociación 3 · videollamada 4 | Hay 10 personas ya cerca del dinero (cotizado + negociación + videollamada) |
| Temperatura | caliente 33 · tibio 129 · frío 37 | |
| Seguimientos vencidos | **132** | Hay leads esperando respuesta. Es el dinero más cercano y más barato |
| Con pieza de origen (30 d) | 0 de 4 | La atribución recién se activó; hoy no hay base |
| Ventas registradas | 0 ($0) | Ver riesgo R1: puede que haya ventas sin registrar |
| Piezas programadas (próximos 7 d) | 6 a 8 por cuenta; días con pieza: AiUDA Academy 7 de 7, Byron Cujano 6 de 7, 321 Negocios Inmobiliario 5 de 7 | La producción casi cubre la semana; 321 y Byron tienen huecos (regla de 7 días llenos) |

**Cómo se lee esto (cuenta, no opinión):** el contenido es el motor, pero hoy **el motor no está conectado a la medición**: 0 de 4 leads con pieza de
origen y 63 piezas publicadas en la última semana (a todas las cuentas) sin forma de saber cuál trajo a quién. Y el contenido **se alimenta de lo que ya existe**: los
10 leads cerca del dinero y los 132 seguimientos vencidos son los casos, las objeciones y las preguntas reales que dan los mejores temas y pruebas. Por eso:
(a) el contenido sigue todos los días en las tres cuentas; (b) cada pieza lleva código y destino medido; (c) atender a los leads cercanos y vencidos no compite
con el contenido: es su fuente y su cierre. Las conversaciones directas amplifican el contenido (cada pieza termina en un mensaje, no en un «me gusta»).

## 1. Qué puede fallar y cómo nace mejorado (pre-mortem)

| # | Riesgo | Señal temprana | Prevención ya incorporada | Responsable |
|---|---|---|---|---|
| R1 | **Ventas sin registrar**: `monto_cerrado` está en 0 en los 201 leads; sin registro no hay dinero que atribuir | El viernes Byron recuerda un cobro que no está en el CRM | Cada viernes el agente pregunta «¿cobraste algo esta semana?»; Byron lo registra (Cobros, o a mano) | Byron + agente |
| R2 | **Los leads tibios se enfrían** (132 seguimientos vencidos) | Número de vencidos no baja | Cada día, lista corta (máx. 5) ordenada por cercanía al dinero | Agente → Byron |
| R3 | **Contenido sin cierre**: se publica pero no llega a un mensaje, o llega sin código | Nuevos/semana < meta sin explicación; % con pieza ≈ 0 | El contenido es el motor y **cada pieza termina en una acción medida** (código en el mensaje de WhatsApp, enlace con etiqueta, palabra clave por mensaje directo). Las conversaciones directas (10 al día, cámaras, reactivación) amplifican lo publicado: se les cuenta la pieza del día | Byron + agente |
| R4 | **Atribución que no funciona**: n8n recorta el mensaje, el cliente borra el código | % con pieza ≈ 0 con tráfico real | Prueba real el día 1–2 con un WhatsApp de prueba; el tablero muestra «sin origen» como cifra propia | Byron (prueba) + agente |
| R5 | **Concluir con muestras chicas** | Rankear piezas con 2 leads | Regla R-n: nada se compara con menos de 10 leads trazados; el agente lo rotula «muestra insuficiente» | Agente |
| R6 | **Cambiar la oferta cada semana** y no saber qué funcionó | Textos y precios distintos en dos semanas | Regla de congelar: una oferta por marca 14 días (§3) | Byron |
| R7 | **Sobrecarga de Byron** | Tareas sin hacer 3 días seguidos | Máximo 3 tareas al día; lo demás espera | Agente |
| R8 | **Texto a clientes sin permiso** | — | Todo texto nuevo se muestra antes; reactivación solo con «dale» | Byron |
| R9 | **Reactivar sin romper «WhatsApp primero, costo cero»** | — | **Resuelto en dos vías (§4, lun 3–mié 4):** A) personal y gratis: Byron escribe desde su teléfono a los 33 leads calientes con un texto aprobado por él (sin plantilla, sin costo); B) plantilla de Meta (≈$15 por 195) solo para los que no responden a A, con texto y lista mostrados antes y con su «dale». El agente prepara textos y listas; no envía | Byron decide; agente prepara |
| R10 | **Avalúo mal entregado** (el motor tuvo errores de cálculo y el marco OVR/perito no está decidido) | Cliente con cifra distinta a la del mercado | **El avalúo está activo como oferta** (catálogo: 1 %, mínimo $150). Forma de entrega para que funcione: cada informe lo revisa Byron antes de salir (nunca automático); se entrega como «informe de valoración referencial» con método y comparables a la vista; el sello o firma de perito/OVR se añade solo cuando Byron decida el marco. La auditoría del motor corre en paralelo y no frena la venta; cada corrección se anota en el tablero | Byron |
| R11 | **Confundir «informar al inversionista» con «recibir su dinero»** | — | **Regla fija: nunca se recibe dinero de inversión por redes.** Se puede y se debe generar interés y deseo e informar (oportunidades, cifras con fuente, casos, cómo se evalúa un proyecto). Todo contacto de inversionista pasa a una conversación fuera de redes y, antes de cualquier flujo de dinero, abogado. Se vigila una cosa: no prometer un rendimiento específico (riesgo legal y de confianza) | Byron |
| R12 | **Cuenta de anuncios con deuda** ($18,03) | Anuncios sin entregar | Pagar la semana del 9-nov para dejar la cuenta lista para cuando la pauta se autorice (§8) | Byron |
| R13 | **Confundir la forma de un referente con la meta** | — | Los referentes (SERHANT, Cardone, Patterson, Ottley, etc.) **muestran el camino y las formas**: se copian formatos, ganchos, ritmo y embudos, y cada uno se prueba. Las **metas** salen del plan comercial y de los datos propios; sus cifras autodeclaradas se rotulan «confianza baja» | Agente |
| R14 | **El agente deja de correr** (app cerrada, sin sesión) | Sin resumen de la mañana | Corre mientras la aplicación Claude está abierta; si estaba cerrada, corre al abrir. Fallback: pedirme el tablero | Byron |
| R15 | **Casos sin autorización** | — | Un caso solo se publica con acta, autorización escrita y métricas (docs/47 §5) | Byron |

## 2. Métricas: efectividad y confianza

**Tres niveles.** Primero lo que Byron controla (acciones), luego el embudo, al final el dinero. Si el nivel 1 se cumple y el 3 no se mueve,
el problema es la oferta o el canal, no el esfuerzo; si el nivel 1 no se cumple, no hay nada que concluir.

| Nivel | Métrica | Cómo se obtiene | Meta del período (de la sesión comercial) |
|---|---|---|---|
| 1. Acciones | Mensajes personales enviados | Lo reporta Byron (viernes) | 10 al día lun–vie · 50 en la semana 1 |
| 1. Acciones | Seguimientos vencidos atendidos | Tablero (baja de 132) | A definir con la línea base de la semana 1 |
| 1. Acciones | Piezas publicadas vs. programadas | Tablero | Las programadas, publicadas |
| 1. Acciones | Cámaras o gremios contactados | Lo reporta Byron | 3 en la semana 1 |
| 2. Embudo | Leads nuevos por semana | Tablero | Línea base: 2 en 7 días (hoy) |
| 2. Embudo | % de leads con pieza de origen | Tablero | Subirlo; hoy 0 % (sin base) |
| 2. Embudo | Diagnósticos / videollamadas agendadas | Tablero (etapa) + Byron | 15 en 30 días (≈ 7 al día 14) |
| 2. Embudo | Cotizaciones y reservas | Tablero (etapa, cobros) | 3 reservas de cargotectura en 30 días |
| 3. Dinero | Ventas y dólares cerrados | `monto_cerrado`, cobros pagados | 1 charla pagada, 2 pilotos AiUDA, 1 web (metas del plan comercial) |

**Confianza de cada conclusión (el agente rotula toda afirmación con una de cuatro):**
- **Alta:** dato propio del CRM, con al menos 10 casos en el grupo y origen rastreado.
- **Media:** dato propio con menos de 10 casos, o rastreado solo en parte. Sirve para actuar con cautela, no para rankear.
- **Baja:** dato de terceros o autodeclarado (referentes, estimaciones). Nunca es meta.
- **Sin dato:** no se afirma nada; se dice qué falta medir.

**Reglas de decisión.** Son reglas de trabajo propuestas para no decidir con ruido (no son benchmarks de mercado); se ajustan con los datos reales:
1. **No cambiar la oferta de una marca en 14 días** salvo error de precio o de texto.
2. **No juzgar un canal con menos de dos semanas** de uso ni una pieza o estilo con menos de 10 leads rastreados.
3. **Corte del día 14:** si hay menos de 7 diagnósticos agendados (la mitad de la meta de 15), se revisa **dónde se pierde la persona** (pieza → mensaje → diagnóstico) y se ajusta ese tramo: gancho, llamada a la acción, destino o mensaje directo. El contenido sigue siendo el motor; lo que se corrige es cómo termina cada pieza.
4. **Pauta: sí, cuando se sepa qué y a quién** (condiciones medibles en §8), siempre con el «dale» de Byron.
5. **Meta de dólares a 60 días:** se fija el día 28 con los datos del mes, no antes.
6. **Contenido: se mide por pieza, por estilo y por cuenta** (pieza → destino → lead → dólares). Se repiten los estilos que traen mensajes y se prueban formas nuevas sacadas de referentes en una proporción fija (3 de cada 10 piezas), para seguir aprendiendo sin apostar todo.

## 3. Ritmo fijo

- **Lunes (30 min):** el agente trae el tablero y las 3 acciones de la semana; Byron decide.
- **Martes a jueves:** cada día, máximo 3 tareas (el agente las manda por la mañana).
- **Viernes (15 min):** cumplimiento. Byron reporta mensajes enviados, cobros de la semana y qué no hizo; el agente lo anota y cierra la semana.
- **Fin de semana:** nada obligatorio.
- **Rutina diaria (lun–vie, ≈ 15 min):** 1) atender a quienes están más cerca del dinero y los seguimientos vencidos (hasta 5); 2) 10 mensajes personales a la red de Byron; 3) la tarea del día.

## 4. Manual día por día

### Semana 1 (mar 3 → dom 8 nov): arrancar y atender lo que existe
| Día | Byron (máx. 3) | Sistema / agente |
|---|---|---|
| **Mar 3** | 1) Aprobar o corregir este manual (reglas §0). 2) Atender a los 10 leads cerca del dinero (lista en §9). 3) Aprobar o corregir los textos de reactivación (§9) | Tablero real; lista de los 10; textos de reactivación redactados para tu visto bueno |
| **Mié 4** | 1) Prueba real de atribución: escribir tú mismo, desde un celular, al WhatsApp con un enlace con código, y avisar. 2) Reactivación vía A: mensaje personal a los calientes (tanda de 10 hoy). 3) Atender hasta 5 seguimientos vencidos | Verificar que el lead de prueba quedó con pieza; si n8n recorta el texto, se avisa |
| **Jue 5** | 1) Pasarme tu lista de contactos para los 50 mensajes (el plan comercial pide 30). 2) Contactar 3 cámaras o gremios (ACBR Pichincha / FENACBRE, Cámara de la Construcción de Quito, CAPEIPI). 3) 10 mensajes | Borradores de los textos para tu visto bueno (nada se envía solo) |
| **Vie 6** | Cumplimiento (15 min): mensajes enviados, cobros de la semana (R1), qué faltó | Primera lectura: seguimientos vencidos antes/después, % con pieza; elegir la **llamada a la acción única de la semana 2** |
| Sáb–Dom | Nada obligatorio | Tablero de fin de semana |

### Semana 2 (lun 9 → dom 15 nov): diagnósticos
- **Foco:** convertir conversaciones en diagnósticos agendados (meta 7 al día 14).
- **Una sola llamada a la acción en los reels** de la semana (la elegida el viernes 6), con enlace con etiqueta. Un solo mensaje por marca; no se cambia en 14 días.
- Lun 9: revisión semanal. Pagar los $18,03 de la cuenta de anuncios de 321 (R12).
- Mar–jue: rutina diaria + 1 tarea: enviar propuesta de charla a las cámaras que respondieron; 3 reservas de cargotectura = revisar cotizaciones abiertas.
- Vie 13: cumplimiento. **Corte del día 14 (dom 16):** aplica la regla 3.

### Semana 3 (lun 16 → dom 22 nov): primer caso y charla
- **Foco:** armar el primer caso real (de TIEME, SIP, VIP Laundry, DKB Courier o Fagal): acta, autorización escrita y métricas (docs/47 §5). Lo elige Byron.
- Con el caso listo, el agente propone la pieza (reel o carrusel) y **Byron la aprueba antes de publicarse**. Un caso solo sale con los tres documentos.
- Charla: seguir las cámaras; si alguna confirma, usar el contrato definido en la estrategia (§7 de `marketing-estrategia-contenido.md`) y mandarlo a revisar con un abogado antes de firmar.

### Semana 4 (lun 23 → dom 29 nov): resultados y siguiente nivel
- **Foco:** cerrar lo abierto y leer el mes.
- Mar 24: abogado (Libro II sobre ofertas por redes y contrato de charlas con el 5 % de taquilla).
- **Sáb 28: tablero completo del mes** y fijar las metas de dólares a 60 días con datos propios (regla 5).
- Dom 29: se decide qué se repite, qué se corta y qué se prueba.

### Cierre (lun 30 nov → mié 2 dic)
Informe de 30 días: qué se hizo (nivel 1), qué pasó (nivel 2) y cuánto dinero entró (nivel 3), con el nivel de confianza de cada conclusión. Es la base para pedir (o no) pauta con evidencia.

## 5. El agente copiloto

**Qué es:** dos tareas programadas en la aplicación (corren mientras la app Claude está abierta; si estaba cerrada, corren al abrirla):
- `copiloto-321-diario` (lun–vie, 8:30): lee el tablero, mira qué día del manual es, y manda a Byron un resumen corto con **máximo 3 tareas**, los leads más cercanos al dinero y las alertas (R1–R15).
- `copiloto-321-semanal` (lunes, 8:00): revisión semanal contra la semana anterior, 3 acciones propuestas, qué falta medir y con qué nivel de confianza.

**Regla de aprobación (Byron, 2026-11-03):** el agente **no puede hacer nada sin tu aprobación**. Solo lee, calcula y redacta. Cada tarea que implique enviar, publicar, gastar, cambiar un dato o tocar un sistema sale como «Pendiente de tu dale», con el texto o el cambio exacto delante, y no avanza hasta que tú contestes «dale».

**Cómo funciona:** ejecuta `scripts/copiloto-tablero.mjs` (solo lectura; las cuentas las hace el código, no el modelo), compara con la bitácora de la semana anterior y redacta. Guarda una línea por día en su bitácora (`ejecucion-bitacora.md`, carpeta de memoria de Byron, fuera del repo).

**Qué NO hace, nunca:** enviar mensajes a clientes o a la red de Byron · publicar o programar · tocar Meta, anuncios o n8n · escribir en la base · entrar a producción · pedir o mostrar llaves · inventar una cifra o una fuente · fijar un precio. Todo lo que implique alguno de esos pasos queda como **«Pendiente de tu dale»**.

**Escalamiento:** si el tablero falla o un dato no cuadra, lo dice tal cual y propone abrir una sesión del área correspondiente; no arregla en silencio.

**Cómo hablarle:** en esta conversación o en la tarea, con frases como «reporto 40 mensajes y 1 cobro de $X»; el agente lo anota en la bitácora y lo usa en el viernes.

## 6. Pendientes de Byron (solo lo que no puedo resolver yo)
1. Aprobar este manual y los textos de reactivación (§9).
2. Lista de contactos para los mensajes personales: los calientes salen del CRM (§9); falta tu red personal (el plan comercial pide 30).
3. Elegir el cliente del primer caso (semana 3) y juntar acta, autorización y métricas.
4. Pagar los $18,03 de la cuenta de anuncios de 321 (semana del 9-nov).
5. Prueba real de atribución (miércoles 4).
6. Abogado: Libro II, contrato de charlas, y marco de avalúo (perito u OVR) y depreciación.
7. Para que las tareas programadas corran sin la app abierta: iniciar sesión una vez con `claude /login` en una terminal.

## 7. Ofertas activas y cómo se mide cada una
Todas activas. Precios y ofertas los manda la sesión comercial (catálogo 321); aquí solo la forma de entrega y la métrica. Cada oferta se mide con el mismo camino: pieza → lead con servicio → etapa → cobro.

| Oferta | Cómo se activa en el contenido | Forma de entrega que la hace funcionar | Métrica (tablero) |
|---|---|---|---|
| Avalúo (Byron Cujano / 321) | Pieza «qué vale tu propiedad y por qué» + palabra clave | Revisado por Byron antes de salir; informe referencial con método y comparables; firma de perito/OVR cuando se decida el marco | Leads por servicio, informes entregados, cobros, correcciones |
| Informe de predio · estudio de mercado · factibilidad · presupuesto con APU | Casos y datos con fuente | Entrega con fuente de cada cifra a la vista | Leads por servicio, cotizados, cobros |
| Cargotectura (reserva $600) | Reels de proyectos y cámaras | Reserva y cotización del sitio | Reservas, cotizados, cobros |
| Control de obra, dirección técnica, construcción | Casos de obra | Proceso con acta | Leads por servicio, cobros |
| AiUDA (pilotos, charlas) | Casos de clientes con autorización | Contrato de charlas con abogado | Pilotos, charlas, cobros |

El tablero ya cuenta leads abiertos y «cerca del dinero» por servicio; lo que aún no se mide solo es el **informe entregado** (se anota a mano en la bitácora y se pide el viernes).

## 8. Pauta: cuándo, qué y a quién
**Hay pauta.** Se propone cuando se cumplan las cuatro condiciones, todas medibles en el tablero:
1. **Qué:** existe una pieza o estilo con **≥ 10 leads rastreados** y mejor tasa a diagnóstico que el promedio de la cuenta (confianza alta).
2. **A quién:** se conoce la ciudad, el tipo de cliente y el servicio de esos leads (datos propios del CRM, no supuestos).
3. **Destino listo:** el anuncio llega a WhatsApp o formulario con código, y el lead queda con su origen.
4. **Cuenta limpia:** deuda pagada y cuenta elegida por Byron (Le Paysage u otra), no la predeterminada.

El agente prepara la propuesta (pieza, público, presupuesto pequeño de prueba, métrica de éxito, criterio de corte) y la deja como «Pendiente de tu dale». Sin tu aprobación no se gasta un dólar. Hasta que haya una pieza con 10 leads, se hace **pauta de aprendizaje mínima solo si tú la autorizas**.

## 9. Reactivación (R9): lo que ya está preparado
> **Dueño: la sesión comercial** (Byron, 2026-11-03: «el tema de contactar leads déjalo a la sesión que corresponda; aquí marketing y contenido»). Marketing solo lee estos datos para elegir temas y medir; no prepara ni envía contactos. El panel de reactivación que se armó el 3-nov (con teléfonos) quedó fuera del repo; si comercial lo quiere, se le entrega.
Datos reales del CRM (2026-11-03):
- **10 leads cerca del dinero:** Belen Yepez (cotizado, cargotectura) · Alexis Salazar (cotizado, remodelación) · Bolívar Sánchez (negociación, cargotectura) · Vanesa Triana (negociación, cargotectura) · Victor Jouve, DKB courier (negociación, agente IA, sin contacto registrado) · Andrea Pihuave (videollamada, cargotectura) · Johanna Carrera (videollamada, construcción) · Juan Carlos Cobos (videollamada, cargotectura) · Giovaska Rivadeneira (cotizado, otro) · Francisco Avilés (videollamada, construcción).
- **33 leads calientes abiertos** (vía A, mensaje personal desde tu teléfono, tandas de 10 al día).
- **132 seguimientos vencidos**; los 195 restantes, vía B (plantilla, ≈$15) solo con tu «dale».
Textos de reactivación: los redacto en la conversación para tu visto bueno; **no se envían** hasta que digas «dale».
