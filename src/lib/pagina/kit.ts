// Kit de IA inmobiliaria (regalo de bienvenida de la página personal, doc 35 §17). Cuentas de las mini apps: fórmulas estándar
// sobre los datos que escribe la persona. Ningún número sale de un modelo de lenguaje ni de un dato que no haya escrito (regla C).
// Byron, 2026-10-28: «un kit, mucha IA inmobiliaria… súper útil para el visitante… htmls deben ser mini apps».

const r2 = (n: number) => Math.round(n * 100) / 100

/** Crédito con cuota fija (sistema francés). Tasa anual nominal en %, plazo en años. */
export function credito(monto: number, tasaAnualPct: number, anios: number) {
  if (!(monto > 0) || !(anios > 0) || tasaAnualPct < 0) return null
  const n = Math.round(anios * 12)
  const i = tasaAnualPct / 100 / 12
  const cuota = i === 0 ? monto / n : (monto * i) / (1 - Math.pow(1 + i, -n))
  const total = cuota * n
  // Ingreso con el que la cuota no pasa del 30 % (la regla que usan los bancos para precalificar).
  return { cuota: r2(cuota), meses: n, total: r2(total), intereses: r2(total - monto), ingresoMinimo: r2(cuota / 0.3) }
}

/** Rentabilidad de comprar para arrendar. Gastos anuales: alícuota, predial, mantenimiento, seguro. Meses vacíos al año. */
export function arriendo(precio: number, arriendoMes: number, gastosAnio: number, mesesVacios: number) {
  if (!(precio > 0) || !(arriendoMes > 0)) return null
  const meses = Math.max(0, Math.min(12, 12 - (mesesVacios || 0)))
  const bruto = arriendoMes * 12
  const neto = arriendoMes * meses - (gastosAnio || 0)
  return { brutaPct: r2((bruto / precio) * 100), netaPct: r2((neto / precio) * 100), netoAnio: r2(neto), aniosRecuperar: neto > 0 ? r2(precio / neto) : null }
}

/** Cuánto se puede pagar por un terreno (método residual): lo que se vende menos lo que cuesta construir y la ganancia buscada. */
export function terreno(m2Vendibles: number, precioVentaM2: number, m2Construidos: number, costoConstruccionM2: number, otrosPct: number, gananciaPct: number) {
  if (!(m2Vendibles > 0) || !(precioVentaM2 > 0) || !(m2Construidos > 0) || !(costoConstruccionM2 > 0)) return null
  const ventas = m2Vendibles * precioVentaM2
  const obra = m2Construidos * costoConstruccionM2
  const otros = obra * ((otrosPct || 0) / 100)
  const ganancia = ventas * ((gananciaPct || 0) / 100)
  const maximo = ventas - obra - otros - ganancia
  return { ventas: r2(ventas), obra: r2(obra), otros: r2(otros), ganancia: r2(ganancia), maximo: r2(maximo), sale: maximo > 0 }
}

