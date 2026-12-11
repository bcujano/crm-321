// EMPRESA DE DEMOSTRACIÓN (Byron, 2026-12-11: «arma el demo»). Una empresa aparte con datos FICTICIOS: es lo que ve un suscriptor al explorar en modo demo
// un módulo que su plan no incluye (las lecturas del demo se sirven con esta empresa; las escrituras no existen). Ningún dato es de un cliente real.
// Las tablas del CRM se crearon en parte a mano, así que antes de insertar se lee el esquema real de la base y se descartan las columnas que no existen;
// el informe dice, tabla por tabla, qué entró y qué no, para corregir sin adivinar. Se puede correr las veces que haga falta (borra y vuelve a poner lo de la demo).
import { randomBytes, randomUUID } from 'crypto'
import { getServiceClient } from '@/lib/supabase'
import { EMPRESA_DEMO_ID } from './reglas'

const PLATAFORMA = '00000000-0000-0000-0000-000000000321'
type Fila = Record<string, unknown>
export interface InformeTabla { tabla: string; filas: number; descartadas?: string[]; error?: string }

let esquema: Record<string, Set<string>> | null = null
async function columnas(): Promise<Record<string, Set<string>>> {
  if (esquema) return esquema
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY
  const r = await fetch(`${url}/rest/v1/`, { headers: { apikey: key || '', Authorization: `Bearer ${key}`, Accept: 'application/openapi+json' } })
  const j = (await r.json()) as { definitions?: Record<string, { properties: Record<string, unknown> }> }
  const out: Record<string, Set<string>> = {}
  for (const [t, d] of Object.entries(j.definitions || {})) out[t] = new Set(Object.keys(d.properties || {}))
  esquema = out
  return out
}

async function poner(tabla: string, filas: Fila[], informe: InformeTabla[]): Promise<void> {
  const db = getServiceClient()
  const cols = (await columnas())[tabla]
  if (!cols) { informe.push({ tabla, filas: 0, error: 'la tabla no existe en esta base' }); return }
  const descartadas = new Set<string>()
  const limpias = filas.map((f) => Object.fromEntries(Object.entries({ ...f, empresa_id: EMPRESA_DEMO_ID }).filter(([c]) => { const ok = cols.has(c); if (!ok) descartadas.add(c); return ok })))
  let n = 0, error: string | undefined
  for (let i = 0; i < limpias.length; i += 100) {
    const { error: e } = await db.from(tabla).insert(limpias.slice(i, i + 100))
    if (e) { error = e.message; break }
    n += Math.min(100, limpias.length - i)
    await new Promise((r) => setTimeout(r, 120)) // lotes con pausa: el plan gratis de Supabase tiene el disco justo
  }
  informe.push({ tabla, filas: n, ...(descartadas.size ? { descartadas: [...descartadas] } : {}), ...(error ? { error } : {}) })
}

const dia = (d: number) => new Date(Date.now() + d * 86400e3).toISOString().slice(0, 10)

