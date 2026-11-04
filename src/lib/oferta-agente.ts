// Oferta vigente en el agente de WhatsApp de 321 (Black Friday de cargotectura, Byron 2026-11-03). Parte pura: textos y control fijo.
// Los datos llegan en vivo de la reserva del Catálogo 321 (lib/oferta-agente-servidor.ts, la misma función que /api/publico/reserva);
// aquí no hay ningún número escrito. Si falta un dato, la frase que lo usa no aparece (regla C).
// Reglas de Byron que se cumplen aquí, sin IA: nunca «IA» (se dice «sistema propio»), «cupos» y nunca «turnos», la oferta se menciona
// una vez a cada lead de cargotectura y sin presionar, a quien escribe «BLACK» se le responde enseguida con el resumen y el enlace,
// con los cupos agotados la oferta se cierra («se agotó», sin segunda tanda), terminada no se menciona, nunca se prometen bonos ni
// fechas que no estén en la oferta, y a quien no tiene terreno no se le promete ninguna fecha.

export type Oferta = {
  nombre: string
  hasta: Date
  monto: number // lo que se paga por la reserva
  valor: number // lo que vale la reserva en la oferta (se descuenta del total al firmar)
  diasFirma: number | null
  reembolso: string | null
  cuposTotal: number | null
  cuposQuedan: number | null
  cuposUnidad: string | null // en qué se cuentan los cupos («contenedor»)
  mesFabricacion: string | null
  plazos: string | null // la promesa de plazos con su condición, tal cual
  bonos: { texto: string; precio: string | null; condicion: string | null }[] // precio del catálogo (/api/publico/precios), nunca a mano
  precio2027: string | null
  enlace: string
}

export type EstadoOferta =
  | { estado: 'apagada' } // interruptor del Panel de Control apagado: el agente sigue como siempre
  | { estado: 'sin_dato'; falta: string[] } // encendido, pero la reserva no trae la oferta completa: no se menciona
  | { estado: 'vencida'; oferta: Oferta }
  | { estado: 'agotada'; oferta: Oferta } // se acabaron los cupos: la oferta se cierra antes de la fecha
  | { estado: 'vigente'; oferta: Oferta }

export type LeadOferta = { id?: string; nombre?: string | null; cargotectura?: boolean | null; tiene_terreno?: boolean | null; presupuesto_estimado?: number | string | null; temperature?: string | null; stage?: string | null } | null

const num = (v: unknown) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v))
const txt = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null)
const usd = (n: number) => '$' + (Number.isInteger(n) ? n.toLocaleString('es-EC').replace(/,/g, '.') : n.toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 }))

/** Fecha de fin: «2026-11-27» se entiende como ese día a las 23:59:59 de Ecuador (UTC−5, sin horario de verano). */
export function fechaFin(v: unknown): Date | null {
  const s = txt(v)
  if (!s) return null
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(s) ? `${s}T23:59:59-05:00` : s)
  return Number.isNaN(d.getTime()) ? null : d
}

