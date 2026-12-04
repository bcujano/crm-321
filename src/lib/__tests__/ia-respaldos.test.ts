import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('@/lib/supabase', () => ({ getServiceClient: () => ({ from: () => ({ insert: async () => ({ error: null }) }) }) }))
import { chatIA, costoDe, respaldos } from '@/lib/ia-chat'
import { agenteConHerramientas, esquemaParaGemini } from '@/lib/ia-herramientas'

const ok = (cuerpo: unknown) => new Response(JSON.stringify(cuerpo), { status: 200, headers: { 'content-type': 'application/json' } })
const err = (status: number, cuerpo: unknown) => new Response(JSON.stringify(cuerpo), { status })
const respuesta = (content: string, extra: Record<string, unknown> = {}) => ok({ choices: [{ message: { role: 'assistant', content, ...extra } }], usage: { prompt_tokens: 100, completion_tokens: 20 } })

beforeEach(() => {
  vi.stubEnv('ANTHROPIC_API_KEY', '')
  vi.stubEnv('GOOGLE_AI_API_KEY', 'g-llave')
  vi.stubEnv('OPENAI_API_KEY', 'o-llave')
  vi.stubEnv('IA_RESPALDOS', '')
  vi.stubEnv('IA_GEMINI_MODELO', '')
})
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals() })

describe('respaldos', () => {
  it('orden por defecto Gemini y luego OpenAI; se salta el que no tiene llave', () => {
    expect(respaldos('rapido').map((r) => `${r.proveedor}:${r.modelo}`)).toEqual(['google:gemini-3.1-flash-lite', 'google:gemini-flash-latest', 'openai:gpt-4.1-mini'])
    expect(respaldos('capaz', 'gpt-4.1-nano').map((r) => r.modelo)).toEqual(['gemini-3.1-flash-lite', 'gemini-flash-latest', 'gpt-4.1-nano'])
    vi.stubEnv('GOOGLE_AI_API_KEY', '')
    expect(respaldos('rapido').map((r) => r.proveedor)).toEqual(['openai'])
    vi.stubEnv('GOOGLE_AI_API_KEY', 'g')
    vi.stubEnv('IA_RESPALDOS', 'openai, google, otro')
    expect(respaldos('rapido').map((r) => r.proveedor)).toEqual(['openai', 'google', 'google'])
    vi.stubEnv('IA_GEMINI_MODELO', 'gemini-x')
    expect(respaldos('rapido').map((r) => r.modelo)).toEqual(['gpt-4.1-mini', 'gemini-x'])
  })
  it('Gemini cuesta 0 en la capa gratis y su precio sale de la variable si se activa la facturación', () => {
    expect(costoDe('gemini-flash-latest', 1e6, 1e6)).toBe(0)
    vi.stubEnv('IA_GEMINI_PRECIO', '0.5,3')
    expect(costoDe('gemini-flash-latest', 1e6, 1e6)).toBe(3.5)
  })
})

describe('chatIA con respaldos', () => {
  it('si un modelo de Gemini está saturado o corta el JSON, prueba el siguiente; Gemini recibe margen para razonar', async () => {
    const f = vi.fn()
      .mockResolvedValueOnce(err(503, [{ error: { code: 503, message: 'high demand' } }]))
      .mockResolvedValueOnce(respuesta('{"respuesta":"Hola"}'))
    vi.stubGlobal('fetch', f)
    const r = await chatIA({ modulo: 't', nivel: 'capaz', json: true, maxTokens: 600, mensajes: [{ role: 'user', content: 'hola' }] })
    expect(r).toMatchObject({ texto: '{"respuesta":"Hola"}', modelo: 'gemini-flash-latest' })
    expect(JSON.parse((f.mock.calls[0] as unknown as [string, RequestInit])[1].body as string)).toMatchObject({ model: 'gemini-3.1-flash-lite', max_tokens: 2648 })
  })
  it('sin Claude responde Gemini por su puerta compatible con OpenAI', async () => {
    const f = vi.fn(async () => respuesta('Hola desde Gemini'))
    vi.stubGlobal('fetch', f)
    const r = await chatIA({ modulo: 't', nivel: 'rapido', mensajes: [{ role: 'user', content: 'hola' }] })
    expect(r).toMatchObject({ texto: 'Hola desde Gemini', proveedor: 'google', modelo: 'gemini-3.1-flash-lite', costo: 0 })
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://generativelanguage.googleapis.com/v1beta/openai/chat/completions')
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer g-llave')
  })
  it('si Gemini se queda sin cupo (429) pasa a OpenAI y deja el aviso', async () => {
    vi.stubEnv('IA_GEMINI_MODELO', 'gemini-flash-latest')
    const f = vi.fn()
      .mockResolvedValueOnce(err(429, [{ error: { code: 429, status: 'RESOURCE_EXHAUSTED', message: 'quota' } }]))
      .mockResolvedValueOnce(respuesta('Hola desde OpenAI'))
    vi.stubGlobal('fetch', f)
    const r = await chatIA({ modulo: 't', nivel: 'rapido', mensajes: [{ role: 'user', content: 'hola' }] })
    expect(r.proveedor).toBe('openai')
    expect(r.aviso).toBe('Gemini 429: RESOURCE_EXHAUSTED quota')
  })
  it('con PDF salta Gemini; si fallan todos, lanza error con el detalle de cada uno', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => err(500, { error: { message: 'caído' } })))
    await expect(chatIA({ modulo: 't', nivel: 'rapido', mensajes: [{ role: 'user', content: 'x' }], pdfs: ['JVBERi0='] }))
      .rejects.toThrow(/Gemini no lee PDF · OpenAI 500: caído/)
  })
  it('a Gemini le llegan las fotos en base64 aunque vengan por URL', async () => {
    const f = vi.fn(async (url: string) => url.startsWith('https://fotos')
      ? new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'image/png' } })
      : respuesta('ok'))
    vi.stubGlobal('fetch', f)
    await chatIA({ modulo: 't', nivel: 'rapido', mensajes: [{ role: 'user', content: 'mira' }], imagenes: ['https://fotos/a.png'] })
    const cuerpo = JSON.parse(String((f.mock.calls[1] as unknown as [string, RequestInit])[1].body))
    expect(cuerpo.messages.at(-1).content).toContainEqual({ type: 'image_url', image_url: { url: 'data:image/png;base64,AQID' } })
  })
})

