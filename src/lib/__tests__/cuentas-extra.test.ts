// Reel para varias cuentas (Byron, 2026-11-17): la cuenta principal da la marca al reel; las demás reciben una COPIA cuando la principal sale,
// siempre que el reel pueda salir por esa cuenta (marca de agua y lo que dice son de esa marca). Si no, se omite con su motivo.
import { describe, expect, it, vi } from 'vitest'
import { MAX_CUENTAS_EXTRA, filaCopia, limpiarCuentasExtra, planCopias, propagarACuentasExtra } from '@/lib/marketing/cuentas-extra'
import type { FichaMarca } from '@/lib/marketing/marcas'

const ficha = (id: string, nombre: string, ig: string, pagina: string, extra: Partial<FichaMarca['contenido']> = {}): FichaMarca => ({
  id, nombre, contenido: { redes: { ig_id: ig, pagina_id: pagina }, identidad: { lineas: ['inmobiliaria'], no_nombra: [] }, ...extra },
})
const F321 = ficha('m321', '321', '11111111', 'p1')
const FBYRON = ficha('mbyron', 'Byron', '22222222', 'p2')
const FAIUDA = ficha('maiuda', 'AiUDA', '33333333', 'p3', { identidad: { lineas: ['ia'], no_nombra: ['321'], no_ofrece: [] } })
const FICHAS = [F321, FBYRON, FAIUDA]

const pieza = (par: Record<string, unknown> = {}, extra: Record<string, unknown> = {}) => ({
  id: 'p-principal', tipo: 'reel', caption: 'Mira cómo construimos en Quito', plataformas: ['instagram', 'facebook'], media_urls: ['https://v.test/reel.mp4'],
  origen: 'ia', linea: 'marca_personal', empresa_id: 'E1', estado: 'publicado', intentos: 1, resultado: [{ ok: true }], error_mensaje: null,
  created_at: '2026-11-17T00:00:00Z', updated_at: '2026-11-17T00:00:00Z', aprobado_por: 'ag1', aprobado_at: '2026-11-17T00:00:00Z', regla_id: null,
  parametros: { cuenta_ig: '11111111', pagina_id: 'p1', marca_id: 'm321', cuentas_extra: ['22222222', '33333333'], colaboradores: ['aliado'], ...par }, ...extra,
})

describe('limpiarCuentasExtra', () => {
  it('quita lo inválido, lo repetido y la cuenta principal', () => {
    expect(limpiarCuentasExtra(['22222222', 'abc', '22222222', '11111111', ' 33333333 ', null, 5], '11111111')).toEqual(['22222222', '33333333'])
  })
  it('no es una lista → vacía', () => { expect(limpiarCuentasExtra(undefined)).toEqual([]); expect(limpiarCuentasExtra('22222222')).toEqual([]) })
  it(`como máximo ${MAX_CUENTAS_EXTRA}`, () => {
    const muchas = Array.from({ length: 9 }, (_, i) => `4000000${i}`)
    expect(limpiarCuentasExtra(muchas)).toHaveLength(MAX_CUENTAS_EXTRA)
  })
})

describe('planCopias · la regla de marca decide a qué cuentas puede salir', () => {
  it('un reel sin marca de agua ni nombres prohibidos sale por las dos cuentas', () => {
    const p = planCopias(pieza(), FICHAS)
    expect(p.crear.map((c) => c.ig_id)).toEqual(['22222222', '33333333'])
    expect(p.omitidas).toEqual([])
  })
  it('un reel que dice «321» NO sale por AiUDA (no nombra 321): se omite con el motivo', () => {
    const p = planCopias(pieza({}, { caption: 'Con 321 construimos tu casa' }), FICHAS)
    expect(p.crear.map((c) => c.ig_id)).toEqual(['22222222'])
    expect(p.omitidas).toHaveLength(1)
    expect(p.omitidas[0].ig_id).toBe('33333333')
    expect(p.omitidas[0].motivo).toMatch(/321/)
  })
  it('un reel con la marca de agua de 321 no sale por la cuenta de otra marca', () => {
    const p = planCopias(pieza({ marca_agua: { marca: '321' } }), FICHAS)
    expect(p.crear.map((c) => c.ig_id)).toEqual([])
    expect(p.omitidas.map((o) => o.ig_id)).toEqual(['22222222', '33333333'])
    expect(p.omitidas[0].motivo).toMatch(/marca de agua/)
  })
  it('una cuenta sin ficha de marca se omite', () => {
    const p = planCopias(pieza({ cuentas_extra: ['99999999'] }), FICHAS)
    expect(p.omitidas[0].motivo).toMatch(/ficha de marca/)
  })
  it('una pieza sin cuentas extra no genera nada', () => {
    expect(planCopias(pieza({ cuentas_extra: undefined }), FICHAS)).toEqual({ crear: [], omitidas: [] })
  })
})

