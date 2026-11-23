import { describe, expect, it, vi } from 'vitest'
import { acotar, ponerEmpresa } from '@/lib/cliente-empresa'

// Constructor falso: anota cada llamada para ver qué se le pide a la base.
function falso() {
  const llamadas: string[] = []
  const builder: Record<string, unknown> = {}
  for (const m of ['select', 'update', 'delete', 'insert', 'upsert', 'eq', 'order']) {
    builder[m] = (...a: unknown[]) => { llamadas.push(`${m}(${a.map((x) => JSON.stringify(x)).join(',')})`); return builder }
  }
  const db = { from: (t: string) => { llamadas.push(`from(${t})`); return builder }, rpc: () => 'rpc' }
  return { db: db as never, llamadas }
}

describe('acotar', () => {
  it('select, update y delete agregan el filtro de empresa', () => {
    const { db, llamadas } = falso()
    const c = acotar(db, 'E1', new Set(['leads'])) as unknown as { from: (t: string) => Record<string, (...a: unknown[]) => unknown> }
    c.from('leads').select('*'); c.from('leads').update({ a: 1 }); c.from('leads').delete()
    expect(llamadas.filter((l) => l === 'eq("empresa_id","E1")')).toHaveLength(3)
  })
  it('insert fija el empresa_id de la sesión aunque el navegador mande otro', () => {
    const { db, llamadas } = falso()
    const c = acotar(db, 'E1', new Set(['leads'])) as unknown as { from: (t: string) => Record<string, (...a: unknown[]) => unknown> }
    c.from('leads').insert({ nombre: 'Ana', empresa_id: 'OTRA' })
    expect(llamadas).toContain('insert({"nombre":"Ana","empresa_id":"E1"})')
  })
  it('una tabla sin empresa_id no se toca', () => {
    const { db, llamadas } = falso()
    const c = acotar(db, 'E1', new Set(['leads'])) as unknown as { from: (t: string) => Record<string, (...a: unknown[]) => unknown> }
    c.from('otra').select('*')
    expect(llamadas.some((l) => l.startsWith('eq('))).toBe(false)
  })
  it('ponerEmpresa acepta una fila o varias', () => {
    expect(ponerEmpresa([{ a: 1 }, { a: 2 }], 'E')).toEqual([{ a: 1, empresa_id: 'E' }, { a: 2, empresa_id: 'E' }])
  })
})

describe('dos empresas a la vez (paso 4 de las demos)', () => {
  const abrir = (empresa: string) => {
    const { db, llamadas } = falso()
    const c = acotar(db, empresa, new Set(['leads', 'citas'])) as unknown as { from: (t: string) => Record<string, (...a: unknown[]) => unknown> }
    return { c, llamadas }
  }
  it('cada empresa solo pregunta por lo suyo, nunca por lo de la otra', () => {
    const a = abrir('EMPRESA_A'), b = abrir('EMPRESA_B')
    for (const x of [a, b]) { x.c.from('leads').select('*'); x.c.from('citas').update({ estado: 'x' }); x.c.from('leads').delete() }
    expect(a.llamadas.filter((l) => l.startsWith('eq('))).toEqual(Array(3).fill('eq("empresa_id","EMPRESA_A")'))
    expect(b.llamadas.filter((l) => l.startsWith('eq('))).toEqual(Array(3).fill('eq("empresa_id","EMPRESA_B")'))
  })
  it('una empresa no puede escribir filas a nombre de la otra, ni una ni varias', () => {
    const a = abrir('EMPRESA_A')
    a.c.from('leads').insert({ nombre: 'Ana', empresa_id: 'EMPRESA_B' })
    a.c.from('leads').upsert([{ nombre: 'Luis', empresa_id: 'EMPRESA_B' }, { nombre: 'Eva' }])
    expect(a.llamadas.join('|')).not.toContain('EMPRESA_B')
    expect(a.llamadas.filter((l) => l.startsWith('insert(') || l.startsWith('upsert(')).every((l) => l.includes('EMPRESA_A'))).toBe(true)
  })
})


describe('falla cerrado (traído de montestechec)', () => {
  const sesion = (empresa_id: string | null) => ({ agent: { id: 'a', empresa_id }, isAdmin: true }) as never
  it('sin empresa en la sesión lanza error, salvo EMPRESA_UNICA=1', async () => {
    vi.resetModules()
    vi.doMock('@/lib/supabase', () => ({ getServiceClient: () => ({ from: () => ({}), rpc: async () => ({ data: ['leads'], error: null }) }) }))
    const m = await import('@/lib/cliente-empresa')
    delete process.env.EMPRESA_UNICA
    await expect(m.clienteDe(sesion(null))).rejects.toThrow(/aislar los datos por empresa/)
    process.env.EMPRESA_UNICA = '1'
    await expect(m.clienteDe(sesion(null))).resolves.toBeTruthy()
    delete process.env.EMPRESA_UNICA
  })
  it('sin la función de la 061 lanza error, salvo EMPRESA_UNICA=1', async () => {
    vi.resetModules()
    vi.doMock('@/lib/supabase', () => ({ getServiceClient: () => ({ from: () => ({}), rpc: async () => ({ data: null, error: { message: 'no existe' } }) }) }))
    const m = await import('@/lib/cliente-empresa')
    delete process.env.EMPRESA_UNICA
    await expect(m.clienteDe(sesion('E1'))).rejects.toThrow(/migración 061/)
    process.env.EMPRESA_UNICA = '1'
    await expect(m.clienteDe(sesion('E1'))).resolves.toBeTruthy()
    delete process.env.EMPRESA_UNICA
  })
  it('con empresa y con la función, acota', async () => {
    vi.resetModules()
    vi.doMock('@/lib/supabase', () => ({ getServiceClient: () => ({ from: () => ({}), rpc: async () => ({ data: ['leads'], error: null }) }) }))
    const m = await import('@/lib/cliente-empresa')
    await expect(m.clienteDe(sesion('E1'))).resolves.toBeTruthy()
  })
})
