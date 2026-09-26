# 07 · Plan: CRM agéntico, automático y con inteligencia de mercado

> Estado: **PLAN, sin ejecutar** (2026-09-19). Byron pidió planificar antes de construir.
> Regla: cada fase = punto de restauración → datos simulados → activar → evento real → docs 04/06 → re-export n8n.

## 0. Visión
Hoy el CRM es robusto pero "mudo": guarda, no piensa, no avisa, no actúa. Objetivo: que cada departamento tenga un
**gerente IA** que responde, decide y actúa dentro de rangos estrictos; un **Super Agente** con toda la data de la empresa;
procesos que corren solos; y un sistema que **se entera solo** de lo que cambia.

Decisiones de Byron (2026-09-19):
- Los agentes mueven el pipeline solos.
- La IA envía mensajes a clientes sola, con un **subagente supervisor** que valida. Solo se escala a humano lo que sale de los rangos.
- Avisos de super admin por **WhatsApp +593963987124**.
- Tope de gasto de IA: **$20/mes** (alerta al 80 %).
- La tarjeta "AdsBoom" pasa a llamarse **"Publicidad iA"** en la UI; "AdsBoom" queda como nombre interno.

## 1. Cimientos (todo lo demás se apoya aquí)
1. **Sistema nervioso (eventos):** triggers de Postgres escriben en la tabla `eventos_crm` cada alta, cambio o baja en leads,
   pipeline, fichas, obras, gastos, reservas, anuncios y contenido. Los agentes, las automatizaciones y las notificaciones leen de ahí.
2. **Motor de agentes** (en el motor de Railway, Python):
   - Registro de herramientas por departamento (consultas SQL seguras, web, cálculo).
   - Permisos por rol: el agente comercial solo ve lo suyo.
   - Registro de auditoría de cada acción, con deshacer.
   - Contador de gasto contra el tope mensual.
3. **Supervisor automático:** antes de enviar o ejecutar algo, un segundo modelo valida la acción contra las REGLAS DURAS.
   Si no pasa, se bloquea y se avisa por WhatsApp.
4. **Memoria que se actualiza sola:**
   - Los agentes leen la estructura de la base de datos en vivo (un campo o tabla nueva se conoce sin reprogramar).
   - Resumen nocturno por módulo en `conocimiento_modulos`.
   - Búsqueda semántica con pgvector (gratis en Supabase).
5. **Notificaciones: primero llamada, después WhatsApp** (actualizado 2026-09-19):
   - El gerente IA del área **llama** a Byron (o al admin responsable) con **Retell + Twilio**.
     Si no contesta, reintenta y luego envía **WhatsApp**.
   - **Solo temas de su nivel.** Lo operativo lo resuelven los subagentes. La matriz de escalamiento del organigrama IA
     define qué merece llamada, qué merece WhatsApp y qué solo va a la campana del CRM.
   - Cada llamada queda en el CRM: grabación, transcripción, resumen, **decisiones tomadas** y tareas derivadas.
     El agente ejecuta esas decisiones y envía por WhatsApp un resumen de confirmación.
   - Tabla `notificaciones` y campana en el CRM, por rol.
6. **Registro de reuniones con dirección** (nueva sección): bitácora de TODAS las interacciones con Byron o los admins:
   llamadas, chats con el Super Agente, WhatsApp y decisiones. Tiene buscador, filtros por gerente o área y seguimiento
   del cumplimiento de cada decisión. También alimenta la memoria del Super Agente.
7. **Estructura operativa IA (organigrama):**
   - Cargos: Gerente General IA (Super Agente) → gerentes de área → subagentes especialistas.
   - Cada cargo tiene responsabilidades, herramientas, límites de autoridad (montos y acciones) y matriz de escalamiento.
   - Se ve y se edita en el CRM.

### Rangos estrictos iniciales (ajustables)
| La IA hace sola | Siempre escala a humano |
|---|---|
| Primer mensaje a lead nuevo, seguimientos, envío de fichas, info de la ficha, agendar cita en horarios libres | Descuentos, precios fuera de la ficha, promesas legales o contractuales, reclamos |
| Mover etapas por señales claras (respondió, agendó, se envió cotización, sin respuesta en X días) | Marcar ganado o perdido con monto |
| Crear tareas y seguimientos, redactar descripciones e informes | Gastos o compras por encima del umbral (doble verificación) |
| Pausar anuncios con gasto anormal | Activar pauta o subir presupuesto > 20 % |

