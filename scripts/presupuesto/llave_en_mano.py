"""Cabaña de Vanesa LLAVE EN MANO (Byron, 29/10: «hagámosle llave en mano, considerando todo, no quiero quedarme corto»).
Suma a cada opción de loft_vanesa.py lo que falta para entregar «de cero a todo»: nivelación, bodega de obra, acometidas de
luz, agua y gas, biodigestor con su infiltración, cálculo estructural, licencia municipal, diseño arquitectónico (arancel
CAE) e imprevistos. Sin IA: cada cifra sale de CAMICON (llevada a hoy con el IPCO), de un precio público con enlace o de un
supuesto escrito aquí, que se ajusta en la visita técnica.

Uso: python3 -B scripts/presupuesto/llave_en_mano.py   (imprime y escribe docs/41-llave-en-mano-vanesa.md)
"""
import math, sys
from pathlib import Path
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import loft_vanesa as L

IMPREVISTOS = 0.05          # reserva sobre el costo directo (política propuesta; Byron la puede cambiar)
# Precio actual de cada opción (sin IVA) ÷ su costo directo: se mantiene ese margen en la versión llave en mano.
PRECIO_ACTUAL = {'cabana-basica': 15580, 'cabana-base': 21360, 'cabana-premium': 26480}
TERMINA_EN = {'cabana-basica': 7, 'cabana-base': 4, 'cabana-plus': 7, 'cabana-premium': 2}   # total con IVA termina en 7 / 4 / 2

# Precios que no están en CAMICON: valor público con su enlace (se usa tal cual, sin factor IPCO).
FIJOS = {
    'biodigestor': ('Biodigestor autolimpiable Rotoplas 600 L con accesorios', 'u', 390.35,
                    'Kywi, precio de lista (kywi.com.ec/tanque-biodigestor-de-600-litros-con-accesorios-rotoplas/p), oct/2026, IVA incluido'),
    'estructural': ('Cálculo estructural y planos estructurales firmados por ingeniero civil', 'm2', 5.00,
                    'Minimal Studio, planos estructurales en Quito: $3 a $5 por m² (minimalstudioec.com/planos-estructurales-quito); se toma el valor alto'),
    'licencia': ('Licencia municipal LMU-20 (tasas, certificados y trámite)', 'glb', 500.00,
                 'Referencia comercial: permisos y tasas municipales $500 a $2.500 en Ecuador (oneestimate.ai); LMU-20 aplica a obras de hasta 40 m² (pam.quito.gob.ec, trámite 365). Confirmar en la Administración Zonal'),
}


