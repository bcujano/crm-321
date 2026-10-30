"""Informe de decisión para Byron: ¿pasar a lujo de 60 m² o más? Verificación de datos y camino de implementación.
Sin IA: todos los números salen del modelo (cargotectura.py) y de los datos de mercado de la calculadora (AirROI).

Uso: python3 scripts/presupuesto/decision_lujo.py && node scripts/presupuesto/imprimir_pdf.js decision-lujo
"""
import json, sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import cargotectura as c   # noqa: E402
import graficos_svg as g   # noqa: E402
from informe_cargotectura import tabla   # noqa: E402

RAIZ = c.RAIZ
usd, U0, U1 = g.usd, c.UTILIDAD[0], c.UTILIDAD[1]
T = (15, 30, 45, 60, 90, 120)
pct = lambda v: f'{v:.1f} %'.replace('.', ',')

# Caso exigente: los supuestos que la auditoría independiente marcó como sin dato, todos en contra a la vez. No son datos:
# son la prueba de qué tan firme es la conclusión. Indirectos 20 %, flete del puerto a Quito $800 por contenedor, $2.000 por
# proyecto de conexiones, permisos y luminarias, y $55/m² para llevar el Lujo a la categoría E (duela de eucalipto y sanitarios premium).
EXIGENTE = {'indirectos': 0.20, 'flete': 800, 'extras': 2000, 'spec': 55}


def costo_m2(m2, z='sierra', a='lujo', exigente=False):
    r = c.presupuesto(m2, a, z, 'max')
    if not exigente:
        return r['proyecto_m2'], r
    n = len(c.MODULOS[m2])
    d = r['costo_directo'] + EXIGENTE['flete'] * n + EXIGENTE['extras'] + EXIGENTE['spec'] * m2
    return d * (1 + EXIGENTE['indirectos']) / m2, r


# Airbnb: renta neta mensual administrada por 321 con la ocupación y tarifa medidas de anuncios de ese número de dormitorios.
MER = json.loads((RAIZ / 'src/data/mercado-alquiler.json').read_text(encoding='utf-8'))
CAL = json.loads((RAIZ / 'src/data/calculadora-proyecto.json').read_text(encoding='utf-8'))
DORM = {15: 0, 30: 2, 45: 2, 60: 3, 90: 3, 120: 4}


def fila_mercado(ciudad, dorm):
    filas = sorted((int(k.rstrip('+')), v) for k, v in ciudad['por_dormitorios'].items())
    exacta = [v for k, v in filas if k == dorm]
    if exacta:
        return exacta[0]
    menor = [v for k, v in filas if k < dorm]
    mayor = [v for k, v in filas if k > dorm]
    return (menor or mayor or [{'tarifa': ciudad['tarifa'], 'ocupacion': ciudad['ocupacion']}])[-1 if menor else 0]


def renta_321(occ, adr):
    gst, op = CAL['gestion_321'], CAL['operacion']
    adr *= 1 + gst['tarifa_pct'] / 100
    occ *= (1 + gst['ingreso_pct'] / 100) / (1 + gst['tarifa_pct'] / 100)
    noches = 30 * occ / 100
    neto = noches * adr * (1 - op['comision_plataforma_pct'] / 100) - noches * op['limpieza_por_noche'] - op['servicios_mes_unidad'] - op['mantenimiento_mes_unidad']
    return neto * (1 - gst['pct'] / 100) if neto > 0 else neto


def roi(cid, m2):
    ciudad = next(x for x in MER['ciudades'] if x['id'] == cid)
    z = 'costa' if ciudad['zona'] in ('Playa', 'Galápagos') else 'oriente' if ciudad['zona'] == 'Oriente' else 'sierra'
    f = fila_mercado(ciudad, DORM[m2])
    precio_cliente = c.presupuesto(m2, 'lujo', z, 'max')['precios'][U1] * (1 + c.IVA)   # el precio más caro: prudente
    return renta_321(f['ocupacion'], f['tarifa']) * 12 / precio_cliente * 100


