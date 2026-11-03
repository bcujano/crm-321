"""Presupuesto por cantidades de obra de los módulos de cargotectura de 321 (contenedores marítimos). Sin IA: cuentas.

Para qué: saber cuánto cuesta de verdad cada módulo del Catálogo 321 (15, 30, 45 y 60 m²) en cada acabado y en cada
región del Ecuador, y si su precio de catálogo deja el margen de 321. Mismo método que docs/39 y docs/40:
  cantidad de obra (con su memoria de cálculo) × precio unitario con fuente = costo directo → × factor de venta de 321.

Módulos (medidas ISO 668 de un contenedor estándar; el fabricante de cada unidad puede variar unos milímetros):
  15 m² = 1 contenedor de 20 pies (Dry) · 30 m² = 1 de 40 pies High Cube · 45 m² = 40 HC + 20 · 60 m² = 2 × 40 HC
  lado a lado (se corta el muro común y se refuerza).

Precios, en este orden (regla F):
  1. 321: contenedor crudo y transporte fuera de Quito (catálogo de rubros, sql/007), estructura de tubo al costo real
     de la bodega 80 m² (docs/39), factor de venta 1,5119.
  2. CAMICON OCT-DIC 2025 (Quito, semilla sql/004), llevado a hoy con el IPCO del INEC.
  3. APU públicos verificados (scripts/apu), llevados a hoy con el IPCO, cuando CAMICON no tiene el rubro; y el
     generador de precios CYPE Ecuador (grúa y limpieza abrasiva del acero).
  4. Tienda formal con enlace (Kywi) para lo que no está en 1–3 (parlante Alexa del Premium).
Lo que no tiene precio con fuente no se suma y se lista al final.

Tropicalización (qué cambia por región; fuentes en docs/44):
  Todas   → espuma de poliuretano pegada a la chapa (sin cámara donde condense).
  Sierra  → + EPS o lana de roca por el frío; limpieza Sa 1 + anticorrosivo y esmalte.
  Costa   → limpieza Sa 2½ + epóxica + poliuretano (corrosividad C4–C5 medida en Manabí), segunda cubierta ventilada
            que da sombra al techo, base elevada 0,60 m, ventanas altas para ventilación cruzada.
  Oriente → como la Costa sin la capa de poliuretano (sin sal), con aleros de 0,90 m y canal + bajantes (lluvia).

Reglas de 321 (Byron, 30/10/2026): la referencia es el costo por m²; solo se cotiza Alto y Lujo; precio = costo × (1 + 20 a
30 % de utilidad) + IVA. El costo por m² tiene un tope: cargotectura promete mejor precio y mejor tiempo que la obra
tradicional del mismo nivel de acabado (docs/44).

Uso: python3 scripts/presupuesto/cargotectura.py → imprime el resumen y deja docs/45-presupuesto-cargotectura.md
"""
import json, math, sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import loft_vanesa as lv  # noqa: E402  (reutiliza CAMICON, IPCO, factor de venta y el costo real del acero de 321)

RAIZ = lv.RAIZ
CAM, CAM_MO, F_CAMICON, F_DAULE = lv.CAM, lv.CAM_MO, lv.F_CAMICON, lv.F_DAULE
IVA = lv.IVA
# Regla de Byron (30/10/2026): 321 gana entre 20 % y 30 % de utilidad sobre el costo del proyecto. Se cotiza solo Alto y Lujo.
UTILIDAD = (0.20, 0.30)
# Todas las fuentes del modelo son COSTO DIRECTO (verificado 30/10/2026): CAMICON lo dice en su revista («Costo Directo», sin
# indirectos ni utilidades), de los APU de Daule se toma el costo directo sin su 20 % de «indirectos y utilidades», CYPE publica
# costo directo con 2 % de herramienta menor, y los datos 321 (contenedor, transporte, acero) son lo que 321 paga.
# Faltan los indirectos de 321 (dirección de obra, administración, diseño, seguros, imprevistos). Referencia pública mientras
# Byron da el suyo: GAD Municipal de Quinindé 2025, 12 % de indirectos (+ 8 % de utilidad) en 632 APU.
INDIRECTOS = 0.12
INDIRECTOS_FUENTE = 'referencia pública: APU del GAD Municipal de Quinindé (2025), 12 % de indirectos; 321 lo confirma'
ACABADOS = ('alto', 'lujo')
# Tope: cargotectura promete mejor precio que la obra tradicional (hormigón armado) del mismo acabado. Valor de reposición
# oficial por m² de construcción del catastro de cada ciudad:
#  · Quito (Sierra): ORD-065-2023-MET, Tabla 1, bienio 2024-2025, hormigón armado unifamiliar 1-3 pisos: categoría D $650,
#    categoría E $844 (la más alta). Acero metálico: D $678, E $914. Lujo ↔ E, Alto ↔ D (la ordenanza no define las letras).
#  · Guayaquil (Costa): Gaceta 17, Anexo A, bienio 2024-2025: ER6 primera alto $672, ER7 lujo $768 (ER8 $896).
#  · Oriente: sin tabla oficial; se usa la más baja de las dos por acabado.
# Comparable de Lujo (Byron, 2026-11-02): «usa 1000 como comparable sierra, con esa base 1000 ajusta costa y oriente». La Costa y
# el Oriente salen de la Sierra con la misma proporción del catastro (Guayaquil ER8 $896 ÷ Quito E $844). $1.000 cae dentro del
# rango de lujo de las fuentes de mercado (Ecuacost, Quito acabados altos $900–1.050/m²; OneEstimate, lujo hasta $1.100/m²).
# Alto deja de venderse (solo Lujo); su comparable sigue siendo el catastro.
COMPARABLE_LUJO_SIERRA = 1000.0
COMPARABLE_LUJO_COSTA = round(COMPARABLE_LUJO_SIERRA * 896.0 / 844.0)
TOPE_PRECIO_M2 = {'sierra': {'alto': 650.0, 'lujo': COMPARABLE_LUJO_SIERRA}, 'costa': {'alto': 768.0, 'lujo': float(COMPARABLE_LUJO_COSTA)},
                  'oriente': {'alto': 768.0, 'lujo': float(COMPARABLE_LUJO_COSTA)}}
miles = lambda v: f'{v:,.0f}'.replace(',', '.')
TOPE_FUENTE = (f'Construcción tradicional de lujo: ${miles(COMPARABLE_LUJO_SIERRA)}/m² en la Sierra (decisión de Byron Cujano, 2026-11-02; dentro '
               f'del rango de lujo de Ecuacost y OneEstimate); Costa y Amazonía ${miles(COMPARABLE_LUJO_COSTA)}/m², con la proporción del catastro '
               'de Guayaquil frente al de Quito')
