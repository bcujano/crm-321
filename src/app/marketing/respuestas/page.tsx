'use client'

// MARKETING → RESPUESTAS EN REDES (Byron, 2026-10-28: «como pasa en 321, ahora en Byron Cujano, AiUDA y La Chochería»). La ficha de
// voz de cada marca, el interruptor para encenderla, una prueba que nunca envía y lo que el agente respondió en 7 días. Ver docs/43.
import { useCallback, useEffect, useState } from 'react'
import { Loader2, Play, Save } from 'lucide-react'
import { PageHeader } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import ListaPro from '@/components/ListaPro'
import RevisionRedes from './RevisionRedes'
import { acaFetch } from '@/lib/academy/cliente'
import { toast } from '@/lib/toast'
import type { Lectura } from '@/lib/hoy-lectura'
import type { Canal, FichaRedes, MarcaRedes } from '@/lib/redes-respuestas'
import type { ConteoRedes } from '@/lib/lecturas-redes'

const campo = 'w-full rounded-lg border border-border bg-white px-3 py-2 text-sm'
const CANAL: Record<Canal, string> = { IG_CMT: 'Comentario en Instagram', FB_CMT: 'Comentario en Facebook', IG_DM: 'Mensaje directo de Instagram', FB_DM: 'Mensaje de Messenger' }
const EVENTO: Record<string, string> = { respuesta: 'Respondió', ignorado: 'No respondió', fallo: 'Meta lo rechazó' }
const lineas = (xs?: string[]) => (xs || []).join('\n')
const aLista = (t: string) => t.split('\n').map((x) => x.trim()).filter(Boolean)
interface Reciente { marca: string; evento: string; cuando: string; texto: string; respuesta: string }
interface Prueba { respuesta?: string; quitado?: string[]; avisar?: boolean; motivo?: string; crudo?: string }

