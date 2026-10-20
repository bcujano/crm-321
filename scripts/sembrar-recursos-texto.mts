// Siembra los recursos de TEXTO de cada botón de las plantillas de seguimiento (lo que se puede resolver con texto o enlaces).
// No pisa lo que ya exista. Lo que exige un audio, foto o PDF tuyo se deja sin recurso y se lista al final.
//   npx tsx --env-file=.env.local scripts/sembrar-recursos-texto.mts            → solo muestra
//   npx tsx --env-file=.env.local scripts/sembrar-recursos-texto.mts --aplicar  → escribe
import { PLANTILLAS_INMO } from '../src/lib/inmo-plantillas-copy'

const aplicar = process.argv.includes('--aplicar')
const U = process.env.NEXT_PUBLIC_SUPABASE_URL + '/rest/v1/', K = process.env.SUPABASE_SERVICE_ROLE_KEY!
const H = { apikey: K, Authorization: 'Bearer ' + K, 'Content-Type': 'application/json', Prefer: 'return=minimal' }

const DRIVE = 'https://drive.google.com/drive/folders/1AXJD4ByTIAUF2wGuHOGH2ilZ30Cc8THV'
const COTIZADOR = 'https://cotiza.321archlab.com'
const AGENDA = 'Perfecto. Dime qué día y en qué horario te queda mejor (mañana o tarde) y te confirmo el espacio. Es una llamada corta y sin compromiso.'
const AVANZAR = 'Excelente. Entonces el siguiente paso es confirmar la propuesta y fijar la fecha de arranque. Dime qué día te queda mejor para una llamada corta y lo dejamos listo esta semana.'
const RETOMAR = 'Perfecto, retomemos. Tengo guardado lo que ya definimos, así que no empezamos de cero. ¿Qué cambió desde entonces (presupuesto, plazo, terreno)? Si quieres, agendamos una llamada corta para dejar el siguiente paso definido.'
const VER = `Aquí tienes proyectos nuestros como referencia: ${DRIVE}\nCuando los veas, dime cuál se parece más a lo tuyo y qué te gustaría que tuviera el tuyo.`
const PAUSA = 'Perfecto, sin presión: cada proyecto tiene su momento. Te escribo más adelante con algo útil, y si antes quieres retomar, escríbeme por aquí cuando quieras.'
const CHAT = 'Claro, seguimos por aquí. Cuéntame cómo vas y avanzamos a tu ritmo.'