# Precio de 321: el comparable − 25 % (Byron, 30/10/2026), con un techo de $795/m² (Byron, 2026-11-02: «la promesa es lujo por
# menos de 800/m2… corrige mis precios a 795 para abajo»). La ganancia es ese precio menos el costo del proyecto.
DESCUENTO_MERCADO = 0.25
PRECIO_MAX_M2 = 795.0
UTILIDAD_MINIMA = 0.20       # Byron, 30/10/2026 (opción c): si el precio no cubre el costo, se cobra costo + 20 %
# Precio por volumen (Byron, 2026-11-02: «tope 799 en chicos si son mas de 3-4 unidades… si solo es 1 unidad se mantiene el real…
# eso solo con modulo 30 1 suite y modulo 60 4 suites… solo donde sea necesario, no quiero inflar arbitrariamente»). Solo esos
# dos productos y solo donde el precio de una unidad (costo + 20 %) pasa de $799/m²: desde 3 unidades, $799/m². Lo demás no cambia.
VOLUMEN_PRODUCTOS = ('m30-suite', 'm60-4x15')
VOLUMEN_DESDE = 3
VOLUMEN_TOPE_M2 = 799.0
FLETE_CONTENEDOR = 1200.00   # Byron, 30/10/2026: flete del contenedor de Guayaquil (o Quito) a la obra fuera de Quito y valles
PRECIO_KG_321, MEMORIA_KG_321 = lv.PRECIO_KG_321, lv.MEMORIA_KG_321
dinero = lv.dinero

# ── Contenedores (ISO 668, medidas interiores de referencia de un Dry 20' y un High Cube 40') ────────────────────────
CONT = {
    '20': {'nombre': '20 pies Dry', 'ext': (6.058, 2.438, 2.591), 'int': (5.898, 2.352, 2.393)},
    '40HC': {'nombre': '40 pies High Cube', 'ext': (12.192, 2.438, 2.896), 'int': (12.032, 2.352, 2.698)},
}
# Contenedor usado (321 compra todos usados): $2.500 a $4.000 según su estado (Byron, 30/10/2026). El tope se revisa con el caro.
CONTENEDOR_USADO = {'min': 2500.00, 'max': 4000.00, 'cotizar': 3000.00}   # Byron, 30/10/2026: «deja costo container 3000 fijo, con ese número cotizamos»
UTILIDAD_COTIZAR = 0.30   # Byron, 30/10/2026: precio único al cliente con la utilidad alta de su regla («quiero ganar bien»)
MODULOS = {15: ['20'], 30: ['40HC'], 45: ['40HC', '20'], 60: ['40HC', '40HC'], 90: ['40HC'] * 3, 120: ['40HC'] * 4}
# Programa de cada tamaño (dormitorios del nombre del catálogo hasta 60 m²; 90 y 120 m² como casa de lujo de 3 y 4 dormitorios).
PROGRAMA = {15: {'dorm': 0, 'banos': 1, 'cocina': 1.20, 'calefones': 1}, 30: {'dorm': 2, 'banos': 1, 'cocina': 2.00, 'calefones': 1},
            45: {'dorm': 2, 'banos': 2, 'cocina': 2.40, 'calefones': 1}, 60: {'dorm': 3, 'banos': 2, 'cocina': 3.00, 'calefones': 1},
            90: {'dorm': 3, 'banos': 3, 'cocina': 3.60, 'calefones': 2}, 120: {'dorm': 4, 'banos': 3, 'cocina': 4.20, 'calefones': 2}}


def programa(m2, unidades=1, dorm_unidad=None, banos=None):
    """Programa de un módulo. Con unidades > 1 el módulo se divide en unidades alquilables independientes (idea de Byron,
    30/10/2026: «60 m² pero 2-3 unidades alquilables»): cada una con su baño, cocineta, puerta, calefón y tablero; estudio si
    queda en menos de 25 m², un dormitorio si no."""
    if unidades <= 1:
        p = {**PROGRAMA[m2], 'unidades': 1}
        if dorm_unidad is not None:   # suite de un solo espacio con los dormitorios que pida el diseño (lujo = espacio)
            p['dorm'] = dorm_unidad
        if banos is not None:
            p['banos'] = banos
        return p
    area = m2 / unidades
    du = dorm_unidad if dorm_unidad is not None else (0 if area < 25 else 1)
    return {'unidades': unidades, 'dorm': du * unidades, 'banos': unidades,
            'cocina': (1.50 if area < 25 else 2.00) * unidades, 'calefones': unidades, 'area_unidad': round(area, 1)}
# Precio del Catálogo 321 que se vende hoy (/api/publico/calculadora, 30/10/2026). Premium de 45 m² no existe en catálogo.
CATALOGO = {15: {'lujo': 16000}, 30: {'lujo': 22000}, 60: {'lujo': 35000}}   # Premium del catálogo = Lujo
TRANSPORTE_FUERA_QUITO = 700.00          # 321, catálogo de rubros CT-005 (costo por viaje)
ALEXA_KYWI = round(82.41 / (1 + IVA), 2)  # Kywi, parlante Alexa 5.ª gen, $82,41 con IVA (30/10/2026)

# APU públicos verificados que se usan (scripts/apu/apus-verificados.json.gz): descripción, unidad, costo directo, origen.
# Generador de precios CYPE Ecuador (precio unitario publicado, consultado 30/10/2026): se usa tal cual, sin índice.
CYPE = {
    'grua': ('Grúa autopropulsada telescópica 12 t para descargar y asentar el contenedor', 'h', 60.16,
             'CYPE Ecuador, maquinaria mq07gte010a (ecuador.generadordeprecios.info, EAM010)'),
    'chorro_sa1': ('Limpieza del acero con chorro abrasivo grado Sa 1 (ISO 8501-1)', 'm2', 4.89,
                   'CYPE Ecuador, EAK010 limpieza superficial de perfiles metálicos'),
    'pu_acabado': ('Esmalte de poliuretano (capa final resistente a la radiación UV) sobre acero', 'm2', 18.99,
                   'CYPE Ecuador, RNE011 esmalte de poliuretano sobre acero'),
    'prep_repinte': ('Lavado con agua dulce y preparación sobre la pintura de fábrica sana (solvente y lijado), reparación puntual', 'm2', 7.77,
                     'CYPE Ecuador, RYP006 preparación de superficie metálica para repintado'),
    'pu_sobre_fabrica': ('Imprimación + 2 manos de esmalte de poliuretano sobre la pintura de fábrica', 'm2', 20.96,
                         'CYPE Ecuador, RNE011 esmalte de poliuretano sobre imprimación'),
    'chorro_sa25': ('Limpieza del acero con chorro abrasivo grado Sa 2½ (ISO 8501-1)', 'm2', 8.51,
                    'CYPE Ecuador, EAK010 limpieza superficial de perfiles metálicos'),
}
# Techo frío (cool roof) en la Costa: la NEC-HS-EE pide en zona 1 que ≥ 75 % del techo de baja pendiente tenga SRI ≥ 78.
# IMPAC 5000 blanco declara SRI 110 (ficha técnica IMPAC, 04/08/2026) y se adhiere a lámina galvanizada; rinde 1,0 m²/L a dos
# manos. Kywi $22,73 el galón con IVA (30/10/2026). Mano de obra y equipo: los del rubro 80216 de CAMICON (elastomérica 2 manos).
COOL_ROOF_MATERIAL = round(22.73 / (1 + lv.IVA) / 3.785, 4)          # $/m² (1 L por m²)
COOL_ROOF_MO = 2.25 + 0.61                                           # CAMICON 80216: mano de obra + equipo, OCT-DIC 2025
HORAS_GRUA = 4   # Byron, 30/10/2026: máximo 4 h de grúa por contenedor (descarga, izado y nivelación sobre los plintos)

