import { EMPRESA } from '@/lib/empresa'
// Biblioteca de plantillas de WhatsApp de 321 INMO (seguimiento de ventas). Escritas desde cero (2026-10-10), todas con el prefijo `crm321_`.
// Principios de persuasión que se aplican (psicología de ventas y neuromarketing), SIEMPRE con hechos verdaderos:
//  · Gancho en el encabezado (interrupción de patrón) y una sola pregunta/acción por mensaje (menos carga mental = más respuesta).
//  · Pregunta orientada al «no» y etiquetado emocional (Voss): «¿sería una mala idea…?» baja la defensa y da una salida digna.
//  · Compromiso gradual (Cialdini): un botón de respuesta es un micro-sí; abre la conversación y WhatsApp permite escribir libremente.
//  · Aversión a la pérdida (Kahneman) con hechos reales: esperar no es neutro, el proyecto no avanza y los valores cambian.
//  · Reciprocidad: se ofrece algo útil (guía, caso real con fotos, revisión de la propuesta) antes de pedir nada.
//  · Autoridad sin exagerar: quien construye aconseja qué comparar. Prueba social solo con casos documentados, nunca cifras inventadas.
//  · Autonomía (reducción de reactancia): «sin presión», salida clara. También cumple las reglas de Meta y cuida la calidad del número.
// NO se usa: urgencia falsa, escasez inventada, testimonios o cifras que no existan, promesas de resultados, ni presión que haga sentir mal.
// Variables: {{1}} = primer nombre · {{2}} = el proyecto en una frase natural («tu cabaña con contenedores»; si no se sabe, «tu proyecto»).

export interface PlantillaCopy {
  nombre: string                 // crm321_<etapa>_<paso>_<ángulo>: minúsculas y guion bajo (regla de Meta)
  etapa: 'reactivacion' | 'post_contacto' | 'post_cotizacion' | 'post_videollamada' | 'post_nuevo' | 'nuevo_turistico' | 'nuevo_aporte' | 'nuevo_venta' | 'post_calificado' | 'post_negociacion' | 'nutricion' | 'retirada' | 'general'
  paso?: number                  // paso de la secuencia donde se usa (por día de la secuencia)
  dia?: number
  categoria: 'MARKETING' | 'UTILITY'
  objetivo: string
  principio: string              // qué principio de persuasión usa, para entenderlo y mejorarlo con datos
  encabezado: string             // sin variables (evita problemas de formato)
  cuerpo: string                 // con {{1}} y {{2}}; nunca empieza ni termina con variable (regla de Meta)
  botones: string[]              // respuestas rápidas (máx. 3, 25 caracteres): cada toque se mide
  ejemplo: [string, string]      // valores de muestra que pide Meta para {{1}} y {{2}}
}

const PIE = EMPRESA.nombre
export const PIE_PLANTILLAS = PIE

