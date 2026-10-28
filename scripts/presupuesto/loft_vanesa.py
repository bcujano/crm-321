"""Presupuesto por cantidades de obra del loft de Vanesa Triana (anteproyecto 321, 2026-10-28). Sin IA: cuentas.

Diseño propuesto por 321 (lo aprueba Byron): casa de dos plantas tipo industrial en estructura metálica.
  · Planta baja social 6,00 × 3,00 = 18,00 m² (sala-comedor, cocina lineal completa, escalera metálica recta).
  · Planta alta privada 5,00 × 3,00 = 15,00 m² (dormitorio y baño completo), retirada 1,00 m: deja una terraza alta de
    1,00 × 3,00 = 3,00 m² sobre la planta baja.
  · Espacios sin cubrir (cuestan menos, se cobran igual): terraza en planta baja 6,00 × 2,00 = 12,00 m², balcón en
    voladizo 3,00 × 1,00 = 3,00 m², terraza alta 3,00 m². Total aprovechable 33 + 18 = 51 m².
  · Dos opciones que solo cambian altura y vidrio: MEDIO (2,70 m libres en ambas plantas, vidrio laminado 6 mm en
    aluminio) y PREMIUM (3,00 m libres en planta baja, ventanales de piso a techo en vidrio templado 10 mm).

Precios: costo directo de CAMICON (revista OCT-DIC 2025, Quito; semilla sql/004) y, donde CAMICON no tiene el rubro,
APU público verificado (apu_referencias). Todo se trae a SEP/2026 con el IPCO del INEC. Precio de venta = costo directo
× 1,5119 (factor real de 321: bodega 80 m², $14.347,83 sin IVA sobre $9.490 de costo) + IVA 15 %.

Uso: python3 scripts/presupuesto/loft_vanesa.py  → imprime el resumen y deja docs/40-presupuesto-loft-vanesa.md
"""
import json, math, re, sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
sys.dont_write_bytecode = True

# ── Índices INEC IPCO (boletín SEP/2026): índice general de la construcción ─────────────────────────────────────────
IPCO = {'SEP/25': round(316.92 / 1.0444, 2), 'DIC/25': 306.92, 'SEP/26': 316.92}   # SEP/25 = SEP/26 ÷ (1 + 4,44 % anual)
F_CAMICON = IPCO['SEP/26'] / IPCO['DIC/25']        # revista OCT-DIC 2025 → hoy
F_DAULE = IPCO['SEP/26'] / IPCO['SEP/25']          # APU Daule publicado SEP/2025 → hoy
FACTOR_VENTA = round(14347.83 / 9490, 4)           # 1,5119
IVA = 0.15

# ── Rubros CAMICON (código → descripción, unidad, costo directo OCT-DIC 2025), leídos de la semilla del repo ──────────
def camicon():
    s = (RAIZ / 'sql/004_seed_camicon.sql').read_text(encoding='utf-8')
    filas = re.findall(r"\('([^']*)', \d+, '(?:[^']|'')*', (?:NULL|'(?:[^']|'')*'), '((?:[^']|'')*)', '([^']*)', [\d.]+, [\d.]+, [\d.]+, ([\d.]+), 'CAMICON'", s)
    return {c: (d.replace("''", "'"), u, float(v)) for c, d, u, v in filas}

CAM = camicon()
APU_DAULE = {   # APU públicos verificados (scripts/apu): entidad, fecha, hoja, costo directo
    'madera_alistonada': ('SUMINISTRO E INSTALACION DE MADERA ALISTONADA EN PARED (incluye laca y sellador)', 'm2', 48.852,
                          'APU GAD Municipal de Daule, SEP/2025, hoja 97 (malecón Satélite La Aurora)'),
}


def kgm_rect(b, h, e):
    """kg/m de tubo rectangular de acero (sección bruta: b·h − (b−2e)(h−2e)), ρ = 7.850 kg/m³. Medidas en mm."""
    return round((b * h - (b - 2 * e) * (h - 2 * e)) * 7850 / 1e6, 3)


