// Carga en Dirección → Decisiones la lista única de pendientes de Byron (docs/handoff/direccion-general.md §«2026-11-22 (4)») más el 22.
// Usa la misma función que la ruta interna (lib/direccion/decisiones.ts). Con número fijo: volver a correrlo no duplica ni borra respuestas.
// Uso: npx tsx scripts/decisiones-2026-11-22.mts [--aplicar]
import fs from 'fs'
import { registrarDecision, validarNueva } from '../src/lib/direccion/decisiones'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { createClient } = await import('@supabase/supabase-js')
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const aplicar = process.argv.includes('--aplicar')
const H = (a: string) => `docs/handoff/${a}`
const S = 'Dirección general'

const LISTA: Record<string, unknown>[] = [
  { numero: 1, urgencia: 'hoy', titulo: 'Pagar Meta y reanudar seguimientos', contexto: 'La pausa retiene 102 seguimientos de 321 y 13 del lunes. Deuda en Meta 321: $18,03.', handoff: H('agente-whatsapp.md') },
  { numero: 2, urgencia: 'hoy', titulo: 'Llamar a Bolívar Sánchez lunes 23', contexto: 'Lead de US$ 200.000. Su seguimiento no sale mientras dure la pausa.', handoff: H('agente-whatsapp.md') },
  { numero: 3, urgencia: 'hoy', titulo: 'Cuenta para anuncios de Black Friday', contexto: 'Cierra el 27-nov 23:59. TACHADO, RELOJ y migrantes en pausa, $5/día, máx. $25. Luego otro «dale» para encender.', recomendacion: 'Cuenta 321 Arquitectura', handoff: H('anuncios.md') },
  { numero: 4, urgencia: 'hoy', titulo: 'Black Friday desde tu WhatsApp', contexto: 'Escribir a 66 leads (Mafer, Cesar, The Endless Summer, Meneses-Braz), reserva en bio y firma, ¿videollamada grupal 25 o 26?', handoff: H('comercial.md') },
  { numero: 5, urgencia: 'decidir', titulo: 'Aprobar ofertas nuevas de la matriz', contexto: 'CASA, PRECIO, LANZAMIENTO y 7 de Byron, PREGUNTAS, GUIA, RETORNO, RENTA y PRESUPUESTO. Las 4 últimas, por WhatsApp hasta que haya página.', handoff: H('marketing.md') },
  { numero: 6, urgencia: 'decidir', titulo: 'Pegar sql/116 en Supabase', contexto: 'Líneas, pesos y mezcla. Verificar también si faltan 112, 113 y 114.', handoff: H('marketing.md') },
  { numero: 7, urgencia: 'decidir', titulo: 'Aprobar mezcla de intenciones', contexto: 'Propuesta de Plan estratégico (38368a66) para las tres cuentas.', handoff: H('plan-estrategico.md') },
  { numero: 8, urgencia: 'decidir', titulo: 'Aportantes: privados, reel y fideicomiso', contexto: '«Dale» al privado de los 4 reels del 16-nov, reel OBRA AP2-11B y la frase del fideicomiso.', handoff: H('anuncios.md') },
  { numero: 9, urgencia: 'decidir', titulo: 'Agente de privados AiUDA y Byron', contexto: 'Que el agente atienda completos los privados de esas dos cuentas.', recomendacion: 'Sí', handoff: H('marketing.md') },
  { numero: 10, urgencia: 'decidir', titulo: 'Reel AUDIOS R-7PEH', contexto: 'Rehacerlo con una oferta de la matriz.', recomendacion: 'Rehacerlo', handoff: H('marketing.md') },
  { numero: 11, urgencia: 'decidir', titulo: 'Rutinas cierran con informe a dirección', contexto: 'Las 6 rutinas programadas cierran con informe y escriben a dirección (124071f7).', recomendacion: 'Sí', handoff: H('infraestructura.md') },
  { numero: 12, urgencia: 'decidir', titulo: 'Facturación de Google AI Studio', contexto: 'Voz Flash-Lite ~$0,009/min; imágenes nano-banana-2.1 a $0,0336 cada una.', handoff: H('agente-whatsapp.md') },
  { numero: 13, urgencia: 'decidir', titulo: 'Comisión de aliados por contrato', contexto: 'Comisión por contrato firmado. Revisar también la lista de papeles en /cargotectura.', handoff: H('comercial.md') },
  { numero: 14, urgencia: 'decidir', titulo: 'Precio del CRM IA Básico', contexto: 'El catálogo dice $3.500 + $250/mes; el plan decía $150. Hay que dejar uno.', handoff: H('comercial.md') },
  { numero: 15, urgencia: 'sin_apuro', titulo: 'Supabase de VIP Laundry y Creator', contexto: 'No resuelven: ver si se pausaron o borraron. Luego panel VIP, token de Meta de VIP y cláusula de Creator.', handoff: H('aiuda-seguimiento.md') },
  { numero: 16, urgencia: 'sin_apuro', titulo: 'Instagram: tareas a mano', contexto: 'Iniciar sesión por cuenta en la PC del estudio, borrar «autorizadas» en Hawkay, Glamping sin «@», historias con enlace.', handoff: H('infraestructura.md') },
  { numero: 17, urgencia: 'sin_apuro', titulo: 'Revisar Referencias, Crear estilo y Marca', contexto: 'Con tu sesión en Biblioteca. La marca de trading la creas tú.', handoff: H('marketing.md') },
  { numero: 18, urgencia: 'sin_apuro', titulo: 'WhatsApp de AiUDA: pago y nombre', contexto: 'Pago 131042 y nombre visible. Siguen pendientes Stripe y la llave de Zernio.', handoff: H('aiuda-seguimiento.md') },
  { numero: 19, urgencia: 'sin_apuro', titulo: 'Clipping: tu video largo propio', contexto: 'Cuando puedas, un video largo tuyo para cortar en clips.', recomendacion: 'No rehacer SpaceX', handoff: H('marketing.md') },
  { numero: 20, urgencia: 'sin_apuro', titulo: 'Kit: cobro y palabra FABRICA', contexto: 'Cobro en tu página, palabra FABRICA, nombre «Kit Reels Inmo IA».', recomendacion: 'Dejarlo así', handoff: H('comercial.md') },
  { numero: 21, urgencia: 'sin_apuro', titulo: 'Bajar el tope de la nube', contexto: 'Opcional. Hoy el tope es US$ 50.', handoff: H('infraestructura.md') },
  { numero: 22, urgencia: 'sin_apuro', titulo: 'Bajar Supabase a Free antes 11-dic', contexto: 'Conviene hacerlo cuando CONTENIDO pase los reels a R2.', recomendacion: 'Sí, después de R2', handoff: H('infraestructura.md') },
].map((x) => ({ sesion: S, ...x }))

let malas = 0
for (const x of LISTA) { const v = validarNueva(x); if ('error' in v) { malas++; console.log('MAL', x.numero, v.error) } }
console.log(`${LISTA.length} decisiones, ${malas} con error`)
if (malas) process.exit(1)
if (aplicar) for (const x of LISTA) { const r = await registrarDecision(db as never, x); console.log(x.numero, 'error' in r ? r.error : r.nueva ? 'creada' : 'actualizada'); await new Promise((s) => setTimeout(s, 250)) }
else console.log('Simulacro: no se escribió nada (usa --aplicar).')
