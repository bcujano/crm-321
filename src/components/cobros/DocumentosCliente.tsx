'use client'

// Documentos del cliente (docs/47 §5), en la ficha de un lead ganado. El archivo se sube directo al bucket privado con una URL
// firmada que da el servidor y se abre con otra de 5 minutos: nunca hay enlace público. «Caso publicable» se marca solo con el
// acta, la autorización con su alcance y las métricas con su fuente.
import { useCallback, useEffect, useState } from 'react'
import { FolderLock, Upload, Loader2, ExternalLink, Trash2, BadgeCheck, CircleDashed } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { getAuthHeaders } from '@/lib/auth-context'
import { supabase } from '@/lib/supabase'
import { toast } from '@/lib/toast'
import { ALCANCES, DOCUMENTOS, type DocumentoCliente, type TipoDocumento } from '@/lib/cobros/reglas'
import { lecturasDocumentos } from '@/lib/lecturas-cobros'

type Caso = { publicable: boolean; faltan: string[] }

async function pedir<T>(url: string, metodo = 'GET', cuerpo?: unknown): Promise<T> {
  const r = await fetch(url, { method: metodo, headers: { ...(await getAuthHeaders()), 'Content-Type': 'application/json' }, body: cuerpo ? JSON.stringify(cuerpo) : undefined })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error || `Error ${r.status}`)
  return j as T
}

