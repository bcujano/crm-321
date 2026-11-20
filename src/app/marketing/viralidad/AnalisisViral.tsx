'use client'

// Vista del análisis de viralidad (lib/marketing/viralidad.ts). La misma en la herramienta, la ficha de la pieza y la ficha de la referencia:
// qué se espera (solo donde el modelo le gana a la base), qué lo sube o lo baja, cada criterio con su cita y su fuente, qué cambiar, qué no
// se pudo medir y cuánto confiar (la validación del modelo contra la base).
import Ayuda from '@/components/Ayuda'
import { OBJETIVOS } from '@/lib/marketing/modelo-viral'
import type { Analisis, MedicionVideo } from '@/lib/marketing/viralidad'

const x2 = (v: number) => `${v.toLocaleString('es-EC', { maximumFractionDigits: v < 10 ? 1 : 0 })}×`
const n2 = (v: number | null | undefined, d = 1) => (v == null || !Number.isFinite(v) ? '—' : v.toLocaleString('es-EC', { maximumFractionDigits: d }))
function cifra(o: string, v: number) {
  if (o === 'alcance') return `≈ ${n2(v, 0)} personas`
  if (o === 'compartidos' || o === 'guardados') return `≈ ${n2(v * 100, 2)} por cada 100 de alcance`
  if (o === 'seg_promedio') return `≈ ${n2(v)} s vistos en promedio`
  if (o === 'salto_pct') return `≈ ${n2(v, 0)} % lo salta`
  return ''
}
const COMO: Record<string, string> = { modelo: 'lo lee la IA en lo que se dice (con cita literal)', cuenta: 'lo mide el sistema', dato: 'dato de la plataforma' }

