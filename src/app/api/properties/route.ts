import { NextRequest, NextResponse } from 'next/server'
import { getProperties, createProperty, getProjects, createProject } from '@/lib/leads-service'
import { verifyAuth } from '@/lib/auth-helpers'

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type')

    if (type === 'projects') {
      const projects = await getProjects()
      return NextResponse.json({ success: true, projects })
    }

    const properties = await getProperties()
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
      const project = await createProject(data)
      return NextResponse.json({ success: true, project }, { status: 201 })
    }

    const property = await createProperty(data)
    return NextResponse.json({ success: true, property }, { status: 201 })
  } catch (error) {
    console.error('Error creating:', error)
    return NextResponse.json({ error: 'Error creating record' }, { status: 400 })
  }
}