export const PLANTILLAS_INMO: PlantillaCopy[] = [
  // ───────── Reactivación (hablaron y se enfrió): tres ángulos distintos, se reparten al azar y se mide cuál responde más
  {
    nombre: 'crm321_reactiva_proyecto_pendiente', etapa: 'reactivacion', paso: 1, categoria: 'MARKETING',
    objetivo: 'Reabrir la conversación con quien se enfrió, sin presión.', principio: 'Etiquetado + autonomía: nombra la situación («quedó a medias») y deja elegir.',
    encabezado: '¿Lo dejamos en pausa?',
    cuerpo: 'Hola {{1}}, soy Byron de ' + EMPRESA.nombre + '.\n\nHace un tiempo hablamos de {{2}} y la conversación quedó a medias. No quiero asumir nada: a veces el proyecto sigue vivo y solo faltó el momento adecuado.\n\nDime cuál de estas es tu situación y te respondo con lo que necesitas, sin presión:',
    botones: ['Sigue en pie', 'Lo pausé', 'Ya no lo haré'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_reactiva_costo_de_esperar', etapa: 'reactivacion', paso: 1, categoria: 'MARKETING',
    objetivo: 'Reactivar mostrando que esperar también tiene costo.', principio: 'Aversión a la pérdida con un hecho real (los valores cambian) y una oferta de ayuda concreta.',
    encabezado: 'Lo que cuesta esperar',
    cuerpo: 'Hola {{1}}, te escribo por {{2}} porque hay algo que casi nadie considera: los precios de materiales y de mano de obra se mueven, y una propuesta calculada hoy no es igual a una calculada dentro de unos meses.\n\nNo es presión, es aritmética: cada mes sin decidir es un mes sin ver el proyecto avanzar.\n\n¿Te ayudo a ver cómo quedaría con los valores de hoy?',
    botones: ['Sí, quiero verlo', 'Más adelante'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    // RETIRADA del reparto el 2026-10-23: 7 de 9 rechazos de Meta (131049) en 3 días; su tono de despedida («archivado») no ayuda. La reemplaza «pregunta_rapida».
    nombre: 'crm321_reactiva_ultimo_aviso', etapa: 'retirada', paso: 1, categoria: 'MARKETING',
    objetivo: 'Cerrar el ciclo con una salida digna que suele provocar respuesta.', principio: 'Pregunta orientada al «no» (Voss) + cierre amable («¿cierro tu caso?»): quien no quiere dice que no y quien duda retoma.',
    encabezado: '¿Cierro tu caso?',
    cuerpo: 'Hola {{1}}, te escribí por {{2}} y no quiero ser insistente. Voy a dejar tu caso archivado para no llenarte de mensajes.\n\nAntes de hacerlo, una sola pregunta: ¿sería una mala idea retomarlo esta semana?\n\nSi me dices «ahora no», lo respeto y te dejo tranquilo. Si me dices «retomemos», en minutos seguimos justo donde quedamos.',
    botones: ['Retomemos', 'Ahora no'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_reactiva_pregunta_rapida', etapa: 'reactivacion', paso: 1, categoria: 'MARKETING',
    objetivo: 'Reabrir la conversación con una pregunta corta y sin presión; probar si mejora la entrega frente a «último aviso».', principio: 'Pregunta abierta de dos salidas (sigue o cambió) + utilidad de la respuesta: quien responde, cualquiera sea la respuesta, queda clasificado.',
    encabezado: 'Una pregunta rápida',
    cuerpo: 'Hola {{1}}, soy Byron de ' + EMPRESA.nombre + '. Hace un tiempo hablamos de {{2}} y no quiero quedarme con la duda: ¿sigue siendo algo que quieres hacer o cambiaron los planes?\n\nCualquiera sea la respuesta, me sirve para saber cómo ayudarte.',
    botones: ['Sigue en pie', 'Ahora no'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },

  // ───────── Después del primer contacto (días 1, 3, 7, 14, 30)
  {
    nombre: 'crm321_contacto_d1_proyecto_similar', etapa: 'post_contacto', paso: 1, dia: 1, categoria: 'MARKETING',
    objetivo: 'Pasar de la charla a algo visual y concreto.', principio: 'Reciprocidad + concreción: ofrece ver un ejemplo real (no renders) con un solo clic.',
    encabezado: 'Un proyecto parecido al tuyo',
    cuerpo: 'Hola {{1}}, gracias por escribirnos. Pensando en {{2}}, quise mostrarte cómo hemos resuelto proyectos similares: distribución, tiempos y acabados reales, no solo renders bonitos.\n\n¿Te comparto un ejemplo con fotos para que lo veas con tus propios ojos?',
    botones: ['Sí, muéstramelo', 'Prefiero una llamada'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_contacto_d3_errores_comunes', etapa: 'post_contacto', paso: 2, dia: 3, categoria: 'MARKETING',
    objetivo: 'Posicionar a Byron como quien sabe y regalar valor.', principio: 'Autoridad + bucle abierto: promete una guía de errores que cuestan dinero y pide permiso para enviarla.',
    encabezado: 'Los errores que más cuestan',
    cuerpo: 'Hola {{1}}, si estás evaluando {{2}}, hay errores de planificación que suelen salir caros: elegir solo por precio sin ver qué incluye, no definir bien el terreno y los permisos, o arrancar sin un presupuesto por etapas.\n\nArmé una guía corta con los 5 que más se repiten. ¿Quieres que te la envíe por aquí?',
    botones: ['Envíamela', 'Ahora no'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_contacto_d7_pregunta_abierta', etapa: 'post_contacto', paso: 3, dia: 7, categoria: 'MARKETING',
    objetivo: 'Descubrir la duda que frena (y segmentar con un toque).', principio: 'Normalización («casi todos tienen una duda») + opciones cerradas: el cliente se identifica con un botón y el equipo sabe qué responder.',
    encabezado: 'Una pregunta rápida',
    cuerpo: 'Hola {{1}}, ¿cómo vas con {{2}}? Te pregunto porque en esta etapa casi todos tienen una duda concreta que los frena (presupuesto, terreno, tiempos o diseño) y casi siempre se resuelve con una respuesta clara.\n\nElige la tuya y te respondo hoy mismo, sin compromiso:',
    botones: ['Presupuesto', 'Terreno o permisos', 'Tiempos o diseño'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_contacto_d14_caso_real', etapa: 'post_contacto', paso: 4, dia: 14, categoria: 'MARKETING',
    objetivo: 'Bajar el riesgo percibido con un caso real.', principio: 'Prueba social verdadera + imaginación guiada: ver una obra terminada hace tangible el resultado.',
    encabezado: 'Un caso real, con fotos',
    cuerpo: 'Hola {{1}}, tengo documentado un proyecto con una necesidad muy parecida a {{2}}: las fotos del antes, el proceso y el resultado, con lo que el cliente cuidó para que saliera bien.\n\nVerlo suele aclarar más que mil explicaciones. ¿Te lo muestro?',
    botones: ['Sí, quiero verlo', 'Ahora no'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_contacto_d30_oferta_de_valor', etapa: 'post_contacto', paso: 5, dia: 30, categoria: 'MARKETING',
    objetivo: 'Último intento del mes con una oferta concreta de ayuda.', principio: 'Ancla temporal («ha pasado un mes») + oferta específica de bajo compromiso (20 minutos) que reduce la fricción para dar el siguiente paso.',
    encabezado: 'Antes de cerrar tu caso',
    cuerpo: 'Hola {{1}}, ha pasado un mes desde que hablamos de {{2}} y no quiero que se enfríe sin que tengas la información completa.\n\nTe propongo algo concreto: una videollamada de 20 minutos para revisar tu idea contigo, decirte con franqueza qué es viable y cuánto tiempo y dinero implicaría. Sin compromiso de contratar.\n\n¿Te reservo un espacio?',
    botones: ['Reservar videollamada', 'Más adelante'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },

  // ───────── Después de la cotización (días 1, 3, 5, 10, 15)
  {
    nombre: 'crm321_cotiza_d1_revisaste', etapa: 'post_cotizacion', paso: 1, dia: 1, categoria: 'UTILITY', // seguimiento de un documento que el cliente pidió: si Meta lo considera comercial, lo pasa a Marketing solo
    objetivo: 'Confirmar que la propuesta llegó y se entendió.', principio: 'Servicio antes que venta + tres respuestas fáciles que dicen en qué punto está el cliente.',
    encabezado: 'Tu propuesta de 321',
    cuerpo: 'Hola {{1}}, te escribe Byron. Hace poco te enviamos la propuesta para {{2}} y quiero asegurarme de que llegó bien y de que se entiende todo: alcance, tiempos y forma de pago.\n\n¿Pudiste revisarla? Si algo no quedó claro, lo aclaro ahora mismo para que decidas con toda la información.',
    botones: ['Ya la revisé', 'Tengo dudas', 'Aún no'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_cotiza_d3_duda_principal', etapa: 'post_cotizacion', paso: 2, dia: 3, categoria: 'MARKETING',
    objetivo: 'Descubrir la objeción principal (precio, tiempos o alcance).', principio: 'Pregunta calibrada: pedir «cuál pesa más» revela la objeción real y permite responderla en lugar de empujar.',
    encabezado: '¿Qué pesa más en tu decisión?',
    cuerpo: 'Hola {{1}}, cuando alguien evalúa una propuesta como la de {{2}}, casi siempre hay un factor que pesa más que los demás. Prefiero saber cuál es el tuyo para ayudarte con eso y no con lo que no te importa.\n\n¿Cuál es hoy tu mayor preocupación?',
    botones: ['El precio', 'Los tiempos', 'El diseño o alcance'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_cotiza_d5_valor_no_precio', etapa: 'post_cotizacion', paso: 3, dia: 5, categoria: 'MARKETING',
    objetivo: 'Mover la comparación del precio al valor, sin atacar a nadie.', principio: 'Autoridad honesta + reciprocidad (se ofrece revisar la otra cotización): confianza antes que descuento.',
    encabezado: 'Compara qué incluye, no solo el precio',
    cuerpo: 'Hola {{1}}, es normal comparar opciones para {{2}}, y comparar bien es inteligente. Solo un consejo de quien construye: compara qué incluye cada propuesta (materiales, mano de obra, permisos, plazos y garantías), no solo el número final. Lo que no está escrito suele terminar cobrándose aparte.\n\nSi me envías la otra cotización, la reviso contigo y te digo con honestidad en qué se parecen y en qué no.',
    botones: ['Te la envío', 'Sigo con ustedes'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_cotiza_d10_videollamada', etapa: 'post_cotizacion', paso: 4, dia: 10, categoria: 'MARKETING',
    objetivo: 'Llevar la decisión a una conversación en vivo.', principio: 'Compromiso pequeño y concreto (20 min) + elección de horarios (la persona decide cuándo, no si).',
    encabezado: '20 minutos para decidir con claridad',
    cuerpo: 'Hola {{1}}, para que decidas sobre {{2}} con toda la claridad, te propongo una videollamada de 20 minutos: repasamos la propuesta punto por punto, ajustamos lo que haga falta y resuelves todas tus dudas en vivo.\n\nSuele ser el paso que más tranquilidad da. ¿Cuándo te acomoda?',
    botones: ['Hoy o mañana', 'Esta semana', 'Prefiero chat'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_cotiza_d15_obra_terminada', etapa: 'post_cotizacion', paso: 5, dia: 15, categoria: 'MARKETING',
    objetivo: 'Cerrar el seguimiento con una imagen del resultado.', principio: 'Simulación mental: ver una obra terminada hace que el cliente se imagine dueño de la suya (el cerebro decide con imágenes).',
    encabezado: 'Un proyecto como el tuyo, terminado',
    cuerpo: 'Hola {{1}}, hay una diferencia enorme entre imaginar {{2}} y verlo construido. Por eso quiero mostrarte fotos de una obra terminada con una necesidad parecida: cómo quedó, cuánto tomó y qué cuidó el cliente para que saliera bien.\n\nSi te ayuda a decidir, te las envío por aquí.',
    botones: ['Quiero verlas', 'Ahora no'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },

  // ───────── Después de la videollamada (días 0, 2, 5, 8, 12, 18, 25, 35, 50)
  {
    nombre: 'crm321_video_d2_idea_para_ti', etapa: 'post_videollamada', paso: 2, dia: 2, categoria: 'MARKETING',
    objetivo: 'Mantener vivo el proyecto con una aportación personalizada.', principio: 'Reciprocidad personalizada + bucle abierto: «se me ocurrió una idea» despierta curiosidad.',
    encabezado: 'Una idea para tu proyecto',
    cuerpo: 'Hola {{1}}, estuve repasando lo que conversamos sobre {{2}} y se me ocurrió una idea que puede mejorar el resultado o simplificar el proceso. Prefiero contártela por aquí mientras está fresca.\n\n¿Te la cuento?',
    botones: ['Cuéntame', 'Más tarde'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_video_d5_que_te_frena', etapa: 'post_videollamada', paso: 3, dia: 5, categoria: 'MARKETING',
    objetivo: 'Sacar a la luz la objeción que quedó sin decir.', principio: 'Normalización + pregunta de opciones: es más fácil tocar un botón que explicar una duda.',
    encabezado: 'Lo que no se dice en la llamada',
    cuerpo: 'Hola {{1}}, después de una videollamada sobre {{2}} es muy común que aparezca una duda que no se alcanzó a decir en el momento. Prefiero resolverla ahora que dejarla crecer.\n\n¿Cuál se parece más a la tuya?',
    botones: ['El presupuesto', 'El plazo', 'Otra cosa'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_video_d8_avance_de_obra', etapa: 'post_videollamada', paso: 4, dia: 8, categoria: 'MARKETING',
    objetivo: 'Dar confianza mostrando el proceso real.', principio: 'Transparencia: mostrar el proceso (no solo el resultado) reduce la incertidumbre, que es el mayor freno de una compra grande.',
    encabezado: 'Así avanza una obra real',
    cuerpo: 'Hola {{1}}, para que veas cómo es el proceso y no solo la teoría, te comparto fotos de avance de una obra en marcha. Ver el proceso real ayuda a imaginar {{2}} con otros ojos y a saber qué esperar semana a semana.\n\n¿Te las envío?',
    botones: ['Sí, envíalas', 'Ahora no'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_video_d12_en_que_punto', etapa: 'post_videollamada', paso: 5, dia: 12, categoria: 'MARKETING',
    objetivo: 'Medir la temperatura de la decisión y actuar según el botón.', principio: 'Compromiso y consistencia: declarar «listo / con duda / necesito tiempo» ordena la conversación y permite ayudar de forma distinta a cada quien.',
    encabezado: '¿En qué punto estás?',
    cuerpo: 'Hola {{1}}, ya pasaron unos días desde nuestra videollamada sobre {{2}}. Sin presión: me ayuda saber en qué punto estás para acompañarte bien.\n\nElige la opción que más se parezca a tu situación:',
    botones: ['Listo para avanzar', 'Tengo una duda', 'Necesito más tiempo'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_video_d18_misma_duda', etapa: 'post_videollamada', paso: 6, dia: 18, categoria: 'MARKETING',
    objetivo: 'Desactivar la duda con un caso donde otra persona la tuvo.', principio: 'Identificación: «a otras personas les pasó lo mismo» baja la vergüenza de dudar y acerca la decisión.',
    encabezado: 'No eres la primera persona con esta duda',
    cuerpo: 'Hola {{1}}, quienes están por decidir algo tan importante como {{2}} casi siempre pasan por una duda parecida, y es una señal sana: significa que lo están pensando en serio.\n\nTengo un caso de alguien que dudaba de lo mismo y cómo lo resolvimos. ¿Te lo cuento?',
    botones: ['Cuéntamelo', 'Ahora no'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_video_d25_byron_directo', etapa: 'post_videollamada', paso: 7, dia: 25, categoria: 'MARKETING',
    objetivo: 'Pasar de lo automático a lo humano en el momento clave.', principio: 'Cercanía y esfuerzo visible: que el dueño ofrezca llamar o dejar un audio comunica que el cliente importa; la voz transmite confianza.',
    encabezado: 'Hablemos tú y yo',
    cuerpo: 'Hola {{1}}, soy Byron. Me quedé pensando en {{2}} y prefiero hablarte directamente: ¿te llamo unos minutos o te dejo un audio con lo que veo? A veces en dos minutos de voz se aclara lo que por chat toma días.',
    botones: ['Llámame', 'Mejor un audio', 'Por chat'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_video_d50_caso_guardado', etapa: 'post_videollamada', paso: 9, dia: 50, categoria: 'MARKETING',
    objetivo: 'Reactivar sin empezar de cero.', principio: 'Efecto de inversión previa: lo ya avanzado sigue guardado y retomar cuesta poco; además, ofrece una salida limpia.',
    encabezado: 'Tu caso sigue guardado',
    cuerpo: 'Hola {{1}}, ha pasado un tiempo desde que conversamos sobre {{2}}. Tu caso sigue guardado con todo lo que ya definimos, así que retomarlo no es empezar de cero.\n\nSi sigue en tus planes, lo reactivamos en minutos. Si ya no, dímelo y lo cierro sin problema. ¿Qué prefieres?',
    botones: ['Reactivemos', 'Ya no por ahora'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },

  // ───────── Lead nuevo sin conversar, calificado, negociación y nutrición perpetua (2026-10-19)
  {
    nombre: 'crm321_nuevo_d1_primer_paso', etapa: 'post_nuevo', paso: 1, dia: 1, categoria: 'MARKETING',
    objetivo: 'Entender en qué punto está quien aún no ha conversado.', principio: 'Pregunta calibrada + segmentación: una sola pregunta fácil, con respuestas de un toque (micro-sí).',
    encabezado: 'Para orientarte bien',
    cuerpo: 'Hola {{1}}, soy Byron de ' + EMPRESA.nombre + '. Vi que te interesa {{2}} y quiero darte una respuesta útil, no una genérica.\n\nPara eso me falta saber algo: ¿en qué punto estás hoy?',
    botones: ['Ya tengo terreno', 'Busco terreno', 'Solo estoy cotizando'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_nuevo_d3_guia_util', etapa: 'post_nuevo', paso: 2, dia: 3, categoria: 'MARKETING',
    objetivo: 'Dar valor antes de pedir nada.', principio: 'Reciprocidad + brecha de curiosidad: se ofrece algo útil y concreto, con salida cómoda.',
    encabezado: 'Antes de decidir, mira esto',
    cuerpo: 'Hola {{1}}, sobre {{2}}: hay tres cosas que suelen definir si un proyecto sale bien o se complica, y casi nadie las revisa al inicio. Las tengo resumidas en una página.\n\n¿Te la envío por aquí? Sin compromiso.',
    botones: ['Sí, envíamela', 'Más adelante'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_nuevo_d7_pregunta_no', etapa: 'post_nuevo', paso: 3, dia: 7, categoria: 'MARKETING',
    objetivo: 'Bajar la defensa con una pregunta que se contesta con «no».', principio: 'Pregunta orientada al «no» (Voss): «¿sería una mala idea…?» da el control a quien responde.',
    encabezado: '¿Sería una mala idea?',
    cuerpo: 'Hola {{1}}, no quiero ser insistente con {{2}}, por eso te pregunto directo: ¿sería una mala idea que te cuente en tres líneas cómo lo haríamos y cuánto tiempo toma?\n\nSi no es el momento, dímelo y lo dejamos para cuando tú digas.',
    botones: ['Cuéntame', 'Ahora no'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_nuevo_d14_audio_corto', etapa: 'post_nuevo', paso: 4, dia: 14, categoria: 'MARKETING',
    objetivo: 'Abrir la ventana de 24 h con una puerta de voz.', principio: 'Interrupción de patrón + cercanía de la voz: el audio solo se envía cuando la persona toca el botón.',
    encabezado: 'Un audio de menos de un minuto',
    cuerpo: 'Hola {{1}}, grabé un audio corto para quienes están en tu punto con {{2}}: lo que yo revisaría primero en su lugar. Dura menos de un minuto.\n\n¿Quieres escucharlo?',
    botones: ['Escuchar audio', 'Prefiero texto'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_calificado_d2_siguiente_paso', etapa: 'post_calificado', paso: 1, dia: 2, categoria: 'MARKETING',
    objetivo: 'Llevar a una llamada corta.', principio: 'Cierre de alternativas: las dos opciones son un sí a la llamada; la persona elige cuándo.',
    encabezado: 'El siguiente paso',
    cuerpo: 'Hola {{1}}, ya tenemos clara la base de {{2}}. Lo que sigue es una llamada de 15 minutos para definir el alcance y darte números reales.\n\n¿Qué te queda mejor?',
    botones: ['Esta semana', 'La próxima semana', 'Prefiero escribir'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_calificado_d6_costo_de_esperar', etapa: 'post_calificado', paso: 2, dia: 6, categoria: 'MARKETING',
    objetivo: 'Mostrar que esperar no es neutro, sin presionar.', principio: 'Aversión a la pérdida con hechos: precios, trámites y agenda se mueven; se ofrece ver qué cambió.',
    encabezado: 'Esperar también cuesta',
    cuerpo: 'Hola {{1}}, un proyecto como {{2}} no se queda quieto mientras decidimos: los precios de materiales, los trámites y la disponibilidad de agenda se mueven.\n\nNo es para apurarte, es para que decidas con la foto completa. ¿Quieres que te muestre qué ha cambiado en tu caso?',
    botones: ['Muéstrame', 'Aún no'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_calificado_d12_duda_comun', etapa: 'post_calificado', paso: 3, dia: 12, categoria: 'MARKETING',
    objetivo: 'Responder la objeción antes de que se diga.', principio: 'Anticipar la objeción (Sandler/Challenger): se nombra el miedo real y se ofrece la respuesta.',
    encabezado: 'La duda que más escuchamos',
    cuerpo: 'Hola {{1}}, en proyectos como {{2}} la duda más común no es el precio, es «¿y si algo sale distinto a lo prometido?». Tiene una respuesta concreta: acuerdo claro por escrito, hitos y revisiones por etapas.\n\n¿Te cuento cómo lo hacemos? Pregúntame lo que quieras.',
    botones: ['Cuéntame', 'Tengo otra duda'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_calificado_d20_mensaje_de_voz', etapa: 'post_calificado', paso: 4, dia: 20, categoria: 'MARKETING',
    objetivo: 'Generar confianza con la voz.', principio: 'Voz humana: baja la distancia. El audio se envía solo cuando la persona toca el botón.',
    encabezado: 'Un mensaje de voz para ti',
    cuerpo: 'Hola {{1}}, grabé un mensaje de voz sobre cómo avanzaría {{2}} paso a paso, de la idea a la entrega. Son menos de dos minutos.\n\n¿Te lo mando?',
    botones: ['Mándalo', 'Prefiero escribir'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_negociacion_d1_que_falta', etapa: 'post_negociacion', paso: 1, dia: 1, categoria: 'MARKETING',
    objetivo: 'Descubrir la objeción real.', principio: 'Pregunta calibrada «qué» (Voss) + etiquetado: se nombra lo que puede pesar y se deja elegir.',
    encabezado: '¿Qué te falta para decidir?',
    cuerpo: 'Hola {{1}}, estamos cerca con {{2}} y no quiero que se quede nada sin resolver.\n\n¿Qué es lo que más pesa hoy en tu decisión? Dímelo sin filtro y lo trabajo contigo.',
    botones: ['El precio', 'Los tiempos', 'La confianza'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_negociacion_d4_resumen_valor', etapa: 'post_negociacion', paso: 2, dia: 4, categoria: 'MARKETING',
    objetivo: 'Resumir lo acordado y provocar un «eso es».', principio: 'Resumen + «eso es correcto» (Voss): quien confirma el resumen se compromete con él.',
    encabezado: 'Resumen de lo acordado',
    cuerpo: 'Hola {{1}}, te resumo en simple lo que incluye {{2}}: alcance definido, precio y forma de pago por escrito, y seguimiento de principio a fin.\n\n¿Cambiarías algo para que sea un sí rotundo?',
    botones: ['Todo bien', 'Quiero ajustar algo'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_negociacion_d9_cerrar_paso', etapa: 'post_negociacion', paso: 3, dia: 9, categoria: 'MARKETING',
    objetivo: 'Pedir la decisión con un paso concreto.', principio: 'Cierre asuntivo suave: se da por hecho el siguiente paso y se pide fijar fecha.',
    encabezado: 'Dejémoslo listo',
    cuerpo: 'Hola {{1}}, si todo lo que hablamos de {{2}} te hace sentido, el paso que sigue es sencillo: confirmamos la propuesta y fijamos la fecha de arranque.\n\n¿Lo dejamos listo esta semana?',
    botones: ['Sí, avancemos', 'Tengo una duda'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_negociacion_d16_sin_presion', etapa: 'post_negociacion', paso: 4, dia: 16, categoria: 'MARKETING',
    objetivo: 'Resolver el estancamiento con claridad.', principio: 'Autonomía + claridad: se reconoce la decisión grande y se ofrece elegir cómo seguir; la salida digna evita el rechazo.',
    encabezado: 'Sin presión, con claridad',
    cuerpo: 'Hola {{1}}, entiendo que {{2}} es una decisión importante y que mereces tomarla con calma.\n\nPara no dejarte esperando ni insistirte de más: ¿prefieres que lo retomemos más adelante o lo revisamos juntos ahora?',
    botones: ['Lo revisamos hoy', 'Más adelante', 'Ya no me interesa'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_nutre_pulso_del_proyecto', etapa: 'nutricion', categoria: 'MARKETING',
    objetivo: 'Mantener el vínculo sin vender.', principio: 'Interés genuino: una pregunta abierta sin pedir nada. Quien responde reabre la conversación.',
    encabezado: '¿Cómo va todo?',
    cuerpo: 'Hola {{1}}, pasó un tiempo y me acordé de {{2}}. Sin intención de venderte hoy: ¿cómo va eso? A veces el proyecto cambia de rumbo y puedo ayudarte a ajustarlo.\n\nCuéntame en una línea.',
    botones: ['Sigue en pie', 'Cambió algo', 'No más mensajes'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_nutre_mercado_al_dia', etapa: 'nutricion', categoria: 'MARKETING',
    objetivo: 'Aportar datos reales del mercado.', principio: 'Autoridad con datos propios: se ofrece una lectura corta del mercado; el dato siempre sale del sistema.',
    encabezado: 'El mercado se movió',
    cuerpo: 'Hola {{1}}, cada mes reviso cómo se mueven los precios de construcción y de terrenos en Quito. Si te interesa saber cómo afecta a {{2}}, te preparo una lectura corta con datos del mercado.\n\n¿La quieres?',
    botones: ['Sí, la quiero', 'Ahora no', 'No más mensajes'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_nutre_pregunta_abierta', etapa: 'nutricion', categoria: 'MARKETING',
    objetivo: 'Descubrir el bloqueo actual.', principio: 'Pregunta calibrada con respuestas de un toque: baja el esfuerzo de responder.',
    encabezado: 'Una pregunta rápida',
    cuerpo: 'Hola {{1}}, una pregunta rápida sobre {{2}}: si pudieras resolver una sola cosa hoy para avanzar, ¿cuál sería?\n\nCon tu respuesta te digo por dónde empezaría yo.',
    botones: ['El presupuesto', 'El terreno', 'Los trámites'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_nutre_idea_para_ti', etapa: 'nutricion', categoria: 'MARKETING',
    objetivo: 'Despertar curiosidad con una idea útil.', principio: 'Brecha de curiosidad + reciprocidad: se promete una idea que ahorra tiempo o dinero y se pide permiso.',
    encabezado: 'Una idea para tu proyecto',
    cuerpo: 'Hola {{1}}, pensando en {{2}} se me ocurrió una idea que podría ahorrarte tiempo o dinero. No quiero soltarla sin saber si te interesa.\n\n¿Te la cuento?',
    botones: ['Cuéntame', 'Ahora no', 'No más mensajes'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_nutre_audio_del_mes', etapa: 'nutricion', categoria: 'MARKETING',
    objetivo: 'Mantener presencia con voz.', principio: 'Voz + exclusividad honesta: un audio de recomendaciones; se envía solo cuando la persona lo pide.',
    encabezado: 'El audio de este mes',
    cuerpo: 'Hola {{1}}, cada mes grabo un audio corto con lo que más me preguntan quienes tienen proyectos como {{2}}. El de este mes tiene una recomendación que no suelo dar por escrito.\n\n¿Te lo envío?',
    botones: ['Envíalo', 'No más mensajes'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_nutre_caso_real', etapa: 'nutricion', categoria: 'MARKETING',
    objetivo: 'Mostrar prueba real.', principio: 'Prueba social verdadera: un proyecto terminado parecido, con fotos y aprendizajes.',
    encabezado: 'Un caso real',
    cuerpo: 'Hola {{1}}, estuve repasando proyectos terminados y uno se parece mucho a {{2}}. Tengo fotos y lo que aprendimos en el camino.\n\n¿Quieres verlo? Te lo envío por aquí.',
    botones: ['Quiero verlo', 'Ahora no', 'No más mensajes'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_nutre_financiamiento', etapa: 'nutricion', categoria: 'MARKETING',
    objetivo: 'Atacar la barrera del dinero.', principio: 'Resolver la objeción más frecuente: ordenar pagos por etapas y usar crédito con criterio.',
    encabezado: 'Cómo financiarlo',
    cuerpo: 'Hola {{1}}, una duda que casi siempre aparece con {{2}} es cómo financiarlo sin ahogarse. Hay formas de ordenar los pagos por etapas y de usar el crédito con criterio.\n\n¿Te interesa que lo veamos juntos?',
    botones: ['Sí, veamos', 'Ahora no', 'No más mensajes'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_nutre_aqui_sigo', etapa: 'nutricion', categoria: 'MARKETING',
    objetivo: 'Recordar que la puerta sigue abierta.', principio: 'Disponibilidad sin presión: el caso queda guardado y retomarlo no es empezar de cero.',
    encabezado: 'Aquí sigo',
    cuerpo: 'Hola {{1}}, solo quería recordarte que sigo aquí para {{2}}, cuando tú decidas. Tu caso queda guardado y puedes escribirme en cualquier momento, sin compromiso.',
    botones: ['Retomemos', 'No más mensajes'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },

  // ───────── Tipos de lead nuevos (2026-10-21): proyectos turísticos / Airbnb, aportantes de terreno y dueños que quieren vender
  {
    nombre: 'crm321_turismo_d1_rentabilidad', etapa: 'nuevo_turistico', paso: 1, dia: 1, categoria: 'MARKETING',
    objetivo: 'Calificar un proyecto turístico desde la rentabilidad.', principio: 'Reencuadre: el éxito de un proyecto turístico lo define la rentabilidad, no el diseño. Pregunta de segmentación con respuestas de un toque.',
    encabezado: 'Primero la rentabilidad',
    cuerpo: 'Hola {{1}}, soy Byron de 321 Soluciones Inmobiliarias. Vi que te interesa {{2}}. En proyectos turísticos lo que más define el éxito no es el diseño: es la rentabilidad, cuánto invertir, en qué zona y cuánto puede rentar.\n\n¿En qué punto estás hoy?',
    botones: ['Ya tengo terreno', 'Busco terreno', 'Solo estoy explorando'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_turismo_d3_numeros', etapa: 'nuevo_turistico', paso: 2, dia: 3, categoria: 'MARKETING',
    objetivo: 'Ofrecer una estimación útil sin costo.', principio: 'Reciprocidad: se regala un análisis concreto (inversión, ocupación y renta) antes de pedir nada.',
    encabezado: 'Los tres números clave',
    cuerpo: 'Hola {{1}}, antes de construir {{2}} conviene tener claros tres números: la inversión total, la ocupación realista y la renta mensual esperada. Te armo una estimación con tu caso, sin costo.\n\n¿La quieres?',
    botones: ['Sí, hagámosla', 'Más adelante'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_turismo_d7_pregunta_no', etapa: 'nuevo_turistico', paso: 3, dia: 7, categoria: 'MARKETING',
    objetivo: 'Bajar la defensa con una pregunta al «no».', principio: 'Pregunta orientada al «no» (Voss) + costo de esperar con un hecho: cuanto antes abre, antes recupera lo invertido.',
    encabezado: '¿Sería una mala idea?',
    cuerpo: 'Hola {{1}}, sin querer insistir con {{2}}: ¿sería una mala idea que te cuente cómo lo haríamos para que abras lo antes posible? Cuanto antes abre un proyecto turístico, antes empieza a recuperar lo invertido.\n\nSi no es el momento, dímelo y lo dejamos para cuando tú digas.',
    botones: ['Cuéntame', 'Ahora no'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_turismo_d14_caso_real', etapa: 'nuevo_turistico', paso: 4, dia: 14, categoria: 'MARKETING',
    objetivo: 'Mostrar prueba real de hospedaje.', principio: 'Prueba social verdadera: proyectos de hospedaje documentados, con tiempos y lo que se cuidó.',
    encabezado: 'Proyectos de hospedaje',
    cuerpo: 'Hola {{1}}, tengo documentados proyectos de hospedaje parecidos a {{2}}: cómo se armaron, cuánto tomaron y qué cuidamos para que rindieran.\n\n¿Te los muestro?',
    botones: ['Sí, muéstramelo', 'Ahora no'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_aporte_d1_tu_terreno', etapa: 'nuevo_aporte', paso: 1, dia: 1, categoria: 'MARKETING',
    objetivo: 'Abrir la conversación con el dueño de un terreno para desarrollo.', principio: 'Reencuadre de valor: aportar puede dar más que vender, según zona, tamaño y proyecto. Pide solo dos datos fáciles.',
    encabezado: 'Tu terreno puede rendir más',
    cuerpo: 'Hola {{1}}, soy Byron de 321 Soluciones Inmobiliarias. Vi que tienes {{2}} y que te interesa desarrollarlo. Aportarlo a un desarrollo puede darte más que venderlo, pero depende de la zona, el tamaño y el tipo de proyecto.\n\n¿Me cuentas dónde está y de qué tamaño es?',
    botones: ['Te cuento ahora', 'Prefiero una llamada', 'Solo estoy explorando'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_aporte_d3_viabilidad', etapa: 'nuevo_aporte', paso: 2, dia: 3, categoria: 'MARKETING',
    objetivo: 'Obtener ubicación o clave catastral con un regalo útil.', principio: 'Reciprocidad: se ofrece revisar sin costo qué se puede construir en su terreno según la normativa.',
    encabezado: 'Primero, qué se puede construir',
    cuerpo: 'Hola {{1}}, antes de hablar de números, lo primero es saber qué se puede construir en {{2}}: usos, alturas y edificabilidad según la normativa de Quito. Con la ubicación o la clave catastral te lo reviso sin costo.\n\n¿Me la envías?',
    botones: ['Te la envío', 'Más adelante'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_aporte_d7_pregunta_no', etapa: 'nuevo_aporte', paso: 3, dia: 7, categoria: 'MARKETING',
    objetivo: 'Explicar el esquema sin presión.', principio: 'Pregunta orientada al «no» (Voss): permiso para explicar qué recibe, cuándo y qué riesgo corre.',
    encabezado: '¿Sería una mala idea?',
    cuerpo: 'Hola {{1}}, para no extenderme con {{2}}: ¿sería una mala idea que te explique en tres líneas cómo funciona un aporte de terreno (qué recibes, cuándo y qué riesgo corres)?\n\nSin compromiso. Si no es el momento, dímelo.',
    botones: ['Cuéntame', 'Ahora no'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_aporte_d14_esquemas', etapa: 'nuevo_aporte', paso: 4, dia: 14, categoria: 'MARKETING',
    objetivo: 'Pasar a elegir el esquema que conviene.', principio: 'Autonomía + opciones: aporte, permuta o venta; se ayuda a elegir según su caso.',
    encabezado: 'Más de una forma de sacarle valor',
    cuerpo: 'Hola {{1}}, hay más de una forma de sacarle valor a {{2}}: aporte con participación, permuta por unidades o venta. Cada una conviene según el caso.\n\n¿Quieres que veamos cuál te conviene a ti?',
    botones: ['Sí, veamos', 'Ahora no'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_venta_d1_datos', etapa: 'nuevo_venta', paso: 1, dia: 1, categoria: 'MARKETING',
    objetivo: 'Obtener ubicación, tamaño y estado de las escrituras.', principio: 'Compromiso gradual: tres datos concretos a cambio de una opinión honesta sobre cómo y en cuánto tiempo puede venderse.',
    encabezado: 'Cómo vender tu terreno',
    cuerpo: 'Hola {{1}}, soy Byron de 321 Soluciones Inmobiliarias. Vi que quieres vender {{2}}. Para decirte con honestidad cómo lo veríamos y en cuánto tiempo podría venderse necesito tres datos: ubicación, tamaño y si las escrituras están al día.\n\n¿Me los compartes?',
    botones: ['Te los comparto', 'Prefiero una llamada', 'Solo estoy averiguando'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_venta_d3_valor', etapa: 'nuevo_venta', paso: 2, dia: 3, categoria: 'MARKETING',
    objetivo: 'Ganar confianza con un análisis de valor.', principio: 'Autoridad con datos: el precio sale del valor del suelo y de comparables reales, no de un número al aire.',
    encabezado: 'Cuánto vale de verdad',
    cuerpo: 'Hola {{1}}, un terreno se vende bien cuando el precio sale de datos y no de un número al aire. Revisamos el valor del suelo de tu zona y comparables reales para {{2}}.\n\n¿Quieres que lo hagamos?',
    botones: ['Sí, hagámoslo', 'Más adelante'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_venta_d7_que_frena', etapa: 'nuevo_venta', paso: 3, dia: 7, categoria: 'MARKETING',
    objetivo: 'Descubrir qué frena la venta.', principio: 'Pregunta calibrada con respuestas de un toque: nombra los tres frenos más comunes.',
    encabezado: '¿Qué frena la venta?',
    cuerpo: 'Hola {{1}}, con {{2}} casi siempre hay algo que frena la venta: el precio, los papeles o encontrar al comprador correcto.\n\n¿Cuál se parece más a tu caso?',
    botones: ['El precio', 'Los papeles', 'El comprador'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
  {
    nombre: 'crm321_venta_d14_compradores', etapa: 'nuevo_venta', paso: 4, dia: 14, categoria: 'MARKETING',
    objetivo: 'Ofrecer compradores sin exponer el terreno.', principio: 'Prueba de capacidad: se trabaja con desarrolladores y compradores; se presentan opciones sin publicar en todos lados.',
    encabezado: 'Compradores para tu terreno',
    cuerpo: 'Hola {{1}}, trabajamos con desarrolladores y compradores que buscan terrenos. Si {{2}} encaja, puedo presentarte opciones sin que lo publiques en todos lados.\n\n¿Lo revisamos?',
    botones: ['Sí, revisémoslo', 'Ahora no'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },

  // ───────── General: cualquier paso sin plantilla propia
  {
    // Recordatorio del día de la videollamada (Byron, 2026-10-25). UTILIDAD: no entra en el límite de marketing de Meta (131049).
    nombre: 'crm321_cita_recordatorio', etapa: 'general', categoria: 'UTILITY',
    objetivo: 'Recordar la videollamada del día y obtener la confirmación del lead.', principio: 'Servicio: recordatorio claro con dos respuestas de un toque.',
    encabezado: 'Recordatorio de tu videollamada',
    cuerpo: 'Hola {{1}}, te recuerdo nuestra videollamada de hoy a las {{2}} (hora de Quito). ¿Me confirmas que te conectas?',
    botones: ['Confirmo', 'Cambiar hora'], ejemplo: ['Ana', '15:00'],
  },
  {
    nombre: 'crm321_general_retomar', etapa: 'general', categoria: 'MARKETING',
    objetivo: 'Plantilla de respaldo para cualquier paso o secuencia nueva.', principio: 'Simplicidad: una pregunta abierta con tres salidas claras, incluida la de dejar de recibir mensajes.',
    encabezado: 'Seguimos contigo',
    cuerpo: 'Hola {{1}}, soy Byron de ' + EMPRESA.nombre + '. Quería retomar contigo lo de {{2}} y ver si hay algo en lo que pueda ayudarte hoy.\n\nCuéntame cómo vas y avanzamos al ritmo que te convenga.',
    botones: ['Retomemos', 'Más adelante', 'Ya no me interesa'], ejemplo: ['Ana', 'tu cabaña con contenedores'],
  },
]

/** Plantilla que corresponde a un paso (por secuencia y número de paso), o la general. La reactivación reparte los tres ángulos al azar (y se mide). */
export function plantillaDelPaso(secuencia: string | null, paso: number, leadId: string, ya: string[] = []): { nombre: string; variante: string } {
  if (secuencia === 'reactivacion') {
    const r = PLANTILLAS_INMO.filter((p) => p.etapa === 'reactivacion')
    let h = 0; for (const c of leadId) h = (h * 31 + c.charCodeAt(0)) >>> 0
    const p = r[h % r.length]
    return { nombre: p.nombre, variante: p.nombre.replace('crm321_reactiva_', '') }
  }
  const etapa = secuencia === 'nuevo_turistico' || secuencia === 'nuevo_aporte' || secuencia === 'nuevo_venta' || secuencia === 'post_contacto' || secuencia === 'post_cotizacion' || secuencia === 'post_videollamada' || secuencia === 'post_nuevo' || secuencia === 'post_calificado' || secuencia === 'post_negociacion' ? secuencia : null
  const p = etapa ? PLANTILLAS_INMO.find((x) => x.etapa === etapa && x.paso === paso) : null
  if (p) return { nombre: p.nombre, variante: p.nombre }
  // Fase de nutrición (después de los pasos con plantilla propia): rota el pool y no repite una que el lead ya recibió mientras queden otras.
  // `ya` trae las plantillas que ya recibió, la más reciente primero; si las recibió todas, se vuelve a la que lleva más tiempo sin enviarse.
  const pool = PLANTILLAS_INMO.filter((x) => x.etapa === 'nutricion')
  let h = 0; for (const c of leadId) h = (h * 31 + c.charCodeAt(0)) >>> 0
  const girado = [...pool.slice(h % pool.length), ...pool.slice(0, h % pool.length)]
  const nueva = girado.find((x) => !ya.includes(x.nombre))
  const elegida = nueva || [...pool].sort((a, b) => ya.indexOf(b.nombre) - ya.indexOf(a.nombre))[0]
  return { nombre: elegida.nombre, variante: elegida.nombre }
}

/** El proyecto del lead en una frase natural para la variable {{2}}. Solo texto que ya tiene el CRM; si no hay, «tu proyecto». */
/** Nombre para el saludo de una plantilla: solo si parece un nombre de persona. Con emojis, usuarios de red social («still-flower-497»), cifras, siglas o nombres de negocio devuelve «buen día», para que el mensaje se lea natural y no «Hola 🌻». */
export function primerNombre(nombre: string | null | undefined): string {
  const t = String(nombre || '').replace(/[^\p{L}\s'’-]/gu, ' ').replace(/\s+/g, ' ').trim()
  const p = t.split(' ')[0] || ''
  const raro = p.length < 2 || p.length > 18 || /-/.test(p) || /^[A-ZÁÉÍÓÚÑ]{2,}$/.test(p) && p.length <= 3 || /^(sin|tu|su|mi|la|el|los|las|un|una|lead|prueba|test|usuario|cliente|host|casa|hotel|empresa|si|sí|no|se|de|y)$/i.test(p)
  if (raro) return 'buen día'
  // Mayúscula inicial y el resto en minúscula («MARÍA» → «María»).
  return p.charAt(0).toLocaleUpperCase('es') + p.slice(1).toLocaleLowerCase('es')
}

export function frasePorProyecto(servicio: string | null | undefined, tipo: string | null | undefined, familia?: string | null): string {
  // Se limpia lo que dejó la importación de hojas («=Consulta…») y se descartan textos que no son una descripción corta del proyecto (códigos de propuesta, listas de servicios, notas).
  // Los tipos nuevos de lead se nombran por lo que son (el texto libre suele ser el mensaje del cliente, no una descripción).
  const porFamilia: Record<string, string> = { venta_terreno: 'tu terreno', aporte_terreno: 'tu terreno', turistico: 'tu proyecto turístico' }
  if (familia && porFamilia[familia]) return porFamilia[familia]
  const limpio = String(servicio || '').replace(/^[=\s]+/, '').replace(/\s+/g, ' ').trim()
  const parece = limpio.length >= 4 && limpio.length <= 55 && !/[{}\[\]<>:;]/.test(limpio) && !/\d{3,}|\$|propuesta|cotizaci|consulta|requiere|interesad|por confirmar|,.*,/i.test(limpio)
  if (parece) return /^(tu|el|la|un|una)\s/i.test(limpio) ? limpio : /^proyecto/i.test(limpio) ? `tu ${limpio.charAt(0).toLowerCase()}${limpio.slice(1)}` : `tu proyecto de ${limpio.charAt(0).toLowerCase()}${limpio.slice(1)}`
  const porTipo: Record<string, string> = { construccion_convencional: 'tu proyecto de construcción', cargotectura: 'tu proyecto de construcción con contenedores', remodelacion: 'tu proyecto de remodelación', diseno_arquitectonico: 'tu proyecto de diseño arquitectónico', corretaje_venta: 'la venta de tu propiedad', corretaje_arriendo: 'el arriendo de tu propiedad', administracion_inmueble: 'la administración de tu propiedad', avaluo: 'el avalúo de tu propiedad', inspeccion: 'la inspección de tu propiedad', compra: 'tu búsqueda de propiedad', renta: 'tu búsqueda de arriendo' }
  return porTipo[String(tipo || '')] || 'tu proyecto'
}
