// Lecturas de «Qué piezas traen clientes» (regla B). Cada una es una cuenta sobre los leads con pieza de origen
// (lib/marketing/atribucion-resultados.ts); ninguna la escribe un modelo. Si falta el dato, la lectura no sale y se dice qué falta.
import type { Lectura } from './hoy-lectura'
import type { ContadorPalabras } from './marketing/contador-palabras'
import { MIN_LEADS_GRUPO, type Atribucion, type GrupoAtr } from './marketing/atribucion-resultados'
import type { EmbudoPalabras } from './marketing/embudo-palabras'

const usd = (n: number) => '$' + Math.round(n).toLocaleString('es-EC')
const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`
const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0)

export interface ExtraAtribucion { contador?: ContadorPalabras | null; citas?: { total: number; conPieza: number } | null }

export function lecturasAtribucion(a: Atribucion, nombre: (clave: string) => string = (c) => c, extra: ExtraAtribucion = {}): Lectura[] {
  const c: Lectura[] = []
  const base = `Leads del CRM de los últimos ${a.dias} días (sin los de prueba)`
  // 1. Cuánto se puede rastrear: decide si cambiar el destino de las piezas antes de juzgar el contenido
  if (a.leadsTotales > 0) {
    const sin = a.leadsTotales - a.leadsTrazados
    c.push({
      titulo: a.leadsTrazados === 0
        ? 'Todavía ningún lead trae su pieza de origen'
        : `${plural(sin, 'lead', 'leads')} de ${a.leadsTotales} no dicen de qué pieza vienen (${pct(sin, a.leadsTotales)} %)`,
      texto: a.leadsTrazados === 0
        ? 'Las piezas nuevas ya llevan su código; los leads que lleguen por su enlace o por su palabra clave aparecerán aquí. Los anteriores se quedan como «origen desconocido»: no se inventa.'
        : 'Ese es el tope de lo que se puede medir. Si es alto, antes de cambiar el contenido cambia el destino: que cada reel mande a un enlace o a WhatsApp con su código.',
      fuente: `${base}; con pieza: ${a.leadsTrazados}`, tono: a.leadsTrazados === 0 || pct(a.leadsTrazados, a.leadsTotales) < 30 ? 'alerta' : 'dato', para: 'Marketing',
      cruzar: { texto: 'Ver por dónde llegan los leads', href: '/marketing/resultados' },
    })
  }
  // 2. Pieza → dinero: solo con ventas confirmadas
  const conVenta = a.porPieza.filter((f) => f.dolares > 0)
  if (conVenta.length) {
    const f = conVenta[0]
    c.push({
      titulo: `«${f.pieza?.tema?.slice(0, 50) || f.clave}» dejó ${usd(f.dolares)} en ${plural(f.ventas, 'venta', 'ventas')}`,
      texto: f.ventas === 1 ? 'Es una sola venta: no es una tendencia. Úsala como pista del tema, no como regla; espera a tener más cierres para decidir.'
        : 'Pide más piezas con este mismo tema y destino, y compara con las que no vendieron para ver qué cambia.',
      fuente: `Suma del monto cerrado de los leads ganados cuya primera pieza fue ${f.clave} (${base})`, tono: 'oportunidad', para: 'Marketing y ventas',
      cruzar: { texto: 'Ver los leads', href: '/leads' },
    })
  } else if (a.leadsTrazados > 0) {
    c.push({
      titulo: 'Hay leads de redes, pero ninguna venta con monto',
      texto: 'Sin el monto cerrado no hay dólares que atribuir. Registra cada venta con su monto (o cóbrala desde el CRM) para que esta pantalla muestre qué piezas dejan dinero.',
      fuente: `${plural(a.leadsTrazados, 'lead rastreado', 'leads rastreados')}; ventas con monto: 0`, tono: 'alerta', para: 'Ventas',
    })
  }
  // 3. Marca → dinero
  if (a.porMarca.length) {
    const t = a.porMarca.map((g) => `${nombre(g.clave)}: ${plural(g.leads, 'lead', 'leads')}, ${plural(g.ventas, 'venta', 'ventas')}${g.dolares ? ` (${usd(g.dolares)})` : ''}`)
    c.push({
      titulo: a.porMarca.length === 1 ? `Solo ${nombre(a.porMarca[0].clave)} trae leads rastreados` : `Los leads rastreados se reparten entre ${a.porMarca.length} marcas`,
      texto: 'Cada marca se mide sola; no se suman. Si una cuenta publica y no aparece, revisa que sus piezas manden a un enlace o a WhatsApp con código.',
      fuente: t.join(' · '), tono: 'dato', para: 'Dirección',
    })
  }
  // 4. Estilo → leads, solo con base suficiente
  const estilos = a.porEstilo.filter((g: GrupoAtr) => g.leads >= MIN_LEADS_GRUPO)
  if (estilos.length >= 2) {
    const m = estilos[0], z = estilos[estilos.length - 1]
    c.push({
      titulo: `${nombre(m.clave)} trae ${(m.leads / Math.max(1, z.leads)).toLocaleString('es-EC', { maximumFractionDigits: 1 })} veces más leads que ${nombre(z.clave)}`,
      texto: 'Cruza esto con las vistas: un estilo que gusta pero no trae leads necesita un cierre más claro, no otro gancho.',
      fuente: estilos.map((g) => `${nombre(g.clave)}: ${g.leads} leads`).join(' · '), tono: 'oportunidad', para: 'Marketing',
      cruzar: { texto: 'Qué está funcionando (vistas por estilo)', href: '/marketing/resultados' },
    })
  } else if (a.porEstilo.length) {
    c.push({
      titulo: 'Aún no hay base para comparar estilos por leads',
      texto: `Un estilo se compara con otro desde ${MIN_LEADS_GRUPO} leads rastreados. Mientras tanto, el rendimiento por vistas sigue valiendo, pero no dice nada de dinero.`,
      fuente: a.porEstilo.map((g) => `${nombre(g.clave)}: ${g.leads}`).join(' · '), tono: 'dato', para: 'Marketing',
    })
  }
  // 5. Piezas sin leads
  if (a.piezasConCodigo > 0 && a.piezasSinLeads > 0) c.push({
    titulo: `${plural(a.piezasSinLeads, 'pieza', 'piezas')} de más de 72 h no trajo ningún lead rastreado`,
    texto: 'No quiere decir que no vendió: pudo mover a alguien que escribió sin enlace. Si la pieza prometía algo, revisa que tenga su palabra clave y su enlace.',
    fuente: `${a.piezasSinLeads} de ${a.piezasConCodigo} piezas con código publicadas hace más de 72 h`, tono: 'dato', para: 'Marketing',
  })
  if (a.trazadosSinPieza > 0) c.push({
    titulo: `${plural(a.trazadosSinPieza, 'lead trae', 'leads traen')} un código que el CRM no conoce`,
    texto: 'Puede ser una pieza publicada fuera del CRM o un código mal copiado. Se cuentan como rastreados pero no entran en marcas ni estilos.',
    fuente: 'Leads con código cuya pieza no está entre las piezas con código', tono: 'alerta', para: 'Marketing',
  })
  // 6. Citas con pieza: dónde se corta la cadena entre el comentario y la videollamada
  const ci = extra.citas
  if (ci && ci.total > 0) c.push({
    titulo: ci.conPieza === 0 ? `Ninguna de las ${plural(ci.total, 'cita', 'citas')} sabe de qué pieza viene` : `${ci.conPieza} de ${plural(ci.total, 'cita', 'citas')} traen su pieza de origen`,
    texto: ci.conPieza < ci.total ? 'La cita hereda la pieza del lead. Si el lead no la trae, la cita tampoco: el corte está antes, en cómo llega la persona (enlace o código en el mensaje).' : 'Toda cita se puede ligar a su pieza: ya se mide hasta la videollamada.',
    fuente: `Citas de los leads reales de los últimos ${a.dias} días; con pieza: ${ci.conPieza}`, tono: ci.conPieza === 0 ? 'alerta' : 'dato', para: 'Marketing y seguimiento',
  })
  // 7. Palabras clave: la palabra que más gente mueve esta semana, solo con base
  const co = extra.contador
  if (co && co.comentarios > 0) {
    const ult = co.filas.map((f) => ({ f, n: f.porSemana[f.porSemana.length - 1] })).filter((x) => x.n > 0).sort((x, y) => y.n - x.n)
    c.push({
      titulo: ult.length ? `Esta semana ${ult[0].f.palabra} es la palabra que más mueve: ${plural(ult[0].n, 'comentario', 'comentarios')}` : 'Esta semana nadie comentó una palabra clave',
      texto: co.sinPieza > 0 ? `${plural(co.sinPieza, 'comentario no trae', 'comentarios no traen')} la pieza: el reel o carrusel se publicó fuera del CRM o sin código. Esos no entran en marcas.` : 'Cruza la palabra con las reservas pagadas: una palabra que mueve comentarios pero no reservas necesita otro cierre, no más alcance.',
      fuente: `Comentarios con palabra clave de los últimos ${a.dias} días: ${co.comentarios}`, tono: 'dato', para: 'Marketing',
    })
  }
  return c
}

/** Lecturas del embudo de palabras clave (Byron, 2026-11-03: el único éxito es la reserva o la compra). */
export function lecturasPalabras(e: EmbudoPalabras | null | undefined): Lectura[] {
  if (!e || !e.comentarios) return []
  const c: Lectura[] = []
  const base = `Comentarios con palabra clave de los últimos ${90} días y sus leads (sin los de prueba)`
  const mejor = e.porPalabra.find((f) => f.reservas > 0)
  c.push(mejor ? {
    titulo: `${mejor.palabra} llevó ${plural(mejor.reservas, 'persona', 'personas')} a la reserva pagada (${usd(mejor.dolaresReserva)})`,
    texto: mejor.reservas === 1 ? 'Es una sola reserva: úsala como pista del segmento, no como regla todavía.' : 'Repite esa promesa y ese segmento en más piezas; compara con las palabras que no llegan a reservar.',
    fuente: `${base}; reservas pagadas del CRM`, tono: 'oportunidad', para: 'Marketing y ventas', cruzar: { texto: 'Ver los leads', href: '/leads' },
  } : {
    titulo: `${plural(e.comentarios, 'comentario', 'comentarios')} con palabra clave y todavía ninguna reserva pagada`,
    texto: e.personas && e.porPalabra.some((f) => f.conTelefono > 0) ? 'Hay personas que ya dejaron su teléfono: el siguiente paso es la videollamada con Byron o la reserva, no otro mensaje.'
      : 'Nadie pasó todavía del privado a dejar su teléfono o reservar. Revisa qué promete el privado y que el enlace a la calculadora llegue.',
    fuente: base, tono: 'alerta', para: 'Marketing y ventas', cruzar: { texto: 'Ver los leads de redes', href: '/leads' },
  })
  return c
}
