import { NextResponse } from 'next/server'
import { getDashboardMetrics } from '@/lib/leads-service'

export async function GET() {
  try {
    const metrics = await getDashboardMetrics()
    return NextResponse.json({ success: true, metrics })
  } catch (error) {
    console.error('Error fetching dashboard metrics:', error)
    return NextResponse.json({ error: 'Error fetching metrics' }, { status: 500 })
  }
}