export async function sembrarDemo(): Promise<InformeTabla[]> {
  const db = getServiceClient()
  const informe: InformeTabla[] = []
  const cols = await columnas()
  await quitarDemo() // empieza de cero: primero los hijos y luego los padres
  // 1 · La empresa
  const emp: Fila = { id: EMPRESA_DEMO_ID, nombre: 'Inmobiliaria Demo (datos ficticios)', slug: 'demo-aiuda-inmo', estado_cuenta: 'activa', origen: 'demo', clave_api: randomBytes(24).toString('hex'), email_contacto: 'demo@ejemplo.invalid' }
  const e = Object.fromEntries(Object.entries(emp).filter(([c]) => cols.empresas?.has(c)))
  const { error: eEmp } = await db.from('empresas').upsert(e, { onConflict: 'id' })
  informe.push({ tabla: 'empresas', filas: eEmp ? 0 : 1, ...(eEmp ? { error: eEmp.message } : {}) })
  if (eEmp) return informe

  // 1b · Leads de ejemplo en todas las etapas (para ver el embudo lleno)
  const etapas = ['nuevo', 'contactado', 'calificado', 'cotizado', 'videollamada', 'negociacion', 'cerrado_ganado']
  const nombresLead = ['Familia Andrade', 'Marcela Ruiz', 'Grupo Sierra', 'Esteban Paredes', 'Inversiones Quito Norte', 'Lucía Benítez', 'Constructora Altamira', 'Diego Salazar', 'Paola Vinueza', 'Roberto Játiva', 'Estudio Cumbre', 'Carla Mendoza', 'Familia Torres', 'Hernán Cevallos']
  await poner('leads', nombresLead.map((nombre, i) => ({ nombre, telefono: `099000${String(1000 + i)}`, email: `contacto${i + 1}@ejemplo.invalid`, stage: etapas[i % etapas.length], temperature: ['frio', 'tibio', 'caliente'][i % 3], source: ['instagram', 'whatsapp', 'sitio_web', 'referido'][i % 4], service_type: ['corretaje_venta', 'cargotectura', 'construccion_convencional', 'avaluo'][i % 4], presupuesto_estimado: 60000 + i * 17500, ubicacion_proyecto: ['Cumbayá', 'Tumbaco', 'La Carolina', 'Los Chillos'][i % 4], notas: 'Lead de demostración con datos ficticios.', necesidad_score: 2 + (i % 4), urgencia_score: 1 + (i % 5) })), informe)

  // 2 · Propiedades
  const lugares = [['Cumbayá', 'Casa', 285000, 3, 4, 2], ['La Carolina', 'Departamento', 168000, 2, 2, 1], ['Tumbaco', 'Terreno', 92000, 0, 0, 0], ['González Suárez', 'Departamento', 214000, 3, 3, 2], ['Los Chillos', 'Casa', 189000, 4, 3, 2], ['Cumbayá', 'Oficina', 134000, 0, 2, 2], ['Quito Norte', 'Departamento', 98000, 2, 1, 1], ['Puembo', 'Casa', 242000, 3, 3, 2]] as const
  await poner('properties', lugares.map(([ubi, tipo, precio, dor, ban, par], i) => ({ ref: `DEMO-${String(i + 1).padStart(3, '0')}`, tipo, ubicacion: ubi, direccion: `Sector ${ubi}, calle de ejemplo ${i + 1}`, metros_construidos: tipo === 'Terreno' ? 0 : 90 + i * 18, metros_terreno: 120 + i * 40, dormitorios: dor, banos: ban, parqueaderos: par, precio_venta: precio, precio_alquiler: Math.round(precio * 0.0055), estado: i % 4 === 3 ? 'reservada' : 'disponible', propietario: `Propietario de ejemplo ${i + 1}` })), informe)

  // 3 · Obras con sus fases
  const obras = [{ nombre: 'Casa Los Pinos (ejemplo)', ubicacion: 'Cumbayá', m2: 210, pre: 168000, estado: 'en_curso', avance: [100, 100, 100, 80, 40, 0, 0] }, { nombre: 'Edificio Mirador (ejemplo)', ubicacion: 'La Carolina', m2: 940, pre: 720000, estado: 'en_curso', avance: [100, 100, 60, 20, 0, 0, 0] }, { nombre: 'Suite Contenedor (ejemplo)', ubicacion: 'Tumbaco', m2: 48, pre: 41000, estado: 'planificacion', avance: [30, 0, 0, 0, 0, 0, 0] }].map((o) => ({ ...o, id: randomUUID() }))
  await poner('obras', obras.map((o) => ({ id: o.id, nombre: o.nombre, descripcion: 'Obra de demostración con datos ficticios.', ubicacion: o.ubicacion, metros_cuadrados: o.m2, presupuesto_preliminar: o.pre, presupuesto_definitivo: Math.round(o.pre * 1.04), fecha_inicio: dia(-70), fecha_fin_estimada: dia(110), estado: o.estado })), informe)
  const nombresFase = ['Estudios y permisos', 'Cimentación', 'Estructura', 'Mampostería', 'Instalaciones', 'Acabados', 'Entrega']
  await poner('obra_fases', obras.flatMap((o) => o.avance.map((a, i) => ({ obra_id: o.id, nombre: nombresFase[i], orden: i + 1, avance: a, estado: a >= 100 ? 'completada' : a > 0 ? 'en_curso' : 'pendiente' }))), informe)

  // 4 · Administración de propiedades (Airbnb): valores según sql/005_admin_airbnb.sql
  const adm = [['Suite Vista Quito (ejemplo)', 850], ['Loft La Floresta (ejemplo)', 720], ['Casa del Valle (ejemplo)', 1100]].map(([nombre, renta]) => ({ id: randomUUID(), nombre: nombre as string, renta: renta as number }))
  await poner('propiedades_admin', adm.map((a, i) => ({ id: a.id, nombre: a.nombre, tipo_admin: 'airbnb', direccion: 'Quito, Ecuador', ciudad: 'Quito', propietario_nombre: `Propietario de ejemplo ${i + 1}`, comision_porcentaje: 20, renta_mensual: a.renta, num_habitaciones: 1 + i, num_banos: 1 + (i % 2), capacidad_huespedes: 2 + i * 2, notas: 'Propiedad de demostración con datos ficticios.', estado: 'activo' })), informe)
  const reservas: Fila[] = []
  adm.forEach((a, i) => { for (let k = 0; k < 4; k++) { const ini = -20 + k * 9 + i * 2, noches = 3 + ((k + i) % 3), total = Math.round(a.renta / 30 * noches * 1.35); reservas.push({ propiedad_id: a.id, huesped_nombre: `Huésped de ejemplo ${i * 4 + k + 1}`, plataforma: 'airbnb', check_in: dia(ini), check_out: dia(ini + noches), estado: ini + noches < 0 ? 'completada' : 'confirmada', monto_total: total, monto_limpieza: 25, monto_comision_321: Math.round(total * 0.2) }) } })
  await poner('reservas', reservas, informe)
  await poner('gastos_propiedad', adm.flatMap((a, i) => [{ propiedad_id: a.id, tipo: 'limpieza', descripcion: 'Limpieza entre huéspedes', monto: 35 + i * 5, fecha: dia(-6), pagado_por: '321' }, { propiedad_id: a.id, tipo: 'servicios_basicos', descripcion: 'Servicios básicos del mes', monto: 62 + i * 8, fecha: dia(-12), pagado_por: 'propietario' }]), informe)
  await poner('tareas_propiedad', adm.flatMap((a) => [{ propiedad_id: a.id, tipo: 'limpieza', descripcion: 'Limpieza de salida', fecha_programada: new Date(Date.now() + 2 * 86400e3).toISOString(), completada: false }, { propiedad_id: a.id, tipo: 'mantenimiento', descripcion: 'Revisión de lencería y reposición', fecha_programada: new Date(Date.now() + 5 * 86400e3).toISOString(), completada: false }]), informe)

  // 5 · Catálogo de productos y servicios
  await poner('catalogo_321', [['CASA-30', 'Casa 30 m² (ejemplo)', 'modulo', 22500], ['CASA-60', 'Casa 60 m² (ejemplo)', 'modulo', 40800], ['DISENO', 'Diseño arquitectónico (ejemplo)', 'servicio', 1800], ['AVALUO', 'Avalúo comercial (ejemplo)', 'servicio', 220], ['ADMIN', 'Administración Airbnb (ejemplo)', 'servicio', 0]].map(([codigo, nombre, tipo, precio]) => ({ nombre, categoria: tipo === 'modulo' ? 'cabinas_container' : 'servicios', precio: Number(precio) || null, descripcion: 'Producto de demostración con datos ficticios.', descripcion_corta: codigo, activo: true, destacado: codigo === 'CASA-60' })), informe)

  // 6 · Avalúos de ejemplo
  await poner('avaluos', [{ tipo: 'comercial', estado: 'borrador', metodos: ['comparables'], valor_min: 172000, valor_sugerido: 185000, valor_max: 197000, confianza: 70, datos: { sujeto: { tipologia: 'casa', sector: 'Cumbayá', metros_construccion: 160 }, ejemplo: true } }, { tipo: 'comercial', estado: 'borrador', metodos: ['comparables'], valor_min: 88000, valor_sugerido: 94000, valor_max: 101000, confianza: 88, datos: { sujeto: { tipologia: 'departamento', sector: 'La Carolina', metros_construccion: 78 }, ejemplo: true } }], informe)

  // Las series del Index y las noticias NO se copian: tienen claves únicas globales y son datos de la plataforma; en el demo se leen de ahí (cliente-empresa.COMPARTIDAS_EN_DEMO).
  return informe
}

/** Borra los datos de la empresa de demostración (deja la empresa). */
export async function quitarDemo(): Promise<InformeTabla[]> {
  const db = getServiceClient(), cols = await columnas(), informe: InformeTabla[] = []
  for (const t of ['leads', 'reservas', 'gastos_propiedad', 'tareas_propiedad', 'propiedades_admin', 'obra_fases', 'obras', 'properties', 'catalogo_321', 'avaluo_comparables', 'avaluos']) {
    if (!cols[t]?.has('empresa_id')) continue
    const { error } = await db.from(t).delete().eq('empresa_id', EMPRESA_DEMO_ID)
    informe.push({ tabla: t, filas: 0, ...(error ? { error: error.message } : {}) })
  }
  return informe
}
