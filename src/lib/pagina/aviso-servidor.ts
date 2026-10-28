// Aviso del banco → compra pagada (doc 35 §20). Lo llama n8n con cada correo de un banco que llega a la bandeja de Byron.
import { getServiceClient } from '@/lib/supabase'
import { getTransferencia } from '@/lib/academy/plantillas'
import { createActivity } from '@/lib/leads-service'
import { notificar } from '@/lib/notificar'
import { confirmarCompra } from './compras'
import { codigosDe, decidir, leerAviso, type Aviso } from './aviso-banco'
import { leerPagina } from './servidor'

const PENDIENTE = ['creado', 'por_verificar']

export async function procesarAviso(a: Aviso) {
  const db = getServiceClient()
  const codigos = codigosDe(`${a.asunto}\n${a.texto}`)
  if (!codigos.length) return { resultado: 'ignorado' as const }
  const tr = await getTransferencia()
  const { data: compras } = await db.from('pagina_compras').select('id,codigo,monto,estado,forma,referencia,visitante_id,respuesta, pagina_visitantes(nombre,lead_id,pagina_slug)').in('referencia', codigos)
  const out: { referencia: string; ok: boolean; motivo?: string }[] = []
  for (const c of compras || []) {
    const v = c.pagina_visitantes as unknown as { nombre: string; lead_id: string | null; pagina_slug: string } | null
    if (!PENDIENTE.includes(c.estado) || c.forma !== 'transferencia') { out.push({ referencia: c.referencia, ok: false, motivo: `Estado ${c.estado}` }); continue }
    // El correo de aviso y la lista de bancos son de la página donde se hizo la compra; sin correo de aviso, no se confirma solo.
    const { pagina } = await leerPagina(v?.pagina_slug || '')
    if (!pagina?.ajustes.aviso_banco.correo) { out.push({ referencia: c.referencia, ok: false, motivo: 'Confirmación automática apagada' }); continue }
    const l = leerAviso(a, pagina.ajustes.aviso_banco, tr)
    // Un correo que no firma un banco no cambia nada ni avisa a nadie (cualquiera puede escribir un código en un correo).
    if (!l.banco) { out.push({ referencia: c.referencia, ok: false, motivo: 'Remitente no verificado' }); continue }
    const d = decidir(l, { monto: Number(c.monto) })
    const huella = { aviso: a.id, banco: l.banco, montos: l.montos, recibido: new Date().toISOString() }
    if (d.ok) {
      await confirmarCompra(c.id, { pasarelaId: `aviso:${a.id}`.slice(0, 120), respuesta: { ...(c.respuesta as object || {}), aviso_banco: huella }, por: 'aviso del banco' })
      if (v?.lead_id) await createActivity({ lead_id: v.lead_id, type: 'nota', description: `Transferencia de $${c.monto} confirmada sola con el aviso de ${l.banco} (ref. ${c.referencia}).` }).catch(() => undefined)
      out.push({ referencia: c.referencia, ok: true })
    } else {
      // Trae el código pero algo no cuadra: queda por verificar y Byron decide (se confirma a mano en Mi página → Compras).
      await db.from('pagina_compras').update({ estado: 'por_verificar', respuesta: { ...(c.respuesta as object || {}), aviso_banco: { ...huella, motivo: d.motivo } } }).eq('id', c.id)
      await notificar({ nivel: 'importante', departamento: 'ventas', titulo: 'Transferencia por revisar', detalle: `${v?.nombre || 'Alguien'} · ref. ${c.referencia} · $${c.monto}\n${d.motivo}\nRevísala en tu banco y confírmala en Mi página → Compras.`, enlace: '/marketing/mi-pagina' }).catch(() => undefined)
      out.push({ referencia: c.referencia, ok: false, motivo: d.motivo })
    }
  }
  return { resultado: 'procesado' as const, compras: out }
}
