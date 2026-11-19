import { describe, expect, it } from 'vitest'
import { calcularTablero, tareasDelDia, type LeadT, type PubT } from '../copiloto'

const AHORA = Date.parse('2026-11-19T15:00:00Z')
const dia = (d: number) => new Date(AHORA - d * 864e5).toISOString()
const lead = (x: Partial<LeadT>): LeadT => ({ id: Math.random().toString(36), created_at: dia(40), nombre: 'X', stage: 'nuevo', temperature: null, service_type: null,
  monto_cerrado: null, fecha_cierre: null, ultimo_contacto: dia(1), proximo_seguimiento: null, no_contactar: null, es_prueba: null, pieza_codigo: null, pieza_via: null, anuncio_id: null, ...x })

describe('copiloto: tablero y tareas por regla fija', () => {
  it('no cuenta leads de prueba y separa la semana actual de la anterior', () => {
    const t = calcularTablero([lead({ created_at: dia(2) }), lead({ created_at: dia(3), es_prueba: true }), lead({ created_at: dia(10) }), lead({ created_at: dia(9) })], [], [], AHORA)
    expect(t.leads.total).toBe(3)
    expect(t.leads.nuevos_7d).toBe(1)
    expect(t.leads.nuevos_7d_anterior).toBe(2)
  })

  it('cerca del dinero: sin contacto 5 días o más entra primero a las tareas; los cerrados no cuentan', () => {
    const t = calcularTablero([
      lead({ nombre: 'Ana', stage: 'cotizado', ultimo_contacto: dia(10) }),
      lead({ nombre: 'Luis', stage: 'negociacion', ultimo_contacto: dia(1) }),
      lead({ nombre: 'Eva', stage: 'cerrado_ganado', ultimo_contacto: dia(30) }),
    ], [], [], AHORA)
    expect(t.leads.cerca_del_dinero.map((l) => l.nombre)).toEqual(['Ana', 'Luis'])
    const [primera] = tareasDelDia(t)
    expect(primera.texto).toContain('Ana')
    expect(primera.detalle).toContain('10 días')
  })

  it('máximo 3 tareas y avisa la marca sin pieza toda la semana', () => {
    const pubs: PubT[] = [1, 2, 3].map((d) => ({ estado: 'pendiente', fecha_programada: new Date(AHORA + d * 864e5).toISOString(), parametros: { cuenta_nombre: 'Marca A' }, linea: null }))
    const t = calcularTablero([lead({ stage: 'cotizado', ultimo_contacto: null }), lead({ proximo_seguimiento: dia(2) }), lead({ created_at: dia(1), ultimo_contacto: null })], pubs, [], AHORA)
    expect(t.contenido.marcas).toEqual([{ marca: 'Marca A', piezas: 3, dias: 3 }])
    expect(tareasDelDia(t)).toHaveLength(3)
    const sinLeads = calcularTablero([], pubs, [], AHORA)
    expect(tareasDelDia(sinLeads)[0].texto).toContain('Marca A')
  })

  it('ninguna pieza cancelada cuenta como semana llena', () => {
    const pubs: PubT[] = [{ estado: 'cancelada', fecha_programada: new Date(AHORA + 864e5).toISOString(), parametros: { cuenta_nombre: 'B' }, linea: null }]
    expect(calcularTablero([], pubs, [], AHORA).contenido.marcas).toEqual([])
  })
})