/** Arma la oferta desde la reserva. Acepta los nombres acordados con la sesión de la página (docs/handoff/agente-whatsapp.md). */
export function armarOferta(reserva: { monto?: unknown; dias?: unknown; reembolso?: unknown; promo?: unknown } | null, enlace: string, ahora = new Date()): Exclude<EstadoOferta, { estado: 'apagada' }> {
  const p = (reserva?.promo && typeof reserva.promo === 'object' ? reserva.promo : null) as Record<string, unknown> | null
  if (!reserva || !p) return { estado: 'sin_dato', falta: [!reserva ? 'reserva' : 'promo'] }
  // Byron la cerró antes de tiempo (`cerrada`, bf-web): no se menciona y nunca se dice que «terminó el 27».
  if (p.cerrada === true) return { estado: 'sin_dato', falta: ['cerrada por Byron'] }
  // `termina` (lib/oferta-reserva.ts) es EXCLUSIVO: 2026-11-28T00:00-05:00 → el último instante es el 27-nov 23:59:59.
  const termina = fechaFin(p.termina)
  const hasta = termina ? new Date(termina.getTime() - 1) : fechaFin(p.hasta ?? p.fin ?? p.fecha_fin)
  const empieza = fechaFin(p.empieza)
  const monto = num(p.monto_reserva ?? reserva.monto)
  const valor = num(p.valor_reserva ?? p.valor ?? p.monto_promo)
  const falta = [!hasta && 'fecha de fin', !monto && 'monto de la reserva', !valor && 'valor de la reserva en la oferta'].filter(Boolean) as string[]
  if (falta.length || !hasta || !monto || !valor) return { estado: 'sin_dato', falta }
  if (empieza && ahora.getTime() < empieza.getTime()) return { estado: 'sin_dato', falta: ['todavía no empieza'] }
  const oferta: Oferta = {
    nombre: (txt(p.nombre) || 'Black Friday').replace(/\s+de\s+cargotectura$/i, ''),
    hasta, monto, valor,
    diasFirma: num(p.dias_firma ?? reserva.dias),
    reembolso: txt(p.texto_reserva) || txt(p.reembolso) || txt(reserva.reembolso),
    cuposTotal: num(p.cupos ?? p.cupos_total),
    cuposQuedan: p.cupos_llenos === true ? 0 : num(p.cupos_quedan),
    cuposUnidad: txt(p.cupos_unidad),
    mesFabricacion: txt(p.cupos_mes ?? p.mes_fabricacion),
    plazos: txt(p.plazos),
    bonos: (Array.isArray(p.bonos) ? p.bonos : []).map((b) => (b && typeof b === 'object' ? b : {}) as Record<string, unknown>)
      .map((b) => ({ texto: txt(b.texto) || '', precio: txt(b.precio) || txt(b.etiqueta), condicion: txt(b.condicion) })).filter((b) => b.texto),
    precio2027: txt(p.precio_siguiente ?? p.precio_2027),
    enlace,
  }
  if (ahora.getTime() > hasta.getTime()) return { estado: 'vencida', oferta }
  return p.cupos_llenos === true ? { estado: 'agotada', oferta } : { estado: 'vigente', oferta }
}

/** «viernes 27 de noviembre a las 23:59» en hora de Ecuador. */
export function cierreTexto(d: Date) {
  const f = new Intl.DateTimeFormat('es-EC', { timeZone: 'America/Guayaquil', weekday: 'long', day: 'numeric', month: 'long' }).format(d).replace(',', '')
  const h = new Intl.DateTimeFormat('es-EC', { timeZone: 'America/Guayaquil', hour: '2-digit', minute: '2-digit', hour12: false }).format(d)
  return `${f} a las ${h}`
}

/** El resumen corto que va al cliente. Sin terreno: sin fechas de fabricación. Cada frase aparece solo si su dato existe. */
export function resumenOferta(o: Oferta, opts: { sinTerreno?: boolean } = {}) {
  const partes = [`${o.nombre} de cargotectura: tu reserva de ${usd(o.monto)} vale ${usd(o.valor)}; se descuentan ${usd(o.valor)} del valor de tu proyecto al firmar.`]
  if (opts.sinTerreno) partes.push('Te congela el precio, y la fecha de fabricación se define cuando tengas el terreno.')
  else partes.push('Los cupos son limitados.')
  partes.push(`La reserva cierra el ${cierreTexto(o.hasta)}.`)
  if (o.precio2027) partes.push(o.precio2027)
  partes.push(`Arma tu proyecto y reserva aquí: ${o.enlace}`)
  return partes.join(' ')
}

