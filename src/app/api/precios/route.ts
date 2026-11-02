// Lista de precios del CRM (pantalla /precios): las tres fuentes, del más barato al más caro, con dónde se edita cada una.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { empresaDe } from '@/lib/empresa-sesion'
import { listaDePrecios } from '@/lib/precios/servidor'
import { PRECIOS_VIGENTES_DESDE } from '@/lib/anuncios'

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const filas = await listaDePrecios(empresaDe(auth))
  return NextResponse.json({ filas, vigentes_desde: PRECIOS_VIGENTES_DESDE })
}
