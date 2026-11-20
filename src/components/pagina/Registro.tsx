'use client'

// Registro de la página personal: perfil → preguntas de calificación → datos → (código por WhatsApp si está activo) → resultado.
// Lo usa cualquier tema. Los colores llegan del tema; la lógica (cortes, verificación, lead) vive en el servidor.
import { useState } from 'react'
import { Loader2, X } from 'lucide-react'
import type { Idioma, Perfil } from '@/lib/pagina/tipos'

export interface ColoresRegistro { fondo: string; texto: string; suave: string; borde: string; boton: string; botonTexto: string; enlace: string }
export interface Envio { utm: Record<string, string>; fbp: string; fbc: string; eventId: string; origen?: string }
type Resultado = { califica: boolean; verificar?: boolean; visitante?: string; wa?: string; vista_previa?: boolean; pase?: string }

const T = {
  es: {
    titulo: 'Entra al Sistema Operativo 321', paso: 'Paso', de: 'de',
    perfil: '¿Cuál te describe mejor?',
    perfiles: { constructor: 'Constructor', agente: 'Agente inmobiliario', empresario: 'Dueño de negocio o empresario', inversionista: 'Inversionista', otro: 'Otro' } as Record<Perfil, string>,
    obras: '¿Cuántas obras haces al año?', ventas: '¿Cuántas ventas cierras al año?', ingresos: '¿Cuánto facturas al año en comisiones? (USD)',
    empleados: '¿Cuántas personas trabajan en tu negocio?', monto: '¿Cuánto tienes disponible para invertir? (USD)',
    solucionar: '¿Qué quieres solucionar con IA?', solucionarPh: 'Ej.: pierdo leads por no responder a tiempo',
    nombre: 'Nombre y apellido', telefono: 'WhatsApp', email: 'Correo', empresa: 'Empresa (opcional)', ruc: 'RUC de la empresa (opcional)',
    consentimiento: 'Autorizo que me contacten y usen mis datos para preparar mi diagnóstico.',
    siguiente: 'Siguiente', atras: 'Atrás', enviar: 'Registrarme', verificar: 'Verificar',
    codigo: 'Te enviamos un código por WhatsApp. Escríbelo aquí:',
    siTitulo: '¡Estás dentro!', siTexto: 'Tu perfil califica. Te escribimos por WhatsApp para abrir tu acceso. Mientras tanto, abre tu kit de IA inmobiliaria.',
    noTitulo: 'Gracias por registrarte', noTexto: 'Abre tu kit de IA inmobiliaria y los demás regalos de la página, y mira los cursos de Academy.',
    agendar: 'Agendar por WhatsApp', cerrar: 'Cerrar', vista: 'Vista previa: no se guardó nada.',
    falta: 'Completa los campos marcados.',
    compraTitulo: 'Tus datos para la compra', compraTexto: (n: string) => `Para entregarte ${n} a tu nombre. En el siguiente paso ves el total y pagas.`,
    compraConsentimiento: 'Autorizo que me escriban por esta compra.', compraSeguir: 'Continuar al pago',
  },
  en: {
    titulo: 'Enter the 321 Operating System', paso: 'Step', de: 'of',
    perfil: 'Which best describes you?',
    perfiles: { constructor: 'Builder', agente: 'Real estate agent', empresario: 'Business owner', inversionista: 'Investor', otro: 'Other' } as Record<Perfil, string>,
    obras: 'How many projects do you build per year?', ventas: 'How many sales do you close per year?', ingresos: 'Yearly commission income (USD)',
    empleados: 'How many people work in your business?', monto: 'How much do you have available to invest? (USD)',
    solucionar: 'What do you want to solve with AI?', solucionarPh: 'E.g.: I lose leads because I reply too late',
    nombre: 'Full name', telefono: 'WhatsApp', email: 'Email', empresa: 'Company (optional)', ruc: 'Company tax ID / RUC (optional)',
    consentimiento: 'I agree to be contacted and to the use of my data to prepare my assessment.',
    siguiente: 'Next', atras: 'Back', enviar: 'Sign up', verificar: 'Verify',
    codigo: 'We sent you a code by WhatsApp. Type it here:',
    siTitulo: "You're in!", siTexto: 'Your profile qualifies. We will message you on WhatsApp to open your access and book your assessment.',
    noTitulo: 'Thanks for signing up', noTexto: 'Open your AI real estate kit and the other gifts on the page, and check out the Academy courses.',
    agendar: 'Book on WhatsApp', cerrar: 'Close', vista: 'Preview: nothing was saved.',
    falta: 'Please fill in the highlighted fields.',
    compraTitulo: 'Your details for this purchase', compraTexto: (n: string) => `So we can deliver ${n} in your name. Next you see the total and pay.`,
    compraConsentimiento: 'I agree to be contacted about this purchase.', compraSeguir: 'Continue to payment',
  },
}

