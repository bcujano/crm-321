'use client'

// «Qué piezas traen clientes» (atribución, 2026-11-02): de qué reel, carrusel o post viene cada lead y cuánto dinero dejó.
// Cuentas en lib/marketing/atribucion-resultados.ts; las lecturas, en lib/lecturas-atribucion.ts. Ningún número lo escribe un modelo.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Loader2, RefreshCw } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { acaFetch } from '@/lib/academy/cliente'
import { lecturasAtribucion, lecturasPalabras } from '@/lib/lecturas-atribucion'
import type { ContadorPalabras } from '@/lib/marketing/contador-palabras'
import type { EmbudoPalabras, FilaEmbudo } from '@/lib/marketing/embudo-palabras'
import type { Atribucion, GrupoAtr } from '@/lib/marketing/atribucion-resultados'

type Respuesta = Atribucion & { pendienteMigracion?: boolean; palabras?: EmbudoPalabras | null; contador?: ContadorPalabras | null; citas?: { total: number; conPieza: number; porPieza: Record<string, number> } | null }
const usd = (n: number) => '$' + Math.round(n).toLocaleString('es-EC')

function Tabla({ titulo, filas, nombre }: { titulo: string; filas: GrupoAtr[]; nombre: (c: string) => React.ReactNode }) {
  if (!filas.length) return null
  return (
    <div className="overflow-x-auto">
      <p className="mb-1 text-xs font-medium text-text-muted">{titulo}</p>
      <table className="w-full text-xs">
        <thead><tr className="border-b border-border text-left text-text-muted">
          <th className="py-1 pr-3 font-medium">Nombre</th><th className="px-2 text-right font-medium">Leads</th><th className="px-2 text-right font-medium">Avanzaron</th>
          <th className="px-2 text-right font-medium">Cotizados</th><th className="px-2 text-right font-medium">Ventas</th><th className="pl-2 text-right font-medium">Dólares</th>
        </tr></thead>
        <tbody>{filas.map((g) => (
          <tr key={g.clave} className="border-b border-border/50">
            <td className="py-1 pr-3">{nombre(g.clave)}{g.leads < 10 && <span className="ml-1 text-[10px] text-text-muted">muestra insuficiente <Ayuda termino="muestra_insuficiente" /></span>}</td>
            <td className="px-2 text-right tabular-nums">{g.leads}</td><td className="px-2 text-right tabular-nums">{g.avanzaron}</td>
            <td className="px-2 text-right tabular-nums">{g.cotizados}</td>
            <td className="px-2 text-right tabular-nums">{g.ventas}{g.ventasSinMonto > 0 && <span className="text-[10px] text-amber-700"> ({g.ventasSinMonto} sin monto)</span>}</td>
            <td className="pl-2 text-right tabular-nums">{g.dolares ? usd(g.dolares) : '—'}</td>
          </tr>))}
        </tbody>
      </table>
    </div>
  )
}

