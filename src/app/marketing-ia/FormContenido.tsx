'use client'

import { useEffect, useMemo, useState } from 'react'
import { Loader2, X } from 'lucide-react'
import { accionContenidoIA } from '@/lib/api'
import { toast } from '@/lib/toast'
import type { LineaContenido, OrigenContenido, TipoContenido } from '@/types'
import { DIAS, LINEAS, ORIGENES, TIPOS, creditosEstimados } from './constantes'
import { acaFetch } from '@/lib/academy/cliente'
import Ayuda from '@/components/Ayuda'
import { EtiquetasContenido, type CuentaContenido } from '@/app/marketing/animaciones/EtiquetasContenido'

export interface FuenteCRM {
  source: 'properties' | 'admin_airbnb' | 'catalogo_321'
  id: string
  nombre: string
  grupo: string
}

const FUENTES_POR_LINEA: Record<LineaContenido, FuenteCRM['source'][]> = {
  inmobiliario: ['properties', 'admin_airbnb'],
  cargotectura: ['catalogo_321'],
  marca_personal: [],
}

interface Props {
  modo: 'pieza' | 'regla'
  fuentes: FuenteCRM[]
  fechaInicial?: string
  onClose: () => void
  onCreado: () => void
  onAbrirEstudio: () => void
}

