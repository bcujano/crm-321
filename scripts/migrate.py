"""
Migración de DATA 321 INMO.xlsx → Supabase
Migra CRM de LEADS (117) + KAIYOWAI (79) = 196 leads
"""
import sys, io, os, json, re
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

import openpyxl
import requests

EXCEL_PATH = r'C:\Users\Byron David\Downloads\DATA 321 INMO.xlsx'
SUPABASE_URL = 'https://ouvbfijqyzhqnbsddbxr.supabase.co'
SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91dmJmaWpxeXpocW5ic2RkYnhyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3NDE1MzI2OCwiZXhwIjoyMDg5NzI5MjY4fQ.mYBJJss-4zWD3ZXMwo0Dk4Pti0u-lrPZ_2ajG8119So'

STAGE_MAP = {
    'FRIO': ('contactado', 'frio'),
    'TIBIO': ('calificado', 'tibio'),
    'CALIENTE': ('cotizado', 'caliente'),
    'COTIZADO': ('cotizado', 'tibio'),
    'NUEVO': ('nuevo', 'frio'),
}

SOURCE_MAP = {
    'FACEBOOK': 'facebook',
    'LETRERO': 'letrero',
    'PLUSVALIA': 'plusvalia',
    'WHATSAPP': 'whatsapp',
    'INSTAGRAM': 'instagram',
    'ANUNCIO': 'facebook',
    'PROPPIT': 'portal_inmobiliario',
    'N/A': 'otro',
}

def detect_service(text):
    lower = (text or '').lower()
    if 'container' in lower or 'kaiyowai' in lower or 'cargotectura' in lower:
        return 'cargotectura'
    if 'remodelaci' in lower or 'showroom' in lower:
        return 'remodelacion'
    if 'inspecci' in lower:
        return 'inspeccion'
    if 'aval' in lower:
        return 'avaluo'
    if 'dise' in lower:
        return 'diseno_arquitectonico'
    if 'arriendo' in lower or 'alquiler' in lower or 'renta' in lower or 'airbnb' in lower:
        return 'corretaje_arriendo'
    if any(w in lower for w in ['venta', 'casa', 'depart', 'prados', 'oficina', 'terreno', 'lote']):
        return 'corretaje_venta'
    if 'construc' in lower:
        return 'construccion_convencional'
    return 'otro'

def clean_phone(phone):
    if not phone:
        return None
    p = re.sub(r'[^\d]', '', str(phone).split('.')[0])
    if p.startswith('593'):
        p = '0' + p[3:]
    return p if len(p) >= 9 else None

def parse_budget(val):
    if not val:
        return None
    try:
        n = float(str(val).replace(',', '').replace('$', '').strip())
        return n if n > 0 else None
    except:
        return None

def insert_leads(leads):
    url = f'{SUPABASE_URL}/rest/v1/leads'
    headers = {
        'apikey': SUPABASE_KEY,
        'Authorization': f'Bearer {SUPABASE_KEY}',
        'Content-Type': 'application/json',
        'Prefer': 'return=representation',
    }

    success = 0
    errors = 0
    dupes = 0
    seen_phones = set()

    for lead in leads:
        phone = lead.get('telefono')
        if phone and phone in seen_phones:
            dupes += 1
            continue
        if phone:
            seen_phones.add(phone)

        try:
            r = requests.post(url, headers=headers, json=lead, timeout=10)
            if r.status_code == 201:
                success += 1
                if success % 20 == 0:
                    print(f'  ... {success} insertados')
            else:
                errors += 1
                print(f'  ERROR [{r.status_code}]: {lead.get("nombre", "?")} - {r.text[:100]}')
        except Exception as e:
            errors += 1
            print(f'  ERROR: {lead.get("nombre", "?")} - {e}')

    return success, errors, dupes

def main():
    wb = openpyxl.load_workbook(EXCEL_PATH, data_only=True)
    all_leads = []

    # === CRM de LEADS ===
    ws = wb['CRM de LEADS']
    print(f'Leyendo CRM de LEADS...')
    for r in range(2, ws.max_row + 1):
        nombre = ws.cell(r, 2).value
        telefono = ws.cell(r, 3).value
        if not nombre and not telefono:
            continue

        estado = str(ws.cell(r, 7).value or 'FRIO').upper().strip()
        origen = str(ws.cell(r, 6).value or 'FACEBOOK').upper().strip()
        servicio = ws.cell(r, 4).value or ''
        stage_temp = STAGE_MAP.get(estado, ('nuevo', 'frio'))

        lead = {
            'nombre': str(nombre or f'Lead {clean_phone(telefono)}'),
            'telefono': clean_phone(telefono),
            'stage': stage_temp[0],
            'temperature': stage_temp[1],
            'source': SOURCE_MAP.get(origen, 'otro'),
            'service_type': detect_service(servicio),
            'servicio_detalle': str(servicio)[:200] if servicio else None,
            'presupuesto_estimado': parse_budget(ws.cell(r, 5).value),
            'agente_asignado': str(ws.cell(r, 8).value or 'Byron'),
            'notas': str(ws.cell(r, 9).value)[:500] if ws.cell(r, 9).value else None,
            'seguimientos_enviados': int(float(ws.cell(r, 11).value or 0)),
            'tags': ['crm_leads'],
        }
        all_leads.append(lead)

    print(f'  {len(all_leads)} leads leídos de CRM de LEADS')

    # === KAIYOWAI ===
    ws2 = wb['KAIYOWAI']
    print(f'Leyendo KAIYOWAI...')
    kai_count = 0
    for r in range(2, ws2.max_row + 1):
        nombre = ws2.cell(r, 1).value
        numero = ws2.cell(r, 2).value
        if not nombre and not numero:
            continue

        estado = str(ws2.cell(r, 5).value or 'FRIO').upper().strip()
        origen = str(ws2.cell(r, 6).value or 'FACEBOOK').upper().strip()
        stage_temp = STAGE_MAP.get(estado, ('nuevo', 'frio'))

        lead = {
            'nombre': str(nombre or f'Lead {clean_phone(numero)}'),
            'telefono': clean_phone(numero),
            'stage': stage_temp[0],
            'temperature': stage_temp[1],
            'source': SOURCE_MAP.get(origen, 'otro'),
            'service_type': 'cargotectura',
            'servicio_detalle': str(ws2.cell(r, 3).value or 'Kaiyowai Container'),
            'presupuesto_estimado': parse_budget(ws2.cell(r, 4).value),
            'agente_asignado': 'Byron',
            'notas': str(ws2.cell(r, 7).value)[:500] if ws2.cell(r, 7).value else None,
            'seguimientos_enviados': 0,
            'tags': ['kaiyowai'],
        }
        all_leads.append(lead)
        kai_count += 1

    print(f'  {kai_count} leads leídos de KAIYOWAI')
    print(f'\nTotal: {len(all_leads)} leads')
    print(f'Insertando en Supabase...\n')

    success, errors, dupes = insert_leads(all_leads)

    print(f'\n=== RESULTADO ===')
    print(f'Insertados: {success}')
    print(f'Duplicados (mismo tel): {dupes}')
    print(f'Errores: {errors}')
    print(f'Total procesados: {success + errors + dupes}')

if __name__ == '__main__':
    main()
