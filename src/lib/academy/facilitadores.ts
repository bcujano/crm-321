// Validación de perfiles de facilitador (la comparten las rutas de la API).
const CAMPOS = ['nombre', 'titulo', 'bio', 'foto_url', 'credenciales', 'stats', 'contacto', 'honorario_tipo', 'honorario_valor', 'activo', 'agent_id', 'organizacion_id']
const TIPOS_HONORARIO = ['fijo', 'por_hora', 'porcentaje_ventas', 'por_alumno', 'por_sesion']

export function limpiarFacilitador(b: Record<string, unknown>, parcial: boolean) {
  const o: Record<string, unknown> = {}
  const t = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max) || null
  for (const k of CAMPOS) {
    if (b[k] === undefined) continue
    if (k === 'nombre') o.nombre = String(b.nombre || '').trim().slice(0, 120)
    else if (['titulo', 'contacto'].includes(k)) o[k] = t(b[k], 200)
    else if (k === 'bio') o.bio = t(b.bio, 1500)
    else if (k === 'foto_url') o.foto_url = t(b.foto_url, 500)
    else if (k === 'credenciales') o.credenciales = (Array.isArray(b.credenciales) ? b.credenciales : []).map((x) => String(x).trim().slice(0, 200)).filter(Boolean).slice(0, 15)
    else if (k === 'stats') o.stats = (Array.isArray(b.stats) ? b.stats : []).map((s: { valor?: unknown; etiqueta?: unknown }) => ({ valor: String(s.valor ?? '').trim().slice(0, 20), etiqueta: String(s.etiqueta ?? '').trim().slice(0, 60) })).filter((s: { valor: string; etiqueta: string }) => s.valor && s.etiqueta).slice(0, 4)
    else if (k === 'honorario_tipo') o.honorario_tipo = TIPOS_HONORARIO.includes(String(b.honorario_tipo)) ? b.honorario_tipo : null
    else if (k === 'honorario_valor') o.honorario_valor = b.honorario_valor === '' || b.honorario_valor == null ? null : Math.max(0, Number(b.honorario_valor) || 0)
    else if (k === 'activo') o.activo = !!b.activo
    else o[k] = b[k] || null // agent_id, organizacion_id
  }
  if (!parcial && !o.nombre) throw new Error('Falta el nombre')
  return o
}