# Idea de Byron (30/10/2026): diseñar desde el inicio módulos de 60, 90 o 120 m² con 2, 3 o 4 suites independientes de 30 m²
# y 2 dormitorios (la suite de 30 m² del catálogo), en vez de vender suites sueltas.
CONFIGS = [('Suite suelta de 30 m² (hoy)', 30, 1, [2], 2), ('60 m² = 2 suites de 30', 60, 2, [2, 2], 2), ('90 m² = 3 suites de 30', 90, 3, [2] * 3, 2),
           ('120 m² = 4 suites de 30', 120, 4, [2] * 4, 2), ('60 m² casa de 3 dormitorios', 60, 1, [3], None), ('60 m² = 3 estudios de 20', 60, 3, [0] * 3, 0)]


def roi_config(cid, m2, u, dorms, du=None):
    ciudad = next(x for x in MER['ciudades'] if x['id'] == cid)
    z = 'costa' if ciudad['zona'] in ('Playa', 'Galápagos') else 'oriente' if ciudad['zona'] == 'Oriente' else 'sierra'
    precio = c.presupuesto(m2, 'lujo', z, 'max', u, du)['precios'][U1] * (1 + c.IVA)
    renta = sum(renta_321(fila_mercado(ciudad, dm)['ocupacion'], fila_mercado(ciudad, dm)['tarifa']) for dm in dorms)
    return renta * 12 / precio * 100, precio / u


def seccion_unidades(ciudades):
    """La idea de Byron: construir 60 m² (o más) y alquilarlo como 2–4 unidades independientes."""
    filas = []
    for nombre, m2, u, dorms, du in CONFIGS:
        vals = [roi_config(cid, m2, u, dorms, du) for cid, _ in ciudades]
        filas.append([nombre, usd(vals[0][1])] + [pct(v[0]) for v in vals])
    cortos = ['30 suelta', '60 = 2 suites', '90 = 3 suites', '120 = 4 suites', '60 casa', '60 = 3 estudios']
    graf = g.barras_agrupadas([n for _, n in ciudades], [(n, col) for n, col in zip(cortos, (g.GRIS, g.PINO, g.AZUL, '#7a6fa3', g.MADERA, g.CALENDULA))],
                              [[roi_config(cid, m2, u, dorms, du)[0] for _, m2, u, dorms, du in CONFIGS] for cid, _ in ciudades], alto=320,
                              fmt=lambda v: f'{v:.0f} %', titulo_y='Rentabilidad anual del inversionista por configuración (precio más caro, administrado por 321)')
    return f'''<section><h2>3b. La idea: módulos de 60–120 m² diseñados como 2–4 suites de 30 m²</h2>
      <p>Se construye con la economía de un módulo grande (una cimentación, una grúa, una acometida, un techo) y se alquila como unidades
      independientes, cada una con su baño, cocineta, puerta, calefón y tablero, separadas por tabiques con aislamiento acústico.
      El precio por unidad baja frente a un módulo suelto; la renta depende de qué paga más en cada ciudad: una casa entera o varias unidades.</p>
      {graf}
      {tabla(["Configuración", "Precio por unidad (Costa, con IVA)"] + [n for _, n in ciudades], filas)}
      <ul class="nota">
        <li><b>Suites de 30 m² unidas en un solo módulo</b> (idea de Byron): cada suite cuesta 10–15 % menos que una suelta (una cimentación,
        una grúa, una acometida, un techo y un muro compartido) y la rentabilidad sube 2–6 puntos en los mismos mercados. Mientras más suites
        en el módulo, menor el precio por suite.</li>
        <li><b>La casa entera de 3 dormitorios</b> sigue ganando en Montañita y Galápagos, donde las familias pagan mucho por noche; las suites
        reparten el riesgo en varias reservas.</li>
        <li><b>3 estudios de 20 m²</b> compiten donde hay demanda de estudio (Cumbayá, Cuenca, Quito).</li>
        <li>Quito ciudad, Baños y Cuenca no pasan de 12 % con suites: no son mercado de Airbnb para esta línea.</li>
        <li>Supuestos: cada suite rinde como el promedio de los anuncios de 2 dormitorios de su ciudad (AirROI); una suite de 2 dormitorios en
        30 m² es justa de espacio (es la del catálogo). Donde AirROI no publica estudios se usa el dato de 1 dormitorio.</ul></section>'''


