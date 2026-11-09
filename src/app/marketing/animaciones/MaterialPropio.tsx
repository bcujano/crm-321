'use client'

// Banco de material propio (2026-11-09, doc 49): las fotos y videos reales de Byron, procesados por su PC desde la carpeta «Material 321»
// de Drive o desde la subida por partes de aquí. Cada tarjeta dice para qué marca sirve, qué patrón viral alimenta y si ya se usó.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, Check, Loader2, Mic, Paperclip, ShieldAlert, Upload } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { acaFetch } from '@/lib/academy/cliente'
import { supabase } from '@/lib/supabase'
import { toast } from '@/lib/toast'
import registro from '@/data/obras-fotos.json'
import { referenteDeArchivo } from '@/lib/marketing/referentes'
import { disponibleMaterial, lecturasMaterial, type EstadoMaterial } from '@/lib/lecturas-material'
import type { Adjunto } from './Biblioteca'

interface Fila {
  id: string; nombre: string; descripcion?: string | null; preview_url?: string | null; tags?: string[]; created_at: string
  contenido: {
    estado?: string; clase?: string; url?: string; url_vertical?: string; url_horizontal?: string; url_clip?: string; escena?: string
    marcas?: string[]; puntaje?: number | null; puntaje_detalle?: { nombre: string; ejemplos: string[]; fuerza: number | null } | null
    tiene_voz?: boolean; transcripcion?: string | null; duracion_s?: number; orientacion?: string; motivo_descarte?: string | null
    privacidad?: { requiere?: boolean; bloqueado?: boolean; autorizado?: boolean; motivo?: string | null; difuminado?: number } | null
    usado_en?: { marca?: string; pieza_id?: string; fecha?: string }[]; obra?: string | null; propia?: boolean; personas?: string[]
    nombre_original?: string; error?: string; original?: { ruta?: string; origen?: string }; procesado_at?: string
  }
}
interface Estado extends EstadoMaterial {
  updated_at?: string; listos?: number; descartados?: number; bloqueados?: number; con_voz?: number; total?: number; errores?: string[]
}
const MARCAS: [string, string][] = [['321', '321'], ['byron', 'Byron'], ['aiuda', 'AiUDA']]
const ESCENAS: Record<string, string> = {
  obra_en_proceso: 'Obra en proceso', obra_terminada: 'Obra terminada', detalle_tecnico: 'Detalle técnico', oficina: 'Oficina', evento: 'Evento',
  dron: 'Dron', retrato_byron: 'Retrato de Byron', antes_despues: 'Antes y después', byron_a_camara: 'Byron a cámara',
  equipo_trabajando: 'Equipo trabajando', pantalla_ia: 'Pantalla con IA', otro: 'Otro',
}
type Filtro = 'listos' | 'permiso' | 'descartados' | 'cola' | 'usados'
const FILTROS: [Filtro, string][] = [['listos', 'Listos'], ['usados', 'Ya usados'], ['permiso', 'Esperan permiso'], ['descartados', 'Descartados'], ['cola', 'En cola de tu PC']]
const OBRAS = (registro.obras as { obra: string; propia: boolean }[])

const hace = (iso?: string) => {
  if (!iso) return 'nunca'
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  return m < 60 ? `hace ${m} min` : m < 2880 ? `hace ${Math.round(m / 60)} h` : `hace ${Math.round(m / 1440)} días`
}

