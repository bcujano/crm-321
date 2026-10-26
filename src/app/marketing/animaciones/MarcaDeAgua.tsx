'use client'

// Marca de agua móvil de los reels (Byron, 2026-10-26: «que se vaya moviendo aleatoriamente cada cierto tiempo, así evitamos que se tape
// y lo reutilicen»). Eliges la marca, si va el texto «@cuenta», el logo o los dos, y cada cuántos segundos salta. Las marcas viven en la
// Biblioteca → Marca (tipo «marca» con `contenido.cuenta` y `contenido.logo_url`); aquí mismo se crean y se les sube o cambia el logo.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Loader2, Plus, Upload } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { acaFetch } from '@/lib/academy/cliente'
import { supabase } from '@/lib/supabase'
import { toast } from '@/lib/toast'

export type ModoMarca = 'texto' | 'logo' | 'ambos' | 'ninguna'
export interface ConfigMarcaAgua { marca_id: string; modo: ModoMarca; cada: number }
interface Marca { id: string; nombre: string; favorito?: boolean; contenido?: { cuenta?: string; logo_url?: string } }

const campo = 'w-full rounded-lg border border-border bg-white px-2 py-1.5 text-xs'
const GUARDADA = 'reels.marca_agua'   // la última elección de quien crea el reel (comodidad del navegador)
const MODOS: [ModoMarca, string][] = [['texto', 'Texto «@cuenta»'], ['logo', 'Logo'], ['ambos', 'Logo + texto'], ['ninguna', 'Sin marca de agua']]

async function subirLogo(f: File): Promise<string> {
  if (!/^image\/(png|jpeg|webp)$/.test(f.type)) throw new Error('El logo debe ser PNG, JPG o WEBP (PNG con fondo transparente se ve mejor)')
  const firma = await acaFetch<{ path: string; token: string; bucket: string; url_publica: string }>('/api/marketing/estudio', { body: { accion: 'firmar', nombre: f.name, mime: f.type, bytes: f.size } })
  const { error } = await supabase.storage.from(firma.bucket).uploadToSignedUrl(firma.path, firma.token, f, { contentType: f.type })
  if (error) throw new Error(error.message)
  return firma.url_publica
}

