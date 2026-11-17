// Crear un reel con cuentas adicionales (Byron, 2026-11-17): la principal es obligatoria, cada adicional debe tener su ficha de marca, y la lista queda guardada con la pieza.
import { NextRequest } from 'next/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const est: { fichas: any[]; insertadas: any[] } = { fichas: [], insertadas: [] }
vi.mock('@/lib/auth-helpers', () => ({ verifyAuth: vi.fn(async () => ({ agent: { id: 'a1', nombre: 'Byron', role: 'superadmin' }, isAdmin: true })) }))
vi.mock('@/lib/automatizaciones', () => ({ config: vi.fn(async () => null) }))
vi.mock('@/lib/marketing/fabrica', () => ({ prepararParaFabrica: vi.fn(async () => null) }))   // la marca de la principal ya está probada en marcas.test.ts
vi.mock('@/lib/cliente-empresa', () => ({
  clienteDe: vi.fn(async () => ({
    from: (t: string) => {
      const resp = (data: any) => { const o: any = { eq: () => o, in: () => o, neq: () => o, not: () => o, order: () => o, limit: () => o, maybeSingle: async () => ({ data: null, error: null }), single: async () => ({ data: null, error: null }), then: (r: any) => r({ data, error: null }) }; return o }
      return {
        select: () => resp(t === 'estudio_biblioteca' ? est.fichas : []),
        insert: (v: any) => {
          if (t === 'publicaciones_eventos') return Promise.resolve({ error: null })
          const filas = Array.isArray(v) ? v : [v]; if (t === 'publicaciones_programadas') est.insertadas.push(...filas)
          return Object.assign(Promise.resolve({ error: null }), { select: async () => ({ data: filas.map((f, i) => ({ ...f, id: `n${i}` })), error: null }) })
        },
        update: () => resp([]),
      }
    },
  })),
}))
import { POST } from '@/app/api/contenido-ia/route'

const ficha = (id: string, nombre: string, ig: string) => ({ id, nombre, contenido: { redes: { ig_id: ig, pagina_id: `p${ig}` }, identidad: { lineas: ['inmobiliaria'] } } })
const base = { action: 'crear_pieza', origen: 'tema', linea: 'marca_personal', tipo: 'carrusel', motor_imagen: 'carrusel', tema: 'Cómo construimos una casa contenedor en Quito', fecha_programada: '2999-01-01T12:00:00Z', requiere_aprobacion: true, plataformas: ['instagram'] }
const crear = (extra: Record<string, unknown>) => POST(new NextRequest('http://x/api/contenido-ia', { method: 'POST', body: JSON.stringify({ ...base, ...extra }) }))

beforeEach(() => { est.insertadas = []; est.fichas = [ficha('m321', '321', '11111111'), ficha('mbyron', 'Byron', '22222222'), ficha('maiuda', 'AiUDA', '33333333')] })

describe('crear_pieza · cuentas adicionales', () => {
  it('guarda las adicionales con la pieza, sin la principal ni repetidas', async () => {
    const r = await crear({ cuenta_ig: '11111111', pagina_id: 'p11111111', cuentas_extra: ['22222222', '22222222', '11111111', '33333333'] })
    expect(r.status).toBe(200)
    expect(est.insertadas[0].parametros.cuenta_ig).toBe('11111111')
    expect(est.insertadas[0].parametros.cuentas_extra).toEqual(['22222222', '33333333'])
  })
  it('sin cuenta principal no se aceptan adicionales (400)', async () => {
    const r = await crear({ cuentas_extra: ['22222222'] })
    expect(r.status).toBe(400)
    expect((await r.json()).error).toMatch(/cuenta principal/)
    expect(est.insertadas).toEqual([])
  })
  it('una adicional sin ficha de marca se rechaza (400) y no se crea nada', async () => {
    const r = await crear({ cuenta_ig: '11111111', cuentas_extra: ['99999999'] })
    expect(r.status).toBe(400)
    expect((await r.json()).error).toMatch(/ficha de marca/)
    expect(est.insertadas).toEqual([])
  })
  it('sin adicionales todo sigue igual: la pieza no trae la lista', async () => {
    const r = await crear({ cuenta_ig: '11111111' })
    expect(r.status).toBe(200)
    expect(est.insertadas[0].parametros.cuentas_extra).toBeUndefined()
  })
})