// ── Qué dijo el cliente ──
const PREGUNTA = /\bblack\b|black\s*friday|\bpromo(ci[oó]n)?\b|\boferta\b|\bdescuento\b|\bcupos?\b/i
const RESERVAR = /\breserv(a|ar|o|e|ar[ée]|amos)\b|\bseparar\s+(el\s+|mi\s+)?cupo\b|c[oó]mo\s+(pago|pagar|deposito|transfiero)|\bquiero\s+(pagar|firmar)\b|link\s+de\s+pago/i
export const preguntaPorOferta = (m: string) => PREGUNTA.test(m || '') || RESERVAR.test(m || '')
export const pideReservar = (m: string) => RESERVAR.test(m || '')

// ── Qué dice la respuesta ──
const MENCION = /black\s*friday|vale\s+\$\s?1[.,]?200|\breserva\b[^.!?\n]{0,60}\bvale\b|\bcupos?\b[^.!?\n]{0,40}(diciembre|fabricaci[oó]n)|precio\s+2026/i
export const mencionaOferta = (t: string) => MENCION.test(t || '')
// Después de la oferta, además de la mención, fuera todo lo que suene a promoción: segunda tanda, descuentos, precio especial o congelado.
const TERMINADA = new RegExp(MENCION.source + String.raw`|segunda\s+tanda|\bpromo(ci[oó]n)?\b|\bdescuento|precio\s+(especial|congelado)|congel\w*\s+(el|tu)\s+precio|\bcupos?\b`, 'i')

// Un punto seguido de algo que no es espacio («$1.200», un enlace) no corta la oración.
const oraciones = (t: string) => t.match(/(?:[^.!?\n]|[.!?](?=\S))+[.!?]*[ \t]*|\n+/g) || [t]
const quitarOraciones = (t: string, re: RegExp) => oraciones(t).filter((o) => !re.test(o)).join('').replace(/\s{2,}/g, ' ').trim()

/** Cómo se nombra a Byron (Byron, 2026-11-03). */
export const BYRON = 'CBR. Byron Cujano, empresario, constructor y CEO de 321 Soluciones Inmobiliarias'
const PROMESA = /\b(gratis|de regalo|regal\w*|sin costo|sin cargo|bonos?|cortes[ií]a|obsequi\w*|sin comisi[oó]n|te incluimos)\b/i
const FECHA_PROMETIDA = /\b(entreg\w*|list[oa]s?|fabric\w*|arranc\w*|empez\w*|instal\w*)\b[^.!?\n]{0,50}\b(diciembre|enero|febrero|marzo|navidad|\d+\s*(semanas|d[ií]as|meses))\b|\b(diciembre|enero)\b[^.!?\n]{0,40}\b(entreg\w*|list[oa]s?|fabric\w*)\b|\b(toma|tarda|demora|dura|en un plazo de)\b[^.!?\n]{0,25}\b\d+(\s*(a|y|-)\s*\d+)?\s*(semanas|d[ií]as|meses)\b/i

/** Plazos y fechas prometidas (Byron, 2026-11-03): sin terreno, ninguna; con terreno, solo las palabras de fecha que trae la oferta. */
export function quitarFechasPrometidas(texto: string, permitidas: string[], sinTerreno: boolean): { texto: string; quitado: boolean } {
  const ok = permitidas.map((f) => f.toLowerCase()).filter((f) => f.length > 4)
  const ajena = (s: string) => FECHA_PROMETIDA.test(s) && (sinTerreno || !ok.some((f) => s.toLowerCase().includes(f)))
  if (!oraciones(texto).some(ajena)) return { texto, quitado: false }
  return { texto: oraciones(texto).filter((s) => !ajena(s)).join('').replace(/\s{2,}/g, ' ').trim(), quitado: true }
}

/**
 * Control fijo de la respuesta del agente (lo llama el supervisor en vivo, antes de enviar). Devuelve el texto final y por qué cambió.
 * Con el interruptor apagado no toca nada.
 */
