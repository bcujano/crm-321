// Siembra los recursos de TEXTO de cada botón de las plantillas de seguimiento (lo que se puede resolver con texto o enlaces).
// Voz de Byron: cercana, breve, de WhatsApp, persuasiva y honesta (sin urgencia falsa). Lo que exige un audio, foto o PDF tuyo se deja sin recurso y se lista al final.
//   npx tsx --env-file=.env.local scripts/sembrar-recursos-texto.mts                       → solo muestra
//   npx tsx --env-file=.env.local scripts/sembrar-recursos-texto.mts --aplicar             → agrega los que falten
//   npx tsx --env-file=.env.local scripts/sembrar-recursos-texto.mts --aplicar --rehacer   → borra los «Texto automático» anteriores y los escribe de nuevo
import { PLANTILLAS_INMO } from '../src/lib/inmo-plantillas-copy'

const aplicar = process.argv.includes('--aplicar')
const rehacer = process.argv.includes('--rehacer')
const U = process.env.NEXT_PUBLIC_SUPABASE_URL + '/rest/v1/', K = process.env.SUPABASE_SERVICE_ROLE_KEY!
const H = { apikey: K, Authorization: 'Bearer ' + K, 'Content-Type': 'application/json', Prefer: 'return=minimal' }

const PROYECTOS = (process.env.PROYECTOS_URL || 'https://crm.321archlab.com/cargotectura').replace(/\/+$/, '') // ya no se entregan carpetas de Drive (2026-10-30)
const COTIZADOR = 'https://cotiza.321archlab.com'
const BAJA = 'Listo, no te escribo más. Gracias por el tiempo y mucho éxito con lo que vengas. Si algún día retomas el proyecto, aquí me tienes.'
const PAUSA = 'Va, sin presión. Cada proyecto tiene su momento y no vale la pena forzarlo. Yo te escribo más adelante, pero si antes te animas, me dices por aquí y seguimos.'
const CHAT = 'Claro, seguimos por aquí, como te quede más cómodo. Cuéntame cómo vas.'
const AVANZAR = 'Excelente, entonces lo dejamos encaminado. El siguiente paso es confirmar la propuesta y fijar la fecha de arranque. ¿Te queda mejor una llamada corta mañana o pasado? Dime la hora y la agendo.'
const RETOMAR = 'Me alegra. Tengo guardado todo lo que ya definimos, así que no empezamos de cero. ¿Qué cambió desde entonces? Y si quieres, agendamos una llamada corta para dejar el siguiente paso definido.'
const VER = `Mira, aquí te dejo proyectos nuestros como referencia: ${PROYECTOS}\nCuando los veas, cuéntame cuál se parece más a lo tuyo y qué te gustaría que tuviera el tuyo.`
const DUDA = 'Dime, ¿cuál es la duda? Prefiero resolverla ahora que dejarla crecer.'
const TERRENO = 'Buen punto, el terreno y los permisos definen casi todo y es donde más gente se enreda. ¿Ya tienes el terreno y en qué zona está? Con eso te explico qué se podría construir ahí y qué trámites vienen.'
const PRESUP = 'Hablemos de números sin vueltas. ¿Qué presupuesto tienes pensado? Con eso te digo con franqueza qué se puede lograr, qué no, y dónde conviene ajustar.'
const TIEMPO = 'Entiendo, el tiempo suele ser lo que más aprieta. ¿Para cuándo lo necesitarías y qué es lo que te corre? Te respondo con honestidad qué se puede y qué no en ese plazo.'

