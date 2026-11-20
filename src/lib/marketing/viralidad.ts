// Análisis de viralidad: UNA función para todo (regla E). Byron, 2026-11-19: «El modelo de viralidad debe ser una herramienta… pegar un URL y
// analizarlo todo… en referencias, en los reels creados, antes de crear, etc. Debe estar en todo».
// Junta tres cosas que ya existen, sin inventar nada: (1) la predicción del modelo propio entrenado con nuestros resultados
// (modelo-viral.ts), solo donde le gana a la base; (2) los criterios con su cita y su fuente (clipping.ts, docs/50 §5.2) que mide el estudio;
// (3) sugerencias que salen de (1) y (2) y de las reglas de ganchos con datos propios. Lo que no se puede medir dice «sin dato».
import { CRITERIOS_CLIP, puntajeClip, type ResultadoCriterio } from '@/lib/marketing/clipping'
import { gancho, OBJETIVOS, predecir, type ModeloViral, type PiezaModelo, type Prediccion } from '@/lib/marketing/modelo-viral'

const GANCHOS = { nombre: 'Ganchos y portadas, datos propios (2026-11-08)', url: 'docs/handoff/marketing-ganchos-portadas.md' }

/** Lo que el estudio mide de un video (motor/viralidad.py). Todo opcional: lo que falta es «sin dato». */
export interface MedicionVideo {
  plataforma?: string; enlace?: string; autor?: string | null; tipo?: 'reel' | 'carrusel' | 'imagen'
  duracion_s?: number | null; transcripcion?: string | null; primera_frase?: string | null; texto?: string | null
  criterios?: ResultadoCriterio[]; ganchos_alternativos?: string[]; cortes_por_minuto?: number | null; sin_voz?: boolean
  metricas_publicas?: { vistas?: number | null; me_gusta?: number | null; comentarios?: number | null; seguidores?: number | null; publicado?: string | null }
  transcrito_con?: string; costo_usd?: number
}

export interface Sugerencia { texto: string; por: string; fuente?: { nombre: string; url: string } }
export interface CriterioAnalizado { id: string; texto: string; como: string; fuente: { nombre: string; url: string }; cumple: boolean | null; cita?: string; valor?: string }
export interface Analisis {
  predicciones: Prediccion[]                 // una por resultado que aplica; `usar=false` = no le gana a la base: no da cifra
  criterios: CriterioAnalizado[]             // vacío si no se midió el video (antes de crear)
  puntaje: { cumplidos: number; evaluables: number; total: number } | null
  sugerencias: Sugerencia[]
  sin_dato: string[]
  modelo: { entrenado_at: string; piezas: number } | null
}

// Qué hacer cuando un criterio no se cumple (mismo id que CRITERIOS_CLIP; la fuente es la del criterio)
const ARREGLO: Record<string, string> = {
  arranca_en_situacion: 'Empieza en la situación, sin saludo ni introducción: la primera frase ya es lo que pasó o lo que está en juego.',
  propuesta_en_3s: 'Di de qué trata antes del segundo 3.',
  se_entiende_solo: 'Quita lo que depende de otro video o de «lo que dije antes»: que se entienda solo.',
  idea_completa: 'Cierra la idea dentro del video: que no quede a medias.',
  algo_en_juego: 'Pon algo en juego: plata, tiempo, familia o un error que la persona reconozca.',
  motivo_para_enviar: 'Dale a quien mira un motivo para mandárselo a alguien: que le sirva o que lo retrate.',
  duracion: 'Déjalo entre 15 y 90 segundos.',
  ritmo_propio: 'Habla a tu ritmo normal: ni apurado ni lento.',
  sin_silencio_muerto: 'Corta los silencios de más de 1 segundo.',
  no_repite: 'Cambia la situación: ya publicaste algo muy parecido en los últimos 30 días.',
}

