// Genera piezas de ejemplo en ./tmp-vectorial (no se sube): npx --yes tsx scripts/vectorial-prueba.mts
import fs from 'node:fs'
import { aPng, componer, type FormatoId, type PlantillaId } from '../src/lib/vectorial'

const marca = { nombre: 'AiUDA Academy', fondo: '#0f172a', texto: '#ffffff', acento: '#e8501c', tipografia: 'inter' as const, logo_url: '/academy/marca/logo-blanco.png' }
const salida = process.argv[2] || 'tmp-vectorial'
fs.mkdirSync(salida, { recursive: true })
const datos = {
  titular: 'Aprende a usar IA para captar más clientes en tu negocio', subtitulo: 'Taller presencial de 3 días. Sales con tus propios prompts funcionando.',
  etiqueta: 'Preventa', precio: '$79,60', precio_antes: '$128,00', nota_precio: 'pago con tarjeta · efectivo $75', fecha: '21–23 oct · 14:00', lugar: 'Quito',
  cta: 'Escríbenos por WhatsApp', cifra: '14 h', cifra_texto: 'a la semana pierde un equipo pequeño en tareas que la IA hace en minutos', fuente_dato: 'Dato de ejemplo para prueba',
  puntos: ['Prompts listos para tu negocio', 'Automatiza respuestas a clientes', 'Cotizaciones en minutos, no en horas', 'Te llevas todo el material'],
}
const combos: [PlantillaId, FormatoId][] = [['oferta', 'cuadrado'], ['oferta', 'historia'], ['titular', 'vertical'], ['cifra', 'cuadrado'], ['lista', 'historia'], ['lista', 'vertical']]
for (const [p, f] of combos) {
  const r = await componer({ plantilla: p, formato: f, marca, datos })
  fs.writeFileSync(`${salida}/${p}-${f}.svg`, r.svg)
  fs.writeFileSync(`${salida}/${p}-${f}.png`, aPng(r.svg))
  console.log(p, f, r.avisos.join(' | ') || 'ok', Math.round(r.svg.length / 1024) + ' KB')
}
