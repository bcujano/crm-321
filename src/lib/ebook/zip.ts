// Escritor mínimo de archivos ZIP (lo que necesita un EPUB): sin dependencias. El EPUB exige que `mimetype` vaya primero y SIN comprimir.
import { deflateRawSync } from 'node:zlib'

const TABLA = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0 } return t })()
export const crc32 = (b: Buffer) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = TABLA[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }

export interface EntradaZip { nombre: string; datos: Buffer | string; sinComprimir?: boolean }

export function zip(entradas: EntradaZip[]): Buffer {
  const partes: Buffer[] = [], central: Buffer[] = []
  let pos = 0
  // Fecha fija (1980-01-01): el mismo contenido da siempre el mismo archivo.
  const hora = 0, fecha = 0x21
  for (const e of entradas) {
    const nombre = Buffer.from(e.nombre, 'utf8'), datos = Buffer.isBuffer(e.datos) ? e.datos : Buffer.from(e.datos, 'utf8')
    const comp = e.sinComprimir ? datos : deflateRawSync(datos, { level: 9 })
    const metodo = e.sinComprimir ? 0 : 8, crc = crc32(datos)
    const lh = Buffer.alloc(30)
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x0800, 6); lh.writeUInt16LE(metodo, 8); lh.writeUInt16LE(hora, 10); lh.writeUInt16LE(fecha, 12)
    lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(datos.length, 22); lh.writeUInt16LE(nombre.length, 26); lh.writeUInt16LE(0, 28)
    partes.push(lh, nombre, comp)
    const ch = Buffer.alloc(46)
    ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0x0800, 8); ch.writeUInt16LE(metodo, 10); ch.writeUInt16LE(hora, 12); ch.writeUInt16LE(fecha, 14)
    ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(datos.length, 24); ch.writeUInt16LE(nombre.length, 28); ch.writeUInt32LE(pos, 42)
    central.push(ch, nombre)
    pos += lh.length + nombre.length + comp.length
  }
  const dir = Buffer.concat(central)
  const fin = Buffer.alloc(22)
  fin.writeUInt32LE(0x06054b50, 0); fin.writeUInt16LE(entradas.length, 8); fin.writeUInt16LE(entradas.length, 10); fin.writeUInt32LE(dir.length, 12); fin.writeUInt32LE(pos, 16)
  return Buffer.concat([...partes, dir, fin])
}
