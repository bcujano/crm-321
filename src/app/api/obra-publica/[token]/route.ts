import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'

// Public endpoint - no auth required
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params
    const db = getServiceClient()

    const { data: obra, error } = await db
      .from('obras')
      .select('id, nombre, descripcion, ubicacion, metros_cuadrados, fecha_inicio, fecha_fin_estimada, estado, avance_global, obra_fases(id, nombre, orden, avance, estado, fecha_inicio, fecha_fin_real), obra_registros(id, tipo, descripcion, foto_url, fecha, autor, created_at)')
      .eq('public_token', token)
      .order('orden', { referencedTable: 'obra_fases', ascending: true })
      .order('created_at', { referencedTable: 'obra_registros', ascending: false })
      .single()

    if (error || !obra) {
      return NextResponse.json({ error: 'Obra no encontrada' }, { status: 404 })
    }

    return NextResponse.json({ success: true, obra })
  } catch (error) {
    console.error('Error fetching public obra:', error)
    return NextResponse.json({ error: 'Error al obtener obra' }, { status: 500 })
  }
}
