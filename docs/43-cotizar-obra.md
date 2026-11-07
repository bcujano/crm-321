# 43 · Cotizar una obra — método, reglas y errores (caso Vanesa Triana, oct-2026)

> Para quien cotice la próxima obra. Los números de Vanesa están en `HANDOFF.md §0.18` y en
> [`40-presupuesto-loft-vanesa.md`](40-presupuesto-loft-vanesa.md) / [`41-llave-en-mano-vanesa.md`](41-llave-en-mano-vanesa.md);
> aquí va solo lo que sirve para cualquier cliente. Código: `scripts/presupuesto/loft_vanesa.py` (cantidades y precios)
> y `scripts/presupuesto/llave_en_mano.py` (extras, desglose).

## 1. Reglas que Byron fijó (no se discuten)
- **Ningún número lo inventa el modelo.** Todo precio tiene fuente; lo que falta se marca «[A CONFIRMAR POR BYRON]».
- **Nada sale al cliente sin el «dale» de Byron.** Tampoco se mueve el lead a «Cotizado»: lo hace él.
- **No apilar márgenes.** Una cotización de ~$1.000/m² por sumar márgenes sobre márgenes le costó a Byron un «estás despedido».
  El precio sale de: costo directo real → indirectos → utilidad → IVA, una sola vez.
- **CAMICON es referencia, no precio.** Byron: «CAMICON ya lo leíste mil veces, busca en el mundo real». Los materiales van a precio de tienda
  (Kywi, Promart, Megahierro, Acimco), sin IVA (÷1,15 si la tienda lo incluye). De CAMICON solo se toma el rendimiento de mano de obra.
- **Totales que parecen calculados:** sin cifras redondas (18.000, 25.000), terminando en 7, 4 o 2. En el CRM, sin centavos;
  el Excel oficial de Byron sí trae centavos (decidir cuál manda antes de enviar).
- **Partidas globales pero específicas** (no «kg de acero»): una línea por partida con una descripción corta de qué incluye.
- **El Excel oficial de Byron es la plantilla.** No se cambia su formato; se ajusta el contenido al formato.

## 2. Estructura del precio (la que usa Byron)
`costo directo` + `indirectos` (imprevistos 5 % del directo + diseño arquitectónico y estructural 7 % del directo + fletes) = **costo total**;
`utilidad` = % sobre el costo total (20 % Básica y Media, 25 % Premium en Vanesa); `subtotal`; `IVA 15 %`; **total**.
- El desglose se le muestra al cliente (directo, indirectos, utilidad): Byron quiere que sepa cuánto cuesta y cuánto gana 321.
- **Tarjeta:** +6 % como línea aparte («con tarjeta de crédito»). Nunca como «precio» con un «descuento por efectivo».
- **Llave en mano** = de cero a entregada. Incluye biodigestor. **No** incluye acometidas ni medidores (los entrega la propietaria listos para conectar),
  licencia (Byron: no se requiere), muebles sueltos, electrodomésticos ni cilindro de gas. Decirlo siempre en la propuesta.

## 3. Precios y supuestos que se reutilizan
- Mano de obra: jornal **$30/día** (Byron); cuadrilla de 5; plazo = mano de obra ÷ cuadrilla + 7 días de fraguado, lunes a sábado.
- Estructura metálica al costo real de 321: **$4,23/kg** (bodega 8×10). Fletes: 4 viajes (Byron: «mantén 4 por si acaso»).
- **Trampa en `sql/004_seed_camicon.sql`:** los códigos 160101–160109 están duplicados (grifería, luego tubería). Usar la **primera** aparición
  (`setdefault`); si no, los sanitarios salen casi gratis (faltaban $400 por opción).
- Referencias de mercado para sanear el resultado (no son el precio): INEC ESED 2024 Quito $415/m²; CAMICON vivienda tipo JUL-SEP 2025 $453,48/m²;
  Construye Casas cabañas $292–343/m²; Ecuacost económico $480–550/m² y medio $680–760/m²; estructura metálica $420–450/m².
  Vanesa quedó en costo directo $386 / $485 / $623 por m² cerrado (33 m²).

