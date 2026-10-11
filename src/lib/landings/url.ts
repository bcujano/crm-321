// Enlaces de imágenes: los de Google Drive («…/file/d/ID/view») no se pueden usar como imagen; se convierten al enlace directo.
// Una sola función para el servidor y el navegador.
export function directaDeDrive(url: string): string {
  const u = String(url || '').trim()
  const m = u.match(/drive\.google\.com\/file\/d\/([^/?#]+)/) || u.match(/drive\.google\.com\/(?:open|uc)\?(?:[^#]*&)?id=([^&#]+)/)
  return m ? `https://lh3.googleusercontent.com/d/${m[1]}` : u
}
