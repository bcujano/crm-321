import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'

const CHATWOOT_URL = process.env.CHATWOOT_URL || ''
const CHATWOOT_TOKEN = process.env.CHATWOOT_API_TOKEN || ''
const CHATWOOT_ACCOUNT = process.env.CHATWOOT_ACCOUNT_ID || '1'

async function chatwootFetch(path: string, options?: RequestInit) {
  const res = await fetch(`${CHATWOOT_URL}/api/v1/accounts/${CHATWOOT_ACCOUNT}${path}`, {
    ...options,
    headers: {
      'api_access_token': CHATWOOT_TOKEN,
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  })
  if (!res.ok) throw new Error(`Chatwoot API error: ${res.status}`)
  return res.json()
}

// GET: Search contact by phone, return conversations
export async function GET(request: NextRequest) {
  if (!(await verifyAuth(request))) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const phone = request.nextUrl.searchParams.get('phone')
  if (!phone) return NextResponse.json({ error: 'phone required' }, { status: 400 })

  try {
    // Search contacts by phone
    const searchResult = await chatwootFetch(`/search?q=${encodeURIComponent(phone)}&include_contacts=true`)

    let contactId: number | null = null
    let conversations: any[] = []

    // Check in contacts from search results
    if (searchResult.contacts && searchResult.contacts.length > 0) {
      contactId = searchResult.contacts[0].id
    }

    if (!contactId) {
      // Try searching contacts directly
      const contactSearch = await chatwootFetch(`/contacts/search?q=${encodeURIComponent(phone)}`)
      if (contactSearch.payload && contactSearch.payload.length > 0) {
        contactId = contactSearch.payload[0].id
      }
    }

    if (!contactId) {
      return NextResponse.json({
        found: false,
        chatwoot_url: `${CHATWOOT_URL}/app/accounts/${CHATWOOT_ACCOUNT}/contacts`,
        message: 'Contacto no encontrado en Chatwoot',
      })
    }

    // Get conversations for this contact
    const contactConversations = await chatwootFetch(`/contacts/${contactId}/conversations`)
    conversations = contactConversations.payload || []

    const latestConversation = conversations.length > 0 ? conversations[0] : null

    return NextResponse.json({
      found: true,
      contact_id: contactId,
      conversation_id: latestConversation?.id,
      conversation_url: latestConversation
        ? `${CHATWOOT_URL}/app/accounts/${CHATWOOT_ACCOUNT}/conversations/${latestConversation.id}`
        : `${CHATWOOT_URL}/app/accounts/${CHATWOOT_ACCOUNT}/contacts/${contactId}`,
      conversations: conversations.map((c: any) => ({
        id: c.id,
        status: c.status,
        inbox: c.inbox_id,
        last_activity: c.last_activity_at,
        messages_count: c.messages?.length || 0,
      })),
      chatwoot_url: CHATWOOT_URL,
      account_id: CHATWOOT_ACCOUNT,
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// POST: Send message via Chatwoot
export async function POST(request: NextRequest) {
  if (!(await verifyAuth(request))) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  try {
    const { conversation_id, message } = await request.json()
    if (!conversation_id || !message) {
      return NextResponse.json({ error: 'conversation_id and message required' }, { status: 400 })
    }

    const result = await chatwootFetch(`/conversations/${conversation_id}/messages`, {
      method: 'POST',
      body: JSON.stringify({
        content: message,
        message_type: 'outgoing',
        private: false,
      }),
    })

    return NextResponse.json({ success: true, message_id: result.id })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
