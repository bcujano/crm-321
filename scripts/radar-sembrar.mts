// Siembra el Radar de referentes (Byron, 2026-11-02: «busca referentes en mi nicho e industria… tomar solo piezas virales, copiarlas,
// ajustarlas y lanzarlas»). Candidatos: las cuentas que aparecen en sus guardados de Instagram (Biblioteca) y referentes conocidos del
// nicho. Cada una se valida con Meta (Business Discovery) antes de guardarla; las personales o inexistentes se descartan y se dice.
// Uso: npx tsx --env-file=../../../.env.local scripts/radar-sembrar.mts [--guardar]
import { createClient } from '@supabase/supabase-js'
import { actualizarCuenta, leerCuenta, MULTIPLO_PEGA } from '../src/lib/radar'

const EMPRESA = '00000000-0000-0000-0000-000000000321'
const M321 = '321 Soluciones Inmobiliarias', BYRON = 'Byron Cujano', AIUDA = 'AiUDA Academy'
const CANDIDATOS: [string, string, string][] = [   // usuario · marca · de dónde sale
  // Guardados de Byron: arquitectura, construcción, vivienda
  ['lalo.construye', M321, 'guardados'], ['primerhogar_rd', M321, 'guardados'], ['urbania3d', M321, 'guardados'], ['arquilogica', M321, 'guardados'],
  ['containerhouseadequate', M321, 'guardados (descargas)'], ['cronicas_stickman', M321, 'referencia del estilo palitos'],
  // Medios de arquitectura y plantas, y referentes del negocio inmobiliario (validados con Meta el 2026-11-02)
  ['archdailymx', M321, 'medio de arquitectura'], ['archdaily', M321, 'medio de arquitectura'], ['designboom', M321, 'medio de arquitectura'],
  ['dezeen', M321, 'medio de arquitectura'], ['houseplans', M321, 'plantas de casas'], ['ryanserhant', BYRON, 'referente inmobiliario'],
  ['tomferry', BYRON, 'coach inmobiliario'],
  // Guardados de Byron: IA explicada para negocios (público de AiUDA)
  ['daybi_ai', AIUDA, 'guardados'], ['bypolo.ai', AIUDA, 'guardados'], ['dosduo.explica', AIUDA, 'guardados'], ['tiokilate', AIUDA, 'guardados'],
  ['faro.sobrevive', AIUDA, 'guardados'], ['lasiasdelinfinito', AIUDA, 'guardados'], ['fuera.del.manual', AIUDA, 'guardados'], ['ya.lo.entiendo', AIUDA, 'guardados'],
  ['elbecariodemurphy.ia', AIUDA, 'guardados'], ['sovera.ia', AIUDA, 'guardados'], ['diegosalcedo_ia', AIUDA, 'guardados'], ['sebastiankra.ia', AIUDA, 'guardados'],
  ['santaia.lab', AIUDA, 'guardados'], ['antonspain_ia', AIUDA, 'guardados'], ['bruno_grow_ia', AIUDA, 'guardados'], ['santiremedio', AIUDA, 'guardados'],
  ['roger_genmagic', AIUDA, 'guardados'], ['eltelar_es', AIUDA, 'guardados'], ['annderrey', AIUDA, 'guardados'], ['javadexai', AIUDA, 'web'], ['dotcsv', AIUDA, 'conocido'],
  // Guardados de Byron: construir con IA, automatizar, empresa (su marca personal)
  ['danielbrown.ia', BYRON, 'guardados'], ['danielbrown.io', BYRON, 'guardados'], ['deepzerr', BYRON, 'guardados'], ['anthonysurfermx', BYRON, 'guardados'],
  ['trama.dev', BYRON, 'guardados'], ['sincro.ar', BYRON, 'guardados'], ['jcvillada', BYRON, 'guardados'], ['saas_in_house', BYRON, 'guardados'],
  ['_code_and_chill_', BYRON, 'guardados'], ['zelta.dev', BYRON, 'guardados'], ['soyuzcategui', BYRON, 'guardados'], ['mauritenss', BYRON, 'guardados'],
  ['altrabr', BYRON, 'guardados'], ['themilesholden', BYRON, 'guardados'], ['innovacode.cl', BYRON, 'guardados'], ['daniel.copolo', BYRON, 'guardados'],
  ['clacus_', BYRON, 'guardados'], ['chetap.app', BYRON, 'guardados'], ['alexhormozi', BYRON, 'conocido'], ['codie_sanchez', BYRON, 'conocido'],
]

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const guardar = process.argv.includes('--guardar')
const { data: ya } = await db.from('radar_cuentas').select('usuario').neq('tipo', 'tema')
const existentes = new Set((ya || []).map((c: { usuario: string }) => c.usuario))
const med = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : 0 }
const filas: { usuario: string; marca: string; nota: string; virales: number; max: number; seguidores: number }[] = []
for (const [usuario, marca, origen] of CANDIDATOS) {
  if (existentes.has(usuario)) { console.log(`ya está   @${usuario}`); continue }
  try {
    const d = await leerCuenta(usuario)
    const inter = d.media.map((m) => (m.likes || 0) + (m.comentarios || 0))
    const normal = med(inter) || 1
    const virales = inter.filter((x) => x >= MULTIPLO_PEGA * normal).length, max = Math.max(0, ...inter) / normal
    filas.push({ usuario, marca, nota: `Sembrado 2026-11-02 · ${origen}`, virales, max, seguidores: d.seguidores })
    console.log(`OK        @${usuario.padEnd(24)} ${String(d.seguidores).padStart(9)} seg · ${virales} virales (≥${MULTIPLO_PEGA}×) de ${inter.length} · máx ${max.toFixed(1)}× · ${marca}`)
  } catch (e) { console.log(`descarto  @${usuario.padEnd(24)} ${(e as Error).message.slice(0, 90)}`) }
  await new Promise((r) => setTimeout(r, 400))
}
if (guardar && filas.length) {
  const { data: nuevas, error } = await db.from('radar_cuentas').insert(filas.map((f) => ({ usuario: f.usuario, tipo: 'referente', marca: f.marca, nota: f.nota, empresa_id: EMPRESA }))).select()
  if (error) throw error
  for (const c of nuevas || []) { await actualizarCuenta(db, c); await new Promise((r) => setTimeout(r, 300)) }   // una a la vez: Meta limita
  console.log(`guardadas ${nuevas?.length} cuentas en el Radar`)
}