def kgm_c(h, b, e, pestana=12):
    """kg/m de perfil C abierto de steel frame (alma + 2 alas + 2 pestañas) × espesor, ρ = 7.850 kg/m³. mm."""
    return round((h + 2 * b + 2 * pestana) * e * 7850 / 1e6, 3)


def kgm_barra(d):
    return round(math.pi * (d / 1000) ** 2 / 4 * 7850, 3)


def cantidades(op):
    """Cantidades de obra con su memoria de cálculo. `op` = 'medio' | 'premium'."""
    hpb = 2.70 if op == 'medio' else 3.00     # altura libre planta baja
    hpa = 2.70                                # altura libre planta alta
    e = 0.20                                  # espesor de entrepiso (viga 100 mm + piso + holgura)
    q = []

    def r(cap, clave, cant, memoria, fuente='CAMICON'):
        q.append({'capitulo': cap, 'clave': clave, 'cantidad': round(cant, 2), 'memoria': memoria, 'fuente': fuente})

    # 1 · Preliminares
    r('Preliminares', '20207', 51.00, 'Limpieza: 18 PB + 12 terraza + 21 de holgura de obra = 51,00 m²')
    r('Preliminares', '20209', 30.00, 'Replanteo: huella PB 6,00×3,00 = 18,00 + terraza 6,00×2,00 = 12,00 → 30,00 m²')

    # 2 · Cimentación (predimensionamiento; lo valida el ingeniero estructural)
    n_pl = 8   # ejes x = 0 · 1,00 · 3,50 · 6,00 por 2 filas (y = 0 · 3,00)
    exc = n_pl * 0.90 * 0.90 * 1.00
    r('Cimentación', '40108', exc, f'Excavación de plintos: {n_pl} × 0,90 × 0,90 × 1,00 m = {exc:.2f} m³')
    r('Cimentación', '50130', n_pl * 0.80 * 0.80 * 0.05, f'Replantillo f\'c 140: {n_pl} × 0,80 × 0,80 × 0,05 = {n_pl*0.032:.3f} m³')
    r('Cimentación', '50127', n_pl * 0.80 * 0.80 * 0.25, f'Plintos f\'c 210: {n_pl} × 0,80 × 0,80 × 0,25 = {n_pl*0.16:.2f} m³')
    r('Cimentación', '50107', n_pl * 0.30 * 0.30 * 0.60, f'Pedestales f\'c 210: {n_pl} × 0,30 × 0,30 × 0,60 = {n_pl*0.054:.3f} m³')
    r('Cimentación', '6.0103', n_pl * 4 * 0.30 * 0.60, f'Encofrado de pedestales: {n_pl} × 4 caras × 0,30 × 0,60 = {n_pl*0.72:.2f} m²')
    riostra_m = 2 * 6.00 + 4 * 3.00
    r('Cimentación', '50132', riostra_m * 0.20 * 0.20, f'Riostras 0,20×0,20: (2×6,00 + 4×3,00) = {riostra_m:.2f} m × 0,04 = {riostra_m*0.04:.2f} m³')
    r('Cimentación', '6.0106', riostra_m * 2 * 0.20, f'Encofrado de riostras: {riostra_m:.2f} m × 2 caras × 0,20 = {riostra_m*0.4:.2f} m²')
    k12, k10, k8 = kgm_barra(12), kgm_barra(10), kgm_barra(8)
    acero_pl = n_pl * (2 * 6 * 0.75 * k12 + 4 * 1.20 * k12 + 4 * 1.00 * k8)
    acero_ri = riostra_m * 4 * k10 + (riostra_m / 0.20) * 0.70 * k8
    acero = (acero_pl + acero_ri) * 1.05
    r('Cimentación', '50201', acero, f'Acero de refuerzo: plintos {n_pl}×(parrilla 2×6 ϕ12 de 0,75 m + 4 ϕ12 de 1,20 m + 4 estribos ϕ8 de 1,00 m) '
      f'= {acero_pl:.1f} kg; riostras 4 ϕ10 × {riostra_m:.0f} m + estribos ϕ8 @0,20 de 0,70 m = {acero_ri:.1f} kg; '
      f'+5 % traslapes y desperdicio = {acero:.1f} kg (ϕ12 = {k12} kg/m, ϕ10 = {k10}, ϕ8 = {k8})')

    # 3 · Estructura metálica (tubos A-36). Pesos por metro calculados de la sección.
    t100 = kgm_rect(100, 100, 3); t106 = kgm_rect(100, 60, 3); t105 = kgm_rect(100, 50, 2)
    col = 8 * (hpb + e) + 6 * (hpa + 0.15)
    vig_ep = 2 * 6.00 + 4 * 3.00
    vigueta = 9 * 3.00 + 2 * 3.00
    cub_vig = 2 * (5.00 + 3.00)
    correas = 5 * 5.80
    balcon = 2 * 1.00 + 3.00 + 3 * 1.00
    zanca = 2 * math.hypot(3.75 if op == 'medio' else 4.00, hpb + e)
    peldanos = (16 if op == 'medio' else 17) * 0.80 * 0.25 * 0.003 * 7850
    placas = n_pl * 0.25 * 0.25 * 0.010 * 7850
    kg = (col * t100 + vig_ep * t106 + vigueta * t105 + cub_vig * t106 + correas * t105 + balcon * t106 + zanca * t106 + peldanos + placas)
    kg_tot = kg * 1.05
    r('Estructura metálica', '5.0202', kg_tot,
      f'Columnas tubo 100×100×3 ({t100} kg/m): 8×({hpb:.2f}+{e:.2f}) PB + 6×({hpa:.2f}+0,15) PA = {col:.2f} m · '
      f'vigas de entrepiso 100×60×3 ({t106} kg/m): 2×6,00 + 4×3,00 = {vig_ep:.2f} m · viguetas 100×50×2 ({t105} kg/m) @0,60: '
      f'9×3,00 + 2×3,00 (terraza alta) = {vigueta:.2f} m · vigas de cubierta 100×60×3: 2×(5,00+3,00) = {cub_vig:.2f} m · '
      f'correas 100×50×2: 5×5,80 = {correas:.2f} m · balcón 100×60×3: {balcon:.2f} m · escalera: 2 zancas 100×60×3 de '
      f'{zanca/2:.2f} m + {16 if op == "medio" else 17} peldaños de chapa 3 mm 0,80×0,25 ({peldanos:.1f} kg) · '
      f'{n_pl} placas base 250×250×10 ({placas:.1f} kg) = {kg:.1f} kg; +5 % conexiones y cartelas = {kg_tot:.1f} kg')
    area_pint = col * 0.40 + (vig_ep + cub_vig + balcon + zanca) * 0.32 + (vigueta + correas) * 0.30 + (16 if op == 'medio' else 17) * 0.40
    r('Estructura metálica', '80214', area_pint, f'Pintura anticorrosiva y esmalte: perímetro de tubos × longitud = {area_pint:.2f} m²')
    r('Estructura metálica', '100114', n_pl * 4, f'Anclajes mecánicos: {n_pl} placas × 4 = {n_pl*4} u')

    # 4 · Envolvente
    pared_pb = 2 * (6.00 + 3.00) * hpb
    pared_pa = 2 * (5.00 + 3.00) * hpa + 5.00 * 0.30 + 2 * 0.5 * 3.00 * 0.30
    if op == 'medio':
        vanos = {'PB ventanal corredizo a la terraza 3,00×2,40': 7.20, 'PB ventana de cocina 1,20×1,00': 1.20,
                 'PA puerta-ventana al balcón 1,80×2,40': 4.32, 'PA ventana del dormitorio 1,20×1,20': 1.44,
                 'PA ventana del baño 0,60×0,60': 0.36, 'PA puerta vidriada a la terraza alta 0,80×2,10': 1.68}
    else:
        vanos = {'PB ventanal de piso a techo 4,50×3,00': 13.50, 'PB ventana de cocina 1,20×1,00': 1.20,
                 'PA ventanal de piso a techo al balcón 2,40×2,70': 6.48, 'PA ventana del dormitorio 1,20×1,20': 1.44,
                 'PA ventana del baño 0,60×0,60': 0.36, 'PA puerta vidriada a la terraza alta 0,90×2,10': 1.89}
    puerta = 0.90 * 2.10
    m_vanos = sum(vanos.values())
    neta = pared_pb + pared_pa - m_vanos - puerta
    mem_pared = (f'PB 2×(6,00+3,00)×{hpb:.2f} = {pared_pb:.2f} + PA 2×(5,00+3,00)×{hpa:.2f} + muro alto 5,00×0,30 + 2 triángulos '
                 f'0,5×3,00×0,30 = {pared_pa:.2f} − vanos {m_vanos:.2f} − puerta 0,90×2,10 = {neta:.2f} m²')
    kg_sf = (pared_pb + pared_pa) * 3.24 * kgm_c(89, 41, 0.93)
    r('Envolvente', '100101', kg_sf, f'Steel frame perimetral: montantes @0,40 + soleras = 3,24 m por m² de muro × '
      f'{kgm_c(89,41,0.93)} kg/m (C 89×41×0,93 con pestañas de 12) × {pared_pb+pared_pa:.2f} m² brutos = {kg_sf:.1f} kg')
    r('Envolvente', '100103', neta, f'OSB 11,1 mm exterior: {mem_pared}')
    r('Envolvente', '100115', neta, 'Aislamiento lana de vidrio 5 cm: mismo muro neto')
    r('Envolvente', 'madera_alistonada', neta, 'Revestimiento exterior de madera alistonada (laca y sellador incluidos): mismo muro neto', 'APU')
    banio_moj = (1.60 + 2.00) * hpa
    seco = neta - banio_moj
    r('Envolvente', '100107', seco, f'Cara interior gypsum + pintura: muro neto {neta:.2f} − muros del baño {banio_moj:.2f} = {seco:.2f} m²')

    # 5 · Divisiones interiores (baño PA 1,60 × 2,00)
    div = (1.60 + 2.00) * hpa
    r('Divisiones', '100102', div * 3.24 * kgm_c(89, 35, 0.70), f'Steel frame interior del baño: (1,60+2,00)×{hpa:.2f} = {div:.2f} m² × 3,24 m/m² × C 89×35×0,70 ({kgm_c(89,35,0.70)} kg/m)')
    r('Divisiones', '100111', div * 2, f'Gypsum + cerámica zona húmeda: cara interior de muros del baño {div:.2f} + cara húmeda del muro exterior {banio_moj:.2f} = {div*2:.2f} m²')
    r('Divisiones', '100107', div, f'Gypsum + pintura: cara del dormitorio de la división del baño = {div:.2f} m²')
    r('Divisiones', '80202', 2.40 * 0.60, 'Cerámica de salpicadero en cocina: 2,40 × 0,60 = 1,44 m²')

    # 6 · Pisos y entrepiso
    r('Pisos', '70302', 18.00 + 12.00, 'Contrapiso 8 cm con malla: PB 18,00 + terraza 12,00 = 30,00 m²')
    r('Pisos', '80113', 18.00, 'Porcelanato 50×50 en PB social: 18,00 m²')
    r('Pisos', '80109', 12.00, 'Encementado exterior de la terraza de PB: 6,00 × 2,00 = 12,00 m²')
    r('Pisos', '100105', 15.00, 'Entrepiso OSB 18,3 mm: 5,00 × 3,00 = 15,00 m²')
    r('Pisos', '80112', 15.00 - 3.20, 'Piso flotante 8 mm en dormitorio: 15,00 − baño 3,20 = 11,80 m²')
    r('Pisos', '8.0304', 3.20, 'Impermeabilización de entrepiso en baño: 1,60 × 2,00 = 3,20 m²')
    r('Pisos', '80107', 3.20, 'Cerámica de piso en baño: 3,20 m²')
    r('Pisos', '50114', 3.00, 'Terraza alta: losa 8 cm sobre placa colaborante 1,00 × 3,00 = 3,00 m²')
    r('Pisos', '8.0301', 3.00, 'Impermeabilización de la terraza alta: 3,00 m²')
    r('Pisos', '80109', 3.00, 'Encementado de la terraza alta: 3,00 m²')
    r('Pisos', '80115', 3.00, 'Balcón: piso de tablón de seike 3,00 × 1,00 = 3,00 m²')

    # 7 · Cubierta y cielo raso
    cub = (5.00 + 0.80) * (3.00 + 0.80) * math.sqrt(1 + 0.10 ** 2)
    r('Cubierta', '120102', cub, f'Galvalume 0,45 mm a un agua 10 %: (5,00+0,80 aleros) × (3,00+0,80) × 1,005 = {cub:.2f} m²')
    r('Cubierta', '100115', 15.00, 'Aislamiento lana de vidrio bajo cubierta: 15,00 m²')
    r('Cubierta', '110104', 15.00 * 1.005, 'Cielo raso PVC tipo duela (planta alta): 15,00 × 1,005 = 15,08 m²')
    r('Cubierta', '14.0303', 2 * (hpb + e + hpa + 0.30), f'Bajantes PVC 110 mm: 2 × ({hpb:.2f}+{e:.2f}+{hpa:.2f}+0,30) = {2*(hpb+e+hpa+0.3):.2f} m')

    # 8 · Carpintería y vidrio
    if op == 'medio':
        r('Carpintería y vidrio', '9.0105', 7.20 + 4.32 + 1.68, 'Mamparas de vidrio laminado 6 mm en aluminio: 7,20 + 4,32 + 1,68 = 13,20 m²')
        r('Carpintería y vidrio', '9.0118', 1.20 + 1.44, 'Ventanas de aluminio con vidrio flotado 6 mm: 1,20 + 1,44 = 2,64 m²')
    else:
        r('Carpintería y vidrio', '9.0106', 13.50 + 6.48 + 1.89, 'Mamparas de vidrio templado 10 mm de piso a techo: 13,50 + 6,48 + 1,89 = 21,87 m²')
        r('Carpintería y vidrio', '9.0118', 1.20 + 1.44, 'Ventanas de aluminio con vidrio flotado 6 mm: 1,20 + 1,44 = 2,64 m²')
    r('Carpintería y vidrio', '9.0121', 0.36, 'Ventana proyectable del baño 0,60 × 0,60 = 0,36 m²')
    r('Carpintería y vidrio', '90222', 1, 'Puerta principal lacada con marco: 1 u')
    r('Carpintería y vidrio', '90217', 1, 'Puerta del baño 0,70 m con marco: 1 u')
    r('Carpintería y vidrio', '90201', 1, 'Cerradura de baño: 1 u')
    r('Carpintería y vidrio', '9.0103', 0.90 * 1.90, 'Cortina de ducha vidrio templado 8 mm: 0,90 × 1,90 = 1,71 m²')
    r('Carpintería y vidrio', '9.0108', 3.00 + 2 * 1.00 + 3.00 + 1.00 + (3.75 if op == 'medio' else 4.00),
      f'Pasamano de hierro con mangón de madera: balcón 3,00+2×1,00 + terraza alta 3,00+1,00 + escalera {3.75 if op=="medio" else 4.00:.2f} m')
    r('Carpintería y vidrio', '90207', 1.50 * 2.40, 'Clóset MDF laminado (frente): 1,50 × 2,40 = 3,60 m²')
    r('Carpintería y vidrio', '90213', 2.40, 'Mueble bajo de cocina con mesón de granito: 2,40 m')
    r('Carpintería y vidrio', '90215', 1.80, 'Muebles altos de cocina MDF: 1,80 m')

    # 9 · Instalaciones hidrosanitarias y aparatos
    r('Hidrosanitarias', '130303', 4, 'Puntos de agua fría: lavaplatos, lavamanos, inodoro, ducha = 4')
    r('Hidrosanitarias', '130301', 3, 'Puntos de agua caliente: lavaplatos, lavamanos, ducha = 3')
    r('Hidrosanitarias', '130307', 15.00, 'Tubería de agua fría 1/2": recorrido medidor → PB → PA = 15,00 m')
    r('Hidrosanitarias', '130305', 10.00, 'Tubería de agua caliente 1/2": calefón → cocina y baño = 10,00 m')
    r('Hidrosanitarias', '14.0305', 3, 'Puntos de desagüe 50 mm: lavaplatos, lavamanos, ducha = 3')
    r('Hidrosanitarias', '14.0307', 1, 'Punto de desagüe 110 mm: inodoro = 1')
    r('Hidrosanitarias', '14.0303', 10.00, 'Bajante y colector de aguas servidas PVC 110 mm hasta la caja de revisión = 10,00 m')
    r('Hidrosanitarias', '14.0401', 6.00, 'Ventilación sanitaria PVC 50 mm = 6,00 m')
    r('Hidrosanitarias', '130601', 1, 'Calefón a gas 26 L instalado: 1 u')
    r('Hidrosanitarias', '160103', 1, 'Inodoro: 1 u')
    r('Hidrosanitarias', '160108', 1, 'Lavamanos empotrado: 1 u')
    r('Hidrosanitarias', '160113', 1, 'Mezcladora de lavamanos: 1 u')
    r('Hidrosanitarias', '160101', 1, 'Ducha con mezcladora: 1 u')
    r('Hidrosanitarias', '160109', 1, 'Lavaplatos de 1 pozo con grifería: 1 u')
    r('Hidrosanitarias', '160105', 1, 'Juego de accesorios de baño: 1')

    # 10 · Eléctricas (manguera de polietileno, como la bodega)
    r('Eléctricas', '18.0202', 5 + 4 + 3, 'Puntos de iluminación: PB 5 + PA 4 + exteriores 3 = 12')
    r('Eléctricas', '18.0301', 6 + 5, 'Tomacorrientes: PB 6 + PA 5 = 11')
    r('Eléctricas', '18.0304', 1, 'Tomacorriente especial 220 V (cocina de inducción): 1')
    r('Eléctricas', '18.0408', 1, 'Centro de carga 8 puntos: 1')
    r('Eléctricas', '18.0401', 5, 'Breakers 1 polo 16 A: 5')
    r('Eléctricas', '18.0403', 1, 'Breaker 2 polos 32 A: 1')
    r('Eléctricas', '18.0506', 1, 'Puesta a tierra: varilla copperweld con conector = 1')

    # 11 · Final
    r('Final', '190108', 51.00, 'Limpieza final de obra: 51,00 m² aprovechables')
    r('Final', '3.0603', exc, f'Desalojo de material excavado (volqueta, 10 km): {exc:.2f} m³')
    return q, vanos


