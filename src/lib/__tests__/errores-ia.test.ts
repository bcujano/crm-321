import { describe, expect, it } from 'vitest'
import { avisoDeError, explicarError, horaDeRenovacion, tipoDeError } from '../errores-ia'

describe('tipo de error de la IA, para la persona', () => {
  it('crédito insuficiente, nombrando al proveedor', () => {
    const c = tipoDeError('Claude 400: {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API."}}')
    expect(c.tipo).toBe('credito')
    expect(c.titulo).toBe('Crédito de Claude insuficiente')
    expect(c.que_hacer).toMatch(/consola de Anthropic/)
    expect(tipoDeError('429 insufficient_quota', 'openai').titulo).toBe('Crédito de OpenAI insuficiente')
  })

  it('límite de 5 horas del plan con la hora en que se renueva', () => {
    const e = tipoDeError("You've hit your 5-hour limit · resets 3pm (America/Guayaquil)")
    expect(e.tipo).toBe('limite_5h')
    expect(e.titulo).toBe('Límite de 5 horas del plan de Claude alcanzado (se renueva a las 15:00)')
    expect(e.que_hacer).toMatch(/la cola sigue sola/)
    expect(e.renueva).toBe('15:00')
  })

  it('límite semanal y límite del plan sin decir cuál', () => {
    expect(tipoDeError("You've hit your weekly limit · resets Mon 9am").tipo).toBe('limite_semanal')
    expect(tipoDeError('rate_limit_event seven_day').titulo).toMatch(/^Límite semanal de Claude alcanzado/)
    expect(tipoDeError('Claude AI usage limit reached').tipo).toBe('limite_plan')
  })

  it('horas de renovación en sus distintas formas', () => {
    expect(horaDeRenovacion('resets 3:30 pm')).toBe('15:30')
    expect(horaDeRenovacion('resets 12am')).toBe('00:00')
    expect(horaDeRenovacion('resets at 15:00')).toBe('15:00')
    expect(horaDeRenovacion('Claude AI usage limit reached|1763326800')).toBe('16:00')   // 2025-11-16 21:00 UTC = 16:00 en Ecuador
    expect(horaDeRenovacion('sin hora')).toBeUndefined()
  })

  it('límite por minuto, saturado, llave, modelo, tiempo y conexión', () => {
    expect(tipoDeError('429 rate_limit_error', 'claude').tipo).toBe('limite_minuto')
    expect(tipoDeError('529 overloaded_error').titulo).toBe('Claude está saturado o caído en este momento')
    expect(tipoDeError('401 {"error":{"type":"authentication_error","message":"invalid x-api-key"}}').titulo).toBe('Llave de Claude no válida o sin permiso')
    expect(tipoDeError('404 model_not_found', 'openai').tipo).toBe('modelo')
    expect(tipoDeError('The operation was aborted due to timeout', 'google').titulo).toBe('Google (Gemini) tardó demasiado en responder')
    expect(tipoDeError('TypeError: fetch failed').tipo).toBe('sin_conexion')
  })

  it('sesión de Claude Code vencida en la PC del estudio', () => {
    const e = tipoDeError('OAuth token has expired. Please run /login')
    expect(e.tipo).toBe('sesion_estudio')
    expect(e.que_hacer).toMatch(/\/login/)
  })

  it('contenido rechazado por política', () => {
    expect(tipoDeError('stop_reason: refusal', 'claude').tipo).toBe('politica')
  })

  it('errores de Meta por código', () => {
    expect(tipoDeError('{"error":{"message":"Error validating access token","type":"OAuthException","code":190}}').tipo).toBe('meta_token')
    expect(tipoDeError('(#10) Application does not have permission for this action', 'meta').tipo).toBe('meta_permisos')
    expect(tipoDeError('{"error":{"type":"OAuthException","code":613}}').tipo).toBe('meta_limite')
  })

  it('lo que no reconoce queda como desconocido y el aviso es una línea', () => {
    expect(tipoDeError('algo raro').tipo).toBe('desconocido')
    expect(avisoDeError('Your credit balance is too low')).toBe('Crédito de Claude insuficiente. Recarga saldo en la consola de Anthropic (Plans & Billing) o cambia a otro modelo.')
  })

  it('reconoce de nuevo los títulos que ya escribió el motor', () => {
    expect(tipoDeError('Límite de 5 horas del plan de Claude alcanzado (se renueva a las 15:00)').tipo).toBe('limite_5h')
    expect(tipoDeError('Crédito de Claude insuficiente').tipo).toBe('credito')
    expect(tipoDeError('La sesión de Claude Code en la PC del estudio venció').tipo).toBe('sesion_estudio')
  })
})

describe('explicar el error en los avisos de toda la app', () => {
  it('explica los de un servicio y deja el detalle', () => {
    const m = explicarError('Claude 400: Your credit balance is too low to access the Anthropic API.')
    expect(m.startsWith('Crédito de Claude insuficiente. Recarga saldo')).toBe(true)
    expect(m).toMatch(/Detalle: Claude 400/)
  })
  it('deja tal cual los errores propios del sistema y los ya explicados', () => {
    expect(explicarError('La pieza ya no está pendiente de aprobación')).toBe('La pieza ya no está pendiente de aprobación')
    expect(explicarError('invalid input syntax for type json')).toBe('invalid input syntax for type json')
    expect(explicarError('Crédito de Claude insuficiente. Recarga saldo')).toBe('Crédito de Claude insuficiente. Recarga saldo')
  })
})
