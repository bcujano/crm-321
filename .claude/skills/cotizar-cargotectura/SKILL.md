---
name: cotizar-cargotectura
description: Cotizar y presupuestar proyectos en contenedor marítimo (cargotectura) de 321 en Ecuador: costo por m², topes contra la obra tradicional, tropicalización por región, APU con CAMICON y compras. Usar para cualquier cotización, presupuesto, precio de catálogo o revisión de márgenes de módulos en contenedor.
---

# Cotizar cargotectura (321)

Lee primero `docs/44-cotizar-cargotectura.md` (reglas, fuentes, tropicalización, compras). El cálculo es
`scripts/presupuesto/cargotectura.py` (sin IA); su salida, `docs/45-presupuesto-cargotectura.md`.

## Reglas de Byron (no se negocian)
1. La referencia es el **costo por m²**.
2. Solo **Lujo** y **Alto**. Nada barato.
3. **Precio = costo del proyecto × (1 + 20 a 30 % de utilidad), más IVA.** Costo del proyecto = costo directo + indirectos
   de 321 (todas las fuentes son costo directo; doc 44 §3). Catálogo 321 = precios más IVA.
4. **Tope:** el precio por m² sin IVA no pasa el de la obra tradicional (hormigón) del mismo acabado, según el catastro:
   Sierra = Quito ORD-065-2023-MET (Alto D $650, Lujo E $844); Costa = Guayaquil (Alto $672, Lujo $768); Oriente = la más baja.
   Costo del proyecto máximo = tope ÷ (1 + utilidad). Cargotectura promete mejor precio y mejor tiempo.
5. Se gana **comprando bien**, no subiendo el precio. Contenedor usado $2.500–4.000 (revisar el tope con $4.000); grúa
   máximo 4 h por contenedor.

## Cómo
- Cantidad de obra con memoria de cálculo × precio unitario con fuente. Orden de fuentes: dato 321 → CAMICON (× IPCO a hoy)
  → APU públicos verificados / CYPE Ecuador → tienda formal con enlace. Sin fuente no se suma: se lista.
- Ningún número lo pone un modelo de lenguaje (regla C de CLAUDE.md).
- Región: Sierra / Costa / Oriente cambian aislamiento, protección del acero, cubierta y base (doc 44 §4). Galápagos aparte.
- Para un proyecto nuevo, agrega su configuración en `cantidades()` o como función nueva, corre
  `python3 scripts/presupuesto/cargotectura.py` y revisa el resumen por m² contra el tope antes de cotizar.
- Si un proyecto pasa el tope: primero busca la compra (doc 44 §6), después el diseño; nunca bajes el estándar de
  tropicalización ni inventes un precio.