describe('filaCopia', () => {
  const destino = { ig_id: '22222222', pagina_id: 'p2', ficha: FBYRON }
  const fila: any = filaCopia(pieza(), destino, '2026-11-17T12:00:00.000Z')
  it('es una publicación nueva, pendiente y para ahora, sin lo que es de la pieza original', () => {
    expect(fila.estado).toBe('pendiente'); expect(fila.intentos).toBe(0); expect(fila.fecha_programada).toBe('2026-11-17T12:00:00.000Z')
    for (const k of ['id', 'created_at', 'updated_at', 'resultado', 'error_mensaje', 'regla_id']) expect(fila[k]).toBeUndefined()
  })
  it('lleva el mismo video y texto, y la cuenta, la página y la marca de su destino', () => {
    expect(fila.media_urls).toEqual(['https://v.test/reel.mp4']); expect(fila.caption).toBe('Mira cómo construimos en Quito')
    expect(fila.parametros.cuenta_ig).toBe('22222222'); expect(fila.parametros.pagina_id).toBe('p2'); expect(fila.parametros.marca_id).toBe('mbyron')
    expect(fila.parametros.reglas_marca.marca).toBe('Byron')
  })
  it('sabe de cuál viene y no vuelve a copiarse; los colaboradores se quedan en la principal', () => {
    expect(fila.parametros.copia_de).toBe('p-principal')
    expect(fila.parametros.cuentas_extra).toBeUndefined(); expect(fila.parametros.colaboradores).toBeUndefined()
    expect(fila.parametros.publicar_al_terminar).toBeUndefined()
  })
  it('conserva la empresa y la plataforma de Facebook solo si el destino tiene página', () => {
    expect(fila.empresa_id).toBe('E1'); expect(fila.plataformas).toEqual(['instagram', 'facebook'])
    const sinPagina: any = filaCopia(pieza(), { ig_id: '22222222', ficha: FBYRON }, '2026-11-17T12:00:00.000Z')
    expect(sinPagina.plataformas).toEqual(['instagram']); expect(sinPagina.parametros.pagina_id).toBeUndefined()
  })
})

// Base simulada: filas de publicaciones_programadas, con el filtro por parametros->>copia_de.
function baseFalsa(existentes: { id: string; parametros: Record<string, unknown> }[] = []) {
  const estado = { insertadas: [] as any[], actualizadoPrincipal: null as any, eventos: [] as any[] }
  const db: any = { from: (t: string) => ({
    select: () => ({ eq: async () => ({ data: existentes, error: null }) }),
    insert: (v: any) => {
      if (t === 'publicaciones_eventos') { estado.eventos.push(v); return Promise.resolve({ error: null }) }
      const filas = Array.isArray(v) ? v : [v]
      estado.insertadas.push(...filas)
      return Object.assign(Promise.resolve({ error: null }), { select: async () => ({ data: filas.map((f, i) => ({ ...f, id: `copia-${estado.insertadas.length - filas.length + i + 1}` })), error: null }) })
    },
    update: (c: any) => { estado.actualizadoPrincipal = c; return { eq: async () => ({ error: null }) } },
  }) }
  return { db, estado }
}

describe('propagarACuentasExtra', () => {
  it('crea una copia por cuenta que puede llevarlo y lo anota en la pieza y en su historial', async () => {
    const { db, estado } = baseFalsa()
    const r = await propagarACuentasExtra(db, pieza() as any, FICHAS)
    expect(r.creadas).toHaveLength(2)
    expect(estado.insertadas.map((f) => f.parametros.cuenta_ig)).toEqual(['22222222', '33333333'])
    expect(estado.actualizadoPrincipal.parametros.copias.map((c: any) => c.estado)).toEqual(['creada', 'creada'])
    expect(estado.eventos.length).toBeGreaterThan(0)
  })
  it('lo que no puede salir se omite y queda dicho con su motivo, sin crear nada', async () => {
    const { db, estado } = baseFalsa()
    const r = await propagarACuentasExtra(db, pieza({}, { caption: 'Con 321 construimos' }) as any, FICHAS)
    expect(r.creadas).toHaveLength(1); expect(r.omitidas).toHaveLength(1)
    expect(estado.insertadas).toHaveLength(1)
    expect(estado.actualizadoPrincipal.parametros.copias.find((c: any) => c.estado === 'omitida').motivo).toMatch(/321/)
  })
  it('es idempotente: si la copia ya existe no se vuelve a crear', async () => {
    const { db, estado } = baseFalsa([{ id: 'ya', parametros: { cuenta_ig: '22222222', copia_de: 'p-principal' } }])
    const r = await propagarACuentasExtra(db, pieza() as any, FICHAS)
    expect(r.creadas).toHaveLength(1)
    expect(estado.insertadas.map((f) => f.parametros.cuenta_ig)).toEqual(['33333333'])
  })
  it('una copia no genera copias de sí misma', async () => {
    const { db, estado } = baseFalsa()
    const r = await propagarACuentasExtra(db, pieza({ copia_de: 'otra' }) as any, FICHAS)
    expect(r.creadas).toEqual([]); expect(estado.insertadas).toEqual([])
  })
  it('sin cuentas extra no toca la base', async () => {
    const { db, estado } = baseFalsa()
    const from = vi.spyOn(db, 'from')
    await propagarACuentasExtra(db, pieza({ cuentas_extra: undefined }) as any, FICHAS)
    expect(from).not.toHaveBeenCalled(); expect(estado.insertadas).toEqual([])
  })
})
