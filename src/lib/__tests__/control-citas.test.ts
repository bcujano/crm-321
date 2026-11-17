import { describe, expect, it, vi } from 'vitest'
import { fechaDeTexto, oracionQueAfirma } from '@/lib/control-citas'

const JUEVES_7AM = new Date('2026-10-29T12:01:00Z') // jueves 29 de octubre, 07:01 en Quito

describe('oracionQueAfirma', () => {
  it('detecta las confirmaciones reales del agente', () => {
    expect(oracionQueAfirma('Hola Vanesa, sin problema. Su cita queda confirmada para hoy a las 14:00. Nos vemos a esa hora para revisar su proyecto.')).toBe('Su cita queda confirmada para hoy a las 14:00.')
    expect(oracionQueAfirma('Gracias a usted, Juan. Nos vemos el viernes a las 10:30.')).toBe('Nos vemos el viernes a las 10:30.')
    expect(oracionQueAfirma('Listo, he reservado la videollamada para el miércoles 28 de octubre a las 3:00 p.m. con Byron.')).toBeTruthy()
    expect(oracionQueAfirma('Perfecto, la llamada queda para el jueves a las 15:00.')).toBeTruthy()
  })
  it('no confunde propuestas, preguntas ni cancelaciones', () => {
    expect(oracionQueAfirma('¿Le queda bien el miércoles 28 a las 10:00 o el jueves 29 a las 16:00?')).toBeNull()
    expect(oracionQueAfirma('Te propongo el jueves a las 10:00 o el viernes a las 11:00. ¿Cuál prefieres?')).toBeNull()
    expect(oracionQueAfirma('Tu cita quedó cancelada, cuando quieras la retomamos.')).toBeNull()
    expect(oracionQueAfirma('Anoté tu horario; Byron te lo confirma por aquí.')).toBeNull()
    expect(oracionQueAfirma('Gracias a ti, Vanesa. ¡Buen día!')).toBeNull()
    expect(oracionQueAfirma('Sí, todos nuestros proyectos son en Ecuador. Así te confirmo el precio exacto y la logística para tu zona.')).toBeNull()
    expect(oracionQueAfirma('Dime en qué sector está tu terreno y te confirmo si aplica el precio.')).toBeNull()
    expect(oracionQueAfirma('Listo, te confirmo la videollamada del jueves a las 10:00.')).toBeTruthy()
  })
})

describe('fechaDeTexto', () => {
  it('hoy, mañana y día de la semana', () => {
    expect(fechaDeTexto('Su cita queda confirmada para hoy a las 14:00.', JUEVES_7AM)).toEqual({ dia: '2026-10-29', hora: '14:00' })
    expect(fechaDeTexto('Nos vemos mañana a las 10:30.', JUEVES_7AM)).toEqual({ dia: '2026-10-30', hora: '10:30' })
    expect(fechaDeTexto('Nos vemos el viernes a las 10:30.', JUEVES_7AM)).toEqual({ dia: '2026-10-30', hora: '10:30' })
    expect(fechaDeTexto('Queda agendada el lunes a las 9 de la mañana.', JUEVES_7AM)).toEqual({ dia: '2026-11-02', hora: '09:00' })
  })
  it('número de día, mes y formatos de hora', () => {
    expect(fechaDeTexto('he reservado para el miércoles 4 de noviembre a las 3:00 p.m.', JUEVES_7AM)).toEqual({ dia: '2026-11-04', hora: '15:00' })
    expect(fechaDeTexto('queda confirmada el jueves 29 a las 2 de la tarde', JUEVES_7AM)).toEqual({ dia: '2026-10-29', hora: '14:00' })
    expect(fechaDeTexto('queda confirmada el jueves 29 a las 14h00', JUEVES_7AM)).toEqual({ dia: '2026-10-29', hora: '14:00' })
    expect(fechaDeTexto('nos vemos a las 3', JUEVES_7AM)).toEqual({ dia: null, hora: '15:00' })
  })
  it('«por la mañana» no es mañana; sin fecha no se adivina', () => {
    expect(fechaDeTexto('nos vemos hoy a las 10 de la mañana', JUEVES_7AM)).toEqual({ dia: '2026-10-29', hora: '10:00' })
    expect(fechaDeTexto('su cita queda confirmada', JUEVES_7AM)).toEqual({ dia: null, hora: null })
  })
})