// Con «compra» (producto de precio fijo que se compra directo): solo los datos para la compra, sin el filtro del sistema; al terminar sigue al pago.
export default function Registro({ slug, vp, idioma, colores, cerrar, datosEnvio, alRegistrar, compra }: {
  slug: string; vp: string | null; idioma: Idioma; colores: ColoresRegistro; cerrar: () => void; compra?: { codigo: string; nombre: string }
  datosEnvio: () => Envio; alRegistrar: (r: { eventId: string; califica: boolean; pase?: string }) => void
}) {
  const t = T[idioma]
  const [paso, setPaso] = useState(compra ? 3 : 1)
  const [perfil, setPerfil] = useState<Perfil | null>(null)
  const [r, setR] = useState<Record<string, string>>({})
  const [d, setD] = useState({ nombre: '', telefono: '', email: '', empresa: '', ruc: '', solucionar: '', consentimiento: false, sitio: '' })
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [res, setRes] = useState<Resultado | null>(null)
  const [codigo, setCodigo] = useState('')

  const c = colores
  const campo = { background: '#fff', color: c.texto, border: `1px solid ${c.borde}`, borderRadius: 12 }
  const boton = { background: c.boton, color: c.botonTexto, borderRadius: 16 }
  const preguntas: { k: string; l: string }[] = perfil === 'constructor' ? [{ k: 'obras_anio', l: t.obras }]
    : perfil === 'agente' ? [{ k: 'ventas_anio', l: t.ventas }, { k: 'ingresos_anio', l: t.ingresos }]
    : perfil === 'empresario' ? [{ k: 'empleados', l: t.empleados }]
    : perfil === 'inversionista' ? [{ k: 'monto_inversion', l: t.monto }] : []

  const enviar = async () => {
    setError('')
    if (!d.nombre.trim() || d.telefono.replace(/\D/g, '').length < 9 || !d.consentimiento) { setError(t.falta); return }
    setEnviando(true)
    try {
      const e = datosEnvio()
      const resp = await fetch('/api/publico/pagina/registro', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, vp, idioma, perfil, respuestas: r, ...d, compra: compra?.codigo, utm: e.utm, fbp: e.fbp, fbc: e.fbc, event_id: e.eventId, origen: e.origen }) })
      const j = await resp.json().catch(() => ({}))
      if (!resp.ok) throw new Error(j.error || 'Error')
      setRes(j)
      if (!j.vista_previa) alRegistrar({ eventId: e.eventId, califica: !!j.califica, pase: j.pase })
      // Compra directa: quien abrió el registro lo cierra y abre el pago (en vista previa no hay pase: se muestra el cierre).
      if (compra && j.pase) return
      setPaso(j.verificar ? 4 : 5)
    } catch (err) { setError(err instanceof Error ? err.message : 'Error') } finally { setEnviando(false) }
  }

  const verificar = async () => {
    setError(''); setEnviando(true)
    try {
      const resp = await fetch('/api/publico/pagina/verificar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ visitante: res?.visitante, codigo }) })
      const j = await resp.json().catch(() => ({}))
      if (!resp.ok) throw new Error(j.error || 'Error')
      setPaso(5)
    } catch (err) { setError(err instanceof Error ? err.message : 'Error') } finally { setEnviando(false) }
  }

  const total = compra ? 0 : 3
  const titulo = compra ? t.compraTitulo : t.titulo
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 sm:items-center" role="dialog" aria-modal="true" aria-label={titulo} onClick={cerrar}>
      <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl p-6 sm:max-w-lg sm:rounded-3xl" style={{ background: c.fondo, color: c.texto }} onClick={(e) => e.stopPropagation()}>
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs" style={{ color: c.suave }}>{paso <= total ? `${t.paso} ${paso} ${t.de} ${total}` : ''}</p>
            <h2 className="mt-1 text-2xl" style={{ fontWeight: 460, letterSpacing: '-0.02em' }}>{paso === 5 ? (res?.califica ? t.siTitulo : t.noTitulo) : titulo}</h2>
          </div>
          <button onClick={cerrar} aria-label={t.cerrar} className="p-2" style={{ color: c.suave }}><X size={20} /></button>
        </div>

        {paso === 1 && (
          <div className="space-y-2">
            <p className="mb-3 text-sm" style={{ color: c.suave }}>{t.perfil}</p>
            {(Object.keys(t.perfiles) as Perfil[]).map((p) => (
              <button key={p} onClick={() => { setPerfil(p); setPaso(2) }} className="min-h-[48px] w-full px-4 text-left text-base"
                style={{ ...campo, borderColor: perfil === p ? c.boton : c.borde }}>{t.perfiles[p]}</button>
            ))}
          </div>
        )}

        {paso === 2 && (
          <div className="space-y-4">
            {preguntas.map((q) => (
              <label key={q.k} className="block text-sm"><span style={{ color: c.suave }}>{q.l}</span>
                <input inputMode="numeric" className="mt-1 min-h-[48px] w-full px-3 text-base" style={campo} value={r[q.k] || ''} onChange={(e) => setR({ ...r, [q.k]: e.target.value })} />
              </label>
            ))}
            <label className="block text-sm"><span style={{ color: c.suave }}>{t.solucionar}</span>
              <textarea rows={3} className="mt-1 w-full px-3 py-2 text-base" style={campo} placeholder={t.solucionarPh} value={d.solucionar} maxLength={500} onChange={(e) => setD({ ...d, solucionar: e.target.value })} />
            </label>
            <div className="flex gap-3">
              <button onClick={() => setPaso(1)} className="min-h-[48px] px-4 text-sm" style={{ color: c.suave }}>{t.atras}</button>
              <button onClick={() => setPaso(3)} className="min-h-[48px] flex-1 px-5 text-base" style={boton}>{t.siguiente}</button>
            </div>
          </div>
        )}

        {paso === 3 && (
          <div className="space-y-3">
            {compra && <p className="text-sm" style={{ color: c.suave }}>{t.compraTexto(compra.nombre)}</p>}
            {([['nombre', t.nombre, 'text', 'name'], ['telefono', t.telefono, 'tel', 'tel'], ['email', t.email, 'email', 'email'], ['empresa', t.empresa, 'text', 'organization'], ['ruc', t.ruc, 'text', 'off']] as const).filter(([k]) => !compra || (k !== 'empresa' && k !== 'ruc')).map(([k, l, tipo, ac]) => (
              <label key={k} className="block text-sm"><span style={{ color: c.suave }}>{l}</span>
                <input type={tipo} autoComplete={ac} inputMode={k === 'ruc' ? 'numeric' : undefined} className="mt-1 min-h-[48px] w-full px-3 text-base" style={campo}
                  value={d[k]} onChange={(e) => setD({ ...d, [k]: e.target.value })} />
              </label>
            ))}
            {/* Trampa para bots: invisible para personas. */}
            <input tabIndex={-1} autoComplete="off" aria-hidden className="hidden" value={d.sitio} onChange={(e) => setD({ ...d, sitio: e.target.value })} />
            <label className="flex items-start gap-2 pt-1 text-sm" style={{ color: c.suave }}>
              <input type="checkbox" className="mt-1 h-4 w-4" checked={d.consentimiento} onChange={(e) => setD({ ...d, consentimiento: e.target.checked })} />
              <span>{compra ? t.compraConsentimiento : t.consentimiento}</span>
            </label>
            <div className="flex gap-3 pt-2">
              {!compra && <button onClick={() => setPaso(2)} className="min-h-[48px] px-4 text-sm" style={{ color: c.suave }}>{t.atras}</button>}
              <button onClick={enviar} disabled={enviando} className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 px-5 text-base disabled:opacity-60" style={boton}>
                {enviando && <Loader2 size={16} className="animate-spin" />}{compra ? t.compraSeguir : t.enviar}
              </button>
            </div>
          </div>
        )}

        {paso === 4 && (
          <div className="space-y-3">
            <p className="text-sm" style={{ color: c.suave }}>{t.codigo}</p>
            <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} className="min-h-[48px] w-full px-3 text-center text-2xl tracking-[0.4em]" style={campo} value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))} />
            <button onClick={verificar} disabled={enviando || codigo.length < 6} className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 px-5 text-base disabled:opacity-60" style={boton}>
              {enviando && <Loader2 size={16} className="animate-spin" />}{t.verificar}
            </button>
          </div>
        )}

        {paso === 5 && (
          <div className="space-y-4">
            {res?.vista_previa && <p className="rounded-lg bg-amber-100 px-3 py-2 text-sm text-amber-900">{t.vista}</p>}
            <p className="text-base leading-relaxed" style={{ color: c.suave }}>{res?.califica ? t.siTexto : t.noTexto}</p>
            {res?.wa && <a href={res.wa} target="_blank" rel="noopener" className="flex min-h-[48px] w-full items-center justify-center px-5 text-base" style={boton}>{t.agendar}</a>}
            <button onClick={cerrar} className="min-h-[48px] w-full text-sm" style={{ color: c.enlace }}>{t.cerrar}</button>
          </div>
        )}

        {error && <p className="mt-4 text-sm text-red-700" role="alert">{error}</p>}
      </div>
    </div>
  )
}