APU = {
    'epoxica': ('PINTURA EPÓXICA DE ALTO DESEMPEÑO PARA PISO O PAREDES (INCL. HIDROLAVADA, PREPARACIÓN DE ÁREA)', 'm2', 17.21,
                'APU GAD Municipal de Daule, AGO/2025, hoja 67'),
    'madera_alistonada': lv.APU_DAULE['madera_alistonada'][:3] + (lv.APU_DAULE['madera_alistonada'][3],),
}


def area_muros(tipo):
    l, a, h = CONT[tipo]['int']
    return 2 * (l + a) * h


def cantidades(m2, acabado, zona, c5=False, unidades=1, dorm_unidad=None, banos=None):
    """Cantidades de obra de un módulo con su memoria. acabado: alto|lujo · zona: sierra|costa|oriente."""
    tipos = MODULOS[m2]
    n = len(tipos)
    trop = zona in ('costa', 'oriente')
    q = []

    def r(cap, clave, cant, memoria, fuente=None):
        if cant <= 0:
            return
        f = fuente or ('321' if clave in ('acero_321', 'contenedor', 'transporte') else 'APU' if clave in APU else 'CYPE' if clave in CYPE else 'COOL' if clave == 'cool_roof' else
                       'TIENDA' if clave == 'alexa' else 'CAMICON')
        q.append({'capitulo': cap, 'clave': clave, 'cantidad': round(cant, 2), 'memoria': memoria, 'fuente': f})

    ext = [CONT[t]['ext'] for t in tipos]
    huella = sum(l * a for l, a, _ in ext)
    piso = sum(CONT[t]['int'][0] * CONT[t]['int'][1] for t in tipos)
    largo = max(l for l, _, _ in ext)
    ancho = sum(a for _, a, _ in ext) if n >= 2 else ext[0][1]
    pares = list(zip(tipos, tipos[1:]))   # contenedores lado a lado: cada par comparte un muro
    prog = programa(m2, unidades, dorm_unidad, banos)
    nb, nd, u = prog['banos'], prog['dorm'], prog['unidades']

    # 1 · El contenedor y su llegada
    for t in sorted(set(tipos)):
        k = tipos.count(t)
        r('Contenedor', 'contenedor', k, f'{k} × contenedor {CONT[t]["nombre"]} usado (321: $2.500 a $4.000 según su estado)')
    r('Contenedor', 'grua', HORAS_GRUA * n, f'{n} contenedor(es) × {HORAS_GRUA} h de grúa')
    # 2 · Preliminares
    r('Preliminares', '20207', huella + 10, f'Limpieza: huella {huella:.2f} + 10 m² de maniobra = {huella+10:.2f} m²')
    r('Preliminares', '20209', huella, f'Replanteo: huella {huella:.2f} m²')
    # 3 · Cimentación: plintos en las esquinas (cuatro por contenedor de 20; seis por 40 HC) con placa de anclaje
    pl = sum(4 if t == '20' else 6 for t in tipos) - sum(3 if a == b == '40HC' else 2 for a, b in pares)
    alto = 0.60 if trop else 0.20
    r('Cimentación', '40108', pl * 0.70 * 0.70 * 0.70, f'Excavación: {pl} plintos × 0,70 × 0,70 × 0,70 = {pl*0.343:.2f} m³')
    r('Cimentación', '50130', pl * 0.60 * 0.60 * 0.05, f'Replantillo: {pl} × 0,60 × 0,60 × 0,05 = {pl*0.018:.3f} m³')
    vol = pl * (0.60 * 0.60 * 0.25 + 0.30 * 0.30 * (0.45 + alto))
    r('Cimentación', '50127', vol, f'Plinto 0,60×0,60×0,25 + pedestal 0,30×0,30×{0.45+alto:.2f} (sobresale {alto:.2f} m' +
      (', base elevada contra la humedad' if trop else '') + f'): {pl} × = {vol:.2f} m³')
    k10, k8 = lv.kgm_barra(10), lv.kgm_barra(8)
    ac = pl * (2 * 5 * 0.55 * k10 + 4 * (0.45 + alto + 0.30) * k10 + ((0.45 + alto) / 0.15) * 1.10 * k8) * 1.05
    r('Cimentación', '50201', ac, f'Acero: {pl} × (parrilla 2×5 ϕ10 de 0,55 + 4 ϕ10 de arranque + estribos ϕ8 @0,15), +5 % = {ac:.1f} kg')
    placas = pl * 0.25 * 0.25 * 0.010 * 7850
    r('Cimentación', 'acero_321', placas, f'{pl} placas de anclaje 250×250×10 soldadas a la esquina del contenedor: {placas:.1f} kg')

    # 4 · Vanos: cortes en la chapa con marco de refuerzo de tubo 100×50×2 (soldado por el fierrero)
    if acabado == 'alto':
        vanos = [('puerta', 0.90, 2.10)] + [('ventanal', 2.00, 1.50)] * n + [('ventana', 1.00, 1.00)] * n + [('baño', 0.60, 0.60)] * nb
    else:
        alto_v = min(CONT[t]['int'][2] for t in tipos) - 0.20
        vanos = [('puerta', 0.90, 2.10)] + [('mampara', 2.40, alto_v)] * n + [('ventana', 1.00, 1.00)] * n + [('baño', 0.60, 0.60)] * nb
    if trop:   # ventanas altas en el lado opuesto para la ventilación cruzada
        vanos += [('alta', 1.20, 0.40)] * n
    perim = sum(2 * (a + b) for _, a, b in vanos)
    t105 = lv.kgm_rect(100, 50, 2)
    kg_marco = perim * t105 * 1.05
    # Muro común de cada par de contenedores lado a lado: se corta y se refuerza con vigas y columnas.
    comun = sum((min(CONT[a]['ext'][0], CONT[b]['ext'][0]) - 1.20) * 2 + 2 * 2.40 for a, b in pares)
    kg_comun = comun * lv.kgm_rect(100, 60, 2) * 1.05
    r('Vanos y refuerzos', 'acero_321', kg_marco + kg_comun,
      f'Marcos de tubo 100×50×2 ({t105} kg/m) en {len(vanos)} vanos: perímetro {perim:.2f} m' +
      (f' + muro común abierto con viga doble y columnas {comun:.2f} m de tubo 100×60×2' if comun else '') + f', +5 % = {kg_marco+kg_comun:.1f} kg')
    area_vanos = sum(a * b for _, a, b in vanos)

    # 5 · Protección del acero (exterior).
    #  Sierra  → limpieza Sa 1 + anticorrosivo y esmalte (CAMICON).
    #  Costa   → mantenimiento del sistema de fábrica (zinc + epóxico + acrílico, ≈105 µm): lavado con agua dulce, preparación
    #            sobre la pintura sana y reparación puntual (Hempel admite St 3 cuando no se puede chorrear) + poliuretano en los
    #            muros; el techo lleva la pintura de techo frío. El sistema completo C5 (Sa 2½ + epóxica + poliuretano) solo
    #            frente al mar con salinidad alta: opción `c5=True`.
    #  Oriente → limpieza Sa 2½ + capas epóxicas (humedad, sin sal).
    techo = sum(l * a for l, a, _ in ext)
    # Muros exteriores: el perímetro de cada contenedor menos los muros que quedan adentro al unirlos (cada par comparte
    # un muro largo: se descuenta su cara en cada contenedor).
    muros_ext = sum(2 * (l + a) * h for l, a, h in ext) - area_vanos - sum(min(CONT[x]['ext'][0], CONT[y]['ext'][0]) * (CONT[x]['ext'][2] + CONT[y]['ext'][2]) for x, y in pares)
    sup_ext = (muros_ext + techo) * 1.15   # chapa corrugada: 15 % más de superficie que la plana
    if zona == 'sierra':
        r('Protección', 'chorro_sa1', sup_ext, f'Limpieza con chorro abrasivo Sa 1 (quita óxido suelto y pintura floja): muros y techo − vanos, ×1,15 por la corruga = {sup_ext:.2f} m²')
        r('Protección', '80214', sup_ext, f'Anticorrosivo y esmalte exterior: {sup_ext:.2f} m²')
    elif zona == 'costa' and not c5:
        mx = muros_ext * 1.15
        r('Protección', 'prep_repinte', mx, f'Lavado, preparación sobre la pintura de fábrica y reparación puntual de óxido en muros: {muros_ext:.2f} m² × 1,15 = {mx:.2f} m²')
        r('Protección', 'pu_sobre_fabrica', mx, f'Imprimación y poliuretano (resiste sal y sol) sobre la pintura de fábrica: {mx:.2f} m²')
        r('Protección', 'cool_roof', techo * 1.15, f'Techo frío IMPAC 5000 blanco (SRI 110 ≥ 78 que pide la NEC en la Costa), 2 manos: techo {techo:.2f} × 1,15 = {techo*1.15:.2f} m²')
    else:
        r('Protección', 'chorro_sa25', sup_ext, f'Limpieza con chorro abrasivo Sa 2½ antes del sistema epóxico: {sup_ext:.2f} m²')
        r('Protección', 'epoxica', sup_ext, f'Capas epóxicas (hidrolavado y preparación incluidos): muros y techo − vanos, ×1,15 por la corruga = {sup_ext:.2f} m²')
        if zona == 'costa':
            r('Protección', 'pu_acabado', sup_ext, f'Capa final de poliuretano (sistema tipo ISO 12944 C5, frente al mar): {sup_ext:.2f} m²')

    # 6 · Envolvente interior
    muros = sum(area_muros(t) for t in tipos) - area_vanos - sum(2 * min(CONT[a]['ext'][0], CONT[b]['ext'][0]) * CONT[a]['int'][2] for a, b in pares)
    cielo = piso
    # Espuma de poliuretano pegada a la chapa en todas las regiones: sin cámara de aire entre el acero y el aislante no
    # hay dónde condensar (en la Sierra por el frío de la noche; en Costa y Oriente no se pone otra barrera de vapor adentro).
    r('Envolvente', '100118', muros + cielo, f'Espuma de poliuretano 20 mm pegada a la chapa: muros {muros:.2f} + cielo {cielo:.2f} = {muros+cielo:.2f} m²')
    if zona == 'sierra':
        # Buena compra: lana de vidrio 5 cm (CAMICON $7,46/m²) aísla parecido a la lana de roca 5 cm ($27,35/m²) por la cuarta parte.
        aisl = '100115' if acabado == 'lujo' else '100119'
        r('Envolvente', aisl, muros + cielo, ('Lana de vidrio 5 cm' if acabado == 'lujo' else 'Panel EPS 5 cm') + f' entre rieles, por el frío de la Sierra: {muros+cielo:.2f} m²')
    elif acabado == 'lujo':
        r('Envolvente', '100115', cielo, f'Lana de vidrio 5 cm en el cielo (calor del techo): {cielo:.2f} m²')
    # Rieles de fijación @0,60 sobre la chapa (no un tabique completo): 1 ÷ 0,60 = 1,67 m de perfil por m².
    sf = (muros + cielo) * 1.67 * lv.kgm_c(64, 35, 0.70)
    r('Envolvente', '100101', sf, f'Rieles de steel frame @0,60 para fijar aislamiento y revestimiento: (muros {muros:.2f} + cielo {cielo:.2f}) m² × 1,67 m/m² × {lv.kgm_c(64,35,0.70)} kg/m = {sf:.1f} kg')
    banio = (4.00 if m2 <= 15 else 5.20) * nb
    r('Envolvente', '100110', muros - banio, f'Gypsum resistente a la humedad con pintura de látex: {muros:.2f} − baño {banio:.2f} = {muros-banio:.2f} m²')
    r('Envolvente', '110102', cielo, f'Cielo de gypsum antihumedad con empaste y pintura: {cielo:.2f} m²')
    if acabado == 'lujo':
        pared = CONT[tipos[0]]['int'][1] * CONT[tipos[0]]['int'][2]
        r('Envolvente', 'madera_alistonada', pared * n, f'Pared de acento en madera alistonada: {n} × {pared:.2f} m²')

    # 7 · Cubierta: en la Amazonía, segunda cubierta con aleros de 0,90 m por la lluvia; en la Costa el techo frío reemplaza
    #     a la segunda cubierta (más barato y cumple la NEC).
    if zona == 'oriente':
        alero = 0.90
        cub = (largo + 2 * alero) * (ancho + 2 * alero) * 1.005
        r('Cubierta', '120101', cub, f'Segunda cubierta de galvalume separada 0,30 m del techo del contenedor, con aleros de {alero:.2f}: ({largo:.2f}+{2*alero:.2f}) × ({ancho:.2f}+{2*alero:.2f}) × 1,005 = {cub:.2f} m²')
        kgc = (4 * 0.40 + (math.ceil((largo + 2 * alero) / 1.0) + 1) * (ancho + 2 * alero)) * lv.kgm_rect(50, 25, 1.5) * 1.05
        r('Cubierta', 'acero_321', kgc, f'Soportes 0,40 m y correas @1,00 de tubo 50×25×1,5: {kgc:.1f} kg')
        canal = largo + 2 * alero
        r('Cubierta', '14.0604', canal, f'Canal recolector en el lado bajo: {canal:.2f} m')
        r('Cubierta', '14.0303', 2 * 3.50, 'Bajantes PVC 110: 2 × 3,50 m')

    # 8 · Pisos: tablero nuevo sobre el piso original del contenedor (el original viene tratado con pesticida) + acabado
    r('Pisos', '100105', piso, f'OSB 18,3 mm sobre el piso original: {piso:.2f} m²')
    pb = (2.52 if m2 <= 15 else 3.00) * nb
    r('Pisos', '80112', piso - pb, f'Piso flotante 8 mm: {piso:.2f} − baño {pb:.2f} = {piso-pb:.2f} m²')
    r('Pisos', '80106', 2 * (largo + ancho) - 0.90, 'Barredera del piso flotante: perímetro − puerta')
    r('Pisos', '8.0304', pb, f'Impermeabilización del piso del baño: {pb:.2f} m²')
    r('Pisos', '80107', pb, f'Cerámica de piso del baño: {pb:.2f} m²')

    # 9 · Baño: tabique de steel frame con gypsum y cerámica
    tab = (1.50 + 1.80) * 2.30 * nb
    r('Baño', '100102', tab * 3.24 * lv.kgm_c(89, 35, 0.70), f'Tabiques de {nb} baño(s): {tab:.2f} m² × 3,24 m/m² × {lv.kgm_c(89,35,0.70)} kg/m')
    r('Baño', '100111', banio + tab, f'Gypsum + cerámica en las caras húmedas: {banio:.2f} + {tab:.2f} m²')
    if nd:   # dormitorios: un tabique transversal de gypsum doble cara por dormitorio y su puerta
        td = nd * CONT['40HC']['int'][1] * 2.40
        r('Divisiones', '80208', td, f'Tabiques de {nd} dormitorio(s): {nd} × {CONT["40HC"]["int"][1]} × 2,40 = {td:.2f} m² de gypsum doble cara')
        r('Divisiones', '90217', nd, f'Puertas de {nd} dormitorio(s) con marco')

    # 10 · Carpintería y vidrio
    vent = sum(a * b for k, a, b in vanos if k == 'ventana')
    r('Carpintería y vidrio', '9.0116', vent, f'Ventanas corredizas de aluminio y vidrio 6 mm: {vent:.2f} m²')
    if acabado == 'alto':
        v = sum(a * b for k, a, b in vanos if k == 'ventanal')
        r('Carpintería y vidrio', '9.0105', v, f'Ventanal de aluminio con vidrio laminado 6 mm: {v:.2f} m²')
    if acabado == 'lujo':
        v = sum(a * b for k, a, b in vanos if k == 'mampara')
        r('Carpintería y vidrio', '9.0106', v, f'Mampara de piso a techo en vidrio templado 10 mm: {v:.2f} m²')
    alta = sum(a * b for k, a, b in vanos if k in ('alta', 'baño'))
    r('Carpintería y vidrio', '9.0121', alta, f'Ventanas proyectables (baño' + (' y ventilación cruzada' if trop else '') + f'): {alta:.2f} m²')
    r('Carpintería y vidrio', '90222', u, f'Puerta(s) principal(es) con marco: {u}')
    if u > 1:   # tabiques entre unidades: gypsum doble cara con lana de vidrio adentro (aislamiento acústico), de lado a lado
        te = (u - 1) * ancho * 2.40
        r('Divisiones', '80208', te, f'{u-1} tabique(s) entre unidades: {u-1} × {ancho:.2f} × 2,40 = {te:.2f} m² de gypsum doble cara')
        r('Divisiones', '100115', te, f'Lana de vidrio 5 cm dentro de los tabiques entre unidades (ruido): {te:.2f} m²')
    r('Carpintería y vidrio', '90217', nb, f'Puertas de {nb} baño(s) con marco')
    coc = prog['cocina']
    if acabado == 'lujo':
        r('Carpintería y vidrio', '90213', coc, f'Mueble bajo de cocina con mesón de granito: {coc:.2f} m')
        r('Carpintería y vidrio', '90215', coc, f'Muebles altos de cocina MDF: {coc:.2f} m')
    else:
        r('Carpintería y vidrio', '90211', coc, f'Mueble bajo de cocina melamínico: {coc:.2f} m')
        r('Carpintería y vidrio', '90209', coc, f'Mesón posformado: {coc:.2f} m')
        r('Carpintería y vidrio', '90210', coc, f'Mueble alto de cocina: {coc:.2f} m')

    # 11 · Instalaciones hidrosanitarias
    r('Hidrosanitarias', '130303', 1 + 3 * nb, f'Agua fría: lavaplatos + {nb} × (lavamanos, inodoro, ducha)')
    r('Hidrosanitarias', '130307', 10.00 + 4 * (n - 1) + 4 * (nb - 1), 'Tubería de agua fría 1/2"')
    r('Hidrosanitarias', '130301', 1 + 2 * nb, f'Agua caliente: lavaplatos + {nb} × (lavamanos, ducha)')
    r('Hidrosanitarias', '130305', 6.00 + 4 * (n - 1) + 4 * (nb - 1), 'Tubería de agua caliente 1/2"')
    r('Hidrosanitarias', '130601', prog['calefones'], f'{prog["calefones"]} calefón(es) a gas 26 L instalado(s)')
    r('Hidrosanitarias', '14.0305', 1 + 2 * nb, 'Desagües de 50 mm')
    r('Hidrosanitarias', '14.0307', nb, 'Desagües de 110 mm de inodoros')
    r('Hidrosanitarias', '14.0303', 6.00, 'Colector PVC 110 hasta la caja de revisión: 6,00 m')
    r('Hidrosanitarias', '14.0401', 3.00, 'Ventilación PVC 50: 3,00 m')
    for k, m, cant in (('160103', 'Inodoro', nb), ('160108', 'Lavamanos empotrado', nb), ('160106', 'Grifería de lavamanos', nb),
                       ('160101', 'Ducha con mezcladora', nb), ('160109', 'Lavaplatos 1 pozo con grifería', u), ('160105', 'Accesorios de baño', nb)):
        r('Hidrosanitarias', k, cant, m)

    # 12 · Instalaciones eléctricas
    luz, toma = math.ceil(piso / 4) + 1, math.ceil(piso / 4)
    r('Eléctricas', '18.0202', luz, f'Puntos de iluminación: 1 cada 4 m² + 1 exterior = {luz}')
    r('Eléctricas', '18.0301', toma, f'Tomacorrientes: 1 cada 4 m² = {toma}')
    r('Eléctricas', '18.0304', u, 'Tomacorriente especial 220 V para la cocina (uno por unidad)')
    r('Eléctricas', '18.0406', u, 'Centro de carga (uno por unidad: cada una con su consumo)')
    r('Eléctricas', '18.0401', 2 + n, 'Breakers de 1 polo 16 A')
    r('Eléctricas', '18.0506', 1, 'Puesta a tierra con varilla copperweld')
    r('Eléctricas', '18.0101', 15.00, 'Acometida desde el medidor: 15,00 m')
    if acabado == 'lujo':
        r('Eléctricas', 'alexa', n, f'Casa inteligente: {n} parlante(s) Alexa de 5.ª generación')

    # 13 · Montaje y cierre
    r('Final', '190108', huella, f'Limpieza final: {huella:.2f} m²')
    return q, vanos


