"""Extrae APU (análisis de precios unitarios) de PDF públicos de entidades del Estado ecuatoriano. Sin IA.

Lee el texto con `pdftotext -layout` y reconoce dos familias de formato:
  · Compras Públicas (SERCOP): EQUIPO / MANO DE OBRA / MATERIALES / TRANSPORTE con SUBTOTAL o PARCIAL (Daule, Quinindé,
    Ministerio de Salud, EPMAPA Tulcán…).
  · InterPro: «Equipo y herramienta / Materiales / Transporte / Mano de Obra» con «Subtotal de …» (Cuenca, Geoenergía…).

Regla de certeza: un APU solo se acepta si sus propios números cuadran:
  1. cada línea: cantidad × tarifa (× rendimiento) = costo, dentro del redondeo con que se publicó;
  2. la suma de las líneas de cada grupo = su subtotal publicado;
  3. la suma de los subtotales = el costo directo publicado.
Lo que no cuadra se rechaza con el motivo y queda en el informe; nada se corrige ni se completa a mano.

Uso:  python3 -I scripts/apu/extraer_apu.py <fuentes.json> <carpeta_pdf> <salida.json>
  fuentes.json: [{"archivo": "...pdf", "url": "...", "entidad": "...", "fecha": "2025-08", "decimal": "," | "." (opcional)}]
"""
import json, re, subprocess, sys, unicodedata
from pathlib import Path

GRUPOS = ('equipo', 'mano_obra', 'materiales', 'transporte')


def sin_tildes(s):
    return ''.join(c for c in unicodedata.normalize('NFD', s) if unicodedata.category(c) != 'Mn').upper()


def detectar_decimal(texto):
    coma = len(re.findall(r'\b\d+,\d{3,5}\b(?![.,]\d)', texto)) - len(re.findall(r'\b\d{1,3}(?:,\d{3})+\.\d+\b', texto))
    punto = len(re.findall(r'\b\d+\.\d{3,5}\b(?![.,]\d)', texto)) - len(re.findall(r'\b\d{1,3}(?:\.\d{3})+,\d+\b', texto))
    return ',' if coma > punto else '.'


def numero(celda, dec):
    c = celda.strip().replace('$', '').replace(' ', '')
    if c in ('-', ''):
        return None
    patron = r'^-?\d{1,3}(?:\.\d{3})*(?:,\d+)?$|^-?\d+(?:,\d+)?$' if dec == ',' else r'^-?\d{1,3}(?:,\d{3})*(?:\.\d+)?$|^-?\d+(?:\.\d+)?$'
    if not re.match(patron, c):
        return None
    if dec == ',':
        c = c.replace('.', '').replace(',', '.')
    else:
        c = c.replace(',', '')
    return float(c)


def decimales(celda, dec):
    """Decimales que el número garantiza. Los ceros a la derecha no cuentan: Excel muestra «0,21070» para un
    valor redondeado a 0,2107, así que la precisión real de ese número es de 4 decimales, no de 5."""
    c = celda.strip().replace('%', '')
    return len(c.split(dec)[1].rstrip('0')) if dec in c else 0


def tolerancia(k, n=1):
    return max(0.6 * 10 ** -k, 1e-9) * n


RE_GRUPO = [
    ('equipo', re.compile(r'^(M\.-\s*)?(EQUIPOS?\b|EQUIPO Y HERRAMIENTA)')),
    ('mano_obra', re.compile(r'^(N\.-\s*)?MANO DE OBRA')),
    ('materiales', re.compile(r'^(O\.-\s*)?MATERIALES?\b')),
    ('transporte', re.compile(r'^(P\.-\s*)?TRANSPORTE\b')),
]
RE_SUBTOTAL = re.compile(r'(SUBTOTAL\s*([MNOP])\b|PARCIAL\s*\(([MNOP])\)|SUBTOTAL DE (EQUIPO|MATERIALES|TRANSPORTE|MANO DE OBRA))')
LETRA = {'M': 'equipo', 'N': 'mano_obra', 'O': 'materiales', 'P': 'transporte',
         'EQUIPO': 'equipo', 'MATERIALES': 'materiales', 'TRANSPORTE': 'transporte', 'MANO DE OBRA': 'mano_obra'}
