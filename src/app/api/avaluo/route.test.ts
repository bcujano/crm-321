// Ruta /api/avaluo de punta a punta, con la base de datos y la IA simuladas: modo corredor u perito, datos mínimos, casos que se derivan a perito,
// y la firma con rastro (B1, B2, B4, B7). No toca Supabase ni OpenAI.
import { NextRequest } from 'next/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const estado: { auth: any; fila: any; insertado: any; actualizado: any } = { auth: null, fila: null, insertado: null, actualizado: null }
const AUTH = () => ({ agent: { id: 'a1', nombre: 'Byron', role: 'superadmin', empresa_id: undefined }, isAdmin: true })

vi.mock('@/lib/auth-helpers', () => ({ verifyAuth: vi.fn(async () => estado.auth) }))
vi.mock('@/lib/cliente-empresa', () => ({
  clienteDe: vi.fn(async () => ({
    from: (t: string) => ({
      insert: (v: any) => {
        if (t === 'avaluos') estado.insertado = v
        return Object.assign(Promise.resolve({ error: null }), { select: () => ({ single: async () => ({ data: { id: 'av1', ...v }, error: null }) }) })
      },
      select: () => ({ eq: () => ({ single: async () => ({ data: estado.fila, error: null }) }) }),
      update: (c: any) => { estado.actualizado = c; return { eq: () => ({ select: () => ({ single: async () => ({ data: { ...estado.fila, ...c }, error: null }) }) }) } },
      delete: () => ({ eq: async () => ({}) }),
    }),
  })),
}))

vi.mock('@/lib/ia-chat', () => ({ chatIA: vi.fn() }))

import { chatIA } from '@/lib/ia-chat'
import { PATCH, POST } from '@/app/api/avaluo/route'
import { MOTOR_VERSION, conciliar, metodoComparativo, metodoCosto } from '@/lib/avaluo'

const cuerpo = (extra: Record<string, unknown> = {}, informe: Record<string, unknown> = {}) => ({
  sujeto: { direccion: 'Calle 1 y Calle 2, Cumbayá', sector: 'Cumbayá', tipologia: 'casa', metros_construccion: '120', metros_terreno: '200', edad: '10', estado: 3 },
  informe: { proposito: 'Referencia comercial para venta', codigo_catastral: '1234567', gravamenes: 'Ninguno', fotos_reales: true, ...informe },
  comparables: [1, 2, 3].map((i) => ({ metros: '120', precio: String(150000 + i * 2000), edad: '8', estado: 3, url: `https://x.test/${i}`, fecha_observacion: '2026-11-01', ubicacion: 'Cumbayá' })),
  costo: { vrn_m2: 700, precio_m2_terreno: 250 },
  config: {}, ...extra,
})
const post = (b: unknown) => POST(new NextRequest('http://x/api/avaluo', { method: 'POST', body: JSON.stringify(b) }))
const patch = (b: unknown) => PATCH(new NextRequest('http://x/api/avaluo', { method: 'PATCH', body: JSON.stringify(b) }))
const PERITO = { nombre: 'Ana Perito', entidad: 'SB', registro: 'PA-2003-550', vigencia: '2999-12-31' }

const MEMORIA_OK = [1, 2, 4, 9, 10, 11].map((n) => `## ${n}. Sección ${n}\nTexto de la memoria sin cifras propias.`).join('\n')
// La memoria pasa por la puerta única de IA (chatIA): se simula su respuesta o su fallo.
const ia = (content: string, ok = true) => vi.mocked(chatIA).mockImplementation(async () => {
  if (!ok) throw new Error('sin cuota')
  return { texto: content, proveedor: 'openai', modelo: 'gpt-4.1', costo: 0, entrada: 0, salida: 0 }
})

beforeEach(() => {
  estado.auth = AUTH(); estado.fila = null; estado.insertado = null; estado.actualizado = null
  ia(MEMORIA_OK)
})
afterEach(() => { vi.unstubAllGlobals() })

