"""Gráficos SVG sin dependencias para los informes de presupuesto (el entorno no tiene matplotlib). Sin IA: dibuja datos."""
from html import escape

TINTA, GRIS, LINEA, FONDO = '#23212c', '#8a8794', '#e6e1d6', '#ffffff'
PINO, CALENDULA, ROJO, AZUL, MADERA = '#006434', '#fcbd1c', '#b42318', '#2f5d8a', '#b98350'
SERIE = [PINO, CALENDULA, AZUL, MADERA, '#6b8f71', '#c96f3b', '#7a6fa3', '#4c9aa6', '#a3a3a3', '#d4b483', '#5a5a5a', '#9cc5a1', '#e3a587', '#3d3d6b']


def usd(n, dec=0):
    s = f'{n:,.{dec}f}'.replace(',', 'X').replace('.', ',').replace('X', '.')
    return f'${s}'


def _txt(x, y, t, size=11, color=TINTA, anchor='start', weight=400, extra=''):
    return f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" fill="{color}" text-anchor="{anchor}" font-weight="{weight}" {extra}>{escape(str(t))}</text>'


def barras_agrupadas(grupos, series, valores, ancho=760, alto=300, linea_ref=None, fmt=usd, titulo_y=''):
    """grupos: etiquetas del eje x · series: [(nombre, color)] · valores[g][s] = número o None.
    linea_ref: lista por grupo de (valor, etiqueta) o None: una raya horizontal sobre el grupo (p. ej. el tope)."""
    m_izq, m_der, m_sup, m_inf = 56, 12, 28, 46
    w, h = ancho - m_izq - m_der, alto - m_sup - m_inf
    vmax = max([v for fila in valores for v in fila if v is not None] + [r[0] for r in (linea_ref or []) if r]) * 1.12
    out = [f'<svg viewBox="0 0 {ancho} {alto}" xmlns="http://www.w3.org/2000/svg" font-family="Inter, Helvetica, Arial, sans-serif">']
    for k in range(5):
        v = vmax * k / 4
        y = m_sup + h - h * k / 4
        out.append(f'<line x1="{m_izq}" x2="{ancho-m_der}" y1="{y:.1f}" y2="{y:.1f}" stroke="{LINEA}" />')
        out.append(_txt(m_izq - 6, y + 4, fmt(v), 10, GRIS, 'end'))
    if titulo_y:
        out.append(_txt(m_izq, 14, titulo_y, 10, GRIS))
    gw = w / len(grupos)
    bw = min(34, gw * 0.8 / len(series))
    for g, nombre in enumerate(grupos):
        x0 = m_izq + g * gw + (gw - bw * len(series)) / 2
        for s, (sn, color) in enumerate(series):
            v = valores[g][s]
            if v is None:
                continue
            bh = h * v / vmax
            x = x0 + s * bw
            out.append(f'<rect x="{x:.1f}" y="{m_sup+h-bh:.1f}" width="{bw-3:.1f}" height="{bh:.1f}" rx="3" fill="{color}" />')
            out.append(_txt(x + (bw - 3) / 2, m_sup + h - bh - 4, fmt(v), 9, TINTA, 'middle'))
        if linea_ref and linea_ref[g]:
            v, et = linea_ref[g]
            y = m_sup + h - h * v / vmax
            out.append(f'<line x1="{m_izq+g*gw+4:.1f}" x2="{m_izq+(g+1)*gw-4:.1f}" y1="{y:.1f}" y2="{y:.1f}" stroke="{ROJO}" stroke-width="2" stroke-dasharray="5 3" />')
            out.append(_txt(m_izq + (g + 1) * gw - 6, y - 4, et, 9, ROJO, 'end'))
        out.append(_txt(m_izq + g * gw + gw / 2, alto - m_inf + 16, nombre, 11, TINTA, 'middle', 500))
    lx = m_izq
    for sn, color in series:
        out.append(f'<rect x="{lx}" y="{alto-16}" width="10" height="10" rx="2" fill="{color}" />')
        out.append(_txt(lx + 14, alto - 7, sn, 10))
        lx += 22 + 6.2 * len(sn)
    if linea_ref:
        out.append(f'<line x1="{lx}" x2="{lx+18}" y1="{alto-11}" y2="{alto-11}" stroke="{ROJO}" stroke-width="2" stroke-dasharray="5 3" />')
        out.append(_txt(lx + 22, alto - 7, 'Tope (obra tradicional)', 10, ROJO))
    out.append('</svg>')
    return ''.join(out)