def extras(op):
    """Rubros que se agregan para la llave en mano: (partida, clave, cantidad, memoria)."""
    zanja = 30 * 0.40 * 0.60
    exc_bio = 1.20 * 1.20 * 1.90
    vol_bio = math.pi * 0.40 ** 2 * 1.65
    return [
        ('preliminares', '40101', 33 * 0.30, 'Nivelación: desbanque de 0,30 m sobre 33 m² (huella + terraza) = 9,90 m³ · supuesto: pendiente leve, ajustar en la visita'),
        ('preliminares', '3.0603', 33 * 0.30, 'Desalojo de la nivelación: 9,90 m³'),
        ('preliminares', '20202', 6.00, 'Bodega de obra para el material comprado con el anticipo: 3,00 × 2,00 = 6,00 m²'),
        ('acometidas', '18.0101', 30.0, 'Acometida eléctrica principal desde el poste: 30 m · supuesto: poste a 30 m o menos'),
        ('acometidas', '130602', 1, 'Conexión domiciliaria de agua 1/2"'),
        ('acometidas', '130307', 30.0, 'Tubería de agua 1/2" desde la red o junta de agua: 30 m · supuesto'),
        ('acometidas', '130603', 1, 'Llave de paso general'),
        ('acometidas', '150104', zanja, f'Zanja compartida luz y agua: 30 × 0,40 × 0,60 = {zanja:.2f} m³'),
        ('acometidas', '150112', zanja, f'Relleno compactado de la zanja: {zanja:.2f} m³'),
        ('acometidas', '130205', 6.0, 'Tubería de cobre 1/2" para gas, del cilindro al calefón: 6 m'),
        ('biodigestor', 'biodigestor', 1, 'Biodigestor 600 L (5 personas, ficha del fabricante)'),
        ('biodigestor', '150104', exc_bio, f'Excavación del biodigestor: 1,20 × 1,20 × 1,90 = {exc_bio:.2f} m³'),
        ('biodigestor', '150101', 1.44, 'Cama de arena bajo el tanque: 1,20 × 1,20 = 1,44 m²'),
        ('biodigestor', '150112', exc_bio - vol_bio, f'Relleno alrededor del tanque: {exc_bio:.2f} − {vol_bio:.2f} = {exc_bio-vol_bio:.2f} m³'),
        ('biodigestor', '14.0603', 2, 'Cajas de revisión: salida de la cabaña y registro de lodos'),
        ('biodigestor', '14.0303', 10.0, 'Tubería PVC 110 de la cabaña al biodigestor: 10 m'),
        ('biodigestor', '150104', 10 * 0.40 * 0.80, 'Zanja de esa tubería: 10 × 0,40 × 0,80 = 3,20 m³'),
        ('biodigestor', '150112', 10 * 0.40 * 0.80, 'Relleno de esa zanja: 3,20 m³'),
        ('biodigestor', '150104', 12 * 0.60 * 0.80, 'Zanja de infiltración: 12 × 0,60 × 0,80 = 5,76 m³ · supuesto: ajustar con prueba de percolación'),
        ('biodigestor', '40201', 12 * 0.60 * 0.40, 'Material granular en la zanja de infiltración: 12 × 0,60 × 0,40 = 2,88 m³'),
        ('biodigestor', '14.0303', 12.0, 'Tubería PVC 110 perforada de infiltración: 12 m'),
        ('biodigestor', '150112', 12 * 0.60 * 0.40, 'Relleno sobre la infiltración: 2,88 m³'),
        ('profesionales', 'estructural', 33.0, 'Cálculo estructural: 33 m² cerrados'),
        ('profesionales', 'licencia', 1, 'Licencia municipal LMU-20'),
    ]


def precio_extra(clave):
    if clave in FIJOS:
        d, u, pu, src = FIJOS[clave]
        return d, u, pu, src
    d, u, cd = L.CAM[clave]
    sh = L.CAM_MO.get(clave, 0.0)
    return d, u, round(cd * L.F_CAMICON * (1 - sh + sh * L._f_mo()), 2), f'CAMICON OCT-DIC 2025 · rubro {clave} · IPCO DIC/25 → SEP/26 · mano de obra al jornal 321 de $30/día'


def honorario_cae(costo_obra):
    """Arancel CAE (R.O. 446, 2011), diseño categoría B: base + % sobre el excedente del tramo (src/lib/cae-aranceles.ts)."""
    tramos = [(0, 20000, 0, 0.050), (20001, 40000, 1000, 0.046), (40001, 80000, 1840, 0.042)]
    for desde, hasta, base, pct in tramos:
        if desde <= costo_obra <= hasta:
            return round(base + (costo_obra - desde + 1) * pct if desde else costo_obra * pct, 2)
    raise ValueError(costo_obra)