// Flujo completo con calendario y avisos simulados (no escribe en ningún lado).
const ev = (inicio: string, creado = '2026-10-20T00:00:00Z') => ({ id: 'e' + inicio, resumen: 'X', descripcion: '📱 Tel: 593992188074\n👤 Contacto WA: Vanesa', inicio, fin: inicio, creado, actualizado: creado, enlace: '', reunion: '' })
const cal = vi.hoisted(() => ({ eventos: [] as unknown[], creados: [] as unknown[] }))
vi.mock('@/lib/google-calendar', () => ({
  listarEventos: async () => cal.eventos,
  createCalendarEvent: async (p: unknown) => { cal.creados.push(p); return { eventId: 'nuevo', htmlLink: '' } },
  marcarEstadoEvento: async () => undefined, deleteCalendarEvent: async () => undefined,
}))
vi.mock('@/lib/notificar', () => ({ notificar: async () => null }))
vi.mock('@/lib/trazabilidad', () => ({ traza: async () => undefined }))
vi.mock('@/lib/leads-service', () => ({ createActivity: async () => undefined }))
vi.mock('@/lib/supabase', () => ({ getServiceClient: () => ({ from: () => ({ insert: async () => ({}) }) }) }))

describe('controlarCitaVivo', async () => {
  const { controlarCitaVivo } = await import('@/lib/control-citas')
  const lead = { id: 'l1', nombre: 'Vanesa Triana', servicio_detalle: 'cabaña' }
  const caso = (texto: string) => controlarCitaVivo({ telefono: '593992188074', texto, lead }, JUEVES_7AM)
  it('el caso de Vanesa: sin evento, el sistema lo crea a esa hora', async () => {
    cal.eventos = []; cal.creados = []
    const r = await caso('Hola Vanesa, sin problema. Su cita queda confirmada para hoy a las 14:00.')
    expect(r?.decision).toBe('aprobar')
    expect(cal.creados).toHaveLength(1)
    expect((cal.creados[0] as { startTime: string }).startTime).toBe('2026-10-29T14:00:00')
  })
  it('si la cita existe, sale tal cual y no crea nada', async () => {
    cal.eventos = [ev('2026-10-29T19:00:00Z')]; cal.creados = []
    expect((await caso('Su cita queda confirmada para hoy a las 14:00.'))?.decision).toBe('aprobar')
    expect(cal.creados).toHaveLength(0)
  })
  it('sin fecha entendible y sin cita: pregunta, nunca confirma', async () => {
    cal.eventos = []; cal.creados = []
    const r = await caso('Listo, su cita queda confirmada.')
    expect(r?.decision).toBe('reescribir')
    expect(r?.texto).toMatch(/día y la hora exactos/)
    expect(cal.creados).toHaveLength(0)
  })
  it('texto y cita recién creada no coinciden: pregunta', async () => {
    cal.eventos = [ev('2026-10-29T20:00:00Z', '2026-10-29T12:00:00Z')]; cal.creados = []
    expect((await caso('Queda agendada para hoy a las 14:00.'))?.decision).toBe('reescribir')
  })
  it('una hora que ya pasó: pregunta', async () => {
    cal.eventos = []; cal.creados = []
    expect((await caso('Queda confirmada para hoy a las 6:30 am.'))?.decision).toBe('reescribir')
  })
  it('sin afirmación de cita: no interviene', async () => {
    expect(await caso('¿Te queda mejor a las 10:00 o a las 15:00?')).toBeNull()
  })
})
