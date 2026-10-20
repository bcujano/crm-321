'use client'

// Seguimientos → Recursos de los botones. Para cada plantilla con botones, el audio, video, PDF, imagen o texto que el sistema envía solo
// cuando la persona toca un botón (WhatsApp no deja poner audio dentro de una plantilla: se manda justo después del toque, ya con la ventana de 24 h abierta).
import { useCallback, useEffect, useState } from 'react'
import { Loader2, Mic, Send, Square, Trash2, Upload, X } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import ListaPro from '@/components/ListaPro'
import { getAuthHeaders } from '@/lib/auth-context'
import { acaFetch } from '@/lib/academy/cliente'
import { toast } from '@/lib/toast'
import { aOggOpus, puedeConvertirAudio } from '@/lib/audio-ogg'

interface Plantilla { nombre: string; etapa: string; encabezado: string; cuerpo: string; ejemplo: [string, string]; pie: string; botones: string[] }
interface Recurso { plantilla: string; tipo: string; titulo: string | null; url: string | null; texto: string | null }
const TIPOS = [['audio', 'Audio'], ['video', 'Video'], ['documento', 'PDF o documento'], ['imagen', 'Imagen'], ['texto', 'Solo texto']]
const ETAPAS: Record<string, string> = { reactivacion: 'Reactivación', post_contacto: 'Post contacto', post_cotizacion: 'Post cotización', post_videollamada: 'Post videollamada', post_nuevo: 'Lead nuevo', post_calificado: 'Calificado', post_negociacion: 'Negociación', nutricion: 'Nutrición', general: 'General' }
const campo = 'w-full rounded-lg border border-border px-3 py-2 text-sm bg-white'