def precio(item):
    if item['fuente'] == 'APU':
        desc, unidad, cd, fuente = APU_DAULE[item['clave']]
        return desc, unidad, cd, F_DAULE, fuente + f' · IPCO SEP/25 {IPCO["SEP/25"]} → SEP/26 {IPCO["SEP/26"]}'
    desc, unidad, cd = CAM[item['clave']]
    return desc, unidad, cd, F_CAMICON, f'CAMICON OCT-DIC 2025 · rubro {item["clave"]} · IPCO DIC/25 {IPCO["DIC/25"]} → SEP/26 {IPCO["SEP/26"]}'


SIN_PRECIO = [
    ('Canal de agua lluvia galvanizado', 'm', 5.80, 'Sin rubro en CAMICON ni en los APU verificados: precio de proveedor'),
    ('Transporte de materiales al km 7 vía Nono', 'glb', 1, 'Los precios de CAMICON son puestos en Quito urbano: cotizar el flete'),
    ('Acometidas de agua, luz y desagüe hasta la obra', 'glb', 1, 'A cargo de la cliente según el Catálogo 321 (no incluido)'),
]


def presupuesto(op):
    q, vanos = cantidades(op)
    filas, total = [], 0.0
    for it in q:
        desc, unidad, cd, f, fuente = precio(it)
        pu = round(cd * f, 2)
        sub = round(pu * it['cantidad'], 2)
        total += sub
        filas.append({**it, 'descripcion': desc, 'unidad': unidad, 'costo_fuente': cd, 'pu_hoy': pu, 'subtotal': sub, 'origen': fuente})
    total = round(total, 2)
    venta = round(total * FACTOR_VENTA, 2)
    return {'opcion': op, 'filas': filas, 'vanos': vanos, 'costo_directo': total, 'precio_sin_iva': venta,
            'iva': round(venta * IVA, 2), 'precio_con_iva': round(venta * (1 + IVA), 2)}