// Por texto exacto del botón (minúsculas)
const POR_BOTON: Record<string, string> = {
  'ya no me interesa': BAJA, 'no más mensajes': BAJA,
  'ya no lo haré': 'Gracias por decírmelo con franqueza, a veces los planes cambian y está bien. Te dejo tranquilo un tiempo. Si en algún momento vuelve la idea, me escribes sin problema.',
  'ahora no': PAUSA, 'más adelante': PAUSA, 'ya no por ahora': PAUSA, 'lo pausé': PAUSA,
  'más tarde': 'Dale, sin apuro. Cuando quieras que te cuente la idea, me escribes «idea» y te la mando.',
  'aún no': 'Tranquilo. Cuando la revises me cuentas qué te pareció. Si prefieres, te la explico punto por punto en una llamada corta y así no tienes que descifrarla solo.',
  'necesito más tiempo': 'Totalmente válido, es una decisión grande. Mientras lo piensas, si hay algo que te ayude (un número, una comparación, una duda), me dices y lo preparo. Si no, te escribo en unos días para ver cómo vas.',
  'ya tengo terreno': 'Qué bueno, con el terreno ya hay media batalla ganada. Cuéntame, ¿en qué zona está y de qué tamaño es más o menos? Con eso ya te puedo decir qué se podría hacer ahí.',
  'busco terreno': 'Entiendo. Y ojo: buscar terreno es justo cuando más conviene revisar antes de comprar, porque ahí se evitan los errores más caros. ¿En qué zona lo estás buscando y qué presupuesto tienes pensado para el terreno?',
  'solo estoy cotizando': `Perfecto, de eso se trata el primer paso. Para darte una referencia que sí te sirva: ¿qué tipo de proyecto tienes en mente y para cuándo lo necesitarías? Si prefieres ver un estimado tú solo, aquí lo puedes hacer: ${COTIZADOR}`,
  'el precio': 'Gracias por decírmelo así de claro. Para ayudarte bien necesito entender algo: ¿con qué lo estás comparando, o qué presupuesto tenías en mente? Con eso te muestro qué se puede hacer en ese rango y qué incluye cada opción, sin letra chica.',
  'presupuesto': PRESUP, 'el presupuesto': PRESUP,
  'los tiempos': TIEMPO, 'el plazo': TIEMPO,
  'tiempos o diseño': 'Claro. ¿Cuál de las dos te quita más el sueño: los tiempos (para cuándo lo necesitas) o el diseño (cómo lo imaginas)? Dime y te respondo hoy mismo.',
  'la confianza': 'Haces bien en preguntarlo, es lo más importante. Esto es lo que puedes pedirnos: ver proyectos terminados, un acuerdo por escrito con alcance, plazos y forma de pago, y avances por etapas que puedas revisar. ¿Qué te daría más tranquilidad para dar el paso?',
  'el diseño o alcance': 'Va, ajustemos eso antes de hablar de plata. ¿Qué es lo que no te convence del alcance, o qué cambiarías? Dímelo con confianza.',
  'terreno o permisos': TERRENO, 'el terreno': TERRENO, 'los trámites': TERRENO,
  'otra cosa': 'Cuéntame sin filtro qué es lo que te frena, aquí lo vemos.',
  'tengo dudas': DUDA, 'tengo una duda': DUDA, 'tengo otra duda': DUDA,
  'cambió algo': 'Gracias por avisarme. ¿Qué cambió: el presupuesto, el terreno, los tiempos o la idea en sí? Con eso ajustamos el plan.',
  'quiero ajustar algo': 'Dale, ajustemos. ¿Qué te gustaría cambiar de lo que revisamos: el alcance, los plazos o la forma de pago?',
  'prefiero chat': CHAT, 'prefiero texto': CHAT, 'prefiero escribir': CHAT, 'por chat': CHAT,
  'sigue en pie': 'Qué bueno saberlo. Para no empezar de cero: ¿qué cambió desde la última vez, ya sea el presupuesto, el plazo o el terreno? Y si te parece, agendamos una llamada corta de 15 minutos esta semana para dejar el siguiente paso claro.',
  'sigo con ustedes': 'Gracias por la confianza, de verdad. ¿Hay algo de la propuesta que quieras ajustar o aclarar antes de dejar lista la fecha de arranque?',
  'reactivemos': RETOMAR, 'retomemos': RETOMAR,
  'sí, veamos': 'Va. Para orientarte sin inventar nada: ¿lo harías con recursos propios, por etapas, o todavía no lo defines? ¿Y cuánto tienes pensado invertir, más o menos?',
  'sí, la quiero': 'Dale, te la preparo con datos del mercado de tu zona. ¿En qué parte de Quito te interesa y para qué: vivienda, inversión o algo comercial?',
  'todo bien': AVANZAR, 'sí, avancemos': AVANZAR, 'listo para avanzar': AVANZAR,
  'lo revisamos hoy': 'Perfecto, hagámoslo hoy. ¿Te queda mejor en la mañana o en la tarde? Lo repasamos punto por punto y sales de la llamada con todo claro.',
  'ya la revisé': 'Genial. ¿Qué te pareció? Dime qué punto quieres aclarar o ajustar (alcance, tiempos o forma de pago) y lo vemos ahora mismo.',
  'reservar videollamada': 'Listo, te reservo el espacio. ¿Qué día y a qué hora te queda mejor? Son 20 minutos y sin ningún compromiso de contratar.',
  'hoy o mañana': 'Dale. ¿Hoy o mañana? Dime la hora que te quede cómoda y la agendo. Son unos 20 minutos, sin compromiso.',
  'esta semana': 'Perfecto. ¿Qué día de esta semana y a qué hora te queda mejor? Te confirmo el espacio.',
  'la próxima semana': 'Va, la próxima semana entonces. ¿Qué día y a qué hora te acomoda? Te lo dejo agendado.',
  'prefiero una llamada': 'Dale, mejor hablando. ¿Qué día y a qué hora te llamo? Dime y lo agendo.',
  'llámame': 'Claro, te llamo. ¿A qué hora te queda mejor, hoy o mañana?',
  'sí, muéstramelo': VER, 'quiero verlas': VER, 'sí, envíalas': VER, 'quiero verlo': VER, 'sí, quiero verlo': VER,
  'te la envío': 'Dale, mándamela por aquí (foto o PDF) y la reviso contigo. Te digo con honestidad en qué se parece a nuestra propuesta y en qué no, sin venderte nada.',
  'envíamela': 'Aquí va. Los 5 errores que más se repiten al planificar un proyecto:\n\n1. Elegir solo por precio sin ver qué incluye.\n2. No definir bien el terreno y los permisos antes de diseñar.\n3. Arrancar sin presupuesto por etapas ni imprevistos.\n4. No dejar por escrito alcance, plazos y forma de pago.\n5. No acordar cómo se revisan los avances de obra.\n\nSi quieres, revisamos tu caso contra esta lista. Cuéntame qué tienes en mente.',
  'sí, envíamela': 'Va. Las tres cosas que conviene revisar al inicio, en cualquier proyecto:\n\n1. Terreno y normativa: qué se puede construir y qué permisos exige, antes de diseñar.\n2. Presupuesto completo: obra, diseño, permisos e imprevistos, por etapas.\n3. Alcance y acuerdo por escrito: qué incluye, plazos, forma de pago y quién dirige la obra.\n\n¿Cuál de las tres tienes menos clara?',
  'solo estoy explorando': 'Perfecto, explorar es lo correcto. Cuéntame qué tienes en mente y en qué zona, y te cuento qué he visto que funciona.',
  'muéstrame': 'Con gusto. Para mostrarte números reales de tu caso necesito dos datos: ¿en qué zona o ciudad sería y de qué tamaño más o menos? Te lo preparo y te lo envío por aquí.',
}
// Por plantilla + botón (tiene prioridad)
const POR_PLANTILLA: Record<string, string> = {
  // ── Proyectos turísticos / Airbnb
  'crm321_turismo_d1_rentabilidad|ya tengo terreno': 'Qué bueno, con el terreno ya hay mucho adelantado. Cuéntame: ¿dónde está, de qué tamaño es y qué tienes pensado hacer (cabañas, hotel, hostal, Airbnb)? Con eso ya te puedo orientar sobre inversión y rentabilidad.',
  'crm321_turismo_d1_rentabilidad|busco terreno': 'Entiendo. Y en turismo la ubicación pesa casi tanto como el proyecto: ahí se gana o se pierde la rentabilidad. ¿En qué zona estás mirando y cuánto tienes pensado invertir en total, más o menos?',
  'crm321_turismo_d1_rentabilidad|solo estoy explorando': 'Perfecto, explorar es lo correcto antes de invertir. Para darte una referencia que sí te sirva: ¿qué tipo de proyecto te imaginas (cabañas, hotel, Airbnb) y en qué zona? Te cuento qué he visto que funciona.',
  'crm321_turismo_d3_numeros|sí, hagámosla': 'Dale. Para armártela necesito tres cosas: ¿dónde sería (zona o ciudad)?, ¿ya tienes el terreno?, y ¿cuánto tienes pensado invertir, más o menos? Con eso te preparo los tres números y te los envío por aquí.',
  'crm321_turismo_d7_pregunta_no|cuéntame': 'En corto: definimos contigo cuánto invertir y qué rentabilidad esperar, diseñamos y construimos por etapas, y abrimos lo antes posible para que empieces a recuperar la inversión. Cuéntame dónde sería y qué tienes en mente y te doy un rango real.',
  // ── Aportantes de terreno
  'crm321_aporte_d1_tu_terreno|te cuento ahora': 'Va. ¿Dónde está el terreno (zona o ciudad), de qué tamaño es y está a tu nombre con las escrituras al día? Con eso te digo con honestidad si encaja para un desarrollo.',
  'crm321_aporte_d1_tu_terreno|prefiero una llamada': 'Dale, mejor hablando. ¿Qué día y a qué hora te llamo? Dime y lo agendo.',
  'crm321_aporte_d1_tu_terreno|solo estoy explorando': 'Perfecto, explorar es lo correcto. Para darte una idea real: ¿dónde está el terreno y de qué tamaño es? Con eso te cuento cómo suele funcionar un aporte y qué conviene mirar antes de decidir.',
  'crm321_aporte_d3_viabilidad|te la envío': 'Dale, mándame la ubicación (el pin de WhatsApp sirve) o la clave catastral y reviso qué se puede construir ahí. Te respondo en cuanto lo tenga.',
  'crm321_aporte_d7_pregunta_no|cuéntame': 'En tres líneas: tú pones el terreno, un desarrollador pone el diseño, la construcción y la venta, y tú recibes una participación o unidades cuando se vende. Lo que recibes y el riesgo dependen del esquema y del proyecto. Cuéntame dónde está tu terreno y de qué tamaño y te explico qué te convendría.',
  'crm321_aporte_d14_esquemas|sí, veamos': 'Va. Cuéntame dónde está el terreno y de qué tamaño, y si prefieres recibir valor en dinero, en unidades o en participación. Con eso vemos qué esquema te conviene.',
  // ── Venta de terreno
  'crm321_venta_d1_datos|te los comparto': 'Va. ¿Dónde está el terreno (zona o ciudad), de qué tamaño es y las escrituras están al día y a tu nombre? Con eso te digo con honestidad cómo lo veo.',
  'crm321_venta_d1_datos|prefiero una llamada': 'Dale, mejor hablando. ¿Qué día y a qué hora te llamo? Dime y lo agendo.',
  'crm321_venta_d1_datos|solo estoy averiguando': 'Sin problema, averiguar es lo correcto. Para darte una referencia útil: ¿dónde está el terreno y de qué tamaño es? Con eso te cuento cómo lo veríamos, sin compromiso.',
  'crm321_venta_d3_valor|sí, hagámoslo': 'Dale. Pásame ubicación (el pin de WhatsApp sirve) o la clave catastral y el tamaño. Reviso el valor del suelo de tu zona y comparables reales, y te cuento con honestidad cómo lo veo.',
  'crm321_venta_d7_que_frena|el precio': 'Hablemos del precio con datos: ¿cuánto pides hoy y en qué te basaste? Reviso el valor del suelo de tu zona y comparables, y te digo con honestidad si está bien o conviene ajustar.',
  'crm321_venta_d7_que_frena|los papeles': 'Entiendo. Los papeles casi siempre se pueden ordenar: ¿qué es lo que falta, escrituras, linderos, impuestos al día? Cuéntame y te digo cómo se resuelve.',
  'crm321_venta_d7_que_frena|el comprador': 'Claro. ¿Qué tipo de comprador esperas: un desarrollador, una persona para construir o un inversionista? Y ¿qué precio tienes en mente? Con eso te digo por dónde moverlo.',
  'crm321_venta_d14_compradores|sí, revisémoslo': 'Va. Cuéntame ubicación, tamaño y si las escrituras están al día, y lo reviso para ver a quién le podría interesar.',
  'crm321_reactiva_pregunta_rapida|sigue en pie': 'Qué bueno saberlo. Cuéntame, ¿qué ha cambiado desde que hablamos y qué te gustaría resolver primero? Con eso te respondo con algo concreto.',
  'crm321_reactiva_pregunta_rapida|ahora no': 'Va, sin presión. Cada proyecto tiene su momento. Yo te escribo más adelante, pero si antes te animas, me dices por aquí y seguimos.',
  'crm321_reactiva_costo_de_esperar|sí, quiero verlo': 'Con gusto. Para mostrártelo con los valores de hoy necesito dos datos: ¿en qué zona o ciudad sería y de qué tamaño más o menos? Te lo preparo y te lo envío por aquí.',
  'crm321_nuevo_d7_pregunta_no|cuéntame': 'En tres líneas: primero revisamos tu idea, el terreno y tu presupuesto; después te damos alcance, plazos y precio por escrito; y construimos por etapas, con avances que puedes ver. El tiempo depende del tipo de proyecto: cuéntame qué tienes en mente y te doy un rango real.',
  'crm321_calificado_d12_duda_comun|cuéntame': 'Lo hacemos así: acuerdo claro por escrito (alcance, precio y forma de pago), avances por etapas con revisión en cada una y comunicación directa conmigo. ¿Qué es lo que más te preocupa que salga distinto a lo esperado?',
}

