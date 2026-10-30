"""Informe PDF para el director de 321: costos de cargotectura, topes, márgenes y palancas. Sin IA: todo sale del modelo.

Genera docs/informes/cargotectura-director.html y, con Chromium (scripts/presupuesto/imprimir_pdf.js), el PDF.
Uso: python3 scripts/presupuesto/informe_cargotectura.py && node scripts/presupuesto/imprimir_pdf.js
"""
import json, sys
from html import escape
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import cargotectura as c   # noqa: E402
import graficos_svg as g   # noqa: E402

RAIZ = c.RAIZ
U0, U1 = c.UTILIDAD
ZONAS = [('sierra', 'Sierra'), ('costa', 'Costa'), ('oriente', 'Amazonía')]
ACAB = [('alto', 'Alto'), ('lujo', 'Lujo')]
T = (15, 30, 45, 60)
usd = g.usd
pct = lambda v, d=1: f'{v:.{d}f} %'.replace('.', ',')


def P(m2, a, z, cont='max', c5=False):
    if not c5:
        return c.presupuesto(m2, a, z, cont)
    q_orig = c.cantidades
    c.cantidades = lambda *x, **k: q_orig(*x, c5=True)
    try:
        return c.presupuesto(m2, a, z, cont)
    finally:
        c.cantidades = q_orig


def con_contenedor(m2, a, z, precio):
    viejo = dict(c.CONTENEDOR_USADO)
    c.CONTENEDOR_USADO['max'] = precio
    try:
        return c.presupuesto(m2, a, z, 'max')
    finally:
        c.CONTENEDOR_USADO.update(viejo)


def caps(r):
    d = {}
    for f in r['filas']:
        d[f['capitulo']] = d.get(f['capitulo'], 0) + f['subtotal']
    return d


def tabla(cab, filas, clase=''):
    h = ''.join(f'<th>{escape(x)}</th>' for x in cab)
    b = ''.join('<tr>' + ''.join(f'<td>{x}</td>' for x in f) + '</tr>' for f in filas)
    return f'<table class="{clase}"><thead><tr>{h}</tr></thead><tbody>{b}</tbody></table>'


def estado(r):
    t0, t1 = r['topes'][U0], r['topes'][U1]
    if r['proyecto_m2'] <= t1:
        return '<span class="ok">dentro con 30 %</span>'
    if r['proyecto_m2'] <= t0:
        return '<span class="medio">solo con 20 %</span>'
    return '<span class="no">pasa el tope</span>'


