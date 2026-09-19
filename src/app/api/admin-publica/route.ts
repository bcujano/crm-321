import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'

// Public endpoint - no auth required. Token-based access.
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const token = searchParams.get('token')

    if (!token) {
      return NextResponse.json({ error: 'Token requerido' }, { status: 400 })
    }

    const db = getServiceClient()

    // 1. Find property by public token (solo campos no sensibles; nunca instrucciones_acceso)
    const { data: propiedad, error: propErr } = await db
      .from('propiedades_admin')
      .select('id, nombre, direccion, tipo_admin, estado, ciudad, comision_porcentaje, agent_id, token_publico_activo')
      .eq('token_publico', token)
      .single()

    // El enlace solo funciona si el portal está activado para la propiedad
    if (propErr || !propiedad || propiedad.token_publico_activo !== true) {
      return NextResponse.json({ error: 'Enlace no válido o desactivado' }, { status: 404 })
    }

    // Nombre del agente que administra (solo el nombre)
    let agenteNombre: string | null = null
    if (propiedad.agent_id) {
      const { data: agente } = await db
        .from('agents')
        .select('nombre')
        .eq('id', propiedad.agent_id)
        .maybeSingle()
      agenteNombre = agente?.nombre || null
    }

    const propiedadId = propiedad.id
    const now = new Date()
    const todayStr = now.toISOString().split('T')[0]

    // Calculate date ranges
    const threeMonthsAgo = new Date(now)
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3)
    const threeMonthsAgoStr = threeMonthsAgo.toISOString().split('T')[0]

    const sixMonthsAgo = new Date(now)
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6)
    const sixMonthsAgoStr = sixMonthsAgo.toISOString().split('T')[0]

    // Current month boundaries for occupancy
    const mesStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
    const y = now.getFullYear()
    const m = now.getMonth() + 1
    const nextMonth = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`
    const daysInMonth = new Date(y, m, 0).getDate()

    // 2. Fetch all related data in parallel
    const [
      reservasResult,
      gastosResult,
      mantenimientoResult,
      documentosResult,
      novedadesResult,
      pagosResult,
      reservasMesResult,
    ] = await Promise.all([
      // Reservations (last 3 months) - exclude guest phone/email
      db
        .from('reservas')
        .select('id, propiedad_id, check_in, check_out, noches, monto_total, monto_limpieza, monto_comision_plataforma, monto_comision_321, estado, plataforma, created_at')
        .eq('propiedad_id', propiedadId)
        .gte('check_in', threeMonthsAgoStr)
        .order('check_in', { ascending: false }),

      // Expenses (last 3 months)
      db
        .from('gastos_propiedad')
        .select('id, fecha, descripcion, monto, tipo, created_at')
        .eq('propiedad_id', propiedadId)
        .gte('fecha', threeMonthsAgoStr)
        .order('fecha', { ascending: false }),

      // Maintenance (last 6 months)
      db
        .from('mantenimientos')
        .select('id, descripcion, categoria, tipo, estado, costo, fecha_programada, fecha_completada, asignado_a, created_at')
        .eq('propiedad_id', propiedadId)
        .gte('fecha_programada', sixMonthsAgoStr)
        .order('fecha_programada', { ascending: false }),

      // Documents (visible to owner only)
      db
        .from('documentos_admin')
        .select('id, nombre, tipo, url, fecha_vencimiento, estado, created_at')
        .eq('propiedad_id', propiedadId)
        .eq('visible_propietario', true)
        .order('created_at', { ascending: false }),

      // Novedades (visible to owner only)
      db
        .from('novedades_admin')
        .select('id, titulo, contenido, tipo, created_at')
        .eq('propiedad_id', propiedadId)
        .eq('visible_propietario', true)
        .order('created_at', { ascending: false }),

      // Service payments (last 3 months)
      db
        .from('pagos_servicios')
        .select('id, servicio, periodo, monto, estado, fecha_pago, fecha_vencimiento, created_at')
        .eq('propiedad_id', propiedadId)
        .gte('fecha_vencimiento', threeMonthsAgoStr)
        .order('fecha_vencimiento', { ascending: false }),

      // Reservations for current month (for occupancy)
      db
        .from('reservas')
        .select('id, check_in, check_out, estado')
        .eq('propiedad_id', propiedadId)
        .lte('check_in', nextMonth)
        .gte('check_out', mesStart)
        .neq('estado', 'cancelada'),
    ])

    const reservas = reservasResult.data || []
    // Alias para el portal: concepto/categoria (gastos) y fecha_completado/proveedor (mantenimientos)
    const gastos = (gastosResult.data || []).map((g: any) => ({
      ...g,
      concepto: g.descripcion,
      categoria: g.tipo,
    }))
    const mantenimientos = (mantenimientoResult.data || []).map((m: any) => ({
      ...m,
      fecha_completado: m.fecha_completada,
      proveedor: m.asignado_a,
    }))
    const documentos = documentosResult.data || []
    const novedades = novedadesResult.data || []
    const pagos = pagosResult.data || []
    const reservasMes = reservasMesResult.data || []

    // 3. Calculate financial summary
    const reservasActivas = reservas.filter((r: any) => r.estado !== 'cancelada')
    const totalIngresos = reservasActivas.reduce(
      (sum: number, r: any) => sum + (parseFloat(r.monto_total) || 0),
      0
    )
    const totalGastos = gastos.reduce(
      (sum: number, g: any) => sum + (parseFloat(g.monto) || 0),
      0
    )
    const comision321 = reservasActivas.reduce(
      (sum: number, r: any) => sum + (parseFloat(r.monto_comision_321) || 0),
      0
    )
    const utilidadNeta = totalIngresos - totalGastos - comision321

    // 4. Calculate occupancy for current month
    let totalOccupiedDays = 0
    for (const r of reservasMes) {
      const ci = new Date(Math.max(new Date(r.check_in).getTime(), new Date(mesStart).getTime()))
      const co = new Date(Math.min(new Date(r.check_out).getTime(), new Date(nextMonth).getTime()))
      const nights = Math.ceil((co.getTime() - ci.getTime()) / (1000 * 60 * 60 * 24))
      if (nights > 0) totalOccupiedDays += nights
    }
    const ocupacionPorcentaje = daysInMonth > 0 ? Math.round((totalOccupiedDays / daysInMonth) * 100) : 0

    // Auto-calculate pago estado
    const pagosConEstado = pagos.map((p: any) => ({
      ...p,
      estado_calculado:
        p.estado === 'pendiente' && p.fecha_vencimiento && p.fecha_vencimiento < todayStr
          ? 'vencido'
          : p.estado,
    }))

    // Build safe property object (exclude sensitive internal notes)
    const propiedadPublica = {
      id: propiedad.id,
      nombre: propiedad.nombre,
      direccion: propiedad.direccion,
      tipo_admin: propiedad.tipo_admin,
      estado: propiedad.estado,
      agente_nombre: agenteNombre,
      ciudad: propiedad.ciudad,
      comision_porcentaje: propiedad.comision_porcentaje,
    }

    return NextResponse.json({
      success: true,
      propiedad: propiedadPublica,
      resumen_financiero: {
        total_ingresos: Math.round(totalIngresos * 100) / 100,
        total_gastos: Math.round(totalGastos * 100) / 100,
        comision_321: Math.round(comision321 * 100) / 100,
        utilidad_neta: Math.round(utilidadNeta * 100) / 100,
      },
      ocupacion: {
        porcentaje: ocupacionPorcentaje,
        reservas_mes: reservasMes.length,
        dias_ocupados: totalOccupiedDays,
        dias_mes: daysInMonth,
      },
      reservas: reservasActivas.map((r: any) => ({
        id: r.id,
        check_in: r.check_in,
        check_out: r.check_out,
        noches: r.noches,
        monto_total: r.monto_total,
        estado: r.estado,
        plataforma: r.plataforma,
      })),
      gastos,
      pagos_servicios: pagosConEstado,
      mantenimientos,
      documentos,
      novedades,
      fecha_reporte: todayStr,
    })
  } catch (error) {
    console.error('Error fetching admin-publica data:', error)
    return NextResponse.json({ error: 'Error al obtener datos' }, { status: 500 })
  }
}
