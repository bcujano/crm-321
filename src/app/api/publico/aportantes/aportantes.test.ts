// Prueba controlada del registro de /aportantes sin tocar la base real: el predio y el CRM están simulados, y se comprueba qué
// se manda a registrar (datos del predio, coordenadas, veredicto, temperatura) y qué ve el visitante.
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const upsert = vi.fn(async (d: Record<string, unknown>) => ({ lead: { id: 'L1', ...d }, isNew: true }))
const actividad = vi.fn(async () => ({}))
const consultar = vi.fn()
vi.mock('next/server', async (orig) => ({ ...(await orig<typeof import('next/server')>()), after: (f: () => void) => { void f } }))
vi.mock('@/lib/leads-service', () => ({ upsertLeadByPhone: upsert, createActivity: actividad }))
vi.mock('@/lib/supabase', () => ({ getServiceClient: () => ({ from: () => ({ select: () => ({ eq: () => ({ in: () => ({ order: () => ({ limit: async () => ({ data: [{ id: 'A1' }] }) }) }) }) }) }) }) }))
vi.mock('@/lib/academy/capi', () => ({ enviarEventoMeta: vi.fn(async () => ({ ok: true })) }))
vi.mock('@/lib/redes-lead-servidor', () => ({ unirTelefonoDeRedes: vi.fn() }))
vi.mock('@/lib/errores', () => ({ avisarError: vi.fn(), resumirError: () => '' }))
vi.mock('@/lib/predio-consulta', () => ({ consultarPredio: consultar }))

const cuerpoPredio = (area: number, pisos: number) => ({
  status: 200,
  body: {
    punto: { lat: -0.2, lon: -78.43 }, ubicado: 'Cumbayá', poligono: null, capacidad: {}, costo_m2_construible: 1,
    normativa: {
      catastro: { clave_catastral: '1234567890', parroquia: 'CUMBAYA', area_terreno_lote_m2: area, propietario: { tipo: 'natural' }, avaluo_municipal: { total: 1 } },
      zonificacion: { codigo: 'A8', clasificacion: 'Suelo urbano', uso_principal: 'Residencial', forma_ocupacion: 'Aislada', pisos_maximos: pisos, altura_maxima_m: 16, lote_minimo_m2: 600, retiros: null },
      valoracion_municipal: { valor_m2_suelo: 100, parroquia: 'CUMBAYA' }, riesgos: [], cobertura: { zonificacion: true },
    },
  },
})
const pedir = async (cuerpo: Record<string, unknown>) => {
  const { POST } = await import('./precalificar/route')
  const req = new NextRequest('http://localhost/api/publico/aportantes/precalificar', { method: 'POST', body: JSON.stringify(cuerpo), headers: { 'content-type': 'application/json', 'x-forwarded-for': `9.9.9.${Math.floor(Math.random() * 250)}` } })
  const r = await POST(req); return { status: r.status, json: await r.json() }
}
const datos = { nombre: 'Prueba Local', telefono: '0991234567', consentimiento: true, entrada: '1234567' }

beforeEach(() => { upsert.mockClear(); actividad.mockClear(); consultar.mockReset() })

describe('/api/publico/aportantes/precalificar', () => {
  it('califica: registra predio, coordenadas y lead caliente', async () => {
    consultar.mockResolvedValue(cuerpoPredio(900, 4))
    const r = await pedir(datos)
    expect(r.status).toBe(200); expect(r.json.veredicto).toBe('califica')
    const lead = upsert.mock.calls[0][0] as Record<string, string>
    expect(lead.notas).toContain('Número de predio o clave catastral: 1234567890')
    expect(lead.notas).toContain('Coordenadas: -0.200000, -78.430000')
    expect(lead.notas).toContain('Tamaño del terreno: 900 m²')
    expect(lead.notas).toContain('CALIFICA')
    expect(lead.temperature).toBe('caliente'); expect(lead.servicio_detalle).toMatch(/^Aportante de terreno/)
    expect(JSON.stringify(r.json)).not.toMatch(/propietario|avaluo/i)
  })
  it('no califica: igual se registra, frío y con motivo; no hay veredicto de reunión', async () => {
    consultar.mockResolvedValue(cuerpoPredio(300, 4))
    const r = await pedir(datos)
    expect(r.json.veredicto).toBe('no_califica'); expect(upsert).toHaveBeenCalledTimes(1)
    expect((upsert.mock.calls[0][0] as Record<string, string>).temperature).toBe('frio')
    expect(r.json.motivos[0]).toContain('300 m²')
  })
  it('predio no encontrado: se registra y pasa a revisión (nunca se rechaza)', async () => {
    consultar.mockResolvedValue({ status: 404, body: { error: 'No hay ningún predio' } })
    const r = await pedir(datos)
    expect(r.json.veredicto).toBe('revision'); expect(upsert).toHaveBeenCalledTimes(1)
  })
  it('el Municipio no responde: revisión y registrado', async () => {
    consultar.mockRejectedValue(new Error('caído'))
    const r = await pedir(datos); expect(r.json.veredicto).toBe('revision'); expect(upsert).toHaveBeenCalledTimes(1)
  })
  it('sin consentimiento o sin teléfono válido no registra nada', async () => {
    consultar.mockResolvedValue(cuerpoPredio(900, 4))
    expect((await pedir({ ...datos, consentimiento: false })).status).toBe(400)
    expect((await pedir({ ...datos, telefono: '12' })).status).toBe(400)
    expect(upsert).not.toHaveBeenCalled()
  })
  it('varias calles con ese nombre: pide elegir y no registra', async () => {
    consultar.mockResolvedValue({ status: 200, body: { candidatos: [{ nombre: 'A' }, { nombre: 'B' }] } })
    const r = await pedir({ ...datos, entrada: 'Av. Principal' }); expect(r.json.candidatos).toEqual(['A', 'B']); expect(upsert).not.toHaveBeenCalled()
  })
  it('coordenadas, número de predio y dirección se leen distinto', async () => {
    const { parametrosDeBusqueda: f } = await import('@/lib/aportantes-precalificacion')
    expect(f('-0.2, -78.43')?.get('lat')).toBe('-0.2'); expect(f('12 34 567')?.get('clave')).toBe('1234567'); expect(f('Av. Naciones Unidas')?.get('direccion')).toBe('Av. Naciones Unidas')
  })
})
