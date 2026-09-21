'use client'

// Buscador de lotes y predios del catastro municipal: captación para desarrolladores y corredores.
// Un millón de predios oficiales con filtros de verdad. No es scraping: es la API abierta del DMQ.
import { useCallback, useEffect, useState } from 'react'
import { Building2, Loader2, Recycle, Search } from 'lucide-react'
import { buscarLotesMunicipio, fetchParroquiasMunicipio } from '@/lib/api'
import { toast } from '@/lib/toast'
import { Kpi, PageHeader } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import FuenteMunicipio from '@/components/municipio/FuenteMunicipio'

const usd = (n: number | null | undefined) => (n || n === 0 ? '$' + Number(n).toLocaleString('es-EC', { maximumFractionDigits: 0 }) : '—')
const m2 = (n: number | null | undefined) => (n || n === 0 ? Number(n).toLocaleString('es-EC', { maximumFractionDigits: 0 }) + ' m²' : '—')

const DESTINOS = ['', 'HABITACIONAL', 'COMERCIAL', 'INDUSTRIAL', 'AGRICOLA', 'EDUCACIÓN', 'HOTEL', 'SERVICIOS', 'ESPACIO PÚBLICO']
const TIPOS = [
  { v: '', l: 'Cualquiera' },
  { v: 'CONSTRUCTORAS', l: 'Constructoras' },
  { v: 'COMPAÑIAS', l: 'Compañías' },
  { v: 'JURÍDICO', l: 'Personas jurídicas' },
  { v: 'BANCOS', l: 'Bancos' },
  { v: 'COOPERATIVA', l: 'Cooperativas' },
  { v: 'NATURAL', l: 'Personas naturales' },
]

