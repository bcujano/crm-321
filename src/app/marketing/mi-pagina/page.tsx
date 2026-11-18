'use client'

// Mi página: el panel de la página personal del fundador (doc 35). Solo superadmin.
// Desde aquí se controla todo lo que tiene la página: tema, textos en español e inglés, fotos, regalos, testimonios,
// cifras, secciones, cortes de calificación, precios del catálogo de AiUDA, registros y resultados.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, Copy, ExternalLink, Loader2, Plus, RefreshCw, Save, Trash2, Upload } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { directaDeDrive } from '@/lib/landings/url'
import { PageHeader, Pills } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { getAuthHeaders, useAuth } from '@/lib/auth-context'
import { toast } from '@/lib/toast'
import { TEXTOS_BASE } from '@/lib/pagina/base'
import { rutaProducto } from '@/lib/pagina/producto'
import Medicion from './Medicion'
import { formatoUSD, instalacionConDescuento } from '@/lib/pagina/precios'
import { lecturasPagina, type Metrica } from '@/lib/lecturas-pagina'
import { SECCIONES, type Ajustes, type Contenido, type Idioma, type ItemCatalogo, type Pagina, type Seccion, type Textos } from '@/lib/pagina/tipos'
import { PRODUCTOS } from '@/lib/pagina/pedidos'
import { EQUIPO, INVERSION } from '@/lib/pagina/diagnostico'

interface Visitante { id: string; created_at: string; nombre: string; telefono: string; email: string | null; empresa_nombre: string | null; ruc: string | null; ruc_verificado: boolean | null; ruc_razon_social: string | null; perfil: string; quiere_solucionar: string | null; califica: boolean; motivo: string | null; whatsapp_verificado_at: string | null; lead_id: string | null; idioma: string; utm: Record<string, string> }
interface CompraFila { id: string; created_at: string; codigo: string; monto: number; forma: string; estado: string; referencia: string; error: string | null; detalle: Record<string, unknown>; respuesta: { aviso_banco?: { motivo?: string; banco?: string } } | null; pagina_visitantes: { nombre: string; telefono: string; lead_id: string | null } | null }
interface Datos { compras: CompraFila[]; slug: string; url: string; pagina: Pagina | null; catalogo: ItemCatalogo[]; visitantes: Visitante[]; metricas: Metrica[]; temas: { id: string; nombre: string; descripcion: string }[]; verificacion_whatsapp: boolean; pixel: boolean; falta_sql?: boolean }
type Pestana = 'pagina' | 'textos' | 'contenido' | 'calificacion' | 'precios' | 'registros' | 'compras' | 'resultados'

