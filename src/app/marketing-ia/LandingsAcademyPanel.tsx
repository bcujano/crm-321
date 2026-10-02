'use client'

// Landings de Academy dentro de Publicidad: el equipo de marketing elige qué curso anunciar y se lleva el enlace con las marcas
// de campaña (UTM) y los textos ya escritos en el curso. El anuncio lleva a la landing: ahí está el botón de WhatsApp con la
// referencia del curso (ACA-…) que el enrutador usa para mandar la conversación al agente de Academy, y el botón de pago.
import { useEffect, useState } from 'react'
import { Copy, ExternalLink, GraduationCap, Loader2 } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { acaFetch } from '@/lib/academy/cliente'
import { toast } from '@/lib/toast'
import type { Lectura } from '@/lib/hoy-lectura'

export interface LandingAcademy { id: string; titulo: string; url: string; url_anuncio: string; textos: Record<string, unknown>; imagen: string | null }

const texto = (v: unknown): string => (typeof v === 'string' ? v : Array.isArray(v) ? v.map(texto).filter(Boolean).join('\n') : '')

async function copiar(valor: string, que: string) {
  try { await navigator.clipboard.writeText(valor); toast.success(`${que} copiado`) } catch { toast.error('No se pudo copiar') }
}

export function useLandingsAcademy() {
  const [landings, setLandings] = useState<LandingAcademy[] | null>(null)
  useEffect(() => { acaFetch<{ landings: LandingAcademy[] }>('/api/academy/landings').then((r) => setLandings(r.landings)).catch(() => setLandings([])) }, [])
  return landings
}

export function LandingsAcademyPanel() {
  const landings = useLandingsAcademy()
  if (!landings) return <div className="flex justify-center py-16"><Loader2 className="animate-spin text-text-muted" /></div>

  const lecturas: Lectura[] = []
  if (!landings.length) lecturas.push({
    titulo: 'Todavía no hay cursos publicados para anunciar',
    texto: 'Solo aparecen los cursos publicados: un borrador no tiene landing pública. Publícalo desde Academy cuando esté listo y vuelve aquí.',
    fuente: 'Cursos de Academy con estado «publicado».', tono: 'alerta', para: 'Marketing', cruzar: { texto: 'Revisa y publica el curso', href: '/academy/cursos' },
  })
  const sinTextos = landings.filter((l) => !Object.keys(l.textos || {}).length)
  if (sinTextos.length) lecturas.push({
    titulo: `${sinTextos.length === 1 ? 'Un curso' : `${sinTextos.length} cursos`} sin textos de anuncio`,
    texto: 'Genera los textos en la pestaña «Anuncios» del curso (cuesta centavos y te muestra el costo antes) para no escribirlos desde cero.',
    fuente: 'Textos de anuncio guardados en cada curso publicado.', tono: 'oportunidad', para: 'Marketing', cruzar: { texto: 'Abre el curso', href: '/academy/cursos' },
  })
  if (landings.length) lecturas.push({
    titulo: 'Anuncia con la landing, no con el chat directo',
    texto: 'La landing mide cada visita y cada inscripción con su propio Pixel, y de ahí la persona pasa a WhatsApp ya con el curso identificado. Un anuncio directo a WhatsApp no deja saber cuánta gente llegó, solo cuánta escribió.',
    fuente: 'Cómo está armada la landing: Pixel de Academy, botón de WhatsApp con referencia del curso y botón de pago.', tono: 'dato', para: 'Marketing',
    cruzar: { texto: 'Mide lo que cuesta cada inscripción en Resultados', href: '/marketing/resultados' },
  })

  return (
    <div className="space-y-4">
      <Lecturas items={lecturas} />
      <p className="text-sm text-text-muted">
        Cursos de Academy publicados. Copia el enlace (ya trae las marcas de campaña <Ayuda termino="utm" />) y úsalo como destino de un anuncio de «Visitas a la web».
        En el modo manual, en «Campañas y modo manual», también lo puedes elegir de una lista.
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        {landings.map((l) => {
          const t = l.textos || {}
          const titular = texto(t.titulares)
          const copy = texto(t.textos)
          return (
            <div key={l.id} className="bg-white rounded-xl border border-border overflow-hidden flex flex-col">
              {l.imagen && /* eslint-disable-next-line @next/next/no-img-element */ <img src={l.imagen} alt="" className="h-36 w-full object-cover" />}
              <div className="p-5 grid gap-3 flex-1 content-start">
                <p className="font-semibold inline-flex items-center gap-2"><GraduationCap size={16} className="text-accent" />{l.titulo}</p>
                <div className="text-xs rounded-lg bg-surface-alt px-3 py-2 break-all text-text-muted">{l.url_anuncio}</div>
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => copiar(l.url_anuncio, 'Enlace del anuncio')} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent text-white text-xs font-medium"><Copy size={13} /> Copiar enlace del anuncio</button>
                  <a href={l.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs"><ExternalLink size={13} /> Ver landing</a>
                  {(titular || copy) && <button onClick={() => copiar([titular, copy].filter(Boolean).join('\n\n'), 'Texto del anuncio')} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs"><Copy size={13} /> Copiar textos</button>}
                </div>
                {!titular && !copy && <p className="text-xs text-text-muted">Este curso aún no tiene textos de anuncio.</p>}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
