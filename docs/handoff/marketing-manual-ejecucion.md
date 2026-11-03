# Manual de ejecución de 30 días: 321 · Byron Cujano · AiUDA (2026-11-03 → 2026-12-02)

> Encargo de Byron (2026-11-03): estrategia → plan → manual paso a paso, y un agente que lleve la ejecución de la mano mientras él la hace
> en la vida real. Este manual se apoya en `marketing-estrategia-contenido.md` (la estrategia), `marketing-atribucion-plan.md` (cómo se mide)
> y `docs/47-plan-comercial.md` + `comercial.md` (precios, ofertas, metas 30/60/90 de la sesión comercial). Si algo choca, manda la sesión
> comercial en precios y ofertas.
> **Reglas que no cambian:** nada sale a clientes ni a Meta sin el «dale» de Byron · ninguna cifra la escribe un modelo · sin pauta hasta que
> Byron la autorice · sin captar dinero de inversionistas por redes (regla aprobada el 2026-11-02).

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

**Conclusión que cambia el plan (cuenta, no opinión):** el cuello de botella de los primeros 30 días no es contenido, es **atender y cerrar lo que ya
existe** y **abrir conversaciones directas** (red de Byron, cámaras). El contenido es la inversión que rinde después y se mide desde ya.
Por eso el manual pone primero a los 10 leads cerca del dinero y a los seguimientos vencidos.

## 1. Qué puede fallar y cómo nace mejorado (pre-mortem)

| # | Riesgo | Señal temprana | Prevención ya incorporada | Responsable |
|---|---|---|---|---|
| R1 | **Ventas sin registrar**: `monto_cerrado` está en 0 en los 201 leads; sin registro no hay dinero que atribuir | El viernes Byron recuerda un cobro que no está en el CRM | Cada viernes el agente pregunta «¿cobraste algo esta semana?»; Byron lo registra (Cobros, o a mano) | Byron + agente |
| R2 | **Los leads tibios se enfrían** (132 seguimientos vencidos) | Número de vencidos no baja | Cada día, lista corta (máx. 5) ordenada por cercanía al dinero | Agente → Byron |
| R3 | **Flujo nuevo ≈ 0**: esperar a que el contenido llene el embudo | Nuevos/semana < meta sin explicación | Canales directos desde el día 1 (10 mensajes personales al día, cámaras, reactivación) | Byron |
| R4 | **Atribución que no funciona**: n8n recorta el mensaje, el cliente borra el código | % con pieza ≈ 0 con tráfico real | Prueba real el día 1–2 con un WhatsApp de prueba; el tablero muestra «sin origen» como cifra propia | Byron (prueba) + agente |
| R5 | **Concluir con muestras chicas** | Rankear piezas con 2 leads | Regla R-n: nada se compara con menos de 10 leads trazados; el agente lo rotula «muestra insuficiente» | Agente |
| R6 | **Cambiar la oferta cada semana** y no saber qué funcionó | Textos y precios distintos en dos semanas | Regla de congelar: una oferta por marca 14 días (§3) | Byron |
| R7 | **Sobrecarga de Byron** | Tareas sin hacer 3 días seguidos | Máximo 3 tareas al día; lo demás espera | Agente |
| R8 | **Texto a clientes sin permiso** | — | Todo texto nuevo se muestra antes; reactivación solo con «dale» | Byron |
| R9 | **Contradicción: reactivar con plantilla** (comercial) vs. «WhatsApp primero, costo cero, plantillas apagadas» (regla vigente) | — | **Decisión de Byron el día 1** (§4): reactivar por plantilla (≈$15 por 195, del plan comercial) o seguir solo con mensajes personales | Byron |
| R10 | **Vender un avalúo con el motor actual** | — | **No se ofrece avalúo ni valor firmado a nadie** hasta cerrar la auditoría (errores de cálculo y marco legal OVR). Sí se vende lo ya listo: informe de predio, factibilidad, presupuesto con APU | Byron |
| R11 | **Prometer rendimientos o captar dinero por redes** | — | Prohibido; contenido de inversionistas solo educativo. Pendiente: abogado | Byron |
| R12 | **Cuenta de anuncios con deuda** ($18,03) | Anuncios sin entregar | Pagar la semana del 9-nov; ninguna pauta hasta autorizar | Byron |
| R13 | **Tomar como meta una cifra de referentes** (autodeclaradas) | — | Las metas salen de las del plan comercial y de los datos propios; las del extranjero no son meta | Agente |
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
3. **Corte del día 14:** si hay menos de 7 diagnósticos agendados (la mitad de la meta de 15), se cambia el **canal o el mensaje directo**, no el contenido, y se revisa con Byron.
4. **Pauta: cero.** Solo se propone cuando haya cuenta limpia, una oferta que ya convierte (al menos una venta) y destino medido, y siempre con el «dale» de Byron.
5. **Meta de dólares a 60 días:** se fija el día 28 con los datos del mes, no antes.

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
| **Mar 3** | 1) Aprobar o corregir la estrategia madre. 2) Decidir R9: reactivar por plantilla (sí/no). 3) Atender a los 10 leads cerca del dinero (cotizado, negociación, videollamada): el agente da la lista | Tablero real; lista de los 10; primer resumen diario |
| **Mié 4** | 1) Prueba real de atribución: escribir tú mismo, desde un celular, al WhatsApp con un enlace con código, y avisar. 2) 10 mensajes personales. 3) Atender hasta 5 seguimientos vencidos (calientes primero) | Verificar que el lead de prueba quedó con pieza; si n8n recorta el texto, se avisa |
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

**Cómo funciona:** ejecuta `scripts/copiloto-tablero.mjs` (solo lectura; las cuentas las hace el código, no el modelo), compara con la bitácora de la semana anterior y redacta. Guarda una línea por día en su bitácora (`ejecucion-bitacora.md`, carpeta de memoria de Byron, fuera del repo).

**Qué NO hace, nunca:** enviar mensajes a clientes o a la red de Byron · publicar o programar · tocar Meta, anuncios o n8n · escribir en la base · entrar a producción · pedir o mostrar llaves · inventar una cifra o una fuente · fijar un precio. Todo lo que implique alguno de esos pasos queda como **«Pendiente de tu dale»**.

**Escalamiento:** si el tablero falla o un dato no cuadra, lo dice tal cual y propone abrir una sesión del área correspondiente; no arregla en silencio.

**Cómo hablarle:** en esta conversación o en la tarea, con frases como «reporto 40 mensajes y 1 cobro de $X»; el agente lo anota en la bitácora y lo usa en el viernes.

## 6. Pendientes de Byron para que esto funcione
1. Aprobar la estrategia y las reglas de §2.
2. Decidir R9 (reactivación por plantilla sí/no).
3. Lista de contactos para los mensajes personales (el plan comercial pide 30).
4. Elegir el cliente del primer caso (semana 3) y juntar acta, autorización y métricas.
5. Pagar los $18,03 de la cuenta de anuncios de 321 (semana del 9-nov).
6. Prueba real de atribución (miércoles 4).
7. Abogado: Libro II y contrato de charlas.
8. Para que las tareas programadas corran sin la app abierta: iniciar sesión una vez con `claude /login` en una terminal (hoy no es necesario si la app está abierta).
