// Búsqueda automática de comparables (avalúo y estimación de valor de la página personal).
// Usa `buscarWeb` (OpenAI + web_search, con citas) y luego extrae los datos a tabla.
// NO se raspa ningún portal: se consulta el buscador y se guarda el enlace, como haría una persona.
// El modelo solo ORDENA lo que está en los avisos publicados (con su enlace): nunca estima un precio ni una superficie.
// Costo aproximado por búsqueda: $0,03 (búsqueda web $0,02 + extracción con gpt-4.1-mini).
import { buscarWeb } from '@/lib/busqueda-web'
import { hoyQuito } from '@/lib/avaluo-legal'

export class ErrorComparables extends Error { constructor(m: string, public estado = 400) { super(m) } }

type Crudo = {
  ubicacion?: string; descripcion?: string; metros?: number; precio?: number
  edad?: number; estado?: number; dormitorios?: number; operacion?: string; fuente?: string; url?: string
}

export interface PedidoComparables { sector: string; tipologia?: string; operacion?: 'venta' | 'arriendo'; metros?: number; segunda_vuelta?: boolean }
export interface UsoIA { modulo: string; modelo: string; tokens_entrada: number; tokens_salida: number; costo_usd: number }

export async function buscarComparables(b: PedidoComparables, o: { agentId?: string; registrarUso?: (u: UsoIA) => Promise<unknown> } = {}) {
  const sector = String(b.sector || '').trim()
  const tipologia = String(b.tipologia || 'departamento').trim()
  const operacion = b.operacion === 'arriendo' ? 'arriendo' : 'venta'
  const metros = Number(b.metros) || 0
  if (!sector) throw new ErrorComparables('Indica el sector o la zona para buscar comparables.', 400)

  const rango = metros > 0 ? `entre ${Math.round(metros * 0.7)} y ${Math.round(metros * 1.4)} m²` : 'de superficie similar'
  const pregunta = `Necesito ofertas REALES y publicadas hoy de ${tipologia} en ${operacion} en ${sector}, Quito, Ecuador, ${rango}.
Busca al menos 8 avisos distintos. De cada uno dime: sector o urbanización exacta, superficie en m², precio en dólares,
número de dormitorios, antigüedad o año de construcción si aparece, estado (nuevo, muy bueno, bueno, regular o malo),
y el enlace del aviso. Si un dato no está publicado, escribe "no publicado". No estimes precios ni superficies.`

  let texto = '', fuentes: { titulo?: string; url: string }[] = []
  try {
    const r = await buscarWeb(pregunta, { modulo: 'avaluo_comparables', agentId: o.agentId })
    texto = r.texto; fuentes = r.fuentes
  } catch (e) {
    throw new ErrorComparables(`La búsqueda web falló: ${(e as Error).message}`, 502)
  }
  if (!texto.trim()) return { comparables: [], fuentes, descartados: [], segunda_vuelta: false, resumen: '', aviso: 'La búsqueda no devolvió avisos. Prueba con un sector más amplio.' }

  // Extracción a tabla. El modelo solo ordena lo que ya está en el texto: no puede inventar precios.
  const crudos: Crudo[] = []
  const extraer = async (fuente: string) => {
  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'gpt-4.1-mini', temperature: 0,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: `Extraes avisos inmobiliarios de un texto de búsqueda a JSON. Devuelve {"comparables":[...]}.
Cada elemento: {"ubicacion":"sector o urbanización","descripcion":"corta","metros":number,"precio":number,"edad":number|null,"estado":1|1.5|2|2.5|3|3.5|4|4.5|null,"dormitorios":number|null,"operacion":"venta"|"arriendo","fuente":"nombre del portal","url":"enlace"}.
Reglas duras: SOLO avisos que estén literalmente en el texto. Si el precio o los m² no aparecen, NO incluyas ese aviso.
Nunca estimes, promedies ni completes un dato faltante. estado: 1 nuevo o como nuevo, 1.5 muy bueno, 2 bueno, 2.5 intermedio, 3 regular con reparaciones simples, 3.5 deficiente, 4 malo con reparaciones importantes, 4.5 muy malo; si el aviso no lo dice, null (nunca lo supongas).
edad en años (si dan el año de construcción, resta del año actual ${new Date().getFullYear()}); si no aparece, null.` },
          { role: 'user', content: fuente.slice(0, 30000) },
        ],
      }),
      signal: AbortSignal.timeout(120000),
    })
    const d = await res.json()
    if (res.ok) {
      crudos.push(...(JSON.parse(d.choices[0].message.content || '{}').comparables || []))
      await o.registrarUso?.({
        modulo: 'avaluo_comparables', modelo: 'gpt-4.1-mini',
        tokens_entrada: d.usage?.prompt_tokens || 0, tokens_salida: d.usage?.completion_tokens || 0,
        costo_usd: ((d.usage?.prompt_tokens || 0) * 0.4 + (d.usage?.completion_tokens || 0) * 1.6) / 1e6,
      }).then(() => {}, () => {})
    }
  } catch { /* si la extracción falla, se devuelve el texto para cargarlos a mano */ }
  }
  await extraer(texto)

  // Limpieza: nada sin precio ni superficie, nada absurdo, nada repetido y nada muy lejos del sujeto.
  const vistos = new Set<string>()
  const descartados: string[] = []
  const limpiar = () => crudos
    .map((c) => ({
      fuente: String(c.fuente || 'Búsqueda web').slice(0, 60),
      url: String(c.url || '').slice(0, 500),
      ubicacion: String(c.ubicacion || sector).slice(0, 120),
      descripcion: String(c.descripcion || '').slice(0, 200),
      metros: Number(c.metros) || 0,
      precio: Number(c.precio) || 0,
      // Sin dato es sin dato: Number(null) es 0 y convertía un aviso sin edad en «nuevo»; el estado se fijaba en 3 sin decirlo.
      edad: c.edad !== null && c.edad !== undefined && String(c.edad).trim() !== '' && Number.isFinite(Number(c.edad)) && Number(c.edad) >= 0 ? Number(c.edad) : undefined,
      estado: c.estado !== null && c.estado !== undefined && [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].includes(Number(c.estado)) ? Number(c.estado) : undefined,
      dormitorios: Number(c.dormitorios) || undefined,
      operacion: String(c.operacion || '').toLowerCase(),
      // Los avisos se leen «publicados hoy»: la fecha de observación es la de la búsqueda.
      fecha_observacion: hoyQuito(),
      es_oferta: true, factor_ubicacion: 1, factor_otros: 1,
    }))
    .filter((c) => {
      // El mismo aviso se publica en varios portales con enlaces distintos, y dos avisos distintos pueden compartir el enlace del listado:
      // lo que identifica un aviso es su superficie y su precio, no la URL.
      const clave = `${Math.round(c.metros)}|${Math.round(c.precio)}`
      if (vistos.has(clave)) return false
      if (c.operacion && c.operacion !== operacion) { descartados.push(`${c.ubicacion}: es un aviso de ${c.operacion} y se busca ${operacion}`); vistos.add(clave); return false }
      if (!(c.metros > 10) || !(c.precio > 1000)) { descartados.push(`${c.ubicacion}: sin precio o sin superficie`); vistos.add(clave); return false }
      const pm2 = c.precio / c.metros
      if (operacion === 'venta' && (pm2 < 150 || pm2 > 5000)) { descartados.push(`${c.ubicacion}: $${Math.round(pm2)}/m² fuera de rango creíble`); vistos.add(clave); return false }
      if (metros > 0 && (c.metros < metros * 0.5 || c.metros > metros * 2)) { descartados.push(`${c.ubicacion}: ${c.metros} m² muy distinto al inmueble`); vistos.add(clave); return false }
      vistos.add(clave)
      return true
    })
    .sort((a, b) => (metros > 0 ? Math.abs(a.metros - metros) - Math.abs(b.metros - metros) : 0))
    .slice(0, 10)

  /**
   * Análisis del rango de dispersión (norma SB, Anexo 1 num. 2.2.3): un aviso que se aparta mucho
   * de la mediana del sector no es comparable, es otro producto. Se aparta y se dice por qué.
   * Solo se aplica con 5 o más avisos, para no quedarse sin muestra.
   */
  const quitarAtipicos = (lista: ReturnType<typeof limpiar>) => {
    if (lista.length < 5) return lista
    const pm2 = lista.map((c) => c.precio / c.metros).sort((a, b) => a - b)
    const mediana = pm2.length % 2 ? pm2[(pm2.length - 1) / 2] : (pm2[pm2.length / 2 - 1] + pm2[pm2.length / 2]) / 2
    const motivos: string[] = []
    const dentro = lista.filter((c) => {
      const desvio = Math.abs(c.precio / c.metros - mediana) / mediana
      if (desvio > 0.35) {
        motivos.push(`${c.ubicacion}: $${Math.round(c.precio / c.metros)}/m² se aparta ${Math.round(desvio * 100)} % de la mediana del sector ($${Math.round(mediana)}/m²)`)
        return false
      }
      return true
    })
    // Solo se dice «descartado» lo que de verdad se descartó: si quedarían menos de 3 se conservan todos y se avisa.
    if (dentro.length >= 3) { descartados.push(...motivos); return dentro }
    if (motivos.length) descartados.push(`Se detectaron ${motivos.length} avisos atípicos pero NO se apartaron para no quedar con menos de 3 comparables: revísalos (${motivos.join(' · ')})`)
    return lista
  }

  let comparables = quitarAtipicos(limpiar())
  let segunda = false

  // Segunda vuelta automática: si no llegan a 3, se abre el radio a sectores vecinos.
  // Cuesta otros ~$0,03 y solo ocurre cuando el método comparativo se quedaría sin poder calcularse.
  if (comparables.length < 3 && b.segunda_vuelta !== false) {
    segunda = true
    try {
      const r2 = await buscarWeb(
        `Amplía la búsqueda: ${tipologia} en ${operacion} en ${sector} y en los sectores vecinos de Quito, Ecuador, ${rango}.
Incluye avisos de inmobiliarias, clasificados y redes. Al menos 10 avisos distintos, cada uno con superficie en m², precio en dólares y enlace.
No repitas los mismos avisos de una búsqueda anterior. No estimes precios ni superficies.`,
        { modulo: 'avaluo_comparables', agentId: o.agentId })
      fuentes = [...fuentes, ...r2.fuentes].filter((f, i, a) => a.findIndex((x) => x.url === f.url) === i).slice(0, 20)
      vistos.clear(); descartados.length = 0
      await extraer(r2.texto)
      comparables = quitarAtipicos(limpiar())
    } catch { /* si la segunda vuelta falla, se entrega lo que sí se validó */ }
  }

  return {
    comparables, fuentes, descartados, segunda_vuelta: segunda,
    resumen: texto.slice(0, 4000),
    aviso: comparables.length < 3
      ? `Solo se pudieron validar ${comparables.length} comparables${segunda ? ' incluso ampliando el radio' : ''}. El método comparativo necesita 3: cárgalos a mano o baja su peso y apóyate en el enfoque de costo.`
      : null,
  }
}
