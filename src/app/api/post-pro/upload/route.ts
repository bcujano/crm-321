import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'

// Convert Google Drive URL to direct download URL
function driveToDownloadUrl(url: string): string {
  // https://drive.google.com/file/d/FILE_ID/view → https://drive.google.com/uc?export=download&id=FILE_ID
  const match = url.match(/drive\.google\.com\/file\/d\/([^/]+)/)
  if (match) return `https://drive.google.com/uc?export=download&id=${match[1]}`
  // https://lh3.googleusercontent.com/d/FILE_ID → extract FILE_ID
  const match2 = url.match(/lh3\.googleusercontent\.com\/d\/([^?/]+)/)
  if (match2) return `https://drive.google.com/uc?export=download&id=${match2[1]}`
  // https://drive.google.com/open?id=FILE_ID
  const match3 = url.match(/drive\.google\.com\/open\?id=([^&]+)/)
  if (match3) return `https://drive.google.com/uc?export=download&id=${match3[1]}`
  return url
}

// Upload a video from URL to Supabase Storage and return public URL
export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const body = await request.json()
    const { url, filename } = body

    if (!url) {
      return NextResponse.json({ error: 'URL requerida' }, { status: 400 })
    }

    const db = await clienteDe(auth)

    // Download the file from the source URL
    const downloadUrl = driveToDownloadUrl(url)
    console.log(`[Upload] Downloading from: ${downloadUrl}`)

    const response = await fetch(downloadUrl, {
      redirect: 'follow',
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; CRM321/1.0)',
      },
    })

    if (!response.ok) {
      throw new Error(`Failed to download: ${response.status} ${response.statusText}`)
    }

    const contentType = response.headers.get('content-type') || 'video/mp4'
    const buffer = Buffer.from(await response.arrayBuffer())

    console.log(`[Upload] Downloaded ${buffer.length} bytes, type: ${contentType}`)

    if (buffer.length < 1000) {
      // Probably an HTML error page, not the actual file
      throw new Error('Downloaded file too small — Google Drive may require confirmation for large files. Try making the file publicly accessible.')
    }

    // Generate unique filename
    const ext = contentType.includes('video') ? 'mp4' : contentType.includes('png') ? 'png' : 'jpg'
    const storagePath = `temp/${Date.now()}-${filename || 'media'}.${ext}`

    // Upload to Supabase Storage
    const { error: uploadError } = await db.storage
      .from('post-pro-temp')
      .upload(storagePath, buffer, {
        contentType,
        upsert: true,
      })

    if (uploadError) {
      throw new Error(`Storage upload failed: ${uploadError.message}`)
    }

    // Get public URL
    const { data: publicUrlData } = db.storage
      .from('post-pro-temp')
      .getPublicUrl(storagePath)

    console.log(`[Upload] Uploaded to: ${publicUrlData.publicUrl}`)

    return NextResponse.json({
      success: true,
      publicUrl: publicUrlData.publicUrl,
      storagePath, // save this to delete later
      size: buffer.length,
      contentType,
    })

  } catch (error: any) {
    console.error('[Upload] Error:', error.message)
    return NextResponse.json({ error: error.message || 'Error uploading' }, { status: 500 })
  }
}

// Delete a temporary file from storage
export async function DELETE(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const { searchParams } = new URL(request.url)
    const path = searchParams.get('path')
    if (!path) return NextResponse.json({ error: 'path requerido' }, { status: 400 })

    const db = await clienteDe(auth)
    await db.storage.from('post-pro-temp').remove([path])

    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
