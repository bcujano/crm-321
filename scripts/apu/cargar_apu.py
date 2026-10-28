"""Descarga los PDF de scripts/apu/fuentes.json, extrae los APU (extraer_apu.py) y carga en `apu_referencias` (SQL 073)
solo los que cuadran. Sin IA. Lotes de 200 con pausa (Disk IO de Supabase). Repetible: borra antes lo de cada fuente.

Uso:
  python scripts/apu/cargar_apu.py
      Carga los APU ya verificados que vienen en el repo (apus-verificados.json.gz). No necesita nada más que Python:
      las llaves las lee de .env.local (NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY).
  python3 -I scripts/apu/cargar_apu.py --solo-extraer <carpeta>
      Vuelve a descargar los PDF y a extraer (necesita pdftotext). Deja apus.json e informe.json en <carpeta>;
      para actualizar el repo, se comprime ese apus.json como apus-verificados.json.gz.
"""
import gzip, json, os, sys, time, urllib.parse, urllib.request
sys.dont_write_bytecode = True   # no dejar __pycache__ en el repo
from pathlib import Path

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))


def descargar(fuentes, carpeta):
    carpeta.mkdir(parents=True, exist_ok=True)
    for f in fuentes:
        destino = carpeta / f['archivo']
        if destino.exists() and destino.stat().st_size > 0:
            continue
        req = urllib.request.Request(f['url'], headers={'User-Agent': 'Mozilla/5.0 (CRM 321; lectura de APU publicados)'})
        destino.write_bytes(urllib.request.urlopen(req, timeout=180).read())
        time.sleep(1)


def fila(a, f):
    return {
        'fuente_entidad': f['entidad'], 'fuente_proyecto': f.get('proyecto'), 'fuente_url': f['url'],
        'fuente_fecha': f.get('fecha'), 'fuente_pagina': a['pagina'], 'codigo_fuente': a['codigo_fuente'],
        'descripcion': a['descripcion'], 'unidad': a['unidad'], 'rendimiento': a.get('rendimiento'),
        'grupos': a['grupos'], 'subtotales': a['subtotales'], 'costo_directo': a['costo_directo'],
        'indirectos': a['indirectos'], 'precio_unitario_fuente': a['precio_unitario'],
    }


def llaves():
    """Variables de entorno o, si no están, las de .env.local de la raíz del repo."""
    v = {k: os.environ.get(k) for k in ('NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY')}
    env = AQUI.parent.parent / '.env.local'
    if not all(v.values()) and env.exists():
        for linea in env.read_text(encoding='utf-8').splitlines():
            if '=' in linea and not linea.lstrip().startswith('#'):
                k, x = linea.split('=', 1)
                if k.strip() in v and not v[k.strip()]:
                    v[k.strip()] = x.strip().strip('"').strip("'")
    if not all(v.values()):
        sys.exit('Faltan NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY (en .env.local o como variables de entorno).')
    return v['NEXT_PUBLIC_SUPABASE_URL'].rstrip('/'), v['SUPABASE_SERVICE_ROLE_KEY']


def extraer(carpeta, fuentes):
    from extraer_apu import procesar
    descargar(fuentes, carpeta)
    filas, informe, rechazados = [], [], []
    for f in fuentes:
        dec, apus = procesar(carpeta / f['archivo'], f)
        ok = [a for a in apus if a['valido']]
        filas += [fila(a, f) for a in ok]
        rechazados += [{'url': f['url'], 'pagina': a['pagina'], 'descripcion': a['descripcion'], 'motivos': a['errores']} for a in apus if not a['valido']]
        informe.append({'entidad': f['entidad'], 'archivo': f['archivo'], 'apus': len(apus), 'cuadran': len(ok)})
    (carpeta / 'apus.json').write_text(json.dumps(filas, ensure_ascii=False))
    (carpeta / 'informe.json').write_text(json.dumps({'fuentes': informe, 'rechazados': rechazados}, ensure_ascii=False, indent=1))
    print(json.dumps({'apus_que_cuadran': len(filas), 'rechazados': len(rechazados)}, ensure_ascii=False))


def main():
    fuentes = json.loads((AQUI / 'fuentes.json').read_text(encoding='utf-8'))
    if '--solo-extraer' in sys.argv:
        extraer(Path([x for x in sys.argv[1:] if not x.startswith('--')][0]), fuentes)
        return
    with gzip.open(AQUI / 'apus-verificados.json.gz', 'rt', encoding='utf-8') as f:
        filas = json.load(f)
    print(f'{len(filas)} APU verificados para cargar.')
    base, clave = llaves()
    h = {'apikey': clave, 'Authorization': f'Bearer {clave}', 'Content-Type': 'application/json', 'Prefer': 'return=minimal'}

    def pedir(metodo, ruta, cuerpo=None):
        req = urllib.request.Request(f'{base}/rest/v1/{ruta}', method=metodo, headers=h,
                                     data=json.dumps(cuerpo, ensure_ascii=False).encode() if cuerpo is not None else None)
        return urllib.request.urlopen(req, timeout=120).status

    for f in fuentes:
        pedir('DELETE', f"apu_referencias?fuente_url=eq.{urllib.parse.quote(f['url'], safe='')}")
        time.sleep(0.5)
    for i in range(0, len(filas), 200):
        pedir('POST', 'apu_referencias', filas[i:i + 200])
        time.sleep(1.5)
        print(f'  {min(i + 200, len(filas))} de {len(filas)}')
    print('Listo: cargados', len(filas), 'APU en apu_referencias.')


if __name__ == '__main__':
    main()
