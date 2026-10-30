# 44 · Cómo cotiza 321 la cargotectura (2026-10-30)

Guía de experto para cotizar proyectos en contenedor marítimo en Ecuador. El cálculo vive en
`scripts/presupuesto/cargotectura.py` (sin IA) y su salida en `docs/45-presupuesto-cargotectura.md`.
Método general de presupuesto por cantidades y APU: `docs/39-presupuesto-apu.md`.

> **Decisión de dirección (30/10/2026):** ver `docs/informes/decision-lujo.pdf` (generado por `scripts/presupuesto/decision_lujo.py`).
> Auditoría independiente del modelo: precios y conversiones cuadran; resultado de 60 m² frágil, 90–120 m² firme; 5 datos a fijar.
> Las tablas de §5 son de antes del programa real por tamaño: la fuente vigente es `docs/45` (generado).

## 1. Reglas de negocio (Byron, 30/10/2026)

1. **La referencia es el costo por m².** Todo se mide y se compara en $/m² de área del módulo.
2. **Solo lujo y un escalón abajo.** Se cotiza **Lujo** (antes Premium) y **Alto** (antes Medio). Nada barato.
3. **Precio = costo del proyecto × (1 + 20 a 30 % de utilidad), más IVA.** Costo del proyecto = costo directo + indirectos de 321.
   Ya no se usa el factor 1,5119 de la bodega. Los precios del Catálogo 321 son **más IVA**.
4. **Tope de costo por m².** Cargotectura promete **mejor precio y mejor tiempo** que la obra tradicional del mismo
   acabado. El precio por m² (sin IVA) no puede pasar el de una casa tradicional de ese nivel, así que:
   **costo del proyecto máximo por m² = valor por m² de la obra tradicional ÷ (1 + utilidad).**
5. **Se gana comprando bien.** Con el precio topado por el mercado, la utilidad sale de bajar el costo, no de subir el precio.

## 2. El tope: cuánto vale el m² de la obra tradicional

| Referencia oficial | Nivel | USD/m² | Fuente |
|---|---|---|---|
| **Catastro de Quito 2024-2025**, ORD-065-2023-MET, Tabla 1 (hormigón armado, unifamiliar, 1-3 pisos) | categoría D / **E (la más alta)** | **650 / 844** | ordenanza de valoración inmobiliaria (archivo de Byron, 30/10/2026), p. 10 |
| Catastro de Quito 2024-2025, misma tabla | acero metálico D / E | 678 / 914 | idem (steel framing: C 517, D 683) |
| Catastro de Guayaquil 2024-2025, Anexo A | ER6 primera alto | 672 | Gaceta Municipal 17 (guayaquil.gob.ec/…/Gaceta-17.pdf) |
| Catastro de Guayaquil 2024-2025 | ER7 lujo | **768** | idem |
| Catastro de Guayaquil 2024-2025 | ER8 lujo (piscina, A.A.) | 896 | idem |
| Catastro de Guayaquil 2024-2025 | **contenedor residencial medio-alto** | 416 | idem (el catastro no lo valora menos que la casa ER4) |
| Catastro de Cuenca 2024-2025, Tabla 2.1 | Clase D / Clase E (lujo) | 886,88 / 1.182,50 | cuenca.gob.ec (ordenanza de tipologías 2024-2025) |
| INEC ESED 2025 (mediana de permisos, todos los acabados) | Quito / Cumbayá-Daule | 415 / 833 | ecuadorencifras.gob.ec, boletín ESED 2025 |
| CAMICON jul-sep 2025, vivienda tipo 128 m² | medio-económico (costo directo) | 453,48 | revista CAMICON (Drive) |