export default function RespuestasRedesPage() {
  const [marcas, setMarcas] = useState<MarcaRedes[]>([])
  const [conteos, setConteos] = useState<ConteoRedes[]>([])
  const [recientes, setRecientes] = useState<Reciente[]>([])
  const [lecturas, setLecturas] = useState<Lectura[]>([])
  const [sel, setSel] = useState('')
  const [ficha, setFicha] = useState<FichaRedes | null>(null)
  const [prueba, setPrueba] = useState<{ canal: Canal; texto: string; publicacion: string }>({ canal: 'IG_CMT', texto: '', publicacion: '' })
  const [resultado, setResultado] = useState<Prueba | null>(null)
  const [ocupado, setOcupado] = useState('')

  const cargar = useCallback(async () => {
    try {
      const r = await acaFetch<{ marcas: MarcaRedes[]; conteos: ConteoRedes[]; recientes: Reciente[]; lecturas: Lectura[] }>('/api/marketing/redes')
      setMarcas(r.marcas); setConteos(r.conteos); setRecientes(r.recientes); setLecturas(r.lecturas)
      setSel((s) => s || r.marcas[0]?.id || '')
    } catch (e) { toast.error((e as Error).message) }
  }, [])
  useEffect(() => { cargar() }, [cargar])
  const marca = marcas.find((m) => m.id === sel)
  useEffect(() => { setFicha(marca ? { ...marca.redes } : null); setResultado(null) }, [marca])

  async function guardar(cambios?: Partial<FichaRedes>) {
    if (!marca || !ficha) return
    const redes = { ...ficha, ...cambios }
    setOcupado('guardar')
    try {
      await acaFetch('/api/marketing/redes', { body: { accion: 'guardar', id: marca.id, redes } })
      toast.success(cambios?.activo !== undefined ? (cambios.activo ? `${marca.nombre}: respuestas encendidas` : `${marca.nombre}: respuestas apagadas`) : 'Ficha guardada')
      await cargar()
    } catch (e) { toast.error((e as Error).message) }
    setOcupado('')
  }

  async function probar() {
    if (!marca || !prueba.texto.trim()) return
    setOcupado('probar'); setResultado(null)
    try {
      const r = await acaFetch<Prueba>('/api/meta/responder', { body: { cuenta_id: marca.redes.pagina_id, canal: prueba.canal, texto: prueba.texto, publicacion: prueba.publicacion, probar: true } })
      setResultado(r)
    } catch (e) { toast.error((e as Error).message) }
    setOcupado('')
  }

  const k = conteos.find((c) => c.marca_id === sel)
  const set = (c: Partial<FichaRedes>) => setFicha((f) => (f ? { ...f, ...c } : f))

  return (
    <div>
      <PageHeader eyebrow="Marketing" title="Respuestas en redes" subtitle="El agente que contesta los comentarios y mensajes de cada marca con su propia voz. Pruébalo aquí antes de encenderlo: la prueba nunca envía nada." />
      <Lecturas items={lecturas} titulo="¿Qué hacer con las respuestas?" />

      <div className="mb-4 flex flex-wrap items-center gap-1.5">
        <span className="text-xs font-medium text-text-muted">Marca <Ayuda termino="respuestas_redes" /></span>
        {marcas.map((m) => (
          <button key={m.id} type="button" onClick={() => setSel(m.id)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs ${sel === m.id ? 'border-accent text-accent' : 'border-border text-text-muted'}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${m.redes.activo ? 'bg-emerald-500' : 'bg-gray-300'}`} />{m.nombre}
          </button>
        ))}
      </div>

      {marca && ficha && (
        <div className="mb-8 grid gap-4 lg:grid-cols-[1.3fr_1fr]">
          <section className="grid gap-3 rounded-xl border border-border bg-white p-4">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold">{marca.nombre}</h2>
              <span className="text-xs text-text-muted">{marca.redes.ig_usuario ? `@${marca.redes.ig_usuario} · ` : ''}Facebook e Instagram</span>
              <label className="ml-auto inline-flex items-center gap-2 text-sm">
                <input type="checkbox" checked={marca.redes.activo} disabled={!!ocupado}
                  onChange={(e) => { if (!e.target.checked || confirm(`¿Encender las respuestas automáticas de ${marca.nombre}? Responderá de verdad a sus comentarios y mensajes.`)) guardar({ activo: e.target.checked }) }} />
                Encendida <Ayuda termino="redes_encendida" />
              </label>
            </div>
            {k && <p className="text-xs text-text-muted">Últimos 7 días: {k.respuesta} respondidos · {k.ignorado} sin responder (spam o fuera de tema) · {k.fallo} rechazados por Meta</p>}
            <p className="text-sm font-medium">Voz de la marca <Ayuda termino="redes_voz" /></p>
            <label className="grid gap-1 text-xs text-text-muted">Quién responde<textarea className={campo} rows={2} value={ficha.quien_habla} onChange={(e) => set({ quien_habla: e.target.value })} /></label>
            <label className="grid gap-1 text-xs text-text-muted">Qué hace la marca (solo hechos: lo que no esté aquí ni en la publicación, el agente no lo dice)<textarea className={campo} rows={4} value={ficha.que_hace} onChange={(e) => set({ que_hace: e.target.value })} /></label>
            <label className="grid gap-1 text-xs text-text-muted">Tono<input className={campo} value={ficha.tono} onChange={(e) => set({ tono: e.target.value })} /></label>
            <p className="text-sm font-medium">Cierre <Ayuda termino="redes_cierre" /></p>
            <label className="grid gap-1 text-xs text-text-muted">A dónde lleva a la persona<input className={campo} value={ficha.cierre} onChange={(e) => set({ cierre: e.target.value })} /></label>
            <label className="grid gap-1 text-xs text-text-muted">Únicos enlaces o números permitidos (uno por línea)<textarea className={campo} rows={2} value={lineas(ficha.enlaces)} onChange={(e) => set({ enlaces: aLista(e.target.value) })} /></label>
            <label className="grid gap-1 text-xs text-text-muted"><span>Cuándo derivar a otra marca <Ayuda termino="redes_derivar" /></span><textarea className={campo} rows={2} value={ficha.derivar || ''} onChange={(e) => set({ derivar: e.target.value })} /></label>
            <label className="grid gap-1 text-xs text-text-muted"><span>Lo que esta marca nunca dice (uno por línea) <Ayuda termino="redes_control_fijo" /></span><textarea className={campo} rows={2} value={lineas(ficha.prohibido)} onChange={(e) => set({ prohibido: aLista(e.target.value) })} /></label>
            <label className="grid gap-1 text-xs text-text-muted">Respuestas buenas de referencia (opcional, una por línea)<textarea className={campo} rows={2} value={lineas(ficha.ejemplos)} onChange={(e) => set({ ejemplos: aLista(e.target.value) })} /></label>
            <p className="text-sm font-medium">Cuando dicen que un referente no es nuestro <Ayuda termino="redes_referente" /></p>
            <label className="flex items-center gap-2 text-xs text-text-muted">
              <input type="checkbox" checked={!!ficha.referente?.activo} onChange={(e) => set({ referente: { tono: '', ejemplos: [], ...ficha.referente, activo: e.target.checked } })} />
              Responder con este tono (solo en publicaciones marcadas como referente)
            </label>
            <label className="grid gap-1 text-xs text-text-muted">Cómo responde<textarea className={campo} rows={3} value={ficha.referente?.tono || ''} onChange={(e) => set({ referente: { activo: false, ejemplos: [], ...ficha.referente, tono: e.target.value } })} /></label>
            <label className="grid gap-1 text-xs text-text-muted">Respuestas aprobadas (una por línea; la primera sale si la IA se desvía)<textarea className={campo} rows={4} value={lineas(ficha.referente?.ejemplos)} onChange={(e) => set({ referente: { activo: false, tono: '', ...ficha.referente, ejemplos: aLista(e.target.value) } })} /></label>
            <button type="button" disabled={!!ocupado} onClick={() => guardar()}
              className="inline-flex items-center justify-center gap-1.5 justify-self-start rounded-lg bg-primary px-4 py-2 text-sm text-white disabled:opacity-50">
              {ocupado === 'guardar' ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Guardar ficha</button>
          </section>

          <section className="grid content-start gap-3 rounded-xl border border-border bg-white p-4">
            <h2 className="text-base font-semibold">Probar una respuesta</h2>
            <p className="text-xs text-text-muted">Usa la ficha guardada. No se envía nada a Meta.</p>
            <select className={campo} value={prueba.canal} onChange={(e) => setPrueba({ ...prueba, canal: e.target.value as Canal })}>
              {(Object.keys(CANAL) as Canal[]).map((c) => <option key={c} value={c}>{CANAL[c]}</option>)}
            </select>
            <textarea className={campo} rows={2} placeholder="Texto de la publicación (opcional: lo único que el agente puede usar como dato)" value={prueba.publicacion} onChange={(e) => setPrueba({ ...prueba, publicacion: e.target.value })} />
            <textarea className={campo} rows={2} placeholder="Lo que escribe la persona. Ej.: ¿cuánto cuesta?" value={prueba.texto} onChange={(e) => setPrueba({ ...prueba, texto: e.target.value })} />
            <button type="button" disabled={!!ocupado || !prueba.texto.trim()} onClick={probar}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border px-4 py-2 text-sm disabled:opacity-50">
              {ocupado === 'probar' ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />} Probar</button>
            {resultado && (
              <div className="grid gap-1 rounded-lg bg-surface p-3 text-sm">
                <p className="font-medium">{resultado.respuesta ? (resultado.avisar ? 'Respondería y te avisaría:' : 'Respondería:') : 'No respondería'}</p>
                <p>{resultado.respuesta || resultado.motivo}</p>
                {!!resultado.quitado?.length && <p className="text-xs text-text-muted">Control antes de enviar: {resultado.quitado.join(' · ')}</p>}
              </div>
            )}
          </section>
        </div>
      )}

      <section>
        <h2 className="mb-2 text-base font-semibold">Lo último que hizo el agente</h2>
        <ListaPro<Reciente> id="redes-recientes" items={recientes} clave={(r) => `${r.cuando}-${r.marca}`} nombrePlural="respuestas"
          buscar={(r) => `${r.marca} ${r.texto} ${r.respuesta}`}
          filtros={[{ id: 'marca', titulo: 'Marca', botones: true, valor: (r) => r.marca }, { id: 'evento', titulo: 'Resultado', valor: (r) => EVENTO[r.evento] || r.evento }]}
          columnas={[
            { id: 'cuando', titulo: 'Cuándo', render: (r) => new Date(r.cuando).toLocaleString('es-EC', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), orden: (r) => r.cuando, ancho: '120px' },
            { id: 'marca', titulo: 'Marca', render: (r) => r.marca, ancho: '150px', ocultarMovil: true },
            { id: 'texto', titulo: 'Escribieron', render: (r) => <span className="line-clamp-2">{r.texto}</span> },
            { id: 'respuesta', titulo: 'Respuesta', render: (r) => <span className="line-clamp-2">{r.respuesta || '—'}</span> },
            { id: 'evento', titulo: 'Resultado', render: (r) => EVENTO[r.evento] || r.evento, ancho: '130px' },
          ]}
          vacio="Todavía no hay respuestas registradas: aparecen aquí cuando el agente nuevo esté encendido." />
      </section>

      <RevisionRedes />
    </div>
  )
}