describe('POST · modo corredor (OVR)', () => {
  it('emite una Opinión de Valor Referencial con su aviso legal, sin llamarla avalúo y con vigencia de 90 días', async () => {
    const r = await post(cuerpo())
    expect(r.status).toBe(200)
    const md: string = estado.insertado.informe_md
    expect(md).toMatch(/^# Opinión de Valor Referencial de Mercado \(OVR\)/)
    expect(md).toMatch(/AVISO LEGAL/)
    expect(md).toMatch(/Rango de valor referencial de mercado/)
    expect(md).not.toMatch(/Avalúo comercial/)
    expect(md).toMatch(/Vigencia: 90 días/)
    expect(estado.insertado.datos.modo_firma).toBe('corredor')
    expect(estado.insertado.datos.vigencia_hasta).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(md).toMatch(/Valor de realización \(venta rápida, castigo 5 %/)
    expect(md).toMatch(/Fuente del castigo del 5 %/)
  })

  it('se corta y deriva a un perito si el propósito es un crédito bancario (422)', async () => {
    const r = await post(cuerpo({}, { proposito: 'Crédito hipotecario, banco, cooperativa o BIESS' }))
    expect(r.status).toBe(422)
    const j = await r.json()
    expect(j.requiere_perito).toBe(true)
    expect(j.error).toMatch(/perito calificado/)
    expect(estado.insertado).toBeNull()
  })

  it('se corta si el propietario declara una hipoteca', async () => {
    expect((await post(cuerpo({}, { gravamenes: 'Hipoteca vigente a favor de un banco' }))).status).toBe(422)
  })

  it('se corta con menos de 3 comparables', async () => {
    const b = cuerpo(); b.comparables = b.comparables.slice(0, 2)
    expect((await post(b)).status).toBe(422)
  })

  it('exige el código catastral y la declaración de gravámenes (400)', async () => {
    const r = await post(cuerpo({}, { codigo_catastral: '', gravamenes: '' }))
    expect(r.status).toBe(400)
    const j = await r.json()
    expect(j.error).toMatch(/código catastral/)
    expect(j.error).toMatch(/gravámenes/)
  })

  it('si el código catastral escrito no es el de la normativa consultada, no se mezclan (400)', async () => {
    const b: any = cuerpo(); b.normativa = { catastro: { clave_catastral: '9999999' }, zonificacion: { retiros: {} }, fuente: { nombre: 'x' }, consultado_en: new Date().toISOString() }
    const r = await post(b)
    expect(r.status).toBe(400)
    expect((await r.json()).error).toMatch(/no coincide/)
  })

  it('exige la confirmación de fotos reales (400)', async () => {
    const r = await post(cuerpo({}, { fotos_reales: false }))
    expect(r.status).toBe(400)
    expect((await r.json()).error).toMatch(/fotos reales/)
  })

  it('exige fecha en cada comparable (400)', async () => {
    const b = cuerpo(); (b.comparables[0] as any).fecha_observacion = ''
    const r = await post(b)
    expect(r.status).toBe(400)
    expect((await r.json()).error).toMatch(/fecha/)
  })

  it('un castigo distinto de 5 % sin fuente nueva se rechaza (400)', async () => {
    expect((await post(cuerpo({ config: { realizacion: { castigo_pct: 12 } } }))).status).toBe(400)
  })
})

describe('POST · memoria técnica (A8, A9)', () => {
  it('si la IA falla NO se emite el informe (502) y no se guarda nada', async () => {
    ia('', false)
    const r = await post(cuerpo())
    expect(r.status).toBe(502)
    expect((await r.json()).error).toMatch(/memoria técnica/)
    expect(estado.insertado).toBeNull()
  })
  it('una memoria incompleta, incluso tras reintentar, no se emite (502)', async () => {
    ia('## 1. Objeto\nsolo esto')
    const r = await post(cuerpo())
    expect(r.status).toBe(502)
    expect((await r.json()).error).toMatch(/incompleta/)
    expect(estado.insertado).toBeNull()
  })
  it('una memoria que cita una cifra que no sale del cálculo se guarda con aviso y NO se puede firmar', async () => {
    ia(MEMORIA_OK + '\nEl terreno vale $987.654 según nuestro análisis.')
    const r = await post(cuerpo())
    expect(r.status).toBe(200)
    expect(estado.insertado.verificacion.cifras_no_respaldadas).toContain(987654)
    expect(estado.insertado.verificacion.memoria_coincide).toBe(false)
    expect(estado.insertado.informe_md).toMatch(/cifras que no salen del cálculo/)
    estado.fila = { id: 'av1', estado: 'emitido', datos: {}, informe_md: '# x', resultados: {}, valor_min: 1, valor_sugerido: 2, valor_max: 3, verificacion: estado.insertado.verificacion, empresa_id: null }
    expect((await patch({ id: 'av1' })).status).toBe(409)
  })
  it('los datos que una IA sugirió y la persona confirmó quedan declarados en el informe', async () => {
    const r = await post(cuerpo({ datos_ia: ['estado', 'mantenimiento'] }))
    expect(r.status).toBe(200)
    expect(estado.insertado.informe_md).toMatch(/Datos sugeridos por IA y confirmados por quien firma \| estado, mantenimiento/)
    expect(estado.insertado.datos.datos_sugeridos_ia).toEqual(['estado', 'mantenimiento'])
  })
  it('una memoria completa y sin cifras ajenas queda verificada', async () => {
    await post(cuerpo())
    expect(estado.insertado.verificacion.memoria_completa).toBe(true)
    expect(estado.insertado.verificacion.cifras_no_respaldadas).toEqual([])
  })
})

describe('POST · tabla de 9 estados, supuestos y reproducibilidad (tramos 5 y 6)', () => {
  it('acepta un estado intermedio de la tabla (2,5) y rechaza uno que no existe (2,2)', async () => {
    const ok = cuerpo(); (ok.sujeto as any).estado = 2.5
    expect((await post(ok)).status).toBe(200)
    const mal = cuerpo(); (mal.sujeto as any).estado = 2.2
    const r = await post(mal)
    expect(r.status).toBe(400)
    expect((await r.json()).error).toMatch(/estado/i)
  })
  it('el informe imprime el estado de Heidecke, los supuestos con su origen y la versión del motor', async () => {
    await post(cuerpo())
    const md: string = estado.insertado.informe_md
    expect(md).toMatch(/Estado de conservación \(Heidecke\)/)
    expect(md).toMatch(/### Supuestos de la herramienta y su origen/)
    expect(md).toMatch(/Supuesto de la herramienta/)
    expect(md).toMatch(/Con fuente: Tabla de Ross-Heidecke de 9 estados/)
    expect(md).toMatch(new RegExp(`Motor de cálculo versión ${MOTOR_VERSION.replace('.', '\\.')}`))
  })
  it('guarda la versión del motor, las tablas y los comparables usados', async () => {
    await post(cuerpo())
    const d = estado.insertado.datos
    expect(d.motor.version).toBe(MOTOR_VERSION)
    expect(Object.keys(d.motor.heidecke)).toHaveLength(9)
    expect(d.motor.config_por_defecto.realizacion.castigo_pct).toBe(5)
    expect(d.comparables).toHaveLength(3)
  })
  it('con lo guardado se reproduce el mismo valor (un perito puede recalcular)', async () => {
    await post(cuerpo())
    const d = estado.insertado.datos
    const comp = metodoComparativo(d.sujeto, d.comparables, d.config.comparativo, d.config.costo)
    const cos = metodoCosto(d.sujeto, d.entradas.costo, d.config.costo)
    const total = conciliar({ comparativo: comp, costo: cos }, { comparativo: d.config.comparativo.peso, costo: d.config.costo.peso, renta: 0, residual: 0 })
    expect(total?.valor_sugerido).toBe(estado.insertado.valor_sugerido)
  })
})

describe('POST · modo perito (avalúo)', () => {
  it('sin los datos del perito se rechaza (400)', async () => {
    const r = await post(cuerpo({ modo_firma: 'perito', firmante: { nombre: 'Ana' } }))
    expect(r.status).toBe(400)
    expect((await r.json()).error).toMatch(/perito firmante/)
  })
  it('con sus datos emite un avalúo, sin aviso de OVR, con el firmante impreso', async () => {
    const r = await post(cuerpo({ modo_firma: 'perito', firmante: PERITO }))
    expect(r.status).toBe(200)
    const md: string = estado.insertado.informe_md
    expect(md).toMatch(/^# Avalúo comercial/)
    expect(md).not.toMatch(/AVISO LEGAL/)
    expect(md).toMatch(/Superintendencia de Bancos N\.º PA-2003-550/)
    expect(estado.insertado.datos.firmante.registro).toBe('PA-2003-550')
  })
  it('un perito sí puede emitir para un crédito bancario', async () => {
    const r = await post(cuerpo({ modo_firma: 'perito', firmante: PERITO }, { proposito: 'Crédito hipotecario, banco, cooperativa o BIESS' }))
    expect(r.status).toBe(200)
  })
})

describe('PATCH · firma y anulación con rastro', () => {
  const fila = (extra: Record<string, unknown> = {}) => ({ id: 'av1', estado: 'emitido', datos: { modo_firma: 'corredor', firmante: null }, informe_md: '# x', resultados: { a: 1 }, valor_min: 90, valor_sugerido: 100, valor_max: 110, empresa_id: null, ...extra })

  it('firma una vez: guarda la huella, quién y cuándo, y lo anota en el historial', async () => {
    estado.fila = fila()
    const r = await patch({ id: 'av1' })
    expect(r.status).toBe(200)
    expect(estado.actualizado.estado).toBe('firmado')
    expect(estado.actualizado.datos.firma.hash).toMatch(/^[0-9a-f]{64}$/)
    expect(estado.actualizado.datos.historial.at(-1)).toMatchObject({ accion: 'firmado', por: 'a1' })
  })
  it('no se firma dos veces (409)', async () => {
    estado.fila = fila({ estado: 'firmado' })
    expect((await patch({ id: 'av1' })).status).toBe(409)
    expect(estado.actualizado).toBeNull()
  })
  it('anular sin motivo se rechaza (400); con motivo queda en el historial con su huella', async () => {
    estado.fila = fila({ estado: 'firmado' })
    expect((await patch({ id: 'av1', anular: true })).status).toBe(400)
    expect((await patch({ id: 'av1', anular: true, motivo: 'La superficie declarada estaba mal' })).status).toBe(200)
    expect(estado.actualizado.estado).toBe('anulado')
    expect(estado.actualizado.datos.historial.at(-1)).toMatchObject({ accion: 'anulado', estado_previo: 'firmado', motivo: 'La superficie declarada estaba mal' })
    expect(estado.actualizado.datos.historial.at(-1).hash).toMatch(/^[0-9a-f]{64}$/)
  })
  it('un informe de otra empresa responde como si no existiera (404)', async () => {
    estado.auth = { agent: { id: 'a9', nombre: 'Otro', role: 'admin', empresa_id: 'E1' }, isAdmin: true }
    estado.fila = fila({ empresa_id: 'E2' })
    expect((await patch({ id: 'av1' })).status).toBe(404)
    expect(estado.actualizado).toBeNull()
  })
  it('un agente sin rol de administrador no firma (401)', async () => {
    estado.auth = { agent: { id: 'a2', nombre: 'Agente', role: 'agent' }, isAdmin: false }
    estado.fila = fila()
    expect((await patch({ id: 'av1' })).status).toBe(401)
  })
})
