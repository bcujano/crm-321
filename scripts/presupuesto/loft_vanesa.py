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
    # La revista repite 9 códigos (160101-160109: grifería y aparatos sanitarios, y luego tubería HG). Se queda la primera
    # aparición (grifería), que es la que usa este presupuesto; la tubería HG no se usa.
    out = {}
    for c, d, u, v in filas:
        out.setdefault(c, (d.replace("''", "'"), u, float(v)))
    return out

CAM = camicon()


def camicon_mo():
    """Parte de mano de obra de cada rubro CAMICON (columna mano de obra ÷ costo directo de la semilla)."""
    s = (RAIZ / 'sql/004_seed_camicon.sql').read_text(encoding='utf-8')
    filas = re.findall(r"\('([^']*)', \d+, '(?:[^']|'')*', (?:NULL|'(?:[^']|'')*'), '(?:[^']|'')*', '[^']*', [\d.]+, ([\d.]+), [\d.]+, ([\d.]+), 'CAMICON'", s)
    out = {}
    for c, mo, cd in filas:   # primera aparición, igual que camicon()
        out.setdefault(c, float(mo) / float(cd) if float(cd) else 0.0)
    return out

CAM_MO = camicon_mo()


def camicon_cols():
    s = (RAIZ / 'sql/004_seed_camicon.sql').read_text(encoding='utf-8')
    filas = re.findall(r"\('([^']*)', \d+, '(?:[^']|'')*', (?:NULL|'(?:[^']|'')*'), '(?:[^']|'')*', '[^']*', ([\d.]+), ([\d.]+), ([\d.]+), [\d.]+, 'CAMICON'", s)
    out = {}
    for c, mat, mo, eq in filas:
        out.setdefault(c, (float(mat), float(mo), float(eq)))
    return out

CAM_COL = camicon_cols()

# ── Material a precio REAL de tienda en Ecuador (Byron, 29/10: «sal de CAMICON, busca en el mundo real»). Precio sin IVA
# (el IVA de compras es crédito tributario): tienda ÷ 1,15 cuando la tienda lo incluye. El rubro queda = material real +
# mano de obra CAMICON al jornal 321 + equipo CAMICON. Consulta del 29/10/2026. Lo que no está aquí sigue con CAMICON.
_SI = lambda p: p / 1.15
PLANCHA = 1.22 * 2.44
REAL = {
    '100103': (_SI(23.13) / PLANCHA * 1.10 * 1.05, 'OSB 11,1 mm Edimca $23,13 la plancha 1,22 × 2,44 (promart.ec) +10 % desperdicio +5 % fijaciones'),
    '100105': (_SI(38.24) / PLANCHA * 1.10 * 1.05, 'OSB 18,3 mm Edimca $38,24 la plancha (promart.ec) +10 % desperdicio +5 % fijaciones'),
    '100119': (_SI(16.11) / 2.0 * 1.05 * 1.05, 'Panel EPS 5 cm 2,00 × 1,00 Termopanel $16,11 (kywi.com.ec) +5 % desperdicio +5 % fijación'),
    '120101': (_SI(22.10) / (0.92 * 2.85) * 1.05, 'Super Techo galvalume 0,30 mm 1 × 3 m $22,10 (kywi.com.ec), ancho útil 0,92 y traslape 0,15 m, +5 % tornillos'),
    '160103': (_SI(51.82) + 10.00, 'Inodoro Edesa Campeón $51,82 (megahierro.com) + $10 de llave angular, manguera y sello (supuesto)'),
    '160108': (_SI(10.84) + 6.00, 'Lavamanos Edesa Andes $10,84 (megahierro.com) + $6 de sifón y anclajes (supuesto)'),
    '130601': (_SI(169.99) + 20.00, 'Calefón a gas Continental 20 L $169,99 (kywi.com.ec) + $20 de válvula y conexiones (supuesto)'),
    '160109': (_SI(16.85) + _SI(15.50) + 5.00, 'Fregadero 1 pozo CM Sinks $16,85 (megahierro.com) + llave Edesa Shelby $15,50 (kywi.com.ec) + $5 de sifón'),
    '90217': (_SI(63.90) + _SI(12.90) + 12.00, 'Puerta Palace 70 × 200 Dimfer $63,90 + marco pino $12,90 (promart.ec) + $12 de bisagras y cerradura'),
    '90222': (_SI(221.00) + _SI(12.90) + 25.00, 'Puerta exterior Alcalá 75 × 200 Dimfer $221 + marco $12,90 (promart.ec) + $25 de cerradura'),
    '80107': (_SI(7.21) * 1.08 + 2.50, 'Cerámica Graiman 30 × 30 $7,21/m² (megahierro.com) +8 % desperdicio + $2,50 de pegante y porcelana'),
}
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


def acero_bodega():
    """Precio real por kg de la estructura de la bodega 321 (fierrero, material + mano de obra, $4.000 en DIC/2025).
    Bodega 8 × 10 m, muros de 2,50 m (bajo) a 3,00 m (alto), pendiente hacia el lado de 10 m. Tubo 100×60.
    Se mide con el mismo criterio que las cabañas. El espesor no se conoce: se toman las variantes y se usa la que da
    el precio por kg MÁS ALTO (menos kg para los mismos $4.000), para no cotizar por debajo del costo."""
    col = 5 * 2.50 + 5 * 3.00 + 2 * 2.75                   # 5 columnas por cada lado de 10 m (@2,50) + 2 intermedias en los de 8 m
    perim = 2 * 10.00 + 2 * 8.00                            # vigas perimetrales
    vigas = 3 * math.hypot(8.00, 0.50)                      # 3 vigas intermedias de cubierta sobre 8 m con 0,50 m de desnivel
    correas = 9 * 10.00                                     # correas @1,00 m a lo largo de 10 m
    girts = (2 * 10.00 * 2.75 + 2 * 8.00 * 2.75) / 0.90     # correas de fachada @0,90 m
    estructura = col + perim + vigas + correas
    var = {
        'tubo 100×60×3 sin correas de fachada': estructura * kgm_rect(100, 60, 3),
        'tubo 100×60×2 sin correas de fachada': estructura * kgm_rect(100, 60, 2),
        'tubo 100×60×2 con correas de fachada': (estructura + girts) * kgm_rect(100, 60, 2),
    }
    var = {k: round(v * 1.05, 1) for k, v in var.items()}
    peor = min(var, key=var.get)
    pkg = round(4000 / var[peor], 2)
    hoy = round(pkg * 252.37 / 253.50, 2)                    # IPCO perfiles estructurales DIC/25 → SEP/26
    memoria = (f'Bodega 8×10: columnas {col:.2f} m + perimetrales {perim:.2f} + vigas de cubierta {vigas:.2f} + correas {correas:.2f} = '
               f'{estructura:.2f} m de tubo; variantes (+5 %): ' + ' · '.join(f'{k} {v} kg (${4000/v:.2f}/kg)' for k, v in var.items()) +
               f'. Se usa la de MÁS precio por kg: {peor} → ${pkg}/kg en DIC/2025 → ${hoy}/kg hoy (IPCO perfiles 253,50 → 252,37).')
    return hoy, memoria


PRECIO_KG_321, MEMORIA_KG_321 = acero_bodega()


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


