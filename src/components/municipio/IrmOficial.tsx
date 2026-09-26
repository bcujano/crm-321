'use client'

// Acceso al IRM oficial del Municipio.
// El Municipio protege esa consulta con un código de verificación (captcha), así que el PDF no se
// puede traer solo: lo que sí se puede es dejar el enlace abierto y los identificadores listos
// para pegar, que es lo que quita el trabajo de verdad.
import { useState } from 'react'
import { Check, Copy, ExternalLink, FileText } from 'lucide-react'

const URL_IRM = 'https://pam.quito.gob.ec/mdmq_web_irm/irm/buscarPredio.jsf'

function Copiable({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  const [copiado, setCopiado] = useState(false)
  if (!valor) return null
  return (
    <button
      onClick={() => { navigator.clipboard.writeText(valor); setCopiado(true); setTimeout(() => setCopiado(false), 1500) }}
      className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs hover:border-accent"
      title={`Copiar ${etiqueta}`}>
      <span className="text-text-muted">{etiqueta}</span>
      <span className="font-medium tabular-nums">{valor}</span>
      {copiado ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} className="text-text-muted" />}
    </button>
  )
}

export default function IrmOficial({ numeroPredio, claveCatastral }: { numeroPredio?: string | number | null; claveCatastral?: string | null }) {
  const np = numeroPredio ? String(Math.round(Number(numeroPredio))) : ''
  const cc = claveCatastral || ''
  return (
    <div className="bg-white rounded-xl border border-border p-5">
      <p className="eyebrow mb-2 inline-flex items-center gap-1.5"><FileText size={13} /> IRM oficial</p>
      <p className="text-xs text-text-muted mb-3">
        El Informe de Regulación Metropolitana lo emite el Municipio y su consulta pide un código de verificación,
        por eso no se puede descargar desde aquí. Abre el enlace y pega el identificador: son dos clics.
      </p>
      <div className="flex flex-wrap gap-2">
        <a href={URL_IRM} target="_blank" rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary text-white px-3 py-1.5 text-xs">
          Abrir el IRM en el Municipio <ExternalLink size={12} />
        </a>
        <Copiable etiqueta="N.º de predio" valor={np} />
        <Copiable etiqueta="Clave catastral" valor={cc} />
      </div>
      {!np && !cc && (
        <p className="mt-3 text-xs text-amber-700">
          Este punto no tiene ficha catastral publicada, así que no hay identificador que copiar. Busca por número de predio o clave catastral.
        </p>
      )}
    </div>
  )
}
