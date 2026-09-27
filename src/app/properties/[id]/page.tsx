'use client'

import { useState, useEffect, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Building2, MapPin, User, Home, Wifi, Star, DollarSign, Image, FileText,
  Edit3, Trash2, ExternalLink, Phone, ArrowLeft, ChevronDown, ChevronUp, Save, X, Loader2,
  ImagePlus, Video, Target,
} from 'lucide-react'
import { driveToDirectUrl } from '@/lib/api'
import { fetchProperty, patchProperty, deletePropertyApi } from '@/lib/api'
import { toast } from '@/lib/toast'
import { SegmentacionAdsEditor, segmentacionParaGuardar } from '@/components/SegmentacionAds'
import Mapa from '@/components/Mapa'
import { MapaUbicable } from '@/components/MapaUbicable'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Prop = Record<string, any>

const ESTADO_COLORS: Record<string, string> = {
  disponible: 'bg-green-50 text-green-600',
  vendido: 'bg-red-50 text-red-600',
  alquilado: 'bg-blue-50 text-blue-600',
  reservado: 'bg-amber-50 text-amber-600',
}

const TIPO_OPTIONS = ['Casa', 'Departamento', 'Edificio Residencial', 'Edificio Comercial', 'Edificio Oficinas', 'Terreno', 'Local Comercial', 'Oficina', 'Bodega', 'Suite', 'Penthouse', 'Lote', 'Finca', 'Hacienda', 'Consultorio', 'Parqueadero']
const OPERACION_OPTIONS = ['venta', 'alquiler', 'venta_alquiler', 'anticresis']
const ESTADO_OPTIONS = ['disponible', 'vendido', 'alquilado', 'reservado', 'no_disponible']

const ESPACIOS_KEYS = ['sala', 'comedor', 'cocina', 'estudio', 'cuarto_servicio', 'lavanderia', 'terraza', 'balcon', 'patio', 'jardin', 'bodega', 'cuarto_maquinas']
const SERVICIOS_KEYS = ['agua_potable', 'electricidad', 'alcantarillado', 'internet', 'telefono', 'gas_centralizado', 'seguridad_privada', 'citofono', 'ascensor']
const AMENIDADES_KEYS = ['piscina', 'gimnasio', 'sauna', 'turco', 'bbq', 'salon_comunal', 'area_infantil', 'cancha', 'guardianía_24h']

/* ── Galería Editor (multi-foto/video) ── */
function GaleriaEditor({ galeria, onChange }: { galeria: { url: string; tipo: string; descripcion?: string }[]; onChange: (g: { url: string; tipo: string; descripcion?: string }[]) => void }) {
  const [newUrl, setNewUrl] = useState('')
  const [newTipo, setNewTipo] = useState<'foto' | 'video'>('foto')

  const addItem = () => {
    const trimmed = newUrl.trim()
    if (!trimmed) return
    const directUrl = driveToDirectUrl(trimmed)
    onChange([...galeria, { url: directUrl, tipo: newTipo }])
    setNewUrl('')
  }

  const removeItem = (idx: number) => onChange(galeria.filter((_, i) => i !== idx))

  return (
    <div>
      <label className="text-xs text-text-muted block mb-1">Galería ({galeria.length} archivos)</label>
      <div className="flex gap-2 mb-2">
        <select value={newTipo} onChange={(e) => setNewTipo(e.target.value as 'foto' | 'video')}
          className="px-2 py-2 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-accent/20">
          <option value="foto">Foto</option>
          <option value="video">Video</option>
        </select>
        <input value={newUrl} onChange={(e) => setNewUrl(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addItem())}
          className="flex-1 px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20"
          placeholder="Pegar URL de foto/video o Google Drive..." />
        <button type="button" onClick={addItem}
          className="px-3 py-2 bg-accent text-white rounded-lg text-sm hover:bg-accent-light transition-colors">
          <ImagePlus size={16} />
        </button>
      </div>
      {galeria.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {galeria.map((item, idx) => (
            <div key={idx} className="relative group">
              {item.tipo === 'video' ? (
                <div className="w-16 h-16 rounded-lg bg-gray-100 border border-border flex items-center justify-center">
                  <Video size={20} className="text-gray-400" />
                </div>
              ) : (
                <img src={item.url} alt={`Media ${idx + 1}`}
                  className="w-16 h-16 rounded-lg object-cover border border-border"
                  onError={(e) => { (e.target as HTMLImageElement).className = 'w-16 h-16 rounded-lg bg-red-50 border border-red-200' }} />
              )}
              <span className="absolute bottom-0 left-0 right-0 bg-black/50 text-[8px] text-white text-center rounded-b-lg">{item.tipo}</span>
              <button type="button" onClick={() => removeItem(idx)}
                className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity">
                <X size={10} />
              </button>
            </div>
          ))}
        </div>
      )}
      <p className="text-[10px] text-text-muted mt-1">Links de Google Drive se convierten automáticamente.</p>
    </div>
  )
}