## 1b. Panel de Control (solo super admin, nueva sección en la barra lateral)
Pensado para que cualquier persona pueda administrar el sistema (y para Byron, con TDAH: visual, claro, sin rodeos).
- **Mapa del sistema:** diagramas interactivos de cómo funciona todo (servicios, flujos, datos), generados desde
  `docs/08-mapa-del-sistema/`.
- **Agentes y subagentes:** organigrama IA, prompts y skills editables (con historial de versiones y botón de restaurar),
  límites de autoridad y matriz de escalamiento.
- **Costos y gastos:** OpenAI, Higgsfield, Meta Ads, Retell, Twilio, WhatsApp, Railway y Vercel por día, mes, módulo y agente;
  tope y alertas.
- **Salud del sistema:** estado de n8n, del motor, de los crons y de los webhooks; errores; última ejecución de cada automatización.
- **Automatizaciones:** encender y apagar cada una, con sus rangos (montos, horarios, límites).
- **Integraciones:** Meta, WhatsApp (whitelist), Retell, Twilio, Higgsfield, OpenAI, con su estado y fecha de caducidad de tokens.
- **Auditoría:** quién hizo qué (humano o agente), con deshacer.

## 1c. Checklists
Checklists de proceso donde ayuden a cumplir: alta de propiedad (datos, fotos, segmentación, avalúo), cierre de venta,
inicio y entrega de obra, check-in y check-out de Airbnb, avalúo (requisitos por método) y publicación de campañas.
Se marcan solos cuando el sistema detecta el paso cumplido y los agentes persiguen los pendientes.

## 1d. Documentos
Todo lo que genera reportes, informes, avalúos o datos se **exporta en varios formatos** (PDF, Excel/CSV, Word; imágenes
donde aplique) y lleva **firma electrónica** donde el sistema pueda hacerlo.

## 2. Interfaz agéntica
- **Barra "Pregúntale a tu gerente IA"** siempre visible, en todas las pantallas y para todos los roles. Conoce la pantalla
  y el registro que se está mirando.
- **Super Agente** (nueva sección en la barra lateral): chat tipo ChatGPT o Claude con historial y acceso a TODA la data.
- **Gerentes** por departamento: Ventas, Seguimientos, Marketing, Publicidad iA, Obras, Airbnb, Mercado y Reportes (analista).
- Botón **"Escribir con IA"** en descripciones de propiedades, productos y servicios.

## 3. CRM vivo (automatización)
- **Lead entra:** califica (temperatura, presupuesto, interés) → asigna → primer mensaje → secuencia.
- **Pipeline:** rota solo con señales reales, en tiempo real.
- **Seguimientos:** siguiente mejor acción, con el mensaje ya escrito, y envío automático dentro de los rangos.
- **Retroalimentación:** qué mensajes o anuncios convierten → las skills y los planes se ajustan.

## 4. Noticias inmobiliarias (nueva sección)
- **Cada mañana a las 06:00:** búsqueda web y fuentes de Ecuador → noticias resumidas, categorizadas (mercado, crédito/BIESS,
  construcción, turismo/Airbnb, normativa) y puntuadas por relevancia, en la tabla `noticias`.
- **Conectada con el resto:**
  - Fuente del Director (Plan del Mes).
  - Nuevo origen de contenido "noticia" (post o reel de Byron comentándola).
  - Contexto para los gerentes y el Super Agente.
  - Alimenta el Index.

## 5. Inteligencia de mercado (nueva sección con 4 herramientas)
**Cada herramienta trae su propia IA:** chat de ayuda, búsqueda (web y CRM), autocompletado de datos, explicación de
resultados y guía paso a paso. El usuario nunca debe quedarse trabado.

1. **Estudio de mercado:** zona o segmento → oferta, demanda, precios, tendencias, competencia y fuentes.
2. **ACM (análisis comparativo de mercado):** comparables homologados (área, ubicación, estado, antigüedad) → rango de precio sugerido.
3. **Avalúo (prioridad, máximo rigor):**
   - **Se elige el método o los métodos**. Cada uno muestra: explicación, **casos de uso**, **requisitos y datos que
     necesita**, y en qué entidades o usos es aceptado. Métodos: comparativo o de mercado; costo o
     reposición (con depreciación); renta o capitalización; residual o de desarrollo. Se pueden combinar y ponderar.
   - **Formulario guiado:** la IA precarga los datos de la ficha y pide lo que falta. No se emite si faltan datos críticos.
   - **Automático al crear una propiedad:** se genera el avalúo apenas la ficha tiene los datos mínimos.
   - **Blindaje contra errores:**
     - Cálculos determinísticos (fórmulas, no IA) y una segunda verificación por IA.
     - Un mínimo de comparables válidos por método; si no se alcanza, no se emite.
     - Nivel de confianza e indicación de qué datos faltan.
     - Historial de versiones y firma de Byron (ver la decisión pendiente P5).
   - **Marco legal de Ecuador (Fase 0, investigación con fuentes oficiales antes de programar):**
     - Diferencia entre la opinión de valor de un corredor y el avalúo de un perito valuador calificado
       (entidades financieras y Superintendencias).
     - Ley de Corredores de Bienes Raíces, honorarios y aranceles.
     - Avalúo catastral municipal (Quito y cantones) y metodologías aceptadas por la banca y el mercado (incluidas las NIIF).
     - Cada informe dirá **qué tipo de documento es y para qué sirve**. Si el uso exige perito calificado, el sistema
       prepara el expediente para el perito y lo indica.