export function controlarOferta(a: { texto: string; mensajeCliente: string; estado: EstadoOferta; lead: LeadOferta; yaMencionada: boolean }): { texto: string; motivos: string[]; mencionada: boolean } {
  const motivos: string[] = []
  let t = a.texto
  if (a.estado.estado === 'apagada') return { texto: t, motivos, mencionada: false }

  if (a.estado.estado !== 'vigente') {
    // Terminada (Byron, 2026-11-03: desde el 28-nov 00:00 «se borra, y nada de promos ni nada»), agotada (se acabaron los cupos) o la
    // reserva ya no trae la promo: ninguna mención, ni segunda tanda ni precios especiales. Si el cliente pregunta, se le dice y se sigue normal.
    if (TERMINADA.test(t)) {
      const limpio = quitarOraciones(t, TERMINADA)
      t = limpio.length >= 8 ? limpio : 'Cuéntame, ¿qué proyecto tienes en mente y en qué zona sería?'
      motivos.push({ vencida: 'La oferta ya terminó', agotada: 'La oferta se agotó', sin_dato: 'La reserva ya no trae la oferta' }[a.estado.estado] + ': se quitó la mención')
    }
    if (PREGUNTA.test(a.mensajeCliente || '') && !/\b(termin|finaliz|agot|ya no est)/i.test(t)) {
      const aviso = a.estado.estado === 'vencida' ? `La promoción ${a.estado.oferta.nombre} terminó el ${cierreTexto(a.estado.oferta.hasta).replace(/ a las .*/, '')}.`
        : a.estado.estado === 'agotada' ? `${a.estado.oferta.nombre} se agotó: ya se tomaron todos los cupos.` : 'Esa promoción ya no está vigente.'
      t = `${aviso} ${t}`.trim()
      motivos.push('Preguntó por la promoción cerrada: se le dijo que terminó')
    }
    return { texto: t, motivos, mencionada: false }
  }

  // Reglas de voz de Byron (IA, cupos, tandas, su título): las mismas aquí, en el setter y en las respuestas de redes.
  const v = reglasDeVoz(t)
  t = v.texto; motivos.push(...v.motivos)

  const o = a.estado.oferta
  const sinTerreno = a.lead?.tiene_terreno === false
  const pregunto = preguntaPorOferta(a.mensajeCliente)

  // Fechas: sin terreno, ninguna. Con terreno, solo las de la oferta (el mes de los cupos y lo que digan sus plazos).
  const fechasOferta = [o.mesFabricacion || '', ...((o.plazos || '').toLowerCase().match(/\p{L}+/gu) || [])].filter((f) => f.length > 4).map((f) => f.toLowerCase())
  const fechaAjena = (s: string) => FECHA_PROMETIDA.test(s) && (sinTerreno || !fechasOferta.some((f) => s.toLowerCase().includes(f)))
  if (oraciones(t).some(fechaAjena)) {
    const limpio = oraciones(t).filter((s) => !fechaAjena(s)).join('').replace(/\s{2,}/g, ' ').trim()
    t = limpio.length >= 8 ? limpio : resumenOferta(o, { sinTerreno })
    motivos.push(sinTerreno ? 'Sin terreno: se quitó la fecha prometida' : 'Fecha que no está en la oferta: quitada')
  }

  // Bonos: solo los de la oferta. Una promesa de algo gratis o de regalo que no corresponde a ningún bono se quita.
  const clave = (x: string) => x.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  const palabrasBonos = new Set(['reserva', ...o.bonos.flatMap((b) => clave(b.texto).match(/[a-z]{6,}/g) || [])])
  const bonoAjeno = (s: string) => PROMESA.test(s) && !(clave(s).match(/[a-z]{6,}/g) || []).some((w) => palabrasBonos.has(w))
  if (oraciones(t).some(bonoAjeno)) {
    const limpio = oraciones(t).filter((s) => !bonoAjeno(s)).join('').replace(/\s{2,}/g, ' ').trim()
    if (limpio.length >= 8) { t = limpio; motivos.push('Bono que no está en la oferta: quitado') }
  }

  // Preguntó por la oferta (BLACK, promoción, reservar): valor, cierre, precio 2027 y enlace van siempre, enseguida.
  if (pregunto) {
    const tieneValor = new RegExp(String.raw`vale\s+\$\s?` + String(o.valor).replace(/\B(?=(\d{3})+$)/g, '[.,]?'), 'i').test(t)
    if (!tieneValor) {
      // El resumen completo va primero; del texto del agente se quita lo que el resumen ya dice (reserva, cupos, precio, fechas, enlace).
      const repetido = new RegExp(MENCION.source + String.raw`|\b(reserv\w*|cupos?|precio\s+20\d\d|fecha de (fabricaci|entrega)\w*)\b|` + escapar(o.enlace), 'i')
      const resto = quitarOraciones(t, repetido)
      t = `${resumenOferta(o, { sinTerreno })}${resto ? `\n\n${resto}` : ''}`
      motivos.push('Preguntó por la oferta: se agregó el resumen con el enlace')
    } else {
      // El texto del precio 2027 de la oferta reemplaza la versión corta del agente («aseguras el precio 2026»): nunca dos veces.
      if (o.precio2027 && !/2027/.test(t) && /precio\s+2026/i.test(t)) t = quitarOraciones(t, /precio\s+2026/i)
      const faltan = [
        !/(cierra|hasta el)[^.!?\n]{0,40}\d{1,2} de \w+/i.test(t) ? `La reserva cierra el ${cierreTexto(o.hasta)}.` : '',
        o.precio2027 && !/2027/.test(t) ? o.precio2027 : '',
        !t.includes(o.enlace) ? `Arma tu proyecto y reserva aquí: ${o.enlace}` : '',
      ].filter(Boolean)
      if (faltan.length) { t = antesDeLaPregunta(t, faltan.join(' ')); motivos.push('Preguntó por la oferta: se completó el resumen') }
    }
    return { texto: t.trim(), motivos, mencionada: true }
  }

  // No preguntó y ya se la mencionamos: no se repite (una vez y sin presionar).
  if (a.yaMencionada && mencionaOferta(t)) {
    const limpio = quitarOraciones(t, MENCION)
    if (limpio.length >= 8) { t = limpio; motivos.push('La oferta ya se le mencionó: no se repite') }
  }
  // Lead de cargotectura que aún no la conoce: una sola línea, sin presionar, antes de la pregunta del agente.
  if (!a.yaMencionada && a.lead?.cargotectura === true && !mencionaOferta(t)) {
    t = antesDeLaPregunta(t, lineaOferta(o))
    motivos.push('Lead de cargotectura sin mención: se agregó la oferta una vez')
  }
  return { texto: t.trim(), motivos, mencionada: mencionaOferta(t) }
}

