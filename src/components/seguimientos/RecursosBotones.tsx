'use client'

// Seguimientos → Recursos de los botones. Cada botón de una plantilla tiene SUS recursos (uno o varios, en orden): audio, fotos, video, PDF o texto.
// Al tocar el botón se envían solos, en nativo por WhatsApp; después sigue el agente con todo el contexto. WhatsApp no deja poner audio dentro de una
// plantilla: se manda justo después del toque, con la ventana de 24 h ya abierta.
import { useCallback, useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, Loader2, Mic, Pencil, Plus, Send, Square, Trash2, Upload, X } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import ListaPro from '@/components/ListaPro'
import { getAuthHeaders } from '@/lib/auth-context'
import { acaFetch } from '@/lib/academy/cliente'
import { aOggOpus, puedeConvertirAudio } from '@/lib/audio-ogg'
import { sugerenciaBoton } from '@/lib/sugerencias-recursos'
import { toast } from '@/lib/toast'

interface Plantilla { nombre: string; etapa: string; encabezado: string; cuerpo: string; ejemplo: [string, string]; pie: string; botones: string[]; objetivo: string; principio: string }
interface Recurso { id: string; plantilla: string; boton: string | null; orden: number; tipo: string; titulo: string | null; url: string | null; texto: string | null; descripcion: string | null }
const TIPOS = [['audio', 'Nota de voz'], ['imagen', 'Foto'], ['video', 'Video'], ['documento', 'PDF o documento'], ['texto', 'Texto']]
const ETAPAS: Record<string, string> = { reactivacion: 'Reactivación', post_contacto: 'Post contacto', post_cotizacion: 'Post cotización', post_videollamada: 'Post videollamada', post_nuevo: 'Lead nuevo', post_calificado: 'Calificado', post_negociacion: 'Negociación', nutricion: 'Nutrición', general: 'General' }
const campo = 'w-full rounded-lg border border-border px-3 py-2 text-sm bg-white'
const nombreTipo = (t: string) => TIPOS.find((x) => x[0] === t)?.[1] || t