def cotizar(op):
    r, ps = L.partidas(op)
    costo = {k: c for k, _, _, c in ps}
    nombres = {k: (n, d) for k, n, d, _ in ps}
    filas = []
    for partida, clave, cant, mem in extras(op):
        d, u, pu, src = precio_extra(clave)
        sub = round(pu * round(cant, 2), 2)
        costo[partida] = round(costo.get(partida, 0) + sub, 2)
        filas.append({'partida': partida, 'clave': clave, 'descripcion': d, 'unidad': u, 'cantidad': round(cant, 2), 'pu': pu, 'subtotal': sub, 'memoria': mem, 'origen': src})
    extra = round(sum(f['subtotal'] for f in filas), 2)
    directo = round(r['costo_directo'] + extra, 2)
    imprev = round(directo * IMPREVISTOS, 2)
    costo_total = round(directo + imprev, 2)
    factor = PRECIO_ACTUAL[op] / r['costo_directo']                 # margen actual de la opción
    obra = round(costo_total * factor, 2)                           # precio de la construcción sin el diseño
    cae = honorario_cae(obra)
    objetivo = obra + cae
    s = math.ceil(objetivo / 20) * 20                               # múltiplo de $20 (IVA y total enteros), hacia arriba
    while (s // 20) % 10 != {7: 9, 4: 8, 2: 4}[TERMINA_EN[op]]:     # total = 23 × s/20 termina en 7 / 4 / 2
        s += 20
    nombres['preliminares'] = ('Obras preliminares y nivelación', 'Limpieza, replanteo y nivelación del terreno con desalojo, y bodega de obra para guardar el material.')
    nombres['acometidas'] = ('Acometidas de luz, agua y gas', 'Acometida eléctrica desde el poste (hasta 30 m), conexión de agua con llave de paso (hasta 30 m) en zanja compartida, y tubería de cobre para el gas del calefón.')
    nombres['biodigestor'] = ('Biodigestor y tratamiento de aguas servidas', 'Biodigestor autolimpiable de 600 L instalado, cajas de revisión, tubería desde la cabaña y zanja de infiltración de 12 m.')
    nombres['profesionales'] = ('Diseño, planos, cálculo estructural y licencia', 'Diseño arquitectónico y planos para aprobación, cálculo estructural firmado por ingeniero civil y trámite de la licencia municipal LMU-20.')
    orden = ['profesionales', 'preliminares', 'cimentacion', 'estructura', 'fachadas', 'madera', 'cubierta', 'pisos', 'terraza', 'balcon', 'ventanal', 'carpinteria',
             'bano', 'medio_bano', 'cocina', 'sanitarias', 'electricas', 'acometidas', 'biodigestor', 'final']
    claves = [k for k in orden if costo.get(k)]
    resto = s - cae
    base = sum(costo[k] for k in claves)
    out, acum = [], 0.0
    for i, k in enumerate(claves):
        v = s - acum if i == len(claves) - 1 else float(round(costo[k] / base * resto + (cae if k == 'profesionales' else 0)))
        acum += v
        out.append({'clave': k, 'concepto': nombres[k][0], 'descripcion': nombres[k][1], 'costo': costo[k], 'precio': v})
    assert round(sum(x['precio'] for x in out), 2) == s
    return {'opcion': op, 'filas_extra': filas, 'extra': extra, 'costo_directo': directo, 'imprevistos': imprev, 'costo_total': costo_total,
            'factor': factor, 'obra': obra, 'cae': cae, 'precio_sin_iva': s, 'iva': round(s * L.IVA), 'total': round(s * (1 + L.IVA)),
            'utilidad': round(s - costo_total, 2), 'partidas': out}


def dinero(n):
    return L.dinero(n)


if __name__ == '__main__':
    md = ['# 41 · Cabaña de Vanesa llave en mano (2026-10-29)', '',
          'Generado por `scripts/presupuesto/llave_en_mano.py` (sin IA). Se suma a cada opción de `docs/40` lo que falta para entregar',
          '«de cero a todo». Las cantidades marcadas «supuesto» se ajustan en la visita técnica (pendiente, distancia al poste y al agua, percolación).', '']
    for op, nom in (('cabana-basica', 'Básico'), ('cabana-base', 'Medio'), ('cabana-premium', 'Premium')):
        c = cotizar(op)
        md += [f'## {nom}', '', '| Partida | Rubro | Unidad | Cantidad | P. unit. | Subtotal | Memoria | Origen |', '|---|---|---|---|---|---|---|---|']
        md += [f'| {f["partida"]} | {f["descripcion"]} | {f["unidad"]} | {f["cantidad"]:.2f} | {dinero(f["pu"])} | {dinero(f["subtotal"])} | {f["memoria"]} | {f["origen"]} |' for f in c['filas_extra']]
        md += ['', f'- Costo de la cabaña {dinero(c["costo_directo"] - c["extra"])} + llave en mano {dinero(c["extra"])} = costo directo {dinero(c["costo_directo"])}',
               f'- Imprevistos {IMPREVISTOS*100:.0f} %: {dinero(c["imprevistos"])} → costo total {dinero(c["costo_total"])}',
               f'- Construcción con el margen actual de la opción (× {c["factor"]:.4f}): {dinero(c["obra"])} · diseño arquitectónico, arancel CAE cat. B: {dinero(c["cae"])}',
               f'- **Precio {dinero(c["precio_sin_iva"])} + IVA = {dinero(c["total"])}** · utilidad {dinero(c["utilidad"])} ({c["utilidad"]/c["precio_sin_iva"]*100:.1f} %) más el diseño, que es tuyo', '']
        print(nom, {k: c[k] for k in ('extra', 'costo_directo', 'imprevistos', 'costo_total', 'obra', 'cae', 'precio_sin_iva', 'total', 'utilidad')})
        print('   ', [(p['concepto'], p['precio']) for p in c['partidas']])
    (L.RAIZ / 'docs/41-llave-en-mano-vanesa.md').write_text('\n'.join(md) + '\n', encoding='utf-8')


# ── Versión final para Vanesa (Byron, 29/10): incluye biodigestor; NO acometidas (la dueña entrega medidores de agua y luz
# listos para conectar) ni licencia (no se requiere). Costo directo + costos indirectos (imprevistos 5 % + cálculo
# estructural) + utilidad (20 % Básico y Medio, 30 % Premium, sobre el costo total) = precio sin IVA.
UTILIDAD = {'cabana-basica': 0.20, 'cabana-base': 0.20, 'cabana-plus': 0.20, 'cabana-premium': 0.30}
SIN_ACOMETIDAS = {'18.0101', '130602', '130307', '130603', 'licencia', 'estructural'}


def desglose(op):
    r, ps = L.partidas(op)
    costo = {k: c for k, _, _, c in ps}
    for partida, clave, cant, _ in extras(op):
        if clave in SIN_ACOMETIDAS or (partida == 'acometidas' and clave in ('150104', '150112')):
            continue
        if clave == '130205' and op == 'cabana-basica':      # el Básico no tiene calefón: no lleva tubería de gas
            continue
        destino = 'sanitarias' if partida == 'acometidas' else partida      # tubería de gas del calefón
        costo[destino] = round(costo.get(destino, 0) + round(precio_extra(clave)[2] * round(cant, 2), 2), 2)
    directo = round(sum(costo.values()), 2)
    imprev = round(directo * IMPREVISTOS, 2)
    estructural = round(FIJOS['estructural'][2] * 33, 2)
    indirectos = round(imprev + estructural, 2)
    total_costo = round(directo + indirectos, 2)
    s = math.ceil(total_costo * (1 + UTILIDAD[op]) / 20) * 20            # múltiplo de $20: IVA y total sin centavos
    while (s // 20) % 10 != {7: 9, 4: 8, 2: 4}[TERMINA_EN[op]]:           # total termina en 7 / 4 / 2
        s += 20
    return {'opcion': op, 'costo': costo, 'directo': directo, 'imprevistos': imprev, 'estructural': estructural, 'indirectos': indirectos,
            'costo_total': total_costo, 'utilidad': round(s - total_costo, 2), 'pct_utilidad': UTILIDAD[op], 'precio_sin_iva': s,
            'iva': round(s * L.IVA), 'total': round(s * (1 + L.IVA)), 'plazo': L.plazo(r)}