export function DocumentosCliente({ leadId }: { leadId: string }) {
  const [docs, setDocs] = useState<DocumentoCliente[] | null>(null)
  const [caso, setCaso] = useState<Caso>({ publicable: false, faltan: [] })
  const [falta, setFalta] = useState(false)
  const [abierto, setAbierto] = useState<TipoDocumento | null>(null)
  const url = `/api/leads/${leadId}/documentos`
  const cargar = useCallback(() => pedir<{ documentos: DocumentoCliente[]; caso: Caso; falta_migracion?: boolean }>(url).then((r) => { setDocs(r.documentos); setCaso(r.caso); setFalta(!!r.falta_migracion) }).catch(() => setDocs([])), [url])
  useEffect(() => { void cargar() }, [cargar])

  const abrir = async (d: DocumentoCliente) => {
    const w = window.open('', '_blank')
    try { const r = await pedir<{ url: string }>(url, 'POST', { accion: 'abrir', doc: d.id }); if (w) w.location.href = r.url; else window.location.href = r.url }
    catch (e) { w?.close(); toast.error(e instanceof Error ? e.message : 'No se pudo abrir') }
  }
  const borrar = async (d: DocumentoCliente) => {
    if (!confirm(`¿Borrar «${d.titulo || d.nombre_archivo || 'documento'}»? El archivo se elimina.`)) return
    try { await pedir(`${url}?doc=${d.id}`, 'DELETE'); await cargar() } catch (e) { toast.error(e instanceof Error ? e.message : 'No se pudo borrar') }
  }

  if (!docs) return null
  return (
    <div className="bg-white rounded-xl p-6 border border-border">
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <FolderLock size={16} className="text-accent" />
        <h3 className="font-semibold">Documentos del cliente</h3>
        <span className={`ml-auto inline-flex items-center gap-1 text-[11px] font-semibold rounded-full px-2 py-0.5 ${caso.publicable ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-600'}`}>
          {caso.publicable ? <BadgeCheck size={12} /> : <CircleDashed size={12} />} {caso.publicable ? 'Caso publicable' : 'Caso no publicable aún'}
        </span>
        <Ayuda termino="caso_publicable" lado="izquierda" />
      </div>
      {falta && <p className="text-xs text-amber-800 bg-amber-50 rounded-lg p-2 mb-3">Falta pegar la migración 097 en Supabase para guardar documentos.</p>}
      <Lecturas items={lecturasDocumentos(docs, caso, { id: leadId })} className="rounded-lg border border-border mb-3" />
      <ul className="divide-y divide-border">
        {DOCUMENTOS.map((def) => {
          const mios = docs.filter((d) => d.tipo === def.tipo)
          return (
            <li key={def.tipo} className="py-3">
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${mios.length ? 'bg-emerald-500' : 'bg-gray-300'}`} />
                <span className="text-sm font-medium">{def.nombre}</span>
                <Ayuda termino={def.glosario} />
                <button onClick={() => setAbierto(abierto === def.tipo ? null : def.tipo)} className="ml-auto text-xs text-accent hover:underline">{abierto === def.tipo ? 'Cerrar' : mios.length ? 'Agregar otro' : 'Agregar'}</button>
              </div>
              {mios.map((d) => (
                <div key={d.id} className="ml-4 mt-1 flex items-center gap-2 text-xs text-text-muted">
                  <span className="truncate">{resumen(d)}</span>
                  <span className="shrink-0">· {new Date(d.created_at).toLocaleDateString('es-EC', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                  {d.ruta && <button onClick={() => abrir(d)} className="p-1 rounded hover:bg-surface-alt" title="Abrir (enlace privado de 5 minutos)"><ExternalLink size={12} /></button>}
                  <button onClick={() => borrar(d)} className="p-1 rounded hover:bg-surface-alt" title="Borrar"><Trash2 size={12} /></button>
                </div>
              ))}
              {abierto === def.tipo && <FormularioDocumento leadId={leadId} tipo={def.tipo} archivo={def.archivo} listo={() => { setAbierto(null); void cargar() }} />}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function resumen(d: DocumentoCliente) {
  if (d.tipo === 'razon_social') return `${d.datos.razon_social || ''}${d.datos.ruc ? ` · RUC ${d.datos.ruc}` : ''}`
  if (d.tipo === 'autorizacion') return `${d.titulo || d.nombre_archivo || 'Autorización'} · autoriza: ${(d.datos.alcance || []).join(', ')}`
  if (d.tipo === 'metricas') return `${d.titulo ? `${d.titulo}: ` : ''}${d.datos.antes} → ${d.datos.despues} (fuente: ${d.datos.fuente})`
  return d.titulo || d.nombre_archivo || 'Documento'
}

function FormularioDocumento({ leadId, tipo, archivo, listo }: { leadId: string; tipo: TipoDocumento; archivo: 'si' | 'no' | 'opcional'; listo: () => void }) {
  const [titulo, setTitulo] = useState('')
  const [datos, setDatos] = useState<DocumentoCliente['datos']>({})
  const [file, setFile] = useState<File | null>(null)
  const [guardando, setGuardando] = useState(false)
  const url = `/api/leads/${leadId}/documentos`
  const campo = 'w-full px-3 py-2 text-sm border border-border rounded-lg bg-white'
  const guardar = async () => {
    setGuardando(true)
    try {
      let subida: { ruta: string } | null = null
      if (file) {
        const s = await pedir<{ ruta: string; token: string }>(url, 'POST', { accion: 'subida', tipo, nombre: file.name })
        const { error } = await supabase.storage.from('clientes-documentos').uploadToSignedUrl(s.ruta, s.token, file, { contentType: file.type || 'application/octet-stream' })
        if (error) throw new Error(`No se pudo subir el archivo: ${error.message}`)
        subida = s
      }
      await pedir(url, 'POST', { accion: 'registrar', tipo, titulo, ruta: subida?.ruta || null, nombre_archivo: file?.name || null, tipo_mime: file?.type || null, tamano: file?.size || null, datos })
      toast.success('Documento guardado'); listo()
    } catch (e) { toast.error(e instanceof Error ? e.message : 'No se pudo guardar') } finally { setGuardando(false) }
  }
  return (
    <div className="ml-4 mt-2 rounded-lg border border-border p-3 space-y-2 bg-surface-alt/40">
      {tipo === 'razon_social' ? <>
        <input className={campo} placeholder="Razón social" value={datos.razon_social || ''} onChange={(e) => setDatos({ ...datos, razon_social: e.target.value })} />
        <input className={campo} placeholder="RUC (13 dígitos)" inputMode="numeric" value={datos.ruc || ''} onChange={(e) => setDatos({ ...datos, ruc: e.target.value.replace(/\D/g, '').slice(0, 13) })} />
        <input className={campo} placeholder="Quién decide (nombre y cargo)" value={String(datos.decide || '')} onChange={(e) => setDatos({ ...datos, decide: e.target.value })} />
        <input className={campo} placeholder="Contacto de referencia (nombre y teléfono)" value={String(datos.referencia || '')} onChange={(e) => setDatos({ ...datos, referencia: e.target.value })} />
      </> : <input className={campo} placeholder={tipo === 'metricas' ? 'Qué se mide (p. ej. tiempo de respuesta)' : 'Título (p. ej. «Acta firmada 15-nov»)'} value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={200} />}
      {tipo === 'autorizacion' && (
        <div className="flex flex-wrap gap-3 text-xs">
          <span className="text-text-muted">Autoriza a mostrar:</span>
          {ALCANCES.map((a) => (
            <label key={a} className="inline-flex items-center gap-1"><input type="checkbox" checked={(datos.alcance || []).includes(a)} onChange={(e) => setDatos({ ...datos, alcance: e.target.checked ? [...(datos.alcance || []), a] : (datos.alcance || []).filter((x) => x !== a) })} />{a}</label>
          ))}
        </div>
      )}
      {tipo === 'metricas' && <>
        <div className="grid grid-cols-2 gap-2">
          <input className={campo} placeholder="Antes (p. ej. 6 h)" value={datos.antes || ''} onChange={(e) => setDatos({ ...datos, antes: e.target.value })} />
          <input className={campo} placeholder="Después (p. ej. 2 min)" value={datos.despues || ''} onChange={(e) => setDatos({ ...datos, despues: e.target.value })} />
        </div>
        <input className={campo} placeholder="Fuente (de dónde sale: sistema y periodo)" value={datos.fuente || ''} onChange={(e) => setDatos({ ...datos, fuente: e.target.value })} />
      </>}
      {archivo !== 'no' && (
        <label className="flex items-center gap-2 text-xs text-text-muted cursor-pointer">
          <Upload size={14} /> {file ? file.name : archivo === 'si' ? 'Elegir archivo (PDF, imagen o video)' : 'Archivo (opcional)'}
          <input type="file" className="hidden" accept=".pdf,image/*,video/*,.doc,.docx,.xlsx" onChange={(e) => setFile(e.target.files?.[0] || null)} />
        </label>
      )}
      <button onClick={guardar} disabled={guardando || (archivo === 'si' && !file)} className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold bg-accent text-white rounded-lg disabled:opacity-50">
        {guardando && <Loader2 size={12} className="animate-spin" />} Guardar
      </button>
    </div>
  )
}
