import { BRIEF_VACIO, type Brief } from './tipos'

/** Deja el brief del libro con tipos y largos seguros (lo que llega del navegador nunca se guarda tal cual). */
export function limpiarBrief(b: Partial<Brief>): Brief {
  const t = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n)
  const nivel = ([2, 3, 4] as const).includes(Number(b.nivel) as 2) ? (Number(b.nivel) as 2 | 3 | 4) : 3
  return {
    ...BRIEF_VACIO,
    tema: t(b.tema, 300), publico: t(b.publico, 300), promesa: t(b.promesa, 300),
    tono: (['cercano', 'profesional', 'inspirador'] as const).includes(b.tono as 'cercano') ? (b.tono as Brief['tono']) : 'cercano',
    nivel, capitulos: Math.min(12, Math.max(4, Math.round(Number(b.capitulos)) || 6)),
    autor_nombre: t(b.autor_nombre, 80), autor_titulo: t(b.autor_titulo, 160), autor_bio: t(b.autor_bio, 700), curso_id: b.curso_id || null,
    datos_propios: t(b.datos_propios, 6000), estilo: t(b.estilo, 40) || 'editorial', cta_texto: t(b.cta_texto, 60),
    cta_url: /^https:\/\//.test(String(b.cta_url || '')) ? t(b.cta_url, 400) : '', imagenes: !!b.imagenes,
  }
}
