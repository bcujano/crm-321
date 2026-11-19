import { describe, expect, it } from 'vitest'
import { armarLlamadas, precioVigente, type LlamadaLead, type PrecioCatalogo } from '@/lib/cierre'

const CAT: PrecioCatalogo[] = [
  { codigo: 'CARGO_C60_2D', nombre: 'Cargotectura de lujo · Casa 60 · 2 dormitorios', etiqueta: '', regiones: { sierra: 40809.13, costa: 41940, oriente: 43068.7 }, valor: 40809.13, mas_iva: true },
  { codigo: 'CARGO_L60_2X30', nombre: 'Cargotectura de lujo · Local 60 · 2 locales de 30', etiqueta: '', regiones: { sierra: 41940, costa: 41940, oriente: 42752.3 }, valor: 41940, mas_iva: true },
  { codigo: 'CONSTRUCCION_LUJO', nombre: 'Construcción llave en mano de lujo (Sierra)', etiqueta: 'desde $1.100 por m² + IVA', regiones: null, valor: 1100, mas_iva: true },
]
const lead = (x: Partial<LlamadaLead>): LlamadaLead => ({ id: 'x', nombre: 'Bolívar Sánchez', telefono: '593999000111', stage: 'calificado', temperature: 'tibio', familia: 'modular', servicio_detalle: 'casas container', service_type: 'cargotectura', cotizacion_monto: null, cotizacion_numero: null, presupuesto_estimado: 45000, proximo_seguimiento: null, ultimo_contacto: null, ultimo_inbound_at: '2026-05-10T10:00:00Z', no_contactar: false, es_prueba: false, created_at: '2026-05-10T10:00:00Z', metros_cuadrados: 60, ubicacion_proyecto: 'Quito', ...x })

describe('llamadas de reactivación', () => {
  it('precio vigente por zona y tamaño; local para un restaurante; sin inventar más de 130 m²', () => {
    expect(precioVigente(lead({ ubicacion_proyecto: 'Montañita' }), CAT).texto).toContain('$41.940')
    expect(precioVigente(lead({}), CAT).texto).toContain('$40.809')
    expect(precioVigente(lead({ servicio_detalle: 'restaurante' }), CAT).codigo).toBe('CARGO_L60_2X30')
    expect(precioVigente(lead({ metros_cuadrados: 200 }), CAT).codigo).toBeNull()
    expect(precioVigente(lead({ familia: 'vivienda', servicio_detalle: 'casa tradicional', service_type: 'construccion_convencional' }), CAT).codigo).toBe('CONSTRUCCION_LUJO')
  })
  it('entran los grandes de abril a octubre, ordenados por valor; el guion no repite el precio viejo', () => {
    const f = armarLlamadas({ leads: [lead({ id: 'a', presupuesto_estimado: 45000 }), lead({ id: 'b', presupuesto_estimado: 200000 }), lead({ id: 'chico', presupuesto_estimado: 10000 }), lead({ id: 'nov', created_at: '2026-11-05T00:00:00Z' })], cotizaciones: [], catalogo: CAT, resultados: [], ahora: Date.parse('2026-11-19T16:00:00Z') })
    expect(f.map((x) => x.leadId)).toEqual(['b', 'a'])
    expect(f[0].guion[1]).toContain('$40.809')
    expect(f[0].guion.join(' ')).not.toContain('200.000')
  })
  it('anotar la llamada la saca de la lista; «volver a llamar» la devuelve en su fecha', () => {
    const ahora = Date.parse('2026-11-19T16:00:00Z')
    const base = { leads: [lead({ id: 'a' })], cotizaciones: [], catalogo: CAT, ahora }
    expect(armarLlamadas({ ...base, resultados: [{ lead_id: 'a', at: '2026-11-19T15:00:00Z', resultado: 'no' }] })).toHaveLength(0)
    expect(armarLlamadas({ ...base, resultados: [{ lead_id: 'a', at: '2026-11-19T15:00:00Z', resultado: 'volver', volver: '2026-11-25T14:00:00Z' }] })).toHaveLength(0)
    expect(armarLlamadas({ ...base, ahora: Date.parse('2026-11-26T16:00:00Z'), resultados: [{ lead_id: 'a', at: '2026-11-19T15:00:00Z', resultado: 'volver', volver: '2026-11-25T14:00:00Z' }] })).toHaveLength(1)
  })
})
