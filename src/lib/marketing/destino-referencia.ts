// Byron decide (2026-11-19): «Los estilos los voy a seleccionar desde mi sistema. Ponme algo en cada tarjeta de referente donde pueda decidir
// a qué cuenta o cuentas aporta» y «cuando creo el estilo a partir de la referencia necesito un panel de configuración del prompt: explicar qué
// quiero de esa referencia, lo más profundo posible».
// Un solo lugar para:
//   · el destino de una referencia (Biblioteca → Referencias): a qué cuentas aporta y para qué tipo de contenido (`contenido.destino`);
//   · la configuración de un estilo creado desde una referencia (`contenido.configuracion` y `contenido.cuentas` del estilo);
//   · el control que usan la fábrica y la producción continua: una referencia o un estilo con cuentas elegidas solo sale por esas cuentas.
// Las cuentas son las fichas de marca (Biblioteca, tipo «marca»), nunca una lista escrita aquí: una marca nueva aparece sola.

export interface DestinoReferencia { cuentas: string[]; tipos: string[]; decidido_at?: string }

/** Tipos de contenido de partida; Byron puede agregar los suyos (se guardan como texto en cada referencia y aparecen como opción). */
export const TIPOS_CONTENIDO_BASE = ['Venta', 'Educación', 'Noticias', 'Caso real', 'Demostración', 'Humor']

/** Fichas de marca que publican contenido: tienen su cuenta de Instagram y su identidad (las demás son solo para respuestas en redes). */
export interface MarcaContenido { id: string; nombre: string; corto: string; cuenta?: string }
type FilaMarca = { id: string; nombre: string; tipo?: string; contenido?: { cuenta?: string; redes?: { ig_id?: string }; identidad?: { corto?: string } } | Record<string, unknown> | null }
export function marcasDeContenido(filas: FilaMarca[]): MarcaContenido[] {
  return filas.filter((m) => (!m.tipo || m.tipo === 'marca') && (m.contenido as { redes?: { ig_id?: string } } | null)?.redes?.ig_id && (m.contenido as { identidad?: unknown })?.identidad)
    .map((m) => {
      const c = m.contenido as { cuenta?: string; identidad?: { corto?: string } }
      return { id: m.id, nombre: m.nombre, corto: c.identidad?.corto || m.nombre.split(/\s+/)[0], cuenta: c.cuenta }
    })
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
}

/** Lee el destino guardado (o null si Byron aún no decidió). */
export function destinoDe(contenido: unknown): DestinoReferencia | null {
  const d = (contenido as { destino?: Partial<DestinoReferencia> } | null)?.destino
  if (!d || !Array.isArray(d.cuentas)) return null
  return { cuentas: d.cuentas.map(String), tipos: Array.isArray(d.tipos) ? d.tipos.map(String) : [], decidido_at: d.decidido_at }
}
/** Decidida = Byron eligió al menos una cuenta. */
export const decidida = (contenido: unknown) => !!destinoDe(contenido)?.cuentas.length

/**
 * ¿Puede esta referencia (o este estilo) salir por esta marca?
 * null = sin decidir (mandan las reglas automáticas de siempre); true/false = lo que decidió Byron.
 */
export function permitidaEn(cuentas: string[] | undefined | null, marcaId: string | undefined | null): boolean | null {
  if (!cuentas?.length) return null
  return !!marcaId && cuentas.includes(marcaId)
}

/** Limpia lo que llega del navegador: solo cuentas que existen y tipos de texto corto. */
export function limpiarDestino(b: { cuentas?: unknown; tipos?: unknown }, marcasValidas: string[]): DestinoReferencia {
  const cuentas = [...new Set((Array.isArray(b.cuentas) ? b.cuentas : []).map(String).filter((x) => marcasValidas.includes(x)))]
  const tipos = [...new Set((Array.isArray(b.tipos) ? b.tipos : []).map((x) => String(x).trim().replace(/\s+/g, ' ').slice(0, 40)).filter(Boolean))].slice(0, 12)
  return { cuentas, tipos, decidido_at: new Date().toISOString() }
}

// ─── Panel de configuración del estilo ────────────────────────────────────────────────────────────────────────────────────────────────

export type ModoCampo = 'tomar' | 'adaptar' | 'no'
export interface CampoConfig { modo?: ModoCampo; texto?: string }
export interface ConfiguracionEstilo {
  campos: Record<string, CampoConfig>
  no_copiar?: string
  notas?: string
  tipos?: string[]
  cuentas?: string[]
  actualizado_at?: string
}

