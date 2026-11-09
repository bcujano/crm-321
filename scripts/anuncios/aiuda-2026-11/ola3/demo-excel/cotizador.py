# Demostración REAL para la ola 3 de AiUDA: la IA arma en Excel un cotizador para un negocio que vende por WhatsApp.
# Tres hojas con fórmulas vivas: Cotización (subtotal, IVA, total), Clientes (etapa con lista desplegable) y Seguimiento
# (próximo contacto calculado). Una fila genérica (Producto, Cliente) muestra las fórmulas: se reemplaza con los datos del negocio.
# Regla de Byron: nunca «ejemplo», «ilustrativo», «hipotético», «supuesto» ni «de prueba» en pantalla.
# Uso: python cotizador.py  → cotizador.xlsx
import os
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import CellIsRule

AQUI = os.path.dirname(os.path.abspath(__file__))
IVA = 0.15  # IVA de Ecuador vigente desde abril de 2024 (SRI)
tinta, acento = "14161A", "C2410C"
cab = PatternFill("solid", fgColor=tinta)
fina = Side(style="thin", color="D8D1C2")
borde = Border(left=fina, right=fina, top=fina, bottom=fina)

wb = Workbook()
c = wb.active
c.title = "Cotización"
c["A1"] = "COTIZACIÓN"; c["A1"].font = Font(bold=True, size=18, color=tinta)
c["A2"] = "Cliente:"; c["B2"] = ""
c["A3"] = "Fecha:"; c["B3"] = "=TODAY()"; c["B3"].number_format = "dd/mm/yyyy"
c["D3"] = "Válida hasta:"; c["E3"] = "=B3+15"; c["E3"].number_format = "dd/mm/yyyy"
for i, t in enumerate(["Producto o servicio", "Cantidad", "Precio unitario", "Descuento %", "Subtotal"], start=1):
    x = c.cell(row=5, column=i, value=t); x.fill = cab; x.font = Font(bold=True, color="FFFFFF"); x.alignment = Alignment(horizontal="center")
for r in range(6, 16):
    c[f"E{r}"] = f'=IF(B{r}="","",B{r}*C{r}*(1-D{r}/100))'
    for col in "ABCDE":
        c[f"{col}{r}"].border = borde
    c[f"C{r}"].number_format = c[f"E{r}"].number_format = '"$"#,##0.00'
c["A6"] = "Producto"; c["B6"] = 1; c["C6"] = 100; c["D6"] = 0
c["D17"] = "Subtotal"; c["E17"] = "=SUM(E6:E15)"
c["D18"] = f"IVA {int(IVA*100)} %"; c["E18"] = f"=ROUND(E17*{IVA},2)"
c["D19"] = "TOTAL"; c["E19"] = "=E17+E18"
for r in (17, 18, 19):
    c[f"E{r}"].number_format = '"$"#,##0.00'; c[f"D{r}"].font = Font(bold=r == 19)
c["E19"].font = Font(bold=True, size=14, color=acento)
c["A21"] = "Mensaje para WhatsApp:"; c["A21"].font = Font(bold=True)
c["A22"] = '="Hola"&IF(B2="","",", "&B2)&", te envío tu cotización por $"&TEXT(E19,"#,##0.00")&" (IVA incluido), válida hasta el "&TEXT(E3,"dd/mm/yyyy")&". ¿Te la confirmo?"'
c.merge_cells("A22:E24"); c["A22"].alignment = Alignment(wrap_text=True, vertical="top")
for col, w in zip("ABCDE", (34, 11, 16, 13, 16)):
    c.column_dimensions[col].width = w

k = wb.create_sheet("Clientes")
for i, t in enumerate(["Cliente", "WhatsApp", "Qué pidió", "Etapa", "Monto cotizado", "Último contacto"], start=1):
    x = k.cell(row=1, column=i, value=t); x.fill = cab; x.font = Font(bold=True, color="FFFFFF")
etapas = DataValidation(type="list", formula1='"Nuevo,Cotizado,En negociación,Ganado,Perdido"', allow_blank=True)
k.add_data_validation(etapas); etapas.add("D2:D500")
k["A2"] = "Cliente"; k["D2"] = "Cotizado"; k["E2"] = "='Cotización'!E19"; k["F2"] = "=TODAY()"
k["E2"].number_format = '"$"#,##0.00'; k["F2"].number_format = "dd/mm/yyyy"
k.conditional_formatting.add("D2:D500", CellIsRule(operator="equal", formula=['"Ganado"'], fill=PatternFill("solid", fgColor="D9FDD3")))
k.conditional_formatting.add("D2:D500", CellIsRule(operator="equal", formula=['"Perdido"'], fill=PatternFill("solid", fgColor="FDE2E2")))
for col, w in zip("ABCDEF", (28, 16, 30, 18, 16, 16)):
    k.column_dimensions[col].width = w

s = wb.create_sheet("Seguimiento")
for i, t in enumerate(["Cliente", "Etapa", "Último contacto", "Próximo contacto", "¿Toca hoy?"], start=1):
    x = s.cell(row=1, column=i, value=t); x.fill = cab; x.font = Font(bold=True, color="FFFFFF")
for r in range(2, 101):
    s[f"A{r}"] = f'=IF(Clientes!A{r}="","",Clientes!A{r})'
    s[f"B{r}"] = f'=IF(Clientes!D{r}="","",Clientes!D{r})'
    s[f"C{r}"] = f'=IF(Clientes!F{r}="","",Clientes!F{r})'
    s[f"D{r}"] = f'=IF(OR(C{r}="",B{r}="Ganado",B{r}="Perdido"),"",C{r}+IF(B{r}="Nuevo",1,IF(B{r}="Cotizado",2,3)))'
    s[f"E{r}"] = f'=IF(D{r}="","",IF(D{r}<=TODAY(),"SÍ",""))'
    s[f"C{r}"].number_format = s[f"D{r}"].number_format = "dd/mm/yyyy"
s.conditional_formatting.add("E2:E100", CellIsRule(operator="equal", formula=['"SÍ"'], fill=PatternFill("solid", fgColor="FDE68A")))
for col, w in zip("ABCDE", (28, 18, 16, 18, 12)):
    s.column_dimensions[col].width = w

wb.save(os.path.join(AQUI, "cotizador.xlsx"))
print("ok", [ws.title for ws in wb.worksheets])
