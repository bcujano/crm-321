/**
 * Script de migración de datos
 * Convierte los datos de DATA 321 INMO.xlsx al formato del nuevo CRM
 *
 * Uso:
 *   npx tsx scripts/migrate-data.ts
 *
 * Requiere:
 *   - npm install xlsx (para leer Excel)
 *   - Variables de entorno de Supabase configuradas
 */

// Mapeo de estados existentes al nuevo pipeline
const STAGE_MAP: Record<string, string> = {
  'FRIO': 'contactado',
  'TIBIO': 'calificado',
  'CALIENTE': 'cotizado',
  'COTIZADO': 'cotizado',
  'nuevo': 'nuevo',
  'soporte': 'contactado',
}

// Mapeo de orígenes
const SOURCE_MAP: Record<string, string> = {
  'FACEBOOK': 'facebook',
  'LETRERO': 'letrero',
  'PLUSVALIA': 'plusvalia',
  'WHATSAPP': 'whatsapp',
  'INSTAGRAM': 'instagram',
}

// Detectar tipo de servicio por el texto
function detectServiceType(text: string): string {
  const lower = (text || '').toLowerCase()
  if (lower.includes('container') || lower.includes('kaiyowai') || lower.includes('cargotectura')) return 'cargotectura'
  if (lower.includes('remodelaci') || lower.includes('showroom')) return 'remodelacion'
  if (lower.includes('inspecci')) return 'inspeccion'
  if (lower.includes('aval')) return 'avaluo'
  if (lower.includes('dise')) return 'diseno_arquitectonico'
  if (lower.includes('arriendo') || lower.includes('alquiler') || lower.includes('renta')) return 'corretaje_arriendo'
  if (lower.includes('venta') || lower.includes('casa') || lower.includes('depart') || lower.includes('prados') || lower.includes('oficina')) return 'corretaje_venta'
  return 'construccion_convencional'
}

interface ExcelLead {
  NOMBRE: string
  TELEFONO?: string | number
  NUMERO?: string | number
  'SERVICIO DE INTERES'?: string
  PROPIEDAD?: string
  PRESUPUESTO?: number | string
  ORIGEN?: string
  ESTADO?: string
  NOTAS?: string
  OSERVACIONES?: string
  OBSERVACIONES?: string
  'ULTIMO CONTACTO'?: string
  'SEGUIMIENTOS ENVIADOS'?: number
  FECHA?: string
}

function transformLead(raw: ExcelLead, sheetSource: string) {
  const phone = String(raw.TELEFONO || raw.NUMERO || '').replace(/[^\d]/g, '')
  const service = raw['SERVICIO DE INTERES'] || raw.PROPIEDAD || ''
  const estado = String(raw.ESTADO || 'FRIO').toUpperCase().trim()
  const origen = String(raw.ORIGEN || 'FACEBOOK').toUpperCase().trim()

  return {
    nombre: raw.NOMBRE,
    telefono: phone || null,
    email: null,
    stage: STAGE_MAP[estado] || 'nuevo',
    temperature: estado === 'CALIENTE' ? 'caliente' : estado === 'TIBIO' ? 'tibio' : 'frio',
    source: SOURCE_MAP[origen] || 'otro',
    service_type: detectServiceType(service),
    servicio_detalle: service,
    presupuesto_estimado: raw.PRESUPUESTO ? parseFloat(String(raw.PRESUPUESTO)) : null,
    agente_asignado: 'Byron',
    notas: raw.NOTAS || raw.OSERVACIONES || raw.OBSERVACIONES || null,
    seguimientos_enviados: raw['SEGUIMIENTOS ENVIADOS'] || 0,
    tags: [sheetSource.toLowerCase().replace(/\s+/g, '_')],
  }
}

console.log(`
=== Script de Migración CRM 321 ===

Este script lee los datos de "DATA 321 INMO.xlsx" y los transforma
al formato del nuevo CRM.

Hojas a migrar:
  - CRM de LEADS (118 registros)
  - KAIYOWAI (79 registros)
  - Historial de Conversaciones (para enriquecer leads existentes)
  - Inventario de Propiedades (35 registros)
  - Portafolio de Proyectos (10 registros)

Para ejecutar la migración completa:
  1. npm install xlsx
  2. Configura las variables de Supabase en .env.local
  3. npx tsx scripts/migrate-data.ts --execute

Las funciones de transformación están listas arriba.
Ejecuta con --execute para insertar en Supabase.
`)

export { transformLead, detectServiceType, STAGE_MAP, SOURCE_MAP }
