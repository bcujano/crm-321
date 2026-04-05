import { execFile } from 'child_process'
import { writeFile, readFile, unlink } from 'fs/promises'
import { join } from 'path'
import { promisify } from 'util'

const execFileAsync = promisify(execFile)

export type SlideScript = {
  overlay: string   // kept for API compatibility (text is now pre-rendered in browser)
  narration: string // texto para voiceover
}

/**
 * Get audio duration in seconds using ffprobe.
 */
async function getAudioDuration(ffmpegPath: string, audioPath: string): Promise<number> {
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
 * Images should already contain text overlays (rendered in browser).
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

  // Write images to /tmp (text already baked in from browser)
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

  // Adjust slide duration so video >= audio length
  const n = inputPaths.length
  const FADE = 1
  if (audioPath) {
    const audioDur = await getAudioDuration(ffmpegPath, audioPath)
    if (audioDur > 0) {
      const minDur = Math.ceil((audioDur + (n - 1) * FADE) / n) + 1
      durationPerSlide = Math.max(durationPerSlide, minDur)
    }
  }

  const outputPath = join(tmpDir, `${sessionId}_output.mp4`)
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