export default function RecursosBotones({ esAdmin }: { esAdmin: boolean }) {
  const [plantillas, setPlantillas] = useState<Plantilla[]>([])
  const [recursos, setRecursos] = useState<Record<string, Recurso>>({})
  const [sinTabla, setSinTabla] = useState(false)
  const [abierta, setAbierta] = useState<string | null>(null)
  const [f, setF] = useState({ tipo: 'audio', titulo: '', texto: '' })
  const [archivo, setArchivo] = useState<File | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [grabando, setGrabando] = useState<MediaRecorder | null>(null)
  const [segundos, setSegundos] = useState(0)

  const cargar = useCallback(async () => {
    try { const d = await acaFetch<{ sin_tabla: boolean; recursos: Recurso[]; plantillas: Plantilla[] }>('/api/follow-ups/recursos'); setPlantillas(d.plantillas); setSinTabla(d.sin_tabla); setRecursos(Object.fromEntries(d.recursos.map((r) => [r.plantilla, r]))) } catch (e) { toast.error((e as Error).message) }
  }, [])
  useEffect(() => { cargar() }, [cargar])

  async function grabar() {
    try {
      const flujo = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
      const rec = new MediaRecorder(flujo), trozos: Blob[] = []
      rec.ondataavailable = (e) => e.data.size && trozos.push(e.data)
      rec.onstop = () => { flujo.getTracks().forEach((t) => t.stop()); setArchivo(new File([new Blob(trozos, { type: rec.mimeType })], 'nota-de-voz.webm', { type: rec.mimeType })); setGrabando(null) }
      rec.start(); setGrabando(rec); setSegundos(0)
      const t = setInterval(() => setSegundos((s) => { if (s >= 119) { rec.state === 'recording' && rec.stop(); clearInterval(t) } return s + 1 }), 1000)
      rec.addEventListener('stop', () => clearInterval(t))
    } catch { toast.error('No se pudo usar el micrófono. Revisa el permiso del navegador.') }
  }
  async function probar(plantilla: string) {
    setOcupado(true)
    try {
      const fd = new FormData(); fd.append('plantilla', plantilla); fd.append('accion', 'probar')
      const res = await fetch('/api/follow-ups/recursos', { method: 'POST', headers: await getAuthHeaders(), body: fd }); const j = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(j.error || `Error ${res.status}`)
      toast.success('Te lo mandé a tu WhatsApp: revisa cómo se ve en el chat')
    } catch (e) { toast.error((e as Error).message) } finally { setOcupado(false) }
  }

  async function enviar(plantilla: string, accion?: 'quitar') {
    setOcupado(true)
    try {
      const fd = new FormData(); fd.append('plantilla', plantilla)
      if (accion) fd.append('accion', accion)
      else { fd.append('tipo', f.tipo); fd.append('titulo', f.titulo); fd.append('texto', f.texto)
        let subir = archivo
        // Un audio se guarda siempre como OGG/Opus para que WhatsApp lo muestre como NOTA DE VOZ.
        if (subir && f.tipo === 'audio' && !/\.ogg$/i.test(subir.name)) { const o = await aOggOpus(subir); subir = new File([o], 'nota-de-voz.ogg', { type: 'audio/ogg' }) }
        if (subir) fd.append('archivo', subir); if (recursos[plantilla]?.url) fd.append('url_actual', recursos[plantilla].url!) }
      const res = await fetch('/api/follow-ups/recursos', { method: 'POST', headers: await getAuthHeaders(), body: fd })
      const j = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(j.error || `Error ${res.status}`)
      toast.success(accion ? 'Recurso quitado' : 'Recurso guardado'); setAbierta(null); setArchivo(null); cargar()
    } catch (e) { toast.error((e as Error).message) } finally { setOcupado(false) }
  }

  return (
    <div className="grid gap-3">
      <div className="rounded-xl border border-border bg-white p-4 text-xs text-text-muted">
        <b className="text-text inline-flex items-center gap-1">¿Para qué sirve? <Ayuda termino="recursos_botones" /></b>
        <p className="mt-1">WhatsApp no deja poner audio dentro de una plantilla. Por eso las plantillas llevan un botón: cuando la persona lo toca se abre la ventana de 24 horas y el sistema le manda solo el recurso que guardes aquí (un audio tuyo, un video, un PDF, una imagen o un texto). Una plantilla sin recurso no responde nada y la conversación sigue contigo.</p>
        {sinTabla && <p className="mt-2 text-amber-700">Falta activar una tabla (migración 055).</p>}
        {!esAdmin && <p className="mt-2">Solo un administrador puede cambiarlos.</p>}
      </div>
      <ListaPro<Plantilla>
        id="seguimiento-recursos" items={plantillas} clave={(p) => p.nombre} nombrePlural="plantillas con botones" placeholderBuscar="Buscar plantilla o botón…"
        buscar={(p) => `${p.nombre} ${p.encabezado} ${p.botones.join(' ')}`}
        filtros={[{ id: 'etapa', titulo: 'Etapa', botones: true, valor: (p) => p.etapa, etiqueta: (v) => ETAPAS[v] || v }, { id: 'tiene', titulo: 'Recurso', valor: (p) => (recursos[p.nombre] ? 'si' : 'no'), etiqueta: (v) => (v === 'si' ? 'Con recurso' : 'Sin recurso') }]}
        columnas={[
          { id: 'p', titulo: 'Plantilla', render: (p) => <div><p className="font-medium">{p.encabezado}</p><p className="text-[11px] text-text-muted">{p.nombre}</p></div>, orden: (p) => p.nombre },
          { id: 'b', titulo: 'Botones', render: (p) => <span className="text-xs text-text-muted">{p.botones.join(' · ')}</span> },
          { id: 'r', titulo: 'Recurso', render: (p) => { const r = recursos[p.nombre]; return r ? <span className="inline-flex items-center gap-1 text-xs text-emerald-700"><Mic size={13} /> {TIPOS.find((t) => t[0] === r.tipo)?.[1]}{r.titulo ? ` · ${r.titulo}` : ''}</span> : <span className="text-xs text-text-muted">—</span> }, orden: (p) => (recursos[p.nombre] ? 1 : 0) },
        ]}
        acciones={esAdmin ? (p) => <button onClick={() => { const r = recursos[p.nombre]; setF({ tipo: r?.tipo || 'audio', titulo: r?.titulo || '', texto: r?.texto || '' }); setArchivo(null); setAbierta(abierta === p.nombre ? null : p.nombre) }} className="text-xs text-accent underline">{recursos[p.nombre] ? 'Cambiar' : 'Agregar'}</button> : undefined}
      />
      {abierta && (() => {
        const pl = plantillas.find((x) => x.nombre === abierta)
        return (
          <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={() => setAbierta(null)}>
            <aside className="h-full w-full max-w-2xl overflow-y-auto bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-start justify-between gap-3">
                <div><p className="eyebrow">Recurso del botón</p><h2 className="text-lg font-semibold">{pl?.encabezado || abierta}</h2><p className="text-[11px] text-text-muted">{abierta}</p></div>
                <button onClick={() => setAbierta(null)} aria-label="Cerrar" className="text-text-muted hover:text-text"><X size={18} /></button>
              </div>

              {pl && (
                <div className="mt-4 rounded-xl p-4" style={{ background: '#e7ded4' }}>
                  <p className="mb-2 text-[11px] text-text-muted">Así le llega la plantilla (con «{pl.ejemplo[0]}» y «{pl.ejemplo[1]}» como ejemplo). Tu recurso se envía cuando toque un botón.</p>
                  <div className="max-w-[360px] rounded-lg rounded-tl-none bg-white p-3 text-sm shadow">
                    <p className="font-semibold">{pl.encabezado}</p>
                    <p className="mt-1 whitespace-pre-wrap">{pl.cuerpo.replace('{{1}}', pl.ejemplo[0]).replace('{{2}}', pl.ejemplo[1])}</p>
                    <p className="mt-2 text-[11px] text-text-muted">{pl.pie}</p>
                  </div>
                  <div className="mt-1 grid max-w-[360px] gap-1">{pl.botones.map((b) => <div key={b} className="rounded-lg bg-white py-2 text-center text-sm font-medium text-sky-700 shadow">{b}</div>)}</div>
                </div>
              )}

              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                <label className="block text-xs text-text-muted">Tipo<select className={campo} value={f.tipo} onChange={(e) => setF({ ...f, tipo: e.target.value })}>{TIPOS.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>
                <label className="block text-xs text-text-muted">Título (solo para ti)<input className={campo} value={f.titulo} onChange={(e) => setF({ ...f, titulo: e.target.value })} maxLength={120} /></label>
              </div>
              {f.tipo === 'audio' && (
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                  {grabando ? <button onClick={() => grabando.stop()} className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-white"><Square size={12} /> Detener ({segundos} s)</button>
                    : <button onClick={grabar} disabled={!puedeConvertirAudio()} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 hover:border-accent disabled:opacity-50"><Mic size={13} /> Grabar ahora</button>}
                  <span className="text-text-muted">{archivo ? `Listo: ${archivo.name}` : 'o sube un archivo de audio abajo'} · se convierte solo a nota de voz de WhatsApp</span>
                </div>
              )}
              {f.tipo !== 'texto' && <label className="mt-2 block text-xs text-text-muted">Archivo (máx. 16 MB){recursos[abierta]?.url && !archivo ? ' · ya hay uno guardado; sube otro solo si quieres reemplazarlo' : ''}
                <input type="file" accept={f.tipo === 'audio' ? 'audio/*' : f.tipo === 'video' ? 'video/mp4' : f.tipo === 'imagen' ? 'image/*' : '.pdf,.doc,.docx'} onChange={(e) => setArchivo(e.target.files?.[0] || null)} className="mt-1 block w-full text-sm" /></label>}
              <label className="mt-2 block text-xs text-text-muted">{f.tipo === 'texto' ? 'Mensaje' : 'Mensaje que acompaña (opcional)'}<textarea className={campo} rows={3} value={f.texto} onChange={(e) => setF({ ...f, texto: e.target.value })} maxLength={900} /></label>
              <div className="mt-3 flex flex-wrap gap-2">
                <button onClick={() => enviar(abierta)} disabled={ocupado} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-50">{ocupado ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />} Guardar</button>
                {recursos[abierta] && <button onClick={() => probar(abierta)} disabled={ocupado} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm"><Send size={14} /> Enviarme una prueba</button>}
                {recursos[abierta] && <button onClick={() => enviar(abierta, 'quitar')} disabled={ocupado} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm text-red-600"><Trash2 size={14} /> Quitar</button>}
                <button onClick={() => setAbierta(null)} className="text-sm text-text-muted">Cancelar</button>
              </div>
            </aside>
          </div>
        )
      })()}
    </div>
  )
}
