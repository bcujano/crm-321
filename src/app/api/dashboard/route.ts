import { NextRequest, NextResponse } from 'next/server'
import { getDashboardMetrics } from '@/lib/leads-service'
import { clienteDe } from '@/lib/cliente-empresa'
import { verifyAuth } from '@/lib/auth-helpers'

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const metrics = await getDashboardMetrics(auth.isAdmin ? undefined : auth.agent.id, await clienteDe(auth))
    return NextResponse.json({ success: true, metrics })
  } catch (error) {
    console.error('Error fetching dashboard metrics:', error)
    return NextResponse.json({ error: 'Error fetching metrics' }, { status: 500 })
  }
}