4. **Index 321:** precio por m² por sector y su tendencia, actualizado cada semana. También sirve como contenido.

**Fuentes de datos:** fichas del CRM, API oficial de Mercado Libre Inmuebles (gratis), búsqueda web, noticias y datos públicos (BCE, INEC).

**Competencia en todos los módulos:** inmobiliaria (ya existe en el Director), Airbnb, cargotectura, anuncios (Biblioteca de anuncios de Meta).

## 5b. Prospección con IA (nueva sección)
- **Objetivo:** un flujo infinito de prospectos calificados.
  - Compradores e inversionistas.
  - Dueños que venden por su cuenta: captación de propiedades.
  - Empresas y proyectos para cargotectura.
- **Base existente:** n8n "Prospector Masivo v2" (`AXvBxp20t3RoaW4o`), "Prospector emprendimientum" (`zo2d0zkY6DKqWKdE`)
  y el HTML prospectador de Byron (se repotencia).
- **Perfil comprador desde una propiedad captada:** analiza la ficha (p. ej., edificio de $2,7 M con 35 parqueaderos,
  comisión del 5 %, propietario Firmesa) → define los perfiles de comprador probables (fondos, constructoras, empresas
  que necesitan sede, inversionistas institucionales, etc.) → busca y califica prospectos que encajan → ejecuta la
  secuencia de contacto. Sirve para resolver "no sé a quién venderle esto".
- **Herramientas:**
  - Búsqueda en lenguaje natural ("dueños que venden casas en Cumbayá").
  - Enriquecimiento de datos y puntaje de calidad.
  - Deduplicación contra los leads del CRM.
  - Secuencias de contacto automáticas, supervisadas y dentro de los rangos.
  - Paso a pipeline cuando el prospecto responde.
- **Marco legal:** Ley Orgánica de Protección de Datos Personales de Ecuador (LOPDP): registrar el origen del dato y la
  base legal, ofrecer darse de baja y no contactar a quien lo pidió. Se revisa en la Fase 0 junto con el avalúo.

## 6. Obras pro (primero una auditoría del módulo actual)
| Dolor | Solución |
|---|---|
| Cronograma | Tareas con dependencias, ruta crítica, alertas de retraso, plan de acción semanal generado por IA |
| Cronograma de desembolsos | Hitos de pago del cliente atados al avance, alertas de cobro, flujo de caja proyectado |
| Mejores precios / presupuestos | APU con la base de precios + buscador web de precios de proveedores de Ecuador + comparador de cotizaciones |
| Control de gastos | Foto de la factura → la IA extrae proveedor, monto y rubro → presupuesto frente a lo real |
| Avance | Bitácora diaria con fotos, % por rubro, curva S |
| Compras | Requisición desde el cálculo de materiales → orden de compra → recepción |
| Informes al cliente | Informe semanal automático en el enlace público de la obra (ya existe `obra-publica`) |
| Cálculo de materiales | En lenguaje natural ("losa de 80 m² de 20 cm") con fórmula determinística + verificación IA |
| Decisiones en obra | Gerente de Obra IA con toda la data de la obra |
| **Doble verificación** | Gastos y compras sobre el umbral con segunda aprobación; conciliación orden de compra ↔ factura ↔ recepción; cálculo por dos métodos |
| Nómina | Trabajadores, asistencia diaria, jornales, extras, pagos semanales o quincenales, aportes IESS según el tipo de contrato |

## 7. Admin Airbnb IA
- Ocupación, ingresos y ADR.
- Sugerencia de precios por temporada y eventos (usa las noticias).
- Respuestas a huéspedes dentro de los rangos, con supervisor.
- Informes para propietarios, limpieza y tareas.
- **Análisis de la competencia** (ver la decisión pendiente P2).