- **Tope por región** (obra tradicional = hormigón armado): **Sierra → Quito** (Alto = categoría D $650, Lujo = categoría E
  $844; la ordenanza no define las letras: se toma E como la más alta), **Costa → Guayaquil** (ER6 $672, ER7 $768),
  **Oriente → la más baja de las dos** (Alto $650, Lujo $768), porque no hay tabla oficial.
  Topes de costo del proyecto: Sierra Alto **$500–542**, Sierra Lujo **$649–703**; Costa Alto $517–560, Costa Lujo $591–640;
  Oriente Alto $500–542, Oriente Lujo $591–640 (el primero con 30 % de utilidad, el segundo con 20 %).
- El catastro de Quito 2026-2027 mantiene los valores de 2025 (El Diario, 19/12/2025).
- El valor catastral es costo de reponer la obra (sin terreno), no precio de mercado: es un tope prudente. Los constructores de
  Cumbayá publican $750–950 (medio-alto) y $1.000–1.400 (alta gama) por m² (fuente comercial, Minimal Studio).
- Tiempo de la obra tradicional: solo hay fuentes comerciales (6–14 meses de obra más 1–6 de permisos en Quito).

## 3. Cómo se arma la cotización (método)

**Cantidad de obra × precio unitario con fuente = costo directo**, rubro por rubro, cada cantidad con su memoria de cálculo.

Precios, en este orden (regla F):
1. **Dato 321:** contenedor **usado, $2.500 a $4.000 según su estado** (Byron, 30/10/2026; el tope se revisa con $4.000),
   grúa **máximo 4 h** por contenedor, transporte fuera de Quito ($700 por viaje, `sql/007`);
   estructura y marcos de tubo al costo real de la bodega 80 m² ($4,23/kg, material + mano de obra) — doc 39.
2. **CAMICON OCT-DIC 2025** (Quito, 509 rubros en `sql/004`), traído a hoy con el IPCO del INEC (DIC/25 306,92 → SEP/26 316,92).
3. **APU públicos verificados** (`scripts/apu`, 3.384 APU que cuadran) y **CYPE Ecuador** cuando CAMICON no tiene el rubro
   (grúa $60,16/h, limpieza abrasiva Sa 1 $4,89 y Sa 2½ $8,51/m², esmalte de poliuretano $18,99/m²).
4. **Tienda formal con enlace** (Kywi) para equipos de marca.
Lo que no tiene precio con fuente **no se suma y se lista** (mosquiteros, permisos, Galápagos).

### ¿Los costos ya traen indirectos y utilidad? No: todos son costo directo (verificado 30/10/2026)
| Fuente | Qué es su precio | Indirectos / utilidad |
|---|---|---|
| CAMICON | «Costo Directo» (hoja de rubros); la revista dice que va «sin considerar los Costos Indirectos (utilidades, gastos administrativos e imprevistos)» | no incluidos |
| APU de Daule / MSP | se toma su costo directo; ellos suman aparte «indirectos y utilidades» 20 % (no se usa) | no incluidos |
| CYPE Ecuador | costos directos (materiales + equipo + mano de obra + 2 % de herramienta menor); sin gastos generales ni utilidad | no incluidos |
| Datos 321 (contenedor, grúa, transporte, acero a $4,23/kg) | lo que 321 paga (el margen del proveedor ya está adentro, pero para 321 es costo) | no incluye los de 321 |
| Kywi | precio al público ÷ 1,15 | sin IVA |

Por eso el modelo suma los **indirectos de 321** (dirección de obra, administración, diseño, seguros, imprevistos) antes de la
utilidad. 321 no tiene su porcentaje registrado: se usa **12 %**, la referencia de los APU públicos del GAD de Quinindé 2025
(12 % indirectos + 8 % utilidad en 632 APU; EPMAPA Tulcán 2024 usa 17 % + 3 %; Daule y MSP, 20 % junto). **Byron lo confirma.**

### Medidas del contenedor (para las cantidades)
| | Exterior (l × a × h) | Interior | Piso interior | Tara |
|---|---|---|---|---|
| 20' Dry | 6,058 × 2,438 × 2,591 | 5,90 × 2,35 × 2,39 | 13,9 m² | 2.300 kg |
| 40' High Cube | 12,192 × 2,438 × 2,896 | 12,03 × 2,35 × 2,70 | 28,3 m² | 3.940 kg |