function CollapsibleSection({ title, icon: Icon, children, defaultOpen = true }: {
  title: string; icon: React.ElementType; children: React.ReactNode; defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="bg-white rounded-xl border border-border overflow-hidden">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between p-5 hover:bg-surface-alt/50 transition-colors">
        <div className="flex items-center gap-2">
          <Icon size={18} className="text-accent" />
          <span className="font-semibold text-sm">{title}</span>
        </div>
        {open ? <ChevronUp size={18} className="text-text-muted" /> : <ChevronDown size={18} className="text-text-muted" />}
      </button>
      {open && <div className="px-5 pb-5 border-t border-border pt-4">{children}</div>}
    </div>
  )
}

function Field({ label, value, editing, onChange, type = 'text', options }: {
  label: string; value: unknown; editing: boolean; onChange?: (v: string) => void; type?: string; options?: string[]
}) {
  const display = value !== null && value !== undefined && value !== '' ? String(value) : '-'
  if (!editing) {
    return (
      <div>
        <span className="text-xs text-text-muted block mb-0.5">{label}</span>
        <span className="text-sm">{display}</span>
      </div>
    )
  }
  if (options) {
    return (
      <div>
        <label className="text-xs text-text-muted block mb-0.5">{label}</label>
        <select value={String(value ?? '')} onChange={(e) => onChange?.(e.target.value)}
          className="w-full px-3 py-1.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20">
          <option value="">-</option>
          {options.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      </div>
    )
  }
  return (
    <div>
      <label className="text-xs text-text-muted block mb-0.5">{label}</label>
      <input type={type} value={String(value ?? '')} onChange={(e) => onChange?.(e.target.value)}
        className="w-full px-3 py-1.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20" />
    </div>
  )
}

function CheckboxTags({ keys, data, editing, onChange }: {
  keys: string[]; data: Prop; editing: boolean; onChange: (key: string, val: boolean) => void
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {keys.map((k) => {
        const active = !!data[k]
        if (!editing) {
          return (
            <span key={k} className={`text-xs px-2.5 py-1 rounded-full ${active ? 'bg-accent/10 text-accent font-medium' : 'bg-surface-alt text-text-muted'}`}>
              {k.replace(/_/g, ' ')}
            </span>
          )
        }
        return (
          <label key={k} className={`text-xs px-2.5 py-1 rounded-full cursor-pointer select-none transition-colors ${active ? 'bg-accent/10 text-accent font-medium' : 'bg-surface-alt text-text-muted hover:bg-surface-alt/80'}`}>
            <input type="checkbox" checked={active} onChange={(e) => onChange(k, e.target.checked)} className="hidden" />
            {k.replace(/_/g, ' ')}
          </label>
        )
      })}
    </div>
  )
}

export default function PropertyDetailPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string

  const [property, setProperty] = useState<Prop | null>(null)
  const [draft, setDraft] = useState<Prop>({})
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  const load = useCallback(async () => {
    try {
      const p = await fetchProperty(id)
      setProperty(p)
      // Expand array fields (espacios, servicios, amenidades) into individual checkbox keys
      const expanded: any = { ...p }
      if (Array.isArray(p.espacios)) p.espacios.forEach((k: string) => { expanded[k] = true })
      if (Array.isArray(p.servicios)) p.servicios.forEach((k: string) => { expanded[k] = true })
      if (Array.isArray(p.amenidades)) p.amenidades.forEach((k: string) => { expanded[k] = true })
      setDraft(expanded)
    } catch {
      router.push('/properties')
    } finally {
      setLoading(false)
    }
  }, [id, router])

  useEffect(() => { load() }, [load])

  const updateDraft = (key: string, value: unknown) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      // Valid DB columns — only send these to avoid schema errors
      const VALID_COLS = new Set([
        'ref','tipo','operacion','estado','titulo','descripcion','provincia','ciudad',
        'parroquia','sector','direccion','nro_predio','latitud','longitud','ubicacion',
        'propietario','propietario_cedula','propietario_telefono','propietario_email','propietario_tipo',
        'metros_construidos','metros_terreno','metros_utiles','dormitorios','banos','medios_banos',
        'parqueaderos','pisos','precio_venta','precio_alquiler','alicuota','comision_porcentaje',
        'anio_construccion','estado_conservacion','amenidades','espacios','servicios',
        'amoblado','mascotas','disponibilidad_inmediata','fecha_disponible',
        'link_fotos','link_video','link_tour_virtual','link_planos','link_drone',
        'galeria','notas_internas','tags','destacada','agent_id',
        'tipo_agua_caliente', 'segmentacion_ads',
      ])
      // Collect checkbox tags into their jsonb columns
      const espaciosArr = ESPACIOS_KEYS.filter(k => !!draft[k])
      const serviciosArr = SERVICIOS_KEYS.filter(k => !!draft[k])
      const amenidadesArr = AMENIDADES_KEYS.filter(k => !!draft[k])
      const draftWithArrays: Prop = { ...draft, espacios: espaciosArr, servicios: serviciosArr, amenidades: amenidadesArr }

      // Compute only changed fields, filter to valid columns
      const updates: Prop = {}
      for (const key of Object.keys(draftWithArrays)) {
        if (!VALID_COLS.has(key)) continue
        if (JSON.stringify((draftWithArrays as any)[key]) !== JSON.stringify((property as any)?.[key])) {
          const val = (draftWithArrays as any)[key]
          updates[key] = (typeof val === 'string' && val.trim() === '') ? null : val
        }
      }
      if (Object.keys(updates).length > 0) {
        const updated = await patchProperty(id, updates)
        setProperty(updated)
        // Re-expand array fields into checkbox keys
        const exp: any = { ...updated }
        if (Array.isArray(updated.espacios)) updated.espacios.forEach((k: string) => { exp[k] = true })
        if (Array.isArray(updated.servicios)) updated.servicios.forEach((k: string) => { exp[k] = true })
        if (Array.isArray(updated.amenidades)) updated.amenidades.forEach((k: string) => { exp[k] = true })
        setDraft(exp)
      }
      setEditing(false)
    } catch (err: any) {
      console.error('Error saving:', err)
      toast.error('Error al guardar: ' + (err.message || 'Error desconocido'))
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await deletePropertyApi(id)
      router.push('/properties')
    } catch (err) {
      console.error('Error deleting:', err)
      setDeleting(false)
      setShowDeleteConfirm(false)
    }
  }

  const cancelEdit = () => {
    const exp: any = { ...property }
    if (Array.isArray(property?.espacios)) property.espacios.forEach((k: string) => { exp[k] = true })
    if (Array.isArray(property?.servicios)) property.servicios.forEach((k: string) => { exp[k] = true })
    if (Array.isArray(property?.amenidades)) property.amenidades.forEach((k: string) => { exp[k] = true })
    setDraft(exp)
    setEditing(false)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="animate-spin text-accent" size={32} />
      </div>
    )
  }

  if (!property) return null

  const precio = draft.precio_venta
    ? `$${Number(draft.precio_venta).toLocaleString()}`
    : draft.precio_alquiler
    ? `$${Number(draft.precio_alquiler).toLocaleString()}/mes`
    : '-'

  const whatsappUrl = draft.propietario_telefono
    ? `https://wa.me/${String(draft.propietario_telefono).replace(/[^\d]/g, '')}`
    : draft.telefono
    ? `https://wa.me/${String(draft.telefono).replace(/[^\d]/g, '')}`
    : null

  const postProUrl = '/post-pro'

  return (
    <div className="max-w-4xl mx-auto">
      {/* Back button */}
      <Link href="/properties" className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-text mb-4">
        <ArrowLeft size={16} /> Volver a propiedades
      </Link>

      {/* Header card */}
      <div className="bg-white rounded-xl border border-border p-5 mb-4">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-2">
              <h1 className="text-xl font-bold truncate">{draft.titulo || draft.tipo || 'Propiedad'}</h1>
              {draft.ref && <span className="text-xs text-text-muted bg-surface-alt px-2 py-0.5 rounded">{draft.ref}</span>}
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {draft.tipo && (
                <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-blue-50 text-blue-600">{draft.tipo}</span>
              )}
              {draft.operacion && (
                <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-purple-50 text-purple-600">{draft.operacion}</span>
              )}
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${ESTADO_COLORS[draft.estado] || 'bg-gray-50 text-gray-600'}`}>
                {draft.estado}
              </span>
              <span className="text-lg font-bold ml-2">{precio}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            {editing ? (
              <>
                <button onClick={cancelEdit} className="flex items-center gap-1.5 px-3 py-2 border border-border rounded-lg text-sm hover:bg-surface-alt">
                  <X size={14} /> Cancelar
                </button>
                <button onClick={handleSave} disabled={saving} className="flex items-center gap-1.5 px-3 py-2 bg-accent text-white rounded-lg text-sm font-medium hover:bg-accent-light disabled:opacity-50">
                  {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Guardar
                </button>
              </>
            ) : (
              <>
                <button onClick={() => setEditing(true)} className="flex items-center gap-1.5 px-3 py-2 border border-border rounded-lg text-sm hover:bg-surface-alt">
                  <Edit3 size={14} /> Editar
                </button>
                <button onClick={() => setShowDeleteConfirm(true)} className="flex items-center gap-1.5 px-3 py-2 border border-red-200 text-red-600 rounded-lg text-sm hover:bg-red-50">
                  <Trash2 size={14} /> Eliminar
                </button>
                <Link href={postProUrl} className="flex items-center gap-1.5 px-3 py-2 border border-border rounded-lg text-sm hover:bg-surface-alt">
                  <ExternalLink size={14} /> Post Pro
                </Link>
                {whatsappUrl && (
                  <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 px-3 py-2 bg-green-500 text-white rounded-lg text-sm font-medium hover:bg-green-600">
                    <Phone size={14} /> WhatsApp
                  </a>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Sections */}
      <div className="space-y-3">
        {/* 1. Datos Basicos */}
        <CollapsibleSection title="Datos Básicos" icon={FileText}>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <Field label="Referencia" value={draft.ref} editing={editing} onChange={(v) => updateDraft('ref', v)} />
            <Field label="Tipo" value={draft.tipo} editing={editing} onChange={(v) => updateDraft('tipo', v)} options={TIPO_OPTIONS} />
            <Field label="Operación" value={draft.operacion} editing={editing} onChange={(v) => updateDraft('operacion', v)} options={OPERACION_OPTIONS} />
            <Field label="Estado" value={draft.estado} editing={editing} onChange={(v) => updateDraft('estado', v)} options={ESTADO_OPTIONS} />
            <div className="col-span-2 sm:col-span-3">
              <Field label="Título" value={draft.titulo} editing={editing} onChange={(v) => updateDraft('titulo', v)} />
            </div>
            <div className="col-span-2 sm:col-span-3">
              {editing ? (
                <div>
                  <label className="text-xs text-text-muted block mb-0.5">Descripción</label>
                  <textarea value={draft.descripcion ?? ''} onChange={(e) => updateDraft('descripcion', e.target.value)} rows={3}
                    className="w-full px-3 py-1.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20 resize-none" />
                </div>
              ) : (
                <Field label="Descripción" value={draft.descripcion} editing={false} />
              )}
            </div>
          </div>
        </CollapsibleSection>

        {/* 2. Ubicacion */}
        <CollapsibleSection title="Ubicación" icon={MapPin}>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <Field label="Provincia" value={draft.provincia} editing={editing} onChange={(v) => updateDraft('provincia', v)} />
            <Field label="Ciudad" value={draft.ciudad} editing={editing} onChange={(v) => updateDraft('ciudad', v)} />
            <Field label="Parroquia" value={draft.parroquia} editing={editing} onChange={(v) => updateDraft('parroquia', v)} />
            <Field label="Sector" value={draft.sector} editing={editing} onChange={(v) => updateDraft('sector', v)} />
            <div className="col-span-2">
              <Field label="Dirección" value={draft.direccion} editing={editing} onChange={(v) => updateDraft('direccion', v)} />
            </div>
            <Field label="Nro. Predio" value={draft.nro_predio} editing={editing} onChange={(v) => updateDraft('nro_predio', v)} />
            <Field label="Latitud" value={draft.lat} editing={editing} onChange={(v) => updateDraft('lat', v)} type="number" />
            <Field label="Longitud" value={draft.lng} editing={editing} onChange={(v) => updateDraft('lng', v)} type="number" />
          </div>

          {/* R7: el mapa, por el camino más exacto que tenga la ficha.
              Con número de predio se dibuja el contorno real del lote; con coordenadas, el punto
              guardado; y si solo hay dirección escrita, se ofrece ubicarla de forma aproximada.
              El mapa solo se monta si hay con qué: no se pinta un mapa "por si acaso". */}
          <div className="mt-4">
            {draft.nro_predio ? (
              <MapaUbicable
                auto
                clave={String(draft.nro_predio)}
                alto={280}
                ayuda="El contorno rojo es el lindero del catastro. Sirve para confirmar que la ficha apunta al predio correcto antes de publicarla o avaluarla."
              />
            ) : Number(draft.lat) && Number(draft.lng) ? (
              <Mapa
                lat={Number(draft.lat)}
                lon={Number(draft.lng)}
                etiqueta={draft.titulo || draft.direccion || null}
                alto={280}
                ayuda="Punto guardado en la ficha. Para el contorno del lote, llena el número de predio."
              />
            ) : (
              <MapaUbicable
                lugar={[draft.direccion, draft.sector, draft.parroquia].filter(Boolean).join(', ') || null}
                ciudad={draft.ciudad || null}
                alto={280}
                etiquetaBoton="Ubicar esta dirección en el mapa"
                ayuda="Ubicación aproximada a partir de la dirección escrita."
              />
            )}
          </div>
        </CollapsibleSection>

        {/* 3. Propietario */}
        <CollapsibleSection title="Propietario" icon={User}>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <Field label="Propietario" value={draft.propietario} editing={editing} onChange={(v) => updateDraft('propietario', v)} />
            <Field label="Cédula" value={draft.propietario_cedula} editing={editing} onChange={(v) => updateDraft('propietario_cedula', v)} />
            <Field label="Teléfono" value={draft.propietario_telefono || draft.telefono} editing={editing}
              onChange={(v) => updateDraft('propietario_telefono', v)} />
            <Field label="Email" value={draft.propietario_email || draft.email} editing={editing}
              onChange={(v) => updateDraft('propietario_email', v)} />
            <Field label="Tipo Relación" value={draft.propietario_tipo} editing={editing}
              onChange={(v) => updateDraft('propietario_tipo', v)} options={['propietario', 'apoderado', 'familiar', 'otro']} />
          </div>
        </CollapsibleSection>

        {/* 4. Caracteristicas */}
        <CollapsibleSection title="Características" icon={Home}>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Field label="m2 Construidos" value={draft.metros_construidos} editing={editing}
              onChange={(v) => updateDraft('metros_construidos', v ? parseFloat(v) : null)} type="number" />
            <Field label="m2 Terreno" value={draft.metros_terreno} editing={editing}
              onChange={(v) => updateDraft('metros_terreno', v ? parseFloat(v) : null)} type="number" />
            <Field label="m² Útiles" value={draft.metros_utiles} editing={editing}
              onChange={(v) => updateDraft('metros_utiles', v ? parseFloat(v) : null)} type="number" />
            <Field label="Dormitorios" value={draft.dormitorios} editing={editing}
              onChange={(v) => updateDraft('dormitorios', v ? parseInt(v) : null)} type="number" />
            <Field label="Baños" value={draft.banos} editing={editing}
              onChange={(v) => updateDraft('banos', v ? parseInt(v) : null)} type="number" />
            <Field label="Medios Baños" value={draft.medios_banos} editing={editing}
              onChange={(v) => updateDraft('medios_banos', v ? parseInt(v) : null)} type="number" />
            <Field label="Parqueaderos" value={draft.parqueaderos} editing={editing}
              onChange={(v) => updateDraft('parqueaderos', v ? parseInt(v) : null)} type="number" />
            <Field label="Pisos" value={draft.pisos} editing={editing}
              onChange={(v) => updateDraft('pisos', v ? parseInt(v) : null)} type="number" />
            <Field label="Año Construcción" value={draft.anio_construccion} editing={editing}
              onChange={(v) => updateDraft('anio_construccion', v ? parseInt(v) : null)} type="number" />
            <Field label="Estado Conservación" value={draft.estado_conservacion} editing={editing}
              onChange={(v) => updateDraft('estado_conservacion', v)}
              options={['nuevo', 'excelente', 'bueno', 'regular', 'necesita_reparacion']} />
          </div>
        </CollapsibleSection>

        {/* 5. Espacios */}
        <CollapsibleSection title="Espacios" icon={Home} defaultOpen={false}>
          <CheckboxTags keys={ESPACIOS_KEYS} data={draft} editing={editing}
            onChange={(k, v) => updateDraft(k, v)} />
        </CollapsibleSection>

        {/* 6. Servicios */}
        <CollapsibleSection title="Servicios" icon={Wifi} defaultOpen={false}>
          <CheckboxTags keys={SERVICIOS_KEYS} data={draft} editing={editing}
            onChange={(k, v) => updateDraft(k, v)} />
          <div className="mt-3">
            <Field label="Tipo Agua Caliente" value={draft.tipo_agua_caliente} editing={editing}
              onChange={(v) => updateDraft('tipo_agua_caliente', v)}
              options={['Gas', 'Eléctrico', 'Solar', 'Centralizado', 'Ninguno']} />
          </div>
        </CollapsibleSection>

        {/* 7. Amenidades */}
        <CollapsibleSection title="Amenidades" icon={Star} defaultOpen={false}>
          <CheckboxTags keys={AMENIDADES_KEYS} data={draft} editing={editing}
            onChange={(k, v) => updateDraft(k, v)} />
        </CollapsibleSection>

        {/* 8. Operacion */}
        <CollapsibleSection title="Operación" icon={DollarSign} defaultOpen={false}>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <Field label="Precio Venta ($)" value={draft.precio_venta} editing={editing}
              onChange={(v) => updateDraft('precio_venta', v ? parseFloat(v) : null)} type="number" />
            <Field label="Precio Alquiler ($)" value={draft.precio_alquiler} editing={editing}
              onChange={(v) => updateDraft('precio_alquiler', v ? parseFloat(v) : null)} type="number" />
            <Field label="Alicuota ($)" value={draft.alicuota} editing={editing}
              onChange={(v) => updateDraft('alicuota', v ? parseFloat(v) : null)} type="number" />
            <Field label="Comisión (%)" value={draft.comision_porcentaje} editing={editing}
              onChange={(v) => updateDraft('comision_porcentaje', v ? parseFloat(v) : null)} type="number" />
            <Field label="Disponibilidad" value={draft.disponibilidad_inmediata ? 'Inmediata' : draft.fecha_disponible || 'No especificada'} editing={editing}
              onChange={(v) => updateDraft('disponibilidad_inmediata', v === 'Inmediata')}
              options={['Inmediata', '1 mes', '3 meses', '6 meses', 'A convenir']} />
            <Field label="Amoblado" value={draft.amoblado != null ? (draft.amoblado ? 'Sí' : 'No') : null} editing={editing}
              onChange={(v) => updateDraft('amoblado', v)} options={['si', 'no', 'parcial']} />
            <Field label="Mascotas" value={draft.mascotas != null ? (draft.mascotas ? 'Sí' : 'No') : null} editing={editing}
              onChange={(v) => updateDraft('mascotas', v === 'Sí')} options={['Sí', 'No']} />
          </div>
        </CollapsibleSection>

        {/* Segmentación para AdsBoom (publicidad con IA) */}
        <CollapsibleSection title="Segmentación AdsBoom" icon={Target} defaultOpen={false}>
          {editing ? (
            <SegmentacionAdsEditor abierto value={draft.segmentacion_ads}
              onChange={(v) => updateDraft('segmentacion_ads', segmentacionParaGuardar(v) ?? v)} />
          ) : draft.segmentacion_ads ? (
            <div className="text-sm space-y-1">
              {draft.segmentacion_ads.perfil && <p>{draft.segmentacion_ads.perfil}</p>}
              <p className="text-text-muted">
                {[(draft.segmentacion_ads.ubicaciones || []).join(', '),
                  draft.segmentacion_ads.edad_min && `${draft.segmentacion_ads.edad_min}–${draft.segmentacion_ads.edad_max ?? 65} años`,
                  draft.segmentacion_ads.presupuesto_diario && `$${draft.segmentacion_ads.presupuesto_diario}/día`,
                  (draft.segmentacion_ads.intereses || []).join(', ')].filter(Boolean).join(' · ')}
              </p>
            </div>
          ) : (
            <p className="text-sm text-text-muted">Sin segmentación: AdsBoom la sugerirá. Pulsa Editar para definir a quién le vendes esta propiedad.</p>
          )}
        </CollapsibleSection>

        {/* 9. Media — Galería multi-imagen/video */}
        <CollapsibleSection title="Media" icon={Image} defaultOpen={false}>
          {/* Galería principal */}
          {editing ? (
            <GaleriaEditor
              galeria={Array.isArray(draft.galeria) ? draft.galeria : []}
              onChange={(g) => updateDraft('galeria', g)}
            />
          ) : (
            <div>
              {Array.isArray(draft.galeria) && draft.galeria.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                  {draft.galeria.map((item: { url: string; tipo: string; descripcion?: string }, idx: number) => (
                    <div key={idx} className="relative group rounded-lg overflow-hidden border border-border">
                      {item.tipo === 'video' ? (
                        <div className="w-full h-24 bg-gray-100 flex items-center justify-center">
                          <Video size={24} className="text-gray-400" />
                        </div>
                      ) : (
                        <img src={item.url} alt={item.descripcion || `Media ${idx + 1}`} className="w-full h-24 object-cover" />
                      )}
                      <div className="absolute bottom-0 left-0 right-0 bg-black/50 px-1.5 py-0.5">
                        <span className="text-[9px] text-white uppercase">{item.tipo}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-text-muted">Sin fotos ni videos</p>
              )}
            </div>
          )}

          {/* Links adicionales (tour virtual, drone, planos) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4 pt-4 border-t border-border">
            {editing ? (
              <>
                <Field label="Tour Virtual URL" value={draft.tour_virtual_url} editing={true} onChange={(v) => updateDraft('tour_virtual_url', v)} />
                <Field label="Drone URL" value={draft.drone_url} editing={true} onChange={(v) => updateDraft('drone_url', v)} />
                <Field label="Planos URL" value={draft.planos_url} editing={true} onChange={(v) => updateDraft('planos_url', v)} />
              </>
            ) : (
              <>
                {[
                  { label: 'Tour Virtual', key: 'tour_virtual_url' },
                  { label: 'Drone', key: 'drone_url' },
                  { label: 'Planos', key: 'planos_url' },
                ].map(({ label, key }) => (
                  <div key={key}>
                    <span className="text-xs text-text-muted block mb-0.5">{label}</span>
                    {draft[key] ? (
                      <a href={draft[key]} target="_blank" rel="noopener noreferrer"
                        className="text-sm text-accent hover:underline inline-flex items-center gap-1">
                        <ExternalLink size={12} /> Ver {label.toLowerCase()}
                      </a>
                    ) : (
                      <span className="text-sm text-text-muted">-</span>
                    )}
                  </div>
                ))}
              </>
            )}
          </div>
        </CollapsibleSection>

        {/* 10. Notas */}
        <CollapsibleSection title="Notas" icon={FileText} defaultOpen={false}>
          <div className="space-y-3">
            {editing ? (
              <>
                <div>
                  <label className="text-xs text-text-muted block mb-0.5">Notas Internas</label>
                  <textarea value={draft.notas_internas ?? ''} onChange={(e) => updateDraft('notas_internas', e.target.value)} rows={3}
                    className="w-full px-3 py-1.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20 resize-none" />
                </div>
                <div>
                  <label className="text-xs text-text-muted block mb-0.5">Tags (separados por coma)</label>
                  <input value={Array.isArray(draft.tags) ? draft.tags.join(', ') : draft.tags ?? ''}
                    onChange={(e) => updateDraft('tags', e.target.value.split(',').map((t: string) => t.trim()).filter(Boolean))}
                    className="w-full px-3 py-1.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20" />
                </div>
              </>
            ) : (
              <>
                <div>
                  <span className="text-xs text-text-muted block mb-0.5">Notas Internas</span>
                  <p className="text-sm whitespace-pre-wrap">{draft.notas_internas || '-'}</p>
                </div>
                <div>
                  <span className="text-xs text-text-muted block mb-0.5">Tags</span>
                  <div className="flex flex-wrap gap-1.5">
                    {(Array.isArray(draft.tags) ? draft.tags : []).map((t: string) => (
                      <span key={t} className="text-xs bg-accent/10 text-accent px-2 py-0.5 rounded-full">{t}</span>
                    ))}
                    {(!draft.tags || (Array.isArray(draft.tags) && draft.tags.length === 0)) && (
                      <span className="text-sm text-text-muted">-</span>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </CollapsibleSection>
      </div>

      {/* Delete confirmation modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowDeleteConfirm(false)}>
          <div className="bg-white rounded-xl w-full max-w-sm mx-4 p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center flex-shrink-0">
                <Trash2 size={20} className="text-red-600" />
              </div>
              <div>
                <h3 className="font-bold">Eliminar propiedad</h3>
                <p className="text-sm text-text-muted">Esta acción no se puede deshacer.</p>
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setShowDeleteConfirm(false)} className="flex-1 px-4 py-2 border border-border rounded-lg text-sm hover:bg-surface-alt">
                Cancelar
              </button>
              <button onClick={handleDelete} disabled={deleting} className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50">
                {deleting ? 'Eliminando...' : 'Eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
