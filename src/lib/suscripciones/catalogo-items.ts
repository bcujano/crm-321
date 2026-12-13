// CATÁLOGO DE ÍTEMS DEL SISTEMA: cada herramienta, gerente y utilidad con qué hace, para qué sirve, su valor y el nivel de suscripción en que se ofrece.
// Es la fuente de «Todo lo que incluye cada plan» en la landing y del panel de asignación de Byron (2026-12-12). `rec` = la recomendación de nivel;
// `actual` = cómo está hoy en el código (para ver qué cambia al asignar). Nada de cifras inventadas: los precios sueltos son los de la base (extras_saas) o propuestas marcadas.
export type Nivel = 'FREE' | 'BASICO' | 'PRO' | 'LEYENDA' | 'EMPRESAS' | 'NINGUNO'
export const NIVELES: { id: Nivel; nombre: string }[] = [
  { id: 'FREE', nombre: 'Free (demo)' }, { id: 'BASICO', nombre: 'Básico' }, { id: 'PRO', nombre: 'Pro' }, { id: 'LEYENDA', nombre: 'Leyenda' }, { id: 'EMPRESAS', nombre: 'Empresas' }, { id: 'NINGUNO', nombre: 'No se ofrece' },
]
export interface Item {
  id: string; area: string; nombre: string; que: string; para: string
  /** Valor para el sistema y la operación del usuario: 1 (útil) a 5 (imprescindible). */
  valor: 1 | 2 | 3 | 4 | 5
  rec: Nivel; actual: Nivel
  /** Precio mensual si se vende suelta a Básico/Pro (USD). Con `propuesto` es una propuesta mía, aún no está en la base. */
  extra?: number; propuesto?: boolean
  /** Costo único de instalación (USD) si lo hay. */
  instalacion?: number
  nota?: string
  /** Todavía no se puede usar en el nivel recomendado (hay que construirlo): en la landing sale como «Próximamente». */
  pronto?: boolean
}
type F = [string, string, string, string, string, 1 | 2 | 3 | 4 | 5, Nivel, Nivel, number?, string?, boolean?, number?]
const a = (f: F): Item => ({ id: f[0], area: f[1], nombre: f[2], que: f[3], para: f[4], valor: f[5], rec: f[6], actual: f[7], ...(f[8] ? { extra: f[8] } : {}), ...(f[9] ? { nota: f[9] } : {}), ...(f[10] ? { propuesto: true } : {}), ...(f[11] ? { instalacion: f[11] } : {}) })

const V = 'Ventas y seguimiento', G = 'Gerentes y agentes de IA', M = 'Mercado y valoración', O = 'Operación y propiedades', Q = 'Municipio de Quito', K = 'Marketing con IA', E = 'Fábricas de contenido', C = 'Academy y cursos', D = 'Gestión y dirección', P = 'Plataforma'

