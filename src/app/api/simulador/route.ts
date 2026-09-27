// Simulador de inversión: registro de los cálculos hechos y las fuentes de ocupación y tarifa.
//
// Dos cosas que pidió Byron el 2026-09-26:
//  1. Ver, como admin, **qué cálculos se han hecho**. El simulador es la puerta de entrada de los
//     inversionistas y hasta ahora no quedaba rastro de con qué números se fue cada uno.
//  2. Que los números **se puedan sostener en una reunión**. La ocupación y la tarifa venían
//     escritas a mano en el código (65 %, 55 %, 50 %) sin ninguna fuente. Ahora se investigan con
//     citas, se guardan con su fecha y **la pantalla dice de dónde salieron**. Si no hay dato
//     investigado, se dice que es un valor por defecto del sistema y que no se use como cifra firme.
//
// No hay tabla nueva: las simulaciones se guardan en `avaluos` con `tipo = 'simulacion_roi'`, igual
// que los estudios de mercado. Las series de ocupación y tarifa van a `index_series`.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { getServiceClient } from '@/lib/supabase'
import { buscarWeb } from '@/lib/busqueda-web'

export const maxDuration = 300

/**
 * Las zonas turísticas del simulador. Los ids coinciden con los de la calculadora.
 *
 * Cada zona tiene una **ciudad de referencia fija**, que es un detalle INTERNO: sirve para que la
 * medición sea reproducible, pero **no se muestra en pantalla**. Al usuario le interesa la zona y el
 * número, no de qué pueblo salieron. Por eso el nombre de la serie es solo la zona.
 * Sin eso, la investigación elegía una ciudad
 * distinta en cada corrida y el mismo botón devolvía 27 % un día y 20,5 % al siguiente. Un número
 * que cambia solo no se puede defender en una reunión: la cifra tiene que ser **reproducible** y
 * decir de qué ciudad es. Si quieres otra referencia, se cambia aquí y queda registrado.
 */