def precio(it, contenedor='max'):
    c = it['clave']
    if c == 'contenedor':
        t = '40HC' if '40' in it['memoria'] else '20'
        return (f'Contenedor {CONT[t]["nombre"]} usado', 'u', CONTENEDOR_USADO[contenedor], 1.0,
                f'321 (Byron, 30/10/2026): usado, $2.500 a $4.000 según estado; aquí {"el más caro" if contenedor == "max" else "el más barato" if contenedor == "min" else "$3.000, el valor fijo con el que 321 cotiza"}')
    if c == 'acero_321':
        return ('Estructura y refuerzos de tubo de acero, fabricados y montados por el fierrero de 321 (material + mano de obra)', 'kg',
                PRECIO_KG_321, 1.0, 'Costo real 321 (bodega 80 m²): ' + MEMORIA_KG_321)
    if c == 'cool_roof':
        return ('Pintura de techo frío IMPAC 5000 blanco, SRI 110, 2 manos', 'm2', round(COOL_ROOF_MATERIAL + COOL_ROOF_MO * F_CAMICON, 2), 1.0,
                f'Material: Kywi $22,73/gal con IVA, ficha IMPAC (1 m²/L a dos manos) = ${COOL_ROOF_MATERIAL:.2f}/m² · mano de obra y equipo: CAMICON rubro 80216 × IPCO')
    if c in CYPE:
        d, u, cd, fuente = CYPE[c]
        return d, u, cd, 1.0, fuente
    if c in APU:
        d, u, cd, fuente = APU[c]
        return d, u, cd, F_DAULE, fuente + ' · IPCO → SEP/26'
    if c == 'alexa':
        return 'Parlante inteligente Alexa 5.ª generación', 'u', ALEXA_KYWI, 1.0, 'Kywi, $82,41 con IVA (30/10/2026), sin IVA'
    d, u, cd = CAM[c]
    return d, u, cd, F_CAMICON, f'CAMICON OCT-DIC 2025 · rubro {c} · IPCO DIC/25 → SEP/26'