Fuente: ISO 668; DSV (fichas de 20' dry y 40' HC). Varían unos milímetros por fabricante.
Módulos del catálogo: 15 m² = 1×20' · 30 m² = 1×40' HC · 45 m² = 40' HC + 20' · 60 m² = 2×40' HC (muro común cortado y reforzado).

### Capítulos de un módulo
Contenedor y grúa · preliminares · cimentación (plintos con pedestal y placa de anclaje) · vanos con marco de tubo 100×50×2 ·
protección del acero · envolvente (aislamiento, rieles @0,60, gypsum RH, cielo) · cubierta tropical · pisos (OSB 18,3 sobre el
piso original + piso flotante) · baño · carpintería y vidrio · hidrosanitarias · eléctricas · limpieza · transporte.

**Lujo** suma: mampara de piso a techo en vidrio templado 10 mm, pared de acento en madera alistonada, cocina de MDF con mesón
de granito, lana de vidrio adicional y casa inteligente (Alexa). **Alto**: ventanal de aluminio con vidrio laminado 6 mm.

## 4. Tropicalización por región (qué cambia y por qué)

| Región | Zona NEC-HS-EE | Sismo (Z, NEC-SE-DS) | Qué lleva |
|---|---|---|---|
| Sierra (Quito 3, Riobamba y Otavalo 4) | continental lluviosa / templada | 0,40 | Poliuretano pegado a la chapa + EPS (Alto) o lana de vidrio (Lujo) por el frío; limpieza Sa 1 + anticorrosivo y esmalte |
| Costa (Guayaquil, Manta, Puerto López: 1) | húmeda muy calurosa | 0,50 (Montañita, Olón, Salinas) | Mantenimiento de la pintura de fábrica (lavado, preparación sobre pintura sana y reparación puntual St 3) + poliuretano en muros; **techo frío IMPAC 5000 (SRI 110)**; base elevada 0,60 m; ventanas altas de ventilación cruzada. Frente al mar con salinidad alta: sistema C5 completo (Sa 2½ + epóxica + poliuretano) |
| Oriente (Tena, Puyo, Macas: 2) | húmeda calurosa | 0,30–0,35 | Limpieza Sa 2½ + epóxica (humedad, sin sal); segunda cubierta con aleros de 0,90 m, canal y bajantes; base elevada |
| Galápagos | no figura en la NEC | no figura | Se cotiza aparte: LOREG exige mano de obra local (art. 45), inspección de bioseguridad de la carga (art. 107) y plan de regulación hotelera para alojamiento (art. 72) |

Fuentes y razones:
- **NEC-HS-EE (MIDUVI 2018, obligatoria por COOTAD)** — copia oficial del MIT: mit.gob.ec/…/4.-NEC-HS-EE-Eficiencia-Energetica.pdf.
  Zonas por grados-día; **en espacios climatizados toda zona exige cubierta R-3,5 (U ≤ 0,273)** y muro de U ≤ 0,857 (zona 1)
  a 0,513 (zona 4). Sin climatizar, los límites son mucho más laxos (zona 1: cubierta U ≤ 3,5, muro U ≤ 4,61).
  → **Si el cliente quiere aire acondicionado, se cotiza la mejora de aislamiento de cubierta (≈ 90–100 mm de PU).**
  Además: vidrio vertical < 40 % del muro; en zona 1, cubierta con alta reflectancia solar (SRI ≥ 78 en baja pendiente).
- **Corrosión:** en Manabí la categoría medida es **C4** (Guerra-Mera et al., Materials and Corrosion 2018) y llega a **C5** en
  costa de alta salinidad (Guerra-Mera et al., 2026); Puerto López tierra adentro, C3. Para C5 los sistemas tipo ISO 12944 son
  epóxico rico en zinc + epóxico + poliuretano (260–320 µm) sobre limpieza Sa 2½–Sa 3 (guía Cloverdale ISO 12944).