def cantidades_20k():
    """Versión diseñada para el presupuesto de la cliente: $20.000 con IVA por cabaña → costo directo máximo
    $20.000 ÷ 1,15 ÷ 1,5119 = $11.503,07. Sistema de la bodega de 321 (tubo 100×60, galvalume corrugado, OSB visto,
    cubierta vista, instalaciones vistas) + lo mínimo para habitar: aislamiento, baño y cocina completos y compactos.
    Mismas plantas: PB social 6,00 × 3,00 = 18 m², PA privada 5,00 × 3,00 = 15 m² (sin terraza alta), terraza de
    PB 6,00 × 2,00 = 12 m² encementada y balcón 3,00 × 0,90 = 2,70 m². Alturas 2,40 m libres (estándar de cabaña)."""
    hpb = hpa = 2.40
    e = 0.15
    q = []

    def r(cap, clave, cant, memoria, fuente='CAMICON'):
        fuente = '321' if clave == 'acero_321' else fuente
        q.append({'capitulo': cap, 'clave': clave, 'cantidad': round(cant, 2), 'memoria': memoria, 'fuente': fuente})

    r('Preliminares', '20207', 33.00, 'Limpieza: huella 18 + terraza 12 + 3 de holgura = 33,00 m²')
    r('Preliminares', '20209', 30.00, 'Replanteo: 18 + 12 = 30,00 m²')
    n = 8
    exc = n * 0.70 * 0.70 * 0.60
    r('Cimentación', '40108', exc, f'Excavación: {n} plintos × 0,70 × 0,70 × 0,60 = {exc:.2f} m³')
    r('Cimentación', '50130', n * 0.60 * 0.60 * 0.05, f'Replantillo: {n} × 0,60 × 0,60 × 0,05 = {n*0.018:.3f} m³')
    r('Cimentación', '50127', n * 0.60 * 0.60 * 0.25, f'Plintos con dado (placa base anclada al dado): {n} × 0,60 × 0,60 × 0,25 = {n*0.09:.2f} m³')
    rm = 2 * 6.00 + 4 * 3.00
    r('Cimentación', '50132', rm * 0.15 * 0.20, f'Riostras 0,15×0,20: {rm:.0f} m × 0,03 = {rm*0.03:.2f} m³')
    r('Cimentación', '6.0106', rm * 2 * 0.20, f'Encofrado de riostras: {rm:.0f} × 2 × 0,20 = {rm*0.4:.2f} m²')
    k10, k8 = kgm_barra(10), kgm_barra(8)
    ac = (n * 2 * 5 * 0.55 * k10 + rm * 4 * k10 + (rm / 0.25) * 0.60 * k8) * 1.05
    r('Cimentación', '50201', ac, f'Acero: plintos {n}×(parrilla 2×5 ϕ10 de 0,55 m) + riostras 4 ϕ10 × {rm:.0f} m + estribos ϕ8 @0,25 de 0,60 m, +5 % = {ac:.1f} kg')

    # Mismo tubo que la bodega 321 (100×60×2, el caso que da el precio por kg más alto): estructura al costo real de 321.
    t106, t105, t5025 = kgm_rect(100, 60, 2), kgm_rect(100, 50, 2), kgm_rect(50, 25, 1.5)
    col = 6 * (hpb + e) + 4 * (hpa + 0.15) + 2 * (hpb + e)
    vig = 2 * 6.00 + 3 * 3.00
    vigueta = 8 * 3.00
    cubv = 2 * (5.00 + 3.00)
    correas = 4 * 5.60
    balcon = 2 * 0.90 + 3.00
    zanca = 2 * math.hypot(3.30, hpb + e)
    peld = 14 * 0.80 * 0.25 * 0.003 * 7850
    placas = n * 0.20 * 0.20 * 0.008 * 7850
    kg = (col + vig + cubv + balcon + zanca) * t106 + (vigueta + correas) * t105 + peld + placas
    kg *= 1.05
    r('Estructura metálica', 'acero_321', kg, f'Tubo 100×60×2 ({t106} kg/m) en columnas {col:.2f} m (8 en PB, 4 suben a PA), vigas {vig:.2f} m, cubierta {cubv:.2f} m, '
      f'balcón {balcon:.2f} m y zancas {zanca:.2f} m · tubo 100×50×2 ({t105} kg/m) en viguetas @0,60 {vigueta:.2f} m y correas {correas:.2f} m · '
      f'14 peldaños de chapa 3 mm ({peld:.1f} kg) · {n} placas 200×200×8 ({placas:.1f} kg) · +5 % conexiones = {kg:.1f} kg')
    area_p = col * 0.32 + (vig + cubv + balcon + zanca) * 0.32 + (vigueta + correas) * 0.30 + 14 * 0.40
    r('Estructura metálica', '80214', area_p, f'Anticorrosivo y esmalte: {area_p:.2f} m² de superficie de tubo')
    r('Estructura metálica', '100114', n * 4, f'Anclajes: {n} × 4 = {n*4} u')

    pared = 2 * (6.00 + 3.00) * hpb + 2 * (5.00 + 3.00) * hpa + 5.00 * 0.30 + 2 * 0.5 * 3.00 * 0.30
    vanos = {'PB puerta-ventana corrediza a la terraza 2,40×2,10': 5.04, 'PB ventana de cocina 1,00×1,00': 1.00,
             'PA puerta-ventana al balcón 1,50×2,10': 3.15, 'PA ventana del dormitorio 1,50×1,20': 1.80, 'PA ventana del baño 0,60×0,60': 0.36}
    neta = pared - sum(vanos.values()) - 0.90 * 2.10
    kg_g = pared * (1 / 0.90) * t5025
    r('Envolvente', 'acero_321', kg_g, f'Correas de fachada tubo 50×25×1,5 ({t5025} kg/m) @0,90 m: {pared:.2f} m² brutos ÷ 0,90 = {pared/0.9:.2f} m = {kg_g:.1f} kg')
    r('Envolvente', '120102', neta, f'Galvalume corrugado 0,45 en fachadas (rubro de cubierta galvalume, mismo material y fijación): muros {pared:.2f} − vanos {sum(vanos.values()):.2f} − puerta 1,89 = {neta:.2f} m²')
    r('Envolvente', '100115', neta, 'Aislamiento lana de vidrio 5 cm: mismo muro neto')
    banio = (1.40 + 1.80) * hpa
    r('Envolvente', '100103', neta - banio, f'OSB 11,1 mm interior visto: {neta:.2f} − muros del baño {banio:.2f} = {neta-banio:.2f} m²')

    div = (1.40 + 1.80) * hpa
    r('Divisiones', '100102', div * 3.24 * kgm_c(89, 35, 0.70), f'Steel frame del baño 1,40 × 1,80: ({1.40+1.80:.2f})×{hpa:.2f} = {div:.2f} m² × 3,24 m/m² × {kgm_c(89,35,0.70)} kg/m')
    r('Divisiones', '100111', 1.40 * 2.00 + 1.80 * 2.00 + 0.90 * 2.00, 'Gypsum + cerámica solo en la zona de ducha y lavamanos: (1,40 + 1,80 + 0,90) × 2,00 = 8,20 m²')
    r('Divisiones', '100103', div * 2 + banio - 8.20, f'OSB visto en el resto del baño y la cara del dormitorio: {div*2+banio-8.2:.2f} m²')
    r('Divisiones', '80202', 2.00 * 0.60, 'Cerámica de salpicadero de cocina: 2,00 × 0,60 = 1,20 m²')

    r('Pisos', '70302', 18.00 + 12.00, 'Contrapiso 8 cm con malla: PB 18 + terraza 12 = 30,00 m²')
    r('Pisos', '70305', 18.00 + 12.00, 'Masillado con endurecedor de cuarzo (acabado industrial) en PB y terraza: 30,00 m²')
    r('Pisos', '100105', 15.00, 'Entrepiso OSB 18,3 mm (piso visto lacado en PA): 5,00 × 3,00 = 15,00 m²')
    r('Pisos', '8.0304', 1.40 * 1.80, 'Impermeabilización del piso del baño: 1,40 × 1,80 = 2,52 m²')
    r('Pisos', '80107', 1.40 * 1.80, 'Cerámica de piso en baño: 2,52 m²')
    r('Pisos', '80115', 3.00 * 0.90, 'Balcón: tablón de seike 3,00 × 0,90 = 2,70 m²')

    cub = (5.00 + 0.60) * (3.00 + 0.60) * math.sqrt(1 + 0.10 ** 2) + 1.00 * 3.60
    r('Cubierta', '120102', cub, f'Galvalume 0,45 a un agua: (5,00+0,60)×(3,00+0,60)×1,005 + franja de PB sin planta alta 1,00×3,60 = {cub:.2f} m²')
    r('Cubierta', '100115', 18.00, 'Aislamiento bajo cubierta (cubierta vista, sin cielo falso): 15 + 3 = 18,00 m²')
    r('Cubierta', '14.0303', 2 * (hpb + e + hpa + 0.30), f'Bajantes PVC 110: 2 × {hpb+e+hpa+0.30:.2f} m')

    r('Carpintería y vidrio', '9.0105', 5.04 + 3.15, 'Puertas-ventana corredizas vidrio laminado 6 mm: 5,04 + 3,15 = 8,19 m²')
    r('Carpintería y vidrio', '9.0116', 1.00 + 1.80, 'Ventanas corredizas aluminio y vidrio 6 mm: 1,00 + 1,80 = 2,80 m²')
    r('Carpintería y vidrio', '9.0121', 0.36, 'Ventana proyectable del baño: 0,36 m²')
    r('Carpintería y vidrio', '90222', 1, 'Puerta principal con marco: 1 u')
    r('Carpintería y vidrio', '90217', 1, 'Puerta del baño 0,70 m con marco: 1 u')
    r('Carpintería y vidrio', '9.0109', 3.00 + 2 * 0.90 + 3.30, 'Pasamanos de tubo 2" con anticorrosivo: balcón 4,80 + escalera 3,30 = 8,10 m')
    r('Carpintería y vidrio', '90211', 2.00, 'Mueble bajo de cocina melamínico: 2,00 m')
    r('Carpintería y vidrio', '90209', 2.00, 'Mesón posformado: 2,00 m')
    r('Carpintería y vidrio', '90210', 1.20, 'Mueble alto de cocina melamínico: 1,20 m')

    for clave, cant, mem in [('130303', 4, 'Agua fría: lavaplatos, lavamanos, inodoro, ducha'), ('130301', 3, 'Agua caliente: lavaplatos, lavamanos, ducha'),
                             ('130307', 12.00, 'Tubería agua fría 1/2": 12,00 m'), ('130305', 8.00, 'Tubería agua caliente 1/2": 8,00 m'),
                             ('14.0305', 3, 'Desagües 50 mm: lavaplatos, lavamanos, ducha'), ('14.0307', 1, 'Desagüe 110 mm: inodoro'),
                             ('14.0303', 8.00, 'Bajante y colector PVC 110: 8,00 m'), ('14.0401', 5.00, 'Ventilación PVC 50: 5,00 m'),
                             ('130601', 1, 'Calefón a gas 26 L instalado'), ('160103', 1, 'Inodoro'), ('160108', 1, 'Lavamanos empotrado'),
                             ('160106', 1, 'Grifería de lavamanos'), ('160101', 1, 'Ducha con mezcladora'), ('160109', 1, 'Lavaplatos 1 pozo con grifería'),
                             ('160105', 1, 'Accesorios de baño')]:
        r('Hidrosanitarias', clave, cant, mem)
    for clave, cant, mem in [('18.0202', 4 + 3 + 2, 'Iluminación: PB 4 + PA 3 + exterior 2 = 9'), ('18.0301', 5 + 4, 'Tomacorrientes: PB 5 + PA 4 = 9'),
                             ('18.0304', 1, 'Tomacorriente especial 220 V cocina'), ('18.0406', 1, 'Centro de carga 4 puntos'),
                             ('18.0401', 3, 'Breakers 1 polo 16 A'), ('18.0403', 1, 'Breaker 2 polos 32 A'), ('18.0506', 1, 'Puesta a tierra')]:
        r('Eléctricas', clave, cant, mem)
    r('Final', '190108', 33.00, 'Limpieza final: 33,00 m²')
    r('Final', '3.0603', exc, f'Desalojo de excavación: {exc:.2f} m³')
    return q, vanos



