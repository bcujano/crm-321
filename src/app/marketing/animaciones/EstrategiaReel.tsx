'use client'

// Estrategia del reel (Byron, 2026-10-26: «que se elija el ángulo de ataque, el objetivo del reel… tocar dolores, público objetivo,
// segmentar desde el creativo, voz y copy; con eso puedo pautar esos reels»). Todo es opcional: sin elegir, el agente decide como siempre.
import Ayuda from '@/components/Ayuda'

export interface Estrategia { objetivo: string; angulo: string; publico: string; dolor: string; llamada: string }
export const ESTRATEGIA_INICIAL: Estrategia = { objetivo: '', angulo: '', publico: '', dolor: '', llamada: 'comentar' }

export const OBJETIVOS: [string, string][] = [
  ['educar', 'Educar — enseña algo útil y gana confianza'], ['tutorial', 'Tutorial — paso a paso para hacerlo'],
  ['vender', 'Vender — lleva a comprar o reservar'], ['promocion', 'Promoción — una oferta con fecha'],
  ['anuncio', 'Anuncio para pauta — una sola idea, directo, para pagar alcance'], ['captar', 'Captar contactos — que escriban o dejen sus datos'],
  ['autoridad', 'Autoridad — muestra que sabes (datos, obra, casos)'], ['historia', 'Historia — un caso con personajes que emociona'],
]
export const ANGULOS: [string, string][] = [
  ['dolor', 'El dolor — nombra el problema que le quita el sueño'], ['error', 'El error común — lo que casi todos hacen mal'],
  ['mito', 'Mito vs. realidad — rompe una creencia'], ['aspiracion', 'La aspiración — cómo se ve su vida cuando lo logra'],
  ['perdida', 'Lo que pierde si no actúa — el costo de esperar'], ['comparacion', 'Comparación — esto contra aquello, con un ganador'],
  ['prueba', 'Prueba social — otros como él ya lo hicieron'], ['curiosidad', 'Curiosidad — cómo funciona por dentro'],
  ['urgencia', 'Urgencia — por qué ahora y no después'], ['autoridad', 'Autoridad — el dato o la experiencia que nadie más tiene'],
]
export const LLAMADAS: [string, string][] = [
  ['comentar', 'Comentar una palabra clave (respuesta y mensaje directo automáticos)'], ['whatsapp', 'Escribir por WhatsApp (para pauta con botón de WhatsApp)'],
  ['enlace', 'Ir al enlace (página o curso)'],
]

const campo = 'w-full rounded-lg border border-border bg-white px-3 py-2 text-sm'

export function EstrategiaReel({ valor, cambiar }: { valor: Estrategia; cambiar: (v: Estrategia) => void }) {
  const poner = (k: keyof Estrategia, v: string) => cambiar({ ...valor, [k]: v })
  return (
    <div className="grid gap-3 rounded-lg border border-border bg-surface-alt/40 p-3">
      <p className="text-xs font-medium text-text-muted">Estrategia del reel (opcional: si no eliges, el agente decide) <Ayuda termino="estrategia_reel" /></p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block"><span className="mb-1 block text-xs font-medium text-text-muted">Objetivo <Ayuda termino="objetivo_reel" /></span>
          <select className={campo} value={valor.objetivo} onChange={(e) => poner('objetivo', e.target.value)}>
            <option value="">El agente decide</option>
            {OBJETIVOS.map(([id, t]) => <option key={id} value={id}>{t}</option>)}
          </select></label>
        <label className="block"><span className="mb-1 block text-xs font-medium text-text-muted">Ángulo de ataque <Ayuda termino="angulo_ataque" /></span>
          <select className={campo} value={valor.angulo} onChange={(e) => poner('angulo', e.target.value)}>
            <option value="">El agente decide</option>
            {ANGULOS.map(([id, t]) => <option key={id} value={id}>{t}</option>)}
          </select></label>
        <label className="block"><span className="mb-1 block text-xs font-medium text-text-muted">Público objetivo <Ayuda termino="publico_objetivo" /></span>
          <input className={campo} value={valor.publico} maxLength={200} onChange={(e) => poner('publico', e.target.value)}
            placeholder="Ej.: parejas de 28 a 40 en Quito que arriendan y quieren su primera casa" /></label>
        <label className="block"><span className="mb-1 block text-xs font-medium text-text-muted">El dolor que toca <Ayuda termino="dolor_reel" /></span>
          <input className={campo} value={valor.dolor} maxLength={200} onChange={(e) => poner('dolor', e.target.value)}
            placeholder="Ej.: «pago arriendo hace años y no tengo nada mío»" /></label>
        <label className="block sm:col-span-2"><span className="mb-1 block text-xs font-medium text-text-muted">Llamada a la acción <Ayuda termino="llamada_accion" /></span>
          <select className={campo} value={valor.llamada} onChange={(e) => poner('llamada', e.target.value)}>
            {LLAMADAS.map(([id, t]) => <option key={id} value={id}>{t}</option>)}
          </select></label>
      </div>
    </div>
  )
}
