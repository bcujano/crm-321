// Cómo se pronuncian las marcas en toda voz generada (Byron, 2026-10-26: «321» se dice «tres dos uno», nunca «trescientos veintiuno»).
// Otra empresa lo cambia con MARCA_PRONUNCIACION="Marca=cómo se dice;Otra=…" sin tocar código. Misma regla que postpro-321/motor/estudio_audio.py.
export function pronunciar(texto: string): string {
  const pares = (process.env.MARCA_PRONUNCIACION || '321=tres dos uno').split(';').filter((x) => x.includes('=')).map((x) => x.split('=', 2) as [string, string])
  return pares.reduce((t, [marca, dicho]) => {
    const m = marca.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    return t.replace(new RegExp(`(?<![\\w.,])${m}(?![\\w]|[.,]\\d)`, 'g'), dicho.trim())
  }, texto)
}