def presupuesto(m2, acabado, zona, contenedor='max', unidades=1, dorm_unidad=None, banos=None):
    q, vanos = cantidades(m2, acabado, zona, unidades=unidades, dorm_unidad=dorm_unidad, banos=banos)
    filas, total = [], 0.0
    for it in q:
        d, u, cd, f, fuente = precio(it, contenedor)
        pu = round(cd * f, 2)
        sub = round(pu * it['cantidad'], 2)
        total += sub
        filas.append({**it, 'descripcion': d, 'unidad': u, 'pu_hoy': pu, 'subtotal': sub, 'origen': fuente})
    # Sin transporte aquí (Byron, 30/10/2026): en la Costa el contenedor se compra en Guayaquil, junto al puerto, y en Quito
    # y valles en Quito; la obra se termina en el sitio. El flete a la obra (FLETE_CONTENEDOR) se cobra aparte según la ciudad.
    total = round(total, 2)
    mo = sum(f['subtotal'] * (lv.CAM_MO.get(f['clave'], 0.0) if f['origen'].startswith('CAMICON') else
                              lv.CAM_MO['5.0202'] if f['clave'] == 'acero_321' else 0.0) for f in filas)
    proyecto = round(total * (1 + INDIRECTOS), 2)           # costo del proyecto = directo + indirectos de 321
    precios = {u: round(proyecto * (1 + u), 2) for u in UTILIDAD}   # sin IVA (el catálogo se vende más IVA)
    # Costo de proyecto máximo por m² para que el precio sin IVA no pase el de la obra tradicional del mismo acabado.
    topes = {u: round(TOPE_PRECIO_M2[zona][acabado] / (1 + u), 2) for u in UTILIDAD}
    return {'m2': m2, 'acabado': acabado, 'zona': zona, 'contenedor': contenedor, 'filas': filas, 'vanos': vanos,
            'costo_directo': total, 'costo_proyecto': proyecto, 'proyecto_m2': round(proyecto / m2, 2), 'directo_m2': round(total / m2, 2),
            'precios': precios, 'topes': topes, 'mano_obra': round(mo, 2), 'catalogo': CATALOGO.get(m2, {}).get(acabado)}


