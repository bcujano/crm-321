// Guardia del número de WhatsApp de los anuncios (Dirección, 2026-12-10). Causa raíz de la fuga de aportantes (41 conversaciones, 0 leads
// con anuncio): el conjunto se creó sin `promoted_object.whatsapp_phone_number`, y Meta abrió el WhatsApp vinculado a la página (el celular
// de Byron) en vez del número del agente. Meta no deja agregar el número a un conjunto que ya existe: hay que crear otro conjunto.
// Regla: todo conjunto ENCENDIDO que abre WhatsApp debe llevar el número de su cuenta. Si no lo lleva, se PAUSA (nunca se enciende ni se edita)
// y se avisa. Los números viven en la configuración «lectura_anuncios» clave `numeros_whatsapp`: { "act_6202275859821282": "593963970078" }.
// Sin esa clave solo se revisa la cuenta del CRM con META_WHATSAPP_NUMBER.
import { config } from '@/lib/automatizaciones'
import { notificar } from '@/lib/notificar'

export interface Conjunto { id: string; nombre: string; campana: string; activo: boolean; destino: string; numero: string | null }
export interface Infraccion { id: string; nombre: string; campana: string; motivo: string }

const digitos = (s: string | null | undefined) => (s || '').replace(/\D/g, '')

/** Pura: conjuntos encendidos hacia WhatsApp cuyo número falta o no es el esperado. */
export function conjuntosSinNumero(conjuntos: Conjunto[], esperado: string): Infraccion[] {
  const esp = digitos(esperado)
  const out: Infraccion[] = []
  for (const c of conjuntos) {
    if (!c.activo || c.destino !== 'WHATSAPP') continue
    const n = digitos(c.numero)
    if (!n) out.push({ id: c.id, nombre: c.nombre, campana: c.campana, motivo: 'abre el WhatsApp de la página, no el del agente (falta el número en el conjunto)' })
    else if (esp && n !== esp) out.push({ id: c.id, nombre: c.nombre, campana: c.campana, motivo: `abre el +${n}, y el esperado es +${esp}` })
  }
  return out
}

const GRAPH = 'https://graph.facebook.com/v22.0'
const token = () => process.env.META_PAGE_ACCESS_TOKEN || ''
async function leer(path: string, q: Record<string, string>) {
  const d = await (await fetch(`${GRAPH}/${path}?${new URLSearchParams({ ...q, access_token: token() })}`, { cache: 'no-store' })).json()
  if (d?.error) throw new Error(d.error.message)
  return d
}

export interface ResultadoGuardia { cuentas: number; conjuntos: number; pausados: (Infraccion & { confirmado: boolean })[]; errores: string[] }

export async function guardarNumeroWhatsapp(): Promise<ResultadoGuardia> {
  const cfg = await config('lectura_anuncios')
  const mapa: Record<string, string> = cfg.numeros_whatsapp && typeof cfg.numeros_whatsapp === 'object'
    ? cfg.numeros_whatsapp
    : (process.env.META_AD_ACCOUNT_ID ? { [process.env.META_AD_ACCOUNT_ID]: process.env.META_WHATSAPP_NUMBER || '593963970078' } : {})
  const r: ResultadoGuardia = { cuentas: 0, conjuntos: 0, pausados: [], errores: [] }
  for (const [cuenta, numero] of Object.entries(mapa)) {
    const act = cuenta.startsWith('act_') ? cuenta : `act_${cuenta}`
    try {
      const d = await leer(`${act}/adsets`, {
        fields: 'name,campaign_id,effective_status,destination_type,promoted_object', limit: '200',
        filtering: JSON.stringify([{ field: 'effective_status', operator: 'IN', value: ['ACTIVE'] }]),
      })
      const lista: Conjunto[] = (d.data || []).map((a: any) => ({
        id: a.id, nombre: a.name, campana: a.campaign_id, activo: a.effective_status === 'ACTIVE',
        destino: a.destination_type || '', numero: a.promoted_object?.whatsapp_phone_number ?? null,
      }))
      r.cuentas++; r.conjuntos += lista.length
      for (const inf of conjuntosSinNumero(lista, numero)) {
        try {
          const p = await (await fetch(`${GRAPH}/${inf.id}`, { method: 'POST', body: new URLSearchParams({ status: 'PAUSED', access_token: token() }) })).json()
          if (p?.error) throw new Error(p.error.message)
          const v = await leer(inf.id, { fields: 'status' })
          r.pausados.push({ ...inf, confirmado: v.status === 'PAUSED' })
        } catch (e) { r.errores.push(`pausar ${inf.id}: ${(e as Error).message.slice(0, 120)}`) }
      }
    } catch (e) { r.errores.push(`${act}: ${(e as Error).message.slice(0, 120)}`) }
  }
  if (r.pausados.length || r.errores.length) {
    await notificar({ nivel: 'importante', departamento: 'general', clave: `guardia-wa-${new Date().toISOString().slice(0, 13)}`,
      titulo: r.pausados.length ? `Pausé ${r.pausados.length} conjunto(s) que abrían el WhatsApp equivocado` : 'La guardia del WhatsApp de anuncios tuvo errores',
      detalle: [...r.pausados.map((p) => `«${p.nombre}»: ${p.motivo}${p.confirmado ? '' : ' (sin confirmar en Meta)'}`), ...r.errores].join(' · ') }).catch(() => {})
  }
  return r
}
