# Genera src/app/tema.css: tema único claro/oscuro del sistema (un solo acento, el resto semántico).
SHADES = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950']
# Acento NARANJA (Byron, 2026-12-11: «naranja como color principal»). El 500 es el #FF6A1A de la línea gráfica de aiuda. INMO.
INDIGO = dict(zip(SHADES, ['#fff4ec', '#ffe6d3', '#ffcba6', '#ffab72', '#ff8a45', '#ff6a1a', '#ea580c', '#c2410c', '#9a3412', '#7c2d12', '#431407']))
COLAPSAN = ['blue', 'indigo', 'violet', 'purple', 'sky', 'cyan', 'teal', 'fuchsia', 'pink', 'rose', 'orange']
GRISES = ['gray', 'slate', 'zinc', 'neutral', 'stone']
# tono: rgb para translucidos, y los dos claros para texto en oscuro
SEMANTICOS = {
    'red': ('239,68,68', '#fca5a5', '#fecaca'),
    'green': ('34,197,94', '#86efac', '#bbf7d0'),
    'emerald': ('16,185,129', '#6ee7b7', '#a7f3d0'),
    'lime': ('132,204,22', '#bef264', '#d9f99d'),
    'amber': ('245,158,11', '#fcd34d', '#fde68a'),
    'yellow': ('234,179,8', '#fde047', '#fef08a'),
}
ACENTO = ('255,106,26', '#ffab72', '#ffcba6')
GRIS_OSCURO = dict(zip(SHADES, ['#17171a', '#1c1c20', '#27272c', '#35353b', '#6e6b66', '#8d8a84', '#a8a59e', '#c8c5be', '#e3e0d9', '#f2efe8', '#f9f7f2']))


def tono_oscuro(prefijo, rgb, t300, t200, destino):
    a = lambda x: f'rgba({rgb},{x})'
    vals = {'50': a(.10), '100': a(.16), '200': a(.28), '300': a(.40), '700': t300, '800': t200, '900': t200, '950': t200}
    return [f'  --color-{destino}-{s}: {v};' for s, v in vals.items()]


out = []
out.append('/* GENERADO por scripts/generar-tema.py: tema único del sistema (claro/oscuro).\n'
           '   Regla de Byron (2026-12-10): un solo acento, nada de botones ni pestañas de colores sueltos. Lo que antes salía azul, índigo,\n'
           '   violeta, morado, celeste, turquesa o rosa ahora usa el acento; rojo, verde, ámbar y naranja quedan solo para estados\n'
           '   (error, éxito, aviso). El oscuro se logra redefiniendo la paleta, sin tocar cada pantalla. Solo dentro de body.tema-crm. */\n')

# ── Claro: acento único ──
out.append('body.tema-crm {')
out.append('  --acento: #ea580c; --acento-claro: #ff6a1a;')
for s, v in INDIGO.items():
    out.append(f'  --ac-{s}: {v};')
for h in COLAPSAN:
    for s in SHADES:
        out.append(f'  --color-{h}-{s}: var(--ac-{s});')
out.append('  --color-accent: #ea580c; --color-accent-light: #ff6a1a;')
out.append('  --color-surface: #fffdf8; --color-surface-alt: #f2efe8; --color-border: #e6e1d6; --color-text: #17171a; --color-text-muted: #6b675b;')
out.append('  --color-primary: #17171a; --color-primary-light: #232328;')
out.append('}\n')

# ── Oscuro ──
out.append('html.oscuro body.tema-crm {')
out.append('  color-scheme: dark;')
out.append('  --color-surface: #141417; --color-surface-alt: #0a0a0c; --color-border: #26262b; --color-text: #f5f2ec; --color-text-muted: #9a968c;')
out.append('  --color-primary: #26262b; --color-primary-light: #1c1c20;')
out.append('  --color-accent: #ea580c; --color-accent-light: #ff8a45; --acento: #ff6a1a; --acento-claro: #ff8a45;')
for g in GRISES:
    for s, v in GRIS_OSCURO.items():
        out.append(f'  --color-{g}-{s}: {v};')
for nombre, (rgb, t3, t2) in SEMANTICOS.items():
    out.extend(tono_oscuro(nombre, rgb, t3, t2, nombre))
# acento en oscuro (y los tonos colapsados lo siguen)
rgb, t3, t2 = ACENTO
for l in tono_oscuro('ac', rgb, t3, t2, 'ac'):
    out.append(l)
for h in COLAPSAN:
    for s in ['50', '100', '200', '300', '700', '800', '900', '950']:
        out.append(f'  --color-{h}-{s}: var(--color-ac-{s});')
out.append('}\n')

out.append('''/* Base común */
body.tema-crm { background-color: var(--color-surface-alt); color: var(--color-text); background-image: radial-gradient(var(--punto-fondo, rgba(23,23,26,.07)) 1px, transparent 1px); background-size: 22px 22px; }
html.oscuro body.tema-crm { --punto-fondo: rgba(255,255,255,.06); }
body.tema-crm .bg-white { background-color: var(--color-surface); }
body.tema-crm { --font-display: var(--font-inter), 'Inter', system-ui, sans-serif; }
body.tema-crm .font-display { font-weight: 700; letter-spacing: -0.025em; }
body.tema-crm main .bg-white.border, body.tema-crm main .bg-surface.border { border-radius: 1.5rem; border-color: var(--color-border); }
html.oscuro body.tema-crm .bg-white { background-color: var(--color-surface); }
html.oscuro body.tema-crm :where(input, select, textarea) { background-color: var(--color-surface); color: var(--color-text); border-color: var(--color-border); }
html.oscuro body.tema-crm :where(input, textarea)::placeholder { color: var(--color-text-muted); }
html.oscuro body.tema-crm .shadow-xl, html.oscuro body.tema-crm .shadow-2xl { box-shadow: 0 20px 50px -20px rgba(0,0,0,.7); }
html.oscuro body.tema-crm main .bg-white.border { box-shadow: none; }

/* Piezas estándar (botones y pestañas): una sola forma para todo el sistema */
body.tema-crm .btn { display: inline-flex; min-height: 2.5rem; align-items: center; justify-content: center; gap: .5rem; border-radius: .75rem; padding: 0 1.1rem; font-size: .875rem; font-weight: 600; transition: background-color .15s, border-color .15s, transform .15s; }
body.tema-crm .btn:active { transform: translateY(1px); }
body.tema-crm .btn-primario { background: var(--color-accent); color: #fff; }
body.tema-crm .btn-primario:hover { background: var(--color-accent-light); }
body.tema-crm .btn-borde { border: 1px solid var(--color-border); background: var(--color-surface); color: var(--color-text); }
body.tema-crm .btn-borde:hover { border-color: var(--color-accent); }
body.tema-crm .tabs { display: inline-flex; gap: .125rem; border-radius: .75rem; border: 1px solid var(--color-border); background: var(--color-surface); padding: .125rem; }
body.tema-crm .tab { border-radius: .6rem; padding: .375rem 1rem; font-size: .875rem; color: var(--color-text-muted); }
body.tema-crm .tab[aria-selected="true"] { background: var(--color-accent); color: #fff; font-weight: 600; }
''')

open('src/app/tema.css', 'w', encoding='utf-8').write('\n'.join(out))
print('lineas', len(out))