const PRONTO = new Set(['f_reels', 'f_carruseles', 'f_higgsfield', 'f_calendario', 'wa_propio'])
export const ITEMS: Item[] = ([
  // ── Ventas y seguimiento
  ['hoy', V, 'Tablero «Hoy»', 'Una pantalla con las citas, los seguimientos y los leads fríos del día, en orden de prioridad.', 'Empezar el día sabiendo qué mover, sin abrir diez pestañas.', 5, 'FREE', 'FREE'],
  ['pipeline', V, 'Embudo de ventas', 'Cada lead en su etapa real: nuevo, calificado, visita, cotización, negociación y cierre.', 'Ver dónde se atasca cada venta y cuánto dinero hay en juego.', 5, 'FREE', 'FREE'],
  ['leads', V, 'Leads y fichas de cliente', 'Tus contactos con historial, notas, origen y temperatura (frío, tibio, caliente).', 'Que ningún cliente viva repartido entre chats, Excel y la memoria de cada asesor.', 5, 'FREE', 'FREE', undefined, 'En Free con tope de 5 leads.'],
  ['agenda', V, 'Agenda de citas y visitas', 'Citas y visitas con recordatorios.', 'Llegar preparado y no perder una visita por olvido.', 4, 'FREE', 'FREE'],
  ['seguimientos', V, 'Seguimientos automáticos', 'Recordatorios de seguimiento por etapa para que ningún lead se enfríe; los mensajes automáticos por WhatsApp los hace el iAgente de WhatsApp (Leyenda).', 'Convertir más leads sin depender de que alguien se acuerde.', 5, 'BASICO', 'BASICO'],
  ['cotizaciones', V, 'Cotizaciones y cobros', 'Genera cotizaciones y enlaces de cobro por cliente.', 'Pasar de «me interesa» a «pagué» sin salir del sistema.', 4, 'BASICO', 'BASICO'],
  ['aliados', V, 'Aliados y referidos', 'Quién te trae clientes, a quiénes trajo y la comisión de cada uno.', 'Pagar comisiones justas y saber qué aliados valen la pena.', 3, 'BASICO', 'BASICO'],
  ['reportes', V, 'Reportes de ventas', 'Conversión, origen de los leads, ventas por mes y por asesor.', 'Decidir con números qué canal y qué asesor rinden.', 4, 'BASICO', 'BASICO'],
  ['documentos', V, 'Documentos con IA', 'Plantillas del negocio y redacción con IA, con descarga en Word, PDF o texto.', 'Dejar de redactar contratos, cartas y propuestas desde cero.', 3, 'BASICO', 'BASICO'],
  ['exportar', V, 'Exportar todos tus datos', 'Descarga tus leads, propiedades y registros cuando quieras.', 'Que tus datos sean tuyos: te los llevas si te vas.', 3, 'FREE', 'FREE'],
  ['equipo', P, 'Usuarios del equipo', 'Free: 1; Básico: 2; Pro: 10; Leyenda: 25; Empresas: sin tope.', 'Que tu equipo trabaje dentro del mismo sistema, cada uno con su rol.', 4, 'BASICO', 'BASICO', undefined, 'Los topes son por plan; no es una herramienta suelta.'],
  ['apis_ia', P, 'Tus propias APIs de IA', 'Conectas tu OpenAI, Anthropic, Google, ElevenLabs u otras y la IA del sistema trabaja con ellas.', 'Pagar solo lo que uses, directo al proveedor, sin recargo nuestro.', 5, 'FREE', 'FREE'],
  // ── Gerentes y agentes de IA
  ['g_ventas', G, 'Gerente de Ventas', 'Dice a qué leads llamar, qué mover de etapa y qué oportunidad se enfría.', 'Reemplaza al coordinador comercial que revisa el embudo todos los días.', 5, 'BASICO', 'BASICO'],
  ['g_seguimiento', G, 'Gerente de Seguimiento', 'Cuida que ningún lead quede sin respuesta ni ninguna cita sin preparar.', 'Reemplaza al asistente que persigue clientes.', 5, 'BASICO', 'BASICO'],
  ['g_inventario', G, 'Gerente de Inventario', 'Sabe qué propiedades tienes, qué ofrecer a cada perfil y qué ficha está incompleta.', 'Ofrecer lo correcto al cliente correcto, sin buscar en listas.', 4, 'PRO', 'PRO'],
  ['g_obras', G, 'Gerente de Obras', 'Vigila atrasos, desviaciones de presupuesto y el siguiente paso de cada obra.', 'Enterarte de un problema de obra antes de que cueste dinero.', 4, 'PRO', 'PRO'],
  ['g_airbnb', G, 'Gerente de Administración Airbnb', 'Reservas, tareas de limpieza y lo que hay que informar al propietario.', 'Administrar alquileres temporales sin hojas de cálculo.', 4, 'PRO', 'PRO'],
  ['g_analista', G, 'Analista de Negocio', 'Convierte tus cifras en decisiones concretas para la semana.', 'Tener un analista de datos sin contratarlo.', 4, 'PRO', 'PRO'],
  ['g_super', G, 'Super Agente (gerente general)', 'Ve toda tu empresa, prioriza lo que más dinero mueve y dirige a los demás gerentes.', 'Una sola conversación para saber cómo va todo y qué hacer primero.', 5, 'LEYENDA', 'LEYENDA'],
  ['g_marketing', G, 'Gerente de Marketing', 'Plan del mes, piezas por aprobar y cómo vas frente a la competencia.', 'Tener dirección de marketing sin pagar una agencia.', 4, 'LEYENDA', 'LEYENDA'],
  ['g_publicidad', G, 'Gerente de Publicidad', 'Dice qué campaña escalar, pausar o renovar según el costo por lead real, con tu propia cuenta de Meta.', 'Dejar de pagar anuncios a ciegas.', 5, 'LEYENDA', 'LEYENDA'],
  ['reporte_wa', G, 'Reportes de tus gerentes por WhatsApp', 'Tus gerentes de IA te escriben por WhatsApp con el resumen en segundos y recibes órdenes por el mismo chat.', 'Dirigir tu inmobiliaria desde el celular, sin abrir el sistema.', 5, 'LEYENDA', 'LEYENDA', undefined, 'Viene con el iAgente de WhatsApp.'],
  ['agente_wa', G, 'iAgente de WhatsApp con bandeja de conversaciones', 'Contesta, califica y da seguimiento a tus leads por WhatsApp las 24 horas; cuando quieras, tu equipo toma el chat desde una bandeja de conversaciones.', 'Que nadie espere respuesta, ni de noche ni en fin de semana.', 5, 'LEYENDA', 'LEYENDA', undefined, 'Incluido en Leyenda y Empresas. Lo instalamos nosotros en 2 a 3 días con tu número, sobre nuestra Meta y nuestras herramientas de automatización. Free, Básico y Pro no lo tienen.'],
  ['wa_propio', G, 'WhatsApp con tu propia Meta (autoservicio)', 'Conectas tu propia Meta y tus APIs en el sistema y el iAgente de WhatsApp funciona solo, sin que nadie lo instale.', 'Tener tu WhatsApp independiente de nuestra Meta.', 4, 'LEYENDA', 'NINGUNO', undefined, 'Falta mucho: recepción por empresa, cerebro nativo, plantillas y asistente de instalación.'],
  ['agente_redes', G, 'Agente de redes (reemplaza ManyChat)', 'Responde comentarios y mensajes de Instagram y Facebook con la voz de tu marca y pasa los interesados a tu equipo.', 'Atender tus redes sin community manager ni suscripciones aparte.', 5, 'EMPRESAS', 'EMPRESAS', 35, 'Incluido en Empresas; Leyenda lo compra como adicional ($35/mes, sql 132). Free, Básico y Pro no lo tienen. Lo instalamos a mano con tu Meta.'],
  ['llamadas_ia', G, 'Llamadas con IA, entrantes y salientes', 'Un agente de voz llama y contesta llamadas con el guion de tu negocio.', 'Calificar y agendar por teléfono sin un call center.', 5, 'EMPRESAS', 'EMPRESAS'],
  ['prospeccion', G, 'Prospección', 'Busca a quién venderle: perfiles, empresas y propietarios, con teléfonos y origen.', 'Dejar de esperar a que te escriban.', 4, 'LEYENDA', 'LEYENDA', undefined, 'Hoy usa créditos de la plataforma: confirmar que corre con tus APIs antes de ofrecerla.'],
  // ── Mercado y valoración
  ['acm', M, 'Estudio de mercado (ACM)', 'Análisis comparativo de mercado con comparables, fuentes y fechas.', 'Sustentar el precio frente al cliente, en lugar de «a ojo».', 5, 'PRO', 'PRO', 5],
  ['avaluos', M, 'Avalúos', 'Avalúos con fotos leídas por IA, comparables y sustento.', 'Entregar un avalúo defendible en horas.', 5, 'PRO', 'PRO', 12],
  ['index', M, 'Index de mercado', 'Series de datos del mercado (tasas, inflación, precios), cada una con su fuente y fecha.', 'Hablar con datos reales del mercado.', 3, 'PRO', 'PRO', 5],
  ['cruce', M, 'Cruce de datos', 'Cruza el mercado con tus propios datos para ver dónde está la oportunidad.', 'Encontrar el nicho donde conviene captar o invertir.', 4, 'PRO', 'PRO', 8],
  ['simulador', M, 'Simulador de proyectos', 'Simula la rentabilidad de un proyecto con escenarios.', 'Saber si un proyecto cierra antes de comprometer dinero.', 4, 'PRO', 'PRO', 8],
  ['inversion', M, 'Evaluación de inversión', 'Retorno, plazos y escenarios de una inversión inmobiliaria.', 'Convencer a un inversionista con números claros.', 4, 'PRO', 'PRO', 8],
  ['noticias', M, 'Noticias del sector', 'Las noticias que importan a tu negocio, resumidas y ordenadas por relevancia.', 'Estar informado sin leer diez portales.', 2, 'PRO', 'PRO', 3],
  // ── Operación y propiedades
  ['propiedades', O, 'Inventario de propiedades', 'Fichas con fotos, precio, estado y ubicación de todo lo que vendes.', 'Tener tu inventario ordenado y listo para ofrecer.', 5, 'PRO', 'PRO', 6],
  ['catalogo', O, 'Catálogo de productos y servicios', 'Tus productos y servicios con precios en un solo lugar.', 'Una sola fuente de precios para cotizar y vender.', 4, 'PRO', 'PRO', 4],
  ['precios', O, 'Lista de precios', 'Todo lo que se vende, del más barato al más caro, con dónde se edita cada precio.', 'Revisar de un vistazo que lo publicado cuadre con lo cobrado.', 2, 'PRO', 'NINGUNO', undefined, 'Hoy está cerrada a clientes; hay que decidir si se abre.'],
  ['airbnb', O, 'Administración de Airbnb', 'Propiedades que administras: reservas, ingresos, gastos y tareas.', 'Cobrar tu comisión con cuentas claras para el propietario.', 5, 'PRO', 'PRO', 15],
  ['obras', O, 'Obras', 'Cada obra con cronograma, avance, presupuesto y pagos.', 'Controlar costos y plazos sin papel ni WhatsApp.', 5, 'PRO', 'PRO', 15],
  // ── Municipio de Quito
  ['m_predio', Q, 'Consulta de predio', '«¿Qué puedo hacer en este lote?», con datos abiertos del Municipio de Quito.', 'Responder a un cliente en minutos y con fuente oficial.', 5, 'LEYENDA', 'LEYENDA', 15, 'Hoy también se vende suelta a Básico/Pro desde $15.'],
  ['m_lotes', Q, 'Oportunidades de lotes', 'Buscador sobre el catastro municipal: captación para corredores y desarrolladores.', 'Encontrar lotes antes que tu competencia.', 5, 'LEYENDA', 'LEYENDA', 25],
  ['m_suelo', Q, 'Valor del suelo', 'Mapa de valores del suelo de Quito con la variación oficial entre bienios.', 'Justificar el precio de un terreno con datos oficiales.', 4, 'LEYENDA', 'LEYENDA', 10],
  ['m_factibilidad', Q, 'Factibilidad de proyecto', 'Qué permite construir un lote y con cuánto margen aguanta un proyecto.', 'Decidir si comprar un lote antes de gastar en estudios.', 5, 'LEYENDA', 'LEYENDA', 35],
  ['m_certificados', Q, 'Lectura de certificados con IA', 'Lee certificados del Registro de la Propiedad y de la Superintendencia y los resume.', 'Saber en un minuto si un predio tiene gravámenes.', 4, 'LEYENDA', 'LEYENDA', undefined, 'Usa tu API de IA.'],
  // ── Marketing con IA
  ['adn', K, 'ADN de Marca', 'Cuentas una vez quién eres, qué vendes, a quién y cómo hablas; todo el marketing lo usa.', 'Que la IA escriba con tu voz y tus datos, sin repetir nada.', 5, 'LEYENDA', 'LEYENDA'],
  ['meta_propia', K, 'Conexión con tu propia cuenta de Meta', 'Conectas tu cuenta publicitaria, página, Instagram y píxel; nada pasa por cuentas ajenas.', 'Anunciar y medir con tu cuenta, tus datos y tu saldo.', 5, 'LEYENDA', 'LEYENDA'],
  ['publicidad', K, 'Publicidad en Meta dentro del CRM', 'Crea campañas con IA, mide costo por lead y apaga lo que no rinde.', 'Convertir anuncios en leads medibles.', 5, 'LEYENDA', 'LEYENDA'],
  ['vectorial', K, 'Diseño vectorial', 'Piezas de anuncio editables salidas de tus propiedades y productos.', 'Tener diseños listos sin diseñador ni Canva.', 4, 'LEYENDA', 'LEYENDA'],
  ['landings', K, 'Landings de venta', 'Páginas de venta armadas con IA desde tu catálogo, con textos y estilo.', 'Captar leads con una página por producto o propiedad.', 5, 'LEYENDA', 'LEYENDA'],
  ['resultados', K, 'Resultados de marketing', 'Qué funciona y qué no: pauta, orgánico, leads por canal y audiencia.', 'Decidir dónde poner el presupuesto con datos.', 4, 'LEYENDA', 'LEYENDA'],
  ['sitio_web', K, 'Sitio web editable', 'Edita el sitio de tu empresa y sus landings desde el sistema.', 'Mantener tu web al día sin programador.', 3, 'LEYENDA', 'LEYENDA', undefined, 'Hoy usa el sitio de la plataforma; falta separar por empresa.'],
  // ── Fábricas en tu PC (Empresas)
  ['f_reels', E, 'Fábrica de reels (guion, voz y edición)', 'Produce reels completos con guion, voz y motion graphics, sin que toques nada.', 'Publicar todos los días a costo casi cero.', 5, 'LEYENDA', 'EMPRESAS', undefined, 'En Leyenda correría en la nube con tus APIs (falta que el motor reciba tus APIs por trabajo); en Empresas corre en tu PC a costo casi cero.'],
  ['f_carruseles', E, 'Fábrica de carruseles', 'Carruseles pensados para guardarse y compartirse, con tu marca.', 'Contenido que educa y vende, sin diseñador.', 5, 'LEYENDA', 'EMPRESAS', undefined, 'En Leyenda correría en la nube con tus APIs (pendiente del motor); en Empresas, en tu PC.'],
  ['f_higgsfield', E, 'Imágenes de estudio con Higgsfield', 'Imágenes de IA de nivel estudio dentro de la fábrica.', 'Anuncios y piezas con aspecto profesional.', 4, 'LEYENDA', 'EMPRESAS', undefined, 'Higgsfield funciona con la sesión de TU cuenta de Higgsfield, no con una API; en la nube usaría tus APIs de imagen (OpenAI o Google).'],
  ['f_calendario', E, 'Calendario automático de contenido', 'Llena 7 días de contenido por cuenta y estilo, y tú solo apruebas.', 'Constancia en redes sin pensar qué publicar.', 5, 'LEYENDA', 'EMPRESAS', undefined, 'Igual que las fábricas: nube con tus APIs en Leyenda (pendiente) y tu PC en Empresas.'],
  ['f_clipping', E, 'Clipping', 'Pegas un video largo y entrega los mejores clips con subtítulos.', 'Sacar 10 piezas de una sola entrevista.', 4, 'EMPRESAS', 'EMPRESAS'],
  ['f_yapping', E, 'Yapping', 'Puntos para decir, teleprompter en el celular y edición para hablar a cámara.', 'Grabar sin perderte ni editar horas.', 3, 'EMPRESAS', 'EMPRESAS'],
  ['f_radar', E, 'Radar de referentes', 'Mira qué publican los mejores de tu sector y qué les funciona.', 'No empezar de cero cada semana.', 4, 'EMPRESAS', 'EMPRESAS'],
  ['f_viralidad', E, 'Medidor de viralidad', 'Pegas un reel o post y dice qué tan viral puede ser y qué cambiar.', 'Corregir una pieza antes de publicarla.', 4, 'EMPRESAS', 'EMPRESAS'],
  ['f_estudio', E, 'Estado del estudio y plan de IA', 'Estado de tu estudio local y el uso de tu plan de IA.', 'Saber cuánto te queda y cuándo se renueva.', 2, 'EMPRESAS', 'EMPRESAS'],
  ['f_lineas', E, 'Líneas y ofertas', 'Matriz de líneas de negocio, ofertas, palabra única y mezcla de intenciones con la que trabaja la fábrica.', 'Que la fábrica produzca para lo que de verdad vendes.', 4, 'EMPRESAS', 'LEYENDA', undefined, 'Hoy vive dentro de ADN de Marca (Leyenda). Se puede dejar solo la ficha en Leyenda.'],
  // ── Academy y cursos
  ['ac_cursos', C, 'Academy: cursos y materiales', 'Tu propia academia: cursos, materiales, personas, pipeline de alumnos y economía.', 'Vender capacitación y formar a tu equipo desde el mismo sistema.', 5, 'EMPRESAS', 'EMPRESAS'],
  ['ac_ebooks', C, 'Fábrica de cursos, ebooks y PDF por nivel', 'Crea ebooks y cursos por nivel (básico, intermedio, avanzado) con IA.', 'Generar un producto digital en horas.', 5, 'EMPRESAS', 'EMPRESAS'],
  ['ac_wa', C, 'WhatsApp de Academy', 'Línea de WhatsApp propia para alumnos, con su agente.', 'Vender y dar soporte a alumnos sin mezclarlos con ventas.', 4, 'EMPRESAS', 'EMPRESAS'],
  // ── Gestión y dirección
  ['panel', D, 'Panel de control', 'Todo el sistema en una pantalla: ventas, marketing, obras, voz, IA, automatizaciones y salud.', 'Ver cómo va la empresa de un vistazo.', 5, 'LEYENDA', 'NINGUNO', undefined, 'Hoy está cerrado a clientes; hay que decidir si se abre.'],
  ['decisiones', D, 'Decisiones', 'Lo que te toca decidir o hacer, juntado desde todas las áreas, con tu recomendación.', 'Decidir en un lugar, no en veinte conversaciones.', 4, 'LEYENDA', 'NINGUNO', undefined, 'Hoy es de la plataforma; habría que adaptarlo por empresa.'],
  ['soporte', P, 'Soporte y actualizaciones', 'Ayuda en línea y WhatsApp; actualizaciones automáticas. Empresas: por contrato con tiempos de respuesta.', 'Que el sistema siga funcionando sin que lo mantengas.', 4, 'BASICO', 'BASICO'],
  ['personalizacion', P, 'Una semana de ajustes y personalización', 'Una semana de ajustes a tu medida al contratar Leyenda.', 'Arrancar con el sistema acomodado a tu forma de trabajar.', 4, 'LEYENDA', 'LEYENDA'],
  ['marca_propia', P, 'Tu marca, tu dominio y tu base aparte', 'Instalación propia: tu logo, tu dominio y tus datos separados de todos.', 'Un sistema que parece tuyo y que solo tú ves.', 5, 'EMPRESAS', 'EMPRESAS'],
  ['integraciones', P, 'Integraciones a la medida', 'Conexión con tu web, portales inmobiliarios o ERP.', 'Que el sistema hable con lo que ya usas.', 4, 'EMPRESAS', 'EMPRESAS'],
] as F[]).map(a).map((i) => (PRONTO.has(i.id) ? { ...i, pronto: true } : i))

export const ORDEN_NIVEL: Nivel[] = ['FREE', 'BASICO', 'PRO', 'LEYENDA', 'EMPRESAS']
/** Lo que incluye un nivel (acumulativo: cada plan trae lo del anterior). */
export function incluidoEn(nivel: Nivel, asignar: (i: Item) => Nivel = (i) => i.rec): Item[] {
  const hasta = ORDEN_NIVEL.indexOf(nivel)
  return ITEMS.filter((i) => { const n = asignar(i); const k = ORDEN_NIVEL.indexOf(n); return k >= 0 && k <= hasta })
}
export const AREAS = [...new Set(ITEMS.map((i) => i.area))]
