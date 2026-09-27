// Datos para el Cruce de datos 321.
//
// Junta en una sola llamada lo que hoy vive en cuatro sitios: los leads del CRM, los precios por zona
// del Index, el valor del suelo del Municipio y las tasas hipotecarias. Las cuentas NO se hacen aquí:
// se hacen en `lib/cruces.ts`, que es donde están las fórmulas con su criterio, para que se puedan
// auditar y probar sin levantar el servidor.
//
// Costo: $0. Todo sale de la base del CRM y de la API abierta del Municipio, que está cacheada 24 h.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { verifyAuth } from '@/lib/auth-helpers'
import { mapaSuelo } from '@/lib/municipio'
import { SOURCE_LABELS } from '@/types'

export const maxDuration = 60

const ABIERTAS = ['nuevo', 'contactado', 'calificado', 'cotizado', 'videollamada', 'negociacion']

function mediana(xs: number[]) {
  if (!xs.length) return 0
  const o = [...xs].sort((a, b) => a - b)
  const m = Math.floor(o.length / 2)
  return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2
}

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const s = getServiceClient()
  const [{ data: sectores }, { data: leads }, { data: series }] = await Promise.all([
    s.from('index_321').select('sector,tipo,precio_m2,muestras,periodo').order('periodo', { ascending: false }).limit(200),
    s.from('leads').select('stage,source,presupuesto_estimado,monto_cerrado').limit(2000),
    s.from('index_series').select('clave,valor,periodo').order('periodo'),
  ])

  // Se queda el dato más reciente de cada sector y tipo: el histórico no sirve para decidir hoy.
  const vistos = new Set<string>()
  const precios = (sectores || []).filter((x) => {
    const k = `${String(x.sector).toLowerCase()}|${x.tipo}`
    if (vistos.has(k)) return false
    vistos.add(k)
    return true
  }).map((x) => ({
    sector: String(x.sector), tipo: String(x.tipo),
    precio_m2: Number(x.precio_m2) || 0, muestras: Number(x.muestras) || 0,
  }))

  const todos = leads || []
  const abiertos = todos.filter((l) => ABIERTAS.includes(String(l.stage)))
  const presupuestos = abiertos.map((l) => Number(l.presupuesto_estimado) || 0).filter((x) => x > 0)

  const porOrigenMap: Record<string, { leads: number; ganados: number; ingreso: number }> = {}
  for (const l of todos) {
    const k = String(l.source || 'sin origen')
    porOrigenMap[k] = porOrigenMap[k] || { leads: 0, ganados: 0, ingreso: 0 }
    porOrigenMap[k].leads++
    if (String(l.stage) === 'cerrado_ganado') {
      porOrigenMap[k].ganados++
      porOrigenMap[k].ingreso += Number(l.monto_cerrado) || 0
    }
  }
  const porOrigen = Object.entries(porOrigenMap)
    .map(([k, v]) => ({
      origen: SOURCE_LABELS[k as keyof typeof SOURCE_LABELS] || k,
      ...v,
    }))
    .sort((a, b) => b.leads - a.leads)

  // Última lectura de cada tasa. Si no está cargada, `lib/cruces.ts` avisa y usa la medida en sept-2026.
  const ultima = (clave: string) => {
    const v = (series || []).filter((x) => x.clave === clave)
    return v.length ? Number(v[v.length - 1].valor) : null
  }

  // El suelo del Municipio no puede dejar colgada la pantalla: si tarda, se responde sin él y el
  // cruce que lo necesita lo dice.
  const suelo = await Promise.race([
    mapaSuelo().catch(() => null),
    new Promise<null>((r) => setTimeout(() => r(null), 20000)),
  ])

  return NextResponse.json({
    sectores: precios,
    leads: {
      total: todos.length,
      abiertos: abiertos.length,
      presupuesto_mediano: presupuestos.length ? Math.round(mediana(presupuestos)) : null,
      presupuestos,
      porOrigen,
    },
    suelo: (suelo?.parroquias || []).map((p: { nombre: string; valor_m2: number }) => ({
      nombre: p.nombre, valor_m2: p.valor_m2,
    })),
    tasas: { banca: ultima('tasa_hipotecaria_banca'), biess: ultima('tasa_biess') },
    consultado_en: new Date().toISOString(),
  })
}