export default function RecursosBotones({ esAdmin }: { esAdmin: boolean }) {
  const [plantillas, setPlantillas] = useState<Plantilla[]>([])
  const [recursos, setRecursos] = useState<Recurso[]>([])
  const [sinTabla, setSinTabla] = useState(false)
  const [abierta, setAbierta] = useState<string | null>(null)
  const [edit, setEdit] = useState<{ boton: string; id?: string } | null>(null)
  const [f, setF] = useState({ tipo: 'audio', titulo: '', texto: '', descripcion: '', url: '' })
  const [archivo, setArchivo] = useState<File | null>(null)
  const [ocupado, setOcupado] = useState('')
  const [grabando, setGrabando] = useState<MediaRecorder | null>(null)
  const [segundos, setSegundos] = useState(0)

  const cargar = useCallback(async () => {
    try { const d = await acaFetch<{ sin_tabla: boolean; recursos: Recurso[]; plantillas: Plantilla[] }>('/api/follow-ups/recursos'); setPlantillas(d.plantillas); setSinTabla(d.sin_tabla); setRecursos(d.recursos) } catch (e) { toast.error((e as Error).message) }
  }, [])
  useEffect(() => { cargar() }, [cargar])

  const deBoton = (pl: string, b: string) => recursos.filter((r) => r.plantilla === pl && (r.boton || '') === b).sort((x, y) => x.orden - y.orden)
  const total = (pl: string) => recursos.filter((r) => r.plantilla === pl).length

  async function llamar(cuerpo: Record<string, string | Blob | undefined>, ok?: string) {
    const fd = new FormData(); for (const [k, v] of Object.entries(cuerpo)) if (v !== undefined) fd.append(k, v as string | Blob)
    const res = await fetch('/api/follow-ups/recursos', { method: 'POST', headers: await getAuthHeaders(), body: fd })
    const j = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(j.error || `Error ${res.status}`)
    if (ok) toast.success(ok)
    return j
  }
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
  function abrirForm(pl: Plantilla, boton: string, r?: Recurso) {
    const s = sugerenciaBoton(boton, pl.objetivo)
    setEdit({ boton, id: r?.id }); setArchivo(null)
    setF(r ? { tipo: r.tipo, titulo: r.titulo || '', texto: r.texto || '', descripcion: r.descripcion || '', url: r.url || '' } : { tipo: s.tipo === 'texto' ? 'texto' : s.tipo === 'documento' ? 'documento' : s.tipo === 'imagen' ? 'imagen' : 'audio', titulo: '', texto: '', descripcion: '', url: '' })
  }
  async function guardar(pl: Plantilla) {
    if (!edit) return
    setOcupado('guardar')
    try {
      let subir = archivo
      // Un audio se guarda siempre como OGG/Opus para que WhatsApp lo muestre como NOTA DE VOZ.
      if (subir && f.tipo === 'audio' && !/\.ogg$/i.test(subir.name)) { const o = await aOggOpus(subir); subir = new File([o], 'nota-de-voz.ogg', { type: 'audio/ogg' }) }
      await llamar({ accion: 'guardar', plantilla: pl.nombre, boton: edit.boton, id: edit.id, tipo: f.tipo, titulo: f.titulo, texto: f.texto, descripcion: f.descripcion, url_actual: f.url || undefined, archivo: subir || undefined }, 'Recurso guardado')
      setEdit(null); setArchivo(null); cargar()
    } catch (e) { toast.error((e as Error).message) } finally { setOcupado('') }
  }
  const accion = async (k: string, cuerpo: Record<string, string>, ok?: string) => { setOcupado(k); try { await llamar(cuerpo, ok); cargar() } catch (e) { toast.error((e as Error).message) } finally { setOcupado('') } }

  const pl = plantillas.find((x) => x.nombre === abierta)

  return (
    <div className="grid gap-3">
      <div className="rounded-xl border border-border bg-white p-4 text-xs text-text-muted">
        <b className="text-text inline-flex items-center gap-1">¿Cuándo actúa el recurso y cuándo el agente? <Ayuda termino="recursos_botones" /></b>
        <ul className="mt-1 list-disc space-y-0.5 pl-4">
          <li><b className="text-text">Toca un botón</b> → se le envían al instante los recursos de ESE botón, en el orden que pongas (por ejemplo, dos fotos y un video, o un audio y una foto).</li>
          <li><b className="text-text">Escribe o habla él</b> (cualquier mensaje que no sea un botón) → atiende el agente o una persona. Los seguimientos automáticos se pausan 3 días para no interrumpir.</li>
          <li>Después de los recursos <b className="text-text">continúa el agente</b>: ve toda la conversación, la plantilla recibida, el botón tocado y qué dice cada recurso (lo que escribas en «Qué dice o muestra»). Nada queda sin registrar.</li>
          <li>«Ahora no» pausa 45 días y «Ya no me interesa» da de baja, solos; a esos botones solo ponles un texto amable.</li>
        </ul>
        {sinTabla && <p className="mt-2 text-amber-700">Falta activar una tabla (migración 056).</p>}
        {!esAdmin && <p className="mt-2">Solo un administrador puede cambiarlos.</p>}
      </div>
      <ListaPro<Plantilla>
        id="seguimiento-recursos" items={plantillas} clave={(p) => p.nombre} nombrePlural="plantillas con botones" placeholderBuscar="Buscar plantilla o botón…"
        buscar={(p) => `${p.nombre} ${p.encabezado} ${p.botones.join(' ')}`}
        alAbrir={(p) => { setAbierta(p.nombre); setEdit(null) }}
        filtros={[{ id: 'etapa', titulo: 'Etapa', botones: true, valor: (p) => p.etapa, etiqueta: (v) => ETAPAS[v] || v }, { id: 'tiene', titulo: 'Recursos', valor: (p) => (total(p.nombre) ? 'si' : 'no'), etiqueta: (v) => (v === 'si' ? 'Con recursos' : 'Sin recursos') }]}
        columnas={[
          { id: 'p', titulo: 'Plantilla', render: (p) => <div><p className="font-medium">{p.encabezado}</p><p className="text-[11px] text-text-muted">{p.nombre}</p></div>, orden: (p) => p.nombre },
          { id: 'b', titulo: 'Botones (con recursos)', render: (p) => <span className="text-xs text-text-muted">{p.botones.map((b) => `${b}${deBoton(p.nombre, b).length ? ` (${deBoton(p.nombre, b).length})` : ''}`).join(' · ')}</span> },
          { id: 'r', titulo: 'Recursos', alinear: 'der', render: (p) => <span className={`text-xs ${total(p.nombre) ? 'text-emerald-700' : 'text-text-muted'}`}>{total(p.nombre) || '—'}</span>, orden: (p) => total(p.nombre) },
        ]}
        acciones={(p) => <button onClick={() => { setAbierta(p.nombre); setEdit(null) }} className="text-xs text-accent underline">{esAdmin ? 'Editar' : 'Ver'}</button>}
      />

      {pl && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={() => setAbierta(null)}>
          <aside className="h-full w-full max-w-2xl overflow-y-auto bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <div><p className="eyebrow">Recursos por botón</p><h2 className="text-lg font-semibold">{pl.encabezado}</h2><p className="text-[11px] text-text-muted">{pl.nombre} · {ETAPAS[pl.etapa] || pl.etapa}</p></div>
              <button onClick={() => setAbierta(null)} aria-label="Cerrar" className="text-text-muted hover:text-text"><X size={18} /></button>
            </div>

            <div className="mt-4 rounded-xl p-4" style={{ background: '#e7ded4' }}>
              <p className="mb-2 text-[11px] text-text-muted">Así le llega la plantilla (con «{pl.ejemplo[0]}» y «{pl.ejemplo[1]}» de ejemplo).</p>
              <div className="max-w-[360px] rounded-lg rounded-tl-none bg-white p-3 text-sm shadow">
                <p className="font-semibold">{pl.encabezado}</p>
                <p className="mt-1 whitespace-pre-wrap">{pl.cuerpo.replace('{{1}}', pl.ejemplo[0]).replace('{{2}}', pl.ejemplo[1])}</p>
                <p className="mt-2 text-[11px] text-text-muted">{pl.pie}</p>
              </div>
              <div className="mt-1 grid max-w-[360px] gap-1">{pl.botones.map((b) => <div key={b} className="rounded-lg bg-white py-2 text-center text-sm font-medium text-sky-700 shadow">{b}{deBoton(pl.nombre, b).length ? <span className="ml-1 text-[11px] text-emerald-700">· {deBoton(pl.nombre, b).length}</span> : null}</div>)}</div>
            </div>
            <p className="mt-2 text-[11px] text-text-muted"><b>Para qué es:</b> {pl.objetivo}</p>

            <div className="mt-4 grid gap-4">
              {(deBoton(pl.nombre, '').length ? [...pl.botones, ''] : pl.botones).map((b) => {
                const lista = deBoton(pl.nombre, b), s = b ? sugerenciaBoton(b, pl.objetivo) : { tipo: 'audio' as const, que: 'Estos recursos son de antes y se envían cuando toquen un botón que no tenga recursos propios. Cámbialos a un botón concreto editando y borrando aquí y agregándolos arriba.' }
                return (
                  <section key={b} className="rounded-xl border border-border p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold">{b ? `Si toca «${b}»` : 'Generales (cualquier botón sin recursos propios)'}</p>
                      <div className="flex gap-2">
                        {esAdmin && !!lista.length && <button disabled={!!ocupado} onClick={() => accion('p' + b, { accion: 'probar', plantilla: pl.nombre, boton: b }, 'Enviado a WhatsApp. Si no te llega en un minuto: escribe cualquier cosa al número del negocio desde tu WhatsApp y vuelve a probar (WhatsApp solo permite mensajes libres dentro de las 24 h siguientes a tu último mensaje).')} className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs hover:border-accent">{ocupado === 'p' + b ? <Loader2 size={12} className="animate-spin" /> : <Send size={12} />} Enviarme una prueba</button>}
                        {esAdmin && !!b && <button onClick={() => abrirForm(pl, b)} className="inline-flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1 text-xs font-medium text-white"><Plus size={12} /> Agregar recurso</button>}
                      </div>
                    </div>
                    <p className="mt-1 text-[11px] text-text-muted"><b className="text-text">Qué poner:</b> {s.que}{s.auto ? <> <b className="text-text">Solo:</b> {s.auto}</> : null}</p>

                    {!lista.length && <p className="mt-2 rounded-lg bg-surface/60 px-3 py-2 text-xs text-text-muted">Sin recursos: al tocarlo no se envía nada y la conversación sigue con el agente o una persona.</p>}
                    <ol className="mt-2 grid gap-1.5">
                      {lista.map((r, i) => (
                        <li key={r.id} className="flex items-start gap-2 rounded-lg border border-border bg-white px-3 py-2 text-xs">
                          <span className="mt-0.5 w-4 shrink-0 text-text-muted">{i + 1}.</span>
                          <div className="min-w-0 flex-1">
                            <p className="font-medium">{nombreTipo(r.tipo)}{r.titulo ? ` · ${r.titulo}` : ''}</p>
                            {r.descripcion && !(r.texto || '').startsWith(r.descripcion.slice(0, 120)) && <p className="text-text-muted">Qué dice o muestra: {r.descripcion}</p>}
                            {r.texto && <p className="whitespace-pre-wrap text-text-muted">{r.texto}</p>}
                            {r.url && r.tipo === 'audio' && <audio controls src={r.url} className="mt-1 h-8 w-full max-w-xs" />}
                            {r.url && r.tipo === 'imagen' && /* eslint-disable-next-line @next/next/no-img-element */ <img src={r.url} alt="" className="mt-1 h-16 rounded" />}
                          </div>
                          {esAdmin && <div className="flex shrink-0 items-center gap-1 text-text-muted">
                            <button disabled={i === 0 || !!ocupado} onClick={() => accion('m' + r.id, { accion: 'mover', id: r.id, direccion: 'arriba', plantilla: pl.nombre })} title="Subir" className="hover:text-text disabled:opacity-30"><ArrowUp size={14} /></button>
                            <button disabled={i === lista.length - 1 || !!ocupado} onClick={() => accion('m' + r.id, { accion: 'mover', id: r.id, direccion: 'abajo', plantilla: pl.nombre })} title="Bajar" className="hover:text-text disabled:opacity-30"><ArrowDown size={14} /></button>
                            <button onClick={() => abrirForm(pl, b, r)} title="Editar" className="hover:text-text"><Pencil size={14} /></button>
                            <button onClick={() => { if (confirm('¿Quitar este recurso?')) accion('d' + r.id, { accion: 'borrar', id: r.id, plantilla: pl.nombre }, 'Quitado') }} title="Quitar" className="hover:text-red-600"><Trash2 size={14} /></button>
                          </div>}
                        </li>
                      ))}
                    </ol>

                    {edit?.boton === b && (
                      <div className="mt-3 rounded-xl border border-accent/40 bg-surface/40 p-3">
                        <p className="mb-2 text-xs font-semibold">{edit.id ? 'Editar recurso' : 'Nuevo recurso'} · «{b}»</p>
                        <div className="grid gap-2 sm:grid-cols-2">
                          <label className="block text-xs text-text-muted">Tipo<select className={campo} value={f.tipo} onChange={(e) => setF({ ...f, tipo: e.target.value })}>{TIPOS.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>
                          <label className="block text-xs text-text-muted">Título (solo para ti)<input className={campo} value={f.titulo} onChange={(e) => setF({ ...f, titulo: e.target.value })} maxLength={120} /></label>
                        </div>
                        {f.tipo === 'audio' && (
                          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                            {grabando ? <button onClick={() => grabando.stop()} className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-white"><Square size={12} /> Detener ({segundos} s)</button>
                              : <button onClick={grabar} disabled={!puedeConvertirAudio()} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 hover:border-accent disabled:opacity-50"><Mic size={13} /> Grabar ahora</button>}
                            <span className="text-text-muted">{archivo ? `Listo: ${archivo.name}` : 'o sube un audio abajo'} · se convierte solo a nota de voz de WhatsApp</span>
                          </div>
                        )}
                        {f.tipo !== 'texto' && <label className="mt-2 block text-xs text-text-muted">Archivo (máx. 16 MB){f.url && !archivo ? ' · ya hay uno guardado; sube otro solo para reemplazarlo' : ''}
                          <input type="file" accept={f.tipo === 'audio' ? 'audio/*' : f.tipo === 'video' ? 'video/mp4' : f.tipo === 'imagen' ? 'image/*' : '.pdf,.doc,.docx'} onChange={(e) => setArchivo(e.target.files?.[0] || null)} className="mt-1 block w-full text-sm" /></label>}
                        <label className="mt-2 block text-xs text-text-muted">{f.tipo === 'texto' ? 'Mensaje' : 'Texto que lo acompaña (opcional; en un audio va justo después)'}<textarea className={campo} rows={2} value={f.texto} onChange={(e) => setF({ ...f, texto: e.target.value })} maxLength={900} /></label>
                        <label className="mt-2 block text-xs text-text-muted"><b className="text-text">Qué dice o muestra</b> (para el agente; resume el audio, la foto o el PDF){f.tipo === 'texto' ? ' — opcional' : ''}<textarea className={campo} rows={2} value={f.descripcion} onChange={(e) => setF({ ...f, descripcion: e.target.value })} maxLength={600} placeholder="Ej.: Byron explica que el permiso de construcción en Quito toma 45 días y que…" /></label>
                        <div className="mt-2 flex gap-2">
                          <button onClick={() => guardar(pl)} disabled={!!ocupado} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-50">{ocupado === 'guardar' ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />} Guardar</button>
                          <button onClick={() => { setEdit(null); setArchivo(null) }} className="text-sm text-text-muted">Cancelar</button>
                        </div>
                      </div>
                    )}
                  </section>
                )
              })}
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
