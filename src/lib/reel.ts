// Prepara un video para Instagram Reels: MP4 con H.264 + AAC, vertical 9:16 (1080×1920), 30 fps, máximo 180 s y con el índice al inicio.
// Si el video ya cumple, se devuelve igual (sin recodificar). Si no, se recodifica con ffmpeg (binario de `ffmpeg-static`).
import { execFile } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'

const exec = promisify(execFile)
export const REEL_MAX_SEGUNDOS = 180
export interface InfoVideo { video: string | null; audio: string | null; ancho: number; alto: number; segundos: number; fps: number }

const ffmpeg = () => require('ffmpeg-static') as string

/** Lee códec, medidas y duración del video con `ffmpeg -i` (ffmpeg-static no trae ffprobe). */
export async function leerVideo(archivo: string): Promise<InfoVideo> {
  let texto = ''
  try { await exec(ffmpeg(), ['-hide_banner', '-i', archivo], { timeout: 20000 }) } catch (e) { texto = String((e as { stderr?: string }).stderr || '') }
  const dur = texto.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/)
  const v = texto.match(/Video:\s*([a-z0-9_]+)[^\n]*?,\s*(\d{2,5})x(\d{2,5})/i)
  const a = texto.match(/Audio:\s*([a-z0-9_]+)/i)
  const fps = texto.match(/,\s*([\d.]+)\s*fps/)
  return {
    video: v ? v[1].toLowerCase() : null, audio: a ? a[1].toLowerCase() : null,
    ancho: v ? Number(v[2]) : 0, alto: v ? Number(v[3]) : 0,
    segundos: dur ? Number(dur[1]) * 3600 + Number(dur[2]) * 60 + Number(dur[3]) : 0, fps: fps ? Number(fps[1]) : 0,
  }
}

/** ¿Cumple lo que pide Instagram para un Reel? (9:16 con tolerancia, 3–180 s, H.264, AAC si trae sonido, hasta 60 fps). */
export function cumpleReel(i: InfoVideo): boolean {
  const vertical = i.ancho > 0 && Math.abs(i.ancho / i.alto - 9 / 16) < 0.02
  return i.video === 'h264' && (i.audio === null || i.audio === 'aac') && vertical && i.segundos >= 3 && i.segundos <= REEL_MAX_SEGUNDOS && i.fps > 0 && i.fps <= 60 && i.ancho >= 540
}

/** Devuelve el video listo para Reels (recodificado si hizo falta) y lo que se hizo, para el registro. */
export async function prepararReel(entrada: Buffer): Promise<{ buffer: Buffer; recodificado: boolean; info: InfoVideo }> {
  const dir = await mkdtemp(join(tmpdir(), 'reel-'))
  const ent = join(dir, 'entrada.mp4'), sal = join(dir, 'salida.mp4')
  try {
    await writeFile(ent, entrada)
    const info = await leerVideo(ent)
    if (!info.video) throw new Error('El archivo no es un video válido')
    if (info.segundos < 3) throw new Error('El video dura menos de 3 segundos: Instagram no lo acepta como Reel')
    if (cumpleReel(info)) return { buffer: entrada, recodificado: false, info }
    const args = ['-y', '-hide_banner', '-loglevel', 'error', '-i', ent, '-t', String(REEL_MAX_SEGUNDOS),
      '-vf', 'scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:color=black,setsar=1',
      '-r', '30', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-pix_fmt', 'yuv420p', '-profile:v', 'high',
      ...(info.audio ? ['-c:a', 'aac', '-b:a', '128k', '-ac', '2', '-ar', '44100'] : ['-an']),
      '-movflags', '+faststart', sal]
    await exec(ffmpeg(), args, { timeout: 45000, maxBuffer: 10 * 1024 * 1024 })
    return { buffer: await readFile(sal), recodificado: true, info }
  } finally { await rm(dir, { recursive: true, force: true }).catch(() => undefined) }
}
