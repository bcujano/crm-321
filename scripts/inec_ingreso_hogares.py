"""G3 · Ingreso mensual de los hogares de Quito, leído de los microdatos oficiales de la ENEMDU (INEC). Sin IA.

Por qué: la demanda de vivienda salía «sin dato» porque no había un ingreso de hogares con fuente. La IA había
guardado $513, que la propia fuente decía que era el ingreso LABORAL promedio de una persona, no el del hogar.

Cómo (reproducible, cualquiera puede rehacer la cuenta):
  1. Se baja la base de datos abierta de la ENEMDU del INEC (persona, CSV) del período indicado.
  2. Se toman los hogares de la ciudad de Quito (`ciudad` = 170150).
  3. Ingreso del hogar = `ingpc` (ingreso per cápita del hogar, variable oficial del INEC) × miembros del hogar.
  4. Mediana ponderada con el factor de expansión oficial `fexp`.
Se guarda en `index_series` con clave `ingreso_hogar_quito`, la URL de la base y el tamaño de la muestra.

Uso: python scripts/inec_ingreso_hogares.py [AAAA MM]   (por defecto 2025 12; la ENEMDU de pobreza sale en junio y diciembre)
Requiere NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en el entorno (.env.local).
"""
import csv, io, json, os, sys, urllib.request, zipfile

MESES = {6: 'Junio', 12: 'Diciembre'}
CIUDAD_QUITO = '170150'


def url_base(anio: int, mes: int) -> str:
    return (f'https://www.ecuadorencifras.gob.ec/documentos/web-inec/POBREZA/{anio}/{MESES[mes]}/'
            f'Bases_de_Datos_ENEMDU_{MESES[mes].lower()}_{anio}.zip')


def mediana_ponderada(pares, q=0.5):
    pares = sorted(pares)
    total = sum(w for _, w in pares)
    acum = 0.0
    for x, w in pares:
        acum += w
        if acum >= q * total:
            return x


def calcular(anio: int, mes: int):
    url = url_base(anio, mes)
    externo = zipfile.ZipFile(io.BytesIO(urllib.request.urlopen(url, timeout=180).read()))
    csv_zip = next(n for n in externo.namelist() if 'CSV' in n.upper())
    interno = zipfile.ZipFile(io.BytesIO(externo.read(csv_zip)))
    persona = next(n for n in interno.namelist() if 'persona' in n.lower() and n.lower().endswith('.csv'))
    hogares = {}
    with interno.open(persona) as f:
        for r in csv.DictReader(io.TextIOWrapper(f, encoding='utf-8-sig'), delimiter=';'):
            if r['ciudad'].strip() != CIUDAD_QUITO:
                continue
            h = hogares.setdefault(r['id_hogar'], {'n': 0, 'ingpc': None, 'fexp': float(r['fexp'].replace(',', '.'))})
            h['n'] += 1
            ip = r['ingpc'].strip().replace(',', '.')
            if ip:
                h['ingpc'] = float(ip)
    pares = [(h['ingpc'] * h['n'], h['fexp']) for h in hogares.values() if h['ingpc'] is not None and h['ingpc'] >= 0]
    return {
        'url': url, 'hogares_muestra': len(pares),
        'mediana': round(mediana_ponderada(pares), 2),
        'p25': round(mediana_ponderada(pares, 0.25), 2), 'p75': round(mediana_ponderada(pares, 0.75), 2),
        'media': round(sum(x * w for x, w in pares) / sum(w for _, w in pares), 2),
    }


def guardar(anio: int, mes: int, r: dict):
    base, clave = os.environ['NEXT_PUBLIC_SUPABASE_URL'], os.environ['SUPABASE_SERVICE_ROLE_KEY']
    fila = {
        'clave': 'ingreso_hogar_quito', 'nombre': 'Ingreso mensual del hogar en Quito (mediana)', 'unidad': 'USD',
        'periodo': f'{anio}-{mes:02d}', 'valor': r['mediana'],
        'fuente': f"INEC · ENEMDU {MESES[mes].lower()} {anio}, microdatos abiertos · mediana ponderada de ingreso per cápita × miembros, "
                  f"{r['hogares_muestra']} hogares de Quito · {r['url']}",
        'nota': f"p25 ${r['p25']:,.0f} · p75 ${r['p75']:,.0f} · promedio ${r['media']:,.0f}. Dólares corrientes.",
    }
    req = urllib.request.Request(f'{base}/rest/v1/index_series?on_conflict=clave,periodo', method='POST',
                                 data=json.dumps([fila]).encode(),
                                 headers={'apikey': clave, 'Authorization': f'Bearer {clave}', 'Content-Type': 'application/json',
                                          'Prefer': 'resolution=merge-duplicates,return=minimal'})
    return urllib.request.urlopen(req).status


if __name__ == '__main__':
    anio, mes = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (2025, 12)
    r = calcular(anio, mes)
    print(json.dumps(r, ensure_ascii=False))
    print('guardado', guardar(anio, mes, r))
