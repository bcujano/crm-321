// Mapa de parroquias del Distrito Metropolitano de Quito: contornos oficiales (simplificados) + población, superficie y lotes de reciclaje por parroquia.
// Fuente: GeoQuito (capas de población por parroquia y de lotes de reciclaje edificatorio). Se cachea un día: los contornos casi no cambian.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { CAPAS_MUNICIPIO } from '@/lib/municipio'

export const maxDuration = 60
const norm = (s: unknown) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().trim()

async function geojson(url: string) {
  const u = new URL(url + '/query')
  for (const [k, v] of Object.entries({ where: '1=1', outFields: 'dpa_despar,dpa_desp_1,pob_t,superf_ha,ad_zonal,a_zonal', returnGeometry: 'true', outSR: '4326', maxAllowableOffset: '0.0006', f: 'geojson' })) u.searchParams.set(k, v)
  const r = await fetch(u.toString(), { next: { revalidate: 86400 }, signal: AbortSignal.timeout(30000) })
  if (!r.ok) throw new Error(`El Municipio respondió ${r.status}`)
  const j = await r.json()
  return (j.features || []) as { properties: Record<string, unknown>; geometry: { type: string; coordinates: unknown } }[]
}

async function reciclajePorParroquia() {
  const u = new URL(CAPAS_MUNICIPIO.reciclaje.url + '/query')
  u.searchParams.set('where', '1=1'); u.searchParams.set('groupByFieldsForStatistics', 'parroquia'); u.searchParams.set('f', 'json')
  u.searchParams.set('outStatistics', JSON.stringify([{ statisticType: 'count', onStatisticField: 'clave_cata', outStatisticFieldName: 'n' }, { statisticType: 'sum', onStatisticField: 'area_terre', outStatisticFieldName: 'm2' }]))
  const r = await fetch(u.toString(), { next: { revalidate: 86400 }, signal: AbortSignal.timeout(30000) })
  const j = await r.json()
  const m: Record<string, { n: number; m2: number }> = {}
  for (const f of j.features || []) m[norm(f.attributes.parroquia)] = { n: Number(f.attributes.n) || 0, m2: Math.round(Number(f.attributes.m2) || 0) }
  return m
}

export async function GET(request: NextRequest) {
  if (!(await verifyAuth(request))) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  try {
    const [u, r, rec] = await Promise.all([geojson(CAPAS_MUNICIPIO.poblacion_urbana.url), geojson(CAPAS_MUNICIPIO.poblacion_rural.url), reciclajePorParroquia().catch(() => ({}))])
    const parroquias = [...u.map((f) => ({ f, tipo: 'urbana' })), ...r.map((f) => ({ f, tipo: 'rural' }))].map(({ f, tipo }) => {
      const p = f.properties, clave = norm(p.dpa_desp_1 || p.dpa_despar)
      const ha = Number(p.superf_ha) || 0, pob = Number(p.pob_t) || 0
      return { clave, nombre: String(p.dpa_despar || p.dpa_desp_1 || ''), tipo, zonal: String(p.ad_zonal || p.a_zonal || ''), poblacion: pob, superficie_ha: Math.round(ha), densidad: ha ? Math.round(pob / ha) : null, reciclaje: (rec as Record<string, { n: number; m2: number }>)[clave] || { n: 0, m2: 0 }, geometria: f.geometry }
    })
    return NextResponse.json({ parroquias, fuente: { nombre: 'GeoQuito · población por parroquia y lotes de reciclaje', consultado_en: new Date().toISOString() } })
  } catch (e) { return NextResponse.json({ error: (e as Error).message }, { status: 502 }) }
}