const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Inserta una frase antes de la pregunta final del agente (así la respuesta sigue terminando en su única pregunta). */
function antesDeLaPregunta(t: string, frase: string) {
  const partes = oraciones(t.trim())
  const ultima = partes.at(-1) || ''
  if (partes.length > 1 && /\?\s*$/.test(ultima)) return `${partes.slice(0, -1).join('').trim()} ${frase}\n\n${ultima.trim()}`
  return `${t.trim()}\n\n${frase}`
}

/** La mención de una línea para quien no preguntó (sin cupos ni fechas: nada de urgencia). */
export const lineaOferta = (o: Oferta) => `Por cierto: hasta el ${cierreTexto(o.hasta)}, tu reserva de ${usd(o.monto)} vale ${usd(o.valor)} en tu proyecto (${o.enlace}).`

/** Reglas de voz de Byron (2026-11-03), sin IA: nunca «IA» (se dice «sistema propio»), «cupo» y nunca «turno», solo «cupos limitados»
 *  (nunca cuántos quedan), nada de tandas (información interna) y Byron con su título completo. */
export function reglasDeVoz(texto: string): { texto: string; motivos: string[] } {
  const motivos: string[] = []
  let t = texto
  // Palabras que no se usan nunca (Byron).
  const sinIA = t.replace(/\b(una|la|nuestra)\s+inteligencia\s+artificial\b/gi, 'nuestro sistema propio').replace(/\binteligencia\s+artificial\b/gi, 'sistema propio')
    .replace(/\b(una|la|nuestra)\s+IA\b/g, 'nuestro sistema propio').replace(/\bIA\b/g, 'sistema propio')
  if (sinIA !== t) { t = sinIA; motivos.push('«IA» cambiado por «sistema propio»') }
  const sinTurnos = t.replace(/\bturnos\b/g, 'cupos').replace(/\bTurnos\b/g, 'Cupos').replace(/\bturno\b/g, 'cupo').replace(/\bTurno\b/g, 'Cupo')
  if (sinTurnos !== t) { t = sinTurnos; motivos.push('«turno» cambiado por «cupo»') }

  // Cupos (Byron, 2026-11-03, última versión): el agente nunca dice cuántos quedan ni habla de tandas; solo «cupos limitados».
  const antes = t
  t = t.replace(/\b(quedan|hay|tenemos|solo|sólo|apenas|últimos|ultimos)\s+(\d+)(\s+de\s+\d+)?\s+cupos?((\s+de\s+fabricaci[oó]n)?(\s+(en|para)\s+(diciembre|enero|febrero|noviembre))?(\s+\(cada [^)]*\))?(\s+en\s+esta\s+tanda)?)/gi,
    (m, verbo: string) => {
      const mayus = /^[A-ZÁÉÍÓÚ]/.test(verbo)
      const f = 'hay cupos limitados'
      return mayus ? f[0].toUpperCase() + f.slice(1) : f
    })
  if (t !== antes) motivos.push('Cupos: solo «cupos limitados», sin número')
  // Las tandas son información interna (Byron, 2026-11-03): ninguna frase que hable de tandas sale al cliente.
  const TANDAS = /\btandas?\b/i
  if (oraciones(t).some((s) => TANDAS.test(s))) { t = quitarOraciones(t, TANDAS); motivos.push('Tandas: información interna, quitada') }
  // Byron se nombra completo (Byron, 2026-11-03): nunca solo «constructor desde 2015».
  if (/constructor desde 2015/i.test(t) && !/\bCEO\b/.test(t)) {
    t = t.replace(/(Byron( Cujano)?,?\s*)?(es\s+|un\s+)?constructor desde 2015/i, BYRON)
    motivos.push('Byron nombrado como empresario, constructor y CEO')
  }
  // «CBR.» delante de su nombre completo, en todos lados (Byron, 2026-11-03).
  // «Byron, nuestro CEO» o «el CEO Byron» también: se nombra completo.
  t = t.replace(/\bByron(?! Cujano)(,)?\s+((nuestro|el)\s+)?CEO( de 321( Soluciones Inmobiliarias)?)?\b/g, BYRON).replace(/\b(nuestro|el)\s+CEO,?\s+Byron(?! Cujano)\b/g, BYRON)
  const conTitulo = t.replace(/(?<!CBR\.\s?)\bByron Cujano\b/g, 'CBR. Byron Cujano')
  if (conTitulo !== t) { t = conTitulo; motivos.push('Byron con su título «CBR.»') }
  return { texto: t, motivos }
}

