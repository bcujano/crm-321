import { execFile } from 'child_process'
import { writeFile, readFile, unlink, access } from 'fs/promises'
import { join } from 'path'
import { promisify } from 'util'

const execFileAsync = promisify(execFile)

export type SlideScript = {
  overlay: string   // texto grande sobre la imagen (e.g. "Edificio Premium\n$600,000")
  narration: string // texto de narración / subtítulo
}

/** Escape text for ffmpeg drawtext filter */
function esc(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/'/g, '\u2019')  // tipographic quote — safer than escaping
    .replace(/:/g, '\\:')
    .replace(/;/g, '\\;')
    .replace(/%/g, '%%')
}

/** Get bold font path — downloads to /tmp if not available locally */
async function getFontPath(): Promise<string> {
  // Check local system fonts first (Windows dev)
  if (process.platform === 'win32') {
    for (const f of ['C:/Windows/Fonts/arialbd.ttf', 'C:/Windows/Fonts/arial.ttf']) {
      try { await access(f); return f } catch { /* next */ }
    }
  }

  // Check Linux system fonts
  for (const f of ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf']) {
    try { await access(f); return f } catch { /* next */ }
  }

  // Vercel/Lambda: download font to /tmp (cached across warm invocations)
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

/** Escape font path for ffmpeg filter (colons in Windows paths) */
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
 * Each image is displayed for `durationPerSlide` seconds with 1s fade transitions.
 * Optionally adds text overlays, subtitles, and voiceover audio.
 * Output: 1080x1920 H.264 MP4, ready for Meta Ads Reels placement.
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

  // Write images to /tmp
  for (let i = 0; i < imageBuffers.length; i++) {
    const path = join(tmpDir, `${sessionId}_img_${i}.jpg`)
    await writeFile(path, imageBuffers[i])
    inputPaths.push(path)
  }

  // Write audio if provided
  let audioPath: string | null = null
  if (audioBuffer) {
    audioPath = join(tmpDir, `${sessionId}_audio.mp3`)
    await writeFile(audioPath, audioBuffer)
  }

  const outputPath = join(tmpDir, `${sessionId}_output.mp4`)
  const FADE = 1

  // Get font path for drawtext
  const fontPath = slideScripts?.length ? await getFontPath() : ''
  const fontFile = fontPath ? escFontPath(fontPath) : ''

  // Build drawtext filters for all slides
  function buildDrawtextChain(): string {
    if (!slideScripts?.length || !fontFile) return ''

    const drawtexts: string[] = []
    const n = inputPaths.length

    for (let i = 0; i < Math.min(n, slideScripts.length); i++) {
      const script = slideScripts[i]
      // Calculate timing: slide i visible period
      const start = n === 1 ? 0 : i * (durationPerSlide - FADE)
      const end = n === 1 ? durationPerSlide : start + durationPerSlide

      // --- Text Overlay (large, centered, 65% height) ---
      if (script.overlay) {
        const lines = script.overlay.split('\n').map(l => l.trim()).filter(Boolean)
        const lineHeight = 76 // fontsize(64) + padding
        const totalHeight = lines.length * lineHeight
        const baseY = `h*0.62-${Math.floor(totalHeight / 2)}`

        for (let li = 0; li < lines.length; li++) {
          drawtexts.push(
            `drawtext=text='${esc(lines[li])}':fontfile=${fontFile}` +
            `:fontsize=64:fontcolor=white:borderw=4:bordercolor=black` +
            `:x=(w-tw)/2:y=${baseY}+${li * lineHeight}` +
            `:enable='between(t,${start.toFixed(1)},${end.toFixed(1)})'`
          )
        }
      }

      // --- Subtitle (smaller, bottom, narration text) ---
      if (script.narration) {
        const subLines = wrapText(script.narration, 38).slice(0, 2) // max 2 lines
        const subLineHeight = 44
        const subBaseY = `h*0.88-${Math.floor(subLines.length * subLineHeight / 2)}`

        for (let li = 0; li < subLines.length; li++) {
          drawtexts.push(
            `drawtext=text='${esc(subLines[li])}':fontfile=${fontFile}` +
            `:fontsize=32:fontcolor=white:borderw=2:bordercolor=black` +
            `:x=(w-tw)/2:y=${subBaseY}+${li * subLineHeight}` +
            `:enable='between(t,${start.toFixed(1)},${end.toFixed(1)})'`
          )
        }
      }
    }

    return drawtexts.length ? ',' + drawtexts.join(',') : ''
  }

  const args: string[] = []

  // Inputs: images
  for (const p of inputPaths) {
    args.push('-loop', '1', '-t', String(durationPerSlide), '-framerate', '15', '-i', p)
  }

  // Input: audio (index = inputPaths.length)
  const audioIndex = inputPaths.length
  if (audioPath) {
    args.push('-i', audioPath)
  }

  const drawtextChain = buildDrawtextChain()

  if (inputPaths.length === 1) {
    // Single image
    const vf = 'scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:black,setsar=1' + drawtextChain
    args.push('-vf', vf)
    args.push('-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p',
      '-threads', '1', '-crf', '28')
    if (audioPath) {
      args.push('-map', '0:v', '-map', `${audioIndex}:a`, '-c:a', 'aac', '-shortest')
    }
    args.push('-movflags', '+faststart', '-t', String(durationPerSlide), outputPath)
  } else {
    // Multiple images: scale + xfade + drawtext
    const filters: string[] = []

    // Scale each input
    for (let i = 0; i < inputPaths.length; i++) {
      filters.push(`[${i}]scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:black,setsar=1[s${i}]`)
    }

    // Xfade chain — output [vbase] if drawtext needed, else [out]
    const hasText = drawtextChain.length > 0
    for (let i = 0; i < inputPaths.length - 1; i++) {
      const inputA = i === 0 ? '[s0]' : `[f${i - 1}]`
      const inputB = `[s${i + 1}]`
      const offset = durationPerSlide * (i + 1) - FADE * (i + 1)
      const isLast = i === inputPaths.length - 2
      const output = isLast ? (hasText ? '[vbase]' : '[out]') : `[f${i}]`
      filters.push(`${inputA}${inputB}xfade=transition=fade:duration=${FADE}:offset=${offset}${output}`)
    }

    // Drawtext on top of xfade output
    if (hasText) {
      // Remove leading comma from drawtextChain
      const dtChain = drawtextChain.slice(1) // remove the leading ','
      filters.push(`[vbase]${dtChain}[out]`)
    }

    args.push('-filter_complex', filters.join(';'))
    args.push('-map', '[out]')
    if (audioPath) {
      args.push('-map', `${audioIndex}:a`, '-c:a', 'aac', '-shortest')
    }
    args.push('-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p',
      '-threads', '1', '-crf', '28')
    args.push('-movflags', '+faststart', outputPath)
  }

  try {
    await execFileAsync(ffmpegPath, args, { timeout: 55000, maxBuffer: 50 * 1024 * 1024 })
    const videoBuffer = await readFile(outputPath)
    return videoBuffer
  } finally {
    for (const p of inputPaths) await unlink(p).catch(() => {})
    if (audioPath) await unlink(audioPath).catch(() => {})
    await unlink(outputPath).catch(() => {})
  }
}