- **Condensación:** en clima cálido-húmedo no se pone barrera de vapor por dentro (Building Science Corp., DOE Building America,
  hoja 310). La chapa ya es barrera por fuera; por eso la espuma de poliuretano va **pegada** al acero, sin cámara de aire.
- **Lluvia:** intensidades INAMHI (10 min, retorno 10 años): Puyo 138 mm/h, Tena 132, Guayaquil 111, Macas 109, Quito 95.
- **UV de la Sierra:** Quito tuvo 179 días de 2023 con índice UV > 11 (Municipio de Quito) → acabados que resistan UV.
- **Permisos en Quito:** LMU 20 de intervenciones menores hasta 40 m² nuevos (trámite simplificado); mayores, con certificados de
  conformidad estructural y de instalaciones de una entidad colaboradora. Ninguna ordenanza menciona contenedores.

## 5. Resultado actual: costo del proyecto por m² contra el tope

Costo del proyecto (directo + 12 % de indirectos) por m², con el contenedor más caro ($4.000); detalle en doc 45:

| Módulo | Alto Sierra | Lujo Sierra | Lujo Oriente | Lujo Costa |
|---|---|---|---|---|
| 15 m² | 889 ✗ | 967 ✗ | 1.132 ✗ | 1.060 ✗ |
| 30 m² | 597 ✗ | 647 ✓ | 773 ✗ | 711 ✗ (655 con contenedor de $2.500) |
| 45 m² | 585 ✗ | 639 ✓ | 782 ✗ | 719 ✗ (645) |
| 60 m² | 489 ✓ | 534 ✓ | 658 ✗ | 607 ✓ con 20 % (551 ✓ con 30 %) |

✓ dentro del tope de su región con 30 % de utilidad · ✗ pasa. Topes en §2 (Sierra Lujo $649–703, Sierra Alto $500–542).
**En Quito el Lujo es el que mejor compite:** la obra tradicional de lujo vale $844/m² y el contenedor de Lujo queda bajo el
tope desde 30 m², aun con el contenedor de $4.000. El Alto de la Sierra solo entra en 60 m².

**Utilidad que deja hoy el catálogo (Premium = Lujo, precio más IVA) sobre el costo del proyecto, contenedor $2.500 → $4.000:**

| Módulo | Catálogo | Sierra | Oriente | Costa |
|---|---|---|---|---|
| 15 m² | $16.000 | 24,7 % → 10,3 % | 4,6 % → −5,8 % | −2,4 % → −11,4 % |
| 30 m² | $22.000 | 24,0 % → 13,3 % | 2,3 % → −5,2 % | −7,9 % → −13,9 % |
| 60 m² | $35.000 | 22,0 % → 9,2 % | −3,1 % → −11,4 % | −14,8 % → −21,3 % |

**Lectura:**
1. **En la Sierra el catálogo está por debajo del tope** (Lujo 30 m² a $22.000 + IVA = $733/m², tope $844) **y su utilidad depende del contenedor:** con uno de $2.500 deja 22–25 %; con uno de $4.000
   cae a 9–13 %. **Comprar bien el contenedor vale $50/m² en el módulo de 30 m².**
2. **El catálogo no sirve para Costa ni Oriente:** pierde dinero. Esas regiones necesitan su propio precio (con el tope
   de su ciudad) o bajar la protección del acero comprando el sistema de pintura directo (§6).
3. **El tamaño que mejor compite es 60 m²** (y 45 m² en Lujo): reparte baño, cocina, grúa y puerta en más metros.
4. **El de 15 m² no compite por m²**: venderlo por unidad, como anexo de un proyecto más grande.

