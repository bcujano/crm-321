// Cuentas adicionales de un reel en las acciones del servidor (Byron, 2026-11-17): etiquetar y publicar validan y guardan la lista; si la pieza ya salió, las copias se crean.
import { NextRequest } from 'next/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

type Estado = { fila: any; fichas: any[]; actualizado: any; insertadas: any[]; eventos: any[] }
const est: Estado = { fila: null, fichas: [], actualizado: null, insertadas: [], eventos: [] }

vi.mock('@/lib/auth-helpers', () => ({ verifyAuth: vi.fn(async () => ({ agent: { id: 'a1', nombre: 'Byron', role: 'superadmin' }, isAdmin: true })) }))
vi.mock('@/lib/cliente-empresa', () => ({
  clienteDe: vi.fn(async () => ({
    from: (t: string) => {
      const respuesta = (data: any) => { const o: any = { eq: () => o, in: () => o, maybeSingle: async () => ({ data: Array.isArray(data) ? data[0] : data, error: null }), single: async () => ({ data: Array.isArray(data) ? data[0] : data, error: null }), then: (r: any) => r({ data, error: null }) }; return o }
      return {
        select: () => respuesta(t === 'estudio_biblioteca' ? est.fichas : t === 'publicaciones_programadas' ? (est.fila ? [est.fila] : []) : []),
        update: (c: any) => { est.actualizado = c; const o: any = { eq: () => o, select: () => o, single: async () => ({ data: { ...est.fila, ...c }, error: null }), then: (r: any) => r({ error: null }) }; return o },
        insert: (v: any) => {
          if (t === 'publicaciones_eventos') { est.eventos.push(v); return Promise.resolve({ error: null }) }
          const filas = Array.isArray(v) ? v : [v]; est.insertadas.push(...filas)
          return Object.assign(Promise.resolve({ error: null }), { select: async () => ({ data: filas.map((f, i) => ({ ...f, id: `c${i}` })), error: null }) })
        },
      }
    },
  })),
}))

import { POST } from '@/app/api/contenido-ia/route'

const ficha = (id: string, nombre: string, ig: string, pagina: string, extra: Record<string, unknown> = {}) => ({ id, nombre, contenido: { redes: { ig_id: ig, pagina_id: pagina }, identidad: { lineas: ['inmobiliaria'], no_nombra: [] }, ...extra } })
const llamar = (b: unknown) => POST(new NextRequest('http://x/api/contenido-ia', { method: 'POST', body: JSON.stringify(b) }))
const fila = (estado: string, par: Record<string, unknown> = {}) => ({ id: 'pz1', estado, caption: 'Mira cómo construimos', tipo: 'reel', plataformas: ['instagram'], empresa_id: 'E1', generacion: null, parametros: { cuenta_ig: '11111111', pagina_id: 'p1', marca_id: 'm321', ...par } })

beforeEach(() => {
  est.fichas = [ficha('m321', '321', '11111111', 'p1'), ficha('mbyron', 'Byron', '22222222', 'p2'), ficha('maiuda', 'AiUDA', '33333333', 'p3', { identidad: { lineas: ['ia'], no_nombra: ['321'] } })]
  est.fila = fila('por_aprobar'); est.actualizado = null; est.insertadas = []; est.eventos = []
})

describe('etiquetar · cuentas adicionales', () => {
  it('guarda la lista limpia, sin la principal ni repetidas', async () => {
    const r = await llamar({ action: 'etiquetar', id: 'pz1', cuentas_extra: ['22222222', '22222222', '11111111', 'x', '33333333'] })
    expect(r.status).toBe(200)
    expect(est.actualizado.parametros.cuentas_extra).toEqual(['22222222', '33333333'])
  })
  it('una cuenta sin ficha de marca se rechaza (400)', async () => {
    const r = await llamar({ action: 'etiquetar', id: 'pz1', cuentas_extra: ['99999999'] })
    expect(r.status).toBe(400)
    expect((await r.json()).error).toMatch(/ficha de marca/)
    expect(est.actualizado).toBeNull()
  })
  it('una lista vacía quita las adicionales', async () => {
    est.fila = fila('por_aprobar', { cuentas_extra: ['22222222'] })
    await llamar({ action: 'etiquetar', id: 'pz1', cuentas_extra: [] })
    expect(est.actualizado.parametros.cuentas_extra).toBeUndefined()
  })
  it('si el reel aún no salió, solo se guarda: no se crea ninguna copia todavía', async () => {
    await llamar({ action: 'etiquetar', id: 'pz1', cuentas_extra: ['22222222'] })
    expect(est.insertadas).toEqual([])
  })
  it('si el reel ya salió, las copias se crean de una vez, solo las que la regla de marca permite', async () => {
    est.fila = fila('publicado', {}) as any; (est.fila as any).caption = 'Con 321 construimos tu casa'
    const r = await llamar({ action: 'etiquetar', id: 'pz1', cuentas_extra: ['22222222', '33333333'] })
    expect(r.status).toBe(200)
    expect(est.insertadas.map((f) => f.parametros.cuenta_ig)).toEqual(['22222222'])   // AiUDA no puede nombrar «321»
    expect(est.eventos.some((e) => e.tipo === 'copia' && e.detalle.estado === 'omitida')).toBe(true)
  })
})

describe('publicar · cuentas adicionales', () => {
  const cuerpo = (extra: Record<string, unknown> = {}) => ({ action: 'publicar', id: 'pz1', cuenta_ig: '11111111', pagina_id: 'p1', cuando: '2999-01-01T12:00:00Z', ...extra })
  it('guarda las adicionales con la publicación; las copias las crea el publicador cuando salga la principal', async () => {
    const r = await llamar(cuerpo({ cuentas_extra: ['22222222', '33333333'] }))
    expect(r.status).toBe(200)
    expect(est.actualizado.estado).toBe('pendiente')
    expect(est.actualizado.parametros.cuentas_extra).toEqual(['22222222', '33333333'])
    expect(est.insertadas).toEqual([])
  })
  it('las colaboraciones de Instagram siguen funcionando junto con las cuentas adicionales', async () => {
    await llamar(cuerpo({ cuentas_extra: ['22222222'], colaboradores: ['@aliado'] }))
    expect(est.actualizado.parametros.colaboradores).toEqual(['aliado'])
    expect(est.actualizado.parametros.cuentas_extra).toEqual(['22222222'])
  })
  it('una adicional sin ficha de marca se rechaza (400) y no publica nada', async () => {
    const r = await llamar(cuerpo({ cuentas_extra: ['99999999'] }))
    expect(r.status).toBe(400)
    expect(est.actualizado).toBeNull()
  })
  it('sin enviar cuentas_extra conserva las que ya estaban guardadas', async () => {
    est.fila = fila('por_aprobar', { cuentas_extra: ['22222222'] })
    await llamar(cuerpo())
    expect(est.actualizado.parametros.cuentas_extra).toEqual(['22222222'])
  })
})