export default function LotesPage() {
  const [modo, setModo] = useState<'catastro' | 'reciclaje'>('catastro')
  const [opciones, setOpciones] = useState<{ parroquias: string[]; zonales: string[] }>({ parroquias: [], zonales: [] })
  const [f, setF] = useState<any>({ parroquia: '', destino: '', tipo_propietario: '', terreno_min: 1000, terreno_max: '', avaluo_min: '', avaluo_max: '', solo_sin_construir: true, excluir_derechos_acciones: true })
  const [r, setR] = useState<any>(null)
  const [ocupado, setOcupado] = useState(false)
  const [empresa, setEmpresa] = useState<any>(null)

  const cargar = useCallback(async () => {
    try { setOpciones(await fetchParroquiasMunicipio()) } catch { /* los desplegables quedan vacíos y se puede buscar igual */ }
  }, [])
  useEffect(() => { cargar() }, [cargar])

  async function buscar() {
    setOcupado(true); setR(null); setEmpresa(null)
    try {
      const cuerpo = modo === 'reciclaje'
        ? { accion: 'reciclaje', parroquia: f.parroquia || undefined, terreno_min: Number(f.terreno_min) || undefined, limite: 100 }
        : {
          parroquia: f.parroquia || undefined, destino: f.destino || undefined, tipo_propietario: f.tipo_propietario || undefined,
          terreno_min: Number(f.terreno_min) || undefined, terreno_max: Number(f.terreno_max) || undefined,
          avaluo_min: Number(f.avaluo_min) || undefined, avaluo_max: Number(f.avaluo_max) || undefined,
          solo_sin_construir: !!f.solo_sin_construir, excluir_derechos_acciones: !!f.excluir_derechos_acciones, limite: 100,
        }
      const res = await buscarLotesMunicipio(cuerpo)
      setR(res)
      const n = res.total ?? (res.predios?.length || res.lotes?.length || 0)
      toast.success(n ? `${n.toLocaleString('es-EC')} resultados` : 'Sin resultados: abre los filtros')
    } catch (e: any) { toast.error(e.message) } finally { setOcupado(false) }
  }

  async function verEmpresa(ruc: string) {
    setEmpresa({ cargando: true })
    try { const x = await buscarLotesMunicipio({ accion: 'sri', ruc }); setEmpresa(x.empresa || { error: 'El SRI no devolvió datos.' }) }
    catch (e: any) { setEmpresa({ error: e.message }) }
  }

  const filas = modo === 'reciclaje' ? r?.lotes : r?.predios

  return (
    <div>
      <PageHeader eyebrow="Municipio" title="Lotes y oportunidades"
        subtitle="Busca en el catastro oficial de Quito: terrenos vacíos, predios por avalúo, por dueño o por uso. Y los lotes que el Municipio marcó para redesarrollo." />

      <div className="flex gap-6 border-b border-border mb-5">
        {([['catastro', 'Catastro completo'], ['reciclaje', 'Reciclaje edificatorio']] as const).map(([id, label]) => (
          <button key={id} onClick={() => { setModo(id); setR(null) }}
            className={`pb-2.5 text-sm font-medium border-b-2 -mb-px transition inline-flex items-center gap-1.5 ${modo === id ? 'border-accent text-text' : 'border-transparent text-text-muted hover:text-text'}`}>
            {id === 'reciclaje' && <Recycle size={14} />}{label}
            {id === 'reciclaje' && <Ayuda termino="reciclaje_edificatorio" />}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-border p-5 mb-5">
        <div className="grid sm:grid-cols-3 lg:grid-cols-4 gap-3">
          <label className="block"><span className="text-xs text-text-muted">Parroquia</span>
            <select value={f.parroquia} onChange={(e) => setF({ ...f, parroquia: e.target.value })} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm">
              <option value="">Todas</option>
              {opciones.parroquias.map((p) => <option key={p} value={p}>{p}</option>)}
            </select></label>
          <label className="block"><span className="text-xs text-text-muted">Terreno desde (m²)</span>
            <input type="number" value={f.terreno_min} onChange={(e) => setF({ ...f, terreno_min: e.target.value })} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm" /></label>
          {modo === 'catastro' && (
            <>
              <label className="block"><span className="text-xs text-text-muted">Terreno hasta (m²)</span>
                <input type="number" value={f.terreno_max} onChange={(e) => setF({ ...f, terreno_max: e.target.value })} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm" /></label>
              <label className="block"><span className="text-xs text-text-muted inline-flex items-center gap-1">Destino económico <Ayuda termino="destino_economico" /></span>
                <select value={f.destino} onChange={(e) => setF({ ...f, destino: e.target.value })} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm">
                  {DESTINOS.map((d) => <option key={d} value={d}>{d || 'Cualquiera'}</option>)}
                </select></label>
              <label className="block"><span className="text-xs text-text-muted inline-flex items-center gap-1">Tipo de dueño <Ayuda termino="tipo_propietario" /></span>
                <select value={f.tipo_propietario} onChange={(e) => setF({ ...f, tipo_propietario: e.target.value })} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm">
                  {TIPOS.map((t) => <option key={t.v} value={t.v}>{t.l}</option>)}
                </select></label>
              <label className="block"><span className="text-xs text-text-muted inline-flex items-center gap-1">Avalúo desde <Ayuda termino="avaluo_municipal" /></span>
                <input type="number" value={f.avaluo_min} onChange={(e) => setF({ ...f, avaluo_min: e.target.value })} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm" /></label>
              <label className="block"><span className="text-xs text-text-muted">Avalúo hasta</span>
                <input type="number" value={f.avaluo_max} onChange={(e) => setF({ ...f, avaluo_max: e.target.value })} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm" /></label>
              <div className="flex flex-col justify-end gap-1.5 text-xs">
                <label className="flex items-center gap-2"><input type="checkbox" checked={f.solo_sin_construir} onChange={(e) => setF({ ...f, solo_sin_construir: e.target.checked })} /> Solo terrenos sin construir</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={f.excluir_derechos_acciones} onChange={(e) => setF({ ...f, excluir_derechos_acciones: e.target.checked })} /> Excluir derechos y acciones <Ayuda termino="derechos_y_acciones" /></label>
              </div>
            </>
          )}
        </div>
        <button onClick={buscar} disabled={ocupado}
          className="mt-4 rounded-lg bg-primary text-white px-5 py-2 text-sm font-medium disabled:opacity-50 inline-flex items-center gap-2">
          {ocupado ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />} Buscar en el catastro
        </button>
      </div>

      {r && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <Kpi label="Predios que calzan" value={(r.total || 0).toLocaleString('es-EC')} tone="text-accent" />
            <Kpi label="Mostrados" value={(filas?.length || 0).toString()} hint="los de mayor valor primero" />
            <Kpi label="Fuente" value="Municipio" hint="datos abiertos, sin costo" />
          </div>

          <div className="bg-white rounded-xl border border-border p-5 overflow-x-auto">
            {!filas?.length && <p className="text-sm text-text-muted">Ningún predio calza con esos filtros. Prueba bajando el área mínima o quitando el destino.</p>}
            {!!filas?.length && (
              <table className="w-full text-xs min-w-[860px]">
                <thead><tr className="text-left text-text-muted border-b border-border">
                  <th className="pb-2">Clave catastral</th><th>Parroquia</th><th className="text-right">Terreno</th>
                  {modo === 'catastro' ? <><th className="text-right">Construcción</th><th className="text-right">Avalúo</th><th className="text-right">$/m² suelo</th><th>Destino</th><th>Propietario</th></>
                    : <><th className="text-right">Frente</th><th className="text-right">Fondo</th><th>AIVA</th></>}
                </tr></thead>
                <tbody>
                  {filas.map((x: any, i: number) => (
                    <tr key={x.clave_catastral || i} className="border-b border-border last:border-0">
                      <td className="py-2 font-medium tabular-nums">{x.clave_catastral || '—'}</td>
                      <td>{x.parroquia || '—'}</td>
                      <td className="text-right tabular-nums">{m2(x.area_terreno_m2)}</td>
                      {modo === 'catastro' ? (
                        <>
                          <td className="text-right tabular-nums">{m2(x.area_construccion_m2)}</td>
                          <td className="text-right tabular-nums">{usd(x.avaluo_total)}</td>
                          <td className="text-right tabular-nums" title={x.valor_m2_aiva ? `AIVA del sector: $${x.valor_m2_aiva}/m²` : ''}>{usd(x.valor_m2_terreno_municipal)}</td>
                          <td>{x.destino || '—'}</td>
                          <td className="max-w-[220px]">
                            <span className="block truncate" title={x.propietario || ''}>{x.propietario || '—'}</span>
                            {x.ruc
                              ? <button onClick={() => verEmpresa(x.ruc)} className="text-accent text-[11px] inline-flex items-center gap-1"><Building2 size={11} /> ver en el SRI</button>
                              : <span className="text-[11px] text-text-muted">{x.tipo_propietario || ''}</span>}
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="text-right tabular-nums">{x.frente_m ?? '—'}</td>
                          <td className="text-right tabular-nums">{x.fondo_m ?? '—'}</td>
                          <td>{x.aiva || '—'}</td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <FuenteMunicipio fuente={r.fuente} />
          </div>

          {empresa && (
            <div className="bg-white rounded-xl border border-border p-5">
              <p className="eyebrow mb-2 inline-flex items-center gap-1"><Building2 size={13} /> Ficha del SRI <Ayuda termino="ruc_sri" /></p>
              {empresa.cargando && <p className="text-sm text-text-muted inline-flex items-center gap-2"><Loader2 size={14} className="animate-spin" /> Consultando al SRI…</p>}
              {empresa.error && <p className="text-sm text-red-600">{empresa.error}</p>}
              {empresa.razon_social && (
                <>
                  <p className="text-sm font-medium">{empresa.razon_social}</p>
                  <p className="text-xs text-text-muted mt-1">RUC {empresa.ruc} · {empresa.estado} · {empresa.tipo} · desde {empresa.inicio_actividades || '—'}</p>
                  <p className="text-xs text-text-muted mt-1">{empresa.actividad}</p>
                  {!!empresa.representantes?.length && <p className="text-sm mt-2">Representante legal: <b>{empresa.representantes.join(', ')}</b></p>}
                  {!!empresa.establecimientos?.length && (
                    <ul className="mt-2 text-xs text-text-muted space-y-0.5">
                      {empresa.establecimientos.slice(0, 4).map((e: any, i: number) => <li key={i}>{e.matriz ? 'Matriz: ' : ''}{e.direccion}</li>)}
                    </ul>
                  )}
                  <FuenteMunicipio fuente={empresa.fuente} />
                </>
              )}
            </div>
          )}

          <p className="text-[11px] text-text-muted">
            El «$/m² suelo» es el valor unitario que el Municipio aplicó a ese predio, no el del sector: en lotes grandes y rurales baja mucho.
            Los datos del propietario salen de una base de acceso público (catastro del DMQ). Si contactas a alguien de esta lista,
            el primer mensaje debe decir de dónde salió su dato y cómo darse de baja, como exige la LOPDP. Prospección lo hace solo.
          </p>
        </div>
      )}
    </div>
  )
}
