// Estado en Meta de las plantillas de tipos de lead nuevos (turismo / aporte / venta). Solo lee.
const waba = process.env.INMO_WA_WABA_ID, token = process.env.INMO_WA_TOKEN || process.env.META_PAGE_ACCESS_TOKEN
const r = await (await fetch(`https://graph.facebook.com/v22.0/${waba}/message_templates?fields=name,status,rejected_reason,category&limit=200&access_token=${token}`)).json()
for (const t of (r.data || []).filter((x: { name: string }) => /crm321_(turismo|aporte|venta)_/.test(x.name))) console.log(t.status.padEnd(10), t.category.padEnd(10), t.name, t.rejected_reason && t.rejected_reason !== 'NONE' ? t.rejected_reason : '')
