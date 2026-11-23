// Lecturas de Marketing → Recursos (regla R1): qué decisión sale del panel por recurso. Cuentas sobre el panel, sin números de un modelo.
import type { Lectura } from './hoy-lectura'
import type { PanelRecursos } from './marketing/panel-recursos'
import type { Recurso } from './marketing/recursos'

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0)

export function lecturasRecursos(p: PanelRecursos | null | undefined, recursos: Recurso[]): Lectura[] {
  if (!p) return []
  const out: Lectura[] = []
  const fuente = `Piezas desde el ${p.totales.piezas ? '20 de octubre' : '—'}, comentarios respondidos por el sistema, leads reales, citas y cobros pagados.`
  const aprobados = recursos.filter((r) => r.estado === 'aprobado').length
  if (!aprobados) out.push({ tono: 'alerta', titulo: 'Ningún recurso aprobado: cada pieza sigue inventando su palabra',
    texto: `Revisa la propuesta y aprueba los recursos que quieras usar. Hasta entonces las fábricas usan las palabras de la ficha de cada marca y el agente responde como antes.`,
    fuente: 'Catálogo de recursos.', para: 'Byron' })
  const asesor = p.filas.filter((f) => f.estado === 'asesor').reduce((s, f) => s + f.piezas, 0)
  if (p.totales.piezas) out.push({ tono: asesor / p.totales.piezas > 0.5 ? 'alerta' : 'dato',
    titulo: `${pct(asesor, p.totales.piezas)} % de las piezas no entrega nada más que una conversación`,
    texto: `${asesor} de ${p.totales.piezas} piezas con palabra clave caen en «Asesor de» su marca. Para bajar ese número, crea o aprueba un recurso con algo real que entregar y agrega sus palabras viejas.`,
    fuente, para: 'Byron y contenido', cruzar: { texto: 'Qué piezas traen clientes', href: '/marketing/resultados' } })
  const conPlata = p.filas.filter((f) => f.dolares > 0).sort((a, b) => b.dolares - a.dolares)
  if (conPlata.length) out.push({ tono: 'oportunidad', titulo: `${conPlata[0].palabra || conPlata[0].nombre} es el recurso que más dinero trajo`,
    texto: `${conPlata[0].pagaron} persona(s) pagaron $${Math.round(conPlata[0].dolares).toLocaleString('es-EC')}. Pide más piezas que cierren con esa palabra.`, fuente, para: 'Contenido' })
  else if (p.totales.comentarios) out.push({ tono: 'dato', titulo: 'Ningún comentario con palabra clave terminó en un pago todavía',
    texto: 'Las personas llegan pero no pagan: mira en cuál recurso se cortan (WhatsApp o reunión) y ajusta sus preguntas o su privado.', fuente, para: 'Byron' })
  const sinConversion = p.filas.filter((f) => f.personas >= 5 && f.conWhatsapp === 0)
  if (sinConversion.length) out.push({ tono: 'alerta', titulo: `${sinConversion.map((f) => f.palabra || f.nombre).join(', ')}: comentan pero nadie deja su WhatsApp`,
    texto: 'Revisa el privado de ese recurso: la primera pregunta tiene que ser fácil de responder y el enlace tiene que llegar.', fuente, para: 'Byron' })
  const viejasSin = p.viejas.filter((v) => !v.recurso)
  if (viejasSin.length) out.push({ tono: 'dato', titulo: `${viejasSin.length} palabras viejas van al asesor de su marca`,
    texto: `Las más usadas: ${viejasSin.slice(0, 5).map((v) => `${v.palabra} (${v.piezas})`).join(', ')}. Si alguna pertenece a un recurso, agrégala como palabra vieja de ese recurso.`,
    fuente: 'Piezas con palabra clave desde el 20 de octubre.', para: 'Byron' })
  return out
}

/** Lecturas por línea de una marca (qué subir o bajar el lunes). Cuentas sobre la matriz y el resultado por línea; sin datos, no aparecen. */
export function lecturasLineas(m: { marca: string; marca_id: string; lineas: { clave: string; nombre: string; peso: number; estado: string; activas: unknown[] }[] },
  porLinea: Record<string, { piezas: number; publicadas: number; alcance: number; comentarios: number; personas: number; conWhatsapp: number; conReunion: number; dolares: number }>): Lectura[] {
  const out: Lectura[] = []
  const fuente = 'Piezas con su línea desde el 20 de octubre, comentarios con palabra respondidos por el sistema, leads reales, citas y cobros pagados.'
  const vivas = m.lineas.filter((l) => l.estado !== 'archivada').map((l) => ({ l, r: porLinea[`${m.marca_id}:${l.clave}`] }))
  const total = vivas.reduce((s, x) => s + (x.r?.piezas || 0), 0)
  if (!total) return out
  const mejor = [...vivas].filter((x) => x.r && (x.r.dolares || x.r.personas)).sort((a, b) => (b.r!.dolares - a.r!.dolares) || (b.r!.personas - a.r!.personas))[0]
  if (mejor) out.push({ tono: 'oportunidad', titulo: `Sube ${mejor.l.nombre} el lunes`, para: 'Contenido',
    texto: `Es la línea que más ${mejor.r!.dolares ? `dinero trajo (${'$' + Math.round(mejor.r!.dolares).toLocaleString('es-EC')})` : `gente trajo (${mejor.r!.personas} personas)`} con ${mejor.r!.piezas} piezas. Si está por debajo de su peso, súbelo sin pasar del 40 %.`, fuente })
  const muertas = vivas.filter((x) => x.l.estado === 'activa' && (x.r?.publicadas || 0) >= 5 && !(x.r?.comentarios))
  if (muertas.length) out.push({ tono: 'alerta', titulo: `${muertas.map((x) => x.l.nombre).join(', ')}: piezas publicadas y ningún comentario con su palabra`, para: 'Byron y contenido',
    texto: 'Baja su peso o cambia su oferta: la palabra no está moviendo a nadie. Revisa primero que la oferta esté aprobada y que las piezas la pidan.', fuente })
  const desfase = vivas.filter((x) => x.l.peso > 0).map((x) => ({ ...x, real: Math.round(((x.r?.piezas || 0) / total) * 100) })).filter((x) => Math.abs(x.real - x.l.peso) >= 10)
  if (desfase.length) out.push({ tono: 'dato', titulo: `${desfase.length} línea(s) lejos de su peso en ${m.marca}`, para: 'Contenido',
    texto: desfase.map((x) => `${x.l.nombre}: ${x.real} % de las piezas contra ${x.l.peso} % planeado`).join(' · ') + '. Usa «Generar» en la que va corta.', fuente: 'Piezas con su línea frente al peso de cada línea.' })
  const sinOferta = vivas.filter((x) => x.l.estado === 'activa' && !x.l.activas.length)
  if (sinOferta.length) out.push({ tono: 'alerta', titulo: `${sinOferta.map((x) => x.l.nombre).join(', ')}: activas sin oferta aprobada`, para: 'Byron',
    texto: 'Sus piezas salen sin palabra clave (para Guardar o Conversar) hasta que apruebes una oferta de esa línea.', fuente: 'Líneas y ofertas.' })
  return out
}