describe('agente con herramientas y respaldos', () => {
  const herramientas = [
    { name: 'resumen', description: 'Resumen', parameters: { type: 'object', properties: {}, additionalProperties: false } },
    { name: 'lead', description: 'Lead', parameters: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'], additionalProperties: false } },
  ]
  it('Gemini recibe las herramientas sin additionalProperties ni objetos vacíos, y devuelve la firma tal cual', async () => {
    const llamada = { id: 'c1', type: 'function', function: { name: 'lead', arguments: '{"id":"7"}' }, extra_content: { google: { thought_signature: 'firma' } } }
    const f = vi.fn()
      .mockResolvedValueOnce(respuesta('', { tool_calls: [llamada] }))
      .mockResolvedValueOnce(respuesta('El lead 7 está caliente.'))
    vi.stubGlobal('fetch', f)
    const ejecutar = vi.fn(async () => ({ temperatura: 'caliente' }))
    const r = await agenteConHerramientas({ modulo: 't', nivel: 'rapido', system: 's', historial: [{ role: 'user', content: '¿cómo va el 7?' }], herramientas, ejecutar })
    expect(r).toMatchObject({ texto: 'El lead 7 está caliente.', proveedor: 'google', herramientasUsadas: 1 })
    expect(ejecutar).toHaveBeenCalledWith('lead', { id: '7' })
    const primero = JSON.parse(String((f.mock.calls[0] as unknown as [string, RequestInit])[1].body))
    expect(primero.tools[0].function).toEqual({ name: 'resumen', description: 'Resumen' })
    expect(primero.tools[1].function.parameters).toEqual({ type: 'object', properties: { id: { type: 'string' } }, required: ['id'] })
    const segundo = JSON.parse(String((f.mock.calls[1] as unknown as [string, RequestInit])[1].body))
    expect(segundo.messages.find((m: { tool_calls?: unknown[] }) => m.tool_calls)?.tool_calls[0].extra_content.google.thought_signature).toBe('firma')
  })
  it('si Gemini ya ejecutó una acción y luego falla, no repite el turno con OpenAI', async () => {
    const f = vi.fn()
      .mockResolvedValueOnce(respuesta('', { tool_calls: [{ id: 'c1', type: 'function', function: { name: 'resumen', arguments: '{}' } }] }))
      .mockResolvedValueOnce(err(503, { error: { message: 'saturado' } }))
    vi.stubGlobal('fetch', f)
    const r = await agenteConHerramientas({ modulo: 't', nivel: 'rapido', system: 's', historial: [{ role: 'user', content: 'x' }], herramientas, ejecutar: async () => ({}) })
    expect(r.proveedor).toBeNull()
    expect(r.fallo).toMatch(/Gemini 503/)
    expect(f).toHaveBeenCalledTimes(2)
  })
  it('esquemaParaGemini quita additionalProperties en todos los niveles', () => {
    expect(esquemaParaGemini({ type: 'object', additionalProperties: false, properties: { a: { type: 'object', additionalProperties: false, properties: { b: { type: 'string' } } } } }))
      .toEqual({ type: 'object', properties: { a: { type: 'object', properties: { b: { type: 'string' } } } } })
  })
})