// Por texto exacto del botón (minúsculas)
const POR_BOTON: Record<string, string> = {
  'ya no me interesa': 'Entendido, no te escribiré más por este medio. Gracias por tu tiempo; si algún día retomas tu proyecto, aquí estoy. Éxitos.',
  'no más mensajes': 'Entendido, no te escribiré más por este medio. Gracias por tu tiempo; si algún día retomas tu proyecto, aquí estoy. Éxitos.',
  'ya no lo haré': 'Gracias por contármelo; a veces los planes cambian y está bien. Si algún día lo retomas, aquí estoy.',
  'ahora no': PAUSA, 'más adelante': PAUSA, 'ya no por ahora': PAUSA, 'lo pausé': PAUSA,
  'más tarde': 'Sin apuro. Cuando quieras que te cuente la idea, escríbeme por aquí y te la comparto.',
  'aún no': 'Sin problema. Cuando la revises me dices y resolvemos cualquier duda; si prefieres, te la explico punto por punto por aquí o en una llamada corta.',
  'necesito más tiempo': 'Es una decisión importante: tómate el tiempo que necesites. Si algo te ayuda a decidir (un número, una duda, una comparación), dímelo y lo preparo. Te escribo en unos días, con calma.',
  'ya tengo terreno': 'Genial, tener el terreno ya adelanta mucho. Para orientarte bien: ¿en qué zona o ciudad está y qué tamaño tiene, aproximadamente?',
  'busco terreno': 'Entendido. Buscar terreno es el paso donde más conviene asesorarse antes de comprar. ¿En qué zona lo estás buscando y qué presupuesto tienes pensado para el terreno?',
  'solo estoy cotizando': `Perfecto, cotizar es el primer paso. Para darte una referencia útil: ¿qué tipo de proyecto tienes en mente y para cuándo lo necesitarías? Si prefieres una estimación sin hablar con nadie, puedes usar ${COTIZADOR}`,
  'el precio': 'Gracias por decirlo con franqueza. Para ayudarte bien: ¿con qué estás comparando el precio, o qué presupuesto tienes pensado? Con eso te muestro qué se puede hacer en ese rango y qué incluye cada opción, sin letra chica.',
  'presupuesto': 'Gracias por decirlo con franqueza. ¿Qué presupuesto tienes pensado? Con eso te muestro qué se puede hacer en ese rango y qué incluye cada opción, sin letra chica.',
  'el presupuesto': 'Gracias por decirlo con franqueza. ¿Qué presupuesto tienes pensado? Con eso te muestro qué se puede hacer en ese rango y qué incluye cada opción, sin letra chica.',
  'los tiempos': 'Entendido, el plazo suele ser clave. ¿Para qué fecha lo necesitarías y qué es lo que lo hace urgente? Con eso te digo con honestidad qué es viable y qué no.',
  'el plazo': 'Entendido, el plazo suele ser clave. ¿Para qué fecha lo necesitarías y qué es lo que lo hace urgente? Con eso te digo con honestidad qué es viable y qué no.',
  'tiempos o diseño': 'Claro. Cuéntame cuál de las dos te preocupa más: ¿los tiempos (fecha en la que lo necesitas) o el diseño (cómo lo imaginas)? Con eso te respondo hoy mismo.',
  'la confianza': 'Es lo más importante y es justo preguntarlo. Lo que puedes pedirnos: proyectos terminados que puedas ver, un acuerdo claro por escrito con alcance, plazos y forma de pago, y avances por etapas. ¿Qué te daría más tranquilidad para avanzar?',
  'el diseño o alcance': 'Claro, definamos bien qué incluye. Cuéntame qué es lo que no te convence o qué cambiarías del alcance, y lo ajustamos antes de hablar de números.',
  'terreno o permisos': 'Buen punto: terreno y permisos definen casi todo. ¿Ya tienes el terreno y en qué zona está? Con eso te explico qué se puede construir allí y qué trámites aplican.',
  'el terreno': 'Buen punto: el terreno define casi todo. ¿Ya lo tienes y en qué zona está? Con eso te explico qué se puede construir allí y qué trámites aplican.',
  'los trámites': 'Buen punto: los permisos pesan mucho. ¿En qué zona está el terreno? Con eso te explico qué se puede construir allí y qué trámites aplican.',
  'otra cosa': 'Cuéntame con confianza qué es lo que te frena y lo vemos por aquí.',
  'tengo dudas': 'Claro, dime cuál es tu duda por aquí y la resolvemos.', 'tengo una duda': 'Claro, dime cuál es tu duda por aquí y la resolvemos.', 'tengo otra duda': 'Claro, dime cuál es tu duda por aquí y la resolvemos.',
  'cambió algo': 'Gracias por contármelo. ¿Qué cambió: el presupuesto, el terreno, los tiempos o la idea? Con eso ajustamos el plan.',
  'quiero ajustar algo': 'Perfecto, ajustemos. ¿Qué te gustaría cambiar de lo que revisamos: alcance, plazos o forma de pago?',
  'prefiero chat': CHAT, 'prefiero texto': CHAT, 'prefiero escribir': CHAT, 'por chat': CHAT,
  'sigue en pie': 'Qué bueno. Para avanzar bien: ¿qué cambió desde la última vez (presupuesto, plazo, terreno) y cuál sería el siguiente paso que te ayudaría? Si prefieres, agendamos una llamada corta de 15 minutos esta semana.',
  'sigo con ustedes': 'Gracias por la confianza. Para avanzar: ¿hay algún punto de la propuesta que quieras ajustar o aclarar antes de dejar lista la fecha de arranque?',
  'reactivemos': RETOMAR, 'retomemos': RETOMAR,
  'sí, veamos': 'Va. Para orientarte sin inventar nada: ¿el proyecto sería con recursos propios, por etapas, o aún no lo defines? ¿Y cuánto tienes pensado invertir?',
  'sí, la quiero': 'Perfecto, te preparo una lectura corta con datos del mercado. ¿En qué zona de Quito te interesa y para qué tipo de proyecto (vivienda, inversión, comercial)?',
  'todo bien': AVANZAR, 'sí, avancemos': AVANZAR, 'listo para avanzar': AVANZAR,
  'lo revisamos hoy': 'Perfecto, hagámoslo hoy. ¿A qué hora te queda mejor, en la mañana o en la tarde? Lo revisamos punto por punto y dejamos todo claro.',
  'ya la revisé': 'Genial. ¿Qué te pareció? Dime qué punto te gustaría aclarar o ajustar (alcance, tiempos o forma de pago) y lo vemos ahora.',
  'reservar videollamada': AGENDA, 'hoy o mañana': AGENDA, 'esta semana': AGENDA, 'la próxima semana': AGENDA, 'prefiero una llamada': AGENDA,
  'llámame': 'Claro, te llamo. ¿A qué hora te queda mejor, hoy o mañana?',
  'sí, muéstramelo': VER, 'quiero verlas': VER, 'sí, envíalas': VER, 'quiero verlo': VER,
  'sí, quiero verlo': VER,
  'te la envío': 'Perfecto, envíamela por aquí (foto o PDF) y la reviso contigo: te digo con honestidad en qué se parece a nuestra propuesta y en qué no.',
  'envíamela': 'Aquí van los 5 errores que más se repiten al planificar un proyecto:\n1. Elegir solo por precio sin ver qué incluye cada propuesta.\n2. No definir bien el terreno y los permisos antes de diseñar.\n3. Arrancar sin un presupuesto por etapas, con imprevistos incluidos.\n4. No tener por escrito el alcance, los plazos y la forma de pago.\n5. No acordar cómo se revisan los avances de la obra.\nSi quieres, revisamos tu caso contra esta lista: cuéntame qué tienes en mente.',
  'sí, envíamela': 'Las tres cosas que conviene revisar al inicio de cualquier proyecto:\n1. Terreno y normativa: qué se puede construir (uso de suelo, altura, ocupación) y qué permisos exige, antes de diseñar.\n2. Presupuesto completo: obra, diseño, permisos e imprevistos, por etapas.\n3. Alcance y acuerdo por escrito: qué incluye, plazos, forma de pago y quién dirige la obra.\n¿Cuál de las tres tienes menos clara?',
  'muéstrame': 'Con gusto. Para mostrártelo con números reales de tu caso necesito dos datos: ¿en qué zona o ciudad sería y de qué tamaño aproximado? Te lo preparo y te lo envío por aquí.',
}
// Por plantilla + botón (tiene prioridad)
const POR_PLANTILLA: Record<string, string> = {
  'crm321_reactiva_costo_de_esperar|sí, quiero verlo': 'Con gusto. Para mostrártelo con los valores de hoy necesito dos datos: ¿en qué zona o ciudad sería y de qué tamaño aproximado? Te lo preparo y te lo envío por aquí.',
  'crm321_nuevo_d7_pregunta_no|cuéntame': 'En tres líneas: 1) revisamos tu idea, el terreno y tu presupuesto; 2) te damos alcance, plazos y precio por escrito; 3) construimos por etapas, con avances que puedes ver. El tiempo depende del tipo de proyecto: cuéntame qué tienes en mente y te doy un rango real.',
  'crm321_calificado_d12_duda_comun|cuéntame': 'Lo hacemos así: acuerdo claro por escrito (alcance, precio y forma de pago), avances por etapas con revisión en cada una y comunicación directa contigo. ¿Qué es lo que más te preocupa que salga distinto a lo esperado?',
}