def construir():
    R = {(m, a, z): P(m, a, z) for m in T for a, _ in ACAB for z, _ in ZONAS}
    Rmin = {(m, a, z): P(m, a, z, 'min') for m in T for a, _ in ACAB for z, _ in ZONAS}
    ref = R[(30, 'lujo', 'sierra')]
    refmin = Rmin[(30, 'lujo', 'sierra')]
    dentro = [k for k, r in R.items() if r['proyecto_m2'] <= r['topes'][U1]]
    dentro_min = [k for k, r in Rmin.items() if r['proyecto_m2'] <= r['topes'][U1]]

    # Palancas medidas
    costa_c5 = P(30, 'lujo', 'costa', c5=True)
    ahorro_costa = costa_c5['costo_directo'] - R[(30, 'lujo', 'costa')]['costo_directo']
    fila_lana = next(f for f in ref['filas'] if f['clave'] == '100115')
    ahorro_lana = (c.CAM['100116'][2] - c.CAM['100115'][2]) * c.F_CAMICON * fila_lana['cantidad']
    ahorro_cont = R[(30, 'lujo', 'sierra')]['costo_directo'] - Rmin[(30, 'lujo', 'sierra')]['costo_directo']

    # Catálogo: utilidad implícita sobre el costo del proyecto (Premium = Lujo, más IVA)
    util_cat = []
    for m in (15, 30, 60):
        fila = [f'{m} m²', usd(c.CATALOGO[m]['lujo'])]
        for z, _ in ZONAS:
            a1 = c.CATALOGO[m]['lujo'] / Rmin[(m, 'lujo', z)]['costo_proyecto'] - 1
            a2 = c.CATALOGO[m]['lujo'] / R[(m, 'lujo', z)]['costo_proyecto'] - 1
            fila.append(f'{pct(a1*100)} → {pct(a2*100)}')
        util_cat.append(fila)

    S = []   # secciones html
    # ── Portada
    S.append(f'''<section class="portada">
      <p class="eyebrow">321 · Informe de dirección · {c.lv.IPCO and "30 de octubre de 2026"}</p>
      <h1>Cuánto cuesta y cuánto deja la cargotectura</h1>
      <p class="sub">Costo por m² de los módulos en contenedor (15, 30, 45 y 60 m²), en acabado Alto y Lujo, para Sierra, Costa y
      Amazonía; el tope que pone la obra tradicional; la utilidad que deja el catálogo y dónde se gana comprando bien.</p>
      <div class="kpis">
        <div><b>{usd(ref["proyecto_m2"])}</b><span>costo del proyecto por m² · Lujo 30 m² Sierra (contenedor $4.000)</span></div>
        <div><b>{usd(c.TOPE_PRECIO_M2["sierra"]["lujo"])}</b><span>m² de la casa tradicional de lujo en Quito (catastro)</span></div>
        <div><b>{usd(ref["topes"][U1])}–{usd(ref["topes"][U0])}</b><span>costo máximo por m² para ganar 30 % → 20 %</span></div>
        <div><b>{len(dentro)} de {len(R)}</b><span>configuraciones dentro del tope con 30 % y contenedor caro ({len(dentro_min)} con contenedor de $2.500)</span></div>
      </div>
    </section>''')

    # ── Resumen ejecutivo
    S.append(f'''<section><h2>1. Resumen ejecutivo</h2><ol class="claves">
      <li><b>En la Sierra el Lujo es el negocio.</b> La casa tradicional de lujo vale {usd(c.TOPE_PRECIO_M2["sierra"]["lujo"])}/m² en el catastro de Quito. El Lujo en
      contenedor cuesta {usd(R[(30,"lujo","sierra")]["proyecto_m2"])}/m² (30 m²), {usd(R[(45,"lujo","sierra")]["proyecto_m2"])} (45 m²) y {usd(R[(60,"lujo","sierra")]["proyecto_m2"])} (60 m²) con el
      contenedor más caro: los tres quedan bajo el tope con 30 % de utilidad.</li>
      <li><b>El Alto solo compite en 60 m²</b>: la casa tradicional de ese nivel vale {usd(c.TOPE_PRECIO_M2["sierra"]["alto"])}/m² y el contenedor de 30 m² Alto cuesta {usd(R[(30,"alto","sierra")]["proyecto_m2"])}/m².</li>
      <li><b>El módulo de 15 m² no compite por m²</b> en ninguna región ({usd(R[(15,"lujo","sierra")]["proyecto_m2"])}/m² en Lujo Sierra): baño, cocina, puerta y grúa pesan igual que en 30 m².
      Se vende por unidad, como anexo.</li>
      <li><b>La Costa ya no pierde tanto:</b> con techo frío (cumple la NEC) y mantenimiento de la pintura de fábrica en vez del sistema marino completo,
      el Lujo de 30 m² bajó {usd(ahorro_costa)} de costo directo. Con el contenedor comprado barato en el puerto, el de 60 m² entra en el tope con 30 %
      y el de 30–45 m² queda a menos de $20/m² del tope con 20 %.</li>
      <li><b>El contenedor decide la utilidad:</b> pagar $2.500 en vez de $4.000 baja {usd(ahorro_cont)} el costo del módulo de 30 m² ({usd(ahorro_cont/30)}/m²).</li>
      <li><b>El catálogo está barato en la Sierra y pierde en Costa y Amazonía</b> (tabla §8). Hay espacio para subir el Lujo de la Sierra hasta el tope.</li>
    </ol></section>''')

    # ── Reglas y método
    S.append(f'''<section><h2>2. Reglas de 321 y cómo se calcula</h2>
      <div class="dos"><div><h3>Reglas (Byron, 30/10/2026)</h3><ul>
        <li>La referencia es el <b>costo por m²</b>.</li><li>Solo <b>Lujo</b> y <b>Alto</b>.</li>
        <li><b>Precio = costo del proyecto × (1 + 20 a 30 %)</b>, más IVA. Costo del proyecto = costo directo + indirectos ({pct(c.INDIRECTOS*100,0)}; referencia pública hasta que 321 dé el suyo).</li>
        <li><b>Tope:</b> el precio por m² sin IVA no pasa el de la obra tradicional del mismo acabado (catastro).</li>
        <li>Contenedor usado <b>$2.500–4.000</b> según estado · grúa <b>máximo {c.HORAS_GRUA} h</b> · catálogo <b>más IVA</b>.</li></ul></div>
      <div><h3>Método (el de Compras Públicas)</h3><ol>
        <li>Cantidad de obra de cada rubro con su memoria de cálculo (medidas ISO 668 del contenedor).</li>
        <li>Precio unitario con fuente, en orden: dato 321 → CAMICON OCT-DIC 2025 × IPCO {c.F_CAMICON:.4f} → APU públicos verificados y CYPE Ecuador → tienda formal.</li>
        <li>Todas las fuentes son <b>costo directo</b> (verificado): CAMICON lo declara, de los APU se toma el directo sin su 20 % de indirectos y utilidad, CYPE publica directo.</li>
        <li>Lo que no tiene precio con fuente no se suma y se lista.</li></ol></div></div>
      {tabla(["Fuente", "Qué aporta", "Período"], [
        ["CAMICON", "509 rubros y 6.081 insumos de Quito (costo directo)", "oct–dic 2025"],
        ["INEC IPCO", "índice general de la construcción para traer CAMICON a hoy (306,92 → 316,92)", "dic 2025 → sep 2026"],
        ["Catastro de Quito, ORD-065-2023-MET", "valor del m² de construcción por estructura y acabado (tope Sierra)", "2024-2025"],
        ["Catastro de Guayaquil, Gaceta 17", "valor del m² por tipología (tope Costa)", "2024-2025"],
        ["CYPE Ecuador", "grúa, limpieza abrasiva, repintado y poliuretano", "consultado 30/10/2026"],
        ["APU públicos (Daule, Quinindé)", "pintura epóxica, madera alistonada; % de indirectos de referencia", "2025"],
        ["Kywi (tienda formal)", "Alexa, pintura de techo frío IMPAC 5000, comparación de 31 insumos", "30/10/2026"],
        ["321", "contenedor usado, transporte, acero real de la bodega ($4,23/kg)", "2025-2026"],
      ])}</section>''')

    # ── Tope
    refs = [('UIO D', 650), ('UIO E', 844), ('UIO E acero', 914), ('GYE ER6', 672), ('GYE ER7', 768), ('GYE ER8', 896), ('CUE D', 886.88), ('CUE E', 1182.50)]
    S.append(f'''<section><h2>3. El tope: cuánto vale el m² de la obra tradicional</h2>
      <p>Cargotectura promete mejor precio y mejor tiempo. El tope es el valor oficial de reposición por m² de construcción (sin terreno) que
      fija cada municipio para su catastro. Sierra usa Quito (Alto = D $650, Lujo = E $844); Costa usa Guayaquil (ER6 $672, ER7 $768);
      Amazonía, que no tiene tabla, usa la más baja de las dos. La ordenanza de Quito no define las letras A–E: se toma E como la categoría más alta.</p>
      {g.barras_agrupadas([x[0] for x in refs], [('USD por m² de construcción (valor de reposición del catastro)', g.PINO)], [[v] for _, v in refs], alto=280)}
      <p class="nota">UIO = Quito (ORD-065-2023-MET, Tabla 1; hormigón armado unifamiliar salvo «acero»): D y E son las dos categorías de acabado más altas.
      GYE = Guayaquil (Gaceta 17, Anexo A): ER6 primera alto, ER7 y ER8 lujo. CUE = Cuenca (ordenanza de tipologías 2024-2025): clases D y E.</p>
      <p class="nota">Costo del proyecto máximo por m² = valor del catastro ÷ (1 + utilidad). Sierra Lujo: {usd(c.TOPE_PRECIO_M2["sierra"]["lujo"]/(1+U1))} (30 %) a
      {usd(c.TOPE_PRECIO_M2["sierra"]["lujo"]/(1+U0))} (20 %). Sierra Alto: {usd(c.TOPE_PRECIO_M2["sierra"]["alto"]/(1+U1))} a {usd(c.TOPE_PRECIO_M2["sierra"]["alto"]/(1+U0))}.</p></section>''')

    # ── Resultados por región
    graf = []
    for z, zn in ZONAS:
        vals = [[R[(m, 'alto', z)]['proyecto_m2'], R[(m, 'lujo', z)]['proyecto_m2']] for m in T]
        graf.append(f'<h3>{zn}</h3>' + g.barras_agrupadas([f'{m} m²' for m in T], [('Alto', g.MADERA), ('Lujo', g.PINO)], vals,
                    linea_ref=[(R[(m, 'lujo', z)]['topes'][U1], f'tope Lujo {usd(R[(m,"lujo",z)]["topes"][U1])}') for m in T], alto=250,
                    titulo_y='Costo del proyecto por m² (contenedor $4.000)'))
    filas = []
    for z, zn in ZONAS:
        for a, an in ACAB:
            for m in T:
                r, rm = R[(m, a, z)], Rmin[(m, a, z)]
                filas.append([zn, an, f'{m} m²', usd(r['directo_m2']), f'{usd(rm["proyecto_m2"])} → <b>{usd(r["proyecto_m2"])}</b>',
                              f'{usd(r["topes"][U1])}–{usd(r["topes"][U0])}', estado(r), f'{usd(rm["precios"][U0])} – {usd(r["precios"][U1])}'])
    S.append(f'''<section><h2>4. Resultados: costo por m² contra el tope</h2>
      <p>Barras: costo del proyecto por m² con el contenedor caro. Raya roja: costo máximo para ganar 30 % (Lujo). Detalle completo en la tabla.</p>
      {"".join(graf)}
      {tabla(["Región", "Acabado", "Módulo", "Directo/m²", "Proyecto/m² ($2.500 → $4.000)", "Tope (30 %–20 %)", "Estado ($4.000)", "Precio sin IVA"], filas, "chica")}
    </section>''')

    # ── Composición
    orden = ['Contenedor', 'Envolvente', 'Carpintería y vidrio', 'Protección', 'Hidrosanitarias', 'Pisos', 'Eléctricas', 'Cubierta',
             'Vanos y refuerzos', 'Baño', 'Cimentación', 'Transporte', 'Preliminares', 'Final']
    col = {k: g.SERIE[i % len(g.SERIE)] for i, k in enumerate(orden)}
    filas_ap = []
    for z, zn in ZONAS:
        d = caps(R[(30, 'lujo', z)])
        filas_ap.append((f'Lujo 30 m² · {zn}', [(k, d[k] / 30, col[k]) for k in orden if k in d]))
    for m in T:
        d = caps(R[(m, 'lujo', 'sierra')])
        filas_ap.append((f'Lujo {m} m² · Sierra', [(k, d[k] / m, col[k]) for k in orden if k in d]))
    S.append(f'''<section><h2>5. Dónde se va el dinero</h2>
      <p>Costo directo por m², repartido por capítulo. Arriba, el mismo módulo en las tres regiones; abajo, los cuatro tamaños en la Sierra.</p>
      {g.barras_apiladas_h(filas_ap)}
      <p class="nota">El contenedor, la envolvente (aislamiento y paredes) y las ventanas son más de la mitad del costo. En módulos chicos pesan
      más el baño, la cocina y la grúa por cada m².</p></section>''')

    # ── Cascada
    d, pr = ref['costo_directo'], ref['costo_proyecto']
    S.append(f'''<section><h2>6. Del costo al precio (Lujo 30 m², Sierra, contenedor $4.000)</h2>
      {g.cascada([("Costo directo", d, True), (f"Indirectos {pct(c.INDIRECTOS*100,0)}", pr - d, False), (f"Utilidad {pct(U1*100,0)}", ref["precios"][U1] - pr, False),
                  ("Precio sin IVA", ref["precios"][U1], True), ("IVA 15 %", ref["precios"][U1] * c.IVA, False), ("Precio con IVA", ref["precios"][U1] * (1 + c.IVA), True)])}
      <p class="nota">Con 20 % de utilidad el precio sin IVA sería {usd(ref["precios"][U0])}; con el contenedor de $2.500 y 20 %, {usd(refmin["precios"][U0])}.
      El catálogo vende este módulo en {usd(c.CATALOGO[30]["lujo"])} más IVA.</p></section>''')

    # ── Sensibilidad contenedor
    xs = [2500, 3000, 3500, 4000]
    series = [(f'{m} m²', col_, [con_contenedor(m, 'lujo', 'sierra', p)['proyecto_m2'] for p in xs]) for m, col_ in zip((30, 45, 60), (g.PINO, g.AZUL, g.MADERA))]
    S.append(f'''<section><h2>7. Cuánto pesa el precio del contenedor</h2>
      <p>Costo del proyecto por m² del Lujo en la Sierra según lo que se pague por el contenedor usado. La raya roja es el costo máximo para ganar 30 %.</p>
      {g.lineas(xs, series, fmt_x=lambda v: usd(v), linea_h=(c.TOPE_PRECIO_M2["sierra"]["lujo"]/(1+U1), "tope 30 %"))}
      <p class="nota">Cada $500 de diferencia en el contenedor mueven el costo {usd(500*(1+c.INDIRECTOS)/30)}/m² en 30 m² y {usd(500*2*(1+c.INDIRECTOS)/60)}/m² en 60 m² (dos contenedores).
      Comprar en lote en el puerto de Guayaquil, eligiendo estado, es la palanca más grande. Referencia pública: Loinde publicó un 20' en $2.100 (2022);
      no hay precio formal de 2024–2026.</p></section>''')

    # ── Catálogo
    S.append(f'''<section><h2>8. Lo que deja hoy el catálogo</h2>
      <p>Utilidad implícita del precio del catálogo (Premium = Lujo, más IVA) sobre el costo del proyecto, con contenedor de $2.500 → $4.000.</p>
      {tabla(["Módulo", "Catálogo", "Sierra", "Costa", "Amazonía"], util_cat)}
      <p class="nota">La regla pide 20–30 %. En la Sierra el catálogo solo la cumple si el contenedor sale barato; en Costa y Amazonía el precio de
      catálogo no cubre el costo con contenedor caro. Precio de Lujo que respeta la regla y el tope en la Sierra: 30 m² {usd(refmin["precios"][U0])}–{usd(ref["precios"][U1])};
      60 m² {usd(Rmin[(60,"lujo","sierra")]["precios"][U0])}–{usd(R[(60,"lujo","sierra")]["precios"][U1])} (sin IVA).</p></section>''')

    # ── Costa y tropicalización
    S.append(f'''<section><h2>9. Tropicalización y las decisiones de la Costa</h2>
      {tabla(["Región", "Norma y clima", "Qué lleva"], [
        ["Sierra", "NEC-HS-EE zonas 3–4; Quito UV > 11 en 179 días (2023); sismo Z 0,40", "Poliuretano pegado al acero + EPS (Alto) o lana de vidrio (Lujo); Sa 1 + anticorrosivo y esmalte"],
        ["Costa", "Zona 1; corrosividad C4 medida en Manabí (C5 en costa muy salina); sismo Z 0,50", "Mantenimiento de la pintura de fábrica + poliuretano en muros; techo frío IMPAC 5000 (SRI 110); base elevada 0,60 m; ventilación cruzada"],
        ["Amazonía", "Zona 2; lluvia de 10 min: Puyo 138 mm/h, Tena 132 mm/h (INAMHI)", "Sa 2½ + epóxica; segunda cubierta con aleros de 0,90 m, canal y bajantes; base elevada"],
        ["Galápagos", "LOREG: mano de obra local (art. 45), inspección de bioseguridad de la carga (art. 107)", "Se cotiza aparte"],
      ])}
      <h3>Por qué la Costa bajó</h3><ul>
        <li><b>Techo frío en lugar de segunda cubierta.</b> La NEC-HS-EE pide en zona 1 techos de baja pendiente con SRI ≥ 78. IMPAC 5000 blanco declara SRI 110,
        se vende en Kywi ($22,73/gal) y se adhiere a lámina galvanizada. Estudios en techos metálicos tropicales: superficie hasta 6,6 °C menos (Malang, 2024);
        Florida Solar Energy Center: 18–26 % menos energía de enfriamiento con techo metálico blanco.</li>
        <li><b>Mantener la pintura de fábrica en vez de quitarla.</b> El contenedor sale de fábrica con zinc 25 µm + epóxico 40 µm + acrílico 40 µm (105 µm, Sa 2½).
        Hempel acepta la reparación puntual con preparación mecánica St 3 y repintado cuando no se puede chorrear. Ahorro frente al sistema C5 completo en el Lujo
        de 30 m²: <b>{usd(ahorro_costa)}</b> de costo directo. El sistema C5 completo (Sa 2½ + epóxica + poliuretano, 260–320 µm) queda para frente al mar.</li>
        <li><b>Comprar en el puerto.</b> El contenedor no viaja a Quito; el transporte al sitio es el de 321 ($700 por viaje).</li></ul>
      <p class="nota">Si el cliente pone aire acondicionado, la NEC-HS-EE exige cubierta R-3,5 (U ≤ 0,273) en espacios climatizados: la mejora se cotiza aparte.</p></section>''')

    # ── Compras
    t = sorted([x for x in c.json.loads((RAIZ / 'scripts/presupuesto/camicon-vs-tiendas.json').read_text(encoding='utf-8')) if x.get('diferencia_pct') is not None],
               key=lambda x: x['diferencia_pct'])
    S.append(f'''<section><h2>10. Dónde se gana: compras</h2>
      <p>Precio de Kywi (sin IVA) frente a CAMICON para el mismo insumo o su equivalente (30/10/2026).</p>
      {g.divergente([(x['nombre_camicon'][:46], x['diferencia_pct']) for x in t])}
      {tabla(["Palanca", "Ahorro medido", "Cómo"], [
        ["Contenedor a $2.500 en vez de $4.000 (30 m²)", usd(ahorro_cont), "Comprar en lote en el puerto, elegir estado, negociar"],
        ["Costa: mantenimiento de la pintura de fábrica + techo frío en vez del sistema C5 completo (Lujo 30 m²)", usd(ahorro_costa), "Ya aplicado; el C5 queda para frente al mar"],
        ["Lana de vidrio en vez de lana de roca (Lujo 30 m² Sierra)", usd(ahorro_lana), "Ya aplicado: mismo espesor, la cuarta parte del precio"],
        ["Equipos de marca (calefón, breakers) en tienda", "calefón −41 %, breaker −36 %", "Cotizar en tienda antes de usar CAMICON"],
        ["Materiales comunes por volumen al distribuidor", "Kywi +8 % a +32 %", "Cemento, gypsum, galvalume, PVC, cable: Disensa, Kubiec, Novacero, Adelca"],
      ])}</section>''')

    # ── Riesgos y datos
    S.append(f'''<section><h2>11. Riesgos y datos a confirmar</h2><ul>
      <li><b>Indirectos de 321:</b> el modelo usa {pct(c.INDIRECTOS*100,0)} (GAD de Quinindé 2025). Cada punto de indirectos mueve el costo del Lujo 30 m² Sierra {usd(ref["costo_directo"]*0.01/30)}/m².</li>
      <li><b>Precio del contenedor:</b> sin precio formal público de 2024–2026; se usa el rango de 321.</li>
      <li><b>Categorías del catastro de Quito:</b> la equivalencia E = Lujo y D = Alto es una lectura (la ordenanza no define las letras).</li>
      <li><b>Imprimante del techo frío</b> y <b>mosquiteros</b>: sin precio publicado en tienda formal; no están sumados.</li>
      <li><b>Durabilidad en la Costa:</b> el mantenimiento de la pintura de fábrica dura menos que un sistema C5 completo; frente al mar conviene el C5.</li>
      <li><b>Tiempo de la obra tradicional:</b> no hay estadística oficial; las fuentes comerciales dan 6–14 meses.</li></ul></section>''')

    # ── Anexo: detalle
    anexos = []
    for k, tit in (((30, 'lujo', 'sierra'), 'Lujo 30 m² · Sierra'), ((30, 'lujo', 'costa'), 'Lujo 30 m² · Costa')):
        r = R[k]
        anexos.append(f'<h3>{tit} · costo directo {usd(r["costo_directo"], 2)}</h3>' + tabla(['Capítulo', 'Rubro', 'Cant.', 'Unidad', 'P. unit.', 'Subtotal', 'Origen'],
                      [[f['capitulo'], escape(f['descripcion'][:70]), f'{f["cantidad"]:.2f}', f['unidad'], usd(f['pu_hoy'], 2), usd(f['subtotal'], 2), escape(f['origen'][:60])] for f in r['filas']], 'chica'))
    S.append(f'<section><h2>Anexo · Detalle rubro por rubro</h2>{"".join(anexos)}<p class="nota">Todos los módulos, rubro por rubro y con memoria de cálculo: docs/45-presupuesto-cargotectura.md.</p></section>')

    css = '''
    @page { size: A4; margin: 16mm 14mm; }
    body { font-family: Inter, Helvetica, Arial, sans-serif; color: #23212c; font-size: 10.5pt; line-height: 1.5; }
    h1 { font-size: 34pt; line-height: 1.02; letter-spacing: -0.03em; margin: 8px 0 12px; font-weight: 600; }
    h2 { font-size: 17pt; letter-spacing: -0.01em; margin: 0 0 10px; border-bottom: 3px solid #fcbd1c; padding-bottom: 6px; font-weight: 600; }
    h3 { font-size: 12pt; margin: 16px 0 6px; font-weight: 600; }
    section { page-break-before: always; }
    section.portada { page-break-before: auto; padding-top: 30mm; }
    .eyebrow { text-transform: uppercase; letter-spacing: .08em; color: #006434; font-size: 9pt; }
    .sub { font-size: 12.5pt; max-width: 150mm; }
    .kpis { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 18mm; }
    .kpis div { background: #f6f1e6; border-radius: 12px; padding: 14px; }
    .kpis div:first-child { background: #006434; color: #fff; }
    .kpis b { display: block; font-size: 24pt; letter-spacing: -0.02em; font-weight: 600; }
    .kpis span { font-size: 9pt; opacity: .85; }
    .claves li { margin-bottom: 8px; }
    .dos { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    table { width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 9pt; }
    table.chica { font-size: 7.5pt; }
    th { text-align: left; background: #23212c; color: #fff; padding: 5px 6px; font-weight: 500; }
    td { padding: 4px 6px; border-bottom: 1px solid #e6e1d6; vertical-align: top; }
    tr:nth-child(even) td { background: #faf8f3; }
    .ok { color: #006434; font-weight: 600; } .medio { color: #9a6b00; font-weight: 600; } .no { color: #b42318; font-weight: 600; }
    .nota { font-size: 9pt; color: #55525e; }
    svg { width: 100%; height: auto; margin: 6px 0; }
    '''
    html = f'<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Cargotectura · informe de dirección 321</title><style>{css}</style></head><body>{"".join(S)}</body></html>'
    out = RAIZ / 'docs/informes'
    out.mkdir(parents=True, exist_ok=True)
    (out / 'cargotectura-director.html').write_text(html, encoding='utf-8')
    return out / 'cargotectura-director.html'


if __name__ == '__main__':
    print(construir())