## 4. Pagos
- Sin planos aprobados no se compra material. Orden vigente: **10 % a la firma (proyecto definitivo) · 50 % al aprobar planos (compra de todo el material) · 20 % al terminar estructura · 10 % acabados · 10 % entrega.** El plazo de obra corre desde el 50 %.
- Antes se calculó que con 50 % de anticipo no alcanzaba para material + mano de obra hasta el segundo pago; por eso el material se compra de una vez con el 50 % del arranque.

## 5. Encerrar el diseño en un contrato a precio fijo
Cuando se cotiza antes de tener planos, el precio vale solo para lo cotizado. El contrato debe:
1. Llevar un **anexo de especificaciones** por opción (áreas, alturas, vanos con medida, materiales, equipamiento) sacado del cálculo de cantidades.
2. Decir que los planos se hacen **dentro** de ese anexo, **sin tolerancia de área**, con **2 rondas de revisión** incluidas (decisión de Byron, 29/10).
3. Tratar como **orden de cambio** todo lo que salga del anexo o pase de las 2 rondas, valorado a costo directo real + los mismos % de indirectos y utilidad + IVA.
4. No comprar material ni cimentar antes de planos aprobados y pago del 50 %.
5. Orden de prelación: contrato → órdenes de cambio → planos aprobados → especificaciones → presupuesto → carta.
Los .docx de Vanesa se hicieron sobre el membrete de la carta de Nanegalito; el borrador pide revisión de abogado (cita arts. 30 y 1937 del Código Civil, sin verificar).

## 6. Margen de negociación (calculado, no opinado)
- Cada $1 de costo directo que se quita baja el precio **$1,55** (utilidad 20 %) o **$1,61** (25 %): `1,12 × (1+utilidad) × 1,15`.
- **Piso recomendado: 10 % de utilidad** (propuesta del asistente; Byron aún no la ha fijado como regla). Debajo, un imprevisto mayor al 5 % se come la ganancia.
- Se cede lo que cuesta poco (centavos, una ronda extra de planos, garantía de acabados, un detalle visible, el 7 % de diseño solo si los planos los hace Byron).
- No se negocia: 10 % + 50 % antes de construir, imprevistos, fletes, el 6 % de tarjeta, plazo, área/anexo, ni rebajar «porque sí».
- Quitar alcance antes que bajar margen. Cuarzo→contrapiso y fibrocemento→galvalume ahorran muy poco (−$107 y −$474 en el costo directo de Vanesa) y quitan lo que el cliente compra.

## 7. Antes de enviar una propuesta (lista)
1. Excel, carta y contrato dicen **lo mismo**: pagos, plazo y cuándo empieza a correr, ubicación del terreno, número de opciones. (En Vanesa el bloque «DETALLE» del Excel quedó con 60-20-10-10 y «plazo desde el anticipo»; la ubicación del plano de Triana no coincide con «Nono».)
2. Que la carta no ofrezca una opción de la que no se manda presupuesto.
3. Tildes y ñ (el Excel tenía «Diseno arquitectonico»).
4. Datos del cliente completos (CI, teléfono) y firma («CBR.» era una duda abierta).
5. Los datos del terreno salen de la **escritura**, no de un croquis comercial; pedir escritura e IRM antes de firmar.
6. El borrador guardado en el CRM puede estar desactualizado frente al Excel: si se envía desde el CRM, hace falta un SQL nuevo (SQL en el chat, no en otro sitio; Byron lo pega).

## 8. Opción intermedia «Media Plus» (5-6/11/2026, tras las reuniones con Triana)
- Triana quiso algo entre Medio y Alto. Reglas de Byron para esta opción: **utilidad 20 % sobre todo el proyecto, total por debajo de la Premium, precios base de un presupuesto preliminar (el presupuesto de obra se cotiza al centavo), sin marcas ni gamas en los documentos al cliente.**
- Materiales (motor: `PAQUETES['plus']` en `loft_vanesa.py`): Media + PB 3,00 m + mampara/ventanal templado 4,50 m + balcón 1,20 m + piso flotante PB y PA + grifería negro mate (lavamanos ×2, columna de ducha, llave de cocina) + mampara fija de ducha + push to open en 6 puertas
  + **cisterna subterránea 2.500 L con hidroneumático ½ HP** + **chimenea de leña de hierro hecha a mano**. Rubros de precio propios en `REAL_FIJOS` (`REAL_BASE` lista su mano de obra); las otras opciones no cambian.