export function MaterialPropio({ adjuntos, alternar }: { adjuntos: Adjunto[]; alternar: (a: Adjunto) => void }) {
  const [items, setItems] = useState<Fila[]>([])
  const [estado, setEstado] = useState<Estado | null>(null)
  const [cargando, setCargando] = useState(true)
  const [marca, setMarca] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('listos')
  const [subiendo, setSubiendo] = useState('')
  const archivoRef = useRef<HTMLInputElement>(null)

  const cargar = useCallback(async () => {
    try {
      const r = await acaFetch<{ items: Fila[]; estado: Estado | null }>('/api/marketing/estudio', { body: { accion: 'material' } })
      setItems(r.items); setEstado(r.estado)
    } catch (e) { toast.error((e as Error).message) }
    setCargando(false)
  }, [])
  useEffect(() => { cargar() }, [cargar])

  async function subir(files: FileList | null) {
    for (const f of Array.from(files || [])) {
      try {
        const firma = await acaFetch<{ bucket: string; partes: { path: string; token: string }[]; tam_parte: number }>('/api/marketing/estudio',
          { body: { accion: 'material_firmar', nombre: f.name, mime: f.type || 'application/octet-stream', bytes: f.size } })
        for (const [i, p] of firma.partes.entries()) {
          setSubiendo(`${f.name}: parte ${i + 1} de ${firma.partes.length}`)
          const trozo = f.slice(i * firma.tam_parte, (i + 1) * firma.tam_parte)
          const { error } = await supabase.storage.from(firma.bucket).uploadToSignedUrl(p.path, p.token, trozo, { contentType: 'application/octet-stream' })
          if (error) throw new Error(error.message)
        }
        await acaFetch('/api/marketing/estudio', { body: { accion: 'material_registrar', nombre: f.name, bytes: f.size, mime: f.type, partes: firma.partes.map((p) => p.path) } })
        toast.success(`${f.name}: en cola de tu PC`)
      } catch (e) { toast.error(`${f.name}: ${(e as Error).message}`) }
    }
    setSubiendo(''); if (archivoRef.current) archivoRef.current.value = ''; setFiltro('cola'); cargar()
  }

  async function ajustar(it: Fila, cambios: Record<string, unknown>) {
    try { await acaFetch('/api/marketing/estudio', { body: { accion: 'material_ajustar', id: it.id, ...cambios } }); cargar() }
    catch (e) { toast.error((e as Error).message) }
  }

  const hechos = items.filter((i) => ['listo', 'descartado'].includes(i.contenido.estado || ''))
  const visibles = items.filter((i) => {
    const c = i.contenido
    if (marca && !(c.marcas || []).includes(marca)) return false
    if (filtro === 'cola') return !['listo', 'descartado'].includes(c.estado || '')
    if (filtro === 'descartados') return c.estado === 'descartado'
    if (filtro === 'permiso') return c.estado === 'listo' && !!c.privacidad?.bloqueado && !c.privacidad?.autorizado
    if (filtro === 'usados') return disponibleMaterial(c) && !!(c.usado_en || []).length
    return disponibleMaterial(c) && !(c.usado_en || []).length
  }).sort((a, b) => (b.contenido.puntaje ?? -1) - (a.contenido.puntaje ?? -1) || b.created_at.localeCompare(a.created_at))
  const cuenta = (f: Filtro) => items.filter((i) => {
    const c = i.contenido
    if (marca && !(c.marcas || []).includes(marca)) return false
    return f === 'cola' ? !['listo', 'descartado'].includes(c.estado || '') : f === 'descartados' ? c.estado === 'descartado'
      : f === 'permiso' ? c.estado === 'listo' && !!c.privacidad?.bloqueado && !c.privacidad?.autorizado
        : f === 'usados' ? disponibleMaterial(c) && !!(c.usado_en || []).length : disponibleMaterial(c) && !(c.usado_en || []).length
  }).length
  const grabar = (estado?.que_grabar || []).filter((g) => !marca || g.marca === marca)
  const adjunto = (id: string) => adjuntos.some((a) => a.clave === id)
  const aAdjunto = (it: Fila): Adjunto => ({
    clave: it.id, tipo: 'archivo', nombre: it.nombre, url: it.contenido.url || it.preview_url || undefined,
    texto: [`Material propio de Byron (foto o video real suyo): úsalo antes que cualquier imagen de IA.`, it.descripcion, it.contenido.tiene_voz && it.contenido.transcripcion ? `Lo que dice: «${it.contenido.transcripcion.slice(0, 1200)}»` : ''].filter(Boolean).join('\n'),
    referente: referenteDeArchivo({ tipo: 'archivo', nombre: it.nombre, tags: it.tags, contenido: it.contenido as Record<string, unknown> }),
  })

  return (
    <div className="grid gap-3">
      <div className="grid gap-2 rounded-lg border border-border bg-surface-alt/40 p-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <Camera size={14} className="text-accent" />
          <b>Material propio</b> <Ayuda termino="material_propio" />
          <span className="text-text-muted">Suelta tus fotos y videos en la carpeta <b>«Material 321»</b> de Google Drive (app de Drive del iPhone → Material 321 → +). Tu PC la revisa cada hora.</span>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-text-muted">
          <span>Última revisión: <b className="text-text">{hace(estado?.ultima_corrida)}</b></span>
          <span>Listos: <b className="text-text">{estado?.listos ?? '—'}</b></span>
          <span>Con tu voz: <b className="text-text">{estado?.con_voz ?? '—'}</b></span>
          <span>Esperan permiso: <b className="text-text">{estado?.bloqueados ?? '—'}</b> <Ayuda termino="privacidad_material" /></span>
          <span>Descartados: <b className="text-text">{estado?.descartados ?? '—'}</b></span>
          <span className="ml-auto inline-flex items-center gap-1">
            <input ref={archivoRef} type="file" multiple className="hidden" accept="image/*,video/*,.heic,.heif,.mov" onChange={(e) => subir(e.target.files)} />
            <button type="button" disabled={!!subiendo} onClick={() => archivoRef.current?.click()} className="inline-flex items-center gap-1 rounded-lg border border-border bg-white px-3 py-1.5 text-xs text-text">
              {subiendo ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />} {subiendo || 'Subir desde aquí (sin tope de peso)'}
            </button>
            <Ayuda termino="subida_por_partes" />
          </span>
        </div>
        {!!estado?.errores?.length && <p className="text-[11px] text-red-700">No se pudieron procesar: {estado.errores.slice(0, 3).join(' · ')}</p>}
      </div>

      <Lecturas items={lecturasMaterial(hechos, estado)} className="rounded-lg border border-border bg-white" />

      {grabar.length > 0 && (
        <details className="rounded-lg border border-border bg-white p-3" open>
          <summary className="cursor-pointer text-xs font-semibold">Qué grabar esta semana · {grabar.length} <Ayuda termino="que_grabar" /></summary>
          <ol className="mt-2 grid gap-2">
            {grabar.map((g) => (
              <li key={g.patron} className="grid gap-0.5 rounded-md border border-border p-2 text-xs">
                <span className="flex flex-wrap items-center gap-2">
                  <b>{g.nombre}</b>
                  <span className="rounded-full bg-surface-alt px-2 py-0.5 text-[10px]">{MARCAS.find(([k]) => k === g.marca)?.[1]}</span>
                  <span className="text-[10px] text-text-muted">{g.fuerza ? `sus virales: ${String(g.fuerza).replace('.', ',')} veces los seguidores` : 'sin virales medidos todavía'} · tienes {g.disponibles}, faltan {g.faltan}</span>
                </span>
                <span>{g.toma}</span>
              </li>
            ))}
          </ol>
        </details>
      )}

      <div className="flex flex-wrap items-center gap-1">
        {FILTROS.map(([id, t]) => <button key={id} type="button" onClick={() => setFiltro(id)} className={`rounded-full border px-2.5 py-1 text-xs ${filtro === id ? 'border-accent text-accent' : 'border-border text-text-muted'}`}>{t} · {cuenta(id)}</button>)}
        <span className="mx-1 h-4 w-px bg-border" />
        <button type="button" onClick={() => setMarca('')} className={`rounded-full border px-2.5 py-1 text-xs ${!marca ? 'border-accent text-accent' : 'border-border text-text-muted'}`}>Todas</button>
        {MARCAS.map(([k, t]) => <button key={k} type="button" onClick={() => setMarca(k)} className={`rounded-full border px-2.5 py-1 text-xs ${marca === k ? 'border-accent text-accent' : 'border-border text-text-muted'}`}>{t}</button>)}
      </div>

      {cargando ? <p className="p-6 text-center text-xs text-text-muted"><Loader2 size={14} className="inline animate-spin" /> Cargando…</p>
        : !visibles.length ? <p className="rounded-lg border border-dashed border-border p-6 text-center text-xs text-text-muted">{items.length ? 'Nada en este filtro.' : 'Aún no hay material. Suelta tus fotos y videos en «Material 321» de tu Drive.'}</p>
          : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {visibles.slice(0, 120).map((it) => {
                const c = it.contenido
                const enCola = !['listo', 'descartado'].includes(c.estado || '')
                const bloqueado = !!c.privacidad?.bloqueado && !c.privacidad?.autorizado
                return (
                  <div key={it.id} className={`flex flex-col overflow-hidden rounded-lg border bg-white ${adjunto(it.id) ? 'border-accent ring-2 ring-accent/30' : 'border-border'}`}>
                    <div className="relative aspect-[4/5] bg-black">
                      {c.clase === 'video' && c.url ? <video src={c.url} poster={it.preview_url || undefined} muted playsInline controls preload="none" className="h-full w-full object-cover" />
                        : it.preview_url ? <img src={it.preview_url} alt={it.nombre} loading="lazy" className="h-full w-full object-cover" />
                          : <div className="flex h-full items-center justify-center p-2 text-center text-[10px] text-white/70">{enCola ? (c.estado === 'error' ? `Error: ${c.error}` : 'En cola de tu PC') : it.nombre}</div>}
                      {c.puntaje != null && <span className="absolute left-1 top-1 rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold text-white">{c.puntaje}</span>}
                      {c.tiene_voz && <span className="absolute right-1 top-1 rounded-md bg-black/70 p-1 text-white"><Mic size={11} /></span>}
                    </div>
                    <div className="grid gap-1 p-2 text-[10px]">
                      <p className="text-[11px] font-medium leading-tight">{ESCENAS[c.escena || ''] || (enCola ? c.nombre_original : 'Sin clasificar')}{c.duracion_s ? ` · ${String(c.duracion_s).replace('.', ',')} s` : ''}</p>
                      {it.descripcion && <p className="line-clamp-2 leading-snug text-text-muted">{it.descripcion}</p>}
                      {c.puntaje_detalle && <p className="leading-snug text-text-muted">Patrón: {c.puntaje_detalle.nombre} ({c.puntaje_detalle.ejemplos.join(', ')}) <Ayuda termino="puntaje_viral" /></p>}
                      {c.tiene_voz && c.transcripcion && <p className="line-clamp-2 italic leading-snug">«{c.transcripcion}»</p>}
                      {c.estado === 'descartado' && <p className="text-red-700">Descartado: {c.motivo_descarte}</p>}
                      {c.privacidad?.requiere && <p className={bloqueado ? 'text-amber-700' : 'text-text-muted'}><ShieldAlert size={10} className="inline" /> {c.privacidad.motivo}{c.privacidad.difuminado ? ` · ${c.privacidad.difuminado} zona(s) difuminada(s)` : ''}{c.privacidad.autorizado ? ' · con tu permiso' : ''}</p>}
                      {!!c.usado_en?.length && <p className="text-text-muted">Usado en {c.usado_en.length} pieza(s): {[...new Set(c.usado_en.map((u) => MARCAS.find(([k]) => k === u.marca)?.[1] || u.marca))].join(', ')} <Ayuda termino="usado_en_material" /></p>}
                      {!enCola && <>
                        <div className="flex flex-wrap gap-1">
                          {MARCAS.map(([k, t]) => {
                            const on = (c.marcas || []).includes(k)
                            return <button key={k} type="button" title={on ? `Quitar de ${t}` : `Sirve para ${t}`} onClick={() => ajustar(it, { marcas: on ? (c.marcas || []).filter((m) => m !== k) : [...(c.marcas || []), k] })}
                              className={`rounded-full border px-1.5 py-0.5 ${on ? 'border-accent bg-accent/10 text-accent' : 'border-border text-text-muted'}`}>{t}</button>
                          })}
                        </div>
                        <select className="w-full rounded-md border border-border bg-white px-1 py-0.5 text-[10px]" title="De quién es la obra que se ve"
                          value={c.obra ? (OBRAS.some((o) => o.obra === c.obra) ? c.obra : c.propia ? 'propia' : '__otra') : ''}
                          onChange={(e) => ajustar(it, { obra: e.target.value || null })}>
                          <option value="">Sin obra (tú, tu oficina, un evento)</option>
                          <option value="propia">Obra de 321</option>
                          {c.obra && !c.propia && !OBRAS.some((o) => o.obra === c.obra) && <option value="__otra" disabled>Referente: {c.obra}</option>}
                          {OBRAS.map((o) => <option key={o.obra} value={o.obra}>{o.propia ? '' : 'Referente: '}{o.obra.slice(0, 50)}</option>)}
                        </select>
                        <div className="mt-0.5 flex flex-wrap gap-1">
                          {c.estado === 'listo' && !bloqueado && c.url && <button type="button" onClick={() => alternar(aAdjunto(it))} className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 ${adjunto(it.id) ? 'border-accent text-accent' : 'border-border'}`}><Paperclip size={10} /> {adjunto(it.id) ? 'Adjuntado' : 'Adjuntar'}</button>}
                          {bloqueado && <button type="button" onClick={() => confirm('¿Tienes el permiso de las personas que salen (o de sus padres, si son niños)?') && ajustar(it, { autorizar: true })} className="inline-flex items-center gap-1 rounded-md border border-amber-400 px-1.5 py-0.5 text-amber-800"><Check size={10} /> Tengo su permiso</button>}
                          {c.estado === 'listo' ? <button type="button" onClick={() => ajustar(it, { descartar: true })} className="rounded-md border border-border px-1.5 py-0.5 text-text-muted">Descartar</button>
                            : <button type="button" onClick={() => ajustar(it, { descartar: false })} className="rounded-md border border-border px-1.5 py-0.5">Recuperar</button>}
                        </div>
                      </>}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
    </div>
  )
}
