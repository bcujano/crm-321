import { NextRequest, NextResponse } from 'next/server'
import { getProperties, getPropertyById, createProperty, updateProperty, deleteProperty, getProjects, createProject } from '@/lib/leads-service'
import { clienteDe } from '@/lib/cliente-empresa'
import { verifyAuth } from '@/lib/auth-helpers'

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type')
    const id = searchParams.get('id')

    if (type === 'projects') {
      const projects = await getProjects(await clienteDe(auth))
      return NextResponse.json({ success: true, projects })
    }

    if (id) {
      const property = await getPropertyById(id, await clienteDe(auth))
      return NextResponse.json({ success: true, property })
    }

    const properties = await getProperties(await clienteDe(auth))
    return NextResponse.json({ success: true, properties })
  } catch (error) {
    console.error('Error fetching:', error)
    return NextResponse.json({ error: 'Error fetching data' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const body = await request.json()
    const { type, data } = body

    if (type === 'project') {
      const project = await createProject(data, await clienteDe(auth))
      return NextResponse.json({ success: true, project }, { status: 201 })
    }

    const property = await createProperty(data, await clienteDe(auth))
    return NextResponse.json({ success: true, property }, { status: 201 })
  } catch (error) {
    console.error('Error creating:', error)
    return NextResponse.json({ error: 'Error creating record' }, { status: 400 })
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const body = await request.json()
    const { id, ...updates } = body
    if (!id) return NextResponse.json({ error: 'ID requerido' }, { status: 400 })

    const property = await updateProperty(id, updates, await clienteDe(auth))
    return NextResponse.json({ success: true, property })
  } catch (error: any) {
    console.error('Error updating property:', error)
    return NextResponse.json({ error: error.message || 'Error updating property' }, { status: 400 })
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'ID requerido' }, { status: 400 })

    await deleteProperty(id, await clienteDe(auth))
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting property:', error)
    return NextResponse.json({ error: 'Error deleting property' }, { status: 400 })
  }
}
