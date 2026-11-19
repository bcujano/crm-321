'use client'

// Panel de configuración del estilo (Byron, 2026-11-19: «cuando creo el estilo a partir de la referencia necesito un panel de configuración
// del prompt: necesito explicar qué quiero de esa referencia, lo más profundo posible»).
// Cada aspecto (forma, gancho, ritmo, tono, paleta…) se marca «tomarlo igual», «adaptarlo» o «no tomarlo», con su explicación. Más qué NO copiar,
// a qué cuentas aplica, para qué tipo de contenido y notas libres largas. El texto entra completo en el encargo de tu PC y queda en la ficha
// del estilo, editable. Si la referencia ya está analizada, cada campo muestra lo que tu PC vio (para no escribir a ciegas).
import { useMemo, useState } from 'react'
import { Loader2, Wand2, X } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { CAMPOS_ESTILO, MODOS, TIPOS_CONTENIDO_BASE, textoConfiguracion, type ConfiguracionEstilo, type MarcaContenido, type ModoCampo } from '@/lib/marketing/destino-referencia'
import type { AnalisisReferencia } from './FichaReferencia'

/** Lo que el análisis de la referencia ya dice de cada aspecto (solo como guía; no se copia al encargo). */
function vistoEn(a: AnalisisReferencia | undefined, clave: string): string {
  if (!a || a.estado !== 'listo') return ''
  const ev = a.estilo_visual || {}
  const x: Record<string, (string | undefined | false)[]> = {
    forma: [ev.encuadre, ev.movimiento], gancho: [a.gancho?.se_ve, a.gancho?.texto && `Texto: ${a.gancho.texto}`, a.gancho?.por_que],
    ritmo: [a.ritmo?.descripcion, typeof a.ritmo?.cortes === 'number' && `${a.ritmo.cortes} cortes`], estructura: [a.tramos?.map((t) => t.funcion).filter(Boolean).join(' → ')],
    tono: [a.sonido?.voz, a.emocion && `Emoción: ${a.emocion}`], paleta: [ev.paleta?.join(', ')], tipografia: [ev.tipografia], personajes: [],
    sonido: [a.sonido?.musica, a.sonido?.efectos], duracion: [typeof a.duracion_s === 'number' && `${Math.round(a.duracion_s)} s`],
  }
  return (x[clave] || []).filter(Boolean).join(' · ').slice(0, 400)
}

