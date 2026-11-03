// Servicios de 321, segunda decisión de Byron del 2026-11-02 (la lista que estaba en espera). Todo + IVA salvo donde se indica.
// Precios en el formato único (lib/precios/lista.ts): modalidad, porcentaje, base, mínimo, texto_precio, nota_precio y condicion.
// Una sola vez, con respaldo y en lote con pausa (regla H):
//   node scripts/precios/servicios-321-2026-11-02b.mjs             (simulacro)
//   node scripts/precios/servicios-321-2026-11-02b.mjs --aplicar
import fs from 'fs'
import os from 'os'
import path from 'path'

const aplicar = process.argv.includes('--aplicar')
const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split(/\r?\n/).filter((l) => l.includes('=') && !l.startsWith('#')).map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, '')] }))
const U = env.NEXT_PUBLIC_SUPABASE_URL + '/rest/v1/', K = env.SUPABASE_SERVICE_ROLE_KEY
const H = { apikey: K, Authorization: 'Bearer ' + K, 'Content-Type': 'application/json', Prefer: 'return=minimal' }
const EMPRESA = env.EMPRESA_ID || '00000000-0000-0000-0000-000000000321'
const pausa = (ms) => new Promise((r) => setTimeout(r, ms))
const ahora = new Date().toISOString(), hoy = ahora.slice(0, 10)
const FUENTE = 'Decisión de Byron, 2026-11-02 (docs/handoff/comercial.md)'
const PRESUPUESTO = 'sobre el costo directo (× 1,12 × 1,20)'

const filas = await (await fetch(`${U}catalogo_321?select=*&empresa_id=eq.${EMPRESA}&limit=1000`, { headers: H })).json()
if (!Array.isArray(filas)) throw new Error('No se pudo leer el catálogo: ' + JSON.stringify(filas))
const por = (nombre) => filas.find((f) => f.nombre === nombre)
const porCodigo = (codigo) => filas.find((f) => f.especificaciones?.codigo === codigo)

// Campos de precio que se limpian siempre: el formato nuevo manda y no quedan restos de la hoja vieja.
const LIMPIO = { niveles: {}, precio_cerrado: null, unidad_precio: null, fee_mensual: null, desactivado: null }