RE_TOTAL_CD = re.compile(r'TOTAL COSTOS? DIRECTOS?|COSTO DIRECTO TOTAL')
RE_INDIRECTOS = re.compile(r'INDIRECTOS|UTILIDAD')
RE_PRECIO = re.compile(r'COSTO TOTAL DEL RUBRO|VALOR UNITARIO|VALOR OFERTADO|PRECIO UNITARIO TOTAL')
RE_CABECERA = re.compile(r'DESCRIPCION|C\s*=\s*AX\s*B|D\s*=\s*CX\s*R|PESO RELATIVO|^\s*(A|B|C|R)\s*$|ELEMENTO|\(%\)|^CODIGO\s+DESCRIPCION')


def celdas(linea):
    return [c for c in re.split(r'\s{2,}', linea.strip()) if c]


def numeros_de(cs, dec):
    """Números de la fila hasta el primer porcentaje (lo que sigue es peso relativo, CPC y VAE)."""
    out = []
    for c in cs:
        if '%' in c:
            break
        v = numero(c, dec)
        if v is not None:
            out.append((v, c))
        elif out:
            break   # texto después de números: se corta (p. ej. «ND», códigos)
    return out


def leer_fila(linea, dec, grupo):
    cs = celdas(linea)
    if not cs:
        return None
    codigo = None
    if re.match(r'^\d{5,7}$', cs[0]) and len(cs) > 1 and (numero(cs[1], dec) is None or dec in cs[1]):
        codigo, cs = cs[0], cs[1:]
    texto, resto = [], []
    for i, c in enumerate(cs):
        if numero(c, dec) is not None or c in ('-',):
            resto = cs[i:]
            break
        texto.append(c)
    nums = numeros_de(resto, dec)
    if not nums:
        return None
    desc = texto[0] if texto else ''
    extra = texto[1:]
    fila = {'descripcion': desc, 'codigo_fuente': codigo, 'numeros': [v for v, _ in nums], 'textos': [c for _, c in nums], 'costo_txt': nums[-1][1]}
    if grupo in ('materiales', 'transporte') and extra:
        fila['unidad'] = extra[-1]
    elif grupo in ('equipo', 'mano_obra') and extra:
        fila['categoria'] = ' '.join(extra)   # p. ej. «EO D2»
        if grupo != 'mano_obra':
            fila['unidad'] = extra[-1]
    return fila


def media_unidad(txt, dec):
    return 0.5 * 10 ** -decimales(txt, dec)


def tol_producto(vals, txts, dec, resultado_txt):
    """Error máximo de un producto cuando cada factor y el resultado se publicaron redondeados."""
    t = media_unidad(resultado_txt, dec)
    for i, (v, x) in enumerate(zip(vals, txts)):
        otros = 1.0
        for j, w in enumerate(vals):
            if j != i:
                otros *= abs(w) + media_unidad(txts[j], dec)
        t += otros * media_unidad(x, dec)
    return t * 1.0001 + 1e-9