/** Lo que Byron puede explicar de una referencia. `ayuda` es lo que ve en el campo; `pista` dice qué mirar en el análisis si existe. */
export const CAMPOS_ESTILO: { clave: string; titulo: string; ayuda: string; solo?: 'reel' | 'carrusel' }[] = [
  { clave: 'forma', titulo: 'Forma o dibujo', ayuda: 'El trazo, el tipo de ilustración o de imagen, los materiales, la luz, el encuadre. Qué tiene que verse igual.' },
  { clave: 'gancho', titulo: 'Gancho', ayuda: 'Cómo abre: qué se ve, qué se oye y qué dice en los primeros segundos (o en la portada). Qué de eso quieres.' },
  { clave: 'ritmo', titulo: 'Ritmo', ayuda: 'Cada cuánto cambia la imagen, cuánto se queda quieta, si acelera o frena, cómo respira.', solo: 'reel' },
  { clave: 'estructura', titulo: 'Estructura', ayuda: 'El orden: cómo plantea, cómo revela, cómo cierra. Láminas o tramos y qué hace cada uno.' },
  { clave: 'tono', titulo: 'Tono o voz', ayuda: 'Cómo habla: cercano, serio, burlón, de maestro, de amigo; frases cortas o largas; si pregunta, si cuenta una historia.' },
  { clave: 'paleta', titulo: 'Paleta', ayuda: 'Los colores: cuáles sí, cuáles cambiar por los de la marca, fondo claro u oscuro.' },
  { clave: 'tipografia', titulo: 'Tipografía', ayuda: 'Las letras: tipo, tamaño, cómo aparecen en pantalla, mayúsculas, subrayados.' },
  { clave: 'personajes', titulo: 'Personajes', ayuda: 'Quién aparece: personas, mascotas, objetos que hablan. Si se repiten, cómo son, si los quieres o no.' },
  { clave: 'sonido', titulo: 'Música o sonido', ayuda: 'La música, los efectos, la voz en off, los silencios. Qué ánimo debe tener.', solo: 'reel' },
  { clave: 'duracion', titulo: 'Duración', ayuda: 'Cuánto dura (o cuántas láminas tiene) y por qué.' },
]
export const MODOS: { valor: ModoCampo; texto: string }[] = [
  { valor: 'tomar', texto: 'Tomarlo igual' }, { valor: 'adaptar', texto: 'Adaptarlo' }, { valor: 'no', texto: 'No tomarlo' },
]

/** Limpia la configuración que llega del navegador. */
export function limpiarConfiguracion(b: unknown, marcasValidas: string[]): ConfiguracionEstilo {
  const x = (b && typeof b === 'object' ? b : {}) as Record<string, unknown>
  const crudos = (x.campos && typeof x.campos === 'object' ? x.campos : {}) as Record<string, { modo?: unknown; texto?: unknown }>
  const campos: Record<string, CampoConfig> = {}
  for (const c of CAMPOS_ESTILO) {
    const v = crudos[c.clave]
    if (!v) continue
    const modo = ['tomar', 'adaptar', 'no'].includes(String(v.modo)) ? (v.modo as ModoCampo) : undefined
    const texto = String(v.texto || '').trim().slice(0, 2500)
    if (modo || texto) campos[c.clave] = { ...(modo ? { modo } : {}), ...(texto ? { texto } : {}) }
  }
  const destino = limpiarDestino({ cuentas: x.cuentas, tipos: x.tipos }, marcasValidas)
  return { campos, no_copiar: String(x.no_copiar || '').trim().slice(0, 4000) || undefined, notas: String(x.notas || '').trim().slice(0, 12000) || undefined,
    tipos: destino.tipos, cuentas: destino.cuentas, actualizado_at: new Date().toISOString() }
}

/** El texto que entra COMPLETO en el encargo de la PC (motor/estilos.py y carrusel.py lo ponen bajo «Lo que pidió Byron para este estilo»). */
export function textoConfiguracion(cfg: ConfiguracionEstilo, op: { kit: 'reel' | 'carrusel'; referencia?: string; marcas?: MarcaContenido[] }): string {
  const modo = (m?: ModoCampo) => (m === 'tomar' ? 'TOMARLO IGUAL' : m === 'adaptar' ? 'ADAPTARLO' : m === 'no' ? 'NO TOMARLO' : '')
  const lineas: string[] = []
  if (op.referencia) lineas.push(`Referencia: ${op.referencia}.`)
  lineas.push('Byron explicó qué quiere de esta referencia. Esto manda sobre tu propio análisis cuando choquen; lo que no dice, lo decides tú con la regla de fidelidad.')
  for (const c of CAMPOS_ESTILO) {
    if (c.solo && c.solo !== op.kit) continue
    const v = cfg.campos[c.clave]
    if (!v || (!v.modo && !v.texto)) continue
    lineas.push(`- ${c.titulo}${v.modo ? ` [${modo(v.modo)}]` : ''}: ${v.texto || (v.modo === 'tomar' ? 'igual que la referencia.' : v.modo === 'no' ? 'no lo tomes de la referencia.' : 'adáptalo a la marca.')}`)
  }
  if (cfg.no_copiar) lineas.push(`\nQUÉ NO COPIAR (prohibido): ${cfg.no_copiar}`)
  const nombres = (cfg.cuentas || []).map((id) => op.marcas?.find((m) => m.id === id)).filter(Boolean).map((m) => `${m!.nombre}${m!.cuenta ? ` (${m!.cuenta})` : ''}`)
  if (nombres.length) lineas.push(`\nCUENTAS DONDE SE USARÁ: ${nombres.join(', ')}. El ${op.kit === 'carrusel' ? 'carrusel' : 'reel'} de ejemplo hazlo con un tema de ${nombres[0]} y para su público (esto manda sobre «tema de 321» del encargo). Nada que esa marca no pueda nombrar ni ofrecer.`)
  if (cfg.tipos?.length) lineas.push(`TIPO DE CONTENIDO PARA EL QUE SIRVE: ${cfg.tipos.join(', ')}.`)
  if (cfg.notas) lineas.push(`\nNOTAS DE BYRON (léelas completas):\n${cfg.notas}`)
  return lineas.join('\n')
}
