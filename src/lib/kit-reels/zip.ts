// ZIP mínimo (deflate, nombres en UTF-8) para entregar archivos de texto sin depender de otra librería.
import { deflateRawSync } from 'zlib'

const TABLA = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()

export function crc32(b: Buffer): number {
  let c = 0xffffffff
  for (let i = 0; i < b.length; i++) c = TABLA[(c ^ b[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

/** Arma un .zip con los archivos dados ({ruta: contenido}). Fecha fija del DOS = la de hoy. */
export function zip(archivos: Record<string, string | Buffer>, fecha = new Date()): Buffer {
  const hora = (fecha.getHours() << 11) | (fecha.getMinutes() << 5) | Math.floor(fecha.getSeconds() / 2)
  const dia = ((fecha.getFullYear() - 1980) << 9) | ((fecha.getMonth() + 1) << 5) | fecha.getDate()
  const locales: Buffer[] = [], central: Buffer[] = []
  let desplazamiento = 0
  for (const [ruta, contenido] of Object.entries(archivos)) {
    const datos = Buffer.isBuffer(contenido) ? contenido : Buffer.from(contenido, 'utf8')
    const comprimido = deflateRawSync(datos, { level: 9 })
    const nombre = Buffer.from(ruta, 'utf8'), crc = crc32(datos)
    const cab = Buffer.alloc(30)
    cab.writeUInt32LE(0x04034b50, 0); cab.writeUInt16LE(20, 4); cab.writeUInt16LE(0x0800, 6); cab.writeUInt16LE(8, 8)
    cab.writeUInt16LE(hora, 10); cab.writeUInt16LE(dia, 12); cab.writeUInt32LE(crc, 14)
    cab.writeUInt32LE(comprimido.length, 18); cab.writeUInt32LE(datos.length, 22); cab.writeUInt16LE(nombre.length, 26); cab.writeUInt16LE(0, 28)
    const cen = Buffer.alloc(46)
    cen.writeUInt32LE(0x02014b50, 0); cen.writeUInt16LE(20, 4); cen.writeUInt16LE(20, 6); cen.writeUInt16LE(0x0800, 8); cen.writeUInt16LE(8, 10)
    cen.writeUInt16LE(hora, 12); cen.writeUInt16LE(dia, 14); cen.writeUInt32LE(crc, 16)
    cen.writeUInt32LE(comprimido.length, 20); cen.writeUInt32LE(datos.length, 24); cen.writeUInt16LE(nombre.length, 28)
    cen.writeUInt32LE(desplazamiento, 42)
    locales.push(cab, nombre, comprimido)
    central.push(cen, nombre)
    desplazamiento += cab.length + nombre.length + comprimido.length
  }
  const tamCentral = central.reduce((a, b) => a + b.length, 0), n = Object.keys(archivos).length
  const fin = Buffer.alloc(22)
  fin.writeUInt32LE(0x06054b50, 0); fin.writeUInt16LE(n, 8); fin.writeUInt16LE(n, 10)
  fin.writeUInt32LE(tamCentral, 12); fin.writeUInt32LE(desplazamiento, 16)
  return Buffer.concat([...locales, ...central, fin])
}
