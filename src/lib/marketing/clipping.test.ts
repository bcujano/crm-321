import { describe, expect, it } from 'vitest'
import { CLIPS_MAX, CLIPS_POR_DEFECTO, CRITERIOS_CLIP, esCanalPropio, fuenteDeVideo, palabrasDeMarca, parametrosClipping, puntajeClip, SIN_PALABRA } from './clipping'
import type { FichaMarca } from './marcas'

const ficha: FichaMarca = { id: 'm1', nombre: 'Byron Cujano', contenido: { redes: { ig_id: '178', enlaces: ['https://www.youtube.com/@ByronCujano/'] },
  produccion: { palabras_clave: [{ palabra: 'sistema', destino: 'el Sistema de Gestión IA' }, { palabra: 'PROYECTO', destino: 'un proyecto con 321', entregable: 'asesor' }] } } }

describe('fuenteDeVideo', () => {
  it('lee los enlaces de YouTube de cualquier forma', () => {
    for (const u of ['https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10', 'https://youtu.be/dQw4w9WgXcQ', 'https://m.youtube.com/live/dQw4w9WgXcQ', 'https://youtube.com/shorts/dQw4w9WgXcQ'])
      expect(fuenteDeVideo(u)).toEqual({ tipo: 'youtube', id: 'dQw4w9WgXcQ', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' })
  })
  it('rechaza otras webs, enlaces sin video y rutas con carpetas', () => {
    expect(fuenteDeVideo('https://www.tiktok.com/@x/video/1')).toHaveProperty('error')
    expect(fuenteDeVideo('https://www.youtube.com/@ByronCujano')).toHaveProperty('error')
    expect(fuenteDeVideo('../secreto.mp4')).toHaveProperty('error')
    expect(fuenteDeVideo('C:\\x\\charla.mp4')).toHaveProperty('error')
    expect(fuenteDeVideo('charla.pdf')).toHaveProperty('error')
    expect(fuenteDeVideo('')).toHaveProperty('error')
  })
  it('acepta un archivo de la carpeta de Drive', () => {
    expect(fuenteDeVideo(' Charla constructores nov.MP4 ')).toEqual({ tipo: 'drive', archivo: 'Charla constructores nov.MP4' })
  })
})

describe('esCanalPropio', () => {
  it('compara el autor del video con los enlaces de la ficha, sin importar protocolo ni barra final', () => {
    expect(esCanalPropio('https://www.youtube.com/@byroncujano', ficha.contenido.redes!.enlaces)).toBe(true)
    expect(esCanalPropio('https://www.youtube.com/@otro', ficha.contenido.redes!.enlaces)).toBe(false)
    expect(esCanalPropio(null, ficha.contenido.redes!.enlaces)).toBe(false)
  })
})

describe('puntajeClip', () => {
  it('cuenta cumplidos sobre evaluables, ignora desconocidos y repetidos', () => {
    const p = puntajeClip([
      { id: 'duracion', cumple: true }, { id: 'duracion', cumple: false }, { id: 'idea_completa', cumple: false, cita: '…' },
      { id: 'momento_top_youtube', cumple: null }, { id: 'inventado', cumple: true },
    ])
    expect(p).toEqual({ cumplidos: 1, evaluables: 2, total: CRITERIOS_CLIP.length })
  })
  it('sin resultados no hay puntaje', () => expect(puntajeClip(undefined)).toEqual({ cumplidos: 0, evaluables: 0, total: CRITERIOS_CLIP.length }))
  it('cada criterio tiene su fuente', () => {
    for (const c of CRITERIOS_CLIP) expect(c.fuente.url.length).toBeGreaterThan(4)
    expect(new Set(CRITERIOS_CLIP.map((c) => c.id)).size).toBe(CRITERIOS_CLIP.length)
  })
})

describe('parametrosClipping', () => {
  const ok = { fuente: 'https://youtu.be/dQw4w9WgXcQ', palabra: 'Sistema', derechos: true, clips: 3 }
  it('arma la fila: solo en la PC, con la palabra de la ficha y la lista de criterios', () => {
    const r = parametrosClipping(ok, ficha, 'agente-1', new Date('2026-11-19T12:00:00Z'))
    if ('error' in r) throw new Error(r.error)
    expect(r.parametros).toMatchObject({ origen: 'largo', motor_imagen: 'clipping', solo_local: true, clips: 3, palabra_clave: 'SISTEMA', destino: 'el Sistema de Gestión IA', cuenta_ig: '178',
      derechos: { declarado_por: 'agente-1', cuando: '2026-11-19T12:00:00.000Z' } })
    expect((r.parametros.criterios as unknown[]).length).toBe(CRITERIOS_CLIP.length)
  })
  it('sin confirmar derechos no entra', () => expect(parametrosClipping({ ...ok, derechos: false }, ficha, 'a')).toHaveProperty('error'))
  it('la palabra tiene que ser de la ficha', () => expect(parametrosClipping({ ...ok, palabra: 'CASA' }, ficha, 'a')).toHaveProperty('error'))
  it('sin palabras fijas en la ficha no entra', () => {
    expect(parametrosClipping(ok, { ...ficha, contenido: { ...ficha.contenido, produccion: {} } }, 'a')).toHaveProperty('error')
  })
  it('sin palabra: sale para Guardar, sin palabra clave', () => {
    const r = parametrosClipping({ ...ok, palabra: SIN_PALABRA }, ficha, 'a')
    expect('parametros' in r && r.parametros).toMatchObject({ palabra_clave: '', intencion: 'guardar' })
  })
  it('con la matriz: solo las ofertas aprobadas, con su recurso', () => {
    const of = (id: string, palabra: string, estado: string) => ({ id, palabra, nombre: `Oferta ${palabra}`, estado })
    const mm = { fuente: 'matriz' as const, lineas: [
      { nombre: 'Sistemas', estado: 'activa', activas: [of('r1', 'diagnostico', 'aprobado')] },
      { nombre: 'Vieja', estado: 'archivada', activas: [of('r2', 'VIEJA', 'aprobado')] }] } as never
    const pal = palabrasDeMarca(mm, ficha)
    expect(pal).toEqual([{ palabra: 'DIAGNOSTICO', destino: 'Sistemas: Oferta diagnostico', recurso_id: 'r1' }])
    const r = parametrosClipping({ ...ok, palabra: 'Diagnostico' }, ficha, 'a', new Date(), pal)
    expect('parametros' in r && r.parametros).toMatchObject({ palabra_clave: 'DIAGNOSTICO', recurso_id: 'r1', palabra_asignada: 'DIAGNOSTICO', intencion: 'captar' })
    expect(parametrosClipping(ok, ficha, 'a', new Date(), pal)).toHaveProperty('error')   // SISTEMA ya no es una oferta aprobada de esa marca
  })
  it('sin cuenta no entra', () => expect(parametrosClipping(ok, null, 'a')).toHaveProperty('error'))
  it('limita la cantidad de clips', () => {
    const muchos = parametrosClipping({ ...ok, clips: 99 }, ficha, 'a'), nada = parametrosClipping({ ...ok, clips: 'x' }, ficha, 'a')
    expect('parametros' in muchos && muchos.parametros.clips).toBe(CLIPS_MAX)
    expect('parametros' in nada && nada.parametros.clips).toBe(CLIPS_POR_DEFECTO)
  })
})

describe('video subido desde el dispositivo', () => {
  it('acepta solo direcciones de nuestro almacenamiento y videos', () => {
    process.env.R2_PUBLIC_URL = 'https://pub.ejemplo.dev'
    expect(fuenteDeVideo({ tipo: 'subido', url: 'https://pub.ejemplo.dev/ai-generated-ads/estudio/archivos/1-a-charla.mp4', archivo: 'charla.mp4' }))
      .toEqual({ tipo: 'subido', url: 'https://pub.ejemplo.dev/ai-generated-ads/estudio/archivos/1-a-charla.mp4', archivo: 'charla.mp4' })
    expect(fuenteDeVideo({ tipo: 'subido', url: 'https://pub-abc123.r2.dev/ai-generated-ads/estudio/archivos/1-a-IMG_0391.mov', archivo: 'IMG_0391.mov' })).toMatchObject({ tipo: 'subido' })
    expect('error' in fuenteDeVideo({ tipo: 'subido', url: 'https://otro.com/charla.mp4', archivo: 'charla.mp4' })).toBe(true)
    expect('error' in fuenteDeVideo({ tipo: 'subido', url: 'https://pub.ejemplo.dev/x/foto.jpg', archivo: 'foto.jpg' })).toBe(true)
  })
  it('funciona aunque la dirección pública se haya pegado sin https://', () => {
    process.env.R2_PUBLIC_URL = ' "pub.ejemplo.dev/" '
    expect(fuenteDeVideo({ tipo: 'subido', url: 'https://pub.ejemplo.dev/ai-generated-ads/temporales/subidas/1-a-IMG_1770.mov', archivo: 'IMG_1770.mov' })).toMatchObject({ tipo: 'subido' })
  })
  it('quita caracteres invisibles de la dirección', () => {
    process.env.R2_PUBLIC_URL = 'https://pub-8837.r2.dev'
    expect(fuenteDeVideo({ tipo: 'subido', url: 'https://pub-8837.r2.dev\u200b/ai/temporales/1-IMG_1770.mov', archivo: 'IMG_1770.mov' })).toMatchObject({ tipo: 'subido', url: 'https://pub-8837.r2.dev/ai/temporales/1-IMG_1770.mov' })
  })
})
