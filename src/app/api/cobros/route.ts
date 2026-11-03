// Cobros del CRM (docs/47 §4, botón «Cobrar» en el lead y en la cotización).
//  GET ?lead_id=…   → cobros del lead, formas de pago activas y la reserva del catálogo.
//  GET ?catalogo=1  → ítems con precio del Catálogo 321 y de AiUDA, para elegir qué se cobra.
//  POST { accion: 'crear', … }            → crea el cobro y su link; devuelve el texto de WhatsApp para que lo envíe una persona.
//  POST { accion: 'verificar', id }       → pregunta a PayPhone y, si está pagado, registra la venta.
//  POST { accion: 'pagado', id }          → transferencia recibida (la confirma quien tiene sesión).
//  POST { accion: 'reembolsar', id, motivo } · { accion: 'cancelar', id } · { accion: 'texto', id }
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth, type AuthContext } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { esDeOtraEmpresa } from '@/lib/empresa-sesion'
import { cancelarCobro, confirmarCobro, crearCobro, enlaceCobro, formasActivas, leerReserva, medicionReserva, reembolsarCobro, textoParaEnviar, verificarCobro } from '@/lib/cobros/servidor'
import type { Cobro, PedidoCobro } from '@/lib/cobros/reglas'

type Cliente = Awaited<ReturnType<typeof clienteDe>>

async function leadPermitido(db: Cliente, auth: AuthContext, id: string) {
  const { data: lead } = await db.from('leads').select('id,agent_id,empresa_id').eq('id', id).maybeSingle()
  if (!lead || esDeOtraEmpresa(auth, lead) || (!auth.isAdmin && lead.agent_id !== auth.agent.id)) return null
  return lead
}

async function cobroPermitido(db: Cliente, auth: AuthContext, id: string) {
  const { data } = await db.from('cobros').select('*').eq('id', id).maybeSingle()
  const c = data as Cobro | null
  if (!c) return null
  if (c.lead_id ? !(await leadPermitido(db, auth, c.lead_id)) : !auth.isAdmin) return null
  return c
}

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const db = await clienteDe(auth)
  const sp = new URL(request.url).searchParams
  try {
    if (sp.get('medicion') === 'reserva') {
      if (!auth.isAdmin) return NextResponse.json({ error: 'Solo administración' }, { status: 403 })
      return NextResponse.json(await medicionReserva(db, Math.min(365, Number(sp.get('dias')) || 60)))
    }
    if (sp.get('catalogo')) {
      const [a, b] = await Promise.all([
        db.from('catalogo_321').select('id,nombre,categoria,precio,especificaciones').eq('activo', true).gt('precio', 0).order('orden'),
        db.from('catalogo_aiuda').select('codigo,nombre_es,tipo,precio_setup,precio_unitario').eq('activo', true).order('orden'),
      ])
      const items = [
        ...(a.data || []).map((x) => ({ linea: '321', codigo: String((x.especificaciones as Record<string, unknown> | null)?.codigo || x.id), nombre: x.nombre, precio: Number(x.precio) })),
        ...(b.data || []).map((x) => ({ linea: 'aiuda', codigo: x.codigo, nombre: x.nombre_es, precio: Number(x.tipo === 'suelto' ? x.precio_unitario : x.precio_setup) || 0 })).filter((x) => x.precio > 0),
      ]
      return NextResponse.json({ items })
    }
    const leadId = sp.get('lead_id') || ''
    if (!(await leadPermitido(db, auth, leadId))) return NextResponse.json({ error: 'Acceso denegado' }, { status: 403 })
    const { data, error } = await db.from('cobros').select('*').eq('lead_id', leadId).order('created_at', { ascending: false }).limit(50)
    const falta_migracion = !!error && /cobros/.test(error.message || '')
    const cobros = ((data || []) as Cobro[]).map((c) => ({ ...c, enlace: enlaceCobro(c) }))
    return NextResponse.json({ cobros, formas: await formasActivas(), reserva: await leerReserva(db), falta_migracion })
  } catch (e) {
    console.error('[cobros] GET', e)
    return NextResponse.json({ error: 'No se pudieron leer los cobros' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const db = await clienteDe(auth)
  const b = await request.json().catch(() => ({}))
  const por = auth.agent.nombre
  try {
    if (b.accion === 'crear') {
      if (!(await leadPermitido(db, auth, String(b.lead_id || '')))) return NextResponse.json({ error: 'Acceso denegado' }, { status: 403 })
      const pedido: PedidoCobro = {
        leadId: b.lead_id, linea: b.linea, tipo: b.tipo, concepto: String(b.concepto || ''), monto: Number(b.monto),
        montoBase: b.monto_base == null || b.monto_base === '' ? null : Number(b.monto_base), motivoAjuste: b.motivo_ajuste, forma: b.forma,
        codigoCatalogo: b.codigo_catalogo || null, cotizacionId: b.cotizacion_id || null, fuente: 'crm',
      }
      // La reserva siempre cobra lo que dice el catálogo: si alguien la ajusta, queda el motivo igual que en cualquier cobro.
      if (pedido.tipo === 'reserva') {
        const r = await leerReserva(db)
        if (!r) return NextResponse.json({ error: 'La reserva todavía no tiene monto en el Catálogo 321.' }, { status: 409 })
        pedido.montoBase = r.monto; pedido.codigoCatalogo = 'RESERVA_CARGOTECTURA'
        // Las unidades de módulo cuentan los cupos de fabricación de la oferta (lib/oferta-reserva.ts): sin ellas no hay contador.
        const modulos = Math.floor(Number(b.modulos))
        if (r.promo && !(modulos > 0)) return NextResponse.json({ error: 'Escribe cuántos módulos lleva la reserva: cuentan los cupos de fabricación de la oferta.' }, { status: 400 })
        pedido.detalle = { modulos: modulos > 0 ? modulos : null, dias: r.dias, promo: r.promo ? { id: r.promo.id, nombre: r.promo.nombre, valor_reserva: r.promo.valor_reserva, dias_firma: r.promo.dias_firma, termina: r.promo.termina } : null }
      }
      const c = await crearCobro(db, pedido, { creadoPor: por })
      return NextResponse.json({ cobro: { ...c, enlace: enlaceCobro(c) }, texto: await textoParaEnviar(db, c) })
    }
    const c = await cobroPermitido(db, auth, String(b.id || ''))
    if (!c) return NextResponse.json({ error: 'Cobro no encontrado' }, { status: 404 })
    if (b.accion === 'texto') return NextResponse.json({ texto: await textoParaEnviar(db, c) })
    if (b.accion === 'verificar') {
      const r = await verificarCobro(db, c)
      return NextResponse.json({ cobro: r, pagado: r.estado === 'pagado' })
    }
    if (b.accion === 'pagado') {
      if (c.forma !== 'transferencia') return NextResponse.json({ error: 'Los pagos con tarjeta se confirman con la pasarela: usa «Verificar pago».' }, { status: 400 })
      return NextResponse.json({ cobro: await confirmarCobro(db, c.id, { por }) })
    }
    if (b.accion === 'reembolsar') return NextResponse.json({ cobro: await reembolsarCobro(db, c.id, String(b.motivo || ''), por) })
    if (b.accion === 'cancelar') return NextResponse.json({ cobro: await cancelarCobro(db, c.id, por) })
    return NextResponse.json({ error: 'Acción desconocida' }, { status: 400 })
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Error'
    console.error('[cobros] POST', e)
    return NextResponse.json({ error: msg }, { status: 400 })
  }
}