def cantidades_20k_altillo():
    """ALTILLO: un solo volumen de 6,00 × 3,00 (18 m²) con altillo interior de 5,00 × 3,00 = 15 m² bajo cubierta a un agua
    (en el sentido de 6 m: 1,40 m libres en el lado bajo, 2,60 m en el alto). Baño y cocina en planta baja; el altillo es el
    dormitorio (cama en el lado bajo). Resto igual que la versión 20k de dos plantas.
    Versión diseñada para el presupuesto de la cliente: $20.000 con IVA por cabaña → costo directo máximo
    $20.000 ÷ 1,15 ÷ 1,5119 = $11.503,07. Sistema de la bodega de 321 (tubo 100×60, galvalume corrugado, OSB visto,
    cubierta vista, instalaciones vistas) + lo mínimo para habitar: aislamiento, baño y cocina completos y compactos.
    Mismas plantas: PB social 6,00 × 3,00 = 18 m², PA privada 5,00 × 3,00 = 15 m² (sin terraza alta), terraza de
    PB 6,00 × 2,00 = 12 m² encementada y balcón 3,00 × 0,90 = 2,70 m². Alturas 2,40 m libres (estándar de cabaña)."""
    hpb = 2.40
    hpa = 2.00            # altura libre media del altillo (1,40 → 2,60)
    e = 0.15
    q = []

    def r(cap, clave, cant, memoria, fuente='CAMICON'):
        fuente = '321' if clave == 'acero_321' else fuente
        q.append({'capitulo': cap, 'clave': clave, 'cantidad': round(cant, 2), 'memoria': memoria, 'fuente': fuente})

    r('Preliminares', '20207', 33.00, 'Limpieza: huella 18 + terraza 12 + 3 de holgura = 33,00 m²')
    r('Preliminares', '20209', 30.00, 'Replanteo: 18 + 12 = 30,00 m²')
    n = 8
    exc = n * 0.70 * 0.70 * 0.60
    r('Cimentación', '40108', exc, f'Excavación: {n} plintos × 0,70 × 0,70 × 0,60 = {exc:.2f} m³')
    r('Cimentación', '50130', n * 0.60 * 0.60 * 0.05, f'Replantillo: {n} × 0,60 × 0,60 × 0,05 = {n*0.018:.3f} m³')
    r('Cimentación', '50127', n * 0.60 * 0.60 * 0.25, f'Plintos con dado (placa base anclada al dado): {n} × 0,60 × 0,60 × 0,25 = {n*0.09:.2f} m³')
    rm = 2 * 6.00 + 4 * 3.00
    r('Cimentación', '50132', rm * 0.15 * 0.20, f'Riostras 0,15×0,20: {rm:.0f} m × 0,03 = {rm*0.03:.2f} m³')
    r('Cimentación', '6.0106', rm * 2 * 0.20, f'Encofrado de riostras: {rm:.0f} × 2 × 0,20 = {rm*0.4:.2f} m²')
    k10, k8 = kgm_barra(10), kgm_barra(8)
    ac = (n * 2 * 5 * 0.55 * k10 + rm * 4 * k10 + (rm / 0.25) * 0.60 * k8) * 1.05
    r('Cimentación', '50201', ac, f'Acero: plintos {n}×(parrilla 2×5 ϕ10 de 0,55 m) + riostras 4 ϕ10 × {rm:.0f} m + estribos ϕ8 @0,25 de 0,60 m, +5 % = {ac:.1f} kg')

    # Mismo tubo que la bodega 321 (100×60×2, el caso que da el precio por kg más alto): estructura al costo real de 321.
    t106, t105, t5025 = kgm_rect(100, 60, 2), kgm_rect(100, 50, 2), kgm_rect(50, 25, 1.5)
    col = 4 * (hpb + e + 1.40) + 4 * (hpb + e + 2.60)   # 8 columnas de piso a cubierta (4 en el lado bajo, 4 en el alto)
    vig = 2 * 5.00 + 3 * 3.00   # vigas del entrepiso del altillo
    vigueta = 8 * 3.00
    cubv = 2 * math.hypot(6.00, 1.20) + 2 * 3.00   # vigas de cubierta inclinada
    correas = 4 * 5.60
    balcon = 2 * 0.90 + 3.00
    zanca = 2 * math.hypot(3.30, hpb + e)
    peld = 14 * 0.80 * 0.25 * 0.003 * 7850
    placas = n * 0.20 * 0.20 * 0.008 * 7850
    kg = (col + vig + cubv + balcon + zanca) * t106 + (vigueta + correas) * t105 + peld + placas
    kg *= 1.05
    r('Estructura metálica', 'acero_321', kg, f'Tubo 100×60×2 ({t106} kg/m) en columnas {col:.2f} m (8 en PB, 4 suben a PA), vigas {vig:.2f} m, cubierta {cubv:.2f} m, '
      f'balcón {balcon:.2f} m y zancas {zanca:.2f} m · tubo 100×50×2 ({t105} kg/m) en viguetas @0,60 {vigueta:.2f} m y correas {correas:.2f} m · '
      f'14 peldaños de chapa 3 mm ({peld:.1f} kg) · {n} placas 200×200×8 ({placas:.1f} kg) · +5 % conexiones = {kg:.1f} kg')
    area_p = col * 0.32 + (vig + cubv + balcon + zanca) * 0.32 + (vigueta + correas) * 0.30 + 14 * 0.40
    r('Estructura metálica', '80214', area_p, f'Anticorrosivo y esmalte: {area_p:.2f} m² de superficie de tubo')
    r('Estructura metálica', '100114', n * 4, f'Anclajes: {n} × 4 = {n*4} u')

    pared = 2 * 6.00 * (hpb + e + (1.40 + 2.60) / 2) + 3.00 * (hpb + e + 1.40) + 3.00 * (hpb + e + 2.60)   # un volumen: muros de 3,95 a 5,15 m
    vanos = {'PB puerta-ventana corrediza a la terraza 2,40×2,10': 5.04, 'PB ventana de cocina 1,00×1,00': 1.00,
             'Altillo puerta-ventana al balcón 1,20×2,10 (lado alto)': 2.52, 'Altillo ventana 1,50×0,80 (lado bajo)': 1.20, 'PA ventana del baño 0,60×0,60': 0.36}
    neta = pared - sum(vanos.values()) - 0.90 * 2.10
    kg_g = pared * (1 / 0.90) * t5025
    r('Envolvente', 'acero_321', kg_g, f'Correas de fachada tubo 50×25×1,5 ({t5025} kg/m) @0,90 m: {pared:.2f} m² brutos ÷ 0,90 = {pared/0.9:.2f} m = {kg_g:.1f} kg')
    r('Envolvente', '120102', neta, f'Galvalume corrugado 0,45 en fachadas (rubro de cubierta galvalume, mismo material y fijación): muros {pared:.2f} − vanos {sum(vanos.values()):.2f} − puerta 1,89 = {neta:.2f} m²')
    r('Envolvente', '100115', neta, 'Aislamiento lana de vidrio 5 cm: mismo muro neto')
    banio = (1.40 + 1.80) * hpb   # baño en planta baja
    r('Envolvente', '100103', neta - banio, f'OSB 11,1 mm interior visto: {neta:.2f} − muros del baño {banio:.2f} = {neta-banio:.2f} m²')

    div = (1.40 + 1.80) * hpb
    r('Divisiones', '100102', div * 3.24 * kgm_c(89, 35, 0.70), f'Steel frame del baño 1,40 × 1,80 (en PB): ({1.40+1.80:.2f})×{hpb:.2f} = {div:.2f} m² × 3,24 m/m² × {kgm_c(89,35,0.70)} kg/m')
    r('Divisiones', '100111', 1.40 * 2.00 + 1.80 * 2.00 + 0.90 * 2.00, 'Gypsum + cerámica solo en la zona de ducha y lavamanos: (1,40 + 1,80 + 0,90) × 2,00 = 8,20 m²')
    r('Divisiones', '100103', div * 2 + banio - 8.20, f'OSB visto en el resto del baño y la cara del dormitorio: {div*2+banio-8.2:.2f} m²')
    r('Divisiones', '80202', 2.00 * 0.60, 'Cerámica de salpicadero de cocina: 2,00 × 0,60 = 1,20 m²')

    r('Pisos', '70302', 18.00 + 12.00, 'Contrapiso 8 cm con malla: PB 18 + terraza 12 = 30,00 m²')
    r('Pisos', '70305', 18.00 + 12.00, 'Masillado con endurecedor de cuarzo (acabado industrial) en PB y terraza: 30,00 m²')
    r('Pisos', '100105', 15.00, 'Piso del altillo OSB 18,3 mm visto: 5,00 × 3,00 = 15,00 m²')
    r('Pisos', '80107', 1.40 * 1.80, 'Cerámica de piso en baño: 2,52 m²')
    r('Pisos', '80115', 3.00 * 0.90, 'Balcón: tablón de seike 3,00 × 0,90 = 2,70 m²')

    cub = (6.00 + 0.60) * (3.00 + 0.60) * math.sqrt(1 + 0.20 ** 2)
    r('Cubierta', '120102', cub, f'Galvalume 0,45 a un agua (pendiente 20 %): (6,00+0,60)×(3,00+0,60)×1,020 = {cub:.2f} m²')
    r('Cubierta', '100115', 18.00, 'Aislamiento bajo cubierta (cubierta vista, sin cielo falso): 15 + 3 = 18,00 m²')
    r('Cubierta', '14.0303', 2 * (hpb + e + hpa + 0.30), f'Bajantes PVC 110: 2 × {hpb+e+hpa+0.30:.2f} m')

    r('Carpintería y vidrio', '9.0105', 5.04 + 2.52, 'Puertas-ventana corredizas vidrio laminado 6 mm: 5,04 + 2,52 = 7,56 m²')
    r('Carpintería y vidrio', '9.0116', 1.00 + 1.20, 'Ventanas corredizas: 1,00 + 1,20 = 2,20 m²')
    r('Carpintería y vidrio', '9.0121', 0.36, 'Ventana proyectable del baño: 0,36 m²')
    r('Carpintería y vidrio', '90222', 1, 'Puerta principal con marco: 1 u')
    r('Carpintería y vidrio', '90217', 1, 'Puerta del baño 0,70 m con marco: 1 u')
    r('Carpintería y vidrio', '9.0109', 3.00 + 2 * 0.90 + 3.30, 'Pasamanos de tubo 2" con anticorrosivo: balcón 4,80 + escalera 3,30 = 8,10 m')
    r('Carpintería y vidrio', '90211', 2.00, 'Mueble bajo de cocina melamínico: 2,00 m')
    r('Carpintería y vidrio', '90209', 2.00, 'Mesón posformado: 2,00 m')
    r('Carpintería y vidrio', '90210', 1.20, 'Mueble alto de cocina melamínico: 1,20 m')

    for clave, cant, mem in [('130303', 4, 'Agua fría: lavaplatos, lavamanos, inodoro, ducha'), ('130301', 3, 'Agua caliente: lavaplatos, lavamanos, ducha'),
                             ('130307', 8.00, 'Tubería agua fría 1/2": 8,00 m (todo en PB)'), ('130305', 5.00, 'Tubería agua caliente 1/2": 5,00 m'),
                             ('14.0305', 3, 'Desagües 50 mm: lavaplatos, lavamanos, ducha'), ('14.0307', 1, 'Desagüe 110 mm: inodoro'),
                             ('14.0303', 6.00, 'Colector PVC 110: 6,00 m'), ('14.0401', 5.00, 'Ventilación PVC 50: 5,00 m'),
                             ('130601', 1, 'Calefón a gas 26 L instalado'), ('160103', 1, 'Inodoro'), ('160108', 1, 'Lavamanos empotrado'),
                             ('160106', 1, 'Grifería de lavamanos'), ('160101', 1, 'Ducha con mezcladora'), ('160109', 1, 'Lavaplatos 1 pozo con grifería'),
                             ('160105', 1, 'Accesorios de baño')]:
        r('Hidrosanitarias', clave, cant, mem)
    for clave, cant, mem in [('18.0202', 4 + 3 + 2, 'Iluminación: PB 4 + PA 3 + exterior 2 = 9'), ('18.0301', 5 + 4, 'Tomacorrientes: PB 5 + PA 4 = 9'),
                             ('18.0304', 1, 'Tomacorriente especial 220 V cocina'), ('18.0406', 1, 'Centro de carga 4 puntos'),
                             ('18.0401', 3, 'Breakers 1 polo 16 A'), ('18.0403', 1, 'Breaker 2 polos 32 A'), ('18.0506', 1, 'Puesta a tierra')]:
        r('Eléctricas', clave, cant, mem)
    r('Final', '190108', 33.00, 'Limpieza final: 33,00 m²')
    r('Final', '3.0603', exc, f'Desalojo de excavación: {exc:.2f} m³')
    return q, vanos

def cantidades_20k_una_planta():
    """Misma especificación de la versión 20k, en UNA planta de 33 m² (6,60 × 5,00): sin entrepiso, sin escalera y
    sin balcón. Terraza 6,60 × 2,00 = 13,20 m² encementada. Altura libre 2,40 m (2,70 en la cumbrera)."""
    h = 2.40
    q = []

    def r(cap, clave, cant, memoria, fuente='CAMICON'):
        fuente = '321' if clave == 'acero_321' else fuente
        q.append({'capitulo': cap, 'clave': clave, 'cantidad': round(cant, 2), 'memoria': memoria, 'fuente': fuente})

    r('Preliminares', '20207', 50.00, 'Limpieza: 33 + terraza 13,20 + holgura = 50,00 m²')
    r('Preliminares', '20209', 46.20, 'Replanteo: 33 + 13,20 = 46,20 m²')
    n = 9
    exc = n * 0.70 * 0.70 * 0.60
    r('Cimentación', '40108', exc, f'Excavación: {n} plintos (ejes 3 × 3) × 0,70 × 0,70 × 0,60 = {exc:.2f} m³')
    r('Cimentación', '50130', n * 0.018, f'Replantillo: {n} × 0,60 × 0,60 × 0,05 = {n*0.018:.3f} m³')
    r('Cimentación', '50127', n * 0.09, f'Plintos: {n} × 0,60 × 0,60 × 0,25 = {n*0.09:.2f} m³')
    rm = 3 * 6.60 + 3 * 5.00
    r('Cimentación', '50132', rm * 0.03, f'Riostras 0,15×0,20: {rm:.1f} m × 0,03 = {rm*0.03:.2f} m³')
    r('Cimentación', '6.0106', rm * 0.4, f'Encofrado de riostras: {rm:.1f} × 0,40 = {rm*0.4:.2f} m²')
    k10, k8 = kgm_barra(10), kgm_barra(8)
    ac = (n * 2 * 5 * 0.55 * k10 + rm * 4 * k10 + (rm / 0.25) * 0.60 * k8) * 1.05
    r('Cimentación', '50201', ac, f'Acero de plintos y riostras, +5 % = {ac:.1f} kg')
    # Mismo tubo que la bodega 321 (100×60×2, el caso que da el precio por kg más alto): estructura al costo real de 321.
    t106, t105, t5025 = kgm_rect(100, 60, 2), kgm_rect(100, 50, 2), kgm_rect(50, 25, 1.5)
    col = n * (h + 0.30)
    vigas = 3 * 6.60 + 3 * 5.00
    correas = 6 * 7.20
    kg = ((col + vigas) * t106 + correas * t105 + n * 0.20 * 0.20 * 0.008 * 7850) * 1.05
    r('Estructura metálica', 'acero_321', kg, f'Tubo 100×60×2: columnas {n}×{h+0.30:.2f} = {col:.2f} m + vigas 3×6,60 + 3×5,00 = {vigas:.2f} m · tubo 100×50×2: correas 6×7,20 = {correas:.2f} m · placas · +5 % = {kg:.1f} kg')
    ap = (col + vigas) * 0.32 + correas * 0.30
    r('Estructura metálica', '80214', ap, f'Anticorrosivo y esmalte: {ap:.2f} m²')
    r('Estructura metálica', '100114', n * 4, f'Anclajes: {n*4} u')
    pared = 2 * (6.60 + 5.00) * h + 6.60 * 0.50 + 2 * 0.5 * 5.00 * 0.50
    vanos = {'Puerta-ventana corrediza a la terraza 2,40×2,10': 5.04, 'Ventana de cocina 1,00×1,00': 1.00,
             'Ventana del dormitorio 1,50×1,20': 1.80, 'Ventana del baño 0,60×0,60': 0.36}
    neta = pared - sum(vanos.values()) - 1.89
    r('Envolvente', 'acero_321', pared / 0.90 * t5025, f'Correas de fachada 50×25×1,5 @0,90: {pared:.2f} ÷ 0,90 × {t5025} = {pared/0.9*t5025:.1f} kg')
    r('Envolvente', '120102', neta, f'Galvalume corrugado en fachadas: {pared:.2f} − vanos {sum(vanos.values()):.2f} − puerta 1,89 = {neta:.2f} m²')
    r('Envolvente', '100115', neta, 'Aislamiento lana de vidrio 5 cm: mismo muro neto')
    banio = (1.40 + 1.80) * h
    r('Envolvente', '100103', neta - banio, f'OSB interior visto: {neta-banio:.2f} m²')
    div = (1.40 + 1.80) * h + 3.00 * h
    r('Divisiones', '100102', div * 3.24 * kgm_c(89, 35, 0.70), f'Steel frame interior: baño (1,40+1,80)×{h} + división del dormitorio 3,00×{h} = {div:.2f} m²')
    r('Divisiones', '100111', 8.20, 'Gypsum + cerámica en ducha y lavamanos: 8,20 m²')
    r('Divisiones', '100103', div * 2 + banio - 8.20, f'OSB visto en el resto de divisiones: {div*2+banio-8.2:.2f} m²')
    r('Divisiones', '90217', 1, 'Puerta del dormitorio 0,70 m: 1 u')
    r('Divisiones', '80202', 1.20, 'Salpicadero de cocina: 1,20 m²')
    r('Pisos', '70302', 33.00 + 13.20, 'Contrapiso 8 cm: 33 + 13,20 = 46,20 m²')
    r('Pisos', '70305', 33.00 + 13.20, 'Masillado con endurecedor de cuarzo: 46,20 m²')
    r('Pisos', '8.0304', 2.52, 'Impermeabilización del piso del baño: 2,52 m²')
    r('Pisos', '80107', 2.52, 'Cerámica de piso del baño: 2,52 m²')
    cub = 7.20 * 5.60 * math.sqrt(1 + 0.10 ** 2)
    r('Cubierta', '120102', cub, f'Galvalume a un agua: 7,20 × 5,60 × 1,005 = {cub:.2f} m²')
    r('Cubierta', '100115', 33.00, 'Aislamiento bajo cubierta vista: 33,00 m²')
    r('Cubierta', '14.0303', 2 * (h + 0.50), f'Bajantes PVC 110: 2 × {h+0.5:.2f} m')
    r('Carpintería y vidrio', '9.0105', 5.04, 'Puerta-ventana corrediza vidrio laminado 6 mm: 5,04 m²')
    r('Carpintería y vidrio', '9.0116', 2.80, 'Ventanas corredizas: 1,00 + 1,80 = 2,80 m²')
    r('Carpintería y vidrio', '9.0121', 0.36, 'Ventana proyectable del baño: 0,36 m²')
    r('Carpintería y vidrio', '90222', 1, 'Puerta principal: 1 u')
    r('Carpintería y vidrio', '90217', 1, 'Puerta del baño: 1 u')
    r('Carpintería y vidrio', '90211', 2.00, 'Mueble bajo de cocina: 2,00 m')
    r('Carpintería y vidrio', '90209', 2.00, 'Mesón posformado: 2,00 m')
    r('Carpintería y vidrio', '90210', 1.20, 'Mueble alto: 1,20 m')
    for clave, cant, mem in [('130303', 4, 'Agua fría'), ('130301', 3, 'Agua caliente'), ('130307', 10.00, 'Tubería fría 1/2"'),
                             ('130305', 6.00, 'Tubería caliente 1/2"'), ('14.0305', 3, 'Desagües 50'), ('14.0307', 1, 'Desagüe 110'),
                             ('14.0303', 8.00, 'Colector PVC 110'), ('14.0401', 4.00, 'Ventilación 50'), ('130601', 1, 'Calefón 26 L'),
                             ('160103', 1, 'Inodoro'), ('160108', 1, 'Lavamanos'), ('160106', 1, 'Grifería lavamanos'), ('160101', 1, 'Ducha'),
                             ('160109', 1, 'Lavaplatos'), ('160105', 1, 'Accesorios de baño')]:
        r('Hidrosanitarias', clave, cant, mem)
    for clave, cant, mem in [('18.0202', 8, 'Iluminación: 6 interiores + 2 exteriores'), ('18.0301', 9, 'Tomacorrientes'),
                             ('18.0304', 1, 'Especial 220 V cocina'), ('18.0406', 1, 'Centro de carga 4 puntos'),
                             ('18.0401', 3, 'Breakers 16 A'), ('18.0403', 1, 'Breaker 32 A'), ('18.0506', 1, 'Puesta a tierra')]:
        r('Eléctricas', clave, cant, mem)
    r('Final', '190108', 46.20, 'Limpieza final: 46,20 m²')
    r('Final', '3.0603', exc, f'Desalojo: {exc:.2f} m³')
    return q, vanos


