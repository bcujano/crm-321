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

## 8. Opción intermedia «Media Plus» (5/11/2026, tras la reunión con Triana)
- Triana quiso algo entre Medio y Alto (tope que dijo: $28.000 + IVA). Byron probó varias versiones; **la final: utilidad 20 % sobre todo el proyecto, precio por debajo de la Premium y la línea eléctrica FUERA del precio, anotada como observación visible.**
- Materiales (motor: `PAQUETES['plus']` en `loft_vanesa.py`): Media + PB 3,00 m + mampara/ventanal templado 4,50 m + balcón 1,20 m + piso flotante PB y PA (29,28 m²) + grifería negro mate (lavamanos ×2, columna de ducha, llave de cocina) + mampara fija de ducha + push to open en 6 puertas.
  Rubros de precio real propios en `REAL_FIJOS` (`REAL_BASE` lista su mano de obra); las otras opciones no cambian. Sin marcas ni gamas en los documentos al cliente.
- **Números finales:** costo directo $19.147,34, indirectos 5 % + 7 % + fletes $2.423,68, utilidad 20 % $4.314,20, subtotal **$25.885,22**, IVA $3.882,78, **total $29.768,01**, tarjeta $31.554,09, plazo 42 días. Queda $3.487,39 por debajo de la Premium ($33.255,40) y $4.881,99 sobre la Media.
- **Línea eléctrica del poste/transformador a la acometida del terreno, 350 m punto a punto: NO incluida.** Va como «OBSERVACIÓN IMPORTANTE» resaltada, con su valor, en la carta (tres veces), en el Excel (recuadro bajo el total) y en el contrato (cláusula de objeto y Anexo 2): rubro adicional que se cotiza aparte según el diseño y los requisitos de la empresa eléctrica (conductor, postes, transformador, trámites) y solo se ejecuta con orden de cambio.
  **La nota lleva el valor (Byron, 5/11: «si está de acuerdo la incluimos, si no corre por su parte»):** **$4.567,58 más IVA = $5.252,72 con IVA** (con ella el total sería $35.020,73). Sale del flag `linea_electrica` del motor = rubro CAMICON 18.0101 ($9,97/m) × 350 m al jornal 321 = **$3.398,50 de costo directo**, × 1,12 (imprevistos 5 % + diseño 7 %) × 1,20 (utilidad) × 1,15 (IVA). Cubre conductor, tendido y conexión; no postes ni transformador adicionales ni trámites. El CAMICON de acometida no cubre postes y el calibre para 350 m lo define la empresa eléctrica: cotizar con la empresa eléctrica o un contratista antes de ofrecerla. Con ella la Media Plus pasaría de la Premium ($35.020,73), por eso va como opcional.
- **Precios reales de tienda usados (Ecuador, 5/11):** piso laminado 8 mm $33,64 con IVA la caja de 2,42 m² (Promart); monomando de lavabo negro $115 (Promart, «negro», no «mate»); llave de cocina negro mate $35 (Promart); push to open $1,30 (Promart, «consulte stock»).
  **Sin verificar en la ficha:** columna de ducha negro mate $165. **Sin precio real:** accesorios de baño negro mate (rubro CAMICON genérico), mampara de vidrio (rubro CAMICON), espuma base y rodapié (+$2/m² supuesto). Confirmar con cotización local antes de cerrar.
- La Premium de la carta del 29/10 no incluye los acabados nuevos; igualarla suma ≈ $900 de costo directo.
- Entregables fuera del repo: carta del 5/11, presupuesto en la plantilla de Byron (propuesta 004, CNST. 0891-4, vence 20-11-2026), contrato con Media Plus en el Anexo 2. El render a 33 m² es anterior a estos cambios.