def markdown(res):
    u0, u1 = UTILIDAD
    out = ['# 45 · Presupuesto por cantidades de los módulos de cargotectura (generado)', '',
           'Generado por `scripts/presupuesto/cargotectura.py` (sin IA). Método, fuentes y reglas: `docs/44-cotizar-cargotectura.md`.',
           f'CAMICON OCT-DIC 2025 × {F_CAMICON:.5f} (IPCO DIC/25 → SEP/26). Costo del proyecto = costo directo × (1 + {INDIRECTOS*100:.0f} % de indirectos: {INDIRECTOS_FUENTE}).',
           f'Precio = costo del proyecto × (1 + utilidad {u0*100:.0f}–{u1*100:.0f} %), **más IVA**. m² = área nominal del módulo (15, 30, 45, 60).',
           'Contenedor usado de $2.500 a $4.000 según estado: el costo se da con los dos; el tope se revisa con el de $4.000.', '',
           '## Resumen por m²', '',
           f'Tope de costo del proyecto por m² = valor oficial por m² de la obra tradicional del mismo acabado ÷ (1 + utilidad). {TOPE_FUENTE}.', '',
           f'| Módulo | Acabado | Región | Costo directo / m² | Costo del proyecto / m² (contenedor $2.500 → $4.000) | Tope ({u1*100:.0f} % → {u0*100:.0f} %) | ¿Dentro con $4.000? | Precio más IVA ({u0*100:.0f} % → {u1*100:.0f} %) | Catálogo hoy (más IVA) |',
           '|---|---|---|---|---|---|---|---|---|']
    for r in res:
        rmin = presupuesto(r['m2'], r['acabado'], r['zona'], 'min')
        t0, t1 = r['topes'][u0], r['topes'][u1]
        dentro = 'sí, con 30 %' if r['proyecto_m2'] <= t1 else 'solo con 20 %' if r['proyecto_m2'] <= t0 else '**no**'
        out.append(f'| {r["m2"]} m² | {r["acabado"]} | {r["zona"]} | {dinero(r["directo_m2"])} | {dinero(rmin["proyecto_m2"])} → **{dinero(r["proyecto_m2"])}** | '
                   f'{dinero(t1)} – {dinero(t0)} | {dentro} | {dinero(rmin["precios"][u0])} – {dinero(r["precios"][u1])} | {dinero(r["catalogo"]) if r["catalogo"] else "—"} |')
    out += ['']
    for r in res:
        if r['zona'] != 'sierra' and r['m2'] != 30:
            continue   # detalle: todos los tamaños en la Sierra y el de 30 m² en Costa y Oriente
        out += [f'## {r["m2"]} m² · {r["acabado"]} · {r["zona"]}', '',
                f'**Costo directo {dinero(r["costo_directo"])}** · costo del proyecto con indirectos {dinero(r["costo_proyecto"])} ({dinero(r["proyecto_m2"])}/m²) · precio {dinero(r["precios"][u0])} a {dinero(r["precios"][u1])} más IVA · mano de obra {dinero(r["mano_obra"])} · contenedor a $4.000', '',
                '| Capítulo | Rubro | Unidad | Cantidad | P. unit. hoy | Subtotal | Memoria de cálculo | Origen |', '|---|---|---|---|---|---|---|---|']
        for f in r['filas']:
            out.append(f'| {f["capitulo"]} | {f["descripcion"]} | {f["unidad"]} | {f["cantidad"]:.2f} | {dinero(f["pu_hoy"])} | {dinero(f["subtotal"])} | {f["memoria"]} | {f["origen"]} |')
        caps = {}
        for f in r['filas']:
            caps[f['capitulo']] = caps.get(f['capitulo'], 0) + f['subtotal']
        out += ['', '| Capítulo | Costo | $/m² | % |', '|---|---|---|---|'] + [f'| {c} | {dinero(v)} | {dinero(v/r["m2"])} | {v/r["costo_directo"]*100:.1f} % |' for c, v in caps.items()] + ['']
    out += ['## Sin precio con fuente (no están sumados)', '',
            '- Mosquiteros en ventanas (Costa y Oriente): CAMICON no tiene el rubro.',
            '- Imprimante IMPAC Sello bajo el techo frío: no hay precio publicado en tienda formal.',
            '- Frente al mar con salinidad alta: sistema C5 completo (Sa 2½ + epóxica + poliuretano), opción del modelo.',
            '- Aire acondicionado: si el cliente lo pide, la NEC-HS-EE exige cubierta R-3,5 (U ≤ 0,273) en espacios climatizados; se cotiza la mejora de aislamiento.',
            '- Permisos municipales, estudio de suelos y diseño: según el municipio y el terreno.',
            '- Galápagos: transporte marítimo y permisos del Consejo de Gobierno; se cotiza aparte.', '']
    return '\n'.join(out)