## 8. Fases propuestas
| # | Fase | Incluye |
|---|---|---|
| **S** | **Saneamiento (antes que todo)** | P0 de seguridad y P1 de funciones rotas del mapa del sistema (`08-mapa-del-sistema/00-LEEME.md`): RLS, rutas sin auth, secretos expuestos, bot viejo, 11 pestañas de Obras y Airbnb, publicador, citas a −5 h, seguimientos a cerrados y de madrugada, catálogo público |
| F0 | Investigación legal y técnica | Marco ecuatoriano de avalúos, corretaje y LOPDP; revisión de Retell, Twilio, n8n y el HTML prospectador |
| F1 | Cimientos | Portar de laundry-vip: whitelist de WhatsApp con niveles + agente interno + resumen diario + freno contra respuestas inventadas + límites de costo. Eventos, organigrama IA, motor de agentes + supervisor, llamada → WhatsApp, registro de reuniones, memoria, tope de gasto, "Publicidad iA" |
| F2 | Interfaz agéntica | Barra de gerente IA en todas las pantallas + Super Agente |
| F3 | CRM vivo | Leads, pipeline y seguimientos automáticos con envío supervisado |
| F4 | Noticias inmobiliarias | Sección diaria + conexión con Director, contenido y agentes |
| F5 | Inteligencia de mercado | **Avalúo primero** (automático al crear propiedad), luego ACM, Estudio de mercado, Index + competencia |
| F5b | Prospección con IA | Repotenciar los prospectores y el HTML + secuencias supervisadas + LOPDP |
| F6 | Obras pro | Auditoría → dashboard pro → herramientas IA → doble verificación → nómina |
| F7 | Admin Airbnb IA | Dashboard, precios, huéspedes, competencia |
| F8 | Reportes con analista IA + "Escribir con IA" | Resto de pantallas |

## 9. Costo mensual estimado (a validar en F1 con el contador de gasto)
| Concepto | Estimado |
|---|---|
| Infraestructura (Supabase, Railway, Vercel actuales) | $0 adicional |
| Gerentes IA (minichat, gpt-4.1-mini) | ~$3 |
| Super Agente (gpt-4.1) | ~$12 |
| Automatizaciones y supervisor | ~$2–4 |
| Noticias diarias | ~$2–3 |
| Inteligencia de mercado (búsquedas web) | ~$3–5 |
| WhatsApp a Byron (plantillas de Meta, agrupadas) | ~$1–3 (centavos por mensaje, por confirmar) |
| Llamadas Retell + Twilio (solo lo de tu nivel, ~20 llamadas de 2 min) | ~$6–12 (por minuto; se mide en F1) |
| Avalúos, ACM y prospección (IA + búsquedas) | ~$5–10 según volumen |
| **Total** | **~$35–50/mes**: supera el tope de $20 (ver la decisión pendiente P1) |

## 10. Decisiones de Byron (2026-09-19)
- Tope de IA: **sube** (~$50/mes, alerta al 80 %).
- Competencia en Airbnb: **costo cero y automático**; un subagente hace el estudio cada ~2 días, sin que Byron suba nada
  (búsqueda web pública; sin leer Airbnb de forma automatizada contra sus términos).
- Nómina de obra: **mixta** (no todo está bajo contrato).
- Informes y avalúos: **firma electrónica** donde el sistema pueda, y **exportación en varios formatos** siempre.
- HTML prospectador: no se encuentra; se avanza con los workflows de n8n.
- Twilio y Retell: YA existen en el sistema (Retell está integrado en el CRM, `src/app/api/retell/*`). Se documentan en el
  mapa del sistema; Twilio se revisa desde la terminal y el código.

## 10b. Decisiones pendientes (históricas)
- **P1:** subir el tope a $30, o arrancar con $20 y encender por prioridad.
- **P2:** competencia en Airbnb. Leer Airbnb automáticamente va contra sus términos y lo bloquean. Opciones:
  (a) registrar anuncios competidores y tomar fotos de precio con ayuda de IA y búsqueda web ($0);
  (b) API de datos de alquiler corto (AirDNA o PriceLabs, de pago).
- **P3:** nómina de obra: ¿jornaleros por día, relación de dependencia (IESS) o ambos?
- **P5:** avalúo: se genera solo, pero ¿el informe que va al cliente sale con tu firma de un clic, o sale automático?
  Por ser responsabilidad legal, la recomendación es firma de un clic.
- **P6:** ruta del HTML prospectador y datos de Retell (agente o número) y de Twilio (número de salida).
- **P4:** número que envía los WhatsApp: el WhatsApp Business de la empresa (593963970078) por la API oficial. Se verifica en F1.