def cantidades_cabana(nivel, mejoras=None):
    """Propuesta para Vanesa según sus requisitos (referencia: casa industrial de dos niveles, estructura negra vista).
    PB social 6,00 × 3,00 = 18 m² · PA privada 5,00 × 3,00 = 15 m² con baño completo · terraza de PB 6,00 × 2,00 = 12 m² ·
    balcón · altura estándar 2,70 m libres (Byron). Sistema de la bodega 321: tubo 100×60×2 al costo real de 321.
      BASE    → dentro de su presupuesto: fachada de galvalume corrugado negro, OSB visto, vidrio laminado 6 mm corredizo,
                piso industrial de cuarzo, cubierta vista con aislamiento.
      PREMIUM → el look de la referencia: PB de 3,00 m, ventanal de PB de piso a techo en vidrio templado 10 mm,
                fachada principal de madera alistonada y balcón de 3,00 × 1,20 (resto como la base).
      TOTAL   → la referencia completa (solo para comparar): además ventanales templados en PA, madera en las 4 fachadas,
                porcelanato, piso flotante, cielo de duela, mesón de granito, cortina de vidrio.
    Mejoras sueltas: cantidades_cabana('base', ['altura', 'vidrio_pb', 'vidrio', 'madera_frente', 'madera', 'acabados', 'balcon'])"""
    prem = nivel == 'premium'
    # Definición final (Byron, 29/10): 1. galvalume + aislamiento + OSB, económico · 2. fibrocemento madera/liso, económico que
    # parezca caro, 1,5 baños · 3. alta gama como la referencia: madera real, PB 3 m, ventanal templado, 1,5 baños.
    PAQUETES = {'basica': ['ahorro', 'fachada_galv', 'sin_balcon', 'sin_terraza', 'sin_cocina', 'sin_calefon', 'piso_simple', 'ventanas_minimas'],
                'base': ['ahorro', 'fibro_mixto', 'medio_bano'],
                'plus': ['ahorro', 'fibro_mixto', 'medio_bano', 'altura', 'vidrio_pb', 'balcon', 'flotante', 'negro_mate', 'sin_jaladeras', 'mampara', 'cisterna', 'chimenea'],      # 'linea_electrica' (rubro opcional de 350 m) quedó fuera del precio: Byron, 5/11      # Media Plus (5/11): Media + PB 3,00 m + ventanal templado + balcón 1,20
                'premium': ['ahorro', 'altura', 'vidrio_pb', 'balcon', 'medio_bano', 'madera'],
                'total': ['altura', 'vidrio', 'madera', 'acabados', 'balcon', 'medio_bano']}
    M = set(mejoras if mejoras is not None else PAQUETES.get(nivel, []))
    alt, vid, mad, aca, bal = ('altura' in M), ('vidrio' in M), ('madera' in M), ('acabados' in M), ('balcon' in M)
    vpb, mfr = ('vidrio_pb' in M) and not vid, ('madera_frente' in M) and not mad
    aho = 'ahorro' in M
    flot, nmate, nojal, mamp = ('flotante' in M), ('negro_mate' in M), ('sin_jaladeras' in M), ('mampara' in M) and not ('acabados' in M)

    def nm(clave):
        # Media Plus (Byron, 5/11): grifería negro mate en ambos baños, ducha y cocina. Rubros de precio real propios para no tocar las otras opciones.
        if nmate and clave in NM_MAPA:
            return NM_MAPA[clave]
        return clave, 'CAMICON'
    sbal, ster, sais, sosb, scoc, scal, psim, vmin = (x in M for x in ('sin_balcon', 'sin_terraza', 'sin_aislamiento', 'sin_osb', 'sin_cocina', 'sin_calefon', 'piso_simple', 'ventanas_minimas'))
    # Altura útil mínima en Quito: 2,40 m en espacios habitables (RTAU Tomo 2, 2024, §1.3.2; baños 2,20 m).
    hpb = 3.00 if alt else (2.40 if aho else 2.70)
    hpa = 2.40 if aho else 2.70
    galv = '120101' if aho else '120102'          # galvalume prepintado 0,40 (negro) en vez de 0,45 natural
    aisl = '100119' if aho else '100115'          # EPS 5 cm en vez de lana de vidrio 5 cm
    e = 0.15
    q = []

    def r(cap, clave, cant, memoria, fuente='CAMICON'):
        fuente = '321' if clave == 'acero_321' else ('APU' if clave in APU_DAULE else fuente)
        q.append({'capitulo': cap, 'clave': clave, 'cantidad': round(cant, 2), 'memoria': memoria, 'fuente': fuente})

    r('Preliminares', '20207', 21.00 if ster else 33.00, 'Limpieza: huella 18 + 3 de holgura = 21,00 m²' if ster else 'Limpieza: huella 18 + terraza 12 + 3 de holgura = 33,00 m²')
    r('Preliminares', '20209', 18.00 if ster else 30.00, 'Replanteo: 18,00 m²' if ster else 'Replanteo: 18 + 12 = 30,00 m²')
    n = 8
    exc = n * 0.70 * 0.70 * 0.60
    r('Cimentación', '40108', exc, f'Excavación: {n} plintos × 0,70 × 0,70 × 0,60 = {exc:.2f} m³')
    r('Cimentación', '50130', n * 0.018, f'Replantillo: {n} × 0,60 × 0,60 × 0,05 = {n*0.018:.3f} m³')
    r('Cimentación', '50127', n * 0.09, f'Plintos con dado: {n} × 0,60 × 0,60 × 0,25 = {n*0.09:.2f} m³')
    rm = 2 * 6.00 + 4 * 3.00
    r('Cimentación', '50132', rm * 0.03, f'Riostras 0,15×0,20: {rm:.0f} m × 0,03 = {rm*0.03:.2f} m³')
    r('Cimentación', '6.0106', rm * 0.4, f'Encofrado de riostras: {rm:.0f} × 2 × 0,20 = {rm*0.4:.2f} m²')
    k10, k8 = kgm_barra(10), kgm_barra(8)
    ac = (n * 2 * 5 * 0.55 * k10 + rm * 4 * k10 + (rm / 0.25) * 0.60 * k8) * 1.05
    r('Cimentación', '50201', ac, f'Acero: plintos {n}×(parrilla 2×5 ϕ10 de 0,55 m) + riostras 4 ϕ10 × {rm:.0f} m + estribos ϕ8 @0,25 de 0,60 m, +5 % = {ac:.1f} kg')

    t106, t105, t5025 = kgm_rect(100, 60, 2), kgm_rect(100, 50, 2), kgm_rect(50, 25, 1.5)
    bal_l, bal_a = (0.0, 0.0) if sbal else (3.00, (1.20 if bal else 0.90))
    col = 8 * (hpb + e) + 4 * (hpa + 0.15)
    vig = 2 * 6.00 + 3 * 3.00
    vigueta = 8 * 3.00
    cubv = 2 * (5.00 + 3.00)
    correas = 4 * 5.60
    balcon = 2 * bal_a + bal_l + 2 * bal_a
    contrah = math.ceil((hpb + e) / 0.18)
    zanca = 2 * math.hypot((contrah - 1) * 0.25, hpb + e)
    peld = (contrah - 1) * 0.80 * 0.25 * 0.003 * 7850
    placas = n * 0.20 * 0.20 * 0.008 * 7850
    kg = ((col + vig + cubv + balcon + zanca) * t106 + (vigueta + correas) * t105 + peld + placas) * 1.05
    r('Estructura metálica', 'acero_321', kg, f'Tubo 100×60×2 ({t106} kg/m): columnas 8×({hpb:.2f}+{e:.2f}) PB + 4×({hpa:.2f}+0,15) PA = {col:.2f} m, '
      f'vigas {vig:.2f} m, cubierta {cubv:.2f} m, balcón {bal_l:.2f}×{bal_a:.2f} ({balcon:.2f} m) y zancas {zanca:.2f} m · tubo 100×50×2 ({t105} kg/m): '
      f'viguetas @0,60 {vigueta:.2f} m y correas {correas:.2f} m · {contrah-1} peldaños de chapa 3 mm ({peld:.1f} kg) · {n} placas ({placas:.1f} kg) · +5 % = {kg:.1f} kg')
    area_p = (col + vig + cubv + balcon + zanca) * 0.32 + (vigueta + correas) * 0.30 + (contrah - 1) * 0.40
    r('Estructura metálica', '80214', area_p, f'Anticorrosivo y esmalte negro: {area_p:.2f} m² de superficie de tubo')
    r('Estructura metálica', '100114', n * 4, f'Anclajes: {n} × 4 = {n*4} u')

    pared = 2 * (6.00 + 3.00) * hpb + 2 * (5.00 + 3.00) * hpa + 5.00 * 0.30 + 2 * 0.5 * 3.00 * 0.30
    if vid:
        vanos = {'PB ventanal de piso a techo 4,50 × 3,00': 13.50, 'PB ventana de cocina 1,00 × 1,00': 1.00,
                 'PA ventanal de piso a techo al balcón 2,40 × 2,70': 6.48, 'PA ventana del dormitorio 1,50 × 1,20': 1.80, 'PA ventana del baño 0,60 × 0,60': 0.36}
    elif vmin:
        vanos = {'PB ventana corrediza 1,50 × 1,20': 1.80, 'PB ventana de cocina 0,80 × 0,80': 0.64,
                 'PA ventana del dormitorio 1,20 × 1,20': 1.44, 'PA ventana del baño 0,60 × 0,60': 0.36}
    elif vpb:
        vanos = {'PB ventanal de piso a techo 4,50 × ' + f'{hpb:.2f}': 4.50 * hpb, 'PB ventana de cocina 1,00 × 1,00': 1.00,
                 'PA puerta-ventana al balcón 1,50 × 2,10': 3.15, 'PA ventana del dormitorio 1,50 × 1,20': 1.80, 'PA ventana del baño 0,60 × 0,60': 0.36}
    else:
        vanos = {'PB puerta-ventana corrediza 2,40 × 2,10': 5.04, 'PB ventana de cocina 1,00 × 1,00': 1.00,
                 'PA puerta-ventana al balcón 1,50 × 2,10': 3.15, 'PA ventana del dormitorio 1,50 × 1,20': 1.80, 'PA ventana del baño 0,60 × 0,60': 0.36}
    mv = sum(vanos.values())
    neta = pared - mv - 1.89
    mem = f'muros PB 2×9,00×{hpb:.2f} + PA 2×8,00×{hpa:.2f} + muro alto y triángulos 2,40 = {pared:.2f} − vanos {mv:.2f} − puerta 1,89 = {neta:.2f} m²'
    r('Envolvente', 'acero_321', pared / 0.90 * t5025 * 1.05, f'Correas de fachada 50×25×1,5 ({t5025} kg/m) @0,90: {pared:.2f} ÷ 0,90, +5 % = {pared/0.9*t5025*1.05:.1f} kg')
    if mad:
        r('Envolvente', 'madera_alistonada', neta, f'Fachada de madera alistonada (laca y sellador): {mem}')
    elif 'madera_principal' in M:
        frente = 6.00 * hpb + 5.00 * hpa - (4.50 * hpb if vpb else 5.04) - (3.15) - 1.89
        r('Envolvente', 'madera_alistonada', frente, f'Madera alistonada (laca y sellador) solo en la fachada principal: 6,00×{hpb:.2f} + 5,00×{hpa:.2f} − ventanal − puerta-ventana − puerta = {frente:.2f} m²')
        r('Envolvente', 'fibro', neta / 2 - frente, f'Fibrocemento textura madera en el lado de la terraza: {neta/2:.2f} − fachada principal {frente:.2f} = {neta/2-frente:.2f} m² ({mem})', 'FIBRO')
        r('Envolvente', 'fibro_liso', neta / 2, f'Fibrocemento liso pintado en las otras dos fachadas: {neta/2:.2f} m²', 'FIBRO_LISO')
        r('Envolvente', '80212', neta - frente, f'Tinte o pintura exterior sobre el fibrocemento: {neta-frente:.2f} m²')
    elif mfr:
        frente = 6.00 * hpb + 5.00 * hpa - (4.50 * hpb if vpb else 5.04) - (3.15) - 1.89
        r('Envolvente', 'madera_alistonada', frente, f'Madera alistonada en la fachada principal: 6,00×{hpb:.2f} + 5,00×{hpa:.2f} − ventanales − puerta = {frente:.2f} m²')
        r('Envolvente', galv, neta - frente, f'Galvalume corrugado en las otras tres fachadas: {neta:.2f} − {frente:.2f} = {neta-frente:.2f} m² ({mem})')
    elif 'fachada_galv' in M:
        r('Envolvente', galv, neta, f'Fachada de galvalume corrugado prepintado: {mem}')
    else:
        # Byron, 29/10: la fachada no va en galvalume sino en placa de fibrocemento 1,22 × 2,44 (textura madera en las fachadas
        # que se ven, lisa en el resto), teñida o pintada. Mismo sistema que el OSB atornillado a la estructura (rubro 100103).
        if 'fibro_mixto' in M:
            r('Envolvente', 'fibro', neta / 2, f'Fibrocemento textura madera en las fachadas que se ven (frente y lado de la terraza ≈ la mitad): {neta/2:.2f} m² ({mem})', 'FIBRO')
            r('Envolvente', 'fibro_liso', neta / 2, f'Fibrocemento liso pintado en las otras dos fachadas: {neta/2:.2f} m²', 'FIBRO_LISO')
        else:
            r('Envolvente', 'fibro', neta, f'Fachada de fibrocemento textura madera 14 mm: {mem}', 'FIBRO')
        r('Envolvente', '80212', neta, f'Tinte o pintura exterior sobre el fibrocemento (color madera / gris): {neta:.2f} m²')
    if not sais:
        r('Envolvente', aisl, neta, 'Aislamiento de muros: mismo muro neto')
    banio = (1.40 + 1.80) * hpa
    if not sosb:
        r('Envolvente', '100103', neta - banio, f'OSB 11,1 mm interior visto: {neta:.2f} − muros del baño {banio:.2f} = {neta-banio:.2f} m²')

    div = (1.40 + 1.80) * hpa
    r('Divisiones', '100102', div * 3.24 * kgm_c(89, 35, 0.70), f'Steel frame del baño 1,40 × 1,80: {div:.2f} m² × 3,24 m/m² × {kgm_c(89,35,0.70)} kg/m')
    r('Divisiones', '100111', 8.20, 'Gypsum + cerámica en ducha y lavamanos: (1,40 + 1,80 + 0,90) × 2,00 = 8,20 m²')
    r('Divisiones', '100103', div * 2 + banio - 8.20, f'OSB visto en el resto del baño y la cara del dormitorio: {div*2+banio-8.2:.2f} m²')
    r('Divisiones', '80202', 1.20, 'Salpicadero de cocina: 2,00 × 0,60 = 1,20 m²')

    r('Pisos', '70302', 18.00 if ster else 30.00, 'Contrapiso 8 cm con malla: PB 18,00 m²' if ster else 'Contrapiso 8 cm con malla: PB 18 + terraza 12 = 30,00 m²')
    if aca:
        r('Pisos', '80113', 18.00, 'Porcelanato 50×50 en PB: 18,00 m²')
        r('Pisos', '70305', 12.00, 'Terraza con masillado de cuarzo: 12,00 m²')
    elif psim:
        r('Pisos', '70303', 18.00, 'Masillado alisado simple en PB: 18,00 m²')
    elif flot:
        r('Pisos', '70303', 30.00, 'Masillado alisado en PB y terraza (base del piso flotante): 30,00 m²')
    elif aho:
        r('Pisos', '70305', 18.00, 'Masillado con endurecedor de cuarzo (piso industrial) en PB: 18,00 m²')
        r('Pisos', '70303', 12.00, 'Terraza con masillado alisado: 12,00 m²')
    else:
        r('Pisos', '70305', 30.00, 'Masillado con endurecedor de cuarzo (piso industrial) en PB y terraza: 30,00 m²')
    r('Pisos', '100105', 15.00, 'Entrepiso OSB 18,3 mm: 5,00 × 3,00 = 15,00 m²')
    if flot:
        r('Pisos', 'piso_flot', (18.00 - 1.20) + (15.00 - 2.52), 'Piso flotante laminado 8 mm con espuma y rodapié: PB 18,00 − medio baño 1,20 = 16,80 m² + PA 15,00 − baño 2,52 = 12,48 m² = 29,28 m²', 'PISO_FLOT')
    if aca:
        r('Pisos', '80112', 15.00 - 2.52, 'Piso flotante 8 mm en dormitorio: 15,00 − baño 2,52 = 12,48 m²')
    r('Pisos', '8.0304', 2.52, 'Impermeabilización del piso del baño: 1,40 × 1,80 = 2,52 m²')
    r('Pisos', '80107', 2.52, 'Cerámica de piso en baño: 2,52 m²')
    if not sbal:
        r('Pisos', '50114' if aho else '80115', bal_l * bal_a, f'Balcón: ' + ('losa de 8 cm sobre placa colaborante' if aho else 'tablón de seike') + f' {bal_l:.2f} × {bal_a:.2f} = {bal_l*bal_a:.2f} m²')

    cub = (5.00 + 0.60) * (3.00 + 0.60) * math.sqrt(1 + 0.10 ** 2) + 1.00 * 3.60
    r('Cubierta', galv, cub, f'Galvalume a un agua: (5,00+0,60)×(3,00+0,60)×1,005 + franja de PB 1,00×3,60 = {cub:.2f} m²')
    if not sais:
        r('Cubierta', aisl, 18.00, 'Aislamiento bajo cubierta: 15 + 3 = 18,00 m²')
    if aca:
        r('Cubierta', '110104', 15.08, 'Cielo de duela PVC en PA: 15,00 × 1,005 = 15,08 m²')
    r('Cubierta', '14.0303', 2 * (hpb + e + hpa + 0.30), f'Bajantes PVC 110: 2 × {hpb+e+hpa+0.30:.2f} m')
    r('Cubierta', 'canal', 6.60, 'Canal en el alero bajo: cubierta de PA 5,00 + 0,60 = 5,60 m + franja de PB 1,00 m = 6,60 m', fuente='MSP')

    if vid:
        r('Carpintería y vidrio', '9.0106', 13.50 + 6.48, 'Ventanales de piso a techo vidrio templado 10 mm: 13,50 + 6,48 = 19,98 m²')
        r('Carpintería y vidrio', '9.0118', 1.00 + 1.80, 'Ventanas de aluminio vidrio 6 mm: 1,00 + 1,80 = 2,80 m²')
    elif vmin:
        r('Carpintería y vidrio', '9.0116', 1.80 + 0.64 + 1.44, 'Ventanas corredizas de aluminio y vidrio 6 mm: 1,80 + 0,64 + 1,44 = 3,88 m²')
    elif vpb:
        r('Carpintería y vidrio', '9.0106', 4.50 * hpb, f'Ventanal de PB de piso a techo vidrio templado 10 mm: 4,50 × {hpb:.2f} = {4.5*hpb:.2f} m²')
        r('Carpintería y vidrio', '9.0105', 3.15, 'Puerta-ventana corrediza al balcón vidrio laminado 6 mm: 3,15 m²')
        r('Carpintería y vidrio', '9.0116', 1.00 + 1.80, 'Ventanas corredizas aluminio y vidrio 6 mm: 1,00 + 1,80 = 2,80 m²')
    else:
        r('Carpintería y vidrio', '9.0105', 5.04 + 3.15, 'Puertas-ventana corredizas vidrio laminado 6 mm: 5,04 + 3,15 = 8,19 m²')
        r('Carpintería y vidrio', '9.0116', 1.00 + 1.80, 'Ventanas corredizas aluminio y vidrio 6 mm: 1,00 + 1,80 = 2,80 m²')
    r('Carpintería y vidrio', '9.0121', 0.36, 'Ventana proyectable del baño: 0,36 m²')
    r('Carpintería y vidrio', '90222', 1, 'Puerta principal con marco: 1 u')
    r('Carpintería y vidrio', '90217', 1, 'Puerta del baño 0,70 m con marco: 1 u')
    esc = (contrah - 1) * 0.25
    r('Carpintería y vidrio', '9.0109', bal_l + 2 * bal_a + esc, f'Pasamanos de tubo 2" negro: ' + ('' if sbal else f'balcón {bal_l+2*bal_a:.2f} + ') + f'escalera {esc:.2f} = {bal_l+2*bal_a+esc:.2f} m')
    if scoc:
        pass
    elif aca:
        r('Carpintería y vidrio', '90213', 2.00, 'Mueble bajo de cocina con mesón de granito: 2,00 m')
        r('Carpintería y vidrio', '90215', 1.20, 'Mueble alto de cocina MDF: 1,20 m')
    else:
        r('Carpintería y vidrio', '90211', 2.00, 'Mueble bajo de cocina melamínico: 2,00 m')
        r('Carpintería y vidrio', '90209', 2.00, 'Mesón posformado: 2,00 m')
        r('Carpintería y vidrio', '90210', 1.20, 'Mueble alto de cocina melamínico: 1,20 m')
    if nojal and not scoc:
        r('Carpintería y vidrio', 'push', 6, 'Apertura por presión (push to open) en las 6 puertas, sin jaladeras: mueble bajo 4 puertas de 0,50 m + mueble alto 2 puertas de 0,60 m', 'PUSH')
    if 'cisterna' in M:
        # Cisterna subterránea común y presurización (Byron, 6/11): llave en mano, sin considerar la otra cabaña.
        ex, rel = 2.20 * 2.20 * 2.15, 2.20 * 2.20 * 2.15 - 3.11 - 2.20 * 2.20 * 0.10
        r('Cisterna', 'cisterna', 1, 'Cisterna subterránea de polietileno de 2.500 L (1,55 m de diámetro × 1,65 m) con filtro, válvula de pie, flotador y electronivel', 'CISTERNA')
        r('Cisterna', '150104', ex, f'Excavación de la cisterna: 2,20 × 2,20 × 2,15 m = {ex:.2f} m³')
        r('Cisterna', '150101', 2.20 * 2.20, 'Cama de arena h = 10 cm bajo la cisterna: 2,20 × 2,20 = 4,84 m²')
        r('Cisterna', '150112', rel, f'Relleno compactado alrededor de la cisterna: {ex:.2f} − tanque 3,11 − cama 0,48 = {rel:.2f} m³')
        r('Cisterna', '3.0603', ex - rel, f'Desalojo del material sobrante: {ex - rel:.2f} m³')
        r('Cisterna', 'bomba', 1, 'Sistema hidroneumático de 1/2 HP con tanque de 20 L', 'BOMBA')
        r('Cisterna', '130308', 15.00, 'Tubería de agua fría 3/4" de la cisterna a la cabaña: 15,00 m')
        r('Cisterna', '150104', 15.00 * 0.30 * 0.50, 'Zanja de la tubería: 15,00 × 0,30 × 0,50 = 2,25 m³')
        r('Cisterna', '150112', 15.00 * 0.30 * 0.50, 'Relleno de la zanja: 2,25 m³')
        r('Cisterna', '18.0303', 1, 'Punto de tomacorriente especial de 110 V para la bomba')
    if 'chimenea' in M:
        # Chimenea de leña de hierro hecha a mano: tope de Byron, no más de $600 (6/11).
        r('Chimenea', 'chimenea', 1, 'Chimenea de leña de hierro hecha a mano con cañón, sombrerete, collarín de techo y base ignífuga', 'CHIMENEA')
    if 'linea_electrica' in M:
        # Rubro nuevo (Byron, 5/11): línea eléctrica desde el poste/transformador hasta la acometida del terreno, 350 m punto a punto.
        # Precio: rubro CAMICON 18.0101 (acometida eléctrica principal, por metro). No incluye postes, transformador ni trámites con la empresa eléctrica.
        r('Eléctricas', '18.0101', 350.00, 'Línea eléctrica desde el poste/transformador hasta la acometida del terreno: 350 m punto a punto')
    if mamp:
        r('Carpintería y vidrio', '9.0103', 0.90 * 1.90, 'Mampara fija de ducha en vidrio templado 8 mm: 0,90 × 1,90 = 1,71 m²')

    hidro = [('130303', 4, 'Agua fría: lavaplatos, lavamanos, inodoro, ducha'), ('130301', 3, 'Agua caliente: lavaplatos, lavamanos, ducha'),
                           ('130307', 12.00, 'Tubería agua fría 1/2": 12,00 m'), ('130305', 8.00, 'Tubería agua caliente 1/2": 8,00 m'),
                           ('14.0305', 3, 'Desagües 50 mm'), ('14.0307', 1, 'Desagüe 110 mm del inodoro'), ('14.0303', 8.00, 'Bajante y colector PVC 110: 8,00 m'),
                           ('14.0401', 5.00, 'Ventilación PVC 50: 5,00 m'), ('130601', 1, 'Calefón a gas 26 L instalado'), ('160103', 1, 'Inodoro'),
                           ('160108', 1, 'Lavamanos empotrado'), ('160113' if aca else '160106', 1, 'Mezcladora de lavamanos' if aca else 'Grifería de lavamanos'),
                           ('160101', 1, 'Ducha con mezcladora'), ('160109', 1, 'Lavaplatos 1 pozo con grifería'), ('160105', 1, 'Accesorios de baño')]
    if scal:
        hidro = [h for h in hidro if h[0] not in ('130301', '130305', '130601', '160101')]
    for clave, cant, m in hidro:
        c2, f2 = nm(clave)
        r('Hidrosanitarias', c2, cant, m + (' · negro mate' if f2 != 'CAMICON' else ''), f2)
    if scal:
        r('Hidrosanitarias', 'ducha_electrica', 1, 'Ducha eléctrica (sin calefón): 1 u', 'DUCHA_E')
    if aca:
        r('Hidrosanitarias', '9.0103', 1.71, 'Cortina de ducha en vidrio templado 8 mm: 0,90 × 1,90 = 1,71 m²')
    for clave, cant, m in [('18.0202', 9 + (2 if aca else 0), 'Iluminación: PB 4 + PA 3 + exterior 2' + (' + 2 de acento' if aca else '')),
                           ('18.0301', 9, 'Tomacorrientes: PB 5 + PA 4'), ('18.0304', 1, 'Tomacorriente especial 220 V cocina'),
                           ('18.0406', 1, 'Centro de carga 4 puntos'), ('18.0401', 3, 'Breakers 1 polo 16 A'), ('18.0403', 1, 'Breaker 2 polos 32 A'),
                           ('18.0506', 1, 'Puesta a tierra')]:
        r('Eléctricas', clave, cant, m)
    if 'medio_bano' in M:
        # Medio baño de visitas en planta baja (Byron, 29/10: «1,5 baños en Medio y Premium»): 1,20 × 1,00 m bajo la escalera,
        # inodoro y lavamanos. Dos muros nuevos de steel frame; el resto lo cierran el muro exterior y la escalera.
        mb = (1.20 + 1.00) * hpb
        r('Medio baño', '100102', mb * 3.24 * kgm_c(89, 35, 0.70), f'Steel frame del medio baño 1,20 × 1,00: (1,20 + 1,00) × {hpb:.2f} = {mb:.2f} m² × 3,24 m/m² × {kgm_c(89,35,0.70)} kg/m')
        r('Medio baño', '100111', 1.20, 'Gypsum + cerámica detrás del lavamanos: 1,00 × 1,20 = 1,20 m²')
        r('Medio baño', '100103', mb * 2 - 1.20, f'OSB visto en las dos caras del resto de muros: {mb*2-1.2:.2f} m²')
        r('Medio baño', '8.0304', 1.20, 'Impermeabilización del piso: 1,20 × 1,00 = 1,20 m²')
        r('Medio baño', '80107', 1.20, 'Cerámica de piso: 1,20 m²')
        r('Medio baño', '90217', 1, 'Puerta 0,70 m con marco: 1 u')
        r('Medio baño', '9.0121', 0.36, 'Ventana proyectable 0,60 × 0,60 al muro exterior: 0,36 m²')
        for clave, cant, mem in [('130303', 2, 'Agua fría: inodoro y lavamanos'), ('130307', 4.00, 'Tubería agua fría 1/2": 4,00 m'),
                                 ('14.0305', 1, 'Desagüe 50 mm del lavamanos'), ('14.0307', 1, 'Desagüe 110 mm del inodoro'),
                                 ('14.0303', 3.00, 'PVC 110 hasta el colector: 3,00 m'), ('14.0401', 3.00, 'Ventilación PVC 50: 3,00 m'),
                                 ('160103', 1, 'Inodoro'), ('160108', 1, 'Lavamanos empotrado'), ('160106', 1, 'Grifería de lavamanos'),
                                 ('160105', 1, 'Accesorios'), ('18.0202', 1, 'Punto de luz')]:
            c2, f2 = nm(clave)
            r('Medio baño', c2, cant, mem + (' · negro mate' if f2 != 'CAMICON' else ''), f2)
    r('Final', '190108', 21.00 if ster else 33.00, 'Limpieza final: ' + ('21,00' if ster else '33,00') + ' m²')
    r('Final', 'flete', 4, 'Flete al km 7 vía Nono: 4 viajes de un día de camión (cimentación, estructura, cubierta y fachadas, acabados)', fuente='CAMION')
    r('Final', '3.0603', exc, f'Desalojo de excavación: {exc:.2f} m³')
    return q, vanos


