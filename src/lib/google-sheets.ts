import { google } from 'googleapis'

const SCOPES = ['https://www.googleapis.com/auth/spreadsheets']

/**
 * Reusa la misma service account que google-calendar.ts.
 * El service account debe tener acceso EDITOR al sheet objetivo
 * (compartir manualmente el sheet con GOOGLE_SERVICE_ACCOUNT_EMAIL).
 */
function getAuth() {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL
  let key = process.env.GOOGLE_PRIVATE_KEY || ''

  if (!email || !key) {
    throw new Error('Google Sheets no configurado. Faltan GOOGLE_SERVICE_ACCOUNT_EMAIL o GOOGLE_PRIVATE_KEY.')
  }

  key = key.trim()
  if ((key.startsWith('"') && key.endsWith('"')) || (key.startsWith("'") && key.endsWith("'"))) {
    key = key.slice(1, -1)
  }
  key = key.replace(/\\n/g, '\n')
  if (!key.includes('-----BEGIN')) {
    try {
      const decoded = Buffer.from(key, 'base64').toString('utf-8')
      if (decoded.includes('-----BEGIN')) key = decoded
    } catch { /* keep */ }
  }

  return new google.auth.JWT({ email, key, scopes: SCOPES })
}

const SHEET_ID = '1h45r7uuZ08DwrPOTOc-unT2PVCNljJ_IR15BAn2hf9A' // DATA 321 INMO
const SHEET_TAB = 'Seguimientos Enviados'

export interface FollowUpSheetRow {
  fecha_hora: string  // 'yyyy/MM/dd HH:mm:ss' Ecuador
  telefono: string
  lead: string
  tipo: string        // 'manual' | 'secuencia (paso N)'
  mensaje: string
  estado: string      // 'Enviado' | 'Fallido'
}

/**
 * Append a row to the "Seguimientos Enviados" tab in DATA 321 INMO.
 * Best-effort: si falla, log error pero no rompe el flow.
 */
export async function appendFollowUpLog(row: FollowUpSheetRow): Promise<{ success: boolean; error?: string }> {
  try {
    const auth = getAuth()
    const sheets = google.sheets({ version: 'v4', auth })

    await sheets.spreadsheets.values.append({
      spreadsheetId: SHEET_ID,
      range: `${SHEET_TAB}!A:F`,
      valueInputOption: 'USER_ENTERED',
      insertDataOption: 'INSERT_ROWS',
      requestBody: {
        values: [[
          row.fecha_hora,
          row.telefono,
          row.lead,
          row.tipo,
          row.mensaje,
          row.estado,
        ]],
      },
    })

    return { success: true }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error('[Google Sheets] appendFollowUpLog error:', msg)
    return { success: false, error: msg }
  }
}
