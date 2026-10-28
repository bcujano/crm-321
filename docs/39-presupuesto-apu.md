# 39 · Presupuesto por cantidades de obra y APU (2026-10-28)

Byron: «quiero cotizar por volumen de obra y APU, al centavo, con números reales con fuente, métodos probados y
documentados, nada a la suerte». Este documento dice cómo se hace, qué ya existe y qué falta.

## El método (formato APU de Compras Públicas, el que usan las entidades del Estado)
1. **Cantidades de obra** por rubro, cada una con su memoria de cálculo: fórmula + medidas del plano
   (p. ej. «panel = 2 × (6,00 + 3,00) × 2,60 − vanos 7,20 = 39,60 m²»; acero = Σ longitud × kg/m del perfil del fabricante).
2. **APU de cada rubro**: equipo (herramienta menor y maquinaria) + mano de obra (cuadrilla × costo horario por
   categoría × rendimiento) + materiales (cantidad por unidad × precio) + transporte = **costo directo unitario**.
3. **Presupuesto** = Σ cantidad × precio unitario + indirectos y utilidad (porcentajes de la empresa) + IVA aparte,
   con los APU como anexo y la memoria de cantidades.
4. **Cierre con la obra**: lo presupuestado contra lo real (compras y asistencia del módulo de Obras) convierte los
   rendimientos y precios de referencia en los de la empresa.

La IA no pone ninguna cifra: el sistema hace las cuentas y cada número dice de dónde sale. Si falta un dato, el rubro
no se calcula y se lista.

## Fase 1 · Biblioteca de APU de referencia — HECHA (código), falta cargarla
- 321 no tenía APU propios. Se tomaron los **APU publicados por entidades públicas** (PDF firmados en sus portales):
  GAD de Daule (3 proyectos, 2025), GAD de Quinindé (2025), GAD de Cuenca, Geoenergía (2023), Ministerio de Salud
  (2018, infraestructura sanitaria) y EPMAPA Tulcán (2024). Lista con enlaces en `scripts/apu/fuentes.json`.
- `scripts/apu/extraer_apu.py` lee el texto del PDF (sin IA) en las dos familias de formato (Compras Públicas e
  InterPro). **Un APU solo entra si sus propios números cuadran**: cada línea (cantidad × tarifa × rendimiento =
  costo, dentro del redondeo publicado), cada grupo (líneas = subtotal) y el total (subtotales = costo directo).
- Resultado (28/10): **3.415 APU leídos, 3.384 cuadran (99,1 %)**, 1.742 descripciones distintas; los 31 que no
  cuadran quedan fuera con su motivo en `informe.json`. Revisado a mano contra el PDF (acero estructural A-36, Daule,
  hoja 43): idéntico línea por línea.
- Tabla `apu_referencias` (**SQL 073**, la pega Byron) y carga con `python scripts/apu/cargar_apu.py`: sube los APU ya verificados que vienen en el repo (`apus-verificados.json.gz`), solo con Python, leyendo las llaves de `.env.local`. Con `--solo-extraer <carpeta>` vuelve a descargar y extraer (descarga, valida,
  lotes de 200 con pausa; repetible). Necesita `NEXT_PUBLIC_SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` en el equipo
  de Byron. Ocupa ~11 MB.

**Lo que esta biblioteca da y lo que no:** da **composición y rendimientos** reales y verificados. **No da precios de
Quito**: los precios de cada APU son los de su entidad y su fecha (Daule está en la Costa). Los precios se ponen en
la fase 2. El mismo rubro puede tener APU distintos según la fuente (acero A-36: $3,101/kg y $5,034/kg de costo
directo en dos proyectos de Daule): se elige el que corresponde a la especificación del proyecto, nunca un promedio.
Cobertura de edificación todavía corta (son sobre todo obras urbanas y sanitarias): hay que sumar fuentes de
edificación, en especial de la Sierra.

## Fase 2 · Precios de Quito con fuente — PENDIENTE
- Mano de obra: costo horario por categoría de la estructura ocupacional (Peón E2, Albañil D2, Maestro C1…) del
  Acuerdo Ministerial vigente. La revista CAMICON OCT-DIC 2025 (Drive) trae la tabla de 2025 (MDT-2024-300); falta la de 2026.
- Materiales y maquinaria: `camicon_insumos` (CAMICON Quito) y los precios reales de proveedores y compras de
  obras, con fecha. La equivalencia insumo de la fuente → insumo de Quito se fija una vez y queda guardada; sin
  equivalencia, el precio sale marcado como «precio de la fuente (entidad, fecha)», nunca como dato de Quito.
