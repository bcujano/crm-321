'use client'

// Biblioteca → Estilos (Byron, 2026-11-01): «no veo los botones de control de cada item, quiero acceder a la referencia de cada estilo y entender
// cómo se manipuló la referencia para el resultado que da». Cada estilo con su ficha: la referencia original, el ejemplo, cómo habla (medido contra
// sus últimos reels), cómo se afinó, y los botones: aprobar, retirar, rehacer, ajustar su voz y bajar su kit.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Check, Download, Loader2, PlayCircle, RotateCcw, Save, X } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import VistaEstilo from '@/components/VistaEstilo'
import { acaFetch } from '@/lib/academy/cliente'
import { toast } from '@/lib/toast'
import { lecturasEstilos, type EstiloLeido } from '@/lib/lecturas-estilos'
import { CAMPOS_ESTILO, MODOS, marcasDeContenido, type ConfiguracionEstilo, type MarcaContenido } from '@/lib/marketing/destino-referencia'
import { PanelEstilo } from './PanelEstilo'

export interface VozEstilo {
  resumen?: string; md?: string; guion_original?: string; fuente?: string; duracion_s?: number; pps?: number[]; cierre?: string
  medidas?: { duracion_ref_s?: number; palabras?: number; pps?: number; frase_media?: number; preguntas_pct?: number }
  tts?: { voz?: string; tono?: string }; ajustes?: { voz?: string; tono?: string; duracion_s?: number }
}
export interface FilaEstilo {
  id: string; nombre: string; descripcion?: string | null; preview_url?: string | null; tags?: string[]; tipo: string
  contenido: { kit?: string; id_estilo?: string; estado?: string; ejemplo_url?: string; portada_url?: string; referencia_url?: string; referencia_urls?: string[]; ejemplo_urls?: string[]; kit_url?: string
    progreso?: string; error?: string; notas?: string; indicaciones?: string; corta?: string; desde_estilo_reel?: string; voz?: VozEstilo
    configuracion?: ConfiguracionEstilo; cuentas?: string[]; referencia_nombre?: string }
}
type Recientes = Record<string, { n: number; pps: number | null; frase_media: number | null; con_formula: number }>

const ESTADO: Record<string, { texto: string; clase: string }> = {
  aprobado: { texto: 'Aprobado', clase: 'bg-emerald-50 text-emerald-700 border-emerald-200' }, por_aprobar: { texto: 'Por aprobar', clase: 'bg-amber-50 text-amber-800 border-amber-200' },
  por_crear: { texto: 'En cola', clase: 'bg-gray-100 text-gray-700 border-gray-200' }, creando: { texto: 'Creándose', clase: 'bg-blue-50 text-blue-700 border-blue-200' },
  error: { texto: 'Falló', clase: 'bg-red-50 text-red-700 border-red-200' }, retirado: { texto: 'Retirado', clase: 'bg-gray-100 text-gray-500 border-gray-200' },
}
const VOCES = ['Kore', 'Leda', 'Aoede', 'Zephyr', 'Sulafat', 'Achernar', 'Callirrhoe', 'Vindemiatrix', 'Puck', 'Charon', 'Fenrir', 'Orus', 'Gacrux', 'Algenib', 'Umbriel', 'Enceladus']
const campo = 'w-full rounded-lg border border-border bg-white px-2 py-1.5 text-xs'