export function AnalisisViral({ a, medicion, compacto }: { a: Analisis; medicion?: MedicionVideo | null; compacto?: boolean }) {
  const mp = medicion?.metricas_publicas
  return (
    <div className="grid gap-3 text-xs">
      {medicion && (
        <div className="rounded-lg bg-surface p-2.5">
          <p className="font-medium">Lo que se midió del video</p>
          <p className="mt-0.5 text-text-muted">
            {medicion.plataforma ? `${medicion.plataforma}${medicion.autor ? ` · @${medicion.autor}` : ''} · ` : ''}{medicion.duracion_s ? `${n2(medicion.duracion_s, 0)} s` : 'duración sin dato'}
            {medicion.cortes_por_minuto != null ? ` · ${n2(medicion.cortes_por_minuto, 0)} cortes por minuto` : ''}{medicion.transcrito_con ? ` · transcrito con ${medicion.transcrito_con}` : ''}
            {medicion.costo_usd != null ? ` · costo US$ ${n2(medicion.costo_usd, 4)}` : ''}
          </p>
          {mp && (mp.vistas != null || mp.me_gusta != null || mp.comentarios != null) && <p className="mt-0.5">Números públicos del original: {[mp.vistas != null && `${n2(mp.vistas, 0)} vistas`, mp.me_gusta != null && `${n2(mp.me_gusta, 0)} «me gusta»`, mp.comentarios != null && `${n2(mp.comentarios, 0)} comentarios`, mp.seguidores != null && `${n2(mp.seguidores, 0)} seguidores de la cuenta`].filter(Boolean).join(' · ')}</p>}
          {medicion.primera_frase && <p className="mt-1">Abre con: <i>«{medicion.primera_frase}»</i></p>}
        </div>
      )}

      <div>
        <p className="mb-1 font-semibold">Qué se espera en tu cuenta <Ayuda termino="modelo_viral" /></p>
        {!a.modelo && <p className="text-text-muted">El modelo todavía no se ha entrenado (se entrena solo cada lunes).</p>}
        <ul className="grid gap-2">
          {a.predicciones.map((p) => {
            const o = OBJETIVOS.find((x) => x.id === p.objetivo)!, v = p.validacion
            return (
              <li key={p.objetivo}>
                <p className="font-medium">{o.nombre}{o.menor_mejor ? ' (menos es mejor)' : ''}</p>
                {p.usar ? (
                  <>
                    <p><b>{x2(p.veces)} la mediana de la cuenta</b>{p.mediana != null ? ` (${cifra(p.objetivo, p.veces * p.mediana)})` : ''} · rango probable {x2(p.rango[0])} a {x2(p.rango[1])} (en la prueba acertó el {n2(v.cobertura, 0)} % de las veces)</p>
                    {p.sube.length > 0 && <p className={o.menor_mejor ? 'text-red-700' : 'text-emerald-700'}>{o.menor_mejor ? 'Lo empeora' : 'Lo sube'}: {p.sube.map((s) => `${s.nombre} (${x2(s.veces)})`).join(' · ')}</p>}
                    {p.baja.length > 0 && <p className={o.menor_mejor ? 'text-emerald-700' : 'text-red-700'}>{o.menor_mejor ? 'Lo mejora' : 'Lo baja'}: {p.baja.map((s) => `${s.nombre} (${x2(s.veces)})`).join(' · ')}</p>}
                  </>
                ) : <p className="text-text-muted">Sin cifra: {p.motivo.charAt(0).toLowerCase() + p.motivo.slice(1)}.</p>}
                {!compacto && <p className="text-[11px] text-text-muted">Cuánto confiar: probado en {v.piezas_prueba} piezas reales, prediciendo cada semana con lo anterior. Ordena con correlación {n2(v.orden_modelo, 2)} (la base: {n2(v.orden_base, 2)}); se equivoca en promedio {x2(Math.exp(v.error_modelo))} (la base: {x2(Math.exp(v.error_base))}); gana a la base en el {n2(v.confianza, 0)} % de los remuestreos.</p>}
              </li>
            )
          })}
        </ul>
      </div>

      {a.criterios.length > 0 && (
        <div>
          <p className="mb-1 font-semibold">Criterios {a.puntaje ? `· cumple ${a.puntaje.cumplidos} de ${a.puntaje.evaluables}` : ''} <Ayuda termino="criterios_clip" /></p>
          <ul className="grid gap-1.5">
            {a.criterios.map((c) => (
              <li key={c.id} className="grid grid-cols-[1.1rem_1fr] gap-1">
                <span className={`font-semibold ${c.cumple === true ? 'text-emerald-700' : c.cumple === false ? 'text-red-700' : 'text-text-muted'}`}>{c.cumple === true ? '✓' : c.cumple === false ? '✗' : '—'}</span>
                <div className="min-w-0">
                  <p>{c.texto}{c.cumple == null ? <span className="text-text-muted"> · sin dato</span> : null}</p>
                  {c.cita && <p className="italic">«{c.cita}»</p>}
                  {c.valor && <p className="text-text-muted">{c.valor}</p>}
                  {!compacto && <p className="text-[10px] text-text-muted">{COMO[c.como]} · Fuente: {/^https?:/.test(c.fuente.url) ? <a href={c.fuente.url} target="_blank" rel="noreferrer" className="underline">{c.fuente.nombre}</a> : c.fuente.nombre}</p>}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <p className="mb-1 font-semibold">Qué cambiar para que rinda más</p>
        {a.sugerencias.length ? <ul className="grid gap-1.5">{a.sugerencias.map((s, i) => (
          <li key={i}><p>• {s.texto}</p><p className="pl-3 text-[11px] text-text-muted">{s.por}{s.fuente ? <> · Fuente: {/^https?:/.test(s.fuente.url) ? <a href={s.fuente.url} target="_blank" rel="noreferrer" className="underline">{s.fuente.nombre}</a> : s.fuente.nombre}</> : null}</p></li>
        ))}</ul> : <p className="text-text-muted">Nada que cambiar según lo que se pudo medir.</p>}
        {(medicion?.ganchos_alternativos || []).length > 0 && <div className="mt-2"><p className="font-medium">Otras formas de abrir (con lo que se dice, sin inventar)</p><ul className="list-disc pl-5">{medicion!.ganchos_alternativos!.map((g) => <li key={g}>{g}</li>)}</ul></div>}
      </div>

      {!compacto && <div><p className="mb-1 font-semibold">Sin dato</p><ul className="list-disc pl-5 text-text-muted">{a.sin_dato.map((s) => <li key={s}>{s}</li>)}</ul></div>}
    </div>
  )
}