def exportar(res):
    """Datos para la página pública /proyectos/costos y para el informe PDF del director: todo sale de aquí (regla C)."""
    esc = []
    for r in res:
        # Precio único (Byron, 30/10/2026): contenedor a $3.000 y utilidad del 30 %, más IVA.
        rc = presupuesto(r['m2'], r['acabado'], r['zona'], 'cotizar')
        caps = {}
        for f in rc['filas']:
            caps[f['capitulo']] = caps.get(f['capitulo'], 0) + f['subtotal']
        tope = TOPE_PRECIO_M2[r['zona']][r['acabado']]
        precio = precio_321(r['m2'], r['acabado'], r['zona'], rc['costo_proyecto'])
        esc.append({
            'm2': r['m2'], 'acabado': r['acabado'], 'zona': r['zona'],
            'precio': round(precio, 2), 'precio_m2': round(precio / r['m2'], 2),
            'tope_precio_m2': tope, 'estado': 'debajo' if precio / r['m2'] <= tope else 'encima',
            'capitulos': [{'nombre': c, 'costo': round(v, 2), 'pct': round(v / rc['costo_directo'] * 100, 1)} for c, v in caps.items()],
            'catalogo': rc['catalogo'],
        })
    tiendas = json.loads((RAIZ / 'scripts/presupuesto/camicon-vs-tiendas.json').read_text(encoding='utf-8'))
    return {
        'generado': '2026-11-02',
        'reglas': {'descuento_mercado': DESCUENTO_MERCADO, 'precio_max_m2': PRECIO_MAX_M2, 'volumen': {'desde': VOLUMEN_DESDE, 'tope_m2': VOLUMEN_TOPE_M2}, 'flete_contenedor': FLETE_CONTENEDOR, 'iva': IVA,
                   'contenedor': CONTENEDOR_USADO, 'horas_grua': HORAS_GRUA, 'factor_ipco': round(F_CAMICON, 5)},
        'topes': TOPE_PRECIO_M2, 'topes_fuente': TOPE_FUENTE,
        'escenarios': esc,
        'tiendas': [t for t in tiendas if t.get('diferencia_pct') is not None],
    }


# Línea de productos de 321 (Byron, 30/10/2026). Más de 60 m²: proyecto a medida armado con estos mismos módulos.
PRODUCTOS = [
    {'id': 'm30-suite', 'nombre': 'Módulo 30 · 1 suite', 'detalle': 'Una suite de 30 m² con 1 dormitorio', 'm2': 30, 'unidades': 1, 'dorm_unidad': 1, 'banos': 1, 'usos': ['airbnb', 'glamping', 'hotel']},
    # Byron, 01/11/2026: sale el Módulo 30 de 2 suites de 15 y entra el Módulo 60 de 4 suites de 15.
    {'id': 'm60-4x15', 'nombre': 'Módulo 60 · 4 suites de 15', 'detalle': 'Cuatro suites estudio de 15 m², cada una con su baño y mesón de cocina', 'm2': 60, 'unidades': 4, 'dorm_unidad': 0, 'banos': None, 'usos': ['airbnb', 'glamping', 'hotel']},
    {'id': 'm60-2x30', 'nombre': 'Módulo 60 · 2 suites de 30', 'detalle': 'Dos suites de 30 m² con 1 dormitorio cada una', 'm2': 60, 'unidades': 2, 'dorm_unidad': 1, 'banos': None, 'usos': ['airbnb', 'glamping', 'hotel']},
    {'id': 's60-2d', 'nombre': 'Suite 60 · 2 dormitorios', 'detalle': 'Una suite de 60 m² con 2 dormitorios y 2 baños', 'm2': 60, 'unidades': 1, 'dorm_unidad': 2, 'banos': 2, 'usos': ['airbnb', 'glamping', 'hotel']},
    {'id': 's60-1d', 'nombre': 'Suite 60 · 1 dormitorio amplio', 'detalle': 'Una suite de 60 m² con 1 dormitorio y espacios amplios', 'm2': 60, 'unidades': 1, 'dorm_unidad': 1, 'banos': 1, 'usos': ['airbnb', 'glamping', 'hotel']},
    # Byron, 01/11/2026: casa, oficina y local comercial tienen sus propios módulos en la calculadora.
    {'id': 'c30-1d', 'nombre': 'Casa 30 · 1 dormitorio', 'detalle': 'Casa de 30 m² con dormitorio, baño, cocina y sala', 'm2': 30, 'unidades': 1, 'dorm_unidad': 1, 'banos': 1, 'usos': ['casa']},
    {'id': 'c60-2d', 'nombre': 'Casa 60 · 2 dormitorios', 'detalle': 'Casa de 60 m² con 2 dormitorios, 2 baños, cocina y sala', 'm2': 60, 'unidades': 1, 'dorm_unidad': 2, 'banos': 2, 'usos': ['casa']},
    {'id': 'c90-3d', 'nombre': 'Casa 90 · 3 dormitorios', 'detalle': 'Casa de 90 m² con 3 dormitorios, 2 baños, cocina y sala amplias', 'm2': 90, 'unidades': 1, 'dorm_unidad': 3, 'banos': 2, 'usos': ['casa']},
    {'id': 'c120-3d', 'nombre': 'Casa 120 · 3 dormitorios y estudio', 'detalle': 'Casa de 120 m² con 3 dormitorios, estudio, 2 baños y sala-comedor amplios', 'm2': 120, 'unidades': 1, 'dorm_unidad': 3, 'banos': 2, 'usos': ['casa']},
    {'id': 'o30', 'nombre': 'Oficina 30', 'detalle': 'Una oficina de 30 m² con baño y mesón', 'm2': 30, 'unidades': 1, 'dorm_unidad': 0, 'banos': 1, 'usos': ['oficina']},
    {'id': 'o60-2x30', 'nombre': 'Oficina 60 · 2 oficinas de 30', 'detalle': 'Dos oficinas de 30 m², cada una con su baño y su puerta', 'm2': 60, 'unidades': 2, 'dorm_unidad': 0, 'banos': None, 'usos': ['oficina']},
    {'id': 'o60', 'nombre': 'Oficina 60 abierta', 'detalle': 'Una oficina de 60 m² en planta libre, con baño y cocineta', 'm2': 60, 'unidades': 1, 'dorm_unidad': 0, 'banos': 1, 'usos': ['oficina']},
    {'id': 'l30', 'nombre': 'Local 30', 'detalle': 'Un local comercial de 30 m² con baño y mesón', 'm2': 30, 'unidades': 1, 'dorm_unidad': 0, 'banos': 1, 'usos': ['local']},
    {'id': 'l60-2x30', 'nombre': 'Local 60 · 2 locales de 30', 'detalle': 'Dos locales de 30 m², cada uno con su baño y su puerta a la calle', 'm2': 60, 'unidades': 2, 'dorm_unidad': 0, 'banos': None, 'usos': ['local']},
    {'id': 'l60-4x15', 'nombre': 'Local 60 · 4 locales de 15', 'detalle': 'Cuatro locales de 15 m² (cafetería, barbería, tienda…), cada uno con su baño', 'm2': 60, 'unidades': 4, 'dorm_unidad': 0, 'banos': None, 'usos': ['local']},
]