/** Markdown mínimo (títulos, listas, negritas) para leer VOZ.md sin otra librería. */
function Md({ texto }: { texto: string }) {
  const negrita = (s: string) => s.split(/(\*\*[^*]+\*\*)/g).map((t, i) => (t.startsWith('**') ? <b key={i}>{t.slice(2, -2)}</b> : <span key={i}>{t}</span>))
  const bloques: React.ReactNode[] = []
  let lista: string[] = []
  const cerrar = () => { if (lista.length) { bloques.push(<ul key={`u${bloques.length}`} className="ml-4 list-disc space-y-0.5">{lista.map((l, i) => <li key={i}>{negrita(l)}</li>)}</ul>); lista = [] } }
  for (const l of texto.split('\n')) {
    if (/^\s*-\s+/.test(l)) { lista.push(l.replace(/^\s*-\s+/, '')); continue }
    if (/^\s{2,}\S/.test(l) && lista.length) { lista[lista.length - 1] += ' ' + l.trim(); continue }
    cerrar()
    if (/^#{1,3}\s/.test(l)) bloques.push(<p key={bloques.length} className="mt-2 font-semibold">{l.replace(/^#+\s*/, '')}</p>)
    else if (l.startsWith('> ')) bloques.push(<p key={bloques.length} className="italic text-text-muted">{negrita(l.slice(2))}</p>)
    else if (l.trim()) bloques.push(<p key={bloques.length}>{negrita(l)}</p>)
  }
  cerrar()
  return <div className="space-y-1 text-[11px] leading-relaxed">{bloques}</div>
}

function Ficha({ f, rec, onCerrar, onCambio, marcas }: { f: FilaEstilo; rec?: Recientes[string]; onCerrar: () => void; onCambio: () => void; marcas: MarcaContenido[] }) {
  const c = f.contenido, voz = c.voz, aj = voz?.ajustes
  const [ocupado, setOcupado] = useState('')
  const [editando, setEditando] = useState(false)   // panel de configuración (2026-11-19)
  const cfg = c.configuracion
  const modoTxt = (m?: string) => MODOS.find((x) => x.valor === m)?.texto || ''
  const [ajuste, setAjuste] = useState({ voz: aj?.voz || voz?.tts?.voz || '', tono: aj?.tono || voz?.tts?.tono || '', duracion_s: aj?.duracion_s || voz?.duracion_s || 0 })
  const estado = c.estado || ''
  async function accion(a: string, ok: string, extra: Record<string, unknown> = {}) {
    setOcupado(a)
    try { await acaFetch('/api/marketing/estudio', { body: { accion: a, id: f.id, ...extra } }); toast.success(ok); onCambio() } catch (e) { toast.error((e as Error).message) }
    setOcupado('')
  }
  const med = voz?.medidas
  const filas: [string, string, string][] = [
    ['Palabras por segundo', med?.pps != null ? String(med.pps) : '—', rec?.pps != null ? String(rec.pps) : '—'],
    ['Palabras por frase', med?.frase_media != null ? String(med.frase_media) : '—', rec?.frase_media != null ? String(rec.frase_media) : '—'],
    ['Duración típica (s)', med?.duracion_ref_s != null ? String(med.duracion_ref_s) : '—', voz?.duracion_s ? String(voz.duracion_s) : '—'],
  ]
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-3" onClick={onCerrar}>
      <div className="my-4 w-full max-w-5xl rounded-xl bg-white p-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">{f.nombre} <Ayuda termino="ficha_estilo" />
              <span className={`rounded-full border px-2 py-0.5 text-[10px] font-normal ${ESTADO[estado]?.clase || ''}`}>{ESTADO[estado]?.texto || estado}</span></p>
            {f.descripcion && <p className="mt-1 text-xs text-text-muted">{f.descripcion}</p>}
          </div>
          <button type="button" onClick={onCerrar} className="rounded-lg border border-border p-1.5" aria-label="Cerrar"><X size={14} /></button>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div><p className="mb-1 text-[11px] font-medium text-text-muted">Referencia original <Ayuda termino="referencia_estilo" /></p>
            {c.referencia_url ? <video src={c.referencia_url} controls playsInline preload="metadata" className="aspect-[9/16] w-full rounded bg-black object-contain" />
              : c.referencia_urls?.length ? <div className="grid grid-cols-3 gap-1">{c.referencia_urls.slice(0, 6).map((u) => <img key={u} src={u} alt="" className="aspect-[4/5] w-full rounded object-cover" />)}</div>
              : <p className="flex aspect-[9/16] items-center justify-center rounded border border-dashed border-border p-3 text-center text-[11px] text-text-muted">No se guardó la referencia original de este estilo. Si la tienes, créalo de nuevo desde ella y quedará aquí.</p>}</div>
          <div><p className="mb-1 text-[11px] font-medium text-text-muted">Ejemplo que se hizo con el estilo</p>
            {c.ejemplo_url ? <video src={c.ejemplo_url} controls playsInline preload="metadata" className="aspect-[9/16] w-full rounded bg-black object-contain" /> : <p className="flex aspect-[9/16] items-center justify-center rounded border border-dashed border-border text-[11px] text-text-muted">Sin ejemplo aún</p>}</div>
          <div><p className="mb-1 text-[11px] font-medium text-text-muted">Portada del estilo</p>
            {c.portada_url || f.preview_url ? <img src={c.portada_url || f.preview_url || ''} alt="" className="aspect-[9/16] w-full rounded object-cover" /> : <p className="flex aspect-[9/16] items-center justify-center rounded border border-dashed border-border text-[11px] text-text-muted">Sin portada</p>}</div>
        </div>

        <div className="mt-4 rounded-lg border border-border p-3">
          <p className="mb-1 text-xs font-semibold">Cómo habla <Ayuda termino="voz_estilo" /></p>
          {voz ? (
            <>
              <p className="mb-2 text-xs">{voz.resumen}</p>
              <table className="mb-2 w-full text-[11px]"><thead><tr className="text-left text-text-muted"><th className="py-0.5 font-normal"></th><th className="font-normal">Original</th><th className="font-normal">{rec ? `Últimos ${rec.n} reels hechos` : 'Reels hechos'}</th></tr></thead>
                <tbody>{filas.map(([k, a, b]) => <tr key={k} className="border-t border-border"><td className="py-1">{k}</td><td>{a}</td><td>{b}</td></tr>)}</tbody></table>
              {rec && rec.con_formula > 0 && <p className="mb-2 text-[11px] text-red-700">{rec.con_formula} de {rec.n} reels de este estilo terminan con la fórmula de la marca («un asesor de 321 te ayuda…»): son de antes de que el estilo tuviera su voz.</p>}
              {voz.md && <details open className="rounded bg-surface/40 p-2"><summary className="cursor-pointer text-[11px] font-medium">Su manera de comunicar (sacada de la referencia)</summary><div className="mt-2"><Md texto={voz.md} /></div></details>}
              {voz.guion_original && <details className="mt-2 rounded bg-surface/40 p-2"><summary className="cursor-pointer text-[11px] font-medium">Lo que dice el original, tal cual (solo para sentir cómo habla; no se copia)</summary><p className="mt-2 whitespace-pre-line text-[11px] leading-relaxed text-text-muted">{voz.guion_original}</p></details>}
            </>
          ) : <p className="text-[11px] text-amber-800">Este estilo todavía no tiene su voz analizada: hoy habla con el tono de la marca. {c.referencia_url ? 'Pulsa «Rehacer el estilo» para que tu PC la saque de la referencia.' : 'No tiene referencia guardada para sacarla.'}</p>}
        </div>

        {c.notas && <details className="mt-3 rounded-lg border border-border p-3"><summary className="cursor-pointer text-xs font-semibold">Cómo se afinó contra la referencia (vueltas de comparación)</summary>
          <p className="mt-2 text-[11px] text-text-muted">Tu PC comparó su reel con el original segundo a segundo, anotó las diferencias más grandes y corrigió. Así llegó a lo que ves.</p>
          <div className="mt-2 max-h-72 overflow-y-auto"><Md texto={c.notas} /></div></details>}
        {/* Configuración del estilo (2026-11-19): qué quiso Byron de la referencia, a qué cuentas aplica; editable */}
        <div className="mt-3 rounded-lg border border-border p-3">
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <p className="text-xs font-semibold">Configuración del estilo <Ayuda termino="configuracion_estilo" /></p>
            <span className="text-[10px] text-text-muted">Cuentas: {c.cuentas?.length ? c.cuentas.map((id) => marcas.find((m) => m.id === id)?.nombre || 'marca borrada').join(', ') : 'todas'}</span>
            <button type="button" onClick={() => setEditando(true)} className="ml-auto rounded-lg border border-border px-2 py-1 text-[11px]">{cfg ? 'Editar configuración' : 'Configurar'}</button>
          </div>
          {cfg ? (
            <div className="grid gap-1 text-[11px] sm:grid-cols-2">
              {CAMPOS_ESTILO.filter((k) => cfg.campos[k.clave]).map((k) => <p key={k.clave}><b>{k.titulo}</b>{cfg.campos[k.clave].modo ? ` · ${modoTxt(cfg.campos[k.clave].modo)}` : ''}{cfg.campos[k.clave].texto ? `: ${cfg.campos[k.clave].texto}` : ''}</p>)}
              {cfg.no_copiar && <p className="text-red-700 sm:col-span-2"><b>No copiar:</b> {cfg.no_copiar}</p>}
              {!!cfg.tipos?.length && <p className="sm:col-span-2"><b>Tipo de contenido:</b> {cfg.tipos.join(', ')}</p>}
              {cfg.notas && <details className="sm:col-span-2"><summary className="cursor-pointer font-medium">Notas</summary><p className="mt-1 whitespace-pre-line text-text-muted">{cfg.notas}</p></details>}
            </div>
          ) : c.indicaciones ? <p className="text-[11px]"><b>Lo que se pidió al crearlo:</b> <span className="text-text-muted">{c.indicaciones}</span></p>
            : <p className="text-[11px] text-text-muted">Sin configuración: tu PC lo hizo copiando la referencia con la regla de fidelidad.</p>}
          {cfg && <p className="mt-1 text-[10px] text-text-muted">Al cambiarla se guarda en la ficha y en el encargo; el kit ya hecho cambia cuando pulsas «Rehacer el estilo». Las cuentas valen desde ya.</p>}
        </div>
        {editando && <PanelEstilo kit={c.kit === 'carrusel' ? 'carrusel' : 'reel'} titulo={`Configuración de «${f.nombre}»`} inicial={cfg || { campos: {}, cuentas: c.cuentas || [], notas: c.indicaciones }} marcas={marcas}
          referencia={c.referencia_nombre} onCerrar={() => setEditando(false)} textoBoton="Guardar configuración"
          onEnviar={async (nueva) => { await accion('configurar_estilo', 'Configuración guardada', { configuracion: nueva }); setEditando(false) }} />}

        {voz && (
          <div className="mt-3 grid gap-2 rounded-lg border border-border p-3 sm:grid-cols-[1fr_2fr_90px_auto]">
            <label className="block text-[11px] text-text-muted">Voz de narración
              <select className={campo} value={ajuste.voz} onChange={(e) => setAjuste({ ...ajuste, voz: e.target.value })}>{!ajuste.voz && <option value="">(la de cada personaje)</option>}{VOCES.map((v) => <option key={v}>{v}</option>)}</select></label>
            <label className="block text-[11px] text-text-muted">Cómo se le pide
              <input className={campo} value={ajuste.tono} onChange={(e) => setAjuste({ ...ajuste, tono: e.target.value })} maxLength={200} /></label>
            <label className="block text-[11px] text-text-muted">Duración (s)
              <input type="number" min={15} max={150} className={campo} value={ajuste.duracion_s || ''} onChange={(e) => setAjuste({ ...ajuste, duracion_s: Number(e.target.value) })} /></label>
            <button type="button" disabled={!!ocupado} onClick={() => accion('ajustar_voz_estilo', 'Listo: el próximo reel de este estilo usa estos ajustes', { voz: ajuste.voz, tono: ajuste.tono, duracion_s: ajuste.duracion_s })}
              className="inline-flex items-center justify-center gap-1 self-end rounded-lg border border-border px-3 py-1.5 text-xs">{ocupado === 'ajustar_voz_estilo' ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />} Guardar</button>
            <p className="text-[10px] text-text-muted sm:col-span-4">La voz se eligió por el tono y la energía del original (no se oye aquí): pruébala en un reel y cámbiala si no coincide.</p>
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
          {estado === 'por_aprobar' && <button type="button" disabled={!!ocupado} onClick={() => accion('aprobar_estilo', `«${f.nombre}» ya se puede usar`)} className="inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white"><Check size={13} /> Aprobar</button>}
          {estado === 'aprobado' && <button type="button" disabled={!!ocupado} onClick={() => confirm(`¿Retirar «${f.nombre}»? Deja de ofrecerse y de entrar en la agenda; sus reels ya hechos no cambian.`) && accion('retirar_estilo', 'Estilo retirado')} className="rounded-lg border border-border px-3 py-1.5 text-xs">Retirar</button>}
          {estado === 'retirado' && <button type="button" disabled={!!ocupado} onClick={() => accion('reactivar_estilo', 'Estilo reactivado')} className="rounded-lg border border-border px-3 py-1.5 text-xs">Reactivar</button>}
          {c.referencia_url && ['aprobado', 'por_aprobar', 'error', 'retirado'].includes(estado) && <button type="button" disabled={!!ocupado} onClick={() => confirm('Tu PC vuelve a crear el estilo desde su referencia (tarda alrededor de una hora) y reemplaza su kit. ¿Seguir?') && accion('reintentar_estilo', 'Vuelve a la cola de tu PC')} className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs"><RotateCcw size={12} /> Rehacer el estilo</button>}
          {c.kit_url && <a href={c.kit_url} className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs"><Download size={12} /> Bajar el kit</a>}
        </div>
      </div>
    </div>
  )
}

export function EstilosBiblioteca({ items, busca, recargar }: { items: FilaEstilo[]; busca: string; recargar: () => void }) {
  const [abierto, setAbierto] = useState('')
  const marcas = useMemo(() => marcasDeContenido(items.filter((i) => i.tipo === 'marca') as never), [items])
  const [rec, setRec] = useState<Recientes>({})
  const cargarRec = useCallback(() => { acaFetch<{ estilos: Recientes }>('/api/marketing/estudio', { body: { accion: 'voz_estilos' } }).then((r) => setRec(r.estilos || {})).catch(() => undefined) }, [])
  useEffect(() => { cargarRec() }, [cargarRec])
  const q = busca.trim().toLowerCase()
  const estilos = useMemo(() => items.filter((i) => i.tipo === 'estilo' && i.contenido?.id_estilo && (!q || `${i.nombre} ${i.descripcion || ''}`.toLowerCase().includes(q))), [items, q])
  const reels = estilos.filter((e) => e.contenido.kit !== 'carrusel'), carruseles = estilos.filter((e) => e.contenido.kit === 'carrusel')
  const orden = (a: FilaEstilo, b: FilaEstilo) => (a.contenido.estado === 'aprobado' ? 0 : a.contenido.estado === 'retirado' ? 2 : 1) - (b.contenido.estado === 'aprobado' ? 0 : b.contenido.estado === 'retirado' ? 2 : 1) || a.nombre.localeCompare(b.nombre, 'es')
  const lecturas = useMemo(() => lecturasEstilos(reels.map((e): EstiloLeido => ({ id: e.contenido.id_estilo!, nombre: e.nombre, estado: e.contenido.estado, referencia_url: e.contenido.referencia_url, voz: e.contenido.voz, recientes: rec[e.contenido.id_estilo!] }))), [reels, rec])
  const ficha = estilos.find((e) => e.id === abierto)
  const Tarjeta = ({ f }: { f: FilaEstilo }) => {
    const c = f.contenido, e = ESTADO[c.estado || ''], r = rec[c.id_estilo || '']
    return (
      <div className={`flex gap-2 rounded-lg border bg-white p-2 ${c.estado === 'retirado' ? 'opacity-60' : ''} border-border`}>
        <VistaEstilo nombre={f.nombre} medios={{ referencia: c.referencia_url || c.referencia_urls?.[0], ejemplo: c.ejemplo_url || c.ejemplo_urls?.[0] }} className="w-20 flex-none self-start">
        <button type="button" onClick={() => setAbierto(f.id)} className="relative w-20 flex-none overflow-hidden rounded bg-black" aria-label={`Abrir la ficha de ${f.nombre}`}>
          {c.portada_url || f.preview_url ? <img src={c.portada_url || f.preview_url || ''} alt="" className="aspect-[9/16] w-full object-cover" /> : <div className="aspect-[9/16] w-full" />}
          <PlayCircle size={18} className="absolute bottom-1 right-1 text-white drop-shadow" /></button>
        </VistaEstilo>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="text-[11px] font-medium leading-tight">{f.nombre}</p>
          <span className={`w-fit rounded-full border px-1.5 py-0.5 text-[9px] ${e?.clase || ''}`}>{e?.texto || c.estado}{c.estado === 'creando' && c.progreso ? ` · ${c.progreso.slice(0, 40)}` : ''}</span>
          <p className="line-clamp-2 text-[10px] leading-snug text-text-muted">{c.voz?.resumen || f.descripcion}</p>
          {!c.voz && c.kit !== 'carrusel' && <p className="text-[10px] text-amber-700">Sin voz analizada</p>}
          {!!c.cuentas?.length && <p className="text-[10px] text-text-muted">Solo en: {c.cuentas.map((id) => marcas.find((m) => m.id === id)?.corto).filter(Boolean).join(', ')}</p>}
          {r && r.con_formula > 0 && r.n >= 3 && <p className="text-[10px] text-red-700">{r.con_formula} de {r.n} cierran con la fórmula de la marca</p>}
          <div className="mt-auto flex flex-wrap gap-1 pt-1">
            <button type="button" onClick={() => setAbierto(f.id)} className="rounded-md bg-accent px-2 py-0.5 text-[10px] text-white">Abrir ficha</button>
            {c.referencia_url && <a href={c.referencia_url} target="_blank" rel="noreferrer" className="rounded-md border border-border px-1.5 py-0.5 text-[10px]">Referencia</a>}
          </div>
        </div>
      </div>
    )
  }
  return (
    <div className="grid gap-3">
      <Lecturas items={lecturas} titulo="¿Qué me dicen mis estilos?" className="rounded-xl border border-border bg-white" />
      <div><p className="mb-2 text-xs font-semibold">Estilos de reel · {reels.length}</p>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{[...reels].sort(orden).map((f) => <Tarjeta key={f.id} f={f} />)}</div></div>
      {carruseles.length > 0 && (
        <details className="rounded-lg border border-border p-3"><summary className="cursor-pointer text-xs font-semibold">Estilos de carrusel · {carruseles.length}</summary>
          <div className="mt-2 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{[...carruseles].sort(orden).map((f) => <Tarjeta key={f.id} f={f} />)}</div></details>)}
      {ficha && <Ficha f={ficha} marcas={marcas} rec={rec[ficha.contenido.id_estilo || '']} onCerrar={() => setAbierto('')} onCambio={() => { recargar(); cargarRec() }} />}
    </div>
  )
}
