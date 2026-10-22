import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'

// Un bloqueo de calendario (dueño, mantenimiento, fechas cerradas en Airbnb) no es una reserva: no ocupa
// ni factura. Hasta el 2026-09-27 la sincronización los guardaba como reservas y LP 103 salía con 200 %.
const esReservaReal = (r: { estado?: string; tipo?: string }) => r.estado !== 'cancelada' && r.tipo !== 'bloqueo'

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const db = await clienteDe(auth)
    const { searchParams } = new URL(request.url)
    const mes = searchParams.get('mes') // YYYY-MM format, defaults to current month
    const now = new Date()
    const mesStr = mes || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    const mesStart = `${mesStr}-01`
    const [y, m] = mesStr.split('-').map(Number)
    const nextMonth = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`

    // Fetch all propiedades
    const { data: propiedades, error: propErr } = await db
      .from('propiedades_admin')
      .select('*')
      .order('created_at', { ascending: false })
    if (propErr) throw propErr

    // Fetch reservas for this month (overlapping with the month)
    const { data: reservasMes, error: resErr } = await db
      .from('reservas')
      .select('*')
      .lte('check_in', nextMonth)
      .gte('check_out', mesStart)
      .order('check_in', { ascending: true })
    if (resErr) throw resErr

    // All reservas (for the full list)
    const { data: todasReservas, error: allResErr } = await db
      .from('reservas')
      .select('*')
      .order('check_in', { ascending: false })
      .limit(100)
    if (allResErr) throw allResErr

    // Upcoming reservas (check_in >= today)
    const todayStr = now.toISOString().split('T')[0]
    const reservasProximas = (todasReservas || []).filter(
      (r: any) => r.check_in >= todayStr && esReservaReal(r)
    )

    // Gastos del mes
    const { data: gastosMes, error: gastErr } = await db
      .from('gastos_propiedad')
      .select('*')
      .gte('fecha', mesStart)
      .lt('fecha', nextMonth)
      .order('fecha', { ascending: false })
    if (gastErr) throw gastErr

    // All gastos
    const { data: todosGastos, error: allGastErr } = await db
      .from('gastos_propiedad')
      .select('*')
      .order('fecha', { ascending: false })
      .limit(200)
    if (allGastErr) throw allGastErr

    // Tareas pendientes
    const { data: tareasPendientes, error: tarErr } = await db
      .from('tareas_propiedad')
      .select('*')
      .eq('completada', false)
      .order('fecha_programada', { ascending: true })
    if (tarErr) throw tarErr

    // All tareas
    const { data: todasTareas, error: allTarErr } = await db
      .from('tareas_propiedad')
      .select('*')
      .order('fecha_programada', { ascending: false })
      .limit(200)
    if (allTarErr) throw allTarErr

    // Calculate stats
    const propActivas = (propiedades || []).filter((p: any) => p.estado === 'activo')

    // Ocupación del mes: se cuentan DÍAS OCUPADOS, no noches sumadas por reserva.
    // Antes se sumaba la duración de cada reserva, así que dos reservas encima de la misma noche
    // contaban doble y la ocupación podía pasar del 100 %: con los datos reales del 2026-09-27 daba
    // **200 %** en LP 103, que tiene dos reservas solapadas (21-jun→24-mar y 21-mar→24-mar).
    // Una noche ocupada por dos reservas sigue siendo una noche. El solape no se esconde: se cuenta
    // aparte en `noches_solapadas` y la pantalla lo dice, porque vender dos veces la misma noche es
    // un problema de operación que hay que ver, no un número que haya que maquillar.
    const daysInMonth = new Date(y, m, 0).getDate()
    const airbnbProps = propActivas.filter((p: any) => p.tipo_admin === 'airbnb' || p.tipo_admin === 'mixto')
    let totalOccupiedDays = 0
    let nochesSolapadas = 0
    const totalPossibleDays = airbnbProps.length * daysInMonth
    const DIA = 24 * 60 * 60 * 1000

    for (const prop of airbnbProps) {
      const propReservas = (reservasMes || []).filter(
        (r: any) => r.propiedad_id === prop.id && esReservaReal(r)
      )
      // Cuántas reservas cubren cada día del mes, para separar ocupación de solape.
      const vecesPorDia = new Map<number, number>()
      for (const r of propReservas) {
        const desde = Math.max(new Date(r.check_in).getTime(), new Date(mesStart).getTime())
        const hasta = Math.min(new Date(r.check_out).getTime(), new Date(nextMonth).getTime())
        for (let t = desde; t < hasta; t += DIA) {
          const dia = Math.floor(t / DIA)
          vecesPorDia.set(dia, (vecesPorDia.get(dia) || 0) + 1)
        }
      }
      for (const veces of vecesPorDia.values()) {
        totalOccupiedDays += 1
        if (veces > 1) nochesSolapadas += 1
      }
    }

    const ocupacion = totalPossibleDays > 0 ? Math.round((totalOccupiedDays / totalPossibleDays) * 100) : 0

    const ingresosMes = (reservasMes || [])
      .filter((r: any) => esReservaReal(r))
      .reduce((sum: number, r: any) => sum + (parseFloat(r.monto_total) || 0), 0)

    const comisionMes = (reservasMes || [])
      .filter((r: any) => esReservaReal(r))
      .reduce((sum: number, r: any) => sum + (parseFloat(r.monto_comision_321) || 0), 0)

    // Add arriendo income from long-term properties
    const arriendoProps = propActivas.filter((p: any) => p.tipo_admin === 'arriendo_largo_plazo' || p.tipo_admin === 'mixto')
    const ingresoArriendo = arriendoProps.reduce((sum: number, p: any) => sum + (parseFloat(p.renta_mensual) || 0), 0)
    const comisionArriendo = arriendoProps.reduce((sum: number, p: any) => {
      const renta = parseFloat(p.renta_mensual) || 0
      const comision = parseFloat(p.comision_porcentaje) || 0
      return sum + (renta * comision / 100)
    }, 0)

    const totalIngresos = ingresosMes + ingresoArriendo
    const totalComision = comisionMes + comisionArriendo
    const totalGastos = (gastosMes || []).reduce((sum: number, g: any) => sum + (parseFloat(g.monto) || 0), 0)

    const stats = {
      total_propiedades: propActivas.length,
      ocupacion_mes: ocupacion,
      // Noches del mes con más de una reserva sobre la misma propiedad. Con datos sanos es 0.
      noches_solapadas: nochesSolapadas,
      ingresos_mes: Math.round(totalIngresos * 100) / 100,
      comision_mes: Math.round(totalComision * 100) / 100,
      gastos_mes: Math.round(totalGastos * 100) / 100,
      ganancia_neta: Math.round((totalComision - totalGastos) * 100) / 100,
    }

    return NextResponse.json({
      success: true,
      propiedades: propiedades || [],
      stats,
      reservas: todasReservas || [],
      reservas_proximas: reservasProximas,
      gastos: todosGastos || [],
      tareas: todasTareas || [],
      tareas_pendientes: tareasPendientes || [],
    })
  } catch (error) {
    console.error('Error fetching admin-airbnb data:', error)
    return NextResponse.json({ error: 'Error fetching data' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const db = await clienteDe(auth)
    const body = await request.json()
    const { type, data } = body

    switch (type) {
      case 'propiedad': {
        const { data: propiedad, error } = await db
          .from('propiedades_admin')
          .insert(data)
          .select()
          .single()
        if (error) throw error
        return NextResponse.json({ success: true, propiedad }, { status: 201 })
      }
      case 'reserva': {
        // Auto-calculate comision_321 if not provided
        if (!data.monto_comision_321 && data.propiedad_id) {
          const { data: prop } = await db
            .from('propiedades_admin')
            .select('comision_porcentaje')
            .eq('id', data.propiedad_id)
            .single()
          if (prop) {
            const neto = (parseFloat(data.monto_total) || 0) - (parseFloat(data.monto_limpieza) || 0) - (parseFloat(data.monto_comision_plataforma) || 0)
            data.monto_comision_321 = Math.round(neto * (parseFloat(prop.comision_porcentaje) / 100) * 100) / 100
          }
        }
        const { data: reserva, error } = await db
          .from('reservas')
          .insert(data)
          .select()
          .single()
        if (error) throw error
        return NextResponse.json({ success: true, reserva }, { status: 201 })
      }
      case 'gasto': {
        const { data: gasto, error } = await db
          .from('gastos_propiedad')
          .insert(data)
          .select()
          .single()
        if (error) throw error
        return NextResponse.json({ success: true, gasto }, { status: 201 })
      }
      case 'tarea': {
        const { data: tarea, error } = await db
          .from('tareas_propiedad')
          .insert(data)
          .select()
          .single()
        if (error) throw error
        return NextResponse.json({ success: true, tarea }, { status: 201 })
      }
      default:
        return NextResponse.json({ error: 'Tipo no válido' }, { status: 400 })
    }
  } catch (error) {
    console.error('Error creating admin-airbnb record:', error)
    return NextResponse.json({ error: 'Error creating record' }, { status: 400 })
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const db = await clienteDe(auth)
    const body = await request.json()
    const { type, id, data } = body

    if (!id) return NextResponse.json({ error: 'ID requerido' }, { status: 400 })

    const tableMap: Record<string, string> = {
      propiedad: 'propiedades_admin',
      reserva: 'reservas',
      gasto: 'gastos_propiedad',
      tarea: 'tareas_propiedad',
    }

    const table = tableMap[type]
    if (!table) return NextResponse.json({ error: 'Tipo no válido' }, { status: 400 })

    // Add updated_at for propiedades
    if (type === 'propiedad') {
      data.updated_at = new Date().toISOString()
    }

    const { data: updated, error } = await db
      .from(table)
      .update(data)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return NextResponse.json({ success: true, [type]: updated })
  } catch (error) {
    console.error('Error updating admin-airbnb record:', error)
    return NextResponse.json({ error: 'Error updating record' }, { status: 400 })
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const db = await clienteDe(auth)
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type')
    const id = searchParams.get('id')

    if (!type || !id) return NextResponse.json({ error: 'type e id requeridos' }, { status: 400 })

    const tableMap: Record<string, string> = {
      propiedad: 'propiedades_admin',
      reserva: 'reservas',
      gasto: 'gastos_propiedad',
      tarea: 'tareas_propiedad',
    }

    const table = tableMap[type]
    if (!table) return NextResponse.json({ error: 'Tipo no válido' }, { status: 400 })

    const { error } = await db.from(table).delete().eq('id', id)
    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting admin-airbnb record:', error)
    return NextResponse.json({ error: 'Error deleting record' }, { status: 400 })
  }
}
