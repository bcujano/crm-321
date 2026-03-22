import { NextRequest, NextResponse } from 'next/server'
import { getLeads, createLead } from '@/lib/leads-service'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const leads = await getLeads({
      stage: searchParams.get('stage') || undefined,
      temperature: searchParams.get('temperature') || undefined,
      source: searchParams.get('source') || undefined,
      search: searchParams.get('search') || undefined,
    })
    return NextResponse.json({ success: true, leads, total: leads.length })
  } catch (error) {
    console.error('Error fetching leads:', error)
    return NextResponse.json({ error: 'Error fetching leads' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const lead = await createLead(body)
    return NextResponse.json({ success: true, lead }, { status: 201 })
  } catch (error) {
    console.error('Error creating lead:', error)
    return NextResponse.json({ error: 'Error creating lead' }, { status: 400 })
  }
}