def validar_fila(f, grupo, dec):
    n, tx = f['numeros'], f['textos']
    costo = n[-1]
    f['costo'] = costo
    if 'HERRAMIENTA' in sin_tildes(f['descripcion']) and len(n) <= 2:
        f['tipo'] = 'herramienta_menor'
        if len(n) == 2 and n[0] < 1:
            f['porcentaje_mo'] = n[0]
        return None
    if grupo in ('equipo', 'mano_obra'):
        if len(n) == 5:
            a, b, c, r, d = n
            f.update(cantidad=a, tarifa=b, costo_hora=c, rendimiento=r)
            if abs(a * b - c) > tol_producto([a, b], tx[0:2], dec, tx[2]):
                return f'{f["descripcion"]}: {a} × {b} ≠ {c}'
            if abs(c * r - d) > tol_producto([c, r], [tx[2], tx[3]], dec, tx[4]):
                return f'{f["descripcion"]}: {c} × {r} ≠ {d}'
        elif len(n) == 4:
            a, b, r, d = n
            if abs(a * b * r - d) <= tol_producto([a, b, r], tx[0:3], dec, tx[3]):
                f.update(cantidad=a, tarifa=b, costo_hora=round(a * b, 6), rendimiento=r)
            elif abs(a - b) <= tol_producto([a], tx[0:1], dec, tx[1]) and abs(b * r - d) <= tol_producto([b, r], tx[1:3], dec, tx[3]):
                f.update(cantidad=1, tarifa=a, costo_hora=b, rendimiento=r)   # sin columna de cantidad
            else:
                return f'{f["descripcion"]}: {a} × {b} × {r} ≠ {d}'
        else:
            return f'{f["descripcion"]}: fila de {len(n)} números, no se reconoce'
    else:
        if len(n) == 3:
            a, b, d = n
            f.update(cantidad=a, precio=b)
            if abs(a * b - d) > tol_producto([a, b], tx[0:2], dec, tx[2]):
                return f'{f["descripcion"]}: {a} × {b} ≠ {d}'
        elif len(n) == 4 and grupo == 'transporte':
            a, b, dist, d = n
            f.update(cantidad=a, tarifa=b, distancia=dist)
            if abs(a * b * dist - d) > tol_producto([a, b, dist], tx[0:3], dec, tx[3]):
                return f'{f["descripcion"]}: {a} × {b} × {dist} ≠ {d}'
        else:
            return f'{f["descripcion"]}: fila de {len(n)} números, no se reconoce'
    return None


def filas_de(lineas, dec, grupo):
    """Filas de un grupo. Una descripción larga puede venir partida en líneas sin números, arriba y/o abajo de la
    fila con los números: las pegadas (sin línea en blanco de por medio) se unen a esa fila."""
    items = []   # ('fila', dict) | ('texto', str) | ('blanco', None)
    for l in lineas:
        if not l.strip():
            items.append(('blanco', None)); continue
        u = sin_tildes(l).strip()
        if re.match(r'^(DESCRIPCION|CODIGO\s+DESCRIPCION)\b', u):
            items.append(('blanco', None)); continue
        f = leer_fila(l, dec, grupo)
        if f:
            items.append(('fila', f)); continue
        if RE_CABECERA.search(u) or re.fullmatch(r'[A-Z=x\s\-()0-9.]{0,40}', u) and not re.search(r'[a-z]{3}', l):
            items.append(('blanco', None)); continue
        items.append(('texto', re.split(r'\s{2,}', l.strip())[0]))
    filas = []
    for i, (tipo, v) in enumerate(items):
        if tipo != 'fila':
            continue
        arriba, j = [], i - 1
        while j >= 0 and items[j][0] == 'texto':
            arriba.insert(0, items[j][1]); j -= 1
        abajo, j = [], i + 1
        while j < len(items) and items[j][0] == 'texto':
            abajo.append(items[j][1]); j += 1
        # Texto entre dos filas: es de la de abajo si esa fila no trae descripción propia; si no, de la de arriba.
        if j < len(items) and items[j][0] == 'fila' and not items[j][1]['descripcion'] and abajo:
            abajo = []
        if i > 0 and filas and arriba and items[i - len(arriba) - 1][0] == 'fila' and v['descripcion'] and items[i - len(arriba) - 1][1]['descripcion']:
            arriba = []   # ya se pegó como continuación de la fila anterior
        v['descripcion'] = ' '.join(arriba + ([v['descripcion']] if v['descripcion'] else []) + abajo).strip()
        filas.append(v)
    return filas


def ultimo_numero(linea, dec):
    vals = [(numero(c, dec), c) for c in celdas(linea)]
    vals = [(v, c) for v, c in vals if v is not None]
    return vals[-1] if vals else (None, None)