def exportar_productos():
    """Precio de la línea de productos para la calculadora de /proyectos (Byron, 30/10/2026): el m² de la construcción
    tradicional del mismo nivel menos 25 %, más IVA, por acabado y región. El costo y la ganancia no se publican: van en
    margenes() para 321."""
    out = []
    for p in PRODUCTOS:
        precios = {}
        for a in ACABADOS:
            precios[a] = {}
            for z in ('sierra', 'costa', 'oriente'):
                r = presupuesto(p['m2'], a, z, 'cotizar', p['unidades'], p['dorm_unidad'], p['banos'])
                precios[a][z] = {'precio': round(precio_321(p['m2'], a, z, r['costo_proyecto']), 2)}
                v = precio_volumen(p, precios[a][z]['precio'])
                if v:
                    precios[a][z]['volumen'] = v
        area_u = p['m2'] / p['unidades']
        out.append({**{k: p[k] for k in ('id', 'nombre', 'detalle', 'm2', 'unidades', 'usos')}, 'contenedores': len(MODULOS[p['m2']]),
                    'suites': [{'m2': area_u, 'dorm': p['dorm_unidad']}] * p['unidades'], 'precios': precios})
    return {'generado': '2026-11-02', 'descuento_mercado': DESCUENTO_MERCADO, 'precio_max_m2': PRECIO_MAX_M2, 'volumen': {'desde': VOLUMEN_DESDE, 'tope_m2': VOLUMEN_TOPE_M2}, 'flete_contenedor': FLETE_CONTENEDOR,
            'utilidad_extras': UTILIDAD_COTIZAR, 'indirectos': INDIRECTOS, 'iva': IVA, 'productos': out,
            'fuente': 'Presupuesto de 321 por partidas: cantidades de obra × CAMICON oct–dic 2025 (× IPCO), CYPE Ecuador, APU públicos y datos de 321'}


def precio_321(m2, acabado, zona, costo_proyecto):
    """Precio sin IVA: el m² de la construcción tradicional del mismo nivel − 25 %, como mucho $795/m²; si eso no cubre el costo
    + 20 %, costo + 20 % (el precio real; el precio por volumen va aparte, en precio_volumen)."""
    objetivo = min(TOPE_PRECIO_M2[zona][acabado] * (1 - DESCUENTO_MERCADO), PRECIO_MAX_M2) * m2
    return max(objetivo, costo_proyecto * (1 + UTILIDAD_MINIMA))


def precio_volumen(p, precio_uno):
    """Precio por unidad desde VOLUMEN_DESDE unidades, solo en VOLUMEN_PRODUCTOS y solo si una unidad pasa de $799/m²."""
    if p['id'] not in VOLUMEN_PRODUCTOS or precio_uno / p['m2'] <= VOLUMEN_TOPE_M2:
        return None
    return round(VOLUMEN_TOPE_M2 * p['m2'], 2)


def margenes():
    """Solo para 321 (no se publica): costo del proyecto, precio y ganancia de cada producto con la regla de mercado."""
    filas = []
    for p in PRODUCTOS:
        for a in ACABADOS:
            for z in ('sierra', 'costa', 'oriente'):
                r = presupuesto(p['m2'], a, z, 'cotizar', p['unidades'], p['dorm_unidad'], p['banos'])
                precio = precio_321(p['m2'], a, z, r['costo_proyecto'])
                filas.append({'id': p['id'], 'nombre': p['nombre'], 'acabado': a, 'zona': z, 'costo': r['costo_proyecto'],
                              'costo_m2': r['proyecto_m2'], 'precio': round(precio, 2), 'precio_m2': round(precio / p['m2'], 2),
                              'ganancia': round(precio - r['costo_proyecto'], 2), 'margen_pct': round((precio / r['costo_proyecto'] - 1) * 100, 1)})
                v = precio_volumen(p, round(precio, 2))
                if v:
                    filas.append({**filas[-1], 'nombre': f"{p['nombre']} (desde {VOLUMEN_DESDE} unidades)", 'precio': v, 'precio_m2': round(v / p['m2'], 2),
                                  'ganancia': round(v - r['costo_proyecto'], 2), 'margen_pct': round((v / r['costo_proyecto'] - 1) * 100, 1)})
    return filas


if __name__ == '__main__':
    res = [presupuesto(m2, a, z) for m2 in (15, 30, 45, 60, 90, 120) for a in ACABADOS for z in ('sierra', 'costa', 'oriente')]
    (RAIZ / 'docs/45-presupuesto-cargotectura.md').write_text(markdown(res), encoding='utf-8')
    (RAIZ / 'src/data/cargotectura-costos.json').write_text(json.dumps(exportar(res), ensure_ascii=False, indent=1), encoding='utf-8')
    (RAIZ / 'src/data/cargotectura-productos.json').write_text(json.dumps(exportar_productos(), ensure_ascii=False, indent=1), encoding='utf-8')
    m = margenes()
    lineas = ['# Márgenes de la línea de 321 (interno, no se publica)', '',
              f'Generado por `scripts/presupuesto/cargotectura.py`. Precio = m² de la construcción tradicional del mismo nivel − {DESCUENTO_MERCADO*100:.0f} % '
              f'(Byron, 30/10/2026); si eso no cubre costo + {UTILIDAD_MINIMA*100:.0f} %, costo + {UTILIDAD_MINIMA*100:.0f} %; costo = presupuesto por partidas con el contenedor a ${CONTENEDOR_USADO["cotizar"]:,.0f} y {INDIRECTOS*100:.0f} % de indirectos, '
              f'sin flete (el flete de ${FLETE_CONTENEDOR:,.0f} por contenedor se cobra aparte). {TOPE_FUENTE}.', '',
              '| Producto | Acabado | Región | Costo/m² | Precio/m² | Costo | Precio | Ganancia | Margen |', '|---|---|---|---|---|---|---|---|---|']
    for f in m:
        lineas.append(f"| {f['nombre']} | {f['acabado'].capitalize()} | {f['zona'].capitalize()} | {dinero(f['costo_m2'])} | {dinero(f['precio_m2'])} | {dinero(f['costo'])} | "
                      f"{dinero(f['precio'])} | {dinero(f['ganancia'])} | {f['margen_pct']:+.1f} % |")
    (RAIZ / 'docs/46-margenes-linea.md').write_text('\n'.join(lineas) + '\n', encoding='utf-8')
    for r in res:
        rmin = presupuesto(r['m2'], r['acabado'], r['zona'], 'min')
        t0, t1 = (r['topes'][u] for u in UTILIDAD)
        print(f"{r['m2']:>3} {r['acabado']:5} {r['zona']:8} directo/m2 {r['directo_m2']:7.2f}  proyecto/m2 {rmin['proyecto_m2']:7.2f}→{r['proyecto_m2']:7.2f}  tope {t1:6.2f}–{t0:6.2f}  "
              + ('OK30' if r['proyecto_m2'] <= t1 else 'OK20' if r['proyecto_m2'] <= t0 else 'PASA') + f"  precio s/IVA {rmin['precios'][UTILIDAD[0]]:9,.0f}–{r['precios'][UTILIDAD[1]]:9,.0f}  cat {r['catalogo'] or 0}")
