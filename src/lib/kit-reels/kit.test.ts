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

  it('la versión A trae el armador con su puente local y el instalador tipo skill, con la licencia a nombre de quien compró', () => {
    const { buffer, nombre } = armarKit('a', lic, { palabra: 'REELS', whatsapp: '593985663057' })
    const z = leerZip(buffer), A = 'Reels Inmo Armador/'
    expect(nombre).toBe('reels-inmo-armador.zip')
    expect(z[A + 'servidor.py']).toContain('claude')
    expect(z[A + 'servidor.py']).toContain('127.0.0.1')
    expect(z[A + 'instalar-armador/SKILL.md']).toContain('name: instalar-armador')
    expect(Object.keys(z).some((k) => k.endsWith('Iniciar.bat'))).toBe(true)
    const html = z[A + 'Abrir aqui.html']
    expect(html).toContain('data-palabra="REELS"')
    expect(html).toContain('data-wa="593985663057"')
    // El estudio (método, estilos, ejemplo, captura y audio) va adentro del único archivo
    expect(html).toContain('const ESTILOS = ')
    expect(html).toContain('const METODO = ')
    expect(html).toContain('raiz.Captura = ')
    expect(html).toContain('raiz.Audio321 = ')
    expect(html).not.toContain('../comun/')
    // El usuario conecta SU Claude (puente, API o copiar/pegar) y SU llave de Google; nada de llaves dentro del archivo
    expect(html).toContain('claude-opus-5-5')
    expect(html).toContain('api.anthropic.com')
    expect(html).toContain('generativelanguage.googleapis.com')
    expect(html).toContain('Licencia de Ana &lt;Pérez&gt; · PG7K4P2Q')
    for (const t of Object.values(z)) expect(t).not.toMatch(/\{\{[A-Z]+\}\}/)
  })

  it('la versión B es la carpeta-skill: SKILL.md y AGENTS.md, método, 4 estilos, ejemplo y scripts', () => {
    const z = leerZip(armarKit('b', lic, { palabra: null, whatsapp: null }).buffer), R = 'Reels Inmo Estudio/reels-inmo-estudio/'
    expect(Object.keys(z).some((k) => k.endsWith('Abrir aqui.html'))).toBe(false)
    expect(z[R + 'SKILL.md']).toContain('pregúntale a AiUDA por la fábrica completa de reels')
    expect(z[R + 'SKILL.md']).toContain('name: reels-inmo-estudio')
    expect(z[R + 'AGENTS.md']).toContain('SKILL.md')
    expect(z[R + 'referencias/metodo.md']).toContain('Historia primero')
    for (const e of ['recibo-que-se-va', 'plano-que-se-dibuja', 'recorrido-con-cifras', 'la-cuenta-clara']) expect(z[R + `estilos/${e}/ESTILO.md`]).toContain('Lo fijo')
    expect(z[R + 'ejemplos/recibo-que-se-va/index.html']).toContain('window.__timelines')
    for (const s of ['instalar', 'voz', 'subtitulos', 'sonido', 'revisar', 'render']) expect(z[R + `scripts/${s}.py`]).toContain('def main()')
    expect(z[R + 'scripts/voz.py']).toContain('GEMINI_API_KEY')
    expect(z[R + 'scripts/render.py']).toContain('hyperframes@')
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