_MAT_TEX = 31.18 / PLANCHA * 1.10 * 1.05          # Acimco ya es + IVA → sin IVA tal cual
_MAT_LISO = _SI(24.23) / PLANCHA * 1.10 * 1.05
_MAT_FLOT = _SI(33.64) / 2.42 * 1.08 + 2.00
NM_MAPA = {'160106': ('grif_lav_n', 'GRIF_LAV_N'), '160101': ('ducha_n', 'DUCHA_N'), '160109': ('lavaplatos_n', 'LAVAPLATOS_N')}
REAL_BASE = {'FIBRO': ('100103', 2), 'FIBRO_LISO': ('100103', 2), 'DUCHA_E': ('160101', 1), 'PISO_FLOT': ('80112', 1), 'GRIF_LAV_N': ('160106', 1),
             'DUCHA_N': ('160101', 1), 'LAVAPLATOS_N': ('160109', 1), 'PUSH': (None, 1), 'CISTERNA': (None, 1), 'BOMBA': (None, 1), 'CHIMENEA': (None, 1)}


def _rubro_real(mat, base, k=1):
    m0, mo, eq = CAM_COL[base]
    return round(mat + (mo * k * _f_mo() + eq) * F_CAMICON, 2)


def _real_fijos():
    return {
        'PISO_FLOT': ('Piso flotante laminado 8 mm con espuma base y rodapié', 'm2', _rubro_real(_MAT_FLOT, '80112'), 1.0,
                      'Laminado Kassel Himalayan Grey 8 mm $33,64 con IVA la caja de 2,42 m² (promart.ec) ÷ 1,15 +8 % desperdicio +$2/m² de espuma base y rodapié (precio base preliminar) · colocación: mano de obra CAMICON 80112 al jornal 321'),
        'GRIF_LAV_N': ('Grifería monomando de lavamanos negra instalada', 'u', _rubro_real(_SI(115.00) + 3.00, '160106'), 1.0,
                       'Monomando de lavabo Yetka Berlin negro $115 con IVA (promart.ec; la ficha dice «negro», no «mate») ÷ 1,15 + $3 de flexibles (supuesto) · instalación: mano de obra CAMICON 160106 al jornal 321'),
        'DUCHA_N': ('Columna de ducha negro mate instalada', 'u', _rubro_real(_SI(165.00) + 5.00, '160101'), 1.0,
                    'Columna de ducha negro mate Loncham $165 con IVA (promart.ec; precio base preliminar) ÷ 1,15 + $5 de conexiones (supuesto) · instalación: mano de obra CAMICON 160101 al jornal 321'),
        'LAVAPLATOS_N': ('Lavaplatos de un pozo con llave monomando negro mate', 'u', _rubro_real(_SI(16.85) + _SI(35.00) + 5.00, '160109'), 1.0,
                         'Fregadero 1 pozo CM Sinks $16,85 (megahierro.com) + llave monomando negro mate Yetka $35 con IVA (promart.ec) + $5 de sifón · instalación: mano de obra CAMICON 160109 al jornal 321'),
        'CISTERNA': ('Cisterna subterránea de polietileno 2.500 L con accesorios', 'u', round(_SI(599.65), 2), 1.0,
                     'Cisterna subterránea 2.500 L, precio base MercadoLibre Ecuador $599,65 con IVA ÷ 1,15; incluye filtro, válvula de pie, flotador y electronivel'),
        'BOMBA': ('Sistema hidroneumático de 1/2 HP con tanque de 20 L instalado', 'u', round(_SI(179.02), 2), 1.0,
                  'Hidroneumático 1/2 HP con tanque de 20 L $179,02 (kywi.com.ec) ÷ 1,15'),
        'CHIMENEA': ('Chimenea de leña de hierro hecha a mano con cañón y sombrerete', 'u', 600.00, 1.0,
                     'Tope fijado por Byron (6/11): no más de $600 todo incluido; sin precio de tienda para estufas de hierro hechas a mano'),
        'PUSH': ('Sistema push to open para puerta sin jaladera', 'u', round(_SI(1.30), 2), 1.0,
                 'Push to Open Universal Bonuit $1,30 con IVA (promart.ec; la ficha marca «consulte stock»); la instalación va dentro del mueble melamínico'),
        'FIBRO': ('Fachada de fibrocemento con textura madera 14 mm, placa 1,22 × 2,44, atornillada a la estructura', 'm2', _rubro_real(_MAT_TEX, '100103', 2), 1.0,
                  'Placa Tabla Tek Campestre $31,18 + IVA (acimco.com) +10 % desperdicio +5 % fijación · colocación: mano de obra del rubro CAMICON 100103 al doble y al jornal 321'),
        'FIBRO_LISO': ('Fachada de fibrocemento liso 8 mm, placa 1,22 × 2,44, atornillada a la estructura', 'm2', _rubro_real(_MAT_LISO, '100103', 2), 1.0,
                       'Placa Cempanel Eternit 8 mm $24,23 (kywi.com.ec) +10 % desperdicio +5 % fijación · colocación: mano de obra del rubro CAMICON 100103 al doble y al jornal 321'),
        'DUCHA_E': ('Ducha eléctrica Lorenzetti instalada', 'u', _rubro_real(_SI(22.75) + 8.00, '160101'), 1.0,
                    'Ducha eléctrica Lorenzetti Banho Ultra $22,75 (kywi.com.ec) + $8 de cable y brazo · instalación: mano de obra CAMICON 160101 al jornal 321'),
    }


