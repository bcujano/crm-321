import { execFile } from 'child_process'
import { writeFile, readFile, unlink, access } from 'fs/promises'
import { join } from 'path'
import { promisify } from 'util'

const execFileAsync = promisify(execFile)

export type SlideScript = {
  overlay: string   // texto grande sobre la imagen (e.g. "Edificio Premium\n$600,000")
  narration: string // texto de narración / subtítulo
}

/** Escape text for ffmpeg drawtext filter — aggressive sanitization */
function esc(text: string): string {
  return text
    .replace(/[\r\n]+/g, ' ')       // no line breaks (handled separately)
    .replace(/\\/g, '\\\\')         // backslash
    .replace(/'/g, '\u2019')        // curly quote (avoids quote escaping issues)
    .replace(/"/g, '\u201C')        // curly double quote
    .replace(/:/g, '\\:')           // colon (ffmpeg option separator)
    .replace(/;/g, '\\;')           // semicolon (ffmpeg filter chain separator)
    .replace(/%/g, '%%')            // percent (ffmpeg format specifier)
    .replace(/\[/g, '(')            // brackets → parens (brackets are stream labels)
    .replace(/\]/g, ')')
    .trim()
}

/** Get bold font path — downloads to /tmp if not available locally */
async function getFontPath(): Promise<string> {
  if (process.platform === 'win32') {
    for (const f of ['C:/Windows/Fonts/arialbd.ttf', 'C:/Windows/Fonts/arial.ttf']) {
      try { await access(f); return f } catch { /* next */ }
    }
  }
  for (const f of ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf']) {
    try { await access(f); return f } catch { /* next */ }
  }
  // Vercel/Lambda: download to /tmp (cached across warm invocations)
  const tmpFont = '/tmp/inter-bold.ttf'
  try {
    await access(tmpFont)
    return tmpFont
  } catch {
    const res = await fetch('https://cdn.jsdelivr.net/fontsource/fonts/inter@latest/latin-700-normal.ttf')
    if (!res.ok) throw new Error('No se pudo descargar fuente para texto')
    await writeFile(tmpFont, Buffer.from(await res.arrayBuffer()))
    return tmpFont
  }
}

/** Escape font path for ffmpeg filter */
function escFontPath(p: string): string {
  return p.replace(/:/g, '\\:')
}

/** Word-wrap text into lines of max `maxChars` characters */
function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let current = ''
  for (const word of words) {
    if (current && (current.length + 1 + word.length) > maxChars) {
      lines.push(current)
      current = word
    } else {
      current = current ? current + ' ' + word : word
    }
  }
  if (current) lines.push(current)
  return lines
}

/**
 * Generate a 9:16 slideshow MP4 video from image buffers using ffmpeg.
 * If slideScripts provided, adds text overlays + subtitles.
 * If audioBuffer provided, merges voiceover audio.
 * Falls back to video-only if drawtext fails.
 */
export async function generateSlideshowVideo(
  imageBuffers: Buffer[],
  durationPerSlide: number = 5,
  slideScripts?: SlideScript[],
  audioBuffer?: Buffer
): Promise<Buffer> {
  const ffmpegPath = require('ffmpeg-static') as string
  const tmpDir = '/tmp'
  const sessionId = `reel_${Date.now()}_${Math.random().toString(36).slice(2)}`
  const inputPaths: string[] = []

  for (let i = 0; i < imageBuffers.length; i++) {
    const path = join(tmpDir, `${sessionId}_img_${i}.jpg`)
    await writeFile(path, imageBuffers[i])
    inputPaths.push(path)
  }

  let audioPath: string | null = null
  if (audioBuffer) {
    audioPath = join(tmpDir, `${sessionId}_audio.mp3`)
    await writeFile(audioPath, audioBuffer)
  }

  const outputPath = join(tmpDir, `${sessionId}_output.mp4`)
  const FADE = 1

  // Resolve font for drawtext (only if scripts provided)
  let fontFile = ''
  if (slideScripts?.length) {
    try {
      const fp = await getFontPath()
      fontFile = escFontPath(fp)
    } catch {
      // Font download failed — will skip drawtext
      fontFile = ''
    }
  }

  // Build ffmpeg args — with optional drawtext
  function buildArgs(withText: boolean): string[] {
    const args: string[] = []

    for (const p of inputPaths) {
      args.push('-loop', '1', '-t', String(durationPerSlide), '-framerate', '15', '-i', p)
    }

    const audioIndex = inputPaths.length
    if (audioPath) {
      args.push('-i', audioPath)
    }

    // Build drawtext filter chain
    let drawtextFilters = ''
    if (withText && fontFile && slideScripts?.length) {
      const dts: string[] = []
      const n = inputPaths.length

      for (let i = 0; i < Math.min(n, slideScripts.length); i++) {
        const script = slideScripts[i]
        const start = n === 1 ? 0 : i * (durationPerSlide - FADE)
        const end = n === 1 ? durationPerSlide : start + durationPerSlide

        // Text overlay (large, centered ~62% height)
        if (script.overlay) {
          const lines = script.overlay.split('\n').map(l => l.trim()).filter(Boolean)
          const lh = 76
          const totalH = lines.length * lh
          const baseOff = Math.floor(totalH / 2)

          for (let li = 0; li < lines.length; li++) {
            const escaped = esc(lines[li])
            if (!escaped) continue
            dts.push(
              `drawtext=text='${escaped}':fontfile='${fontFile}'` +
              `:fontsize=64:fontcolor=white:borderw=4:bordercolor=black` +
              `:x=(w-tw)/2:y=h*0.62-${baseOff}+${li * lh}` +
              `:enable='between(t\\,${start.toFixed(1)}\\,${end.toFixed(1)})'`
            )
          }
        }

        // Subtitle (smaller, bottom ~88%)
        if (script.narration) {
          const subLines = wrapText(script.narration, 38).slice(0, 2)
          const slh = 44
          const subOff = Math.floor(subLines.length * slh / 2)

          for (let li = 0; li < subLines.length; li++) {
            const escaped = esc(subLines[li])
            if (!escaped) continue
            dts.push(
              `drawtext=text='${escaped}':fontfile='${fontFile}'` +
              `:fontsize=32:fontcolor=white:borderw=2:bordercolor=black` +
              `:x=(w-tw)/2:y=h*0.88-${subOff}+${li * slh}` +
              `:enable='between(t\\,${start.toFixed(1)}\\,${end.toFixed(1)})'`
            )
          }
        }
      }

      if (dts.length > 0) {
        drawtextFilters = ',' + dts.join(',')
      }
    }

    const hasDrawtext = drawtextFilters.length > 0

    if (inputPaths.length === 1) {
      const vf = 'scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:black,setsar=1' + drawtextFilters
      args.push('-vf', vf)
      args.push('-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-threads', '1', '-crf', '28')
      if (audioPath) {
        args.push('-map', '0:v', '-map', `${audioIndex}:a`, '-c:a', 'aac', '-shortest')
      }
      args.push('-movflags', '+faststart', '-t', String(durationPerSlide), outputPath)
    } else {
      const filters: string[] = []

      for (let i = 0; i < inputPaths.length; i++) {
        filters.push(`[${i}]scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:black,setsar=1[s${i}]`)
      }

      for (let i = 0; i < inputPaths.length - 1; i++) {
        const inputA = i === 0 ? '[s0]' : `[f${i - 1}]`
        const inputB = `[s${i + 1}]`
        const offset = durationPerSlide * (i + 1) - FADE * (i + 1)
        const isLast = i === inputPaths.length - 2
        const output = isLast ? (hasDrawtext ? '[vbase]' : '[out]') : `[f${i}]`
        filters.push(`${inputA}${inputB}xfade=transition=fade:duration=${FADE}:offset=${offset}${output}`)
      }

      if (hasDrawtext) {
        const dtChain = drawtextFilters.slice(1) // remove leading ','
        filters.push(`[vbase]${dtChain}[out]`)
      }

      args.push('-filter_complex', filters.join(';'))
      args.push('-map', '[out]')
      if (audioPath) {
        args.push('-map', `${audioIndex}:a`, '-c:a', 'aac', '-shortest')
      }
      args.push('-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-threads', '1', '-crf', '28')
      args.push('-movflags', '+faststart', outputPath)
    }

    return args
  }

  try {
    // Attempt 1: with drawtext (text overlay + subtitles)
    const hasText = !!(fontFile && slideScripts?.length)
    if (hasText) {
      try {
        const args = buildArgs(true)
        await execFileAsync(ffmpegPath, args, { timeout: 55000, maxBuffer: 50 * 1024 * 1024 })
        const videoBuffer = await readFile(outputPath)
        return videoBuffer
      } catch (e: any) {
        // Drawtext failed — retry without text overlay
        console.error('ffmpeg drawtext failed, retrying without text:', e.stderr?.slice(-300) || e.message)
        await unlink(outputPath).catch(() => {})
      }
    }

    // Attempt 2 (or only attempt): without drawtext
    const args = buildArgs(false)
    await execFileAsync(ffmpegPath, args, { timeout: 55000, maxBuffer: 50 * 1024 * 1024 })
    const videoBuffer = await readFile(outputPath)
    return videoBuffer
  } catch (e: any) {
    const stderr = (e.stderr || '').slice(-500)
    throw new Error(`ffmpeg error: ${stderr || e.message}`)
  } finally {
    for (const p of inputPaths) await unlink(p).catch(() => {})
    if (audioPath) await unlink(audioPath).catch(() => {})
    await unlink(outputPath).catch(() => {})
  }
}