- **Cisterna y presurización (partida $1.047,00 de costo directo):** cisterna subterránea 2.500 L $599,65 con IVA (MercadoLibre Ecuador) ÷ 1,15; hidroneumático ½ HP con tanque de 20 L $179,02 (Kywi) ÷ 1,15; excavación 10,41 m³, cama de arena 4,84 m², relleno 6,81 m³ y desalojo 3,60 m³ (rubros CAMICON);
  tubería de agua fría ¾" de 15 m a la cabaña con su zanja y un punto eléctrico de 110 V para la bomba. Es la cisterna común; no se considera la otra cabaña. Falta la losa o anclaje que pida el manual del fabricante, y la distancia de 15 m a la cabaña es un supuesto del presupuesto preliminar.
- **Chimenea de leña de hierro hecha a mano ($600,00):** tope fijado por Byron, todo incluido (cuerpo, cañón, sombrerete, collarín y base ignífuga). No hay precio de tienda en Ecuador para este tipo de estufa: el valor real sale de la cotización del herrero.
  Seguridad: las paredes llevan OSB y aislante EPS y el piso es flotante; el cañón y la base deben respetar las separaciones de seguridad del fabricante o del herrero. Lugar recomendado: la franja de 1 m de planta baja sin piso alto.
- **Números finales:** costo directo $20.794,34, indirectos 5 % + 7 % + fletes $2.621,32, utilidad 20 % $4.683,13, subtotal **$28.098,79**, IVA $4.214,82, **total $32.313,61**, tarjeta $34.252,43, plazo 42 días. Queda $941,79 por debajo de la Premium ($33.255,40, que no lleva estos equipos).
- **Línea eléctrica del poste/transformador a la acometida del terreno, 350 m punto a punto: opcional, FUERA del precio, con «OBSERVACIÓN IMPORTANTE» y su valor** (carta ×3, Excel, contrato): **$4.567,58 + IVA = $5.252,72**; con ella el total sería **$37.566,33**. Si la propietaria no la acepta, corre por su cuenta.
  Origen: rubro CAMICON 18.0101 ($9,97/m, solo conductor y mano de obra) × 350 m al jornal 321 = $3.398,50 de costo directo, × 1,12 × 1,20 × 1,15. No cubre postes ni transformador; el presupuesto de obra la cotiza al centavo con la empresa eléctrica.
- **Precios base usados (Ecuador, 5-6/11):** piso laminado 8 mm $33,64 con IVA la caja de 2,42 m² (Promart); monomando de lavabo negro $115 (Promart); llave de cocina negro mate $35 (Promart); push to open $1,30 (Promart); columna de ducha negro mate $165; accesorios de baño y mampara con rubro CAMICON; espuma y rodapié $2/m².
- La Premium de la carta del 29/10 no incluye los acabados ni los equipos nuevos; igualarla suma ≈ $2.000 de costo directo.
- Entregables fuera del repo: carta del 5/11, presupuesto en la plantilla de Byron (propuesta 004, CNST. 0891-4, vence 20-11-2026), contrato con Media Plus en el Anexo 2. El render a 33 m² es anterior a la cisterna y la chimenea.
- **DEFINITIVO (Byron, 7/11 · Excel «Propuesta 005», CNST. 0891-4):** manda sobre el motor. Byron ajustó dos partidas: **cisterna subterránea $897,44** (el motor da $1.047,00) y **chimenea de leña de hierro $512,00** (tope de $600; el motor usa $600).
  Costo directo $20.556,78, indirectos $2.592,81 (imprevistos $1.027,84 + diseño $1.438,97 + fletes $126), utilidad 20 % $4.629,92, subtotal **$27.779,51**, IVA $4.166,93, **total $31.946,44**, tarjeta $33.863,23, plazo 42 días; $1.308,96 por debajo de la Premium y $7.060,43 sobre la Media.
  Línea eléctrica opcional sin cambio de valor ($4.567,58 + IVA = $5.252,72); con ella el total sería **$37.199,16** (la nota del Excel de Byron aún dice $37.566,33, que era del total anterior de $32.313,61).
  Documentos al cliente derivados de ese Excel: carta del 5/11 («Propuesta 005») y contrato con la Media Plus en el Anexo 2.