def precio(item):
    if item['fuente'] == '321':
        return ('Estructura de tubo de acero, fabricada y montada por el fierrero de 321 (material + mano de obra)', 'kg', PRECIO_KG_321, 1.0,
                'Costo real 321: ' + MEMORIA_KG_321)
    if item['fuente'] == 'APU':
        desc, unidad, cd, fuente = APU_DAULE[item['clave']]
        return desc, unidad, cd, F_DAULE, fuente + f' · IPCO SEP/25 {IPCO["SEP/25"]} → SEP/26 {IPCO["SEP/26"]}'
    if item['fuente'] == 'MSP':
        return (CANAL_MSP[0], 'm', CANAL_MSP[1], F_MSP_2018, CANAL_MSP[2] + f' · IPCO FEB/18 {IPCO_FEB18} → SEP/26 {IPCO["SEP/26"]}')
    if item['fuente'] in REAL_BASE:
        return REAL_FIJOS[item['fuente']]
    if item['fuente'] == 'FIBRO_OLD':
        d, u, cd = CAM['100103']
        return ('Fachada de placa de fibrocemento 14 mm 1,22 × 2,44 (textura madera o lisa) atornillada a la estructura', 'm2', cd, F_CAMICON,
                'Sistema CAMICON rubro 100103 (panel atornillado a estructura metálica: misma mano de obra y fijación). Material: placa de '
                'fibrocemento textura madera 14 mm 1,22 × 2,44 a $31,18 + IVA (acimco.com) = $10,47/m² + 10 % de desperdicio = $11,52/m², '
                'dentro de los $12,33/m² de material del rubro · IPCO DIC/25 → SEP/26')
    if item['fuente'] == 'CAMION':
        return ('Flete con camión (día de camión de CAMICON)', 'viaje', CAMION_DIA, F_CAMICON,
                f'CAMICON OCT-DIC 2025, maquinaria: camión JMC para montajes $1.450,00 mensual ÷ 22 días laborables = ${CAMION_DIA:.4f}/día · IPCO DIC/25 → SEP/26')
    desc, unidad, cd = CAM[item['clave']]
    return desc, unidad, cd, F_CAMICON, f'CAMICON OCT-DIC 2025 · rubro {item["clave"]} · IPCO DIC/25 {IPCO["DIC/25"]} → SEP/26 {IPCO["SEP/26"]}'