/** El análisis completo de una pieza (publicada, por aprobar, por crear o ajena). */
export function analizar(m: ModeloViral | null, p: PiezaModelo, med: MedicionVideo = {}): Analisis {
  const pieza: PiezaModelo = { ...p, segundos: p.segundos ?? med.duracion_s ?? null, texto: p.texto ?? med.texto ?? med.primera_frase ?? null, criterios: p.criterios ?? med.criterios }
  const predicciones = m ? OBJETIVOS.map((o) => predecir(m, pieza, o.id)).filter((x): x is Prediccion => !!x) : []
  const porId = new Map((med.criterios || p.criterios || []).map((c) => [c.id, c as ResultadoCriterio]))
  const criterios: CriterioAnalizado[] = porId.size ? CRITERIOS_CLIP.map((c) => {
    const r = porId.get(c.id)
    return { id: c.id, texto: c.texto, como: c.como, fuente: c.fuente, cumple: r?.cumple ?? null, ...(r?.cita ? { cita: r.cita } : {}), ...(r?.valor ? { valor: r.valor } : {}) }
  }) : []
  const sugerencias: Sugerencia[] = []
  for (const c of criterios) if (c.cumple === false && ARREGLO[c.id]) sugerencias.push({ texto: ARREGLO[c.id], por: `No cumple: ${c.texto.toLowerCase()}${c.cita ? ` («${c.cita}»)` : ''}`, fuente: /^https?:|^docs\//.test(c.fuente.url) ? c.fuente : undefined })
  // Gancho (primera línea del texto o lo primero que se dice): reglas de trabajo con datos propios
  const linea = String(pieza.texto || '').split(/\r?\n/).map((x) => x.trim()).find(Boolean) || ''
  if (linea) {
    const g = gancho(linea)
    if (g.explicador) sugerencias.push({ texto: 'Cambia el título de explicador («cómo…», «qué es…») por una situación con algo en juego.', por: `El gancho «${linea.slice(0, 80)}» es de explicador: en nuestras cuentas esos títulos quedaron en 0,1× la mediana.`, fuente: GANCHOS })
    if (g.palabras > 12) sugerencias.push({ texto: 'Acorta el gancho a 12 palabras o menos.', por: `Tiene ${g.palabras} palabras.`, fuente: GANCHOS })
  }
  // Lo que el modelo aprendió que baja (solo resultados donde el modelo le gana a la base)
  for (const pr of predicciones.filter((x) => x.usar)) {
    const o = OBJETIVOS.find((x) => x.id === pr.objetivo)!
    for (const b of (o.menor_mejor ? pr.sube : pr.baja).slice(0, 2)) {
      sugerencias.push({ texto: `Revisa «${b.nombre}»: en nuestras piezas acompaña a ${o.menor_mejor ? 'más' : 'menos'} ${o.nombre.toLowerCase()} (${b.veces.toLocaleString('es-EC', { maximumFractionDigits: 2 })}×).`,
        por: 'Lo aprendió el modelo de nuestros resultados reales (es correlación, no causa).' })
    }
  }
  const sin_dato: string[] = []
  if (!criterios.length) sin_dato.push('Criterios del video: todavía no se midió el video (transcripción y cita de cada criterio)')
  if (med.sin_voz) sin_dato.push('Lo que se dice: el video no tiene voz, así que los criterios que dependen de lo hablado no se pueden evaluar')
  if (!m) sin_dato.push('Predicción: el modelo todavía no se ha entrenado')
  else if (!predicciones.some((x) => x.usar)) sin_dato.push('Predicción con cifra: para este tipo de pieza el modelo todavía no le gana a la base')
  if (med.cortes_por_minuto == null && med.duracion_s) sin_dato.push('Ritmo de cortes: no se pudo medir')
  sin_dato.push('Texto en pantalla, música y tendencia del audio: el sistema no los mide')
  return { predicciones, criterios, puntaje: criterios.length ? puntajeClip(criterios) : null, sugerencias, sin_dato,
    modelo: m ? { entrenado_at: m.entrenado_at, piezas: m.piezas } : null }
}

/** Resumen corto para la tarjeta: solo los resultados que el modelo predice con confianza. */
export function resumenTarjeta(a: Analisis): string {
  const ok = a.predicciones.filter((x) => x.usar)
  const f = (v: number) => `${v.toLocaleString('es-EC', { maximumFractionDigits: 1 })}×`
  const partes = ok.map((x) => `${OBJETIVOS.find((o) => o.id === x.objetivo)!.nombre.replace(' en promedio', '')} ${f(x.veces)}`)
  if (a.puntaje?.evaluables) partes.push(`${a.puntaje.cumplidos} de ${a.puntaje.evaluables} criterios`)
  return partes.length ? partes.join(' · ') : 'Sin predicción confiable todavía'
}
