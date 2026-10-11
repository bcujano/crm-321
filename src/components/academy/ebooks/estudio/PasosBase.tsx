'use client'

// Estudio de ebooks PRO · pestañas de base: Idea, Esquema e Investigación (datos con fuente).
import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, CheckCheck, ExternalLink, Plus, Sparkles, Trash2 } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { dinero } from '@/lib/academy/precios'
import { ESTILOS_LANDING } from '@/lib/academy/tipos'
import { NIVELES_LIBRO, type Brief, type Hecho } from '@/lib/ebook/estudio/tipos'
import { guiaDeVoz } from '@/lib/ebook/estudio/humanidad'
import { boton, botonSec, campo, tarjeta, usd, type Ctx } from './ctx'

// Tipos de libro: puntos de partida que rellenan nivel, extensión, tono e ilustraciones. Todo se puede cambiar después.
export const PLANTILLAS_LIBRO: { id: string; nombre: string; para: string; cambios: Partial<Brief> }[] = [
  { id: 'imán', nombre: 'Imán de clientes', para: 'Libro corto y útil que regalas a cambio de datos de contacto.', cambios: { nivel: 2, capitulos: 4, tono: 'cercano', imagenes: false } },
  { id: 'guia', nombre: 'Guía práctica', para: 'Un método paso a paso con ejercicios y listas de verificación.', cambios: { nivel: 3, capitulos: 7, tono: 'cercano', imagenes: false } },
  { id: 'manual', nombre: 'Manual profesional', para: 'Más serio: datos con fuente, tablas y casos para quien decide con números.', cambios: { nivel: 3, capitulos: 9, tono: 'profesional', imagenes: false } },
  { id: 'autoridad', nombre: 'Obra de autoridad', para: 'Libro para vender en Amazon: profundo, ilustrado, con glosario y archivos KDP.', cambios: { nivel: 4, capitulos: 10, tono: 'inspirador', imagenes: true } },
]