async function api<T = unknown>(body?: unknown): Promise<T> {
  const r = await fetch('/api/pagina', { method: body ? 'POST' : 'GET', headers: { ...(await getAuthHeaders()), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error || `Error ${r.status}`)
  return j as T
}

const campo = 'w-full rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm'
const boton = 'inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50'
const botonSec = 'inline-flex items-center gap-1.5 rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-medium disabled:opacity-50'
const tarjeta = 'rounded-xl border border-border bg-white p-4'
const PERFIL: Record<string, string> = { constructor: 'Constructor', agente: 'Agente', empresario: 'Empresario', inversionista: 'Inversionista', otro: 'Otro' }

export default function MiPagina() {
  const { agent } = useAuth()
  const [d, setD] = useState<Datos | null>(null)
  const [error, setError] = useState('')
  const [pestana, setPestana] = useState<Pestana>('pagina')
  // La Lista de precios enlaza aquí con ?pestana=precios (el único lugar donde se editan los precios de AiUDA).
  useEffect(() => { const p = new URLSearchParams(window.location.search).get('pestana'); if (p && ['precios', 'compras', 'registros', 'resultados'].includes(p)) setPestana(p as Pestana) }, [])
  const [subiendo, setSubiendo] = useState('')
  /** Sube una foto a Storage con URL firmada (el servidor firma; el navegador nunca toca las tablas). Devuelve su enlace público. */
  const subirFoto = async (archivo: File | undefined, campoFoto: string) => {
    if (!archivo) return null
    if (archivo.size > 12 * 1024 * 1024) { toast.error('La foto pesa más de 12 MB.'); return null }
    setSubiendo(campoFoto)
    try {
      const f = await api<{ path: string; token: string; bucket: string; url: string }>({ accion: 'foto_firmar', nombre: archivo.name, mime: archivo.type })
      const { error } = await supabase.storage.from(f.bucket).uploadToSignedUrl(f.path, f.token, archivo, { contentType: archivo.type })
      if (error) throw new Error(error.message)
      toast.success('Foto subida: pulsa «Guardar cambios» para publicarla')
      return f.url
    } catch (e) { toast.error(e instanceof Error ? e.message : 'No se pudo subir'); return null } finally { setSubiendo('') }
  }
  const [contenido, setContenido] = useState<Contenido | null>(null)
  const [ajustes, setAjustes] = useState<Ajustes | null>(null)
  const [idioma, setIdioma] = useState<Idioma>('es')
  const [guardando, setGuardando] = useState(false)
  const [sucio, setSucio] = useState(false)

  const cargar = useCallback(async () => {
    try {
      const j = await api<Datos>()
      setD(j)
      if (j.pagina) { setContenido(j.pagina.contenido); setAjustes(j.pagina.ajustes); setSucio(false) }
    } catch (e) { setError(e instanceof Error ? e.message : 'Error') }
  }, [])
  useEffect(() => { cargar() }, [cargar])

  const lecturas = useMemo(() => (d?.pagina ? lecturasPagina(d.metricas, d.visitantes, { verificacion: d.verificacion_whatsapp, publicada: d.pagina.publicada }) : []), [d])

  if (agent && agent.role !== 'superadmin') return <p className="text-sm text-text-muted">Esta pantalla es solo del superadmin.</p>
  if (error) return <p className="text-sm text-red-700">{error}</p>
  if (!d) return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-accent" /></div>
  if (d.falta_sql || !d.pagina || !contenido || !ajustes) {
    return (
      <div className="max-w-2xl">
        <PageHeader eyebrow="Marketing" title="Mi página" />
        <div className={tarjeta}><p className="text-sm">Falta pegar el SQL <b>069_pagina_personal.sql</b> en el SQL Editor de Supabase. Cuando esté, esta pantalla se llena sola.</p></div>
      </div>
    )
  }
  const pagina = d.pagina
  const vistaPrevia = `${d.url}?vp=${pagina.token_vista_previa}`

  const guardar = async (extra: Record<string, unknown> = {}) => {
    setGuardando(true)
    try {
      const j = await api<{ pagina: Pagina }>({ accion: 'guardar', contenido, ajustes, ...extra })
      setD({ ...d, pagina: j.pagina }); setContenido(j.pagina.contenido); setAjustes(j.pagina.ajustes); setSucio(false)
      toast.success('Guardado')
    } catch (e) { toast.error(e instanceof Error ? e.message : 'No se pudo guardar') } finally { setGuardando(false) }
  }
  const cambiarC = (c: Contenido) => { setContenido(c); setSucio(true) }
  const cambiarA = (a: Ajustes) => { setAjustes(a); setSucio(true) }
  const textos = contenido[idioma]
  const setTexto = (k: keyof Textos, v: unknown) => cambiarC({ ...contenido, [idioma]: { ...textos, [k]: v } })

  return (
    <div className="max-w-5xl">
      <PageHeader eyebrow="Marketing" title="Mi página"
        subtitle="Tu página personal: la que abre el enlace de tu bio. Aquí controlas todo lo que tiene."
        actions={<>
          <a href={vistaPrevia} target="_blank" rel="noopener" className={botonSec}><ExternalLink size={14} /> Vista previa</a>
          <button onClick={() => guardar()} disabled={guardando || !sucio} className={boton}>{guardando ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Guardar cambios</button>
        </>} />

      <Lecturas items={lecturas} />

      <div className="mb-5 overflow-x-auto">
        <Pills<Pestana> value={pestana} onChange={setPestana} items={[
          { id: 'pagina', label: 'Página' }, { id: 'textos', label: 'Textos' }, { id: 'contenido', label: 'Fotos y contenido' },
          { id: 'calificacion', label: 'Calificación y secciones' }, { id: 'precios', label: 'Precios' },
          { id: 'registros', label: `Registros (${d.visitantes.length})` }, { id: 'compras', label: `Compras (${d.compras.length})` }, { id: 'resultados', label: 'Medición' },
        ]} />
      </div>

      {pestana === 'pagina' && (
        <div className="space-y-4">
          <div className={tarjeta}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium">Estado <Ayuda termino="pagina_publicada" /></p>
                <p className="mt-1 text-sm text-text-muted">{pagina.publicada ? <>Publicada en <a href={d.url} target="_blank" rel="noopener" className="text-accent underline">{d.url}</a></> : 'No publicada: solo tú la ves con la vista previa.'}</p>
              </div>
              <button onClick={() => guardar({ publicada: !pagina.publicada })} disabled={guardando} className={pagina.publicada ? botonSec : boton}>{pagina.publicada ? 'Despublicar' : 'Publicar'}</button>
            </div>
          </div>
          <div className={tarjeta}>
            <p className="text-sm font-medium">Tu link tree <Ayuda termino="pagina_link_tree" /></p>
            <p className="mt-1 text-sm text-text-muted">
              {pagina.publicada ? <>El enlace para la bio de tus redes: <a href={`${d.url}/links`} target="_blank" rel="noopener" className="text-accent underline">{`${d.url}/links`}</a></> : 'Se publica junto con tu página. Mientras tanto, míralo con la vista previa.'}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button className={botonSec} onClick={() => { navigator.clipboard.writeText(`${d.url}/links`); toast.success('Enlace copiado') }}><Copy size={14} /> Copiar enlace</button>
              <a href={pagina.publicada ? `${d.url}/links` : `${d.url}/links?vp=${pagina.token_vista_previa}`} target="_blank" rel="noopener" className={botonSec}><ExternalLink size={14} /> Abrir</a>
              <button className={botonSec} onClick={() => setPestana('contenido')}>Editar las palabras del círculo</button>
            </div>
          </div>
          <div className={tarjeta}>
            <p className="text-sm font-medium">Landings de tus productos <Ayuda termino="pagina_landing_producto" /></p>
            <p className="mt-1 text-sm text-text-muted">Cada nivel del CRM, módulo, servicio y producto suelto tiene su página propia. El precio y lo que trae salen de la pestaña Precios.</p>
            <div className="mt-3 grid gap-x-6 gap-y-1 sm:grid-cols-2">
              {d.catalogo.filter((x) => x.activo && x.visible_pagina).map((x) => {
                const ruta = `${d.url}/${rutaProducto(x.codigo)}`
                return (
                  <div key={x.id} className="flex items-center justify-between gap-2 border-b border-border py-1.5 text-sm">
                    <span className="truncate">{x.nombre_es}</span>
                    <span className="flex shrink-0 gap-1">
                      <button className="rounded p-1 text-text-muted hover:text-accent" title="Copiar enlace" onClick={() => { navigator.clipboard.writeText(ruta); toast.success('Enlace copiado') }}><Copy size={14} /></button>
                      <a className="rounded p-1 text-text-muted hover:text-accent" title="Abrir" href={pagina.publicada ? ruta : `${ruta}?vp=${pagina.token_vista_previa}`} target="_blank" rel="noopener"><ExternalLink size={14} /></a>
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
          <div className={tarjeta}>
            <p className="text-sm font-medium">Vista previa <Ayuda termino="pagina_vista_previa" /></p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button className={botonSec} onClick={() => { navigator.clipboard.writeText(vistaPrevia); toast.success('Enlace copiado') }}><Copy size={14} /> Copiar enlace privado</button>
              <button className={botonSec} onClick={async () => { await api({ accion: 'vista_previa' }); await cargar(); toast.success('Enlace cambiado') }}><RefreshCw size={14} /> Cambiar enlace</button>
            </div>
          </div>
          <div className={tarjeta}>
            <p className="text-sm font-medium">Tema</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {d.temas.map((t) => (
                <button key={t.id} onClick={() => guardar({ tema: t.id })} className={`rounded-xl border p-3 text-left ${pagina.tema === t.id ? 'border-accent ring-1 ring-accent' : 'border-border'}`}>
                  <p className="text-sm font-medium">{t.nombre}{pagina.tema === t.id && <span className="ml-2 text-xs text-accent">en uso</span>}</p>
                  <p className="mt-1 text-xs text-text-muted">{t.descripcion}</p>
                </button>
              ))}
            </div>
            <p className="mt-3 text-xs text-text-muted">Los temas se suman a medida que apruebas referencias nuevas.</p>
          </div>
          <div className={tarjeta}>
            <p className="text-sm font-medium">Lo que todavía falta</p>
            <ul className="mt-2 space-y-1.5 text-sm text-text-muted">
              <li>{contenido.fotos.retrato ? '✅' : '⬜'} Tu retrato (pestaña Fotos y contenido)</li>
              <li>{d.verificacion_whatsapp ? '✅' : '⬜'} Verificación por WhatsApp <Ayuda termino="pagina_verificacion" /> {!d.verificacion_whatsapp && '· falta la plantilla aprobada por Meta'}</li>
              <li>{d.pixel ? '✅' : '⬜'} Pixel de Meta</li>
              <li>⬜ Demos del Sistema Operativo 321 <Ayuda termino="pagina_demos" /> · cerradas hasta separar las empresas dentro de la base</li>

            </ul>
          </div>
        </div>
      )}

      {pestana === 'textos' && (
        <div className="space-y-4">
          <Pills<Idioma> value={idioma} onChange={setIdioma} items={[{ id: 'es', label: 'Español' }, { id: 'en', label: 'Inglés' }]} />
          <p className="text-xs text-text-muted">Lo que dejes vacío usa el texto de partida (se ve en gris dentro de cada campo).</p>
          <div className={`${tarjeta} grid gap-3 sm:grid-cols-2`}>
            {([['nombre', 'Nombre', 80], ['cargo', 'Cargo (va sobre el titular)', 160], ['boton', 'Botón principal', 60], ['boton_secundario', 'Botón secundario', 60]] as const).map(([k, l, n]) => (
              <label key={k} className="text-xs text-text-muted">{l}<input className={`${campo} mt-1`} maxLength={n} value={(textos[k] as string) || ''} placeholder={TEXTOS_BASE[idioma][k]} onChange={(e) => setTexto(k, e.target.value)} /></label>
            ))}
            {([['titular', 'Titular', 160], ['subtitulo', 'Subtítulo', 400]] as const).map(([k, l, n]) => (
              <label key={k} className="text-xs text-text-muted sm:col-span-2">{l}<textarea rows={2} className={`${campo} mt-1`} maxLength={n} value={(textos[k] as string) || ''} placeholder={TEXTOS_BASE[idioma][k]} onChange={(e) => setTexto(k, e.target.value)} /></label>
            ))}
          </div>
          <div className={tarjeta}>
            <p className="mb-1 text-sm font-medium">Lo que hago (capítulos de tu historia)</p>
            <p className="mb-3 text-xs text-text-muted">Cada capítulo pasa de lado en la página con tu credencial y su oferta. Destino del botón: #lote, #sistema, #academy, whatsapp o un enlace.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {[0, 1, 2, 3].map((i) => {
                const vacio = { titulo: '', texto: '' }
                const p = (textos.pilares || [])[i] || vacio
                const base = TEXTOS_BASE[idioma].pilares[i] || vacio
                const set = (k: 'titulo' | 'texto' | 'enlace' | 'credencial' | 'boton' | 'destino', v: string) => {
                  const arr = [0, 1, 2, 3].map((j) => (textos.pilares || [])[j] || vacio)
                  arr[i] = { ...arr[i], [k]: v }
                  setTexto('pilares', arr.some((x) => x.titulo) ? arr.map((x, j) => (x.titulo ? x : TEXTOS_BASE[idioma].pilares[j] || x)).filter((x) => x.titulo) : [])
                }
                return (
                  <div key={i} className="space-y-2 rounded-lg border border-border p-3">
                    <input className={campo} placeholder={base.titulo || 'Título'} value={p.titulo} onChange={(e) => set('titulo', e.target.value)} />
                    <input className={campo} placeholder={base.credencial || 'Credencial o respaldo'} value={p.credencial || ''} onChange={(e) => set('credencial', e.target.value)} />
                    <textarea rows={3} className={campo} placeholder={base.texto || 'Texto'} value={p.texto} onChange={(e) => set('texto', e.target.value)} />
                    <div className="grid grid-cols-2 gap-2">
                      <input className={campo} placeholder={base.boton || 'Texto del botón'} value={p.boton || ''} onChange={(e) => set('boton', e.target.value)} />
                      <input className={campo} placeholder={base.destino || 'Destino'} value={p.destino || ''} onChange={(e) => set('destino', e.target.value)} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
          <div className={`${tarjeta} grid gap-3 sm:grid-cols-2`}>
            {([['sistema_titulo', 'Sistemas: título'], ['sistema_texto', 'Sistemas: texto'], ['sueltos_titulo', 'Herramientas sueltas: título'], ['sueltos_texto', 'Herramientas sueltas: texto'], ['regalos_titulo', 'Regalos: título'], ['regalos_texto', 'Regalos: texto'], ['academy_titulo', 'Academy: título'], ['academy_texto', 'Academy: texto'], ['prueba_titulo', 'Testimonios: título'], ['consultoria_titulo', 'Consultoría: título'], ['consultoria_texto', 'Consultoría: texto'], ['consultoria_boton', 'Consultoría: botón'], ['lote_titulo', 'Consulta tu lote: título'], ['lote_texto', 'Consulta tu lote: texto'], ['aviso', 'Banda de aviso arriba de la portada'], ['aviso_enlace', 'Banda de aviso: texto del enlace'], ['logos_titulo', 'Logos: título'], ['cierre_titulo', 'Cierre: título'], ['cierre_boton', 'Cierre: botón'], ['pie', 'Pie de página'], ['historia', 'Tu historia (tema «Del lote al sistema»)'], ['giro', 'El giro hacia la IA (frase entre la obra y los sistemas)'], ['manifiesto', 'Manifiesto grande después de la portada (las palabras entre *asteriscos* salen en lima)'], ['promesa', 'Manifiesto de la versión nueva (?borrador=1): lo que gana quien llega (*asteriscos* = lima)'], ['pie_frase', 'Frase grande del pie de página (*asteriscos* = lima)'], ['proyecto_titulo', 'Cierre inmobiliario: título'], ['proyecto_texto', 'Cierre inmobiliario: texto']] as const).map(([k, l]) => (
              <label key={k} className="text-xs text-text-muted">{l}<textarea rows={k.endsWith('texto') || k === 'historia' || k === 'giro' || k === 'manifiesto' || k === 'promesa' ? 3 : 1} className={`${campo} mt-1`} value={(textos[k] as string) || ''} placeholder={TEXTOS_BASE[idioma][k]} onChange={(e) => setTexto(k, e.target.value)} /></label>
            ))}
          </div>
          <Lista titulo="Tu método, fase por fase (versión nueva de la página)" nota="Cada fase con su nombre, lo que haces en ella y los códigos del catálogo que se ofrecen ahí, separados por coma (por ejemplo INFORME_LOTE, LISTA_LOTES). Lo que no esté en ninguna fase sale al final, en «Y en toda tu empresa». Si la lista queda vacía se usan las fases de partida."
            filas={textos.metodo?.length ? textos.metodo : TEXTOS_BASE[idioma].metodo} nueva={{ titulo: '', texto: '', productos: '' }}
            campos={[['titulo', 'Fase'], ['texto', 'Lo que haces'], ['productos', 'Códigos del catálogo']]}
            cambiar={(metodo) => setTexto('metodo', metodo)} />
          <Lista titulo="Salón de obras (tus proyectos reales)" nota="Cada obra con su nombre, lugar, año (opcional), una frase y su foto (enlace, opcional). Solo proyectos reales y, si son de un cliente, con su autorización. Si la lista queda vacía se usan las obras de partida."
            filas={textos.obras?.length ? textos.obras : TEXTOS_BASE[idioma].obras} nueva={{ titulo: '', lugar: '', anio: '', texto: '', foto: '' }}
            campos={[['titulo', 'Obra'], ['lugar', 'Lugar'], ['anio', 'Año (opcional)'], ['texto', 'Frase'], ['foto', 'Foto (enlace, opcional)']]}
            cambiar={(obras) => setTexto('obras', obras)} />
          <Lista titulo="Tu trayectoria (línea de tiempo del giro)" nota="Cada hito con su título y una frase. El año es opcional: si lo dejas vacío no se muestra. Si la lista queda vacía se usan los hitos de partida."
            filas={textos.trayectoria?.length ? textos.trayectoria : TEXTOS_BASE[idioma].trayectoria} nueva={{ titulo: '', texto: '', anio: '' }}
            campos={[['anio', 'Año (opcional)'], ['titulo', 'Hito'], ['texto', 'Frase']]}
            cambiar={(trayectoria) => setTexto('trayectoria', trayectoria)} />
          <label className={`${tarjeta} block text-xs text-text-muted`}>Quién soy: la frase entre la portada y el capítulo 01. Lo que va antes de «|» sale en letra grande; las *palabras entre asteriscos*, en lima. Debajo se muestran tus pilares (las palabras escritas a mano), cada uno con el capítulo donde se ve
            <textarea rows={2} className={`${campo} mt-1`} value={textos.quien_soy || ''} placeholder={TEXTOS_BASE[idioma].quien_soy} onChange={(e) => setTexto('quien_soy', e.target.value)} />
          </label>
          <label className={`${tarjeta} block text-xs text-text-muted`}>Las tres frases del viaje (el predio, la obra, la venta), una por línea. Lo que va antes de «|» sale en letra grande; las *palabras entre asteriscos*, en lima
            <textarea rows={3} className={`${campo} mt-1`} value={(textos.viaje || []).join('\n')} placeholder={TEXTOS_BASE[idioma].viaje.join('\n')}
              onChange={(e) => setTexto('viaje', e.target.value.split('\n').map((w) => w.trim()).filter(Boolean))} />
          </label>
          <label className={`${tarjeta} block text-xs text-text-muted`}>Palabras escritas a mano que se van cambiando en tu historia (tema «Del lote al sistema»), separadas por coma
            <input className={`${campo} mt-1`} value={(textos.palabras || []).join(', ')} placeholder={TEXTOS_BASE[idioma].palabras.join(', ')}
              onChange={(e) => setTexto('palabras', e.target.value.split(',').map((w) => w.trim()).filter(Boolean))} />
          </label>
          <label className={`${tarjeta} block text-xs text-text-muted`}>Las reglas de tu método, una por línea: encabezan «Mi método» y corren en la cinta que cruza la página (versión nueva)
            <textarea rows={4} className={`${campo} mt-1`} value={(textos.principios || []).join('\n')} placeholder={TEXTOS_BASE[idioma].principios.join('\n')}
              onChange={(e) => setTexto('principios', e.target.value.split('\n').map((w) => w.trim()).filter(Boolean))} />
          </label>
          <div className={tarjeta}>
            <div className="mb-2 flex items-center justify-between"><p className="text-sm font-medium">Preguntas frecuentes</p>
              <button className={botonSec} onClick={() => setTexto('preguntas', [...(textos.preguntas?.length ? textos.preguntas : TEXTOS_BASE[idioma].preguntas), { p: '', r: '' }])}><Plus size={14} /> Agregar</button></div>
            <div className="space-y-3">
              {(textos.preguntas?.length ? textos.preguntas : TEXTOS_BASE[idioma].preguntas).map((q, i, arr) => (
                <div key={i} className="flex gap-2">
                  <div className="flex-1 space-y-1.5">
                    <input className={campo} value={q.p} placeholder="Pregunta" onChange={(e) => setTexto('preguntas', arr.map((x, j) => (j === i ? { ...x, p: e.target.value } : x)))} />
                    <textarea rows={2} className={campo} value={q.r} placeholder="Respuesta" onChange={(e) => setTexto('preguntas', arr.map((x, j) => (j === i ? { ...x, r: e.target.value } : x)))} />
                  </div>
                  <button aria-label="Quitar" className="self-start p-2 text-text-muted hover:text-red-600" onClick={() => setTexto('preguntas', arr.filter((_, j) => j !== i))}><Trash2 size={14} /></button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {pestana === 'contenido' && (
        <div className="space-y-4">
          <div className={`${tarjeta} grid gap-4 sm:grid-cols-2`}>
            <div className="sm:col-span-2">
              <p className="text-sm font-medium">Tus fotos</p>
              <p className="mt-1 text-xs text-text-muted">Súbelas desde tu computadora o tu celular. El retrato es el que aparece en tu página y el que se convierte en luz al final del recorrido: mejor de pecho para arriba y con fondo liso. Después pulsa «Guardar cambios».</p>
            </div>
            {([['retrato', 'Retrato (el principal)'], ['retrato_movil', 'Retrato vertical para celular (opcional)'], ['compartir', 'Imagen al compartir el enlace (1200×630, opcional)']] as const).map(([k, l]) => (
              <div key={k} className="flex gap-3">
                <div className="h-24 w-20 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-alt">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {contenido.fotos[k] && <img src={directaDeDrive(contenido.fotos[k]!)} alt="" className="h-full w-full object-cover" />}
                </div>
                <div className="min-w-0 flex-1 text-xs text-text-muted">
                  {l}
                  <label className={`${botonSec} mt-1 cursor-pointer`}>
                    {subiendo === k ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />} {contenido.fotos[k] ? 'Cambiar foto' : 'Subir foto'}
                    <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={async (e) => { const u = await subirFoto(e.target.files?.[0], k); if (u) cambiarC({ ...contenido, fotos: { ...contenido.fotos, [k]: u } }) }} />
                  </label>
                  <input className={`${campo} mt-2`} placeholder="o pega el enlace de una imagen" value={contenido.fotos[k] || ''} onChange={(e) => cambiarC({ ...contenido, fotos: { ...contenido.fotos, [k]: e.target.value } })} />
                </div>
              </div>
            ))}
            <label className="text-xs text-text-muted">Encuadre del retrato (p. ej. «center 30%»)<input className={`${campo} mt-1`} value={contenido.fotos.posicion || ''} onChange={(e) => cambiarC({ ...contenido, fotos: { ...contenido.fotos, posicion: e.target.value } })} /></label>
            <div className="sm:col-span-2">
              <p className="text-xs text-text-muted">Fotos del recorrido (obra, escenario, equipo, clientes): aparecen como polaroids a lo largo de la página. Hasta 8.</p>
              <label className={`${botonSec} mt-1 cursor-pointer`}>
                {subiendo === 'galeria' ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />} Subir fotos al recorrido
                <input type="file" multiple accept="image/jpeg,image/png,image/webp" className="hidden" onChange={async (e) => {
                  const nuevas: { url: string; pie?: string }[] = []
                  for (const f of Array.from(e.target.files || []).slice(0, 8)) { const u = await subirFoto(f, 'galeria'); if (u) nuevas.push({ url: u }) }
                  if (nuevas.length) cambiarC({ ...contenido, galeria: [...contenido.galeria, ...nuevas].slice(0, 8) })
                }} />
              </label>
            </div>
          </div>
          <Lista titulo="Regalos" nota="Ebooks, guías o recursos gratis. Cada uno con su enlace."
            filas={contenido.regalos} nueva={{ titulo: '', texto: '', url: '', portada: '' }}
            campos={[['titulo', 'Título'], ['texto', 'Descripción corta'], ['url', 'Enlace'], ['portada', 'Portada (enlace de imagen)']]}
            cambiar={(regalos) => cambiarC({ ...contenido, regalos })} />
          <Lista titulo="Testimonios" nota="Solo se publican los que marques con autorización escrita."
            filas={contenido.testimonios} nueva={{ nombre: '', cargo: '', texto: '', foto: '', autorizado: false }}
            campos={[['nombre', 'Nombre'], ['cargo', 'Cargo / empresa'], ['texto', 'Testimonio'], ['foto', 'Foto (enlace)']]} casilla={['autorizado', 'Tengo su autorización escrita']}
            cambiar={(testimonios) => cambiarC({ ...contenido, testimonios })} />
          <Lista titulo="Cifras" nota="Una cifra sin respaldo no se publica. En «Respaldo» escribe de dónde sale (documento, contrato, sistema)."
            filas={contenido.cifras} nueva={{ valor: '', etiqueta: '', fuente: '' }}
            campos={[['valor', 'Cifra'], ['etiqueta', 'Qué es'], ['fuente', 'Respaldo']]}
            cambiar={(cifras) => cambiarC({ ...contenido, cifras })} />
          <Lista titulo="Logos" nota="Tus empresas, clientes o alianzas que se puedan mostrar (carpeta 06 Logos). Mejor en PNG con fondo transparente."
            filas={contenido.logos} nueva={{ nombre: '', imagen: '' }}
            campos={[['nombre', 'Nombre'], ['imagen', 'Logo (enlace de imagen)']]}
            cambiar={(logos) => cambiarC({ ...contenido, logos })} />
          <Lista titulo="Redes y enlaces del pie de página" nota="Instagram, LinkedIn, TikTok, YouTube o cualquier enlace tuyo. Aparecen en el pie de la página."
            filas={contenido.redes} nueva={{ nombre: '', url: '' }}
            campos={[['nombre', 'Nombre (p. ej. Instagram)'], ['url', 'Enlace']]}
            cambiar={(redes) => cambiarC({ ...contenido, redes })} />
          <Lista titulo="Link tree: las palabras del círculo de tu enlace para redes" nota={`La página que pones en la bio de Instagram, TikTok o LinkedIn: ${d.url}/links. Cada enlace es una palabra que gira en el círculo; al pasar el cursor se enciende y el centro muestra su detalle. Si la dejas vacía, salen tu página, WhatsApp, Consulta tu lote y tus cursos. Tus redes (las del pie de página) también entran al círculo.`}
            filas={contenido.enlaces} nueva={{ titulo: '', url: '', nota: '', anillo: '' }}
            campos={[['titulo', 'Palabra o frase corta'], ['url', 'Enlace'], ['nota', 'Detalle que aparece al centro (opcional)'], ['anillo', 'Anillo del círculo']]}
            opciones={{ anillo: [['', 'Anillo: automático'], ['1', 'Anillo de afuera (el más grande)'], ['2', 'Anillo del medio'], ['3', 'Anillo de adentro']] }}
            cambiar={(enlaces) => cambiarC({ ...contenido, enlaces })} />
          <Lista titulo="Collage de tu historia" nota="Hasta 8 fotos tuyas (obra, escenario, equipo, clientes) que flotan en el capítulo de tu historia del tema «Del lote al sistema». Verticales se ven mejor."
            filas={contenido.galeria} nueva={{ url: '', pie: '' }}
            campos={[['url', 'Foto (enlace de imagen)'], ['pie', 'Pie corto (opcional)']]}
            cambiar={(galeria) => cambiarC({ ...contenido, galeria })} />
        </div>
      )}

      {pestana === 'calificacion' && (
        <div className="space-y-4">
          <div className={tarjeta}>
            <p className="text-sm font-medium">Cortes de calificación <Ayuda termino="pagina_corte" /></p>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {([['constructor_obras', 'Constructor: obras al año (mínimo)'], ['agente_ventas', 'Agente: ventas al año (mínimo)'], ['agente_ingresos', 'Agente: o ingresos al año mayores a (USD)'], ['empresario_empleados', 'Empresario: empleados (mínimo)'], ['inversionista_monto', 'Inversionista: monto para invertir (mínimo, USD)']] as const).map(([k, l]) => (
                <label key={k} className="text-xs text-text-muted">{l}<input type="number" min={0} className={`${campo} mt-1`} value={ajustes.cortes[k]} onChange={(e) => cambiarA({ ...ajustes, cortes: { ...ajustes.cortes, [k]: Number(e.target.value) } })} /></label>
              ))}
            </div>
          </div>
          <div className={tarjeta}>
            <p className="text-sm font-medium">Tu agenda automática <Ayuda termino="pagina_agenda" /></p>
            <p className="mt-1 text-xs text-text-muted">Quien paga el diagnóstico o la visita elige su horario entre tus huecos libres de Google Calendar. Se crea el evento, la cita y la confirmación por WhatsApp: tú solo asistes.</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {(['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'] as const).map((n, i) => {
                const dia = i + 1, on = ajustes.agenda.dias.includes(dia)
                return <button key={n} onClick={() => cambiarA({ ...ajustes, agenda: { ...ajustes.agenda, dias: on ? ajustes.agenda.dias.filter((x) => x !== dia) : [...ajustes.agenda.dias, dia].sort() } })} className={`rounded-lg border px-3 py-1.5 text-xs ${on ? 'border-primary bg-primary text-white' : 'border-border bg-white'}`}>{n}</button>
              })}
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-4">
              <label className="text-xs text-text-muted">Desde<input type="time" className={`${campo} mt-1`} value={ajustes.agenda.desde} onChange={(e) => cambiarA({ ...ajustes, agenda: { ...ajustes.agenda, desde: e.target.value } })} /></label>
              <label className="text-xs text-text-muted">Hasta<input type="time" className={`${campo} mt-1`} value={ajustes.agenda.hasta} onChange={(e) => cambiarA({ ...ajustes, agenda: { ...ajustes.agenda, hasta: e.target.value } })} /></label>
              <label className="text-xs text-text-muted">Anticipación mínima (horas)<input type="number" min={1} className={`${campo} mt-1`} value={ajustes.agenda.anticipacion_horas} onChange={(e) => cambiarA({ ...ajustes, agenda: { ...ajustes.agenda, anticipacion_horas: Number(e.target.value) } })} /></label>
              <label className="text-xs text-text-muted">Días hacia adelante<input type="number" min={3} className={`${campo} mt-1`} value={ajustes.agenda.dias_adelante} onChange={(e) => cambiarA({ ...ajustes, agenda: { ...ajustes.agenda, dias_adelante: Number(e.target.value) } })} /></label>
            </div>
            <label className="mt-3 block text-xs text-text-muted">Enlace de tu videollamada (tu sala fija de Google Meet o Zoom)<input className={`${campo} mt-1`} value={ajustes.agenda.enlace_reunion} placeholder="https://meet.google.com/…" onChange={(e) => cambiarA({ ...ajustes, agenda: { ...ajustes.agenda, enlace_reunion: e.target.value } })} /></label>
            {!ajustes.agenda.enlace_reunion && <p className="mt-2 text-xs text-amber-700">Sin enlace, la confirmación del diagnóstico no lleva dónde conectarse. Pega tu sala fija de Meet o Zoom.</p>}
          </div>
          <div className={tarjeta}>
            <p className="text-sm font-medium">Transferencias que se confirman solas <Ayuda termino="pagina_aviso_banco" /></p>
            <p className="mt-1 text-xs text-text-muted">Quien paga por transferencia escribe este correo en su banco y el código de su compra en la descripción. Cuando su banco te manda el aviso, la compra se confirma y se entrega sola. Si algo no cuadra (otro monto, otra cuenta), te llega un aviso para revisarla.</p>
            <label className="mt-3 block text-xs text-text-muted">Correo donde recibes los avisos del banco (vacío = las confirmas tú a mano)<input type="email" className={`${campo} mt-1`} value={ajustes.aviso_banco.correo} placeholder="tucorreo@gmail.com" onChange={(e) => cambiarA({ ...ajustes, aviso_banco: { ...ajustes.aviso_banco, correo: e.target.value } })} /></label>
            <label className="mt-3 block text-xs text-text-muted">Bancos que se aceptan (dominio del correo del banco, uno por línea)<textarea rows={4} className={`${campo} mt-1 font-mono`} value={ajustes.aviso_banco.bancos.join('\n')} onChange={(e) => cambiarA({ ...ajustes, aviso_banco: { ...ajustes.aviso_banco, bancos: e.target.value.split(/\s+/) } })} /></label>
          </div>
          <div className={tarjeta}>
            <p className="text-sm font-medium">Diagnóstico gratis con IA <Ayuda termino="pagina_diagnostico_ia" /></p>
            <p className="mt-1 text-xs text-text-muted">Quien lo pide llena el formulario de CREATOR en su celular, el análisis corre solo y le llega la propuesta con tres paquetes. Desde ahí paga el anticipo de un paquete o una sesión contigo para revisarlo. La sesión cuesta según su perfil: se cobra el mayor de los dos precios.</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-5">
              {EQUIPO.map(([n], i) => (
                <label key={n} className="text-xs text-text-muted">Equipo: {n}<input type="number" min={0} className={`${campo} mt-1`} value={ajustes.diagnostico.precio_equipo[i]} onChange={(e) => cambiarA({ ...ajustes, diagnostico: { ...ajustes.diagnostico, precio_equipo: ajustes.diagnostico.precio_equipo.map((x, k) => (k === i ? Number(e.target.value) : x)) } })} /></label>
              ))}
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-4">
              {INVERSION.map(([n], i) => (
                <label key={n} className="text-xs text-text-muted">Inversión: {n}<input type="number" min={0} className={`${campo} mt-1`} value={ajustes.diagnostico.precio_inversion[i]} onChange={(e) => cambiarA({ ...ajustes, diagnostico: { ...ajustes.diagnostico, precio_inversion: ajustes.diagnostico.precio_inversion.map((x, k) => (k === i ? Number(e.target.value) : x)) } })} /></label>
              ))}
            </div>
            <label className="mt-3 block text-xs text-text-muted">Dirección de CREATOR<input className={`${campo} mt-1`} value={ajustes.diagnostico.creator_url} onChange={(e) => cambiarA({ ...ajustes, diagnostico: { ...ajustes.diagnostico, creator_url: e.target.value } })} /></label>
          </div>
          <div className={tarjeta}>
            <p className="text-sm font-medium">WhatsApp del iAgente AiUDA</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="text-xs text-text-muted">Número (vacío = el de Academy)<input className={`${campo} mt-1`} value={ajustes.whatsapp} placeholder="593…" onChange={(e) => cambiarA({ ...ajustes, whatsapp: e.target.value })} /></label>
              <label className="text-xs text-text-muted">Mensaje con el que se abre<input className={`${campo} mt-1`} value={ajustes.mensaje_whatsapp} onChange={(e) => cambiarA({ ...ajustes, mensaje_whatsapp: e.target.value })} /></label>
            </div>
          </div>
          <div className={tarjeta}>
            <p className="text-sm font-medium">Píxel de Meta de tu página <Ayuda termino="pixel_pagina" /></p>
            <label className="mt-3 block text-xs text-text-muted">Número del píxel (vacío = el de las landings)<input className={`${campo} mt-1`} inputMode="numeric" value={ajustes.pixel_id || ''} placeholder="Ej. 690860821360424" onChange={(e) => cambiarA({ ...ajustes, pixel_id: e.target.value.replace(/\D/g, '') })} /></label>
          </div>
          <div className={tarjeta}>
            <p className="text-sm font-medium">Secciones: cuáles se ven y en qué orden</p>
            <div className="mt-3 space-y-1.5">
              {[...ajustes.secciones, ...SECCIONES.map((s) => s.id).filter((s) => !ajustes.secciones.includes(s))].map((s) => {
                const on = ajustes.secciones.includes(s), i = ajustes.secciones.indexOf(s)
                const mover = (delta: number) => { const arr = [...ajustes.secciones]; const j = i + delta; if (j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; cambiarA({ ...ajustes, secciones: arr }) }
                return (
                  <div key={s} className="flex items-center gap-2 rounded-lg border border-border px-3 py-1.5 text-sm">
                    <input type="checkbox" checked={on} onChange={() => cambiarA({ ...ajustes, secciones: on ? ajustes.secciones.filter((x) => x !== s) : [...ajustes.secciones, s as Seccion] })} />
                    <span className={`flex-1 ${on ? '' : 'text-text-muted'}`}>{SECCIONES.find((x) => x.id === s)?.nombre}</span>
                    {on && <><button aria-label="Subir" onClick={() => mover(-1)} className="p-1 text-text-muted"><ArrowUp size={14} /></button><button aria-label="Bajar" onClick={() => mover(1)} className="p-1 text-text-muted"><ArrowDown size={14} /></button></>}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {pestana === 'precios' && <Precios d={d} ajustes={ajustes} cambiarA={cambiarA} alGuardar={(item) => setD({ ...d, catalogo: d.catalogo.map((x) => (x.id === item.id ? item : x)) })} />}

      {pestana === 'registros' && (
        <div className="overflow-x-auto rounded-xl border border-border bg-white">
          <table className="w-full text-sm">
            <thead className="bg-surface-alt text-left text-xs text-text-muted"><tr><th className="px-3 py-2">Fecha</th><th className="px-3 py-2">Persona</th><th className="px-3 py-2">Perfil</th><th className="px-3 py-2">Califica <Ayuda termino="pagina_calificado" /></th><th className="px-3 py-2">RUC <Ayuda termino="pagina_ruc" /></th><th className="px-3 py-2">Quiere solucionar</th></tr></thead>
            <tbody>
              {d.visitantes.map((v) => (
                <tr key={v.id} className="border-t border-border align-top">
                  <td className="whitespace-nowrap px-3 py-2 text-xs text-text-muted">{new Date(v.created_at).toLocaleString('es-EC', { dateStyle: 'short', timeStyle: 'short' })}</td>
                  <td className="px-3 py-2">{v.lead_id ? <a href={`/leads/${v.lead_id}`} className="text-accent underline">{v.nombre}</a> : v.nombre}<span className="block text-xs text-text-muted">{v.telefono}{v.whatsapp_verificado_at ? ' · verificado' : ''}</span></td>
                  <td className="px-3 py-2">{PERFIL[v.perfil] || v.perfil}{(v.ruc_razon_social || v.empresa_nombre) && <span className="block text-xs text-text-muted">{v.ruc_razon_social || v.empresa_nombre}</span>}</td>
                  <td className="px-3 py-2"><span className={`rounded-full px-2 py-0.5 text-xs ${v.califica ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-700'}`}>{v.califica ? 'Sí' : 'No'}</span><span className="mt-1 block text-xs text-text-muted">{v.motivo}</span></td>
                  <td className="px-3 py-2 text-xs">{v.ruc ? `${v.ruc} · ${v.ruc_verificado ? 'verificado' : v.ruc_verificado === false ? 'no válido' : 'sin verificar'}` : '—'}</td>
                  <td className="max-w-xs px-3 py-2 text-xs">{v.quiere_solucionar || '—'}</td>
                </tr>
              ))}
              {!d.visitantes.length && <tr><td colSpan={6} className="px-3 py-8 text-center text-sm text-text-muted">Todavía no hay registros.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {pestana === 'compras' && <ComprasPanel compras={d.compras} catalogo={d.catalogo} recargar={cargar} />}

      {pestana === 'resultados' && <Medicion respaldo={<Resultados metricas={d.metricas} />} pixel={d.pixel} />}
    </div>
  )
}

/* ── Lista editable de regalos / testimonios / cifras ── */
function Lista<T extends object>({ titulo, nota, filas, nueva, campos, casilla, opciones, cambiar }: {
  titulo: string; nota: string; filas: T[]; nueva: T; campos: [keyof T & string, string][]; casilla?: [keyof T & string, string]
  /** Campos que se eligen de una lista en vez de escribirse: { campo: [[valor, etiqueta], …] }. */
  opciones?: Partial<Record<keyof T & string, [string, string][]>>
  cambiar: (f: T[]) => void
}) {
  return (
    <div className={tarjeta}>
      <div className="mb-1 flex items-center justify-between"><p className="text-sm font-medium">{titulo}</p><button className={botonSec} onClick={() => cambiar([...filas, { ...nueva }])}><Plus size={14} /> Agregar</button></div>
      <p className="mb-3 text-xs text-text-muted">{nota}</p>
      <div className="space-y-3">
        {filas.map((f, i) => (
          <div key={i} className="flex gap-2 rounded-lg border border-border p-2">
            <div className="grid flex-1 gap-2 sm:grid-cols-2">
              {campos.map(([k, l]) => opciones?.[k] ? (
                <select key={k} className={campo} aria-label={l} value={String((f as Record<string, unknown>)[k] ?? '')} onChange={(e) => cambiar(filas.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)))}>
                  {opciones[k]!.map(([v, et]) => <option key={v} value={v}>{et}</option>)}
                </select>
              ) : <input key={k} className={campo} placeholder={l} value={String((f as Record<string, unknown>)[k] ?? '')} onChange={(e) => cambiar(filas.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)))} />)}
              {casilla && <label className="flex items-center gap-2 text-xs text-text-muted"><input type="checkbox" checked={!!(f as Record<string, unknown>)[casilla[0]]} onChange={(e) => cambiar(filas.map((x, j) => (j === i ? { ...x, [casilla[0]]: e.target.checked } : x)))} /> {casilla[1]}</label>}
            </div>
            <button aria-label="Quitar" className="self-start p-2 text-text-muted hover:text-red-600" onClick={() => cambiar(filas.filter((_, j) => j !== i))}><Trash2 size={14} /></button>
          </div>
        ))}
        {!filas.length && <p className="text-xs text-text-muted">Vacío: la sección no aparece en la página.</p>}
      </div>
    </div>
  )
}

/* ── Precios del catálogo de AiUDA (el mismo que leerá CREATOR) y descuentos ── */
function Precios({ d, ajustes, cambiarA, alGuardar }: { d: Datos; ajustes: Ajustes; cambiarA: (a: Ajustes) => void; alGuardar: (i: ItemCatalogo) => void }) {
  const [edit, setEdit] = useState<Record<string, Partial<ItemCatalogo>>>({})
  const [guardando, setGuardando] = useState<string | null>(null)
  const guardar = async (x: ItemCatalogo) => {
    setGuardando(x.id)
    try { const j = await api<{ item: ItemCatalogo }>({ accion: 'precio', id: x.id, cambios: edit[x.id] }); alGuardar(j.item); setEdit((e) => { const n = { ...e }; delete n[x.id]; return n }); toast.success('Precio guardado') }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Error') } finally { setGuardando(null) }
  }
  const valor = (x: ItemCatalogo, k: keyof ItemCatalogo) => (edit[x.id]?.[k] ?? x[k]) as number | string | boolean | null
  const set = (x: ItemCatalogo, k: keyof ItemCatalogo, v: unknown) => setEdit((e) => ({ ...e, [x.id]: { ...e[x.id], [k]: v } }))
  const numero = (x: ItemCatalogo, k: keyof ItemCatalogo) => <input type="number" min={0} step="0.01" className={`${campo} w-24`} value={valor(x, k) == null ? '' : String(valor(x, k))} onChange={(e) => set(x, k, e.target.value === '' ? null : Number(e.target.value))} />
  const sistemas = d.catalogo.filter((x) => x.tipo !== 'suelto'), sueltos = d.catalogo.filter((x) => x.tipo === 'suelto')
  const ejemplo = sistemas.find((x) => x.codigo === 'IAGENTE_WA') || sistemas[0]
  return (
    <div className="space-y-4">
      <div className={tarjeta}>
        <p className="text-sm font-medium">Descuentos sobre la instalación <Ayuda termino="pagina_instalacion" /></p>
        <p className="mt-1 text-xs text-text-muted">La mensualidad nunca lleva descuento <Ayuda termino="pagina_mensualidad" />. Los descuentos se suman y no pasan del tope.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-5">
          {([['autoservicio', 'Autoservicio %'], ['anual', 'Contrato anual %'], ['bienal', 'Bienal %'], ['trienal', 'Trienal %'], ['tope', 'Tope %']] as const).map(([k, l]) => (
            <label key={k} className="text-xs text-text-muted">{l}<input type="number" min={0} max={50} className={`${campo} mt-1`} value={ajustes.descuentos[k]} onChange={(e) => cambiarA({ ...ajustes, descuentos: { ...ajustes.descuentos, [k]: Number(e.target.value) } })} /></label>
          ))}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="text-xs text-text-muted">IVA incluido en las compras sueltas %<input type="number" min={0} max={30} className={`${campo} mt-1`} value={ajustes.iva_pct} onChange={(e) => cambiarA({ ...ajustes, iva_pct: Number(e.target.value) })} /></label>
          <label className="text-xs text-text-muted">Recargo por pagar con tarjeta (PayPhone o PayPal) %<input type="number" min={0} max={20} className={`${campo} mt-1`} value={ajustes.recargo_tarjeta_pct} onChange={(e) => cambiarA({ ...ajustes, recargo_tarjeta_pct: Number(e.target.value) })} /></label>
        </div>
        {ejemplo && <p className="mt-3 text-xs text-text-muted">Ejemplo con {ejemplo.nombre_es} ({formatoUSD(ejemplo.precio_setup)}): trienal en autoservicio = {formatoUSD(instalacionConDescuento(ejemplo.precio_setup, 'trienal', true, ajustes.descuentos))}. Guarda con «Guardar cambios».</p>}
      </div>
      <div className="overflow-x-auto rounded-xl border border-border bg-white">
        <table className="w-full text-sm">
          <thead className="bg-surface-alt text-left text-xs text-text-muted"><tr><th className="px-3 py-2">Sistema o módulo</th><th className="px-3 py-2">Instalación</th><th className="px-3 py-2">Mensual</th><th className="px-3 py-2">Usuarios</th><th className="px-3 py-2">En la página</th><th className="px-3 py-2" /></tr></thead>
          <tbody>
            {sistemas.map((x) => (
              <tr key={x.id} className="border-t border-border">
                <td className="px-3 py-2">{x.nombre_es}<span className="block text-xs text-text-muted">{x.tipo}</span></td>
                <td className="px-3 py-2">{numero(x, 'precio_setup')}</td>
                <td className="px-3 py-2">{numero(x, 'precio_mensual')}</td>
                <td className="px-3 py-2">{numero(x, 'usuarios_incluidos')}</td>
                <td className="px-3 py-2"><input type="checkbox" checked={!!valor(x, 'visible_pagina')} onChange={(e) => set(x, 'visible_pagina', e.target.checked)} /></td>
                <td className="px-3 py-2">{edit[x.id] && <button className={boton} disabled={guardando === x.id} onClick={() => guardar(x)}>Guardar</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="overflow-x-auto rounded-xl border border-border bg-white">
        <table className="w-full text-sm">
          <thead className="bg-surface-alt text-left text-xs text-text-muted"><tr><th className="px-3 py-2">Compra suelta</th><th className="px-3 py-2">Precio normal</th><th className="px-3 py-2">Registrado <Ayuda termino="pagina_precio_registrado" /></th><th className="px-3 py-2">Promoción <Ayuda termino="pagina_precio_promo" /></th><th className="px-3 py-2">Estado</th><th className="px-3 py-2">En la página</th><th className="px-3 py-2" /></tr></thead>
          <tbody>
            {sueltos.map((x) => (
              <tr key={x.id} className="border-t border-border">
                <td className="px-3 py-2">{x.nombre_es}<span className="block text-xs text-text-muted">{x.unidad_es}</span></td>
                <td className="px-3 py-2">{numero(x, 'precio_unitario')}</td>
                <td className="px-3 py-2">{numero(x, 'precio_registrado')}</td>
                <td className="px-3 py-2">{numero(x, 'precio_promo')}</td>
                <td className="px-3 py-2"><select className={campo} value={String(valor(x, 'estado'))} onChange={(e) => set(x, 'estado', e.target.value)}><option value="listo">Disponible</option><option value="beta">Beta</option><option value="proximamente">Muy pronto</option></select></td>
                <td className="px-3 py-2"><input type="checkbox" checked={!!valor(x, 'visible_pagina')} onChange={(e) => set(x, 'visible_pagina', e.target.checked)} /></td>
                <td className="px-3 py-2">{edit[x.id] && <button className={boton} disabled={guardando === x.id} onClick={() => guardar(x)}>Guardar</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-text-muted">Cada cambio de precio queda en el historial. Estos son los mismos precios que usará CREATOR en las propuestas.</p>
    </div>
  )
}

/* ── Resultados de los últimos 30 días por red ── */
function Resultados({ metricas }: { metricas: Metrica[] }) {
  const redes = [...new Set(metricas.map((m) => m.red))]
  const s = (red: string, ev: string) => metricas.filter((m) => m.red === red && m.evento === ev).reduce((a, m) => a + m.n, 0)
  const filas = redes.map((r) => ({ red: r, vista: s(r, 'vista'), registro: s(r, 'registro'), calificado: s(r, 'calificado'), whatsapp: s(r, 'clic_whatsapp') })).sort((a, b) => b.vista - a.vista)
  if (!filas.length) return <p className="text-sm text-text-muted">Todavía no hay visitas. Los contadores empiezan cuando la página esté publicada.</p>
  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-white">
      <table className="w-full text-sm">
        <thead className="bg-surface-alt text-left text-xs text-text-muted"><tr><th className="px-3 py-2">Red</th><th className="px-3 py-2">Visitas</th><th className="px-3 py-2">Registros</th><th className="px-3 py-2">Calificados</th><th className="px-3 py-2">Clics a WhatsApp</th></tr></thead>
        <tbody>{filas.map((f) => <tr key={f.red} className="border-t border-border"><td className="px-3 py-2 capitalize">{f.red}</td><td className="px-3 py-2">{f.vista}</td><td className="px-3 py-2">{f.registro}</td><td className="px-3 py-2">{f.calificado}</td><td className="px-3 py-2">{f.whatsapp}</td></tr>)}</tbody>
      </table>
      <p className="px-3 py-2 text-xs text-text-muted">Últimos 30 días. La red sale del enlace con el que llegan (usa ?utm_source=instagram, tiktok, facebook o linkedin en cada bio).</p>
    </div>
  )
}

/* ── Compras sueltas: estado, confirmar transferencias y reintentar entregas ── */
const ESTADO_COMPRA: Record<string, string> = { creado: 'Esperando pago', pagado: 'Pagado', por_verificar: 'Por verificar', cancelado: 'Cancelado', entregado: 'Entregado', error_entrega: 'Pagado sin entregar' }
function ComprasPanel({ compras, catalogo, recargar }: { compras: CompraFila[]; catalogo: ItemCatalogo[]; recargar: () => Promise<void> }) {
  const [ocupado, setOcupado] = useState<string | null>(null)
  const nombre = (codigo: string) => catalogo.find((x) => x.codigo === codigo)?.nombre_es || codigo
  // Lo que pidió la persona, en una línea (parroquia, sector, tema…), para saber qué entregar.
  const pedido = (d: Record<string, unknown>) => ['clave', 'parroquia', 'sector', 'tipologia', 'metros', 'cantidad', 'tema', 'publico']
    .filter((k) => d?.[k] != null && d[k] !== '').map((k) => (k === 'clave' ? `Clave ${d[k]}` : k === 'metros' ? `${d[k]} m²` : k === 'cantidad' ? `${d[k]} lotes` : String(d[k]))).join(' · ')
  const verBorrador = async (id: string, accion = 'compra_borrador') => {
    setOcupado(id)
    try { const j = await api<{ url: string | null }>({ accion, id }); if (j.url) window.open(j.url, '_blank', 'noopener'); else toast.error('Todavía no hay borrador.') } catch (e) { toast.error(e instanceof Error ? e.message : 'Error') } finally { setOcupado(null) }
  }
  const entregarA = async (c: CompraFila) => {
    const p = PRODUCTOS[c.codigo]
    const enlace = p?.entrega === 'encargo' ? prompt(`Pega el enlace del entregable de «${nombre(c.codigo)}» (carpeta de Drive, ebook…). Se le envía a ${c.pagina_visitantes?.nombre || 'la persona'}.`) : ''
    if (enlace === null) return
    if (p?.entrega !== 'encargo' && !confirm(`¿Revisaste el borrador? Se entrega a ${c.pagina_visitantes?.nombre || 'la persona'} de inmediato.`)) return
    setOcupado(c.id)
    try { await api({ accion: 'compra_entregar', id: c.id, enlace }); await recargar(); toast.success('Entregado') } catch (e) { toast.error(e instanceof Error ? e.message : 'Error') } finally { setOcupado(null) }
  }
  const accion = async (accion: string, id: string, pregunta: string) => {
    if (!confirm(pregunta)) return
    setOcupado(id)
    try { await api({ accion, id }); await recargar(); toast.success('Listo') } catch (e) { toast.error(e instanceof Error ? e.message : 'Error') } finally { setOcupado(null) }
  }
  if (!compras.length) return <p className="text-sm text-text-muted">Todavía no hay compras. Las compras sueltas aparecen aquí con su estado. Las que piden tu revisión (estimación de valor, ebooks, reels) quedan «Pagado» hasta que las entregues desde aquí.</p>
  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-white">
      <table className="w-full text-sm">
        <thead className="bg-surface-alt text-left text-xs text-text-muted"><tr><th className="px-3 py-2">Fecha</th><th className="px-3 py-2">Persona</th><th className="px-3 py-2">Qué</th><th className="px-3 py-2">Monto</th><th className="px-3 py-2">Pago</th><th className="px-3 py-2">Estado</th><th className="px-3 py-2" /></tr></thead>
        <tbody>
          {compras.map((c) => (
            <tr key={c.id} className="border-t border-border align-top">
              <td className="whitespace-nowrap px-3 py-2 text-xs text-text-muted">{new Date(c.created_at).toLocaleString('es-EC', { dateStyle: 'short', timeStyle: 'short' })}</td>
              <td className="px-3 py-2">{c.pagina_visitantes?.lead_id ? <a href={`/leads/${c.pagina_visitantes.lead_id}`} className="text-accent underline">{c.pagina_visitantes.nombre}</a> : c.pagina_visitantes?.nombre}<span className="block text-xs text-text-muted">{c.pagina_visitantes?.telefono}</span></td>
              <td className="px-3 py-2">{nombre(c.codigo)}{pedido(c.detalle) && <span className="block max-w-[280px] text-xs text-text-muted">{pedido(c.detalle)}</span>}</td>
              <td className="px-3 py-2">{formatoUSD(Number(c.monto))}</td>
              <td className="px-3 py-2 text-xs">{c.forma}<span className="block text-text-muted">{c.referencia}</span></td>
              <td className="px-3 py-2 text-xs">{ESTADO_COMPRA[c.estado] || c.estado}{c.error && <span className="block text-red-700">{c.error}</span>}
                {c.respuesta?.aviso_banco && <span className={`block ${c.respuesta.aviso_banco.motivo ? 'text-amber-700' : 'text-text-muted'}`}>{c.respuesta.aviso_banco.motivo ? `Aviso del banco: ${c.respuesta.aviso_banco.motivo}` : `Confirmada con el aviso de ${c.respuesta.aviso_banco.banco}`}</span>}</td>
              <td className="px-3 py-2">
                {['creado', 'por_verificar'].includes(c.estado) && <button disabled={ocupado === c.id} className={botonSec} onClick={() => accion('compra_pagada', c.id, `¿Confirmas que recibiste ${formatoUSD(Number(c.monto))} (ref. ${c.referencia})? Se entrega de inmediato.`)}>Marcar pagada</button>}
                {!!c.detalle?.comprobante && <button disabled={ocupado === c.id} className={botonSec} onClick={() => verBorrador(c.id, 'compra_comprobante')}>Ver comprobante</button>}
                {c.estado === 'error_entrega' && <button disabled={ocupado === c.id} className={botonSec} onClick={() => accion('compra_reentregar', c.id, '¿Reintentar la entrega?')}>Reintentar entrega</button>}
                {c.estado === 'pagado' && PRODUCTOS[c.codigo]?.entrega === 'revision' && <button disabled={ocupado === c.id} className={botonSec} onClick={() => verBorrador(c.id)}>Ver borrador</button>}
                {c.estado === 'pagado' && PRODUCTOS[c.codigo] && PRODUCTOS[c.codigo].entrega !== 'auto' && <button disabled={ocupado === c.id} className={botonSec} onClick={() => entregarA(c)}>{PRODUCTOS[c.codigo].entrega === 'encargo' ? 'Entregar con enlace' : 'Aprobar y entregar'}</button>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