- Falta: CAMICON 2026 (la de Drive tiene un año).

## Fase 3 · Cantidades por proyecto — PENDIENTE
Proyecto → rubros con cantidad y memoria de cálculo; calculadoras para estructura metálica (kg por perfil), paneles,
cubiertas y vanos. Necesita planos o especificaciones de cada proyecto.

## Fase 4 · Presupuesto — PENDIENTE
Costo directo, indirectos y utilidad de la empresa (Byron los fija), IVA, APU anexos en formato Compras Públicas,
memoria de cantidades; alimenta la cotización (`cotizaciones`) y el control de la obra.

## Obra de referencia 321 · bodega metálica 80 m², Quito (dato real de Byron, 2026-10-28)
Lámina galvalume corrugada tipo container sin aislamiento; estructura de tubo 10×6 cm anclada a losa existente (sin
cimentación); interior OSB 9 mm; cubierta de galvalume vista sin cielo falso; instalaciones eléctricas vistas con manguera
corrugada. **Materiales comprados en diciembre de 2025, entregada en enero de 2026.** Cobrado **$16.500 con IVA**
($14.347,83 + IVA 15 % $2.152,17). Las partidas ya incluyen la mano de obra.

| Partida | Costo real | $/m² | Índice INEC (DIC/2025 → SEP/2026) | Variación | Hoy | $/m² hoy |
|---|---|---|---|---|---|---|
| Estructura (fierrero, material + mano de obra) | 4.000,00 | 50,00 | Perfiles estructurales de acero 253,50 → 252,37 | −0,45 % | 3.982,17 | 49,78 |
| Recubrimiento exterior y desagüe (material) | 2.500,00 | 31,25 | Láminas y planchas galv. prepintadas 134,24 → 134,24 | 0,00 % | 2.500,00 | 31,25 |
| Mano de obra recubrimiento exterior | 500,00 | 6,25 | Salario básico 470 → 482 (MDT-2024-300 → MDT-2025-195) | +2,55 % | 512,77 | 6,41 |
| Recubrimiento interior OSB (material + mano de obra) | 740,00 | 9,25 | Tableros contrachapados 281,77 → 296,84 | +5,35 % | 779,58 | 9,74 |
| Eléctrico (material + mano de obra) | 250,00 | 3,13 | Alambres y cables eléctricos 272,19 → 327,93 | +20,48 % | 301,20 | 3,76 |
| Herramientas e insumos | 1.500,00 | 18,75 | Índice general de la construcción 306,92 → 316,92 | +3,26 % | 1.548,87 | 19,36 |
| **Costo** | **9.490,00** | **118,63** | | | **9.624,59** | **120,31** |
| **Precio sin IVA** (factor 1,5119 sobre costo; margen 33,86 %) | **14.347,83** | **179,35** | mismo factor | | **14.551,32** | **181,89** |
| **Precio con IVA** | **16.500,00** | **206,25** | | | **16.734,01** | **209,18** |

- Columnas del boletín verificadas: la tabla de niveles va de OCTUBRE/2025 a SEPTIEMBRE/2026 (12 columnas); DIC/2025 es la tercera.
- Rango: las partidas que traen mano de obra adentro se llevaron con el índice del material. Si su mano de obra se hubiera
  pagado con el salario 2025, subiría +2,55 %; si se pagó en enero ya estaba en 2026 (0 %). Con todas las combinaciones,
  el costo de hoy queda entre **$9.521,04 y $9.744,54 ($119,01 a $121,81/m²)**.
- Fuente de índices: INEC, boletín IPCO septiembre 2026 (ecuadorencifras.gob.ec/…/IPCO/2026/septiembre/1_IPCO_BOLETIN_SEP_2026.pdf).
  El IPCO mide materiales, equipo y maquinaria; la mano de obra va con el salario básico.

### Precio real por kg de la estructura (bodega 8 × 10 m, muros 2,50 → 3,00 m)
Medida con el mismo criterio que las cabañas (`acero_bodega()` en `scripts/presupuesto/loft_vanesa.py`): 183,05 m de tubo
100×60. Espesor desconocido → con 3 mm son 1.394,0 kg ($2,87/kg); con 2 mm, 941,4 kg ($4,25/kg). Se usa el caso de **más
precio por kg: $4,25 (DIC/2025) → $4,23 hoy**, y la cabaña se calcula con el mismo tubo de 2 mm. Comprobado: si fuera 3 mm,
la estructura de la cabaña de dos plantas costaría $3.433,29 en vez de $3.786,40, o sea que el resultado casi no depende
del espesor mientras la cabaña use el mismo tubo que la bodega.