export function PasoIdea({ ctx, armar }: { ctx: Ctx; armar: () => void }) {
  const { libro, est } = ctx
  const f = libro.brief, nivel = NIVELES_LIBRO[f.nivel].nombre
  const set = <K extends keyof Brief>(k: K, v: Brief[K]) => ctx.editar({ brief: { ...f, [k]: v } })
  const L = (t: string, hijo: React.ReactNode, ayuda?: string) => <label className="grid gap-1 text-xs text-text-muted"><span className="inline-flex items-center gap-1">{t} {ayuda ? <Ayuda termino={ayuda} /> : null}</span>{hijo}</label>
  const tiene = !!libro.esquema
  return (
    <div className={`${tarjeta} grid gap-3`}>
      {!tiene && (
        <div>
          <p className="mb-1.5 text-xs font-semibold text-text-muted">Empieza desde un tipo de libro (puedes cambiarlo todo después)</p>
          <div className="grid gap-2 sm:grid-cols-4">{PLANTILLAS_LIBRO.map((p) => <button key={p.id} type="button" onClick={() => ctx.editar({ brief: { ...f, ...p.cambios } })} className="rounded-lg border border-border p-2.5 text-left hover:border-accent"><b className="text-xs">{p.nombre}</b><span className="mt-0.5 block text-[11px] leading-snug text-text-muted">{p.para}</span></button>)}</div>
        </div>
      )}
      {L('Tema del libro', <textarea className={campo} rows={2} value={f.tema} onChange={(e) => set('tema', e.target.value)} />)}
      <div className="grid gap-3 sm:grid-cols-2">
        {L('¿Para quién es?', <input className={campo} value={f.publico} onChange={(e) => set('publico', e.target.value)} placeholder="Ej.: familias que quieren construir su casa" />)}
        {L('¿Qué logra el lector al terminar?', <input className={campo} value={f.promesa} onChange={(e) => set('promesa', e.target.value)} placeholder="Ej.: sabrá qué presupuestar y qué errores evitar" />)}
      </div>
      {L('Tu experiencia y datos propios', <textarea className={campo} rows={6} value={f.datos_propios} onChange={(e) => set('datos_propios', e.target.value)} placeholder="Casos reales de tus proyectos, cifras que tú conoces, errores que has visto, tu método. Esto es lo que hace único el libro; sin esto la IA solo puede explicar ideas generales." />, 'ebook_datos_propios')}
      <div className="grid gap-3 sm:grid-cols-4">
        {L('Nivel', <select className={campo} value={f.nivel} onChange={(e) => set('nivel', Number(e.target.value) as 2)}>{([2, 3, 4] as const).map((n) => <option key={n} value={n}>{NIVELES_LIBRO[n].nombre}</option>)}</select>, 'ebook_nivel')}
        {L('Capítulos', <input className={campo} type="number" min={4} max={12} value={f.capitulos} onChange={(e) => set('capitulos', Number(e.target.value))} />)}
        {L('Tono', <select className={campo} value={f.tono} onChange={(e) => set('tono', e.target.value as Brief['tono'])}><option value="cercano">Cercano</option><option value="profesional">Profesional</option><option value="inspirador">Inspirador</option></select>)}
        {L('Estilo visual', <select className={campo} value={f.estilo} onChange={(e) => set('estilo', e.target.value)}>{ESTILOS_LANDING.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}</select>)}
      </div>
      <p className="text-xs text-text-muted">{NIVELES_LIBRO[f.nivel].resumen}</p>
      <div className="grid gap-3 sm:grid-cols-3">
        {L('Autor', <input className={campo} value={f.autor_nombre} onChange={(e) => set('autor_nombre', e.target.value)} />)}
        {L('Cargo del autor', <input className={campo} value={f.autor_titulo} onChange={(e) => set('autor_titulo', e.target.value)} />)}
        {L('Texto del botón final', <input className={campo} value={f.cta_texto} onChange={(e) => set('cta_texto', e.target.value)} placeholder="Ej.: Cotiza tu proyecto" />)}
      </div>
      {L('Biografía corta del autor', <textarea className={campo} rows={2} value={f.autor_bio} onChange={(e) => set('autor_bio', e.target.value)} />)}
      {L('Enlace del botón final (opcional; si no, WhatsApp)', <input className={campo} value={f.cta_url} onChange={(e) => set('cta_url', e.target.value)} placeholder="https://" />)}
      <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={f.imagenes} onChange={(e) => set('imagenes', e.target.checked)} />Ilustración de apertura en cada capítulo (IA, {dinero(est.imagen_usd)} cada una)</label>
      <details className="rounded-lg border border-border bg-surface-alt p-3" open={!!libro.extras?.pro?.voz?.muestras}>
        <summary className="cursor-pointer text-sm font-semibold">Tu voz: para que el libro suene a ti {libro.extras?.pro?.voz?.muestras ? '· cargada' : ''} <Ayuda termino="ebook_voz" /></summary>
        <p className="mt-1.5 text-xs text-text-muted">Pega 2 o 3 textos que escribiste tú (un correo largo, una publicación, la transcripción de un audio). El sistema mide cómo escribes (largo de las frases, expresiones, cómo tratas al lector) y la IA lo imita al redactar. Mínimo unas 120 palabras; mejor 500 o más.</p>
        <textarea className={`${campo} mt-2`} rows={7} maxLength={9000} value={libro.extras?.pro?.voz?.muestras || ''} onChange={(e) => ctx.editar({ pro: { voz: { muestras: e.target.value } } })} placeholder="Pega aquí tus textos…" />
        {(() => {
          const g = guiaDeVoz(libro.extras?.pro?.voz?.muestras || '')
          if (!g) return <p className="mt-1.5 text-[11px] text-text-muted">{(libro.extras?.pro?.voz?.muestras || '').trim() ? 'Todavía es muy corto para medir tu estilo.' : 'Sin textos todavía: el libro se redacta con una voz neutra.'}</p>
          return <p className="mt-1.5 text-[11px] text-text-muted">Tu estilo: frases de <b>{g.largo_frase}</b> palabras en promedio ({g.frases_cortas} % cortas), trato de <b>{g.persona}</b>{g.expresiones.length ? <>, expresiones tuyas: {g.expresiones.slice(0, 4).map((x) => `«${x}»`).join(', ')}</> : null}.</p>
        })()}
      </details>
      <p className="text-xs text-text-muted">Costo estimado del libro completo ({nivel}): entre <b>{usd(est.completo.tipico_usd)}</b> y <b>{usd(est.completo.maximo_usd)}</b>, contando esquema, búsqueda de datos, capítulos y textos finales. Cada paso te muestra su costo antes de hacerlo. Los cambios se guardan solos.</p>
      <div className="flex flex-wrap gap-2">
        <button className={boton} disabled={f.tema.trim().length < 8 || !!ctx.ocupado} onClick={armar}><Sparkles size={13} />{tiene ? 'Rehacer el esquema' : 'Armar el esquema'} ({usd(est.plan.tipico_usd)})</button>
      </div>
      {tiene && <p className="text-xs text-amber-700">Rehacer el esquema borra los capítulos y datos ya generados. Antes puedes guardar una versión en la pestaña Publicar.</p>}
    </div>
  )
}