### Costa: por qué ya no se usa el sistema marino completo ni la segunda cubierta (30/10/2026)
- **Pintura de fábrica:** el contenedor sale con zinc 25 µm + epóxico 40 µm + acrílico 40 µm = 105 µm sobre Sa 2½ (ficha 20DV,
  shipped.com). Hempel (guía de reparación puntual, mayo 2020) prefiere Sa 2½ pero acepta preparación mecánica St 3 «cuando no es
  posible», lavando antes con agua dulce. Precios CYPE Ecuador: preparación para repintado RYP006 $7,77/m² + imprimación y poliuretano
  RNE011 $20,96/m² (precio pensado para vigas: sobrestima en muros planos). El sistema C5 completo (260–320 µm) queda frente al mar.
- **Techo frío:** la NEC-HS-EE pide en zona 1 techo de baja pendiente con SRI ≥ 78. IMPAC 5000 blanco declara SRI 110 (ficha
  04/08/2026), se adhiere a lámina galvanizada, rinde 1 m²/L a dos manos, Kywi $22,73/gal. Es el único producto en Ecuador con SRI
  declarado; los demás (Sika, Cóndor, Pinturas Unidas, Pintuco, Imptek) no lo publican. Evidencia: techo metálico 6,6 °C más frío
  (Malang, 2024); 18–26 % menos energía de enfriamiento con techo metálico blanco (Florida Solar Energy Center, 2002).
- **Contenedor en el puerto:** no viaja a Quito. No hay precio formal de 2024–2026 (Loinde publicó $2.100 en 2022).
- Resultado (Lujo 30 m²): costo del proyecto $852 → **$711/m²** con contenedor de $4.000; **$655/m²** con uno de $2.500.

## 6. Dónde se gana: compras

**CAMICON frente a tienda formal** (31 insumos, Kywi, 30/10/2026; `scripts/presupuesto/camicon-vs-tiendas.json`):
- Kywi es **más caro** en materiales comunes: cemento +8 %, gypsum y fibrocemento +10 %, galvalume +9 %, tubo PVC 110 +30 %,
  cable #12 +32 %. → Comprar por volumen al distribuidor (los proveedores que reporta CAMICON: Disensa, Kubiec, Novacero, Adelca…).
- Kywi es **más barato** en equipos de marca: calefón Radiance 26 L −41 % ($328 frente a $558), breaker 1 polo −36 %, cinta PVC
  de juntas −32 %. → Para equipos, cotizar en tienda antes de usar CAMICON.
- Acero, varilla, malla, vidrio y madera no tienen precio público en tiendas: se cotizan directo (Novacero, Dipac, Adelca, vidrierías).

**Palancas medidas en el modelo:**
1. **Aislamiento:** lana de vidrio 5 cm ($7,46/m² CAMICON) en lugar de lana de roca 5 cm ($27,35) en el Lujo de la Sierra:
   −$66/m² en el módulo de 30 m². **Ya aplicado.**
2. **Protección del acero en la Costa (~$183/m²):** cotizar el sistema de pintura directo al fabricante (Pinturas Unidas,
   Sherwin Williams: insumos de CAMICON) y armar el APU propio con rendimiento por galón, en vez del APU público genérico.
3. **Contenedor ($83–267/m² según tamaño y estado):** 321 paga $2.500 a $4.000 por uno usado; el 20' de Loinde se publicó en
   $2.100 (2022). Elegir el de mejor estado que se pueda pagar cerca de $2.500, comprar en lote en Guayaquil y negociar.
4. **Equipos y grifería:** tienda o distribuidor según §6.

## 7. Datos a confirmar por Byron
- **Indirectos de 321** (el modelo usa 12 %, referencia pública).
- Transporte fuera de Quito: sigue en $700 por viaje (sql/007); la calculadora pública cobra $1.200.
- Qué acabados corresponden a cada categoría (A–E) del catastro de Quito: están en la Norma técnica de valoración del DMQ,
  no en la ordenanza.
Confirmado (30/10/2026): grúa máximo 4 h por contenedor; catálogo más IVA; contenedor usado $2.500–4.000; tabla de Quito (Byron).
