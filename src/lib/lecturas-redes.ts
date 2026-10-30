// Lecturas de «Respuestas en redes» (regla B). Son cuentas sobre lo que el agente hizo los últimos 7 días (trazas `redes`); ninguna
// la escribe un modelo. Sin actividad registrada, solo aparecen las de configuración.
import type { Lectura } from './hoy-lectura'
import type { MarcaRedes } from './redes-respuestas'

export interface ConteoRedes { marca_id: string; respuesta: number; ignorado: number; fallo: number; ultimo_fallo?: string }

export function lecturasRedes(marcas: MarcaRedes[], conteos: ConteoRedes[], tokenResponder: boolean): Lectura[] {
  const c: Lectura[] = []
  const de = (id: string) => conteos.find((x) => x.marca_id === id) || { marca_id: id, respuesta: 0, ignorado: 0, fallo: 0 }
  if (!tokenResponder) c.push({
    titulo: 'Las marcas nuevas todavía no pueden responder',
    texto: 'Falta conectar en Meta el permiso para responder comentarios y mensajes de todas tus páginas. Hasta entonces solo funciona la prueba de esta pantalla.',
    fuente: 'El servidor no tiene el acceso de Meta para responder en nombre de las páginas.', tono: 'alerta', para: 'Dirección',
  })
  const apagadas = marcas.filter((m) => !m.redes.activo)
  if (apagadas.length) c.push({
    titulo: `${apagadas.length === 1 ? apagadas[0].nombre : `${apagadas.length} marcas`} sin respuestas automáticas`,
    texto: 'Sus comentarios y mensajes quedan sin responder hasta que revises la voz con la prueba y la enciendas.',
    fuente: apagadas.map((m) => m.nombre).join(' · '), tono: 'oportunidad', para: 'Marketing',
  })
  const sinCierre = marcas.filter((m) => !m.redes.enlaces.length)
  if (sinCierre.length) c.push({
    titulo: `${sinCierre.map((m) => m.nombre).join(' y ')} no lleva a ningún lado`,
    texto: 'Sin WhatsApp ni enlace en la ficha, el agente solo puede pedir que escriban por mensaje directo: pon el canal donde se cierra la venta.',
    fuente: 'Fichas sin enlaces permitidos.', tono: 'alerta', para: 'Marketing',
  })
  for (const m of marcas) {
    const k = de(m.id), total = k.respuesta + k.ignorado + k.fallo
    if (!total) continue
    if (k.fallo) c.push({
      titulo: `${m.nombre}: Meta rechazó ${k.fallo} de ${total} respuestas`,
      texto: 'Esos comentarios o mensajes quedaron sin respuesta. Revisa el motivo y respóndelos a mano mientras se corrige.',
      fuente: `Últimos 7 días.${k.ultimo_fallo ? ` Último motivo: ${k.ultimo_fallo.slice(0, 160)}` : ''}`, tono: 'alerta', para: 'Marketing',
    })
    else if (k.ignorado / total >= 0.4 && total >= 5) c.push({
      titulo: `${m.nombre}: ${Math.round((k.ignorado / total) * 100)} % de lo que llega es spam o cortesía sin respuesta`,
      texto: 'Mucho ruido y poca pregunta real: los contenidos piden poco. Prueba una palabra clave o una pregunta directa en la publicación.',
      fuente: `${k.ignorado} sin responder de ${total} en 7 días.`, tono: 'dato', para: 'Marketing', cruzar: { texto: 'Ver qué pega en el radar', href: '/marketing/radar' },
    })
  }
  return c
}
