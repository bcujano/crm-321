// Arma el ZIP del kit «Reels Inmo IA» para una compra: la versión elegida, con la licencia a nombre de quien compró y la invitación a la
// fábrica completa leída en ese momento (palabra del catálogo de recursos y WhatsApp de la ficha de AiUDA; nada escrito en el código).
import { getServiceClient } from '@/lib/supabase'
import { fichasDeMarca } from '@/lib/marketing/marcas'
import { listarRecursos } from '@/lib/marketing/recursos'
import { KIT_A, KIT_B } from './archivos'
import { VERSIONES_KIT, type VersionKit } from './kit'
import { zip } from './zip'

export interface DatosLicencia { titular: string; referencia: string; fecha: Date }
export interface Invitacion { palabra: string | null; whatsapp: string | null }

/** Palabra del recurso aprobado que vende la fábrica de reels, y WhatsApp de AiUDA. Sin dato, no se inventa: la invitación se acorta. */
export async function invitacionFabrica(): Promise<Invitacion> {
  const db = getServiceClient()
  const [{ data: fab }, fichas, recursos] = await Promise.all([
    db.from('catalogo_aiuda').select('id').eq('codigo', 'FABRICA_REELS').maybeSingle(),
    fichasDeMarca(db).catch(() => []),
    listarRecursos(db, { soloAprobados: true }),
  ])
  const r = fab ? recursos.find((x) => x.producto_tabla === 'catalogo_aiuda' && x.producto_id === fab.id) : null
  // La ficha de AiUDA se llama «AiUDA Academy» (2026-11-19); se busca por el nombre de la marca, sin depender del resto del nombre.
  const aiuda = fichas.find((m) => /^aiuda\b/i.test(m.nombre.trim()))
  const wa = String(aiuda?.contenido?.identidad?.whatsapp || '').replace(/\D/g, '')
  return { palabra: r && /^[A-Z0-9Ñ]{2,20}$/.test(r.palabra) ? r.palabra : null, whatsapp: /^\d{9,15}$/.test(wa) ? wa : null }
}

const html = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export function armarKit(version: VersionKit, lic: DatosLicencia, inv: Invitacion): { buffer: Buffer; nombre: string } {
  const fecha = lic.fecha.toLocaleDateString('es-EC', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Guayaquil' })
  const contacto = inv.whatsapp ? `WhatsApp de AiUDA, wa.me/${inv.whatsapp}` : 'AiUDA'
  const cta = inv.whatsapp ? `${inv.palabra ? `escribe ${inv.palabra}` : 'escribe'} al WhatsApp de AiUDA: wa.me/${inv.whatsapp}` : 'pregúntale a AiUDA por la fábrica completa de reels'
  const titular = lic.titular.replace(/[\r\n{}]/g, ' ').trim().slice(0, 120) || 'Comprador'
  const comun = (s: string, enHtml: boolean) => s
    .replaceAll('{{TITULAR}}', titular).replaceAll('{{REFERENCIA}}', lic.referencia).replaceAll('{{FECHA}}', fecha)
    .replaceAll('{{VERSION}}', `${VERSIONES_KIT[version].letra} · ${VERSIONES_KIT[version].nombre}`).replaceAll('{{CONTACTO}}', contacto)
    .replaceAll('{{CTA}}', cta).replaceAll('{{LICENCIA}}', enHtml ? html(`Licencia de ${titular} · ${lic.referencia}`) : `${titular} (${lic.referencia})`)
    .replaceAll('{{PALABRA}}', inv.palabra || '').replaceAll('{{WHATSAPP}}', inv.whatsapp || '')
  const fuente = version === 'a' ? KIT_A : KIT_B
  const archivos = Object.fromEntries(Object.entries(fuente).map(([ruta, s]) => [ruta, comun(s, ruta.endsWith('.html'))]))
  return { buffer: zip(archivos, lic.fecha), nombre: VERSIONES_KIT[version].archivo }
}
