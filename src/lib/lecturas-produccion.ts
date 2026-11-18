// Lecturas de la producción continua (regla B): cuentas sobre la agenda real y los estilos aprobados; ninguna la escribe un modelo.
import type { Lectura } from './hoy-lectura'

export interface MarcaProd { id: string; nombre: string; cuenta?: string; ig: string; lineas?: string[]; produccion: { activa: boolean; dias?: number; pilares?: string; publico?: string; noticias?: NoticiasProd; turnos: { hora: string; tipo: string; estilos: string[]; lineas?: string[] }[] } | null }
export interface NoticiasProd { activa: boolean; reels: number; carruseles: number; horas_reel?: string[]; horas_carrusel?: string[] }
export interface EstiloProd { id: string; nombre: string; estado?: string; kit: string; medios?: { referencia?: string | null; ejemplo?: string | null } }

export function lecturasProduccion(marcas: MarcaProd[], estilos: EstiloProd[], cubiertos: Record<string, number>, posibles: Record<string, number>): Lectura[] {
  const c: Lectura[] = []
  const aprobado = new Set(estilos.filter((e) => e.estado === 'aprobado').map((e) => e.id))
  const apagadas = marcas.filter((m) => m.produccion && !m.produccion.activa)
  if (apagadas.length) c.push({ titulo: `${apagadas.map((m) => m.nombre).join(' y ')}: producción apagada`, texto: 'Mientras esté apagada, esa cuenta solo publica lo que encargues a mano y tu PC se queda sin trabajo cuando la cola se vacía.',
    fuente: 'La marca tiene turnos configurados y la producción continua desactivada.', tono: 'alerta', para: 'Marketing' })
  // Turnos que no pueden salir porque ninguno de sus estilos está aprobado (los de carrusel, al empezar)
  const bloqueados = marcas.flatMap((m) => (m.produccion?.turnos || []).filter((t) => !t.estilos.some((e) => aprobado.has(e))).map((t) => `${m.nombre} ${t.hora} (${t.tipo})`))
  if (bloqueados.length) {
    const porAprobar = estilos.filter((e) => e.estado === 'por_aprobar' && marcas.some((m) => m.produccion?.turnos.some((t) => t.estilos.includes(e.id))))
    c.push({ titulo: `${bloqueados.length} turnos esperan que apruebes sus estilos`, texto: `Aprueba ${porAprobar.length ? porAprobar.slice(0, 4).map((e) => e.nombre).join(', ') : 'sus estilos'} y esos turnos empiezan a llenarse solos al día siguiente.`,
      fuente: bloqueados.join(' · ').slice(0, 300), tono: 'oportunidad', para: 'Marketing', cruzar: { texto: 'Aprobar estilos de carrusel', href: '/marketing/carruseles' } })
  }
  // Cobertura: cuánto de la próxima semana ya tiene pieza
  const huecos = marcas.filter((m) => m.produccion?.activa && posibles[m.id] && cubiertos[m.id] < posibles[m.id])
  if (huecos.length) c.push({ titulo: 'Hay turnos de la semana sin pieza', texto: 'Toca «Llenar ahora» o espera a la corrida de las 6:00: se encargan solos. Si un turno sigue vacío, mira si sus estilos están aprobados.',
    fuente: huecos.map((m) => `${m.nombre}: ${cubiertos[m.id]} de ${posibles[m.id]} turnos con pieza en 7 días`).join(' · '), tono: 'dato', para: 'Marketing' })
  return c
}