export function QuePiezasTraenClientes() {
  const [a, setA] = useState<Respuesta | null>(null)
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(true)
  const cargar = useCallback(async () => {
    setCargando(true); setError('')
    try { setA(await acaFetch<Respuesta>('/api/marketing/atribucion')) } catch (e) { setError((e as Error).message) }
    setCargando(false)
  }, [])
  useEffect(() => { void cargar() }, [cargar])
  const nombre = useCallback((c: string) => (c === 'reel' ? 'Reels' : c === 'carrusel' ? 'Carruseles' : c), [])
  const lecturas = useMemo(() => (a && !a.pendienteMigracion ? [...lecturasPalabras(a.palabras), ...lecturasAtribucion(a, nombre)] : []), [a, nombre])
  const nombrePieza = useCallback((c: string) => {
    const f = a?.porPieza.find((x) => x.clave === c)
    return <span><span className="font-mono">{c}</span>{f?.pieza ? ` · ${f.pieza.tema.slice(0, 60) || 'sin tema'}` : ' · pieza desconocida'}</span>
  }, [a])

  return (
    <section className="mb-4 rounded-xl border border-border bg-white p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-1.5 text-sm font-semibold">Qué piezas traen clientes <Ayuda termino="que_piezas_traen_clientes" /></h2>
        <button type="button" onClick={() => void cargar()} disabled={cargando} className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs hover:border-accent disabled:opacity-50">
          <RefreshCw size={12} className={cargando ? 'animate-spin' : ''} /> Actualizar</button>
      </div>
      {cargando && !a && <p className="py-6 text-center text-xs text-text-muted"><Loader2 className="mr-1 inline animate-spin" size={13} />Leyendo los leads…</p>}
      {error && <p className="rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</p>}
      {a?.pendienteMigracion && <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">Todavía falta activar el rastreo de piezas en la base de datos (migración 100). Hasta entonces no se guarda de qué pieza viene cada lead.</p>}
      {a && !a.pendienteMigracion && (
        <div className="grid gap-4">
          <Lecturas items={lecturas} titulo="¿Qué hago con esto?" className="rounded-xl border border-border bg-white" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[['Leads (90 días)', String(a.leadsTotales)], ['Con pieza de origen', `${a.leadsTrazados}`], ['Origen desconocido', String(a.leadsTotales - a.leadsTrazados)], ['Dólares de piezas', a.dolaresTotales ? usd(a.dolaresTotales) : '—'], ...(a.citas ? [['Citas con pieza', `${a.citas.conPieza} de ${a.citas.total}`]] : [])].map(([t, v], i) => (
              <div key={t} className="rounded-lg border border-border p-3">
                <p className="flex items-center gap-1 text-[11px] text-text-muted">{t} {i === 2 && <Ayuda termino="origen_desconocido" />}{t === 'Citas con pieza' && <Ayuda termino="citas_con_pieza" />}</p>
                <p className="text-lg font-semibold tabular-nums">{v}</p>
              </div>))}
          </div>
          {a.leadsTrazados === 0
            ? <p className="py-3 text-center text-xs text-text-muted">Aún no hay leads con pieza de origen. Las piezas nuevas ya llevan su código <Ayuda termino="codigo_pieza" />; aparecerán aquí cuando alguien escriba o se registre desde ellas.</p>
            : <div className="grid gap-4">
                <Tabla titulo="Por pieza" filas={a.porPieza.slice(0, 15)} nombre={nombrePieza} />
                <Tabla titulo="Por marca" filas={a.porMarca} nombre={nombre} />
                <Tabla titulo="Por estilo" filas={a.porEstilo} nombre={nombre} />
                <Tabla titulo="Por tipo" filas={a.porTipo} nombre={nombre} />
              </div>}
          {a.contador && <Contador c={a.contador} />}
          {!!a.palabras?.comentarios && <Embudo filas={a.palabras.porPalabra} porPieza={a.palabras.porPieza} />}
          <p className="text-[11px] text-text-muted">Solo cuenta lo que se puede rastrear (enlace con código, mensaje de WhatsApp con código o palabra clave). Se toma la primera pieza que trajo al lead.</p>
        </div>
      )}
    </section>
  )
}

/** De la palabra clave a la reserva pagada: el único éxito es la reserva o la compra (Byron, 2026-11-03). */
function Embudo({ filas, porPieza }: { filas: FilaEmbudo[]; porPieza: FilaEmbudo[] }) {
  const [verPiezas, setVerPiezas] = useState(false)
  const lista = verPiezas ? porPieza.slice(0, 20) : filas
  return (
    <div className="overflow-x-auto">
      <div className="mb-1 flex items-center justify-between gap-2">
        <p className="flex items-center gap-1 text-xs font-medium text-text-muted">De la palabra clave a la reserva <Ayuda termino="embudo_palabra_clave" /></p>
        <button type="button" onClick={() => setVerPiezas((v) => !v)} className="text-[11px] text-accent hover:underline">{verPiezas ? 'Ver por palabra' : 'Ver por pieza'}</button>
      </div>
      <table className="w-full text-xs">
        <thead><tr className="border-b border-border text-left text-text-muted">
          <th className="py-1 pr-3 font-medium">{verPiezas ? 'Pieza · palabra' : 'Palabra'}</th><th className="px-2 text-right font-medium">Comentarios</th><th className="px-2 text-right font-medium">Personas</th>
          <th className="px-2 text-right font-medium">Con teléfono</th><th className="px-2 text-right font-medium">Videollamada</th><th className="px-2 text-right font-medium">Reservas pagadas</th><th className="pl-2 text-right font-medium">Ventas</th>
        </tr></thead>
        <tbody>{lista.map((f) => (
          <tr key={f.clave} className="border-b border-border/50">
            <td className="py-1 pr-3 font-mono">{f.clave}</td>
            <td className="px-2 text-right tabular-nums">{f.comentarios}</td><td className="px-2 text-right tabular-nums">{f.personas}</td>
            <td className="px-2 text-right tabular-nums">{f.conTelefono}</td><td className="px-2 text-right tabular-nums">{f.videollamada}</td>
            <td className="px-2 text-right tabular-nums font-semibold">{f.reservas}{f.dolaresReserva ? ` · ${usd(f.dolaresReserva)}` : ''}</td>
            <td className="pl-2 text-right tabular-nums">{f.ventas}{f.dolaresVenta ? ` · ${usd(f.dolaresVenta)}` : ''}</td>
          </tr>))}
        </tbody>
      </table>
    </div>
  )
}

/** Cuántas personas comentaron cada palabra clave, por marca y por semana (orden 1 del plan en dólares). */
function Contador({ c }: { c: ContadorPalabras }) {
  const marcas = [...new Set(c.filas.flatMap((f) => Object.keys(f.porMarca)))].sort()
  const sem = (iso: string) => iso.slice(8, 10) + '/' + iso.slice(5, 7)
  return (
    <div className="overflow-x-auto">
      <p className="mb-1 flex items-center gap-1 text-xs font-medium text-text-muted">Palabras clave: cuánta gente comenta cada una <Ayuda termino="contador_palabra_clave" /></p>
      <table className="w-full text-xs">
        <thead><tr className="border-b border-border text-left text-text-muted">
          <th className="py-1 pr-3 font-medium">Palabra</th><th className="px-2 text-right font-medium">Comentarios</th><th className="px-2 text-right font-medium">Personas</th>
          {marcas.map((m) => <th key={m} className="px-2 text-right font-medium">{m}</th>)}
          {c.semanas.map((w) => <th key={w} className="px-1 text-right font-normal" title={`Semana del ${w}`}>{sem(w)}</th>)}
        </tr></thead>
        <tbody>{c.filas.map((f) => (
          <tr key={f.palabra} className="border-b border-border/50">
            <td className="py-1 pr-3 font-mono">{f.palabra}</td>
            <td className="px-2 text-right tabular-nums">{f.comentarios}</td><td className="px-2 text-right tabular-nums">{f.personas}</td>
            {marcas.map((m) => <td key={m} className="px-2 text-right tabular-nums">{f.porMarca[m] || '—'}</td>)}
            {f.porSemana.map((n, i) => <td key={i} className="px-1 text-right tabular-nums text-text-muted">{n || '·'}</td>)}
          </tr>))}
        </tbody>
      </table>
      {c.comentarios < 10 && <p className="mt-1 text-[11px] text-text-muted">Muestra insuficiente <Ayuda termino="muestra_insuficiente" />: con menos de 10 comentarios no se compara una palabra con otra.</p>}
    </div>
  )
}