# Canal: APU publicado por el Ministerio de Salud Pública (feb/2018, verificado en la biblioteca de APU), llevado a hoy con el
# índice general del IPCO del INEC (boletín 215, feb/2018: 236,34 → boletín SEP/2026: 316,92).
IPCO_FEB18 = 236.34
F_MSP_2018 = 316.92 / IPCO_FEB18
CANAL_MSP = ('Canal de tol galvanizado h = 15 cm, a = 15 cm, desarrollo 60 cm', 15.82,
             'APU Ministerio de Salud Pública, feb/2018, hoja 84 (salud.gob.ec/wp-content/uploads/2018/10/APUS-GRUPO-1.xlsx.pdf)')
# Flete: CAMICON no tiene rubro de flete de materiales a obra rural; se usa el día de su camión de montajes.
CAMION_DIA = 1450.00 / 22

# ── Plazo: días de cuadrilla = mano de obra del presupuesto ÷ costo diario de la cuadrilla ─────────────────────────────
# Cuadrilla de 5: maestro C1 $4,75/h + 2 albañiles D2 $4,28/h + 2 peones E2 $4,23/h (CAMICON OCT-DIC 2025, MDT-2024-300),
# × salario básico 482/470 (2026) × 8 h. La estructura la hace el fierrero con la parte de mano de obra del rubro 5.0202
# de CAMICON (acero estructural). Se suman 7 días de fraguado de plintos antes de montar la estructura; se trabaja de lunes a sábado.
CUADRILLA_DIA = 5 * 30.00   # cuadrilla de 5 al jornal real de 321 (Byron: $30/día); antes tarifas CAMICON × SBU
MO_OTRAS = {'acero_321': CAM_MO['5.0202'], 'madera_alistonada': 8.745 / 48.852, 'canal': 7.45 / 15.82, 'flete': 0.0}


def plazo(r):
    # mano de obra pagada al jornal 321: subtotal × parte de MO ya llevada al jornal ÷ (1 − parte + parte × f)
    def mo_fila(f):
        if f['fuente'] in REAL_BASE or (f['fuente'] == 'CAMICON' and f['clave'] in REAL):
            base, k = REAL_BASE.get(f['fuente'], (f['clave'], 1))
            if base is None:
                return 0.0
            return f['cantidad'] * CAM_COL[base][1] * k * _f_mo() * F_CAMICON
        sh, k = _parte_mo(f)
        if f['clave'] == 'acero_321':
            sh, k = CAM_MO['5.0202'], 1
            return f['subtotal'] * sh * _f_mo()     # la del fierrero, al mismo jornal
        if not sh:
            return 0.0
        g = 1 - sh + sh * k * _f_mo()
        return f['subtotal'] * sh * k * _f_mo() / g
    mo = sum(mo_fila(f) for f in r['filas'])
    cuadrilla = math.ceil(mo / CUADRILLA_DIA)
    laborables = cuadrilla + 7
    calendario = math.ceil(laborables * 7 / 6)
    return {'mano_obra': round(mo, 2), 'dias_cuadrilla': cuadrilla, 'laborables': laborables, 'calendario': calendario,
            'semanas': math.ceil(calendario / 7)}


# ── Partidas para la cotización (Byron, 28/10: «lo más detallada posible, no rubros de cuánto acero, sí globales más
# específicos»). Cada rubro del presupuesto cae en una sola partida; el precio de venta de la opción se reparte en
# proporción al costo de cada partida (mismo margen en todas) y la última absorbe el redondeo, así la suma da exacta.
def _m2(x):
    return f'{x:.2f}'.replace('.', ',')


def partidas(op):
    r = presupuesto(op)
    F = r['filas']
    tiene = lambda k: any(f['clave'] == k for f in F)
    terraza = any(f['clave'] == '70302' and f['cantidad'] > 18 for f in F)
    P = {}

    def a(nombre, costo):
        P[nombre] = round(P.get(nombre, 0.0) + costo, 2)

    for f in F:
        k, cap, c = f['clave'], f['capitulo'], f['subtotal']
        if cap == 'Cisterna':
            a('cisterna', c)
        elif cap == 'Chimenea':
            a('chimenea', c)
        elif cap == 'Medio baño':
            a('medio_bano', c)
        elif cap == 'Preliminares':
            a('preliminares', c)
        elif cap == 'Cimentación' or k == '3.0603':
            a('cimentacion', c)
        elif cap == 'Estructura metálica':
            a('estructura', c)
        elif k == 'madera_alistonada':
            a('madera', c)
        elif cap == 'Envolvente':
            a('fachadas', c)
        elif k == '80202':
            a('cocina', c)
        elif cap == 'Divisiones':
            a('bano', c)
        elif k == '70302' and terraza:
            a('terraza', round(c * 12 / f['cantidad'], 2)); a('pisos', round(c - c * 12 / f['cantidad'], 2))
        elif k == '70303' and terraza:
            a('terraza', c if f['cantidad'] <= 12 else round(c * 12 / f['cantidad'], 2))
            if f['cantidad'] > 12:
                a('pisos', round(c - c * 12 / f['cantidad'], 2))
        elif k == '50114':
            a('balcon', c)
        elif cap == 'Pisos':
            a('pisos', c)
        elif cap == 'Cubierta':
            a('cubierta', c)
        elif k == '9.0106':
            a('ventanal', c)
        elif k == '9.0109':
            m = re.search(r'balcón ([\d.]+) \+ escalera ([\d.]+)', f['memoria'])
            bal = float(m.group(1)) if m else 0.0
            a('balcon', round(c * bal / f['cantidad'], 2)); a('estructura', round(c - c * bal / f['cantidad'], 2))
        elif k in ('90211', '90209', '90210', '160109', 'lavaplatos_n', 'push'):
            a('cocina', c)
        elif k == '9.0103':
            a('bano', c)
        elif cap == 'Carpintería y vidrio':
            a('carpinteria', c)
        elif k in ('160103', '160108', '160106', '160113', '160101', '160105', 'grif_lav_n', 'ducha_n', '9.0103'):
            a('bano', c)
        elif cap == 'Hidrosanitarias':
            a('sanitarias', c)
        elif k == '18.0101' and cap == 'Eléctricas':
            a('linea', c)
        elif cap == 'Eléctricas':
            a('electricas', c)
        else:
            a('final', c)
    assert abs(sum(P.values()) - r['costo_directo']) < 0.05, (op, sum(P.values()), r['costo_directo'])

    q = {f['clave'] + '|' + f['capitulo']: f['cantidad'] for f in F}
    hpb = 3.00 if 'premium' in op or 'total' in op or 'plus' in op else 2.40
    fach = q.get('120101|Envolvente', 0)
    ais = tiene('100119') or tiene('100115')
    osb = q.get('100103|Envolvente', 0)
    T = {
        'preliminares': ('Obras preliminares', f'Limpieza del terreno ({_m2(q.get("20207|Preliminares", 0))} m²) y replanteo y nivelación con equipo topográfico.'),
        'cimentacion': ('Cimentación', '8 plintos de hormigón f\'c 210 kg/cm² de 0,60 × 0,60 m sobre replantillo, riostras de 15 × 20 cm con acero de refuerzo, '
                        'excavación manual y desalojo del material.'),
        'estructura': ('Estructura metálica y escalera', f'Columnas, vigas, entrepiso y estructura de cubierta en tubo de acero 100 × 60 y 100 × 50, '
                       f'escalera metálica con peldaños de chapa y pasamanos{", estructura del balcón" if tiene("50114") else ""}, placas y anclajes, '
                       'anticorrosivo y esmalte negro. Altura libre: planta baja ' + _m2(hpb) + ' m, planta alta 2,40 m.'),
        'fachadas': ('Fachadas', f'Galvalume corrugado prepintado negro ({_m2(fach)} m²) sobre correas metálicas'
                     + (', aislamiento térmico de poliestireno de 5 cm' if ais else ', sin aislamiento')
                     + (f' y OSB de 11 mm visto por dentro ({_m2(osb)} m²).' if osb else '; por dentro queda la lámina vista.')),
        'madera': ('Fachada principal de madera', f'Madera alistonada con laca y sellador en la fachada principal ({_m2(q.get("madera_alistonada|Envolvente", 0))} m²).'),
        'bano': ('Baño completo', 'Paredes de steel frame con gypsum y cerámica en ducha y lavamanos, OSB en el resto; inodoro, lavamanos empotrado con grifería, '
                 + ('grifería de lavamanos y columna de ducha en negro mate, ' if tiene('grif_lav_n') else 'ducha con mezcladora, ')
                 + ('mampara fija de vidrio templado de 8 mm ' if tiene('9.0103') else '') + 'y juego de accesorios.'),
        'pisos': ('Pisos', 'Planta baja: contrapiso de hormigón de 8 cm con malla y ' + ('masillado con endurecedor de cuarzo, tipo industrial' if tiene('70305') else 'masillado alisado')
                  + ' (18,00 m²). Planta alta: entrepiso de OSB de 18 mm (15,00 m²). Baño: impermeabilización y cerámica (2,52 m²).'),
        'terraza': ('Terraza de 12 m²', 'Contrapiso de hormigón de 8 cm con malla y masillado alisado, 6,00 × 2,00 m.'),
        'balcon': ('Balcón', f'Losa de hormigón de 8 cm sobre placa colaborante de {_m2(q.get("50114|Pisos", 0) / 3.0)} m de fondo × 3,00 m, con pasamanos metálico negro.'),
        'cubierta': ('Cubierta', f'Galvalume prepintado a un agua ({_m2(q.get("120101|Cubierta", 0))} m²)' + (', aislamiento bajo cubierta' if tiene('100119') or tiene('100115') else '')
                     + f', canal de tol galvanizado ({_m2(q.get("canal|Cubierta", 0))} m) y bajantes de PVC de 110 mm.'),
        'ventanal': ('Ventanal de piso a techo', f'Vidrio templado de 10 mm con perfilería de aluminio en la planta baja ({_m2(q.get("9.0106|Carpintería y vidrio", 0))} m², 4,50 m de ancho).'),
        'carpinteria': ('Puertas y ventanas', ', '.join(x for x in [
                            f'puerta-ventana corrediza de vidrio laminado 6 mm ({_m2(q["9.0105|Carpintería y vidrio"])} m²)' if '9.0105|Carpintería y vidrio' in q else '',
                            f'ventanas corredizas de aluminio y vidrio 6 mm ({_m2(q["9.0116|Carpintería y vidrio"])} m²)' if '9.0116|Carpintería y vidrio' in q else '',
                            'ventana proyectable en el baño', 'puerta principal lacada con marco', 'puerta del baño de 0,70 m'] if x).capitalize() + '.'),
        'medio_bano': ('Medio baño de visitas (planta baja)', 'Medio baño de 1,20 × 1,00 m bajo la escalera: paredes de steel frame con OSB y cerámica tras el lavamanos, '
                       'inodoro, lavamanos con grifería, piso de cerámica, puerta de 0,70 m, ventana, punto de luz, agua y desagües.'),
        'cocina': ('Cocina', ('Mueble bajo de 2,00 m y mueble alto de 1,20 m en melamínico' + (' con puertas sin jaladeras (apertura por presión)' if tiene('push') else '') + ', mesón posformado, ' if tiene('90211') else 'Sin muebles: ')
                   + ('lavaplatos de un pozo con llave monomando negro mate' if tiene('lavaplatos_n') else 'lavaplatos de un pozo con grifería cuello de ganso') + ' y salpicadero de cerámica.'),
        'sanitarias': ('Instalaciones sanitarias', 'Puntos y tuberías de agua fría' + (' y caliente con calefón a gas de 26 litros' if tiene('130601') else ' (sin agua caliente)')
                       + ', desagües de 50 y 110 mm, ventilación y colector hasta la caja de revisión.'),
        'electricas': ('Instalaciones eléctricas', '9 puntos de luz (4 en planta baja, 3 en planta alta y 2 exteriores), 9 tomacorrientes, toma especial de 220 V para la cocina, '
                       'tablero de 4 puntos con breakers y puesta a tierra; instalación vista en manguera.'),
        'linea': ('Línea eléctrica hasta el terreno', 'Línea eléctrica de 350 m punto a punto desde el poste o transformador hasta la acometida del terreno: conductor, tendido y conexión. '
                  'No incluye postes ni transformador adicionales, medidor ni trámites ante la empresa eléctrica.'),
        'cisterna': ('Cisterna subterránea y presurización', 'Cisterna subterránea de polietileno de 2.500 L con filtro, válvula de pie, flotador y electronivel; excavación, cama de arena, relleno compactado y desalojo; '
                     'sistema hidroneumático de 1/2 HP con tanque, tubería de agua fría de 3/4" hasta la cabaña y punto eléctrico para la bomba.'),
        'chimenea': ('Chimenea de leña de hierro', 'Chimenea de leña de hierro hecha a mano, con cañón, sombrerete, collarín de techo y base ignífuga.'),
        'final': ('Transporte y limpieza final', 'Transporte de materiales al km 7 de la vía a Nono y limpieza final de la obra.'),
    }
    orden = ['preliminares', 'cimentacion', 'estructura', 'fachadas', 'madera', 'cubierta', 'pisos', 'terraza', 'balcon', 'ventanal', 'carpinteria',
             'bano', 'medio_bano', 'cocina', 'chimenea', 'sanitarias', 'cisterna', 'electricas', 'linea', 'final']
    return r, [(k, T[k][0], T[k][1], P[k]) for k in orden if P.get(k)]


