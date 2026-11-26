// Prueba del programa de aliados sin tocar la base real: Supabase y el CRM están simulados.
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

type Fila = Record<string, unknown>
const tablas: Record<string, Fila[]> = { aliados: [], leads: [] }
const escrituras: { tabla: string; op: string; datos: Fila }[] = []
let tablaFalta = false
const consulta = (tabla: string) => {
  let filtro: [string, unknown] | null = null
  const q = {
    select: () => q, in: () => q, order: () => q,
    eq: (k: string, v: unknown) => { filtro = [k, v]; return q },
    limit: async () => (tablaFalta && tabla === 'aliados') ? { data: null, error: { message: 'relation "public.aliados" does not exist' } }
      : { data: tabla === 'agents' ? [{ id: 'A1' }] : (tablas[tabla] || []).filter((f) => !filtro || f[filtro[0]] === filtro[1]), error: null },
    insert: async (datos: Fila) => { escrituras.push({ tabla, op: 'insert', datos }); tablas[tabla].push({ id: `al-${tablas[tabla].length + 1}`, ...datos }); return { error: null } },
    update: (datos: Fila) => ({ eq: async () => { escrituras.push({ tabla, op: 'update', datos }); return { error: null } } }),
  }
  return q
}
const upsert = vi.fn(async (d: Fila) => ({ lead: { id: 'L-nuevo', ...d }, isNew: true }))
const actividad = vi.fn(async () => ({}))
const buscar = vi.fn(async (_t: string): Promise<Fila | null> => null)
vi.mock('@/lib/supabase', () => ({ getServiceClient: () => ({ from: consulta }) }))
vi.mock('@/lib/leads-service', () => ({ upsertLeadByPhone: upsert, createActivity: actividad, findLeadByPhone: buscar }))
vi.mock('@/lib/errores', () => ({ avisarError: vi.fn(async () => undefined), resumirError: () => '' }))

const pedir = async (ruta: 'registro' | 'referido', cuerpo: Fila) => {
  const { POST } = ruta === 'registro' ? await import('./route') : await import('./referido/route')
  const req = new NextRequest('http://localhost/api/publico/aliados', { method: 'POST', body: JSON.stringify(cuerpo), headers: { 'content-type': 'application/json', 'x-forwarded-for': `8.8.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}` } })
  const r = await POST(req); return { status: r.status, json: await r.json() }
}
const aliado = { nombre: 'Prueba Aliada', empresa: 'Inmo Prueba', tipo: 'corredor', telefono: '0991112233', email: 'a@prueba.ec', consentimiento: true }
const cliente = { aliado_telefono: '+593 99 111 2233', nombre: 'Prueba Cliente', telefono: '0987654321', interes: 'cargotectura', detalle: 'Quiere una cabaña en Tumbaco', consentimiento: true }

beforeEach(() => { tablas.aliados = []; tablas.leads = []; escrituras.length = 0; tablaFalta = false; upsert.mockClear(); actividad.mockClear(); buscar.mockReset(); buscar.mockResolvedValue(null) })

describe('registro de aliado', () => {
  it('guarda al aliado con el teléfono en formato del CRM y NO crea lead (no recibe seguimiento de ventas)', async () => {
    const r = await pedir('registro', aliado)
    expect(r.status).toBe(200); expect(r.json.nuevo).toBe(true)
    expect(tablas.aliados[0]).toMatchObject({ nombre: 'Prueba Aliada', empresa: 'Inmo Prueba', tipo: 'corredor', telefono: '593991112233' })
    expect(upsert).not.toHaveBeenCalled()
    expect(String(r.json.wa)).toMatch(/^https:\/\/wa\.me\/\d+\?text=/)
  })
  it('el botón de WhatsApp (Embudo) manda empresa y tipo dentro de config; un tipo raro queda «otro»', async () => {
    await pedir('registro', { nombre: 'X Prueba', telefono: '0991112244', consentimiento: true, config: { empresa: 'Lotes SA', tipo: 'astronauta' } })
    expect(tablas.aliados[0]).toMatchObject({ empresa: 'Lotes SA', tipo: 'otro' })
  })
  it('si ya estaba registrado no se duplica y solo completa lo que faltaba', async () => {
    tablas.aliados.push({ id: 'al-1', nombre: 'Prueba Aliada', empresa: 'La de antes', email: null, telefono: '593991112233' })
    const r = await pedir('registro', aliado)
    expect(r.json.nuevo).toBe(false); expect(tablas.aliados).toHaveLength(1)
    expect(escrituras.find((e) => e.op === 'update')?.datos).toMatchObject({ email: 'a@prueba.ec' })
    expect(escrituras.find((e) => e.op === 'update')?.datos).not.toHaveProperty('empresa')
  })
  it('sin consentimiento o teléfono inválido no guarda nada', async () => {
    expect((await pedir('registro', { ...aliado, consentimiento: false })).status).toBe(400)
    expect((await pedir('registro', { ...aliado, telefono: '123' })).status).toBe(400)
    expect(tablas.aliados).toHaveLength(0)
  })
  it('sin la migración 119 avisa claro y ofrece WhatsApp', async () => {
    tablaFalta = true
    const r = await pedir('registro', aliado)
    expect(r.status).toBe(500); expect(r.json.error).toMatch(/aún no está abierto/); expect(r.json.wa).toBeTruthy()
  })
})