/** Lead caliente para el aviso a Byron: tiene terreno, presupuesto de $20.000 o más y quiere empezar pronto (el agente lo marca
 *  «caliente» solo con inicio en 6 meses o menos), o ya está en una etapa de cierre. */
export function esCaliente(l: LeadOferta) {
  if (!l || l.tiene_terreno !== true) return false
  const p = num(l.presupuesto_estimado)
  if (p === null || p < 20000) return false
  return l.temperature === 'caliente' || ['calificado', 'videollamada', 'negociacion'].includes(String(l.stage || ''))
}

/** El bloque que el agente recibe dentro de DATOS DEL CRM. Solo datos y cuándo usarlos; con la oferta apagada o vencida no aparece. */
export function bloqueOferta(e: EstadoOferta, lead: LeadOferta, yaMencionada: boolean) {
  if (e.estado === 'vencida') return `PROMOCIÓN TERMINADA: ${e.oferta.nombre} terminó el ${cierreTexto(e.oferta.hasta)}. No la menciones. Si el cliente la pide, dile en una línea que terminó y sigue normal: no ofrezcas otra promoción, ni segunda tanda, ni precios especiales.`
  if (e.estado === 'agotada') return `PROMOCIÓN AGOTADA: ${e.oferta.nombre} se agotó (se tomaron todos los cupos). No la menciones. Si el cliente la pide, dile en una línea que se agotó y sigue normal: no ofrezcas otra promoción, ni segunda tanda, ni precios especiales.`
  if (e.estado !== 'vigente') return ''
  const o = e.oferta
  const sinTerreno = lead?.tiene_terreno === false
  return [
    `OFERTA VIGENTE DE CARGOTECTURA (${o.nombre}; datos en vivo del sistema, no cambies ninguna cifra ni fecha):`,
    `- Texto para el cliente: «${resumenOferta(o, { sinTerreno })}»`,
    o.diasFirma ? `- Plazo para firmar después de reservar: ${o.diasFirma} días.` : '',
    o.reembolso ? `- Reembolso (dilo tal cual si preguntan): «${o.reembolso}»` : '- Reembolso: sin dato; si preguntan, lo explica Byron en la llamada.',
    o.bonos.length ? `- Bonos de la oferta (los ÚNICOS que puedes nombrar; el valor es el del catálogo, sin valor si no lo trae):\n${o.bonos.map((b) => `  · ${b.texto}${b.precio ? ` (valor ${b.precio})` : ''}${b.condicion ? ` — solo ${b.condicion}` : ''}`).join('\n')}` : '',
    o.plazos && !sinTerreno ? `- Plazos (dilo tal cual, siempre con su condición): «${o.plazos}»` : '',
    '- Si el cliente escribe «BLACK», «Black Friday» o pregunta por la promoción: responde YA con el texto para el cliente, completo y con el enlace, y después sigue calificando con una sola pregunta (el dato que falte).',
    '- Si pide reservar o pagar: dale el enlace (ahí arma su proyecto y paga con tarjeta o transferencia) y dile «Le aviso a Byron ahora mismo». No pidas datos bancarios ni ofrezcas enviar otro enlace.',
    lead?.cargotectura === false ? '- Este cliente no busca contenedores: menciónala solo si la pide.'
      : yaMencionada ? '- Ya se le mencionó la oferta a este cliente: no la repitas salvo que pregunte por ella.'
        : '- Si el proyecto es en contenedor y aún no se la mencionaste: menciónala UNA vez, en una línea y sin presionar, cuando encaje.',
    sinTerreno ? '- Este cliente NO tiene terreno: no le prometas ninguna fecha de fabricación ni de entrega.' : '- Si el cliente no tiene terreno, no le prometas fecha de fabricación ni de entrega.',
    '- Cupos: di solo «cupos limitados». Nunca cuántos quedan, el total, el mes ni nada de tandas (es información interna).',
    `- Byron se presenta como «${BYRON}». El gancho: hablas directo con el CEO, gratis. Nunca lo describas solo como «constructor desde 2015».`,
    '- Di «cupos», nunca «turnos». Nunca digas «IA»: di «sistema propio». No inventes cupos, testimonios ni urgencia. Nunca prometas fechas ni bonos que no estén aquí.',
  ].filter(Boolean).join('\n')
}
