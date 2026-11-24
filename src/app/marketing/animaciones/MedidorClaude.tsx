'use client'

// Medidor de uso de Claude en la creación de contenido (2026-11-16): corridas, tokens y costo equivalente de las últimas 5 h, de hoy y de
// 7 días, si el plan está en pausa por su límite y hasta qué hora, y el gasto con llave del mes. Las cuentas: lib/medidor-claude.ts.
// No muestra un porcentaje del tope del plan: Anthropic no lo publica.
import { useEffect, useState } from 'react'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { acaFetch } from '@/lib/academy/cliente'
import { tokensCorto, type Corrida, type Medidor, type Tramo } from '@/lib/medidor-claude'
import { lecturasMedidorClaude } from '@/lib/lecturas-medidor-claude'

const usd = (x: number) => `US$ ${x.toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

function Columna({ titulo, t }: { titulo: string; t: Tramo }) {
  return (
    <div className="min-w-0 rounded-md bg-surface-alt px-2 py-1.5">
      <p className="text-[10px] uppercase tracking-wide text-text-muted">{titulo}</p>
      <p className="text-sm font-semibold text-text">{t.corridas} <span className="text-[11px] font-normal text-text-muted">corrida{t.corridas === 1 ? '' : 's'}</span></p>
      <p className="text-[11px] text-text-muted">{t.corridas && !t.con_tokens ? 'tokens: sin dato' : `${tokensCorto(t.tokens)} tokens${t.con_tokens < t.corridas ? ` (de ${t.con_tokens})` : ''}`} · {t.minutos} min{t.con_tokens ? ` · ${usd(t.costo_usd)} eq.` : ''}</p>
      <p className="text-[11px] text-text-muted">{t.reels} reel{t.reels === 1 ? '' : 's'} · {t.carruseles} carrusel{t.carruseles === 1 ? '' : 'es'}{t.fallidas ? ` · ${t.fallidas} con error${t.por_limite ? ` (${t.por_limite} por el límite del plan, casi sin consumo)` : ''}` : ''}</p>
    </div>
  )
}

export function MedidorClaude() {
  const [d, setD] = useState<{ medidor: Medidor; corridas7d: Corrida[] } | null>(null)
  useEffect(() => {
    const leer = () => acaFetch<{ medidor: Medidor; corridas7d: Corrida[] }>('/api/marketing/medidor-claude').then(setD).catch(() => undefined)
    leer()
    const t = setInterval(leer, 60000)
    return () => clearInterval(t)
  }, [])
  if (!d) return null
  const m = d.medidor
  // Sin tokens medidos todavía, las barras muestran corridas (el estudio empieza a anotar tokens con su versión nueva)
  const porTokens = m.por_dia.some((x) => x.con_tokens > 0)
  const valor = (x: Medidor['por_dia'][number]) => (porTokens ? x.tokens : x.corridas)
  const max = Math.max(1, ...m.por_dia.map(valor))
  return (
    <div className="grid gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-[11px] text-text-muted">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="font-medium text-text">Uso de Claude <Ayuda termino="medidor_claude" /></span>
        {m.pausa.en_pausa
          ? <span className="rounded-full bg-amber-100 px-2 py-0.5 font-medium text-amber-800">En pausa por el límite del plan hasta las {m.pausa.hora}</span>
          : <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-medium text-emerald-800">Disponible</span>}
        {m.ultimo_limite && <span>Último límite: {m.ultimo_limite.titulo} · {m.ultimo_limite.fecha}, {m.ultimo_limite.hora}</span>}
        <span className="ml-auto">Tokens <Ayuda termino="tokens_claude" lado="izquierda" /> · Costo eq. <Ayuda termino="costo_equivalente_claude" lado="izquierda" /></span>
      </div>
      {!m.hay_datos ? (
        <p>Todavía no hay corridas de Claude registradas. Aparecen aquí después del primer reel o carrusel que haga el estudio.</p>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2">
            <Columna titulo="Últimas 5 h" t={m.cinco_horas} />
            <Columna titulo="Hoy" t={m.hoy} />
            <Columna titulo="7 días" t={m.siete_dias} />
          </div>
          <div className="flex h-12 items-end gap-1" aria-label={porTokens ? 'Tokens procesados por día, últimos 7 días' : 'Corridas por día, últimos 7 días'}>
            {m.por_dia.map((x) => (
              <div key={x.dia} className="flex flex-1 flex-col items-center gap-0.5" title={`${x.dia}: ${x.corridas} corrida(s), ${tokensCorto(x.tokens)} tokens`}>
                <div className="w-full rounded-sm bg-accent/70" style={{ height: `${Math.max(valor(x) ? 4 : 1, Math.round((valor(x) / max) * 32))}px` }} />
                <span className="text-[9px]">{x.etiqueta}{x.corridas ? ` · ${x.corridas}` : ''}</span>
              </div>
            ))}
          </div>
          {!porTokens && m.siete_dias.corridas > 0 && <p>Las corridas salen del historial de cada pieza. Los tokens y el costo equivalente se anotan desde que el estudio se actualiza; antes no se guardaban.</p>}
          <p>Con llave este mes: <b className="text-text">{usd(m.api_mes.usd)}</b> en {m.api_mes.llamadas} pedido{m.api_mes.llamadas === 1 ? '' : 's'} a Claude (sí se cobra; el plan del estudio no suma aquí).</p>
        </>
      )}
      <Lecturas items={lecturasMedidorClaude(m, d.corridas7d)} titulo="¿Qué me dice el uso de Claude?" />
    </div>
  )
}