if (aplicar && rehacer) { const d = await fetch(U + 'recursos_seguimiento?titulo=eq.' + encodeURIComponent('Texto automático'), { method: 'DELETE', headers: H }); console.log('textos automáticos anteriores borrados:', d.status) }
const existentes: { plantilla: string; boton: string | null; titulo: string | null }[] = await (await fetch(U + 'recursos_seguimiento?select=plantilla,boton,titulo', { headers: H })).json()
const ya = new Set((rehacer ? existentes.filter((r) => r.titulo !== 'Texto automático') : existentes).map((r) => `${r.plantilla}|${(r.boton || '').toLowerCase()}`))
const filas: Record<string, unknown>[] = [], pendientes: string[] = []
for (const p of PLANTILLAS_INMO) for (const b of p.botones) {
  const k = b.toLowerCase(), texto = POR_PLANTILLA[`${p.nombre}|${k}`] || POR_BOTON[k]
  if (ya.has(`${p.nombre}|${k}`)) continue
  if (!texto) { pendientes.push(`${p.nombre.replace('crm321_', '')} · «${b}»`); continue }
  filas.push({ plantilla: p.nombre, boton: b, orden: 0, tipo: 'texto', titulo: 'Texto automático', texto, descripcion: texto.slice(0, 300), activo: true })
}
console.log(`${aplicar ? 'APLICANDO' : 'SIMULACRO'}: ${filas.length} textos · ${pendientes.length} botones que necesitan un recurso tuyo`)
if (aplicar) for (let i = 0; i < filas.length; i += 30) {
  const r = await fetch(U + 'recursos_seguimiento', { method: 'POST', headers: H, body: JSON.stringify(filas.slice(i, i + 30)) })
  console.log('lote', i / 30 + 1, r.status, r.ok ? '' : await r.text()); await new Promise((x) => setTimeout(x, 800))
}
console.log('\nNecesitan recurso tuyo (audio, foto o contenido real):\n' + pendientes.map((x) => '- ' + x).join('\n'))