def partir_apus(lineas):
    """Índices donde empieza cada APU."""
    inicios = []
    for i, l in enumerate(lineas):
        u = sin_tildes(l).strip()
        if re.match(r'^RUBRO\s*:', u) or re.match(r'^CODIGO\s*:', u) and not any(re.match(r'^RUBRO\s*:', sin_tildes(x).strip()) for x in lineas[max(0, i - 3):i]):
            inicios.append(i)
    return inicios


def cabecera(bloque):
    cod = desc = unidad = None
    rend = None
    for j, l in enumerate(bloque[:14]):
        u = sin_tildes(l)
        m = re.search(r'(?:RUBRO|CODIGO)\s*:\s*(\S+)', u)
        if m and cod is None and not m.group(1).startswith(('UNIDAD', 'DETALLE')):
            cod = l[m.start(1):m.end(1)].strip()
        m = re.search(r'UNIDAD\s*:\s*(\S+)', u)
        if m and unidad is None:
            unidad = l[m.start(1):m.end(1)].strip()
        m = re.search(r'(?:DETALLE|DESCRIP\.)\s*:\s*(.+)', l, re.I)
        if m and desc is None:
            desc = re.split(r'\s{3,}', m.group(1).strip())[0]
            # La descripción puede seguir en la línea de abajo (sin números ni etiquetas).
            if j + 1 < len(bloque):
                sig = bloque[j + 1].strip()
                if sig and not re.search(r'\d', sig) and not any(r.match(sin_tildes(sig)) for _, r in RE_GRUPO) and ':' not in sig:
                    desc += ' ' + re.split(r'\s{3,}', sig)[0]
        m = re.search(r'RENDIM\.?\s*R\s*=\s*([\d.,]+)', u)
        if m:
            rend = m.group(1)
    return cod, desc, unidad, rend


def leer_apu(bloque, dec):
    cod, desc, unidad, rend_txt = cabecera(bloque)
    apu = {'codigo_fuente': cod, 'descripcion': desc, 'unidad': unidad, 'grupos': {g: [] for g in GRUPOS},
           'subtotales': {}, 'costo_directo': None, 'indirectos': [], 'precio_unitario': None, 'errores': []}
    if rend_txt:
        apu['rendimiento'] = numero(rend_txt, dec)
    grupo, lineas_grupo = None, []

    def cerrar_grupo():
        if grupo:
            apu['grupos'][grupo].extend(filas_de(lineas_grupo, dec, grupo))

    for l in bloque:
        u = sin_tildes(l).strip()
        g = next((n for n, r in RE_GRUPO if r.match(u)), None) if u else None
        if g and (RE_SUBTOTAL.search(u) or leer_fila(l, dec, g) or (grupo is None and not apu['grupos']['equipo'] and len(u) > 60 and not re.search(r'\s{2,}', u[:40]))):
            g = None
        if g:
            cerrar_grupo()
            grupo, lineas_grupo = g, []
            continue
        m = RE_SUBTOTAL.search(u) if u else None
        if m:
            cerrar_grupo()
            letra = m.group(2) or m.group(3) or m.group(4)
            v, c = ultimo_numero(l, dec)
            # «SUBTOTAL P» sin número = 0 (grupo vacío)
            apu['subtotales'][LETRA[letra]] = (v if v is not None else 0.0, c or '0')
            grupo, lineas_grupo = None, []
            continue
        if u and RE_TOTAL_CD.search(u):
            cerrar_grupo(); grupo, lineas_grupo = None, []
            v, c = ultimo_numero(l, dec)
            apu['costo_directo'] = (v, c)
            continue
        if u and apu['costo_directo'] and RE_PRECIO.search(u):
            v, _ = ultimo_numero(l, dec)
            if v is not None and apu['precio_unitario'] is None:
                apu['precio_unitario'] = v
            continue
        if u and apu['costo_directo'] and RE_INDIRECTOS.search(u):
            pct = re.search(r'(\d+(?:[.,]\d+)?)\s*%', l)
            v, _ = ultimo_numero(l, dec)
            apu['indirectos'].append({'concepto': re.split(r'\s{2,}', l.strip())[0], 'porcentaje': numero(pct.group(1), dec) if pct else None, 'valor': v})
            continue
        if grupo:
            lineas_grupo.append(l)
    cerrar_grupo()
    return apu


