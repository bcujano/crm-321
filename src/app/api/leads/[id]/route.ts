import { NextRequest, NextResponse } from 'next/server'
import { getLeadById, updateLead, getActivities, createActivity, deleteLead } from '@/lib/leads-service'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const [lead, activities] = await Promise.all([
      getLeadById(id),
      getActivities(id),
    ])
    return NextResponse.json({ success: true, lead, activities })
  } catch (error) {
    console.error('Error fetching lead:', error)
    return NextResponse.json({ error: 'Lead not found' }, { status: 404 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const lead = await updateLead(id, body)
    return NextResponse.json({ success: true, lead })
  } catch (error) {
    console.error('Error updating lead:', error)
    return NextResponse.json({ error: 'Error updating lead' }, { status: 400 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    await deleteLead(id)
    return NextResponse.json({ success: true, message: 'Lead eliminado' })
  } catch (error) {
    console.error('Error deleting lead:', error)
    return NextResponse.json({ error: 'Error deleting lead' }, { status: 400 })
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const activity = await createActivity({
      lead_id: id,
      type: body.type,
      description: body.description,
      metadata: body.metadata,
    })
    return NextResponse.json({ success: true, activity }, { status: 201 })
  } catch (error) {
    console.error('Error creating activity:', error)
    return NextResponse.json({ error: 'Error creating activity' }, { status: 400 })
  }
}
