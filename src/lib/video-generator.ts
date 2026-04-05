import { execFile } from 'child_process'
import { writeFile, readFile, unlink } from 'fs/promises'
import { join } from 'path'
import { promisify } from 'util'
import sharp from 'sharp'

const execFileAsync = promisify(execFile)

export type SlideScript = {
  overlay: string   // texto grande sobre la imagen (e.g. "Edificio Premium\n$600,000")
  narration: string // texto para voiceover (no se renderiza en video)
}

/**
 * Render a single line of text as a PNG buffer using sharp's text API (Pango).
 * This uses libvips' built-in text rendering which has its own font fallback,
 * independent of system fonts — works reliably on Vercel Lambda.
 */
async function renderTextLine(text: string, fontSize: number, width: number): Promise<Buffer> {
  // Pango markup: white text, bold
  const escaped = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const markup = `<span foreground="white" font_desc="Sans Bold ${fontSize}">${escaped}</span>`

  const textImage = sharp({
    text: {
      text: markup,
      rgba: true,
      width,
      align: 'centre',
    },
  })

  return textImage.png().toBuffer()
}

/**
 * Render text overlay on an image using sharp.
 * Each line is rendered as a separate PNG via Pango (no system fonts needed),
 * then composited onto the image with a semi-transparent backdrop.
 */
async function renderTextOnImage(imageBuffer: Buffer, overlayText: string): Promise<Buffer> {
  const lines = overlayText.split('\n').map(l => l.trim()).filter(Boolean)
  if (lines.length === 0) return imageBuffer

  const W = 1080, H = 1920
  const fontSize = 52
  const lineGap = 12
  const padding = 30

  // Render each line as PNG
  const linePngs: { buffer: Buffer; width: number; height: number }[] = []
  for (const line of lines) {
    const buf = await renderTextLine(line, fontSize, W - padding * 2)
    const meta = await sharp(buf).metadata()
    linePngs.push({ buffer: buf, width: meta.width || 0, height: meta.height || 0 })
  }

  const totalTextH = linePngs.reduce((sum, l) => sum + l.height, 0) + (lines.length - 1) * lineGap
  const centerY = Math.round(H * 0.60)
  const startY = centerY - Math.round(totalTextH / 2)

  // Build composites: backdrop + each text line
  const composites: sharp.OverlayOptions[] = []

  // Semi-transparent backdrop
  const backdropH = totalTextH + padding * 2
  const backdropY = Math.max(0, startY - padding)
  const backdrop = await sharp({
    create: { width: W, height: backdropH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0.45 } },
  }).png().toBuffer()

  composites.push({ input: backdrop, top: backdropY, left: 0 })

  // Each text line — add black outline by compositing a slightly larger dark version behind
  let currentY = startY
  for (const linePng of linePngs) {
    const x = Math.round((W - linePng.width) / 2)
    composites.push({ input: linePng.buffer, top: currentY, left: Math.max(0, x) })
    currentY += linePng.height + lineGap
  }

  return sharp(imageBuffer)
    .resize(W, H, { fit: 'cover', position: 'centre' })
    .composite(composites)
    .jpeg({ quality: 90 })
    .toBuffer()
}

/**
 * Get audio duration in seconds using ffprobe.
 */
async function getAudioDuration(ffmpegPath: string, audioPath: string): Promise<number> {
  // ffprobe is next to ffmpeg in ffmpeg-static
  const ffprobePath = ffmpegPath.replace(/ffmpeg(\.exe)?$/, 'ffprobe$1')
  try {
    const { stdout } = await execFileAsync(ffprobePath, [
      '-v', 'error', '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1', audioPath,
    ], { timeout: 10000 })
    const dur = parseFloat(stdout.trim())
    return isNaN(dur) ? 0 : dur
  } catch {
    return 0
  }
}

/**
 * Generate a 9:16 slideshow MP4 video from image buffers using ffmpeg.
 * Text overlays are rendered with sharp BEFORE ffmpeg (baked into images).
 * ffmpeg only handles: slideshow + xfade transitions + audio merge.
 * Video duration auto-adjusts to match audio length.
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

  // Render text overlay on each image using sharp (if script provided)
  for (let i = 0; i < imageBuffers.length; i++) {
    let img = imageBuffers[i]
    const overlay = slideScripts?.[i]?.overlay
    if (overlay) {
      img = await renderTextOnImage(img, overlay)
    }
    const path = join(tmpDir, `${sessionId}_img_${i}.jpg`)
    await writeFile(path, img)
    inputPaths.push(path)
  }

  // Write audio if provided
  let audioPath: string | null = null
  if (audioBuffer) {
    audioPath = join(tmpDir, `${sessionId}_audio.mp3`)
    await writeFile(audioPath, audioBuffer)
  }

  // If audio provided, adjust slide duration so video >= audio length
  const n = inputPaths.length
  const FADE = 1
  if (audioPath) {
    const audioDur = await getAudioDuration(ffmpegPath, audioPath)
    if (audioDur > 0) {
      // Video duration formula: n * dur - (n-1) * FADE >= audioDur
      // => dur >= (audioDur + (n-1) * FADE) / n
      const minDur = Math.ceil((audioDur + (n - 1) * FADE) / n) + 1
      durationPerSlide = Math.max(durationPerSlide, minDur)
    }
  }

  const outputPath = join(tmpDir, `${sessionId}_output.mp4`)

  // Build ffmpeg args — clean slideshow + audio
  const args: string[] = []

  for (const p of inputPaths) {
    args.push('-loop', '1', '-t', String(durationPerSlide), '-framerate', '15', '-i', p)
  }

  const audioIndex = n
  if (audioPath) {
    args.push('-i', audioPath)
  }

  if (n === 1) {
    args.push(
      '-vf', 'scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:black,setsar=1',
      '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-crf', '28',
    )
    if (audioPath) {
      args.push('-map', '0:v', '-map', `${audioIndex}:a`, '-c:a', 'aac')
    }
    args.push('-movflags', '+faststart', '-t', String(durationPerSlide), outputPath)
  } else {
    const filters: string[] = []

    for (let i = 0; i < n; i++) {
      filters.push(`[${i}]scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:black,setsar=1[s${i}]`)
    }

    for (let i = 0; i < n - 1; i++) {
      const inputA = i === 0 ? '[s0]' : `[f${i - 1}]`
      const inputB = `[s${i + 1}]`
      const offset = durationPerSlide * (i + 1) - FADE * (i + 1)
      const output = i < n - 2 ? `[f${i}]` : '[out]'
      filters.push(`${inputA}${inputB}xfade=transition=fade:duration=${FADE}:offset=${offset}${output}`)
    }

    args.push('-filter_complex', filters.join(';'))
    args.push('-map', '[out]')
    if (audioPath) {
      args.push('-map', `${audioIndex}:a`, '-c:a', 'aac')
    }
    args.push('-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-crf', '28')
    args.push('-movflags', '+faststart', outputPath)
  }

  try {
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
