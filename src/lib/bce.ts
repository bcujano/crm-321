// Tasas de interés del Banco Central del Ecuador, leídas DIRECTO de su tabla oficial, sin IA.
//
// Por qué (2026-09-27): la búsqueda con IA devolvió 4,99 % como «tasa hipotecaria», que en la tabla del
// BCE es la de vivienda de interés social y público. La tasa referencial del segmento Inmobiliario era
// 8,72 %. Un dato oficial se lee de la fuente oficial, tal cual.
//
// La página del BCE publica cada mes dos tablas: tasas MÁXIMAS y tasas REFERENCIALES por segmento.
const url = (anio: number, mes: number) =>
  `https://contenido.bce.fin.ec/documentos/Estadisticas/SectorMonFin/TasasInteres/TasasVigentes${String(mes).padStart(2, '0')}${anio}.htm`

export type TasasBCE = { periodo: string; url: string; inmobiliario_referencial: number | null; inmobiliario_maxima: number | null; vivienda_interes_publico: number | null }

function numero(texto: string, etiqueta: RegExp) {
  const m = texto.match(new RegExp(etiqueta.source + String.raw`\s*\d?\s+(\d{1,2},\d{2})`))
  return m ? Number(m[1].replace(',', '.')) : null
}

export async function tasasBCE(hoy = new Date()): Promise<TasasBCE | null> {
  // El mes en curso a veces aún no está publicado: se prueba el actual y los dos anteriores.
  for (let atras = 0; atras < 3; atras++) {
    const d = new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth() - atras, 1))
    const u = url(d.getUTCFullYear(), d.getUTCMonth() + 1)
    const res = await fetch(u, { cache: 'no-store' }).catch(() => null)
    if (!res?.ok) continue
    const bruto = new TextDecoder('latin1').decode(await res.arrayBuffer())
    const t = bruto.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ')
    const iRef = t.search(/ACTIVAS EFECTIVAS REFERENCIALES VIGENTES/i)
    if (iRef < 0) continue
    const maximas = t.slice(0, iRef)
    const referenciales = t.slice(iRef)
    return {
      periodo: d.toISOString().slice(0, 7), url: u,
      inmobiliario_referencial: numero(referenciales, /Inmobiliario/),
      inmobiliario_maxima: numero(maximas, /Inmobiliario/),
      vivienda_interes_publico: numero(referenciales, /Vivienda de Inter[eé]s P[uú]blico/),
    }
  }
  return null
}
