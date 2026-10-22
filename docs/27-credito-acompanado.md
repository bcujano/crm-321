# Acompañamiento de crédito — regla, precio y viaje del lead (propuesta 2026-10-22)

**Objetivo:** sacar dólares de un lead que ya es casi cliente y solo se queda corto de dinero. Nada de distraer al que no califica.

## La regla (una sola)
El setter (agente) mide: proyecto claro · terreno definido · plazo ≤ 6 meses · decisor · veracidad media/alta · dispuesto a que revisemos documentos.
- **Cumple todo y le falta hasta el 50 % del costo** (costo = catálogo; falta = costo − dinero que declara) → se le ofrece **Acompañamiento de crédito**, pago por adelantado.
- **Cumple todo y tiene el dinero** → agenda con Byron (venta directa).
- **Cualquier otra cosa** (falta más del 50 %, sin terreno, sin plazo, veracidad baja) → NO se ofrece y NO se cierra: pasa a la fase de seguimiento que le toca (`next_action`: sin_dinero · sin_terreno · sin_plazo · verdad_baja · solo_curioso). Nunca se suelta a un lead.

## Precio (PROPUESTA, no es dato de mercado verificado)
No existe tarifa pública para tramitadores de crédito en Ecuador (se buscó y no apareció). Hay datos que obligan a ser transparentes: el ISSFA declara gratuitos sus propios trámites y algunos bancos ya incluyen gastos legales y avalúo en el producto; el BIESS cobra su comisión de administración. Lo que vendemos es **gestión y acompañamiento**, no el trámite oficial.
- **Diagnóstico y carpeta:** USD 180 (se descuenta de la gestión completa).
- **Gestión completa hasta el desembolso:** 1,5 % del monto del crédito, mínimo USD 600, **por adelantado**.
- Ejemplo: faltan USD 40.000 → 1,5 % = USD 600 (mínimo). Faltan USD 100.000 → USD 1.500.
- Vive en el Catálogo 321 como servicio **inactivo** (`sql/065`). Byron ajusta precios y lo activa.
- ⚠️ Cobrar por adelantado un trámite de crédito exige contrato claro, factura, y nunca prometer aprobación. Conviene revisión legal antes de activarlo.

## Viaje del lead
1. **Entra** (anuncio/WhatsApp) → el setter pregunta los 5 datos y mide veracidad (documentación habilitante).
2. **Brecha**: el agente calcula lo que falta con el catálogo. Si cumple la regla → en 2 mensajes explica el servicio y el precio y **escala a Byron** (`escalar_humano` + `next_action = credito_acompanado`). Byron envía los datos de pago.
3. **Pago** → etiqueta `credito` en el lead; se agenda la reunión de arranque del acompañamiento (no la de ventas).
4. **Expediente** (según entidad; verificar vigente en cada una): cédula y papeleta, roles de pago de 3 meses, certificado bancario, certificado de gravámenes del inmueble, avalúo; para BIESS: aportaciones (las fuentes difieren: 36 con las últimas 12–13 consecutivas), sin dividendos en mora y buró (CrediCasa menciona 650 puntos).
5. **Entidad** → aprobación/desembolso. Mientras tanto el lead sigue en «calificado» con su seguimiento propio (avisos de avance, sin ventas).
6. **Aprobado** → vuelve a ventas: cotización / videollamada / cierre. **No aprobado** → se le ofrece el plan B (menor tamaño o fase 1) y el seguimiento perpetuo.
Referencias BIESS 2026 (a confirmar en biess.fin.ec): CrediCasa 2,99 %, hasta USD 65.000 (las guías difieren en tasas, plazos y requisitos).

## Fuentes
- https://www.elcomercio.com/actualidad/negocios/como-aplicar-credicasa-credito-hipotecario-biess-desde-enero-2026/
- https://www.primicias.ec/economia/buro-credito-hipotecario-credicasa-biess-tasa-baja-condiciones-55-115439/
- https://derechoecuador.com/las-tasas-de-interes-en-los-hipotecarios/
- https://www.issfa.mil.ec/wp-content/uploads/2024/08/1.1RG-M02-P04-02.01-Requisitos-Prestamos-Otros-Fines-de-Vivienda-24-01-2022.pdf