const ZONAS = [
  { id: 'playa', label: 'Playa', referencia: 'Montañita (Santa Elena)', ciudades: 'Montañita, Canoa, Atacames' },
  { id: 'sierra', label: 'Sierra', referencia: 'Baños de Agua Santa (Tungurahua)', ciudades: 'Baños, Otavalo, Cotacachi' },
  // Mindo sale de «Sierra» y tiene zona propia: el bosque nublado del Chocó Andino es otro mercado
  // — estancias cortas, turismo de naturaleza y aves, y temporada distinta a la sierra andina.
  { id: 'nublado', label: 'Bosque nublado', referencia: 'Mindo (Pichincha)', ciudades: 'Mindo, Nanegalito, San Miguel de los Bancos' },
  { id: 'oriente', label: 'Oriente', referencia: 'Tena (Napo)', ciudades: 'Tena, Puyo, Misahuallí' },
  { id: 'galapagos', label: 'Galápagos', referencia: 'Puerto Ayora, Santa Cruz (Galápagos)', ciudades: 'Puerto Ayora, Puerto Baquerizo Moreno' },
]

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const s = getServiceClient()

  const [{ data: simulaciones }, { data: series }] = await Promise.all([
    s.from('avaluos').select('id,datos,resultados,valor_sugerido,created_at,lead_id')
      .eq('tipo', 'simulacion_roi').order('created_at', { ascending: false }).limit(100),
    s.from('index_series').select('*').like('clave', 'turismo_%'),
  ])

  // Resumen para no obligar a leer 100 filas: qué se simula más y con cuánta plata.
  const filas = simulaciones || []
  const montos = filas.map((x: any) => Number(x.valor_sugerido) || 0).filter((x) => x > 0)
  const porUnidad: Record<string, number> = {}
  const porZona: Record<string, number> = {}
  for (const f of filas) {
    const u = String(f.datos?.unidad || 'sin unidad')
    const z = String(f.datos?.zona || 'sin zona')
    porUnidad[u] = (porUnidad[u] || 0) + 1
    porZona[z] = (porZona[z] || 0) + 1
  }
  const top = (o: Record<string, number>) => Object.entries(o).sort((a, b) => b[1] - a[1])[0] || null

  return NextResponse.json({
    simulaciones: filas,
    resumen: {
      total: filas.length,
      con_lead: filas.filter((f: any) => f.lead_id).length,
      inversion_mediana: montos.length ? montos.sort((a, b) => a - b)[Math.floor(montos.length / 2)] : null,
      unidad_mas_simulada: top(porUnidad),
      zona_mas_simulada: top(porZona),
    },
    fuentes: series || [],
  })
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json().catch(() => ({}))
  const s = getServiceClient()

  // ── Guardar un cálculo, con sus entradas y sus resultados, para poder auditarlo después.
  if (b.accion === 'guardar') {
    const { error, data } = await s.from('avaluos').insert({
      tipo: 'simulacion_roi',
      datos: { ...(b.entradas || {}), agente: auth.agent?.nombre || null },
      resultados: b.resultados || {},
      valor_sugerido: Number(b.entradas?.inversion_total) || 0,
      lead_id: b.lead_id || null,
      estado: 'emitido',
      metodos: ['simulacion'],
    }).select('id').single()
    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    return NextResponse.json({ id: data?.id })
  }

  // ── Investigar ocupación y tarifa reales por zona, con fuentes citadas.
  //
  // La regla es la del resto del sistema: **si la búsqueda no trae una cifra con fuente, no se
  // guarda nada**. Es preferible que la pantalla diga "sin fuente verificada" a inventar un número
  // que después Byron tiene que defender delante de un inversionista.
  if (b.accion === 'fuentes') {
    if (!auth.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
    // Cada medición se guarda con su FECHA, no con su mes.
    //
    // Al principio el periodo era el mes, así que volver a pulsar el botón pisaba la medición
    // anterior. Y probando se vio que el número se mueve entre corridas aunque la ciudad de
    // referencia esté fija — sierra dio 27 %, luego 20,5 % y luego 19,6 % — porque cada búsqueda
    // cae en una fuente y un periodo distintos. Pisar la medición anterior escondía esa dispersión
    // y dejaba un número que parecía firme y no lo era.
    //
    // Guardando cada lectura, la pantalla puede mostrar **la mediana y el rango de lo medido**, que
    // sí se sostiene en una reunión: "20,5 %, mediana de 3 mediciones entre 19,6 % y 27 %".
    const hoy = new Date().toISOString().slice(0, 10)
    const resultado: Record<string, unknown> = {}
    for (const z of ZONAS) {
      try {
        const { texto, fuentes } = await buscarWeb(
          `Alojamiento turístico de corta estancia (tipo Airbnb) en **${z.referencia}**, Ecuador. Datos ACTUALES.
Necesito dos cifras de ESA ciudad, con fuente: la TASA DE OCUPACIÓN media y la TARIFA MEDIA POR NOCHE en dólares.
**Es importante que sean de ${z.referencia} y no de otra ciudad**: este número se compara mes a mes y
tiene que ser el mismo lugar siempre. Si de esa ciudad no hay dato con fuente, pon 0; **no lo sustituyas
por el de una ciudad vecina**.
Fuentes buenas: AirDNA, AirROI y similares de alquiler corto; Ministerio de Turismo del Ecuador, INEC y
cámaras de turismo provinciales.
Devuelve SOLO JSON: {"ocupacion_pct":0,"tarifa_noche_usd":0,"ciudad_referencia":"","periodo":"","comentario":"1 frase con la fuente principal"}
Si no encuentras una cifra con fuente, pon 0. NO estimes.`,
          { modulo: 'simulador_fuentes', agentId: auth.agent.id, modelo: 'gpt-4.1' },
        )
        const j = JSON.parse((texto.match(/\{[\s\S]*\}/) || ['{}'])[0])
        const ocup = Number(j.ocupacion_pct) || 0
        const tarifa = Number(j.tarifa_noche_usd) || 0
        const nota = `${j.ciudad_referencia || z.referencia}${j.periodo ? ` · ${j.periodo}` : ''} · ${String(j.comentario || '').slice(0, 300)}`
        const fuente = `Investigación web con citas${fuentes[0]?.url ? ` · ${fuentes[0].url}` : ''}`.slice(0, 400)
        const guardar = []
        // La banda solo descarta lo imposible, no lo incómodo. La primera versión tenía el piso en
        // 20 % y tiró un 13,4 % de Puerto Misahuallí que venía de AirROI con su enlace: un dato real
        // de un mercado pequeño. Filtrar un número por parecer bajo es justo lo contrario de lo que
        // pidió Byron. Piso en 5 %, que ya es "prácticamente vacío" y delata un error de lectura.
        const okOcup = ocup >= 5 && ocup <= 95
        const okTarifa = tarifa >= 15 && tarifa <= 500
        if (okOcup) guardar.push({ clave: `turismo_ocupacion_${z.id}`, nombre: `Ocupación ${z.label}`, unidad: '%', fuente, periodo: hoy, valor: ocup, nota })
        if (okTarifa) guardar.push({ clave: `turismo_tarifa_${z.id}`, nombre: `Tarifa por noche ${z.label}`, unidad: 'USD', fuente, periodo: hoy, valor: tarifa, nota })
        if (guardar.length) await s.from('index_series').upsert(guardar, { onConflict: 'clave,periodo' })
        // Se reporta lo que se GUARDÓ, no lo que devolvió la búsqueda: si no, un valor descartado
        // parece aceptado y el reporte miente.
        resultado[z.id] = guardar.length
          ? { ocupacion_pct: okOcup ? ocup : null, tarifa_noche_usd: okTarifa ? tarifa : null }
          : 'sin cifra con fuente'
      } catch (e) {
        resultado[z.id] = `error: ${(e as Error).message.slice(0, 120)}`
      }
    }
    return NextResponse.json({ fuentes: resultado })
  }

  return NextResponse.json({ error: 'Acción no reconocida' }, { status: 400 })
}