export function MarcaDeAgua({ valor, cambiar }: { valor: ConfigMarcaAgua; cambiar: (v: ConfigMarcaAgua) => void }) {
  const [marcas, setMarcas] = useState<Marca[]>([])
  const [nueva, setNueva] = useState<{ abierta: boolean; nombre: string; cuenta: string; logo: File | null }>({ abierta: false, nombre: '', cuenta: '', logo: null })
  const [ocupado, setOcupado] = useState('')
  const cambiarLogoRef = useRef<HTMLInputElement>(null)

  const cargar = useCallback(async () => {
    try {
      const r = await acaFetch<{ items: (Marca & { tipo: string })[] }>('/api/marketing/estudio')
      const ms = r.items.filter((i) => i.tipo === 'marca' && (i.contenido?.cuenta || i.contenido?.logo_url))
      setMarcas(ms)
      return ms
    } catch (e) { toast.error((e as Error).message); return [] }
  }, [])

  useEffect(() => {
    cargar().then((ms) => {
      if (valor.marca_id && ms.some((m) => m.id === valor.marca_id)) return
      let previa: Partial<ConfigMarcaAgua> = {}
      try { previa = JSON.parse(localStorage.getItem(GUARDADA) || '{}') } catch { /* sin almacenamiento: va la favorita */ }
      const elegida = ms.find((m) => m.id === previa.marca_id) || ms.find((m) => m.favorito) || ms[0]
      if (elegida) cambiar({ marca_id: elegida.id, modo: (previa.modo as ModoMarca) || 'texto', cada: [5, 8, 10].includes(Number(previa.cada)) ? Number(previa.cada) : 5 })
      else cambiar({ ...valor, modo: 'ninguna' })
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cargar])

  const poner = (v: ConfigMarcaAgua) => {
    cambiar(v)
    try { localStorage.setItem(GUARDADA, JSON.stringify(v)) } catch { /* comodidad: si no se puede guardar, no pasa nada */ }
  }
  const marca = marcas.find((m) => m.id === valor.marca_id)

  async function crearMarca() {
    const cuenta = nueva.cuenta.trim()
    if (!nueva.nombre.trim()) return toast.error('Ponle el nombre de la marca')
    if (!cuenta && !nueva.logo) return toast.error('Pon la cuenta (@usuario) o sube el logo')
    setOcupado('nueva')
    try {
      const logo_url = nueva.logo ? await subirLogo(nueva.logo) : undefined
      const r = await acaFetch<{ item: Marca }>('/api/marketing/estudio', { body: { accion: 'guardar', tipo: 'marca', nombre: nueva.nombre.trim(), tags: ['marca-agua'],
        contenido: { cuenta: cuenta ? (cuenta.startsWith('@') ? cuenta : `@${cuenta}`) : undefined, logo_url }, preview_url: logo_url } })
      setNueva({ abierta: false, nombre: '', cuenta: '', logo: null })
      await cargar()
      poner({ ...valor, marca_id: r.item.id, modo: logo_url && cuenta ? 'ambos' : logo_url ? 'logo' : 'texto' })
      toast.success('Marca guardada en la Biblioteca')
    } catch (e) { toast.error((e as Error).message) }
    setOcupado('')
  }

  async function cambiarLogo(f: File | undefined) {
    if (!f || !marca) return
    setOcupado('logo')
    try {
      const logo_url = await subirLogo(f)
      await acaFetch('/api/marketing/estudio', { body: { accion: 'guardar', id: marca.id, tipo: 'marca', nombre: marca.nombre, favorito: marca.favorito, tags: ['marca-agua'],
        contenido: { ...(marca.contenido || {}), logo_url }, preview_url: logo_url } })
      await cargar()
      toast.success(`Logo de «${marca.nombre}» actualizado`)
    } catch (e) { toast.error((e as Error).message) }
    setOcupado('')
    if (cambiarLogoRef.current) cambiarLogoRef.current.value = ''
  }

  const sinLogo = !!marca && !marca.contenido?.logo_url && (valor.modo === 'logo' || valor.modo === 'ambos')
  return (
    <div className="grid min-w-0 gap-2 rounded-lg border border-border bg-surface-alt/40 p-2 sm:col-span-2">
      <p className="text-xs font-medium text-text-muted">Marca de agua <Ayuda termino="marca_agua_reel" /></p>
      <div className="grid gap-2 sm:grid-cols-[1.2fr_1.6fr_0.8fr]">
        <select className={campo} value={valor.marca_id} disabled={valor.modo === 'ninguna'} onChange={(e) => poner({ ...valor, marca_id: e.target.value })}>
          {!marcas.length && <option value="">Aún no hay marcas: crea una</option>}
          {marcas.map((m) => <option key={m.id} value={m.id}>{m.nombre}{m.contenido?.cuenta ? ` · ${m.contenido.cuenta}` : ''}{m.contenido?.logo_url ? ' · con logo' : ''}</option>)}
        </select>
        <div className="flex flex-wrap gap-1">
          {MODOS.map(([id, t]) => (
            <button key={id} type="button" disabled={id !== 'ninguna' && !marcas.length} onClick={() => poner({ ...valor, modo: id })}
              className={`rounded-full border px-2 py-1 text-[11px] disabled:opacity-40 ${valor.modo === id ? 'border-accent text-accent' : 'border-border text-text-muted'}`}>{t}</button>
          ))}
        </div>
        <select className={campo} value={valor.cada} disabled={valor.modo === 'ninguna'} onChange={(e) => poner({ ...valor, cada: Number(e.target.value) })}>
          {[5, 8, 10].map((s) => <option key={s} value={s}>Cambia de lugar cada {s} s</option>)}
        </select>
      </div>
      {marca && valor.modo !== 'ninguna' && (
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-text-muted">
          {marca.contenido?.logo_url && <img src={marca.contenido.logo_url} alt={`Logo de ${marca.nombre}`} className="h-7 w-auto rounded bg-neutral-800 p-0.5" />}
          <span>Pequeña y semitransparente, en los bordes; cambia de lugar al azar con un fundido suave.</span>
          <input ref={cambiarLogoRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => cambiarLogo(e.target.files?.[0])} />
          <button type="button" disabled={!!ocupado} onClick={() => cambiarLogoRef.current?.click()} className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-0.5 hover:border-accent">
            {ocupado === 'logo' ? <Loader2 size={11} className="animate-spin" /> : <Upload size={11} />} {marca.contenido?.logo_url ? 'Cambiar logo' : 'Subir logo'}</button>
        </div>
      )}
      {sinLogo && <p className="text-[11px] text-amber-700">Esta marca aún no tiene logo: el reel sale con el texto hasta que subas uno.</p>}
      {!nueva.abierta ? (
        <button type="button" onClick={() => setNueva({ ...nueva, abierta: true })} className="inline-flex w-fit items-center gap-1 text-[11px] text-accent hover:underline"><Plus size={11} /> Nueva marca</button>
      ) : (
        <div className="grid gap-2 rounded-lg border border-border bg-white p-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
          <input className={campo} placeholder="Nombre de la marca" value={nueva.nombre} onChange={(e) => setNueva({ ...nueva, nombre: e.target.value })} />
          <input className={campo} placeholder="@cuenta (lo que dice el texto)" value={nueva.cuenta} onChange={(e) => setNueva({ ...nueva, cuenta: e.target.value })} />
          <label className="flex cursor-pointer items-center gap-1 truncate rounded-lg border border-dashed border-border px-2 py-1.5 text-[11px] text-text-muted">
            <Upload size={11} /> {nueva.logo ? nueva.logo.name : 'Logo (PNG transparente)'}
            <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => setNueva({ ...nueva, logo: e.target.files?.[0] || null })} />
          </label>
          <div className="flex gap-1">
            <button type="button" disabled={!!ocupado} onClick={crearMarca} className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs text-white">{ocupado === 'nueva' && <Loader2 size={12} className="animate-spin" />} Guardar</button>
            <button type="button" onClick={() => setNueva({ abierta: false, nombre: '', cuenta: '', logo: null })} className="rounded-lg border border-border px-2 py-1.5 text-xs">Cancelar</button>
          </div>
        </div>
      )}
    </div>
  )
}
