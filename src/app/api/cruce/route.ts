// Datos para el Cruce de datos 321.
//
// Junta en una sola llamada lo que hoy vive en cuatro sitios: los leads del CRM, los precios por zona
// del Index, el valor del suelo del Municipio y las tasas hipotecarias. Las cuentas NO se hacen aquí:
// se hacen en `lib/cruces.ts`, que es donde están las fórmulas con su criterio, para que se puedan
// auditar y probar sin levantar el servidor.
//
// Costo: $0. Todo sale de la base del CRM y de la API abierta del Municipio, que está cacheada 24 h.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { mapaSuelo } from '@/lib/municipio'
import { SOURCE_LABELS, type Lead } from '@/types'
import { perfilDemanda } from '@/lib/demanda'
import { COLUMNAS_DEMANDA, contextoDemanda } from '@/lib/demanda-contexto'
import { clienteDe } from '@/lib/cliente-empresa'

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

  const s = await clienteDe(auth)
  const [{ data: sectores }, { data: leads }, { data: series }] = await Promise.all([
    s.from('index_321').select('sector,tipo,precio_m2,muestras,periodo,fuente').order('periodo', { ascending: false }).limit(200),
    s.from('leads').select(COLUMNAS_DEMANDA).limit(2000),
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
    // La fuente viaja hasta la pantalla: un número sin origen no se puede defender, y el usuario
    // tiene derecho a ver de dónde salió antes de tomar una decisión con él.
    fuente: String(x.fuente || ''), periodo: String(x.periodo || ''),
  }))

  const todos = leads || []
  const abiertos = todos.filter((l) => ABIERTAS.includes(String(l.stage)))
  const presupuestos = abiertos.map((l) => Number(l.presupuesto_estimado) || 0).filter((x) => x > 0)

  // SESGO DE CAMPAÑA. Byron, 2026-09-27: «los leads del CRM son leads que llegaron desde una campaña
  // de ads que promocionaba una suite container de 23k, entonces esa base está súper sesgada a ese
  // producto». Se comprobó: 34 de 78 leads con presupuesto tienen EXACTAMENTE $23.000.
  //
  // Una mediana así no mide la capacidad de compra del mercado: mide el precio del anuncio devuelto
  // por la gente que hizo clic. Usarla para concluir «mi cliente no alcanza en ninguna zona» es
  // comparar el precio de una suite container contra el m² de vivienda terminada.
  //
  // Por eso se detecta sola: se busca el valor que más se repite y, si concentra una parte grande de
  // la cartera, se reporta junto con la mediana calculada SIN ese valor.
  const cuentaValor: Record<number, number> = {}
  for (const v of presupuestos) cuentaValor[v] = (cuentaValor[v] || 0) + 1
  const [valorModa, repeticiones] = Object.entries(cuentaValor)
    .map(([v, n]) => [Number(v), n] as [number, number])
    .sort((a, b) => b[1] - a[1])[0] || [0, 0]
  const pctModa = presupuestos.length ? (repeticiones / presupuestos.length) * 100 : 0
  const sinModa = presupuestos.filter((v) => v !== valorModa)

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
      // La demanda depurada: ticket por familia de producto, ponderado por calidad del dato.
      // Es lo que deben usar los cruces en vez de la mediana cruda de toda la cartera.
      perfil: perfilDemanda((todos || []) as unknown as Lead[], await contextoDemanda()),
      // El sesgo, explícito, para que ninguna lectura lo ignore sin querer.
      sesgo: repeticiones > 1 ? {
        valor: valorModa,
        leads: repeticiones,
        porcentaje: Math.round(pctModa),
        mediana_sin_ese_valor: sinModa.length >= 5 ? Math.round(mediana(sinModa)) : null,
        leads_restantes: sinModa.length,
      } : null,
    },
    suelo: (suelo?.parroquias || []).map((p: { nombre: string; valor_m2: number }) => ({
      nombre: p.nombre, valor_m2: p.valor_m2,
    })),
    tasas: { banca: ultima('tasa_hipotecaria_banca'), biess: ultima('tasa_biess') },
    consultado_en: new Date().toISOString(),
  })
}
