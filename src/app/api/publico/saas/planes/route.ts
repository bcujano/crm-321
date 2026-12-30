// Planes que se venden, para la página de registro. Solo los publicados, con lo que se puede pagar hoy. Sin sesión.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { limitar } from '@/lib/limite-peticiones'
import { formasDisponibles, leerPlanesVisibles } from '@/lib/suscripciones/servidor'
import { formasEnMercado, mercadoDe } from '@/lib/suscripciones/mercado'
import { ahorroAnual } from '@/lib/suscripciones/reglas'

export async function GET(request: NextRequest) {
  const limite = limitar(request, 'saas-planes', 60)
  if (limite) return limite
  const mercado = mercadoDe(request.headers)
  try {
    const planes = await leerPlanesVisibles(getServiceClient(), mercado)
    return NextResponse.json({
      planes: planes.map((p) => ({ codigo: p.codigo, nombre: p.nombre, descripcion: p.descripcion, caracteristicas: p.caracteristicas, precio_mensual: p.precio_mensual, precio_anual: p.precio_anual, ahorro_anual: ahorroAnual(p), cuota_inicial: p.cuota_inicial, usuarios_max: p.usuarios_max, leads_max: p.leads_max, modulos: p.modulos, proximamente: p.proximamente && !p.publicado && !p.a_medida, es_demo: p.es_demo, a_medida: p.a_medida })),
      formas: formasEnMercado(await formasDisponibles(), mercado),
    })
  } catch (e) {
    return NextResponse.json({ planes: [], formas: [], error: e instanceof Error ? e.message : 'Error' }, { status: 200 })
  }
}
