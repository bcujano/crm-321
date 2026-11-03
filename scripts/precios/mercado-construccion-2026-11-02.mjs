// Datos de mercado del precio por m² de construcción (regla F: dato público con enlace), en index_series.
// Byron, 2026-11-02: «esto es oro… ponlo en el crm como data». Verificados abriendo cada página el 2026-11-02.
//   node scripts/precios/mercado-construccion-2026-11-02.mjs [--aplicar]
import fs from 'fs'
const aplicar = process.argv.includes('--aplicar')
const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split(/\r?\n/).filter((l) => l.includes('=') && !l.startsWith('#')).map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, '')] }))
const U = env.NEXT_PUBLIC_SUPABASE_URL + '/rest/v1/', K = env.SUPABASE_SERVICE_ROLE_KEY
const H = { apikey: K, Authorization: 'Bearer ' + K, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }
const ECUACOST = 'Ecuacost · marzo de 2026 · https://ecuacost.com/blog/precio-metro-cuadrado-construccion-ecuador/'
const MINIMAL = 'Minimal Studio · leído el 2026-11-02 · https://www.minimalstudioec.com/precio-por-mt2-de-construccion-en-quito/'
const ONE = 'OneEstimate · 2024 · https://oneestimate.ai/es/blog/costos-construccion-por-m2-ecuador-2024'
const fila = (clave, periodo, nombre, valor, fuente, nota) => ({ clave, periodo, nombre, unidad: 'USD/m²', valor, fuente, nota })
const filas = [
  fila('construccion_m2_alto_quito_min', '2026-03', 'Construcción en Quito, acabados altos/premium (mínimo)', 900, ECUACOST, 'Tabla por ciudad: Quito, altos $900–1.050/m²'),
  fila('construccion_m2_alto_quito_max', '2026-03', 'Construcción en Quito, acabados altos/premium (máximo)', 1050, ECUACOST, 'Tabla por ciudad: Quito, altos $900–1.050/m²'),
  fila('construccion_m2_premium_quito_minimal_min', '2026-11', 'Construcción alta en Quito, acabados premium (mínimo)', 850, MINIMAL, '«Construcción alta (acabados premium) $850 – $1.400+»; no incluye terreno'),
  fila('construccion_m2_premium_quito_minimal_max', '2026-11', 'Construcción alta en Quito, acabados premium (máximo, «1.400+»)', 1400, MINIMAL, '«Construcción alta (acabados premium) $850 – $1.400+»; no incluye terreno'),
  fila('construccion_m2_lujo_unifamiliar_ec_min', '2024', 'Vivienda unifamiliar, acabado de lujo, Ecuador (mínimo)', 650, ONE, 'Tabla por tipo: unifamiliar lujo $650–950/m²; edificio multifamiliar lujo $700–1.100/m²'),
  fila('construccion_m2_lujo_unifamiliar_ec_max', '2024', 'Vivienda unifamiliar, acabado de lujo, Ecuador (máximo)', 950, ONE, 'Tabla por tipo: unifamiliar lujo $650–950/m²'),
  fila('construccion_m2_lujo_multifamiliar_ec_max', '2024', 'Edificio multifamiliar, acabado de lujo, Ecuador (máximo)', 1100, ONE, 'Tabla por tipo: multifamiliar lujo $700–1.100/m²'),
  fila('catastro_quito_m2_categoria_e', '2025', 'Catastro de Quito, hormigón unifamiliar, categoría E (valor de reposición: el piso, no el precio)', 844,
    'Municipio de Quito · ORD-065-2023-MET, Tabla 1 (archivo de Byron, 30-oct-2026; docs/44)', 'Valor de reposición de la obra sin terreno'),
]
console.log(aplicar ? 'APLICANDO' : 'SIMULACRO'); filas.forEach((f) => console.log(' ', f.clave, f.valor, '·', f.fuente.split(' · ')[0]))
if (aplicar) { const r = await fetch(`${U}index_series?on_conflict=clave,periodo`, { method: 'POST', headers: H, body: JSON.stringify(filas) }); console.log('index_series', r.status, r.ok ? '' : await r.text()) }