export function PasoEsquema({ ctx }: { ctx: Ctx }) {
  const e = ctx.libro.esquema!
  const cap = (i: number, k: 'titulo' | 'objetivo' | 'pregunta' | 'dato_a_buscar' | 'caso', v: string) =>
    ctx.editar({ esquema: { ...e, capitulos: e.capitulos.map((c, j) => (j === i ? { ...c, [k]: v } : c)) }, ...(k === 'titulo' ? { capitulos: ctx.libro.capitulos.map((c, j) => (j === i ? { ...c, titulo: v } : c)) } : {}) })
  return (
    <div className="grid gap-3">
      <div className={`${tarjeta} grid gap-2`}>
        <input className={`${campo} font-semibold`} value={e.titulo} onChange={(x) => ctx.editar({ esquema: { ...e, titulo: x.target.value } })} aria-label="Título del libro" />
        <input className={campo} value={e.subtitulo} onChange={(x) => ctx.editar({ esquema: { ...e, subtitulo: x.target.value } })} aria-label="Subtítulo" placeholder="Subtítulo (la promesa en una línea)" />
      </div>
      <p className="text-xs text-text-muted">Cambia el orden con las flechas, agrega o quita capítulos. Si un capítulo ya estaba redactado, su texto se mueve con él. Los datos investigados siguen a su capítulo.</p>
      {e.capitulos.map((c, i) => (
        <div key={i} className="grid gap-2 rounded-xl border border-border bg-white p-4">
          <div className="flex items-center gap-2"><span className="text-xs font-semibold text-accent">{String(i + 1).padStart(2, '0')}</span><input className={`${campo} font-medium`} value={c.titulo} onChange={(x) => cap(i, 'titulo', x.target.value)} />
            <button title="Subir" disabled={i === 0} className="px-1 text-text-muted disabled:opacity-30" onClick={() => ctx.estructura.mover(i, -1)}><ArrowUp size={14} /></button>
            <button title="Bajar" disabled={i === e.capitulos.length - 1} className="px-1 text-text-muted disabled:opacity-30" onClick={() => ctx.estructura.mover(i, 1)}><ArrowDown size={14} /></button>
            {e.capitulos.length > 3 && <button title="Quitar capítulo" className="text-text-muted hover:text-red-600" onClick={() => { if (confirm(`¿Quitar el capítulo «${c.titulo}»? Se borran su texto y sus datos.`)) ctx.estructura.quitar(i) }}><Trash2 size={14} /></button>}</div>
          <label className="grid gap-0.5 text-[11px] text-text-muted">Qué logra el lector<input className={campo} value={c.objetivo} onChange={(x) => cap(i, 'objetivo', x.target.value)} /></label>
          <label className="grid gap-0.5 text-[11px] text-text-muted">Pregunta que responde<input className={campo} value={c.pregunta} onChange={(x) => cap(i, 'pregunta', x.target.value)} /></label>
          <label className="grid gap-0.5 text-[11px] text-text-muted"><span className="inline-flex items-center gap-1">Dato público que lo respaldaría (se busca en Investigación) <Ayuda termino="ebook_dato_verificado" /></span><input className={campo} value={c.dato_a_buscar} onChange={(x) => cap(i, 'dato_a_buscar', x.target.value)} placeholder="Déjalo vacío si no hace falta" /></label>
          <label className="grid gap-0.5 text-[11px] text-text-muted"><span className="inline-flex items-center gap-1">Idea de caso <Ayuda termino="ebook_caso_ilustrativo" /></span><input className={campo} value={c.caso} onChange={(x) => cap(i, 'caso', x.target.value)} /></label>
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        {e.capitulos.length < 14 && <button className={botonSec} onClick={ctx.estructura.agregar}><Plus size={13} />Agregar capítulo</button>}
        <button className={boton} onClick={() => ctx.ir('datos')}>Seguir a la investigación</button>
      </div>
    </div>
  )
}

const estadoDato = (h: Hecho) => (h.verificado === true ? 'ok' : h.verificado === false ? 'no' : 'sin')

export function PasoDatos({ ctx }: { ctx: Ctx }) {
  const { libro, est } = ctx
  const esq = libro.esquema!, hechos = libro.hechos || []
  const [nuevo, setNuevo] = useState({ capitulo: 0, dato: '', valor: '', unidad: '', anio: '', fuente: '', url: '' })
  const [capFiltro, setCapFiltro] = useState('')
  const [estFiltro, setEstFiltro] = useState('')
  const [lote, setLote] = useState(false)
  const resumen = useMemo(() => ({ total: hechos.length, aprobados: hechos.filter((h) => h.aprobado).length, ok: hechos.filter((h) => estadoDato(h) === 'ok').length, sin: hechos.filter((h) => estadoDato(h) === 'sin').length, pendientesDeAprobar: hechos.filter((h) => !h.aprobado && estadoDato(h) === 'ok').length }), [hechos])
  const conBusqueda = esq.capitulos.map((c, i) => (c.dato_a_buscar && !hechos.some((h) => h.capitulo === i) ? i : -1)).filter((i) => i >= 0)
  const buscar = (i: number) => ctx.post({ accion: 'investigar', capitulo: i }, `Buscando datos para el capítulo ${i + 1}`, est.investigar_uno).then((r) => { if (r) ctx.avisar(`Se encontraron ${(r as { encontrados?: number }).encontrados ?? 0} datos. Revísalos y aprueba los que quieras usar.`) })
  const todos = async () => {
    if (!confirm(`Buscar datos en ${conBusqueda.length} capítulos.\nCosto típico ${usd(est.investigar_uno.tipico_usd * conBusqueda.length)} (máximo ${usd(est.investigar_uno.maximo_usd * conBusqueda.length)}). ¿Seguir?`)) return
    setLote(true)
    for (const i of conBusqueda) { const r = await ctx.post({ accion: 'investigar', capitulo: i }, `Buscando datos para el capítulo ${i + 1}`, est.investigar_uno, true); if (!r) break }
    setLote(false); ctx.avisar('Búsqueda terminada. Revisa y aprueba los datos que quieras usar.')
  }
  const guardar = (h: Hecho[]) => ctx.editar({ hechos: h })
  return (
    <div className="grid gap-4">
      <p className="rounded-lg bg-surface px-3 py-2 text-xs text-text-muted">Aquí se buscan cifras reales con su fuente. <b>Solo lo que apruebes</b> podrá aparecer como cifra o gráfico; cualquier número que la IA escriba por su cuenta se borra del texto. Si no hay datos, el libro se escribe sin estadísticas: es mejor que inventarlas.</p>
      <div className={`${tarjeta} flex flex-wrap items-center gap-x-6 gap-y-2 !p-4`}>
        <span className="text-sm"><b>{resumen.aprobados}</b> aprobados de {resumen.total}</span>
        <span className="text-xs text-emerald-700">{resumen.ok} verificados en la página</span>
        <span className="text-xs text-amber-700">{resumen.sin} sin comprobar</span>
        <div className="ml-auto flex flex-wrap gap-2">
          {resumen.pendientesDeAprobar > 0 && <button className={botonSec} onClick={() => guardar(hechos.map((h) => (estadoDato(h) === 'ok' ? { ...h, aprobado: true } : h)))}><CheckCheck size={13} />Aprobar los {resumen.pendientesDeAprobar} verificados</button>}
          {conBusqueda.length > 0 && <button className={boton} disabled={!!ctx.ocupado || lote} onClick={todos}><Sparkles size={13} />Buscar en los {conBusqueda.length} capítulos pendientes ({usd(est.investigar_uno.tipico_usd * conBusqueda.length)})</button>}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <select className={`${campo} !w-auto`} value={capFiltro} onChange={(e) => setCapFiltro(e.target.value)} aria-label="Capítulo"><option value="">Todos los capítulos</option>{esq.capitulos.map((c, i) => <option key={i} value={i}>{String(i + 1).padStart(2, '0')} {c.titulo.slice(0, 40)}</option>)}</select>
        <select className={`${campo} !w-auto`} value={estFiltro} onChange={(e) => setEstFiltro(e.target.value)} aria-label="Estado del dato"><option value="">Cualquier estado</option><option value="ok">Verificados</option><option value="sin">Sin comprobar</option><option value="no">No aparecen en la página</option><option value="apr">Aprobados</option><option value="nap">Sin aprobar</option></select>
      </div>
      {esq.capitulos.map((c, i) => {
        if (capFiltro && Number(capFiltro) !== i) return null
        const mios = hechos.filter((h) => h.capitulo === i && (!estFiltro || (estFiltro === 'apr' ? h.aprobado : estFiltro === 'nap' ? !h.aprobado : estadoDato(h) === estFiltro)))
        return (
          <div key={i} className="rounded-xl border border-border bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div><span className="text-xs font-semibold text-accent">{String(i + 1).padStart(2, '0')}</span> <span className="text-sm font-medium">{c.titulo}</span>{c.dato_a_buscar && <p className="text-xs text-text-muted">Busca: {c.dato_a_buscar}</p>}</div>
              {c.dato_a_buscar && <button className={botonSec} disabled={!!ctx.ocupado || lote} onClick={() => buscar(i)}><Sparkles size={13} />{hechos.some((h) => h.capitulo === i) ? 'Buscar de nuevo' : 'Buscar datos'} ({usd(est.investigar_uno.tipico_usd)})</button>}
            </div>
            {mios.map((h) => (
              <label key={h.id} className="mt-2 flex items-start gap-2 rounded-lg border border-border p-2.5 text-xs">
                <input type="checkbox" className="mt-0.5" checked={h.aprobado} onChange={(e) => guardar(hechos.map((x) => (x.id === h.id ? { ...x, aprobado: e.target.checked } : x)))} />
                <span className="flex-1"><b>{h.valor}{h.unidad ? ` ${h.unidad}` : ''}</b> — {h.dato} ({h.anio || 's/f'})<br /><span className="text-text-muted">{h.fuente}</span> <a href={h.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 text-accent underline">ver fuente<ExternalLink size={10} /></a>
                  <span className={`ml-2 rounded-full px-1.5 py-0.5 text-[10px] ${h.verificado === true ? 'bg-emerald-50 text-emerald-700' : h.verificado === false ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'}`}>{h.verificado === true ? 'Verificado en la página' : h.verificado === false ? 'No aparece en la página' : 'Sin comprobar: míralo tú'}</span></span>
                <button type="button" title="Quitar" className="text-text-muted hover:text-red-600" onClick={(ev) => { ev.preventDefault(); guardar(hechos.filter((x) => x.id !== h.id)) }}><Trash2 size={12} /></button>
              </label>
            ))}
          </div>
        )
      })}
      <div className={tarjeta}>
        <h4 className="text-sm font-semibold">Agregar un dato que tú conoces</h4>
        <div className="mt-2 grid gap-2 sm:grid-cols-4">
          <select className={campo} value={nuevo.capitulo} onChange={(e) => setNuevo({ ...nuevo, capitulo: Number(e.target.value) })}>{esq.capitulos.map((c, i) => <option key={i} value={i}>{String(i + 1).padStart(2, '0')} {c.titulo.slice(0, 30)}</option>)}</select>
          <input className={`${campo} sm:col-span-3`} placeholder="Qué mide" value={nuevo.dato} onChange={(e) => setNuevo({ ...nuevo, dato: e.target.value })} />
          <input className={campo} placeholder="Valor (ej. 37 %)" value={nuevo.valor} onChange={(e) => setNuevo({ ...nuevo, valor: e.target.value })} />
          <input className={campo} placeholder="Año" value={nuevo.anio} onChange={(e) => setNuevo({ ...nuevo, anio: e.target.value })} />
          <input className={campo} placeholder="Fuente (nombre)" value={nuevo.fuente} onChange={(e) => setNuevo({ ...nuevo, fuente: e.target.value })} />
          <input className={campo} placeholder="Enlace https://" value={nuevo.url} onChange={(e) => setNuevo({ ...nuevo, url: e.target.value })} />
        </div>
        <button className={`${boton} mt-2`} disabled={!nuevo.dato || !nuevo.valor || !nuevo.fuente || !/^https:\/\//.test(nuevo.url)} onClick={() => { guardar([...hechos, { ...nuevo, id: `m-${Date.now().toString(36)}`, aprobado: true, verificado: null }]); setNuevo({ ...nuevo, dato: '', valor: '', anio: '', fuente: '', url: '' }) }}><Plus size={12} />Agregar</button>
      </div>
      <div><button className={boton} onClick={() => ctx.ir('escribir')}>Seguir a escribir</button></div>
    </div>
  )
}
