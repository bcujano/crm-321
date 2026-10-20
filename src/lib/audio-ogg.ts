// Convierte cualquier audio (MP3, M4A, WAV, WebM de la grabadora…) a OGG con códec Opus, el formato de las NOTAS DE VOZ de WhatsApp.
// Todo en el navegador: decodifica, pasa a mono 48 kHz, codifica con WebCodecs (AudioEncoder, opus) y arma el contenedor Ogg a mano.
// Solo así WhatsApp lo muestra como nota de voz (con micrófono y onda) y no como un archivo de audio adjunto.
export const puedeConvertirAudio = () => typeof window !== 'undefined' && 'AudioEncoder' in window && 'AudioContext' in window

const TABLA_CRC = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let r = i << 24; for (let k = 0; k < 8; k++) r = r & 0x80000000 ? (r << 1) ^ 0x04c11db7 : r << 1; t[i] = r >>> 0 } return t })()
const crc = (b: Uint8Array) => { let c = 0; for (let i = 0; i < b.length; i++) c = ((c << 8) ^ TABLA_CRC[((c >>> 24) ^ b[i]) & 0xff]) >>> 0; return c >>> 0 }

/** Una página Ogg con los paquetes dados. `tipo`: 0x02 = inicio, 0x04 = fin. */
function pagina(serie: number, secuencia: number, granule: number, tipo: number, paquetes: Uint8Array[]) {
  const seg: number[] = []
  for (const p of paquetes) { let n = p.length; while (n >= 255) { seg.push(255); n -= 255 } seg.push(n) }
  const datos = paquetes.reduce((t, p) => t + p.length, 0)
  const out = new Uint8Array(27 + seg.length + datos), v = new DataView(out.buffer)
  out.set([0x4f, 0x67, 0x67, 0x53, 0, tipo]); v.setUint32(6, granule >>> 0, true); v.setUint32(10, Math.floor(granule / 2 ** 32), true)
  v.setUint32(14, serie, true); v.setUint32(18, secuencia, true); out[26] = seg.length; out.set(seg, 27)
  let o = 27 + seg.length; for (const p of paquetes) { out.set(p, o); o += p.length }
  v.setUint32(22, crc(out), true)
  return out
}

export async function aOggOpus(archivo: Blob): Promise<Blob> {
  if (!puedeConvertirAudio()) throw new Error('Tu navegador no puede convertir audio (usa Chrome o Edge actualizados).')
  const ctx = new AudioContext({ sampleRate: 48000 })
  let buffer: AudioBuffer
  try { buffer = await ctx.decodeAudioData(await archivo.arrayBuffer()) } catch { throw new Error('No se pudo leer ese audio. Prueba con MP3, M4A, WAV u OGG.') } finally { void ctx.close() }
  if (buffer.duration > 300) throw new Error('El audio dura más de 5 minutos: para WhatsApp usa notas de voz cortas.')
  // Mezcla a mono
  const n = buffer.length, mono = new Float32Array(n)
  for (let c = 0; c < buffer.numberOfChannels; c++) { const d = buffer.getChannelData(c); for (let i = 0; i < n; i++) mono[i] += d[i] / buffer.numberOfChannels }

  const paquetes: Uint8Array[] = []
  let cabecera: Uint8Array | null = null, fallo: Error | null = null
  const enc = new AudioEncoder({
    output: (chunk, meta) => { const b = new Uint8Array(chunk.byteLength); chunk.copyTo(b); paquetes.push(b); const d = meta?.decoderConfig?.description; if (d && !cabecera) cabecera = new Uint8Array(d as ArrayBuffer) },
    error: (e) => { fallo = e as Error },
  })
  const cfg = { codec: 'opus', sampleRate: 48000, numberOfChannels: 1, bitrate: 32000 }
  if (!(await AudioEncoder.isConfigSupported(cfg)).supported) throw new Error('Tu navegador no soporta el códec Opus.')
  enc.configure(cfg)
  const TRAMA = 960   // 20 ms a 48 kHz
  for (let i = 0; i < n; i += TRAMA) {
    const trozo = new Float32Array(TRAMA); trozo.set(mono.subarray(i, Math.min(n, i + TRAMA)))
    const ad = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: TRAMA, numberOfChannels: 1, timestamp: Math.round((i / 48000) * 1e6), data: trozo })
    enc.encode(ad); ad.close()
    if (fallo) throw fallo
    if (enc.encodeQueueSize > 50) await new Promise((r) => setTimeout(r, 5))
  }
  await enc.flush(); enc.close()
  if (fallo) throw fallo
  if (!paquetes.length) throw new Error('El audio está vacío.')

  // OpusHead: el del codificador si lo entregó; si no, uno estándar (mono, 48 kHz, preskip 312)
  let head = cabecera as Uint8Array | null
  if (!head || head.length < 19 || String.fromCharCode(...head.slice(0, 8)) !== 'OpusHead') {
    head = new Uint8Array(19); head.set([0x4f, 0x70, 0x75, 0x73, 0x48, 0x65, 0x61, 0x64, 1, 1]); const v = new DataView(head.buffer); v.setUint16(10, 312, true); v.setUint32(12, 48000, true)
  }
  const pre = new DataView(head.buffer, head.byteOffset).getUint16(10, true)
  const tags = new TextEncoder().encode('OpusTags'), vendor = new TextEncoder().encode('321'), pt = new Uint8Array(8 + 4 + vendor.length + 4)
  pt.set(tags); new DataView(pt.buffer).setUint32(8, vendor.length, true); pt.set(vendor, 12)
  const serie = (Math.random() * 0xffffffff) >>> 0
  const partes: Uint8Array[] = [pagina(serie, 0, 0, 0x02, [head]), pagina(serie, 1, 0, 0, [pt])]
  let seq = 2, granule = pre
  for (let i = 0; i < paquetes.length; i += 40) {
    const lote = paquetes.slice(i, i + 40), ultimo = i + 40 >= paquetes.length
    granule += lote.length * TRAMA
    // En la última página el granule es el total real de muestras (sin el relleno del último cuadro)
    const g = ultimo ? pre + n : granule
    partes.push(pagina(serie, seq++, g, ultimo ? 0x04 : 0, lote))
  }
  return new Blob(partes as BlobPart[], { type: 'audio/ogg; codecs=opus' })
}
