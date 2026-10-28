// Herramienta de prueba de la página personal: consulta de predio para visitantes registrados y calificados.
// Tope de 5 consultas por semana por visitante. Devuelve la normativa normal; lo valioso (propietario, avalúo, valor del suelo,
// capacidad, costo del m² construible, riesgos, SRI) NO sale del servidor: viaja solo «bloqueado» y se compra con el informe.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { limitar } from '@/lib/limite-peticiones'
import { visitanteDelPase } from '@/lib/pagina/acceso'
import { predioParaDemo } from '@/lib/pagina/predio-demo'
import { consultarPredio } from '@/lib/predio-consulta'

export const maxDuration = 60
const TOPE_SEMANA = 5

export async function POST(request: NextRequest) {
  const limite = limitar(request, 'pagina-predio', 12, 10 * 60_000)
  if (limite) return limite
  const b = await request.json().catch(() => ({}))
  const v = await visitanteDelPase(b.pase)
  if (!v) return NextResponse.json({ error: 'Regístrate para usar esta herramienta.', registro: true }, { status: 401 })
  if (!v.califica) return NextResponse.json({ error: 'Esta herramienta está abierta para constructores, agentes, empresarios e inversionistas que califican. Mientras tanto, usa tu kit de IA inmobiliaria o pide el informe del predio.' }, { status: 403 })
  const db = getServiceClient()
  const desde = new Date(Date.now() - 7 * 86400000).toISOString()
  const { count } = await db.from('pagina_uso').select('id', { count: 'exact', head: true }).eq('visitante_id', v.id).eq('recurso', 'predio').gte('created_at', desde)
  const usadas = count || 0
  if (usadas >= TOPE_SEMANA) return NextResponse.json({ error: `Ya usaste tus ${TOPE_SEMANA} consultas de esta semana. El informe del predio sí lo puedes pedir cuando quieras.`, restantes: 0 }, { status: 429 })

  const p = new URLSearchParams()
  const clave = String(b.clave || '').replace(/\D/g, '').slice(0, 20)
  if (clave) p.set('clave', clave)
  else if (Number.isFinite(Number(b.lat)) && Number.isFinite(Number(b.lon)) && b.lat !== '' && b.lon !== '') { p.set('lat', String(Number(b.lat))); p.set('lon', String(Number(b.lon))) }
  else if (String(b.direccion || '').trim()) p.set('direccion', String(b.direccion).trim().slice(0, 160))
  else return NextResponse.json({ error: 'Escribe el número de predio, la clave catastral, las coordenadas o la dirección.' }, { status: 400 })

  const { status, body } = await consultarPredio(p)
  if (status !== 200 || !body.normativa) return NextResponse.json({ error: body.error || 'No se encontró el predio.', candidatos: body.candidatos }, { status: status === 200 ? 200 : status })
  // Solo las consultas que encuentran el predio cuentan para el tope.
  await db.from('pagina_uso').insert({ visitante_id: v.id, recurso: 'predio', detalle: { clave: clave || null, ubicado: body.ubicado || null } })
  const punto = body.punto as { lat: number; lon: number }
  return NextResponse.json({ predio: predioParaDemo(body), consulta: { clave: (predioParaDemo(body).clave_catastral || clave) || null, lat: punto?.lat, lon: punto?.lon }, restantes: TOPE_SEMANA - usadas - 1 })
}