// [nombre actual (o null si es nueva), nombre nuevo, categoría, datos de precio, descripción corta, tiempo de entrega]
const SERVICIOS = [
  ['Construcción convencional de Viviendas', 'Construcción llave en mano de lujo (Sierra)', 'Construccion',
    { codigo: 'CONSTRUCCION_LUJO', modalidad: 'm2', desde: true, precio_desde: 1100,
      nota_precio: 'precio por m² de construcción, sin terreno; no es el precio de venta de un inmueble. El precio final sale por presupuesto (costo directo × 1,12 × 1,20). Costa: por presupuesto' },
    'Construcción de vivienda de lujo en la Sierra, sin terreno. El precio por m² es de referencia: el final sale del presupuesto de cada obra.'],
  ['Proyectos Llave en Mano', 'Proyectos llave en mano (precio cerrado)', 'Construccion',
    { codigo: 'LLAVE_EN_MANO', modalidad: 'pct_obra', porcentaje: 34.4, base: PRESUPUESTO, nota_precio: 'precio cerrado por presupuesto de cada obra' }],
  ['Remodelaciones y Ampliaciones', 'Remodelación y ampliación', 'Construccion',
    { codigo: 'REMODELACION', modalidad: 'pct_obra', porcentaje: 34.4, base: PRESUPUESTO, nota_precio: 'obra por presupuesto; el diseño de la remodelación va por la tabla del CAE + 50 %' }],
  ['Diseño Arquitectónico Integral', 'Diseño arquitectónico', 'Diseño y Arquitectura',
    { codigo: 'DISENO_ARQ', modalidad: 'pct_obra', porcentaje: 2.2, porcentaje_hasta: 7.5,
      texto_precio: 'Tabla 2 del arancel del CAE: categoría C (lujo) del 7,5 % al 4 % del costo de obra según el monto; categoría B (medio y comercial) del 5 % al 2,2 %; remodelación +50 %' }],
  [null, 'Fiscalización de obra', 'Construccion', { codigo: 'FISCALIZACION', modalidad: 'pct_obra', porcentaje: 5 },
    'Vigilancia y control de la obra de otro constructor: calidad, cantidades, tiempos y costos.'],
  ['Venta y Alquiler de Propiedades', 'Corretaje de venta (con exclusiva)', 'Gestión Inmobiliaria',
    { codigo: 'CORRETAJE_VENTA', modalidad: 'pct_venta', porcentaje: 5, base: 'del precio de venta' }],
  [null, 'Corretaje de arriendo', 'Gestión Inmobiliaria', { codigo: 'CORRETAJE_ARRIENDO', modalidad: 'pct_renta', porcentaje: 100, texto_precio: '1 canon mensual, una sola vez al firmar' },
    'Buscamos y calificamos al inquilino, y acompañamos la firma del contrato.'],
  [null, 'Administración de Airbnb (renta corta)', 'Administración', { codigo: 'ADMIN_AIRBNB', modalidad: 'pct_renta', porcentaje: 30, base: 'de los ingresos por reservas' },
    'Anuncio, precios, reservas, huéspedes, limpieza y mantenimiento, con reporte al propietario.'],
  [null, 'Administración de arriendo', 'Administración', { codigo: 'ADMIN_ARRIENDO', modalidad: 'pct_renta', porcentaje: 12, base: 'de la renta mensual', nota_precio: 'los contratos vigentes se respetan' },
    'Cobro, inquilino, mantenimiento y reportes al propietario.'],
  [null, 'Administración de condominio', 'Administración',
    { codigo: 'ADMIN_CONDOMINIO', modalidad: 'pct_renta', porcentaje: 10, base: 'del presupuesto mensual del condominio (la suma de las alícuotas)', minimo: 350, nota_precio: 'el mínimo es de $350 al mes' },
    'Administración del edificio o conjunto: cobranza de alícuotas, mantenimiento, proveedores y rendición de cuentas.'],
  [null, 'Flipping llave en mano', 'Inversión', { codigo: 'FLIPPING', modalidad: 'pct_venta', porcentaje: 50, mas_iva: false,
    texto_precio: 'el inversionista recupera su capital + 10 %; después la utilidad se reparte 50/50, sin honorarios aparte' },
    'Compramos, remodelamos y vendemos un inmueble con el capital del inversionista.'],
  [null, 'Split (dividir una unidad en varias)', 'Inversión', { codigo: 'SPLIT', modalidad: 'pct_obra', porcentaje: 34.4,
    texto_precio: 'diseño de la división por la tabla del CAE + 50 %; obra por presupuesto (costo directo × 1,12 × 1,20); venta de las unidades al 5 % o renta corta administrada al 30 %' },
    'Dividimos un departamento o una unidad grande en varias más pequeñas, como suites o estudios, para vender o rentar.'],
  [null, 'Acompañamiento de crédito', 'financiamiento',
    { codigo: 'CREDITO_ACOMPANADO', modalidad: 'pct_venta', porcentaje: 1.5, base: 'del monto del crédito', minimo: 600, precio_desde: null,
      nota_precio: 'pago por adelantado; la aprobación la decide la entidad, nunca se promete',
      condicion: 'tiene proyecto claro, terreno definido, plazo de 6 meses o menos, decide él, su información es creíble, acepta que revisemos documentos y le falta hasta el 50 % del costo (catálogo menos lo que tiene). Entonces explícalo en 2 mensajes y escala a Byron (next_action credito_acompanado). Si le falta más, no tiene terreno o plazo, no lo ofrezcas' },
    'Armamos tu carpeta, validamos que califiques y te acompañamos con la entidad hasta el desembolso. La aprobación la decide la entidad.'],
  ['Desarrollo de Integral Proyectos Inmobiliarios', 'Desarrollo integral de proyectos', 'Gestión Inmobiliaria',
    { codigo: 'DESARROLLO_INTEGRAL', modalidad: 'pct_obra', porcentaje: 5, base: 'del costo total del proyecto (gerencia del desarrollo)',
      nota_precio: 'más los aranceles de cada parte: diseño, presupuesto y planificación' }],
  [null, 'Estudio de mercado', 'Gestión Inmobiliaria', { codigo: 'ESTUDIO_MERCADO', modalidad: 'rango', precio_desde: 1500, precio_hasta: 7500,
    texto_precio: '$1.500 básico · $3.500 medio · $7.500 completo' },
    'Precios, oferta y zonas, leídos con datos oficiales y del propio mercado.'],
  ['Inspección Técnica Preentrega', 'Inspección técnica preentrega', 'Gestión Inmobiliaria', { codigo: 'INSPECCION_PREENTREGA', modalidad: 'm2', precio: 3, minimo: 350, precio_desde: null, precio_hasta: null }],
  [null, 'Presupuesto de obra con análisis de precios unitarios', 'Construccion', { codigo: 'PRESUPUESTO_APU', modalidad: 'pct_obra', porcentaje: 2, base: 'del costo de obra', minimo: 600 },
    'Cantidades de obra y análisis de precios unitarios de cada rubro, listo para contratar.', '72 horas'],
  [null, 'Planificación y proyección de obra', 'Construccion', { codigo: 'PLANIFICACION_OBRA', modalidad: 'pct_obra', porcentaje: 1.5, base: 'del costo de obra', minimo: 500 },
    'Cronograma, ruta crítica, curva S y flujo de caja de la obra.'],
]