export function FormContenido({ modo, fuentes, fechaInicial, onClose, onCreado, onAbrirEstudio }: Props) {
  const [origen, setOrigen] = useState<OrigenContenido>('crm')
  const [linea, setLinea] = useState<LineaContenido>('inmobiliario')
  const [tipo, setTipo] = useState<TipoContenido>('carrusel')
  const [duracion, setDuracion] = useState(5)
  const [visual, setVisual] = useState('auto')
  const [fuenteClave, setFuenteClave] = useState('auto')
  const [fecha, setFecha] = useState(fechaInicial || new Date(Date.now() + 86400000).toLocaleDateString('en-CA'))
  const [hora, setHora] = useState('19:00')
  const [nombre, setNombre] = useState('')
  const [dias, setDias] = useState<number[]>([2, 4])
  const [fechaFin, setFechaFin] = useState('')
  const [plataformas, setPlataformas] = useState(['instagram', 'facebook'])
  const [instrucciones, setInstrucciones] = useState('')
  const [temasTexto, setTemasTexto] = useState('')
  // Tema libre = pedido a las fábricas (2026-10-30): reel del estudio o carrusel de la Fábrica, en un estilo aprobado, con etiqueta y cuenta
  const [fabricaTipo, setFabricaTipo] = useState<'reel' | 'carrusel'>('reel')
  const [estilo, setEstilo] = useState('')
  const [estilos, setEstilos] = useState<{ id: string; nombre: string; kit: string }[]>([])
  const [etiquetas, setEtiquetas] = useState<string[]>([])
  const [cuenta, setCuenta] = useState({ ig: '', pagina: '' })
  const [cuentas, setCuentas] = useState<CuentaContenido[]>([])
  const [aprobacion, setAprobacion] = useState(true)
  const [guardando, setGuardando] = useState(false)

  const esTema = origen === 'tema'
  useEffect(() => {
    if (!esTema || estilos.length) return
    acaFetch<{ items: { nombre: string; tipo: string; contenido: { estado?: string; id_estilo?: string; kit?: string } }[] }>('/api/marketing/estudio')
      .then((r) => setEstilos(r.items.filter((x) => x.tipo === 'estilo' && x.contenido.estado === 'aprobado' && x.contenido.id_estilo)
        .map((x) => ({ id: x.contenido.id_estilo!, nombre: x.nombre, kit: x.contenido.kit === 'carrusel' ? 'carrusel' : 'reel' })).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))))
      .catch(() => undefined)
    acaFetch<{ cuentas: CuentaContenido[] }>('/api/marketing/cuentas-ig').then((d) => setCuentas(d.cuentas)).catch(() => undefined)
  }, [esTema, estilos.length])
  const estilosDelTipo = estilos.filter((x) => x.kit === fabricaTipo)
  useEffect(() => { if (esTema && estilosDelTipo.length && !estilosDelTipo.some((x) => x.id === estilo)) setEstilo(estilosDelTipo[0].id) }, [esTema, estilosDelTipo, estilo])
  const lineaEfectiva: LineaContenido = origen === 'marca_personal' || esTema ? 'marca_personal' : linea
  const esUgc = origen === 'ugc_ia'
  const tipoEfectivo: TipoContenido = esTema ? fabricaTipo : esUgc ? 'reel' : tipo
  const opcionesFuente = useMemo(
    () => fuentes.filter((f) => FUENTES_POR_LINEA[lineaEfectiva].includes(f.source)),
    [fuentes, lineaEfectiva]
  )
  const fuente = opcionesFuente.find((f) => `${f.source}:${f.id}` === fuenteClave)
  const creditos = creditosEstimados(origen, tipoEfectivo, visual, duracion)

  function alternar<T>(lista: T[], valor: T) {
    return lista.includes(valor) ? lista.filter((v) => v !== valor) : [...lista, valor]
  }

  async function guardar() {
    if (!plataformas.length) return toast.error('Elige al menos una plataforma')
    if (modo === 'regla' && (!nombre.trim() || !dias.length)) return toast.error('Ponle un nombre y elige los días')
    const temas = temasTexto.split(String.fromCharCode(10)).map((t) => t.trim()).filter(Boolean)
    if (esTema && !temas.length) return toast.error('Escribe al menos un tema')
    setGuardando(true)
    const comun = {
      origen,
      linea: lineaEfectiva,
      tipo: tipoEfectivo,
      duracion,
      visual,
      plataformas,
      instrucciones,
      requiere_aprobacion: aprobacion,
      propiedad_source: fuente?.source,
      propiedad_id: fuente?.id,
      propiedad_nombre: fuente?.nombre,
      ...(esTema ? { ...(modo === 'pieza' ? { tema: temas[0] } : { temas }), herramienta: 'contenido',
        motor_imagen: fabricaTipo === 'carrusel' ? 'carrusel' : 'hyperframes', estilo: estilo || undefined, imagenes: 'codigo', duracion_s: 30, nivel: 'estandar',
        ...(fabricaTipo === 'carrusel' ? { formato: '4:5', laminas: '5 a 8' } : {}),
        etiquetas: etiquetas.length ? etiquetas : undefined, cuenta_ig: cuenta.ig || undefined, pagina_id: cuenta.pagina || undefined } : {}),
    }
    try {
      if (modo === 'pieza') {
        await accionContenidoIA('crear_pieza', {
          ...comun,
          fecha_programada: new Date(`${fecha}T${hora}:00-05:00`).toISOString(),
        })
        toast.success('Pieza en cola: la IA la tendrá lista en unos minutos')
      } else {
        await accionContenidoIA('crear_regla', {
          ...comun, nombre: nombre.trim(), dias_semana: dias, hora, fecha_inicio: fecha, fecha_fin: fechaFin || null,
        })
        toast.success('Programación creada')
      }
      onCreado()
      onClose()
    } catch (e: any) {
      toast.error(e.message)
    }
    setGuardando(false)
  }

  const campo = 'mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm bg-white'
  const etiqueta = 'text-xs font-medium text-text-muted'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between p-5 border-b border-border">
          <div>
            <h3 className="font-semibold">{modo === 'pieza' ? 'Nueva pieza' : 'Nueva programación recurrente'}</h3>
            <p className="text-xs text-text-muted">
              {modo === 'pieza' ? 'La IA la produce y la deja en el calendario' : 'La IA producirá una pieza en cada fecha que se repita'}
            </p>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-surface-alt" aria-label="Cerrar"><X size={18} /></button>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto">
          {modo === 'regla' && (
            <label className="block">
              <span className={etiqueta}>Nombre</span>
              <input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej. Reel de cargotectura de los martes" className={campo} />
            </label>
          )}

          <div>
            <span className={etiqueta}>Origen del contenido</span>
            <div className="mt-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {ORIGENES.map((o) => (
                <button key={o.id} type="button" disabled={!o.disponible}
                  onClick={() => { setOrigen(o.id); if (o.id === 'ugc_ia') setDuracion(8); else if (duracion > 10) setDuracion(5) }}
                  className={`text-left rounded-lg border p-3 transition ${
                    origen === o.id ? 'border-accent bg-accent/5 ring-1 ring-accent' : 'border-border hover:border-gray-300'
                  } disabled:opacity-40 disabled:cursor-not-allowed`}>
                  <div className="text-sm font-medium">{o.titulo}</div>
                  <div className="text-xs text-text-muted">{o.detalle}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {origen !== 'marca_personal' && !esTema && (
              <label className="block">
                <span className={etiqueta}>Línea de negocio</span>
                <select value={linea} onChange={(e) => { setLinea(e.target.value as LineaContenido); setFuenteClave('auto') }} className={campo}>
                  <option value="inmobiliario">{LINEAS.inmobiliario}</option>
                  <option value="cargotectura">{LINEAS.cargotectura}</option>
                </select>
              </label>
            )}
            {!esUgc && !esTema && (
              <label className="block">
                <span className={etiqueta}>Formato</span>
                <select value={tipo} onChange={(e) => setTipo(e.target.value as TipoContenido)} className={campo}>
                  <option value="post">{TIPOS.post}</option>
                  <option value="carrusel">{TIPOS.carrusel}</option>
                  <option value="reel">{TIPOS.reel}</option>
                  <option value="story">{TIPOS.story}</option>
                </select>
              </label>
            )}
            {(tipoEfectivo === 'reel' || esUgc) && !esTema && (
              <label className="block">
                <span className={etiqueta}>Duración</span>
                <select value={duracion} onChange={(e) => setDuracion(Number(e.target.value))} className={campo}>
                  {(esUgc ? [8, 15] : [5, 10]).map((d) => <option key={d} value={d}>{d} segundos</option>)}
                </select>
              </label>
            )}
          </div>

          {origen === 'manual' ? (
            <div className="rounded-lg border border-dashed border-border p-5 text-center space-y-3">
              <p className="text-sm text-text-muted">En el estudio manual eliges la ficha, tus fotos o videos y el texto, y publicas o programas al calendario.</p>
              <button type="button" onClick={onAbrirEstudio} className="rounded-lg bg-primary text-white px-4 py-2 text-sm font-medium hover:opacity-90">
                Abrir estudio manual
              </button>
            </div>
          ) : (<>
          {esTema && (
            <div className="space-y-3">
              <label className="block">
                <span className={etiqueta}>{modo === 'pieza' ? 'Tema (lo que quieres contar)' : 'Temas (uno por línea; cada fecha usa el siguiente)'}</span>
                <textarea value={temasTexto} onChange={(e) => setTemasTexto(e.target.value)} rows={modo === 'pieza' ? 2 : 5} maxLength={4000}
                  placeholder={modo === 'pieza' ? 'Ej. Cómo freír un huevo perfecto' : 'Un tema por línea: Cómo freír un huevo perfecto · 3 errores al escribir un prompt · Por qué tu primer curso de IA debe ser corto'} className={campo} />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className={etiqueta}>Qué hace la fábrica <Ayuda termino="pedido_fabrica" /></span>
                  <select value={fabricaTipo} onChange={(e) => setFabricaTipo(e.target.value as 'reel' | 'carrusel')} className={campo}>
                    <option value="reel">Reel (estudio de tu PC)</option>
                    <option value="carrusel">Carrusel (Fábrica de carruseles)</option>
                  </select>
                </label>
                <label className="block">
                  <span className={etiqueta}>Estilo <Ayuda termino="estilo_reel" /></span>
                  <select value={estilo} onChange={(e) => setEstilo(e.target.value)} className={campo}>
                    {!estilosDelTipo.length && <option value="">Cargando estilos…</option>}
                    {estilosDelTipo.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
                  </select>
                </label>
              </div>
              <div className="grid gap-1">
                <span className={etiqueta}>Etiqueta y cuenta</span>
                <EtiquetasContenido etiquetas={etiquetas} cuenta={cuenta.ig} cuentas={cuentas}
                  alCambiar={(c) => { if (c.etiquetas) setEtiquetas(c.etiquetas); if (c.cuenta_ig !== undefined) setCuenta({ ig: c.cuenta_ig, pagina: c.pagina_id || '' }) }} />
                {etiquetas.includes('ads') && <p className="text-[11px] text-violet-700">«Ads»: cada pieza se publica apenas la fábrica la termine y pase la revisión.</p>}
              </div>
              <p className="text-[11px] text-text-muted">La hace tu PC con el estilo elegido (0 créditos). Llega a «por aprobar» en Animaciones o Carruseles y también se ve aquí en el calendario.</p>
            </div>
          )}
          {origen !== 'marca_personal' && !esTema && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block">
                <span className={etiqueta}>{origen === 'crm' ? 'Propiedad o producto' : 'Referencia (opcional)'}</span>
                <select value={fuenteClave} onChange={(e) => setFuenteClave(e.target.value)} className={campo}>
                  <option value="auto">{origen === 'crm' ? 'Automático: rota entre las fichas' : 'Sin referencia'}</option>
                  {opcionesFuente.map((f) => (
                    <option key={`${f.source}:${f.id}`} value={`${f.source}:${f.id}`}>{f.grupo} · {f.nombre}</option>
                  ))}
                </select>
              </label>
              {origen === 'crm' && (
                <label className="block">
                  <span className={etiqueta}>Estilo visual</span>
                  <select value={visual} onChange={(e) => setVisual(e.target.value)} className={campo}>
                    <option value="auto">Automático (fotos reales si hay)</option>
                    <option value="fotos_reales">Solo fotos reales</option>
                    <option value="render_ia">Render IA basado en la ficha</option>
                  </select>
                </label>
              )}
            </div>
          )}

          {modo === 'pieza' ? (
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className={etiqueta}>Fecha</span>
                <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className={campo} />
              </label>
              <label className="block">
                <span className={etiqueta}>Hora (Ecuador)</span>
                <input type="time" value={hora} onChange={(e) => setHora(e.target.value)} className={campo} />
              </label>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <span className={etiqueta}>Días de la semana</span>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {DIAS.map((d, i) => (
                    <button key={d} type="button" onClick={() => setDias(alternar(dias, i))}
                      className={`rounded-full px-3 py-1.5 text-xs border ${dias.includes(i) ? 'bg-accent text-white border-accent' : 'border-border hover:bg-surface-alt'}`}>
                      {d}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <label className="block">
                  <span className={etiqueta}>Hora (Ecuador)</span>
                  <input type="time" value={hora} onChange={(e) => setHora(e.target.value)} className={campo} />
                </label>
                <label className="block">
                  <span className={etiqueta}>Desde</span>
                  <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className={campo} />
                </label>
                <label className="block">
                  <span className={etiqueta}>Hasta (opcional)</span>
                  <input type="date" value={fechaFin} onChange={(e) => setFechaFin(e.target.value)} className={campo} />
                </label>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-4">
            {['instagram', 'facebook'].map((p) => (
              <label key={p} className="flex items-center gap-2 text-sm capitalize">
                <input type="checkbox" checked={plataformas.includes(p)} onChange={() => setPlataformas(alternar(plataformas, p))} /> {p}
              </label>
            ))}
            {tipoEfectivo === 'story' && (
              <span className="w-full text-xs text-amber-700">Las historias se publican solo en Instagram.</span>
            )}
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={aprobacion} onChange={(e) => setAprobacion(e.target.checked)} /> Requiere mi aprobación antes de publicar
            </label>
          </div>

          <label className="block">
            <span className={etiqueta}>Instrucciones para la IA (opcional)</span>
            <textarea value={instrucciones} onChange={(e) => setInstrucciones(e.target.value)} rows={3}
              placeholder={esUgc ? 'Ej. Hook polémico: vender solo con un letrero es perder meses. Que el propietario quiera contratarnos.' : 'Ej. Destaca la vista al valle y que se entrega en 20 días. Tono cercano.'}
              className={campo} />
          </label>
          </>)}
        </div>

        <div className="flex items-center justify-between p-5 border-t border-border">
          <span className="text-xs text-text-muted">
            Costo estimado: <b>{creditos === 0 ? '0 créditos (fotos reales)' : `~${creditos} créditos Higgsfield`}</b>
            {modo === 'regla' ? ' por pieza' : ''}
          </span>
          <button onClick={guardar} disabled={guardando || origen === 'manual'}
            className="flex items-center gap-2 rounded-lg bg-accent text-white px-5 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50">
            {guardando && <Loader2 size={16} className="animate-spin" />}
            {modo === 'pieza' ? 'Crear pieza' : 'Crear programación'}
          </button>
        </div>
      </div>
    </div>
  )
}
