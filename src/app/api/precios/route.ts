// Lista de precios del CRM (pantalla /precios): las tres fuentes, del más barato al más caro, con dónde se edita cada una.
// También las referencias de mercado con fuente (index_series) para que las lecturas digan dónde cae cada precio frente al mercado.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { empresaDe } from '@/lib/empresa-sesion'
import { clienteDe } from '@/lib/cliente-empresa'
import { listaDePrecios } from '@/lib/precios/servidor'
import { PRECIOS_VIGENTES_DESDE } from '@/lib/anuncios'

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const [filas, { data: mercado }] = await Promise.all([
    listaDePrecios(empresaDe(auth)),
    (await clienteDe(auth)).from('index_series').select('clave,nombre,valor,periodo,fuente').or('clave.like.construccion_m2_%,clave.like.catastro_quito_m2_%'),
  ])
  return NextResponse.json({ filas, mercado: mercado || [], vigentes_desde: PRECIOS_VIGENTES_DESDE })
}
