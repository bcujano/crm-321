# 44 · Cómo cotiza 321 la cargotectura (2026-10-30)

Guía de experto para cotizar proyectos en contenedor marítimo en Ecuador. El cálculo vive en
`scripts/presupuesto/cargotectura.py` (sin IA) y su salida en `docs/45-presupuesto-cargotectura.md`.
Método general de presupuesto por cantidades y APU: `docs/39-presupuesto-apu.md`.

## 1. Reglas de negocio (Byron, 30/10/2026)

1. **La referencia es el costo por m².** Todo se mide y se compara en $/m² de área del módulo.
2. **Solo lujo y un escalón abajo.** Se cotiza **Lujo** (antes Premium) y **Alto** (antes Medio). Nada barato.
3. **Precio = costo del proyecto × (1 + 20 a 30 % de utilidad) + IVA 15 %.** Ya no se usa el factor 1,5119 de la bodega.
4. **Tope de costo por m².** Cargotectura promete **mejor precio y mejor tiempo** que la obra tradicional del mismo
   acabado. El precio por m² (sin IVA) no puede pasar el de una casa tradicional de ese nivel, así que:
   **costo máximo por m² = valor por m² de la obra tradicional ÷ (1 + utilidad).**
5. **Se gana comprando bien.** Con el precio topado por el mercado, la utilidad sale de bajar el costo, no de subir el precio.

## 2. El tope: cuánto vale el m² de la obra tradicional

| Referencia oficial | Nivel | USD/m² | Fuente |
|---|---|---|---|
| Catastro de Guayaquil 2024-2025, Anexo A | ER6 primera alto | 672 | Gaceta Municipal 17 (guayaquil.gob.ec/…/Gaceta-17.pdf) |
| Catastro de Guayaquil 2024-2025 | ER7 lujo | **768** | idem |
| Catastro de Guayaquil 2024-2025 | ER8 lujo (piscina, A.A.) | 896 | idem |
| Catastro de Guayaquil 2024-2025 | **contenedor residencial medio-alto** | 416 | idem (el catastro no lo valora menos que la casa ER4) |
| Catastro de Cuenca 2024-2025, Tabla 2.1 | Clase D / Clase E (lujo) | 886,88 / 1.182,50 | cuenca.gob.ec (ordenanza de tipologías 2024-2025) |
| INEC ESED 2025 (mediana de permisos, todos los acabados) | Quito / Cumbayá-Daule | 415 / 833 | ecuadorencifras.gob.ec, boletín ESED 2025 |
| CAMICON jul-sep 2025, vivienda tipo 128 m² | medio-económico (costo directo) | 453,48 | revista CAMICON (Drive) |

- Se usa la referencia oficial **más baja** de cada nivel (la más exigente): **Alto $672 y Lujo $768.**
  Topes de costo: Alto **$517 (30 %) a $560 (20 %)/m²**; Lujo **$591 (30 %) a $640 (20 %)/m²**.
- El valor catastral es costo de reponer la obra (sin terreno), no precio de mercado: es un tope prudente. Los constructores de
  Cumbayá publican $750–950 (medio-alto) y $1.000–1.400 (alta gama) por m² (fuente comercial, Minimal Studio).
- **Falta Quito:** la tabla oficial (ORD-065-2023-MET, valoración inmobiliaria) no se pudo descargar desde fuera del país;
  abrirla desde Ecuador o pedirla a la Dirección Metropolitana de Catastro y reemplazar el tope.
- Tiempo de la obra tradicional: solo hay fuentes comerciales (6–14 meses de obra más 1–6 de permisos en Quito).

## 3. Cómo se arma la cotización (método)

**Cantidad de obra × precio unitario con fuente = costo directo**, rubro por rubro, cada cantidad con su memoria de cálculo.

Precios, en este orden (regla F):
1. **Dato 321:** contenedor crudo (20' $2.500, 40' HC $3.000), transporte fuera de Quito ($700 por viaje) — `sql/007`;
   estructura y marcos de tubo al costo real de la bodega 80 m² ($4,23/kg, material + mano de obra) — doc 39.
2. **CAMICON OCT-DIC 2025** (Quito, 509 rubros en `sql/004`), traído a hoy con el IPCO del INEC (DIC/25 306,92 → SEP/26 316,92).
3. **APU públicos verificados** (`scripts/apu`, 3.384 APU que cuadran) y **CYPE Ecuador** cuando CAMICON no tiene el rubro
   (grúa $60,16/h, limpieza abrasiva Sa 1 $4,89 y Sa 2½ $8,51/m², esmalte de poliuretano $18,99/m²).
4. **Tienda formal con enlace** (Kywi) para equipos de marca.
Lo que no tiene precio con fuente **no se suma y se lista** (mosquiteros, permisos, Galápagos).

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
| Costa (Guayaquil, Manta, Puerto López: 1) | húmeda muy calurosa | 0,50 (Montañita, Olón, Salinas) | Limpieza Sa 2½ + epóxica + poliuretano; segunda cubierta ventilada; base elevada 0,60 m; ventanas altas de ventilación cruzada |
| Oriente (Tena, Puyo, Macas: 2) | húmeda calurosa | 0,30–0,35 | Como la Costa sin la capa de poliuretano; aleros de 0,90 m, canal y bajantes |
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

## 5. Resultado actual: costo por m² contra el tope

Costo directo por m² que da el modelo con precios de hoy (detalle en doc 45):

| Módulo | Alto Sierra | Lujo Sierra | Lujo Oriente | Lujo Costa |
|---|---|---|---|---|
| 15 m² | 689 ✗ | 760 ✗ | 907 ✗ | 971 ✗ |
| 30 m² | 497 ✓ | 543 ✓ | 655 ✗ | 725 ✗ |
| 45 m² | 464 ✓ | 513 ✓ | 640 ✓ (20 %) | 712 ✗ |
| 60 m² | 402 ✓ | 442 ✓ | 552 ✓ | 626 ✓ (20 %) |

✓ dentro del tope con 30 % de utilidad · ✓ (20 %) solo con 20 % · ✗ pasa el tope. Topes: Alto $517–560, Lujo $591–640.

**Lectura:**
1. **El módulo de 15 m² no compite por m²**: baño, cocina, puerta y grúa pesan lo mismo que en 30 m². Venderlo como
   complemento (estudio, oficina, suite anexa) o por unidad, no como vivienda por m².
2. **En la Sierra, 30 m² o más entra en el tope con 30 % de utilidad** en Alto y en Lujo.
3. **La Costa pasa el tope** salvo en 60 m²: la protección del acero cuesta ~$183/m² contra ~$46 en la Sierra. Es el rubro a
   negociar primero (ver §6).
4. **El catálogo de hoy está por debajo:** el Premium de 30 m² se vende en $22.000 y su costo de Lujo en la Sierra es $16.276
   (con 20–30 % de utilidad el precio sería $22.460–24.330 con IVA).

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
3. **Contenedor ($100–180/m²):** el 20' de Loinde se publicó en $2.100 (2022) frente a $2.500 de costo 321; comprar en lote
   en Guayaquil y negociar.
4. **Equipos y grifería:** tienda o distribuidor según §6.

## 7. Datos a confirmar por Byron
- Horas de grúa por contenedor (el modelo usa 3 h).
- Si el precio del Catálogo 321 incluye IVA.
- Costo actual del contenedor crudo y del transporte (sql/007 es de 2025-2026).
- Tabla oficial de Quito (ORD-065-2023-MET) para reemplazar el tope de Guayaquil.
