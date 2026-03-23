"""
Parse CAMICON Excel → SQL INSERT statements for catalogo_rubros table.

Usage:
  pip install openpyxl
  python scripts/seed-camicon.py

Generates: sql/004_seed_camicon.sql
"""

import sys
import os
import re

try:
    from openpyxl import load_workbook
except ImportError:
    print("Install openpyxl: pip install openpyxl")
    sys.exit(1)

EXCEL_PATH = r"G:\Other computers\Workstation DELL\DELL-BYRONCUJANO\Escritorio\Eccentric Inc\321 ARQUITECTURA\CAMICON\CAMICON OCT-DIC 2025.xlsx"
OUTPUT_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), "sql", "004_seed_camicon.sql")


def parse_decimal(val):
    """Handle both comma decimal (61,96) and dot decimal (83.64) formats."""
    if val is None:
        return 0.0
    if isinstance(val, (int, float)):
        return float(val)
    s = str(val).strip()
    if not s or s == '-':
        return 0.0
    # If has comma but no dot, treat comma as decimal separator
    if ',' in s and '.' not in s:
        s = s.replace(',', '.')
    # Remove any remaining non-numeric chars except dot and minus
    s = re.sub(r'[^\d.\-]', '', s)
    try:
        return float(s)
    except ValueError:
        return 0.0


def escape_sql(s):
    if s is None:
        return 'NULL'
    return "'" + str(s).replace("'", "''").strip() + "'"


def main():
    if not os.path.exists(EXCEL_PATH):
        print(f"CAMICON Excel not found at: {EXCEL_PATH}")
        print("Update EXCEL_PATH in this script if the file is elsewhere.")
        sys.exit(1)

    print(f"Reading: {EXCEL_PATH}")
    wb = load_workbook(EXCEL_PATH, read_only=True, data_only=True)
    ws = wb['RUBROS REFERENCIALES']

    rows = list(ws.iter_rows(min_row=1, values_only=True))
    print(f"Total rows: {len(rows)}")

    # Find header row (contains 'REF' and 'DESCRIPCION')
    header_idx = None
    for i, row in enumerate(rows):
        vals = [str(v).upper().strip() if v else '' for v in row]
        if 'REF' in vals and ('DESCRIPCION' in vals or 'DESCRIPCIÓN' in vals):
            header_idx = i
            break

    if header_idx is None:
        # Default: row 7 (index 6) based on analysis
        header_idx = 6
        print(f"Header not auto-detected, using row {header_idx + 1}")
    else:
        print(f"Header found at row {header_idx + 1}")

    # Parse data rows
    current_cat = 'SIN CATEGORÍA'
    current_subcat = None
    inserts = []

    for row in rows[header_idx + 1:]:
        if not row or all(v is None for v in row):
            continue

        codigo_raw = row[0]
        ref_raw = row[1]
        desc = row[2]
        unidad = row[3]
        mat = row[4]
        mano = row[5]
        equipo = row[6]
        directo = row[7]

        # Skip completely empty description rows
        if not desc or str(desc).strip() == '':
            continue

        desc_str = str(desc).strip()
        codigo_str = str(codigo_raw).strip() if codigo_raw else ''

        # Detect category headers: integer codigo (1, 2, 3...) + no unidad
        if codigo_raw is not None and unidad is None:
            try:
                cat_num = int(float(str(codigo_raw)))
                if 1 <= cat_num <= 25:
                    current_cat = desc_str.upper()
                    current_subcat = None
                    continue
            except (ValueError, TypeError):
                pass

        # Detect subcategory headers: comma in codigo (1,01 or 1.01) + no unidad
        if codigo_raw is not None and unidad is None:
            s = str(codigo_raw)
            if ',' in s or (re.match(r'^\d+\.\d+$', s) and len(s) <= 5):
                current_subcat = desc_str
                continue

        # Data row: must have unidad
        if not unidad:
            continue

        ref_val = None
        if ref_raw is not None:
            try:
                ref_val = int(float(str(ref_raw)))
            except (ValueError, TypeError):
                ref_val = None

        costo_mat = parse_decimal(mat)
        costo_mo = parse_decimal(mano)
        costo_eq = parse_decimal(equipo)
        costo_dir = parse_decimal(directo)

        # If costo_directo is 0 but components exist, calculate it
        if costo_dir == 0 and (costo_mat > 0 or costo_mo > 0 or costo_eq > 0):
            costo_dir = round(costo_mat + costo_mo + costo_eq, 2)

        inserts.append({
            'codigo': codigo_str if codigo_str else None,
            'ref': ref_val,
            'categoria': current_cat,
            'subcategoria': current_subcat,
            'descripcion': desc_str,
            'unidad': str(unidad).strip(),
            'costo_materiales': costo_mat,
            'costo_mano_obra': costo_mo,
            'costo_equipo': costo_eq,
            'costo_directo': costo_dir,
        })

    wb.close()
    print(f"Parsed {len(inserts)} rubros referenciales")

    # Generate SQL
    lines = [
        "-- ============================================",
        "-- SEED: CAMICON Rubros Referenciales OCT-DIC 2025",
        "-- Auto-generated by scripts/seed-camicon.py",
        "-- ============================================",
        "",
        "-- Clear existing data",
        "DELETE FROM catalogo_rubros WHERE fuente = 'CAMICON';",
        "",
        "INSERT INTO catalogo_rubros (codigo, ref, categoria, subcategoria, descripcion, unidad, costo_materiales, costo_mano_obra, costo_equipo, costo_directo, fuente, periodo) VALUES",
    ]

    value_lines = []
    for item in inserts:
        val = (
            f"({escape_sql(item['codigo'])}, "
            f"{item['ref'] if item['ref'] is not None else 'NULL'}, "
            f"{escape_sql(item['categoria'])}, "
            f"{escape_sql(item['subcategoria']) if item['subcategoria'] else 'NULL'}, "
            f"{escape_sql(item['descripcion'])}, "
            f"{escape_sql(item['unidad'])}, "
            f"{item['costo_materiales']:.2f}, "
            f"{item['costo_mano_obra']:.2f}, "
            f"{item['costo_equipo']:.2f}, "
            f"{item['costo_directo']:.2f}, "
            f"'CAMICON', 'OCT-DIC 2025')"
        )
        value_lines.append(val)

    # Join with commas, last one gets semicolon
    for i, vl in enumerate(value_lines):
        if i < len(value_lines) - 1:
            lines.append(f"  {vl},")
        else:
            lines.append(f"  {vl};")

    lines.append("")
    lines.append(f"-- Total: {len(inserts)} rubros insertados")

    # Write output
    os.makedirs(os.path.dirname(OUTPUT_PATH), exist_ok=True)
    with open(OUTPUT_PATH, 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines))

    print(f"SQL generated: {OUTPUT_PATH}")
    print(f"Run it in Supabase SQL Editor to seed the catalog.")


if __name__ == '__main__':
    main()
