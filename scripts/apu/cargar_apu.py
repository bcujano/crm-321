"""Descarga los PDF de scripts/apu/fuentes.json, extrae los APU (extraer_apu.py) y carga en `apu_referencias` (SQL 073)
solo los que cuadran. Sin IA. Lotes de 200 con pausa (Disk IO de Supabase). Repetible: borra antes lo de cada fuente.

Uso:
  python3 -I scripts/apu/cargar_apu.py --solo-extraer <carpeta>   # descarga y extrae; deja apus.json e informe.json
  NEXT_PUBLIC_SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… python3 -I scripts/apu/cargar_apu.py <carpeta>
"""
import json, os, sys, time, urllib.parse, urllib.request
sys.dont_write_bytecode = True   # no dejar __pycache__ en el repo
from pathlib import Path

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))
from extraer_apu import procesar  # noqa: E402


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


def main():
    solo = '--solo-extraer' in sys.argv
    carpeta = Path([x for x in sys.argv[1:] if not x.startswith('--')][0])
    fuentes = json.loads((AQUI / 'fuentes.json').read_text())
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
    if solo:
        return

    base, clave = os.environ['NEXT_PUBLIC_SUPABASE_URL'], os.environ['SUPABASE_SERVICE_ROLE_KEY']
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
    print('cargados', len(filas))


if __name__ == '__main__':
    main()