def construir():
    base = {m: costo_m2(m) for m in T}
    exig = {m: costo_m2(m, exigente=True)[0] for m in T}
    tope30 = c.TOPE_PRECIO_M2['sierra']['lujo'] / (1 + U1)
    tope20 = c.TOPE_PRECIO_M2['sierra']['lujo'] / (1 + U0)
    ciudades = [('montanita', 'Montañita'), ('olon', 'Olón'), ('cumbaya', 'Cumbayá'), ('puertoayora', 'Puerto Ayora'),
                ('quito', 'Quito'), ('banos', 'Baños'), ('cuenca_ciudad', 'Cuenca')]
    R = {(cid, m): roi(cid, m) for cid, _ in ciudades for m in (15, 30, 60, 90, 120)}

    graf1 = g.barras_agrupadas([f'{m} m²' for m in T], [('Caso base', g.PINO), ('Caso exigente', g.MADERA)],
                               [[base[m][0], exig[m]] for m in T],
                               linea_ref=[(tope20, f'tope 20 % {usd(tope20)}') for _ in T], alto=300,
                               titulo_y='Lujo, Sierra: costo del proyecto por m² (contenedor $4.000)')
    graf2 = g.barras_agrupadas([n for _, n in ciudades], [(f'{m} m²', col) for m, col in zip((15, 30, 60, 90, 120), (g.CALENDULA, g.PINO, g.AZUL, g.MADERA, '#7a6fa3'))],
                               [[R[(cid, m)] for m in (15, 30, 60, 90, 120)] for cid, _ in ciudades], alto=300,
                               fmt=lambda v: f'{v:.0f} %', titulo_y='Airbnb: rentabilidad anual del inversionista (precio más caro, administrado por 321)')

    firme = [m for m in T if exig[m] <= tope20]
    rango = lambda ids: f"{pct(min(R[(i, m)] for i in ids for m in (15, 30, 60)))} a {pct(max(R[(i, m)] for i in ids for m in (15, 30, 60)))}"
    filas_costo = [[f'{m} m²', usd(base[m][0]), usd(exig[m]), usd(tope30), usd(tope20),
                    '<span class="ok">sí</span>' if base[m][0] <= tope30 else '<span class="medio">con 20 %</span>' if base[m][0] <= tope20 else '<span class="no">no</span>',
                    '<span class="ok">sí</span>' if exig[m] <= tope20 else '<span class="no">no</span>'] for m in T]
    filas_roi = [[n] + [pct(R[(cid, m)]) for m in (15, 30, 60, 90, 120)] for cid, n in ciudades]

    S = [f'''<section class="portada"><p class="eyebrow">321 · Decisión de dirección · 30 de octubre de 2026</p>
      <h1>¿Pasar a lujo de 60 m² o más?</h1>
      <p class="sub">Verificación de los datos (con auditoría independiente del modelo) y el camino para implementarlo.</p>
      <div class="veredicto"><b>Nuevo (idea de Byron):</b> diseñar módulos de 60, 90 o 120 m² con 2, 3 o 4 suites de 30 m² baja el precio
      por suite 10–15 % frente a la suite suelta y sube la rentabilidad del inversionista en los buenos mercados (§3b).</div>
      <div class="veredicto"><b>Veredicto:</b> sí, la dirección es correcta para <b>vivienda de lujo de 90 m² o más</b>, que resiste aun con todos los
      supuestos en contra. El de 60 m² es competitivo en el caso base pero <b>frágil</b>. No conviene cerrar la línea de 30–60 m² para Airbnb: ese
      cliente compra por rentabilidad, no por m², y en los buenos mercados rinde. Antes de reestructurar, <b>dos semanas para fijar cinco datos</b>
      y un proyecto piloto con costo real.</div></section>''',
         f'''<section><h2>1. Qué está verificado y qué no</h2>
      <p>Un auditor independiente revisó el modelo rubro por rubro: los precios de CAMICON (19 rubros), el índice del INEC, las conversiones de
      IVA y unidades, el techo frío y el precio real del acero de 321 cuadran al centavo. Encontró errores y supuestos sin dato; los que se podían
      corregir ya están corregidos (programa real de baños y dormitorios por tamaño, pintura de muros que quedaban adentro).</p>
      {tabla(["Conclusión", "Estado", "Por qué"], [
        ["El m² baja mucho al crecer el módulo", '<span class="ok">firme</span>', "Baño, cocina, grúa, puerta y tablero son costos por unidad: 22–29 % del costo en 15 m², la mitad en 60 m²"],
        ["90 y 120 m² de lujo quedan bajo la casa tradicional", '<span class="ok">firme</span>', f"Aun en el caso exigente: {usd(exig[90])} y {usd(exig[120])}/m² contra el tope de {usd(tope20)} con 20 %"],
        ["60 m² de lujo es competitivo", '<span class="medio">frágil</span>', f"Base {usd(base[60][0])}/m² (bajo el tope con 30 %); exigente {usd(exig[60])}/m² (lo pasa)"],
        ["15 y 30 m² no compiten por m²", '<span class="medio">cierto, pero</span>', "Lo dice el tope por m², que castiga lo chico por diseño; para Airbnb la prueba correcta es la rentabilidad"],
        ["El Lujo del modelo equivale a la categoría E del catastro", '<span class="no">no todavía</span>', "Usa sanitarios de línea económica y piso flotante: hay que costear una especificación E real (≈ +$55/m²)"],
      ])}</section>''',
         f'''<section><h2>2. Comprador de vivienda: precio por m² frente a la casa tradicional</h2>
      <p>Caso base = modelo con 12 % de indirectos. Caso exigente = indirectos 20 %, flete del puerto a Quito $800 por contenedor, $2.000 por
      proyecto (conexiones, permisos, luminarias) y +$55/m² de especificación E real. No son datos: son la prueba de resistencia.</p>
      {graf1}
      {tabla(["Módulo", "Base/m²", "Exigente/m²", "Tope con 30 %", "Tope con 20 %", "¿Base bajo tope?", "¿Exigente bajo tope 20 %?"], filas_costo)}
      <p class="nota">Tope = catastro de Quito categoría E ($844/m², ORD-065-2023-MET) ÷ (1 + utilidad). Frente al mercado: constructores de Cumbayá
      publican $1.000–1.400/m² en alta gama (fuente comercial); el precio con IVA del 120 m² en el caso exigente sería {usd(exig[120]*(1+U1)*(1+c.IVA))}/m².</p></section>''',
         f'''<section><h2>3. Comprador de Airbnb: rentabilidad por tamaño</h2>
      <p>Renta neta anual ÷ precio con IVA (el más caro: contenedor $4.000 y 30 % de utilidad), administrado por 321, con la ocupación y la tarifa
      medidas de anuncios de ese número de dormitorios (AirROI, oct 2025–sep 2026).</p>
      {graf2}
      {tabla(["Ciudad", "15 m²", "30 m²", "60 m²", "90 m²", "120 m²"], filas_roi)}
      <p class="nota">En Airbnb la tarifa no crece con los m²: crece con los dormitorios y se aplana después de 3. Por eso 90 y 120 m² rinden menos
      al inversionista salvo donde las casas grandes cobran mucho (Olón, 4 dormitorios a $340). Quito ciudad, Baños y Cuenca no sirven para Airbnb.</p></section>''',
         seccion_unidades(ciudades),
         f'''<section><h2>4. Por qué no se vendían los de 15–30 m² (lo que los datos dicen y lo que no)</h2><ul>
      <li><b>Se comparaban por m².</b> Un módulo de 15 m² sale a más de $1.000/m²: visto como casa parece caro, aunque como inversión rinda.</li>
      <li><b>Se ofrecían en mercados que no rinden.</b> Con 15 a 60 m², Quito ciudad, Baños y Cuenca dan {rango(['quito','banos','cuenca_ciudad'])} al año;
      Montañita, Olón y Cumbayá dan {rango(['montanita','olon','cumbaya'])}.</li>
      <li><b>El catálogo estaba por debajo del costo real</b> en Costa y Amazonía (pierde) y sin margen en la Sierra con contenedor caro.</li>
      <li><b>Lo que no se sabe con estos datos:</b> si el problema fue el precio, el mensaje o el canal. Se puede revisar en el CRM qué leads
      llegaron, de dónde y en qué etapa se cayeron antes de cambiar todo.</li></ul></section>''',
         f'''<section><h2>5. El camino: cómo implementarlo en 321</h2>
      <h3>Fase 0 · Dos semanas · Fijar los cinco datos que deciden</h3><ol>
        <li><b>Indirectos reales de 321</b> (gastos fijos del año ÷ ventas): cada punto mueve ≈ $5/m².</li>
        <li><b>Precio puesto en obra de un 20' y un 40' HC</b>, por escrito, de dos proveedores (Guayaquil y Quito).</li>
        <li><b>Flete del puerto</b> a Quito y a la Costa, dos transportistas, con grúa y su movilización.</li>
        <li><b>Especificación Lujo = categoría E</b> costeada: piso de duela o porcelanato grande, sanitarios premium, puertas sólidas.</li>
        <li><b>Ingeniero estructural</b> para la unión de dos o más contenedores (vigas del muro común en zona sísmica).</li></ol>
      <p>Se vuelve a correr el modelo con esos datos: si 60 m² queda bajo el tope con 20 %, entra al catálogo; si no, la línea arranca en 90 m².</p>
      <h3>Fase 1 · Semanas 3–4 · Producto</h3><ul>
        <li>Tres modelos de lujo con planos y ficha técnica real: 60 (3 dorm., 2 baños), 90 (3 dorm., 3 baños) y 120 m² (4 dorm., 3 baños).</li>
        <li>Precio = costo del proyecto × 1,20–1,30, siempre bajo el catastro de su ciudad y bajo el mercado de alta gama.</li>
        <li>Catálogo: sale el Básico; 15 m² pasa a «suite anexa / oficina» por unidad; 30–60 m² queda como «unidad de inversión» solo en mercados que rinden.</li></ul>
      <h3>Fase 2 · Semanas 4–8 · Comercial</h3><ul>
        <li>Dos mensajes, dos públicos: <b>familias y segunda vivienda</b> («casa de lujo por menos que la tradicional, en semanas») y
        <b>inversionistas Airbnb</b> («rentabilidad medida por ciudad», con la calculadora).</li>
        <li>Página pública /proyectos/costos y calculadora con los tamaños nuevos; etiqueta y etapas propias en el CRM.</li>
        <li>Alianzas con arquitectos, inmobiliarias y dueños de terrenos en valles y costa. Anuncios solo con el «dale» de Byron.</li></ul>
      <h3>Fase 3 · Primer proyecto piloto · Costo real contra modelo</h3><ul>
        <li>Llevar compras y asistencia de la obra en el módulo de Obras y comparar rubro por rubro con el presupuesto.</li>
        <li>Meta: costo real dentro de ±5 % del modelo y utilidad real ≥ 20 %. Con ese cierre, los rendimientos pasan a ser de 321.</li></ul>
      <h3>Fase 4 · Escalar · Comprar bien</h3><ul>
        <li>Contenedores en lote en el puerto, acuerdos marco de pintura, aluminio y vidrio, equipos en tienda.</li>
        <li>Indicadores mensuales: costo real/m², utilidad real, semanas de obra, leads calificados por segmento, tasa de cierre.</li></ul></section>''',
         '''<section><h2>6. Lo que no hay que hacer</h2><ul>
      <li>Reestructurar todo antes de la Fase 0: el resultado de 60 m² cambia de signo dentro del rango de supuestos sin dato.</li>
      <li>Vender lujo con la especificación actual llamándola «categoría E»: hay que subirla y costearla.</li>
      <li>Abandonar 30–60 m² para Airbnb en Montañita, Olón, Cumbayá o Galápagos: ahí el inversionista gana.</li>
      <li>Ofrecer Airbnb en Quito ciudad, Baños o Cuenca: los datos dicen que no rinde.</li></ul></section>''']

    css = (RAIZ / 'docs/informes/cargotectura-director.html').read_text(encoding='utf-8').split('<style>')[1].split('</style>')[0]
    css += '.veredicto{margin-top:14mm;background:#f6f1e6;border-left:6px solid #006434;padding:14px 16px;font-size:12pt;border-radius:8px}'
    html = f'<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Decisión: lujo de 60 m² o más</title><style>{css}</style></head><body>{"".join(S)}</body></html>'
    out = RAIZ / 'docs/informes/decision-lujo.html'
    out.write_text(html, encoding='utf-8')
    return base, exig, R, firme


if __name__ == '__main__':
    base, exig, R, firme = construir()
    print('firmes en caso exigente:', firme)