def dinero(n):
    return f'${n:,.2f}'.replace(',', 'X').replace('.', ',').replace('X', '.')


def markdown(res):
    out = ['# 40 · Presupuesto por cantidades de obra · loft de Vanesa Triana (anteproyecto, 2026-10-28)', '',
           'Generado por `scripts/presupuesto/loft_vanesa.py` (sin IA). Diseño, método y supuestos en el encabezado del script.',
           f'Factores: CAMICON OCT-DIC 2025 × {F_CAMICON:.5f} (IPCO DIC/25 → SEP/26) · APU Daule SEP/2025 × {F_DAULE:.5f} · '
           f'venta = costo directo × {FACTOR_VENTA} (factor real de 321) · IVA 15 %.', '']
    for r in res:
        out += [f'## Opción {r["opcion"].upper()}', '',
                f'**Costo directo {dinero(r["costo_directo"])}** · precio sin IVA {dinero(r["precio_sin_iva"])} · IVA {dinero(r["iva"])} · '
                f'**precio con IVA {dinero(r["precio_con_iva"])}** · {dinero(r["precio_con_iva"]/33)}/m² cerrado · {dinero(r["precio_con_iva"]/51)}/m² aprovechable', '',
                '| Capítulo | Rubro | Unidad | Cantidad | P. unit. hoy | Subtotal | Memoria de cálculo | Origen |', '|---|---|---|---|---|---|---|---|']
        for f in r['filas']:
            out.append(f'| {f["capitulo"]} | {f["descripcion"]} | {f["unidad"]} | {f["cantidad"]:.2f} | {dinero(f["pu_hoy"])} | {dinero(f["subtotal"])} | {f["memoria"]} | {f["origen"]} |')
        caps = {}
        for f in r['filas']:
            caps[f['capitulo']] = caps.get(f['capitulo'], 0) + f['subtotal']
        out += ['', '| Capítulo | Costo directo | % |', '|---|---|---|'] + [f'| {c} | {dinero(v)} | {v/r["costo_directo"]*100:.1f} % |' for c, v in caps.items()] + ['']
    out += ['## Sin precio con fuente (no están sumados)', ''] + [f'- {a}: {c} {u}. {m}.' for a, u, c, m in SIN_PRECIO]
    return '\n'.join(out) + '\n'


if __name__ == '__main__':
    res = [presupuesto('medio'), presupuesto('premium')]
    (RAIZ / 'docs/40-presupuesto-loft-vanesa.md').write_text(markdown(res), encoding='utf-8')
    for r in res:
        caps = {}
        for f in r['filas']:
            caps[f['capitulo']] = caps.get(f['capitulo'], 0) + f['subtotal']
        print(r['opcion'].upper(), json.dumps({k: round(v, 2) for k, v in caps.items()}, ensure_ascii=False))
        print('  costo', r['costo_directo'], 'venta s/IVA', r['precio_sin_iva'], 'IVA', r['iva'], 'con IVA', r['precio_con_iva'],
              '| /33', round(r['precio_con_iva'] / 33, 2), '/51', round(r['precio_con_iva'] / 51, 2))
