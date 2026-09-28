"""Carga los datos del SQL 042 desde la revista CAMICON (archivo Excel), tal cual. Sin IA.

  1. camicon_insumos: hojas INSUMOS Y MATERIALES y MAQUINARIA, con el nombre del proveedor.
  2. presupuesto_referencial: hoja PRESUPUESTO (vivienda tipo de 128 m², rubros y cantidades).

Escribe en lotes de 500 con pausa (Disk IO de Supabase). Borra antes lo del mismo período para poder
repetirlo sin duplicar. Uso: python scripts/cargar_042.py "<ruta a CAMICON OCT-DIC 2025.xlsx>" "OCT-DIC 2025"
"""
import json, os, sys, time, urllib.request
import openpyxl

BASE, CLAVE = os.environ['NEXT_PUBLIC_SUPABASE_URL'], os.environ['SUPABASE_SERVICE_ROLE_KEY']
H = {'apikey': CLAVE, 'Authorization': f'Bearer {CLAVE}', 'Content-Type': 'application/json', 'Prefer': 'return=minimal'}


def pedir(metodo, ruta, cuerpo=None):
    req = urllib.request.Request(f'{BASE}/rest/v1/{ruta}', method=metodo, headers=H,
                                 data=json.dumps(cuerpo, ensure_ascii=False).encode() if cuerpo is not None else None)
    return urllib.request.urlopen(req, timeout=120).status


def en_lotes(tabla, filas, tam=500):
    for i in range(0, len(filas), tam):
        pedir('POST', tabla, filas[i:i + tam])
        time.sleep(1.5)


def main(ruta, periodo):
    wb = openpyxl.load_workbook(ruta, read_only=True, data_only=True)
    fuente = f'CAMICON · revista {periodo} · archivo {os.path.basename(ruta)}'

    prov = {}
    for r in wb['PROVEDORES'].iter_rows(values_only=True):
        v = [x for x in r if x not in (None, '')]
        if len(v) >= 2 and str(v[0]).startswith('P') and len(str(v[0])) <= 4:
            prov[str(v[0])] = str(v[1]).strip()

    insumos = []
    for hoja, tipo in (('INSUMOS Y MATERIALES', 'insumo'), ('MAQUINARIA', 'maquinaria')):
        grupo = subgrupo = None
        for r in wb[hoja].iter_rows(values_only=True):
            v = [x for x in r if x not in (None, '')]
            if not v:
                continue
            if isinstance(v[0], (int, float)) and len(v) >= 4 and isinstance(v[3], (int, float)) and v[0] >= 10000:
                pc = str(v[4]).strip() if len(v) > 4 and v[4] else None
                insumos.append({'codigo': f'{tipo[0].upper()}{int(v[0])}', 'tipo': tipo, 'grupo': grupo, 'subgrupo': subgrupo,
                                'descripcion': str(v[1]).strip(), 'unidad': str(v[2]).strip(), 'costo': float(v[3]),
                                'proveedor_codigo': pc, 'proveedor': prov.get(pc or ''), 'periodo': periodo, 'fuente': fuente})
            elif len(v) == 2 and isinstance(v[0], (int, float)) and v[0] < 100:
                grupo, subgrupo = str(v[1]).strip(), None
            elif len(v) == 2:
                subgrupo = str(v[1]).strip()

    presupuesto, capitulo, area = [], None, None
    for r in wb['PRESUPUESTO'].iter_rows(values_only=True):
        v = [x for x in r if x not in (None, '')]
        if not v:
            continue
        if area is None and len(v) == 2 and all(isinstance(x, (int, float)) for x in v):
            area = float(v[0])
        elif isinstance(v[0], str) and len(v[0]) == 1 and len(v) == 3:
            capitulo = str(v[1]).strip()
        elif len(v) >= 6 and isinstance(v[3], (int, float)) and isinstance(v[4], (int, float)):
            presupuesto.append({'modelo': f'CAMICON vivienda tipo {int(area)} m²', 'area_m2': area, 'capitulo': capitulo,
                                'codigo': str(v[0]), 'descripcion': str(v[1]).strip(), 'unidad': str(v[2]).strip(),
                                'cantidad': float(v[3]), 'precio_fuente': float(v[4]), 'periodo_fuente': 'JUL-SEP 2025',
                                'fuente': f'CAMICON · presupuesto referencial, vivienda tipo acabados medios-económicos · {os.path.basename(ruta)}'})

    pedir('DELETE', f'camicon_insumos?periodo=eq.{urllib.parse.quote(periodo)}')
    en_lotes('camicon_insumos', insumos)
    pedir('DELETE', 'presupuesto_referencial?modelo=like.CAMICON*')
    en_lotes('presupuesto_referencial', presupuesto)
    print(json.dumps({'insumos': sum(1 for x in insumos if x['tipo'] == 'insumo'),
                      'maquinaria': sum(1 for x in insumos if x['tipo'] == 'maquinaria'),
                      'presupuesto_rubros': len(presupuesto), 'area_m2': area}, ensure_ascii=False))


if __name__ == '__main__':
    import urllib.parse
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else 'OCT-DIC 2025')
