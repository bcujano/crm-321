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

/** Escape XML entities for SVG text */
function escXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/**
 * Render text overlay on an image using sharp + SVG composite.
 * Text is centered at ~62% height, white with black outline.
 */
async function renderTextOnImage(imageBuffer: Buffer, overlayText: string): Promise<Buffer> {
  const lines = overlayText.split('\n').map(l => l.trim()).filter(Boolean)
  if (lines.length === 0) return imageBuffer

  const W = 1080, H = 1920
  const fontSize = 64
  const lineHeight = 82
  const totalTextH = lines.length * lineHeight
  const centerY = Math.round(H * 0.62)

  // Build SVG with text lines + semi-transparent backdrop
  const textElements = lines.map((line, i) => {
    const y = centerY - totalTextH / 2 + i * lineHeight + fontSize
    return `<text x="${W / 2}" y="${y}" text-anchor="middle"
      font-family="Inter, Arial, Helvetica, sans-serif" font-size="${fontSize}" font-weight="700"
      fill="white" stroke="black" stroke-width="5" paint-order="stroke"
      letter-spacing="1">${escXml(line)}</text>`
  }).join('\n    ')

  // Backdrop rectangle behind text for readability
  const backdropY = centerY - totalTextH / 2 - 20
  const backdropH = totalTextH + 40

  const svg = `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <rect x="0" y="${backdropY}" width="${W}" height="${backdropH}" fill="black" opacity="0.35" rx="12"/>
    ${textElements}
  </svg>`

  return sharp(imageBuffer)
    .resize(W, H, { fit: 'cover', position: 'centre' })
    .composite([{ input: Buffer.from(svg), top: 0, left: 0 }])
    .jpeg({ quality: 90 })
    .toBuffer()
}

/**
 * Generate a 9:16 slideshow MP4 video from image buffers using ffmpeg.
 * Text overlays are rendered with sharp BEFORE ffmpeg (baked into images).
 * ffmpeg only handles: slideshow + xfade transitions + audio merge.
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

  const outputPath = join(tmpDir, `${sessionId}_output.mp4`)
  const FADE = 1

  // Build ffmpeg args — clean slideshow + audio, no drawtext
  const args: string[] = []

  for (const p of inputPaths) {
    args.push('-loop', '1', '-t', String(durationPerSlide), '-framerate', '15', '-i', p)
  }

  const audioIndex = inputPaths.length
  if (audioPath) {
    args.push('-i', audioPath)
  }

  if (inputPaths.length === 1) {
    args.push(
      '-vf', 'scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:black,setsar=1',
      '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-crf', '28',
    )
    if (audioPath) {
      args.push('-map', '0:v', '-map', `${audioIndex}:a`, '-c:a', 'aac', '-shortest')
    }
    args.push('-movflags', '+faststart', '-t', String(durationPerSlide), outputPath)
  } else {
    const filters: string[] = []

    // Scale each input
    for (let i = 0; i < inputPaths.length; i++) {
      filters.push(`[${i}]scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:black,setsar=1[s${i}]`)
    }

    // Xfade chain
    for (let i = 0; i < inputPaths.length - 1; i++) {
      const inputA = i === 0 ? '[s0]' : `[f${i - 1}]`
      const inputB = `[s${i + 1}]`
      const offset = durationPerSlide * (i + 1) - FADE * (i + 1)
      const output = i < inputPaths.length - 2 ? `[f${i}]` : '[out]'
      filters.push(`${inputA}${inputB}xfade=transition=fade:duration=${FADE}:offset=${offset}${output}`)
    }

    args.push('-filter_complex', filters.join(';'))
    args.push('-map', '[out]')
    if (audioPath) {
      args.push('-map', `${audioIndex}:a`, '-c:a', 'aac', '-shortest')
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
