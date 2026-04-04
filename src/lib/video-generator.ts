import { execFile } from 'child_process'
import { writeFile, readFile, unlink } from 'fs/promises'
import { join } from 'path'
import { promisify } from 'util'

const execFileAsync = promisify(execFile)

/**
 * Generate a 9:16 slideshow MP4 video from image buffers using ffmpeg.
 * Each image is displayed for `durationPerSlide` seconds with 1s fade transitions.
 * Output: 1080x1920 H.264 MP4, ready for Meta Ads Reels placement.
 */
export async function generateSlideshowVideo(
  imageBuffers: Buffer[],
  durationPerSlide: number = 5
): Promise<Buffer> {
  // Get ffmpeg path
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

  const outputPath = join(tmpDir, `${sessionId}_output.mp4`)
  const FADE = 1 // 1 second fade transition

  // Build ffmpeg arguments
  const args: string[] = []

  // Input: each image as a looped input with duration
  for (const p of inputPaths) {
    args.push('-loop', '1', '-t', String(durationPerSlide), '-framerate', '25', '-i', p)
  }

  // Build filter: scale each input to 1080x1920, then xfade between them
  if (inputPaths.length === 1) {
    // Single image: just scale and output as video
    args.push(
      '-vf', 'scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:black,setsar=1',
      '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p',
      '-movflags', '+faststart', '-t', String(durationPerSlide),
      outputPath
    )
  } else {
    // Multiple images: scale each, then xfade chain
    const filters: string[] = []

    // Scale each input to 1080x1920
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

    args.push(
      '-filter_complex', filters.join(';'),
      '-map', '[out]',
      '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p',
      '-movflags', '+faststart',
      outputPath
    )
  }

  try {
    await execFileAsync(ffmpegPath, args, { timeout: 50000 })
    const videoBuffer = await readFile(outputPath)
    return videoBuffer
  } finally {
    // Cleanup temp files
    for (const p of inputPaths) await unlink(p).catch(() => {})
    await unlink(outputPath).catch(() => {})
  }
}