def validar(apu, dec):
    errores = apu['errores']
    if not apu['descripcion'] or not apu['unidad']:
        errores.append('sin descripción o unidad')
    if not apu['costo_directo'] or apu['costo_directo'][0] is None:
        errores.append('sin costo directo publicado')
        return
    suma_sub = 0.0
    k_max = 0
    for g in GRUPOS:
        filas = apu['grupos'][g]
        for f in filas:
            f.pop('_abajo', None); f.pop('_completa', None)
            e = validar_fila(f, g, dec)
            if e:
                errores.append(e)
        sub = apu['subtotales'].get(g)
        suma = sum(f['costo'] for f in filas)
        if sub is None:
            if filas:
                errores.append(f'{g}: sin subtotal publicado')
            continue
        tol = media_unidad(sub[1], dec) + sum(media_unidad(f['costo_txt'], dec) for f in filas) + 1e-9
        if abs(suma - sub[0]) > tol * 1.0001:
            errores.append(f'{g}: las líneas suman {round(suma, 5)} y el subtotal publicado es {sub[0]}')
        suma_sub += sub[0]
    cd, cd_txt = apu['costo_directo']
    tol = media_unidad(cd_txt, dec) + sum(media_unidad(t, dec) for _, t in apu['subtotales'].values()) + 1e-9
    if abs(suma_sub - cd) > tol * 1.0001:
        errores.append(f'los subtotales suman {round(suma_sub, 5)} y el costo directo publicado es {cd}')
    apu['costo_directo'] = cd
    apu['subtotales'] = {g: v for g, (v, _) in apu['subtotales'].items()}
    for g in GRUPOS:
        for f in apu['grupos'][g]:
            f.pop('numeros', None); f.pop('costo_txt', None); f.pop('textos', None)


def procesar(pdf, fuente):
    texto = subprocess.run(['pdftotext', '-layout', str(pdf), '-'], capture_output=True, text=True, check=True).stdout
    dec = fuente.get('decimal') or detectar_decimal(texto)
    paginas = texto.split('\f')
    lineas, pagina_de = [], []
    for p, t in enumerate(paginas, 1):
        for l in t.split('\n'):
            lineas.append(l); pagina_de.append(p)
    inicios = partir_apus(lineas)
    apus = []
    for n, i in enumerate(inicios):
        fin = inicios[n + 1] if n + 1 < len(inicios) else len(lineas)
        apu = leer_apu(lineas[i:fin], dec)
        validar(apu, dec)
        apu['pagina'] = pagina_de[i]
        apu['valido'] = not apu['errores']
        apus.append(apu)
    return dec, apus


def main(fuentes_json, carpeta, salida):
    fuentes = json.loads(Path(fuentes_json).read_text())
    todo, informe = [], []
    for f in fuentes:
        dec, apus = procesar(Path(carpeta) / f['archivo'], f)
        for a in apus:
            a['fuente'] = {k: f.get(k) for k in ('url', 'entidad', 'proyecto', 'fecha', 'archivo')}
        ok = sum(a['valido'] for a in apus)
        informe.append({'archivo': f['archivo'], 'decimal': dec, 'apus': len(apus), 'validos': ok, 'rechazados': len(apus) - ok})
        todo.extend(apus)
    Path(salida).write_text(json.dumps(todo, ensure_ascii=False))
    print(json.dumps(informe, ensure_ascii=False, indent=1))
    print('TOTAL', len(todo), 'válidos', sum(a['valido'] for a in todo))


if __name__ == '__main__':
    main(*sys.argv[1:4])