def repartir(op, precio, entero=False):
    """Precio de venta de cada partida = costo × (precio ÷ costo directo). La última absorbe el redondeo.
    entero=True: partidas en dólares enteros (Byron: «sin centavos»)."""
    r, ps = partidas(op)
    f = precio / r['costo_directo']
    out, acum = [], 0.0
    for i, (k, nom, desc, costo) in enumerate(ps):
        v = round(precio - acum, 2) if i == len(ps) - 1 else (float(round(costo * f)) if entero else round(costo * f, 2))
        acum = round(acum + v, 2)
        out.append({'clave': k, 'concepto': nom, 'descripcion': desc, 'costo': costo, 'precio': v})
    return r, out


SIN_PRECIO = [
    ('Acometidas de agua, luz y desagüe hasta la obra', 'glb', 1, 'A cargo de la cliente según el Catálogo 321 (no incluido)'),
]


# Mano de obra al jornal real de 321 (Byron, 29/10: «por día, 30»): la parte de mano de obra de cada rubro CAMICON / APU se
# lleva de la cuadrilla CAMICON (promedio por persona = CUADRILLA_DIA ÷ 5) a $30 por persona y día. No toca la estructura
# (precio real del fierrero), los precios de tienda ni el flete. En la fachada de fibrocemento la mano de obra se toma al
# doble de la del OSB (cortes con disco y sellado de juntas): supuesto conservador.
JORNAL_321 = 30.00


def _f_mo():
    return JORNAL_321 / ((4.75 + 2 * 4.28 + 2 * 4.23) * 8 * 482 / 470 / 5)


def _parte_mo(it):
    if it['fuente'] in ('321', 'CAMION'):
        return 0.0, 1
    if it['fuente'] in REAL_BASE:
        base, k = REAL_BASE[it['fuente']]
        if base is None:
            return 0.0, 1
        m0, mo, eq = CAM_COL[base]
        pu = REAL_FIJOS[it['fuente']][2]
        return mo * k * _f_mo() * F_CAMICON / pu / _f_mo(), 1
    if it['clave'] in REAL and it['fuente'] == 'CAMICON':
        m0, mo, eq = CAM_COL[it['clave']]
        return mo * _f_mo() * F_CAMICON / _rubro_real(REAL[it['clave']][0], it['clave']) / _f_mo(), 1
    if it['fuente'] == 'APU':
        return 8.745 / 48.852, 1
    if it['fuente'] == 'MSP':
        return 7.45 / 15.82, 1
    return camicon_mo().get(it['clave'], 0.0), 1


def presupuesto(op):
    q, vanos = cantidades_cabana(op.split('-')[1]) if op.startswith('cabana-') else cantidades_20k() if op == '20k' else cantidades_20k_altillo() if op == '20k-altillo' else cantidades_20k_una_planta() if op == '20k-1p' else cantidades(op)
    filas, total = [], 0.0
    for it in q:
        desc, unidad, cd, f, fuente = precio(it)
        sh, k = _parte_mo(it)
        if it['fuente'] == 'CAMICON' and it['clave'] in REAL:
            pu = _rubro_real(REAL[it['clave']][0], it['clave'])
            fuente = 'MATERIAL REAL: ' + REAL[it['clave']][1] + ' · mano de obra y equipo CAMICON, MO al jornal 321'
        elif it['fuente'] in REAL_BASE:
            pu = round(cd, 2)
        else:
            pu = round(cd * f * (1 - sh + sh * k * _f_mo()), 2)
            if sh:
                fuente += f' · mano de obra ({sh*100:.0f} %{" × 2" if k == 2 else ""}) al jornal 321 de ${JORNAL_321:.0f}/día'
        sub = round(pu * it['cantidad'], 2)
        total += sub
        filas.append({**it, 'descripcion': desc, 'unidad': unidad, 'costo_fuente': cd, 'pu_hoy': pu, 'subtotal': sub, 'origen': fuente})
    total = round(total, 2)
    venta = round(total * FACTOR_VENTA, 2)
    return {'opcion': op, 'filas': filas, 'vanos': vanos, 'costo_directo': total, 'precio_sin_iva': venta,
            'iva': round(venta * IVA, 2), 'precio_con_iva': round(venta * (1 + IVA), 2)}


NOMBRES = {'cabana-basica': 'PROPUESTA BÁSICO · $18.000 con IVA: dos niveles sin terraza, balcón, aislamiento, revestimiento interior, muebles de cocina ni agua caliente',
           'cabana-base': 'PROPUESTA MEDIO · dos niveles 18 + 15 m², 2,40 m (mínimo de Quito), galvalume negro, dentro del presupuesto', 'cabana-premium': 'PROPUESTA PREMIUM · look de la referencia: 3,00 m, ventanal templado, fachada de madera, balcón 1,20', 'cabana-total': 'REFERENCIA COMPLETA (solo comparación)',
           '20k-altillo': 'CABAÑA 20K · un volumen de 18 m² con altillo de 15 m², sistema de la bodega 321', '20k': 'CABAÑA 20K · dos plantas 18 + 15 m², sistema de la bodega 321', '20k-1p': 'CABAÑA 20K · una planta 33 m², sistema de la bodega 321',
           'medio': 'LOFT MEDIO · madera, gypsum, 2,70 m (primera versión, fuera del presupuesto)', 'premium': 'LOFT PREMIUM · 3,00 m y vidrio templado (primera versión, fuera del presupuesto)'}


def dinero(n):
    return f'${n:,.2f}'.replace(',', 'X').replace('.', ',').replace('X', '.')


def markdown(res):
    out = ['# 40 · Presupuesto por cantidades de obra · loft de Vanesa Triana (anteproyecto, 2026-10-28)', '',
           'Generado por `scripts/presupuesto/loft_vanesa.py` (sin IA). Diseño, método y supuestos en el encabezado del script.',
           f'Factores: CAMICON OCT-DIC 2025 × {F_CAMICON:.5f} (IPCO DIC/25 → SEP/26) · APU Daule SEP/2025 × {F_DAULE:.5f} · '
           f'venta = costo directo × {FACTOR_VENTA} (factor real de 321) · IVA 15 %.', '']
    for r in res:
        out += [f'## Opción {NOMBRES[r["opcion"]]}', '',
                f'**Costo directo {dinero(r["costo_directo"])}** · precio sin IVA {dinero(r["precio_sin_iva"])} · IVA {dinero(r["iva"])} · '
                f'**precio con IVA {dinero(r["precio_con_iva"])}** · {dinero(r["precio_con_iva"]/33)}/m² cerrado · {dinero(r["precio_con_iva"]/51)}/m² aprovechable', '',
                '| Capítulo | Rubro | Unidad | Cantidad | P. unit. hoy | Subtotal | Memoria de cálculo | Origen |', '|---|---|---|---|---|---|---|---|']
        for f in r['filas']:
            out.append(f'| {f["capitulo"]} | {f["descripcion"]} | {f["unidad"]} | {f["cantidad"]:.2f} | {dinero(f["pu_hoy"])} | {dinero(f["subtotal"])} | {f["memoria"]} | {f["origen"]} |')
        caps = {}
        for f in r['filas']:
            caps[f['capitulo']] = caps.get(f['capitulo'], 0) + f['subtotal']
        out += ['', '| Capítulo | Costo directo | % |', '|---|---|---|'] + [f'| {c} | {dinero(v)} | {v/r["costo_directo"]*100:.1f} % |' for c, v in caps.items()] + ['']
        pz = plazo(r)
        out += [f'**Plazo:** mano de obra {dinero(pz["mano_obra"])} ÷ cuadrilla de 5 {dinero(CUADRILLA_DIA)}/día = {pz["dias_cuadrilla"]} días de cuadrilla '
                f'+ 7 de fraguado = {pz["laborables"]} días laborables (lunes a sábado) = {pz["calendario"]} días calendario → {pz["semanas"]} semanas.', '']
    out += ['## Sin precio con fuente (no están sumados)', ''] + [f'- {a}: {c} {u}. {m}.' for a, u, c, m in SIN_PRECIO]
    return '\n'.join(out) + '\n'


REAL_FIJOS = _real_fijos()


if __name__ == '__main__':
    res = [presupuesto('cabana-basica'), presupuesto('cabana-base'), presupuesto('cabana-premium'), presupuesto('cabana-total'), presupuesto('20k'), presupuesto('20k-altillo'), presupuesto('20k-1p'), presupuesto('medio'), presupuesto('premium')]
    (RAIZ / 'docs/40-presupuesto-loft-vanesa.md').write_text(markdown(res), encoding='utf-8')
    for r in res:
        caps = {}
        for f in r['filas']:
            caps[f['capitulo']] = caps.get(f['capitulo'], 0) + f['subtotal']
        print(r['opcion'].upper(), json.dumps({k: round(v, 2) for k, v in caps.items()}, ensure_ascii=False))
        print('  plazo', plazo(r))
        print('  costo', r['costo_directo'], 'venta s/IVA', r['precio_sin_iva'], 'IVA', r['iva'], 'con IVA', r['precio_con_iva'],
              '| /33', round(r['precio_con_iva'] / 33, 2), '/51', round(r['precio_con_iva'] / 51, 2))