describe('cliente referido', () => {
  beforeEach(() => { tablas.aliados.push({ id: 'al-1', nombre: 'Prueba Aliada', empresa: 'Inmo Prueba', telefono: '593991112233' }) })
  it('cliente nuevo: entra como lead «referido», con el aliado en Notas, ligado por aliado_id y con Actividad', async () => {
    const r = await pedir('referido', cliente)
    expect(r.json).toMatchObject({ ok: true, estado: 'registrado' })
    const lead = upsert.mock.calls[0][0] as Record<string, string>
    expect(lead.source).toBe('referido'); expect(lead.telefono).toBe('593987654321')
    expect(lead.servicio_detalle).toMatch(/^Cargotectura/)
    expect(lead.notas).toContain('Origen: Aliado · Prueba Aliada (Inmo Prueba)')
    expect(lead.notas).toContain('Qué busca: Casa, cabaña o local en contenedor')
    expect(escrituras.find((e) => e.tabla === 'leads')?.datos).toMatchObject({ aliado_id: 'al-1' })
    expect(actividad).toHaveBeenCalledTimes(1)
  })
  it('cliente que ya estaba en el CRM: no se asigna, no se toca el lead y queda nota para el equipo', async () => {
    buscar.mockResolvedValue({ id: 'L-viejo', aliado_id: null })
    const r = await pedir('referido', cliente)
    expect(r.json.estado).toBe('ya_existia'); expect(upsert).not.toHaveBeenCalled()
    expect(escrituras.some((e) => e.tabla === 'leads')).toBe(false)
    expect((actividad.mock.calls[0] as unknown as [{ description: string }])[0].description).toMatch(/ya estaba en el CRM/)
  })
  it('el mismo aliado lo vuelve a registrar: «ya es tuyo», sin duplicar', async () => {
    buscar.mockResolvedValue({ id: 'L-viejo', aliado_id: 'al-1' })
    const r = await pedir('referido', cliente)
    expect(r.json.estado).toBe('ya_tuyo'); expect(upsert).not.toHaveBeenCalled(); expect(actividad).not.toHaveBeenCalled()
  })
  it('un WhatsApp que no es de un aliado registrado no crea nada', async () => {
    const r = await pedir('referido', { ...cliente, aliado_telefono: '0990000000' })
    expect(r.status).toBe(404); expect(upsert).not.toHaveBeenCalled()
  })
  it('«otra cosa» guarda lo que escribió el aliado como servicio', async () => {
    await pedir('referido', { ...cliente, interes: 'otro', detalle: 'Bodega en Calderón' })
    expect((upsert.mock.calls[0][0] as Record<string, string>).servicio_detalle).toBe('Otro: Bodega en Calderón')
  })
  it('sin consentimiento del cliente, o el cliente con el WhatsApp del aliado: no registra', async () => {
    expect((await pedir('referido', { ...cliente, consentimiento: false })).status).toBe(400)
    expect((await pedir('referido', { ...cliente, telefono: '0991112233' })).status).toBe(400)
    expect(upsert).not.toHaveBeenCalled()
  })
})