def barras_apiladas_h(filas, ancho=760, alto_fila=34, fmt=usd):
    """filas: [(etiqueta, [(parte, valor, color)])] → barras horizontales apiladas con leyenda de partes."""
    m_izq, m_der = 150, 70
    tot = max(sum(v for _, v, _ in partes) for _, partes in filas)
    w = ancho - m_izq - m_der
    partes_leyenda = []
    for _, partes in filas:
        for p, _, c in partes:
            if p not in [x[0] for x in partes_leyenda]:
                partes_leyenda.append((p, c))
    filas_ley = (len(partes_leyenda) + 3) // 4
    alto = len(filas) * alto_fila + 16 + filas_ley * 18
    out = [f'<svg viewBox="0 0 {ancho} {alto}" xmlns="http://www.w3.org/2000/svg" font-family="Inter, Helvetica, Arial, sans-serif">']
    for i, (et, partes) in enumerate(filas):
        y = 6 + i * alto_fila
        out.append(_txt(m_izq - 8, y + alto_fila / 2 + 2, et, 11, TINTA, 'end', 500))
        x = m_izq
        for p, v, c in partes:
            bw = w * v / tot
            out.append(f'<rect x="{x:.1f}" y="{y+4}" width="{max(bw-1,0):.1f}" height="{alto_fila-12}" fill="{c}" />')
            if bw > 34:
                out.append(_txt(x + bw / 2, y + alto_fila / 2 + 2, f'{v/sum(q for _, q, _ in partes)*100:.0f} %', 9, '#fff', 'middle'))
            x += bw
        out.append(_txt(x + 6, y + alto_fila / 2 + 2, fmt(sum(v for _, v, _ in partes)), 10, TINTA))
    y0 = len(filas) * alto_fila + 16
    for k, (p, c) in enumerate(partes_leyenda):
        cx, cy = 10 + (k % 4) * (ancho / 4), y0 + (k // 4) * 18
        out.append(f'<rect x="{cx}" y="{cy}" width="10" height="10" rx="2" fill="{c}" />')
        out.append(_txt(cx + 14, cy + 9, p, 10))
    out.append('</svg>')
    return ''.join(out)


def cascada(pasos, ancho=760, alto=280, fmt=usd):
    """pasos: [(etiqueta, valor, es_total)] → gráfico de cascada (cómo se llega del costo al precio)."""
    m_izq, m_der, m_sup, m_inf = 56, 12, 20, 40
    w, h = ancho - m_izq - m_der, alto - m_sup - m_inf
    acum, maxv = 0.0, 0.0
    barras = []
    for et, v, total in pasos:
        if total:
            barras.append((et, 0, v, True)); acum = v
        else:
            barras.append((et, acum, acum + v, False)); acum += v
        maxv = max(maxv, acum)
    maxv *= 1.1
    bw = w / len(barras)
    out = [f'<svg viewBox="0 0 {ancho} {alto}" xmlns="http://www.w3.org/2000/svg" font-family="Inter, Helvetica, Arial, sans-serif">']
    for k in range(5):
        y = m_sup + h - h * k / 4
        out.append(f'<line x1="{m_izq}" x2="{ancho-m_der}" y1="{y:.1f}" y2="{y:.1f}" stroke="{LINEA}" />')
        out.append(_txt(m_izq - 6, y + 4, fmt(maxv * k / 4), 10, GRIS, 'end'))
    for i, (et, a, b, total) in enumerate(barras):
        x = m_izq + i * bw + bw * 0.15
        y1, y2 = m_sup + h - h * b / maxv, m_sup + h - h * a / maxv
        out.append(f'<rect x="{x:.1f}" y="{y1:.1f}" width="{bw*0.7:.1f}" height="{y2-y1:.1f}" rx="3" fill="{TINTA if total else PINO}" />')
        out.append(_txt(x + bw * 0.35, y1 - 5, fmt(b - a if not total else b), 10, TINTA, 'middle', 600))
        out.append(_txt(x + bw * 0.35, alto - m_inf + 16, et, 10, TINTA, 'middle'))
    out.append('</svg>')
    return ''.join(out)


def lineas(xs, series, ancho=760, alto=260, fmt_x=str, fmt_y=usd, linea_h=None):
    """series: [(nombre, color, [y por x])] · linea_h: (valor, etiqueta) raya horizontal."""
    m_izq, m_der, m_sup, m_inf = 56, 90, 16, 40
    w, h = ancho - m_izq - m_der, alto - m_sup - m_inf
    ys = [y for _, _, v in series for y in v] + ([linea_h[0]] if linea_h else [])
    ymin, ymax = min(ys) * 0.9, max(ys) * 1.08
    X = lambda i: m_izq + w * i / (len(xs) - 1)
    Y = lambda v: m_sup + h - h * (v - ymin) / (ymax - ymin)
    out = [f'<svg viewBox="0 0 {ancho} {alto}" xmlns="http://www.w3.org/2000/svg" font-family="Inter, Helvetica, Arial, sans-serif">']
    for k in range(5):
        v = ymin + (ymax - ymin) * k / 4
        out.append(f'<line x1="{m_izq}" x2="{m_izq+w}" y1="{Y(v):.1f}" y2="{Y(v):.1f}" stroke="{LINEA}" />')
        out.append(_txt(m_izq - 6, Y(v) + 4, fmt_y(v), 10, GRIS, 'end'))
    for i, x in enumerate(xs):
        out.append(_txt(X(i), alto - m_inf + 16, fmt_x(x), 10, TINTA, 'middle'))
    if linea_h:
        out.append(f'<line x1="{m_izq}" x2="{m_izq+w}" y1="{Y(linea_h[0]):.1f}" y2="{Y(linea_h[0]):.1f}" stroke="{ROJO}" stroke-width="2" stroke-dasharray="5 3" />')
        out.append(_txt(m_izq + w + 4, Y(linea_h[0]) + 4, linea_h[1], 9, ROJO))
    for nombre, color, v in series:
        pts = ' '.join(f'{X(i):.1f},{Y(y):.1f}' for i, y in enumerate(v))
        out.append(f'<polyline points="{pts}" fill="none" stroke="{color}" stroke-width="3" />')
        for i, y in enumerate(v):
            out.append(f'<circle cx="{X(i):.1f}" cy="{Y(y):.1f}" r="3.5" fill="{color}" />')
        out.append(_txt(m_izq + w + 4, Y(v[-1]) + 4, nombre, 10, color, 'start', 600))
    out.append('</svg>')
    return ''.join(out)


def divergente(filas, ancho=760, fmt=lambda v: f'{v:+.0f} %'):
    """filas: [(etiqueta, valor %)] → barras a izquierda (negativo) y derecha (positivo) de un eje central."""
    alto_f = 22
    alto = len(filas) * alto_f + 30
    cx, m_izq = ancho * 0.62, 10
    vmax = max(abs(v) for _, v in filas) * 1.15
    esc = (ancho - cx - 50) / vmax
    out = [f'<svg viewBox="0 0 {ancho} {alto}" xmlns="http://www.w3.org/2000/svg" font-family="Inter, Helvetica, Arial, sans-serif">']
    out.append(f'<line x1="{cx}" x2="{cx}" y1="4" y2="{alto-24}" stroke="{TINTA}" />')
    for i, (et, v) in enumerate(filas):
        y = 6 + i * alto_f
        color = ROJO if v > 0 else PINO
        x = cx if v > 0 else cx + v * esc
        out.append(f'<rect x="{x:.1f}" y="{y}" width="{abs(v)*esc:.1f}" height="{alto_f-6}" rx="3" fill="{color}" />')
        out.append(_txt(cx - (abs(v) * esc if v < 0 else 0) - 6, y + alto_f / 2 + 1, et, 10, TINTA, 'end'))
        out.append(_txt(cx + (v * esc if v > 0 else 0) + 6, y + alto_f / 2 + 1, fmt(v), 10, color, 'start', 600))
    out.append(_txt(cx - 8, alto - 6, '← más barato en tienda', 10, PINO, 'end'))
    out.append(_txt(cx + 8, alto - 6, 'más caro en tienda →', 10, ROJO))
    out.append('</svg>')
    return ''.join(out)