const cambios = [], nuevas = []
for (const [actual, nombre, categoria, precio, desc, entrega] of SERVICIOS) {
  const { precio: p, precio_desde, precio_hasta, ...esp } = precio
  const columnas = { nombre, categoria, subcategoria: 'servicio', precio: p ?? null, precio_desde: precio_desde ?? null, precio_hasta: precio_hasta ?? null,
    precio_fuente: FUENTE, precio_actualizado_at: ahora, activo: true, ...(desc ? { descripcion_corta: desc } : {}), ...(entrega ? { tiempo_entrega: entrega } : {}) }
  const fila = (actual && por(actual)) || porCodigo(esp.codigo)
  if (fila) cambios.push({ id: fila.id, antes: fila.nombre, datos: { ...columnas, especificaciones: { ...(fila.especificaciones || {}), ...LIMPIO, ...esp } } })
  else if (actual) throw new Error('No existe: ' + actual)
  else nuevas.push({ ...columnas, empresa_id: EMPRESA, moneda: 'USD', orden: 300, especificaciones: { ...esp } })
}

console.log(`${aplicar ? 'APLICANDO' : 'SIMULACRO'} · empresa ${EMPRESA}`)
cambios.forEach((c) => console.log(`  ~ ${c.antes} → ${c.datos.nombre}`))
nuevas.forEach((n) => console.log(`  + ${n.nombre}`))
if (!aplicar) { console.log('(simulacro: agrega --aplicar)') } else {
  const dir = path.join(os.homedir(), 'Documents', 'respaldos-crm321', hoy + '-catalogo-321')
  fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, `servicios-b-antes-${Date.now()}.json`), JSON.stringify(filas))
  if (nuevas.length) {
    // PostgREST pide las mismas columnas en todo el lote.
    const claves = [...new Set(nuevas.flatMap(Object.keys))]
    const lote = nuevas.map((n) => Object.fromEntries(claves.map((k) => [k, n[k] ?? null])))
    const r = await fetch(`${U}catalogo_321`, { method: 'POST', headers: H, body: JSON.stringify(lote) })
    console.log('alta en lote', r.status, r.ok ? '' : await r.text()); await pausa(800)
  }
  for (const c of cambios) {
    const r = await fetch(`${U}catalogo_321?id=eq.${c.id}`, { method: 'PATCH', headers: H, body: JSON.stringify({ ...c.datos, updated_at: ahora }) })
    console.log('fija', c.datos.nombre, r.status); await pausa(400)
  }
  console.log('listo · respaldo en', dir)
}
