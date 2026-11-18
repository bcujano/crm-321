// Lecturas de la LISTA DE PRECIOS. Todas son cuentas sobre la propia lista y el resultado del vigía; ninguna la escribe un modelo.
// Si falta el dato, la lectura no aparece.
import type { Lectura } from './hoy-lectura'
import { usd, type FilaPrecio } from './precios/lista'
import type { Hallazgo } from './precios/vigia'

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`

export type RefMercado = { clave: string; nombre: string; valor: number; periodo: string; fuente: string | null }

export function lecturasPrecios(filas: FilaPrecio[], opc: { vigentesDesde: string; hallazgos?: Hallazgo[] | null; mercado?: RefMercado[] }): Lectura[] {
  const out: Lectura[] = []
  const catalogo321 = { texto: 'Catálogo 321', href: '/catalogo-321' }

  if (opc.hallazgos?.length) {
    const lugares = [...new Set(opc.hallazgos.map((h) => h.lugar.split(' · ')[0].replace(/ \(.*\)$/, '')))]
    out.push({
      titulo: `${plural(opc.hallazgos.length, 'precio visible no cuadra', 'precios visibles no cuadran')} con esta lista`,
      texto: `Están en: ${lugares.slice(0, 4).join(', ')}${lugares.length > 4 ? '…' : ''}. Corrígelos antes de que los vea un cliente; abajo está cada uno con su lugar.`,
      fuente: 'Vigía de precios: montos en el agente, el sitio, las landings, las piezas sin publicar y cotiza.321 contra esta lista.', tono: 'alerta', para: 'Quien publica y quien vende',
    })
  }

  // Precios de la lista que se fijaron antes de la fecha en que rige la lista (Byron: todo precio anterior es inválido).
  const viejos = filas.filter((f) => f.fecha && f.fecha.slice(0, 10) < opc.vigentesDesde)
  if (viejos.length) out.push({
    titulo: `${plural(viejos.length, 'precio es', 'precios son')} de antes del ${opc.vigentesDesde.split('-').reverse().join('/')}`,
    texto: `Todo precio anterior a esa fecha quedó inválido. Confírmalo o cámbialo en su catálogo: ${viejos.slice(0, 3).map((f) => f.nombre).join(', ')}${viejos.length > 3 ? '…' : ''}.`,
    fuente: 'Fecha en que se fijó cada precio.', tono: 'alerta', para: 'Byron', cruzar: catalogo321,
  })

  const sinOrigen = filas.filter((f) => !f.origen.trim())
  if (sinOrigen.length) out.push({
    titulo: `${plural(sinOrigen.length, 'precio no dice', 'precios no dicen')} de dónde sale`,
    texto: 'Un precio sin respaldo (cálculo, arancel o mercado con enlace) es difícil de defender cuando el cliente pregunta por qué cuesta eso.',
    fuente: 'Filas sin origen.', tono: 'alerta', para: 'Quien fija precios', cruzar: catalogo321,
  })

  // La reserva frente a lo que cuesta el proyecto más barato: cuánto compromete el cliente para separar.
  const reserva = filas.find((f) => f.codigo === 'RESERVA_CARGOTECTURA')
  const modulos = filas.filter((f) => f.calculado)
  if (reserva && modulos.length) {
    const minimo = Math.min(...modulos.map((f) => f.valor))
    out.push({
      titulo: `La reserva es el ${Math.round((reserva.valor / minimo) * 1000) / 10} % del módulo más barato`,
      texto: `Con ${usd(reserva.valor)} el cliente separa un proyecto que arranca en ${usd(minimo)} más IVA. Es un paso chico para él: úsalo en la conversación después de enviar la cotización.`,
      fuente: 'Reserva de cargotectura y el menor precio de la línea de lujo publicada.', tono: 'oportunidad', para: 'Quien vende cargotectura',
      cruzar: { texto: 'Página de cargotectura', href: '/cargotectura' },
    })
  }

  // La construcción de lujo frente al mercado de Quito (datos con fuente y enlace en index_series).
  const lujo = filas.find((f) => f.codigo === 'CONSTRUCCION_LUJO')
  const ref = (clave: string) => opc.mercado?.find((m) => m.clave === clave)
  const eMin = ref('construccion_m2_alto_quito_min'), eMax = ref('construccion_m2_alto_quito_max')
  const mMin = ref('construccion_m2_premium_quito_minimal_min'), mMax = ref('construccion_m2_premium_quito_minimal_max')
  const cat = ref('catastro_quito_m2_categoria_e')
  if (lujo && eMin && eMax && mMin && mMax) {
    const sobre = Number(lujo.valor) > Number(eMax.valor)
    out.push({
      titulo: sobre ? `La construcción de lujo está sobre el rango de Ecuacost y dentro del de Minimal Studio` : 'La construcción de lujo está dentro del rango del mercado de Quito',
      texto: `321 cobra desde ${usd(lujo.valor)}/m². Ecuacost publica ${usd(Number(eMin.valor))}–${usd(Number(eMax.valor))}/m² y Minimal Studio ${usd(Number(mMin.valor))}–${usd(Number(mMax.valor))}+/m²${cat ? `; el catastro de Quito (categoría E, ${usd(Number(cat.valor))}/m²) es el piso de reposición, no un precio` : ''}. ${sobre ? 'Para defenderlo, muestra acabados y obras reales: el precio final sale del presupuesto de cada obra.' : ''}`.trim(),
      fuente: [eMin.fuente, mMin.fuente].filter(Boolean).map((f) => String(f).split(' · ').slice(0, 2).join(', ')).join(' · '),
      tono: sobre ? 'alerta' : 'oportunidad', para: 'Quien cotiza construcción',
    })
  }

  // Lo que se cobra cada mes: el ingreso que se repite.
  const recurrentes = filas.filter((f) => f.mensual || f.modalidad === 'mensual')
  if (recurrentes.length) out.push({
    titulo: `${plural(recurrentes.length, 'producto deja', 'productos dejan')} un pago mensual`,
    texto: 'Son los que más valen para el negocio: un cliente que paga cada mes. Ofrécelos junto con la instalación.',
    fuente: 'Filas con mensualidad.', tono: 'oportunidad', para: 'Quien vende AiUDA',
  })

  return out
}