export function PanelEstilo({ kit, titulo, inicial, marcas, analisis, cuentasRef, tiposRef, referencia, onCerrar, onEnviar, textoBoton }: {
  kit: 'reel' | 'carrusel'; titulo: string; inicial?: ConfiguracionEstilo; marcas: MarcaContenido[]; analisis?: AnalisisReferencia
  cuentasRef?: string[]; tiposRef?: string[]; referencia?: string
  onCerrar: () => void; onEnviar: (cfg: ConfiguracionEstilo) => Promise<void>; textoBoton: string
}) {
  const [cfg, setCfg] = useState<ConfiguracionEstilo>(inicial || { campos: {}, cuentas: cuentasRef || [], tipos: tiposRef || [] })
  const [enviando, setEnviando] = useState(false)
  const [verTexto, setVerTexto] = useState(false)
  const campos = CAMPOS_ESTILO.filter((c) => !c.solo || c.solo === kit)
  const set = (clave: string, v: { modo?: ModoCampo; texto?: string }) => setCfg((c) => ({ ...c, campos: { ...c.campos, [clave]: { ...c.campos[clave], ...v } } }))
  const alternar = (xs: string[] = [], x: string) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x])
  const texto = useMemo(() => textoConfiguracion(cfg, { kit, referencia, marcas }), [cfg, kit, referencia, marcas])
  const llenos = campos.filter((c) => cfg.campos[c.clave]?.modo || cfg.campos[c.clave]?.texto).length

  async function enviar() {
    setEnviando(true)
    try { await onEnviar(cfg) } finally { setEnviando(false) }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-black/60 p-3" onClick={onCerrar}>
      <div className="my-4 w-full max-w-4xl rounded-xl bg-white p-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold">{titulo} <Ayuda termino="configuracion_estilo" /></p>
            <p className="mt-0.5 text-[11px] text-text-muted">Explica qué quieres de esta referencia y qué no. Lo que escribas va completo a tu PC; lo que dejes en blanco lo decide ella con la regla de fidelidad (copiar fiel, con ligeros cambios de marca).{analisis?.estado === 'listo' ? ' Debajo de cada campo ves lo que tu PC vio en la referencia.' : ''}</p>
          </div>
          <button type="button" onClick={onCerrar} className="rounded-lg border border-border p-1.5" aria-label="Cerrar"><X size={14} /></button>
        </div>

        <div className="grid gap-2 md:grid-cols-2">
          {campos.map((c) => {
            const v = cfg.campos[c.clave] || {}, visto = vistoEn(analisis, c.clave)
            return (
              <div key={c.clave} className="rounded-lg border border-border p-2">
                <div className="mb-1 flex flex-wrap items-center gap-1">
                  <p className="mr-auto text-xs font-medium">{c.titulo}</p>
                  {MODOS.map((m) => <button key={m.valor} type="button" onClick={() => set(c.clave, { modo: v.modo === m.valor ? undefined : m.valor })}
                    className={`rounded-full border px-2 py-0.5 text-[10px] ${v.modo === m.valor ? (m.valor === 'no' ? 'border-red-600 bg-red-600 text-white' : 'border-accent bg-accent text-white') : 'border-border text-text-muted'}`}>{m.texto}</button>)}
                </div>
                <textarea rows={2} value={v.texto || ''} onChange={(e) => set(c.clave, { texto: e.target.value })} placeholder={c.ayuda} className="w-full rounded-lg border border-border px-2 py-1 text-[11px]" />
                {visto && <p className="mt-0.5 text-[10px] text-text-muted"><b>Tu PC vio:</b> {visto}</p>}
              </div>)
          })}
        </div>

        <div className="mt-2 grid gap-2">
          <label className="block rounded-lg border border-red-200 bg-red-50/40 p-2 text-xs font-medium text-red-800">Qué NO copiar
            <textarea rows={2} value={cfg.no_copiar || ''} onChange={(e) => setCfg({ ...cfg, no_copiar: e.target.value })} placeholder="Personajes con derechos, el logo, una muletilla, la música, un color, la forma de cerrar…" className="mt-1 w-full rounded-lg border border-border bg-white px-2 py-1 text-[11px] font-normal text-text" /></label>
          <div className="rounded-lg border border-border p-2">
            <p className="mb-1 text-xs font-medium">A qué cuentas aplica <Ayuda termino="destino_referencia" /></p>
            <div className="flex flex-wrap gap-1">{marcas.map((m) => <button key={m.id} type="button" onClick={() => setCfg({ ...cfg, cuentas: alternar(cfg.cuentas, m.id) })}
              className={`rounded-full border px-2.5 py-1 text-xs ${cfg.cuentas?.includes(m.id) ? 'border-accent bg-accent text-white' : 'border-border'}`}>{m.nombre}</button>)}</div>
            <p className="mt-1 text-[10px] text-text-muted">{cfg.cuentas?.length ? 'El estilo solo se usará en estas cuentas, y el ejemplo se hace para la primera.' : 'Sin elegir: el estilo puede usarse en cualquier cuenta (el ejemplo se hace para 321).'}</p>
            <p className="mb-1 mt-2 text-xs font-medium">Para qué tipo de contenido <Ayuda termino="tipo_contenido_referencia" /></p>
            <div className="flex flex-wrap gap-1">{[...new Set([...TIPOS_CONTENIDO_BASE, ...(tiposRef || []), ...(cfg.tipos || [])])].map((t) => <button key={t} type="button" onClick={() => setCfg({ ...cfg, tipos: alternar(cfg.tipos, t) })}
              className={`rounded-full border px-2 py-0.5 text-[11px] ${cfg.tipos?.includes(t) ? 'border-primary bg-primary text-white' : 'border-border'}`}>{t}</button>)}</div>
          </div>
          <label className="block text-xs font-medium">Notas libres (todo lo que quieras explicar, sin límite práctico)
            <textarea rows={6} value={cfg.notas || ''} onChange={(e) => setCfg({ ...cfg, notas: e.target.value })} placeholder="Por qué te gustó, qué sentiste al verla, a quién quieres que le hable, qué ejemplos tienes en mente, qué salió mal en otros estilos parecidos…" className="mt-1 w-full rounded-lg border border-border px-2 py-1 text-[11px] font-normal" /></label>
        </div>

        <details open={verTexto} onToggle={(e) => setVerTexto((e.target as HTMLDetailsElement).open)} className="mt-2 rounded-lg border border-border p-2">
          <summary className="cursor-pointer text-[11px] font-medium">Así lo recibe tu PC ({texto.length.toLocaleString('es-EC')} caracteres)</summary>
          {verTexto && <pre className="mt-1 max-h-64 overflow-y-auto whitespace-pre-wrap text-[10px] text-text-muted">{texto}</pre>}
        </details>

        <div className="mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-border pt-3">
          <span className="mr-auto text-[11px] text-text-muted">{llenos} de {campos.length} aspectos explicados</span>
          <button type="button" onClick={onCerrar} className="rounded-lg border border-border px-3 py-1.5 text-xs">Cancelar</button>
          <button type="button" disabled={enviando} onClick={enviar} className="inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white">{enviando ? <Loader2 size={12} className="animate-spin" /> : <Wand2 size={12} />} {textoBoton}</button>
        </div>
      </div>
    </div>
  )
}