const existentes: { plantilla: string; boton: string | null }[] = await (await fetch(U + 'recursos_seguimiento?select=plantilla,boton', { headers: H })).json()
const ya = new Set(existentes.map((r) => `${r.plantilla}|${(r.boton || '').toLowerCase()}`))
const filas: Record<string, unknown>[] = [], pendientes: string[] = []
for (const p of PLANTILLAS_INMO) for (const b of p.botones) {
  const k = b.toLowerCase(), texto = POR_PLANTILLA[`${p.nombre}|${k}`] || POR_BOTON[k]
  if (ya.has(`${p.nombre}|${k}`)) continue
  if (!texto) { pendientes.push(`${p.nombre.replace('crm321_', '')} · «${b}»`); continue }
  filas.push({ plantilla: p.nombre, boton: b, orden: 0, tipo: 'texto', titulo: 'Texto automático', texto, descripcion: texto.slice(0, 300), activo: true })
}
console.log(`${aplicar ? 'APLICANDO' : 'SIMULACRO'}: ${filas.length} textos nuevos · ${pendientes.length} botones que necesitan un recurso tuyo`)
if (aplicar) for (let i = 0; i < filas.length; i += 30) {
  const r = await fetch(U + 'recursos_seguimiento', { method: 'POST', headers: H, body: JSON.stringify(filas.slice(i, i + 30)) })
  console.log('lote', i / 30 + 1, r.status, r.ok ? '' : await r.text()); await new Promise((x) => setTimeout(x, 800))
}
console.log('\nNecesitan recurso tuyo (audio, foto o contenido real):\n' + pendientes.map((x) => '- ' + x).join('\n'))
