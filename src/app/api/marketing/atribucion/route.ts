// Qué piezas traen clientes (atribución, 2026-11-02): leads de los últimos 90 días con la pieza que los trajo, contra las piezas con código.
// Solo lectura; las cuentas están en lib/marketing/atribucion-resultados.ts. Sin la migración 100 responde `pendienteMigracion`.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { calcularAtribucion, DIAS_ATRIBUCION, type LeadAtr, type PiezaAtr } from '@/lib/marketing/atribucion-resultados'

export const maxDuration = 30

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'Inicia sesión' }, { status: 401 })
  try {
    const db = await clienteDe(auth)
    const desde = new Date(Date.now() - DIAS_ATRIBUCION * 86400e3).toISOString()
    const { data: leads, error } = await db.from('leads').select('id,pieza_codigo,pieza_via,stage,monto_cerrado,created_at')
      .gte('created_at', desde).eq('es_prueba', false).limit(5000)
    if (error) {
      if (/pieza_/.test(error.message)) return NextResponse.json({ pendienteMigracion: true })
      throw new Error(error.message)
    }
    const { data: filas, error: e2 } = await db.from('publicaciones_programadas')
      .select('id,tipo,fecha_programada,codigo:parametros->>codigo_pieza,tema:parametros->>tema,estilo:parametros->>estilo,marca:parametros->reglas_marca->>marca,motor:parametros->>motor_imagen')
      .eq('estado', 'publicado').not('parametros->>codigo_pieza', 'is', null).order('fecha_programada', { ascending: false }).limit(2000)
    if (e2) throw new Error(e2.message)
    const piezas: PiezaAtr[] = ((filas || []) as { id: string; tipo: string; fecha_programada: string; codigo: string; tema: string | null; estilo: string | null; marca: string | null; motor: string | null }[])
      .map((f) => ({ id: f.id, codigo: f.codigo, tipo: f.motor === 'carrusel' || f.tipo === 'carrusel' ? 'carrusel' as const : 'reel' as const,
        tema: (f.tema || '').slice(0, 140), estilo: f.estilo, marca: f.marca, fecha: f.fecha_programada }))
    return NextResponse.json({ ...calcularAtribucion((leads || []) as LeadAtr[], piezas), calculado: new Date().toISOString() })
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
  }
}