/** Prompts de IA para el día a día inmobiliario (para ChatGPT, Claude o Gemini). {llaves} = lo que cambia cada uno. */
export const PROMPTS: { grupo: string; titulo: string; prompt: string }[] = [
  { grupo: 'Captar y publicar', titulo: 'Descripción que vende', prompt: 'Eres un redactor inmobiliario experto en Ecuador. Escribe la descripción de este inmueble para un portal: {tipo, sector, m², dormitorios, baños, parqueaderos, extras}. Empieza por el beneficio principal para quien vive ahí, no por los metros. Máximo 120 palabras, sin exagerar ni inventar datos que no te di. Termina con una invitación a agendar la visita.' },
  { grupo: 'Captar y publicar', titulo: 'Título para el anuncio', prompt: 'Dame 10 títulos de máximo 60 caracteres para anunciar {inmueble} en {sector}. Cinco que destaquen la ubicación y cinco el estilo de vida. Sin signos de exclamación ni palabras como «espectacular».' },
  { grupo: 'Captar y publicar', titulo: 'Guion de reel del inmueble', prompt: 'Escribe el guion de un reel vertical de 30 segundos para mostrar {inmueble}. Divide en tomas de 3 a 5 segundos: qué se graba, el texto en pantalla y lo que se dice. La primera toma debe enganchar en 2 segundos. Cierra con: «Escríbeme por WhatsApp para visitarlo».' },
  { grupo: 'Captar y publicar', titulo: 'Carta para captar propietarios', prompt: 'Escribe un mensaje corto y respetuoso para el dueño de un inmueble en {sector} que podría querer vender. Explica en dos frases cómo lo vendería yo (fotos profesionales, anuncios segmentados, filtro de compradores) y propón una visita de 20 minutos. Nada de presión.' },
  { grupo: 'Atender y convencer', titulo: 'Respuesta a «está muy caro»', prompt: 'Un cliente me dice que {inmueble} a {precio} está caro. Dame tres respuestas distintas que no bajen el precio de entrada: una que compare con lo que cuesta construir hoy, una que muestre el costo de seguir arrendando y una que pregunte qué presupuesto tiene. Tono cercano, máximo 3 frases cada una.' },
  { grupo: 'Atender y convencer', titulo: 'Calificar a un interesado', prompt: 'Dame 6 preguntas cortas para WhatsApp que me ayuden a saber si un interesado en {tipo de inmueble} está listo para comprar: presupuesto, forma de pago, plazo, quién decide y para qué lo quiere. Que suenen a conversación, no a formulario.' },
  { grupo: 'Atender y convencer', titulo: 'Preparar una visita', prompt: 'Voy a mostrar {inmueble} a {perfil del cliente}. Hazme una lista de lo que debo destacar en cada ambiente según lo que le importa a ese perfil, las tres objeciones más probables y cómo responderlas.' },
  { grupo: 'Atender y convencer', titulo: 'Seguimiento sin presión', prompt: 'Escribe tres mensajes de seguimiento para alguien que vio {inmueble} hace {días} y no ha respondido. Cada uno debe aportar algo nuevo (un dato del sector, una foto que no vio, una pregunta útil) y no sonar a cobranza.' },
  { grupo: 'Analizar', titulo: 'Análisis de un sector', prompt: 'Actúa como analista inmobiliario. Con lo que sabes de {sector, ciudad}, dime: para qué tipo de comprador es, qué tiene cerca, qué lo hace atractivo y qué riesgos tiene. Distingue lo que sabes con certeza de lo que debo confirmar en el Municipio o con datos locales.' },
  { grupo: 'Analizar', titulo: 'Comparar dos inmuebles', prompt: 'Compara estos dos inmuebles para un {perfil}: A) {datos} y B) {datos}. Hazme una tabla con precio por m², ubicación, estado, gastos mensuales y potencial de arriendo, y dime cuál recomendarías y por qué. No inventes datos que no te di.' },
  { grupo: 'Analizar', titulo: 'Leer un informe técnico', prompt: 'Te pego el texto de {informe de regulación metropolitana, avalúo o escritura}. Explícamelo en lenguaje simple: qué se puede construir, qué limita el uso, qué deudas o cargas aparecen y qué debo preguntar antes de comprar.' },
  { grupo: 'Vender más', titulo: 'Plan de contenido del mes', prompt: 'Soy agente inmobiliario en {ciudad} y vendo {tipo de inmuebles}. Hazme un calendario de 12 publicaciones para un mes en Instagram: 4 de inmuebles, 4 de consejos para compradores y 4 que muestren quién soy. Para cada una: idea, formato (reel, carrusel o foto) y el texto.' },
  { grupo: 'Vender más', titulo: 'Anuncio para Meta', prompt: 'Escribe tres versiones de anuncio para Facebook e Instagram de {proyecto o inmueble} dirigido a {público}. Cada una con texto principal (máximo 125 caracteres), título (máximo 40) y la acción: escribir por WhatsApp. Una enfocada en precio, otra en ubicación y otra en estilo de vida.' },
  { grupo: 'Vender más', titulo: 'Pedir referidos', prompt: 'Escribe un mensaje para un cliente que compró conmigo hace {tiempo}: le pregunto cómo le va y le pido, sin incomodar, que me recomiende si conoce a alguien buscando. Máximo 4 líneas.' },
  { grupo: 'Vender más', titulo: 'Tu presentación de 30 segundos', prompt: 'Ayúdame a escribir cómo me presento en 30 segundos como {tu rol} en {ciudad}: a quién ayudo, con qué problema y qué me hace distinto. Dame tres versiones: una para una reunión, una para mi bio de Instagram y una para el inicio de un video.' },
]
