import { describe, expect, it } from 'vitest'
import { inflateRawSync } from 'zlib'
import { armarKit } from './servidor'
import { crc32, zip } from './zip'
import { versionElegida } from './kit'

/** Lee un ZIP armado por zip(): recorre los encabezados locales. */
function leerZip(b: Buffer): Record<string, string> {
  const out: Record<string, string> = {}
  let p = 0
  while (b.readUInt32LE(p) === 0x04034b50) {
    const crc = b.readUInt32LE(p + 14), tam = b.readUInt32LE(p + 18), largo = b.readUInt16LE(p + 26)
    const nombre = b.subarray(p + 30, p + 30 + largo).toString('utf8')
    const datos = inflateRawSync(b.subarray(p + 30 + largo, p + 30 + largo + tam))
    expect(crc32(datos)).toBe(crc)
    out[nombre] = datos.toString('utf8')
    p += 30 + largo + tam
  }
  return out
}

const lic = { titular: 'Ana <Pérez>', referencia: 'PG7K4P2Q', fecha: new Date('2026-11-19T15:00:00Z') }

describe('kit Reels Inmo IA', () => {
  it('el zip se lee y conserva tildes y ñ', () => {
    const z = leerZip(zip({ 'año/niño.txt': 'acción ñandú' }))
    expect(z['año/niño.txt']).toBe('acción ñandú')
  })

  it('la versión A trae solo el armador y sus textos, con la licencia a nombre de quien compró', () => {
    const { buffer, nombre } = armarKit('a', lic, { palabra: 'REELS', whatsapp: '593985663057' })
    const z = leerZip(buffer)
    expect(nombre).toBe('reels-inmo-ia-computadora.zip')
    expect(Object.keys(z).some((k) => k.includes('SKILL.md') || k.endsWith('.py'))).toBe(false)
    const html = z['Reels Inmo IA/Abrir aqui.html']
    expect(html).toContain("const PALABRA = 'REELS'")
    // El motor de motion graphics va adentro del único archivo (no se carga de otra carpeta)
    expect(html).toContain('raiz.MotorReel = ')
    expect(html).not.toContain('../comun/motor.js')
    expect(html).toContain("const WHATSAPP = '593985663057'")
    expect(html).toContain('Licencia de Ana &lt;Pérez&gt; · PG7K4P2Q')
    expect(z['Reels Inmo IA/Licencia.txt']).toContain('versión A')
    for (const t of Object.values(z)) expect(t).not.toMatch(/\{\{[A-Z]+\}\}/)
  })

  it('la versión B trae solo la skill; sin palabra ni WhatsApp la invitación no inventa nada', () => {
    const z = leerZip(armarKit('b', lic, { palabra: null, whatsapp: null }).buffer)
    expect(Object.keys(z).some((k) => k.endsWith('Abrir aqui.html'))).toBe(false)
    expect(z['Reels Inmo IA (Claude Code)/reels-inmo/SKILL.md']).toContain('pregúntale a AiUDA por la fábrica completa de reels')
    expect(z['Reels Inmo IA (Claude Code)/reels-inmo/scripts/armar_reel.py']).toContain('def main()')
    // El corazón: motion graphics con HyperFrames (plantilla + motor + script que la renderiza)
    expect(z['Reels Inmo IA (Claude Code)/reels-inmo/scripts/armar_motion.py']).toContain('hyperframes@')
    expect(z['Reels Inmo IA (Claude Code)/reels-inmo/plantilla/index.html']).toContain("window.__timelines['main']")
    expect(z['Reels Inmo IA (Claude Code)/reels-inmo/plantilla/motor.js']).toContain('MotorReel')
    for (const t of Object.values(z)) expect(t).not.toMatch(/\{\{[A-Z]+\}\}/)
  })

  it('ningún archivo del kit lleva llaves ni nombra a 321', () => {
    for (const v of ['a', 'b'] as const) {
      for (const t of Object.values(leerZip(armarKit(v, lic, { palabra: 'REELS', whatsapp: '593985663057' }).buffer))) {
        expect(t).not.toMatch(/sk-[A-Za-z0-9]{10}|SUPABASE|service_role|AIza[0-9A-Za-z_-]{20}/)
        expect(t).not.toMatch(/\b321\b|tres dos uno/i)
      }
    }
  })

  it('la versión elegida solo se lee si es A o B', () => {
    expect(versionElegida({ version_kit: 'a' })).toBe('a')
    expect(versionElegida({ version_kit: 'c' })).toBeNull()
    expect(versionElegida(null)).toBeNull()
  })
})
