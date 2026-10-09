// Entrega automática del ebook por el agente de WhatsApp (curso gratuito con inscripción confirmada). Crea curso, persona y ebook TEMPORALES y los borra.
//   DIRECCION_TELEFONO=+593000000000 ACADEMY_PIXEL_ID= npx --yes tsx --env-file=.env.local scripts/academy-pruebas/agente-ebook.mts
// Caso A: ebook «al inicio» + inscripción confirmada → el agente DA el enlace. Caso B: ebook «al final» y el curso aún no termina → NO lo da.
// Gasta ≈ $0,002 de IA. El enlace del ebook es falso (no se abre nada).
import { turnoAcademy } from '../../src/lib/academy/agente'

const U = process.env.NEXT_PUBLIC_SUPABASE_URL!, K = process.env.SUPABASE_SERVICE_ROLE_KEY!
const H = { apikey: K, Authorization: `Bearer ${K}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }
const g = async (p: string) => (await fetch(`${U}/rest/v1/${p}`, { headers: H })).json()
const ins = async (t: string, b: object) => { const r = await (await fetch(`${U}/rest/v1/${t}`, { method: 'POST', headers: H, body: JSON.stringify(b) })).json(); if (!Array.isArray(r)) throw new Error(JSON.stringify(r)); return r[0] }
const del = (t: string, q: string) => fetch(`${U}/rest/v1/${t}?${q}`, { method: 'DELETE', headers: H })
const ENLACE = 'https://ebook-prueba.example.com/mi-ebook.pdf'
const TEL = '593990000778'

const [t] = await g('academy_cursos?slug=eq.taller-prompting&select=*')
const { id: _i, slug: _s, estado: _e, created_at: _c, updated_at: _u, publicado_at: _p, token_vista_previa: _t, ...resto } = t
const creados: { curso?: string; lead?: string } = {}
let pasa = true
try {
  const ahora = Date.now()
  for (const momento of ['inicio', 'fin'] as const) {
    const slug = `prueba-ebook-${momento}`
    const c = await ins('academy_cursos', { ...resto, slug, titulo: `Prueba ebook ${momento}`, estado: 'publicado', publicado_at: new Date().toISOString(), contenido: { ...resto.contenido, totales_tarjeta: undefined } })
    creados.curso = c.id
    // El ebook pertenece a un curso (así lo exige la base): se crea con el curso y se marca como material gratis.
    const medio = await ins('academy_medios', { curso_id: c.id, tipo: 'documento', uso: 'ebook', nombre: 'Ebook de prueba', url: ENLACE, mime: 'application/pdf', etiquetas: ['ebook', 'prueba'] })
    await fetch(`${U}/rest/v1/academy_cursos?id=eq.${c.id}`, { method: 'PATCH', headers: H, body: JSON.stringify({ contenido: { ...c.contenido, ebook_entrega: { medio_id: medio.id, momento } } }) })
    await ins('academy_precios', { curso_id: c.id, nombre: 'Gratis', orden: 0, precio: 0, iva_pct: 0, desde: new Date(ahora - 864e5).toISOString(), activo: true })
    await ins('academy_fechas', { curso_id: c.id, inicio: new Date(ahora + 5 * 864e5).toISOString(), fin: new Date(ahora + 5 * 864e5 + 36e5).toISOString() })
    const l = await ins('academy_leads', { nombre: 'Prueba Ebook', telefono: TEL, curso_id: c.id, consentimiento: true, fuente: 'prueba', ultimo_inbound_at: new Date().toISOString() })
    creados.lead = l.id
    await ins('academy_inscripciones', { lead_id: l.id, curso_id: c.id, estado: 'pagada', forma_pago: 'gratis', monto: 0, pagado_at: new Date().toISOString() })
    await ins('academy_diagnosticos', { lead_id: l.id, respuestas: {}, resultado: { madurez: 0, apto: true, madurez_nivel: 'inicial', ajuste_consultoria: 50, temperatura: 'tibio', brecha: { clave: 'x', titulo: 'x', detalle: 'x' }, ruta: [], respondidas: 9, total: 9 } })
    const r: { respuesta?: string } = await turnoAcademy({ telefono: TEL, nombre: 'Prueba Ebook', texto: `Hola, ya estoy inscrito. ¿Me puedes pasar el ebook del curso? Ref: ACA-${slug}`, slug: undefined as never })
    const dio = (r.respuesta || '').includes('ebook-prueba.example.com')
    const esperado = momento === 'inicio'
    console.log(`${dio === esperado ? '✔' : '✘'} ebook «${momento}»: ${dio ? 'dio el enlace' : 'no dio el enlace'} (esperado: ${esperado ? 'darlo' : 'no darlo'})\n   → ${String(r.respuesta).replace(/\s+/g, ' ').slice(0, 220)}`)
    if (dio !== esperado) pasa = false
    await del('academy_leads', `id=eq.${l.id}`); await del('academy_cursos', `id=eq.${c.id}`); creados.lead = creados.curso = undefined
  }
} finally {
  if (creados.lead) await del('academy_leads', `id=eq.${creados.lead}`)
  if (creados.curso) await del('academy_cursos', `id=eq.${creados.curso}`)
  await del('academy_medios', 'nombre=eq.Ebook de prueba')
  console.log('limpio')
}
console.log(pasa ? 'TODO BIEN' : 'FALLÓ')
