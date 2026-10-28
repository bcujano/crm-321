-- 072 · Cotizaciones formales del CRM (propuesta económica completa) + borrador de Vanesa Triana
-- Antes, /cotizacion/[id] solo guardaba en el lead número, monto y fecha: ítems, alcance y condiciones se perdían.
-- Ahora la propuesta completa vive aquí (opciones con ítems y el origen de cada precio, secciones, hitos, notas internas).
-- Guardar un borrador NO toca el lead: lib/pipeline.ts pasa a «Cotizado» todo lead con número o monto de cotización.
-- Esos campos del lead se escriben solo al «Marcar como enviada». No confundir con `cotizaciones_online`
-- (la escribe el cotizador público cotiza.321archlab.com, otro repo).
-- Se pega en el SQL Editor de Supabase. Se puede correr más de una vez.

create table if not exists public.cotizaciones (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  numero text not null,
  fecha date not null default current_date,
  validez_dias integer not null default 15,
  estado text not null default 'borrador' check (estado in ('borrador', 'enviada', 'aceptada', 'rechazada')),
  titulo text not null default '',
  opciones jsonb not null default '[]'::jsonb,
  secciones jsonb not null default '[]'::jsonb,
  hitos jsonb not null default '[]'::jsonb,
  iva_modo text not null default 'adicional' check (iva_modo in ('incluido', 'adicional')),
  costo_tarjeta_pct numeric,
  notas_internas text not null default '',
  monto_referencia numeric,
  enviada_at timestamptz,
  creado_por text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_cotizaciones_lead on public.cotizaciones (lead_id, created_at desc);

select public.asegurar_empresa_id();
select public.activar_herencia_de_empresa();   -- la cotización toma la empresa de su lead
select public.cerrar_rls();

-- Borrador de la propuesta de Vanesa Triana (videollamada del 27/10/2026): loft industrial de 33 m² en estructura metálica. Queda en BORRADOR: no cambia la etapa del
-- lead ni manda nada. Byron la revisa en su ficha y la envía él. Solo se inserta una vez.
insert into public.cotizaciones (lead_id, numero, fecha, validez_dias, estado, titulo, opciones, secciones, hitos,
  iva_modo, costo_tarjeta_pct, notas_internas, monto_referencia, creado_por)
select l.id, 'COT-20261029-VT1', date '2026-10-29', 15, 'borrador', 'Loft industrial 33 m² · Etapa 1 (cabaña 1 de 2)',
  '[{"id": "loft-medio", "nombre": "Loft industrial · acabados medios", "recomendada": true, "resumen": "Loft de 33 m² cerrados en estructura metálica vista, tipo industrial: 18 m² en planta baja y 15 m² en altillo, con acabados de nivel medio.", "items": [{"id": "loft-medio-1", "concepto": "Loft industrial 33 m² (18 m² planta baja + 15 m² altillo) · acabados medios", "descripcion": "Estructura metálica tipo industrial, cerramiento térmico y acústico, revestimientos interiores y exteriores de nivel medio, instalaciones eléctricas e hidrosanitarias empotradas. 33 m² × $600,00/m².", "cantidad": 1, "precio_unitario": 19800, "origen": "Cuenta sobre el Catálogo 321: «30m2 Suite Container Personalizada» (estructura modular metálica) nivel medio $18.000 ÷ 30 m² = $600,00/m² × 33 m² = $19.800.", "por_confirmar": "Que el m² del loft se cobre igual que el del módulo de 30 m² de una sola planta ($600,00/m², nivel medio). El segundo nivel va aparte."}, {"id": "altillo-medio", "concepto": "Segundo nivel: altillo de 15 m², escalera y baranda", "descripcion": "Entrepiso en estructura metálica con piso de tablero, escalera metálica y baranda de hierro, tipo industrial.", "cantidad": 1, "precio_unitario": 0, "origen": "Sin precio en el Catálogo 321 (no hay productos de dos niveles). Referencias CAMICON, costo directo OCT-DIC 2025 sin margen: piso OSB 18,3 mm $19,21/m² × 15 m² = $288,15 · acero estructural A-36 con grúa $4,95/kg × [kilos del diseño estructural] · pasamano de hierro con mangón de madera $65,36/m × [metros del plano] · escalera metálica: sin rubro en CAMICON. Falta además el margen de 321 para pasar de costo a precio de venta."}]}, {"id": "loft-alto", "nombre": "Loft industrial · acabados altos", "recomendada": false, "resumen": "El mismo loft de 33 m² en estructura metálica (18 m² abajo + 15 m² arriba), con los acabados de nivel alto del catálogo.", "items": [{"id": "loft-alto-1", "concepto": "Loft industrial 33 m² (18 m² planta baja + 15 m² altillo) · acabados altos", "descripcion": "Estructura metálica tipo industrial, cerramiento térmico y acústico, revestimientos interiores y exteriores de nivel alto, instalaciones eléctricas e hidrosanitarias empotradas. 33 m² × $733,33/m².", "cantidad": 1, "precio_unitario": 24200, "origen": "Cuenta sobre el Catálogo 321: «30m2 Suite Container Personalizada» nivel alto $22.000 ÷ 30 m² = $733,33/m² × 33 m² = $24.200.", "por_confirmar": "Que el m² del loft se cobre igual que el del módulo de 30 m² de una sola planta ($733,33/m², nivel alto). El segundo nivel va aparte."}, {"id": "altillo-alto", "concepto": "Segundo nivel: altillo de 15 m², escalera y baranda", "descripcion": "Entrepiso en estructura metálica con piso de tablero, escalera metálica y baranda de hierro, tipo industrial.", "cantidad": 1, "precio_unitario": 0, "origen": "Sin precio en el Catálogo 321 (no hay productos de dos niveles). Referencias CAMICON, costo directo OCT-DIC 2025 sin margen: piso OSB 18,3 mm $19,21/m² × 15 m² = $288,15 · acero estructural A-36 con grúa $4,95/kg × [kilos del diseño estructural] · pasamano de hierro con mangón de madera $65,36/m × [metros del plano] · escalera metálica: sin rubro en CAMICON. Falta además el margen de 321 para pasar de costo a precio de venta."}]}]'::jsonb,
  '[{"titulo": "Proyecto", "texto": "Loft tipo industrial en estructura metálica, de 33 m² cerrados en dos niveles: 18 m² en planta baja y 15 m² en altillo. Terreno propio en el noroccidente de Quito (km 7 de la vía a Nono). Esta propuesta cubre la cabaña 1; la cabaña 2 es la etapa 2."}, {"titulo": "Alcance del loft (ambas opciones)", "texto": "• Estructura metálica tipo industrial, vista.\n• Envolvente: paneles de cerramiento térmico y acústico; revestimientos interiores y exteriores según el nivel de acabados elegido.\n• Planta baja de 18 m² y altillo de 15 m², con escalera metálica y baranda de hierro.\n• Distribución según el diseño acordado con la cliente. [A CONFIRMAR POR BYRON: qué va en cada nivel (por ejemplo sala, cocina y baño abajo; dormitorio arriba)]\n• Instalaciones eléctricas e hidrosanitarias empotradas, hasta la caja de breakers y la salida de desagüe.\n• Transporte e instalación en el terreno (km 7 vía Nono). [A CONFIRMAR POR BYRON: si está incluido en el precio o se cobra aparte]"}, {"titulo": "Qué gana la opción de acabados altos", "texto": "Por $4.400 más en el loft ($24.200 frente a $19.800), el mismo espacio con acabados de nivel alto. [A CONFIRMAR POR BYRON: lista concreta de acabados de cada nivel (pisos, revestimientos, grifería, luminarias)]"}, {"titulo": "No incluye", "texto": "• Nivelación y compactación del terreno.\n• Acometidas de agua, luz y desagüe hasta el pie de obra.\n• Permisos municipales y viabilidad de uso de suelo (a cargo del cliente).\n• Mobiliario, terraza exterior y jacuzzi."}, {"titulo": "Plazo", "texto": "[A CONFIRMAR POR BYRON: días de fabricación e instalación] desde el pago del anticipo, sujeto a condiciones climáticas y al acceso al terreno."}, {"titulo": "Forma de pago", "texto": "Pagos por hitos según el avance (los montos de cada opción están junto a su precio). Precios en dólares con IVA incluido. [A CONFIRMAR POR BYRON: que los precios del catálogo ya incluyen IVA]"}, {"titulo": "Garantía", "texto": "[A CONFIRMAR POR BYRON: plazo y cobertura (estructura, filtraciones, instalaciones)]"}, {"titulo": "Vigencia", "texto": "Esta propuesta es válida por 15 días desde su fecha. Pasado ese plazo, los precios se revisan con el Catálogo 321 vigente."}, {"titulo": "Etapa 2 · segunda cabaña", "texto": "La segunda cabaña se cotiza al avanzar la etapa 1, con el modelo que elijas y los precios del Catálogo 321 vigentes a esa fecha."}]'::jsonb,
  '[{"nombre": "Anticipo para iniciar la fabricación", "pct": 75}, {"nombre": "Etapa de acabados", "pct": 15}, {"nombre": "Entrega", "pct": 10}]'::jsonb,
  'incluido', null,
  'PRODUCTO: loft de 33 m² cerrados (18 abajo + 15 arriba), todo en estructura metálica tipo industrial (Byron, 28/10). No hay loft ni nada de dos niveles en el Catálogo 321.

ORIGEN DE CADA CIFRA (no sale en el PDF)
• Precio por m²: Catálogo 321, «30m2 Suite Container Personalizada» (estructura modular metálica, 100 % personalizada): básico $16.000 · medio $18.000 · alto $22.000 · premium $25.000, ÷ 30 m² = $533,33 · $600,00 · $733,33 · $833,33 por m².
• Loft 33 m²: medio $600,00 × 33 = $19.800 · alto $733,33 × 33 = $24.200 (básico $17.600 · premium $27.500, no ofrecidos). Supone que el m² de dos niveles cuesta lo mismo que el de una planta: por eso queda por confirmar.
• Segundo nivel (altillo, escalera, baranda): sin precio. CAMICON (costo directo OCT-DIC 2025, sin margen): piso OSB 18,3 mm $19,21/m² × 15 = $288,15 (si fuera losa sobre placa metálica: $46,94/m² × 15 = $704,10) · acero A-36 con grúa $4,95/kg × kilos del diseño · pasamano de hierro con mangón $65,36/m × metros del plano · escalera metálica sin rubro. Falta el margen de 321.
• Hitos 75 / 15 / 10 % · requisitos del mismo producto del catálogo. Medios: $14.850 / $2.970 / $1.980. Altos: $18.150 / $3.630 / $2.420 (sin el segundo nivel; se recalculan solos al ponerle precio).
• IVA 15 % incluido: medios $17.217,39 + $2.582,61 · altos $21.043,48 + $3.156,52.
• Vanesa tiene $18.000: el loft en acabados medios ($19.800) queda $1.800 por encima antes del segundo nivel; el anticipo ($14.850) entra en lo que tiene.
• Con tarjeta: total × (1 + costo %), con centavos. El costo del cobro con tarjeta para INMO no está cargado: falta fijarlo.

ALTERNATIVA (no está en el PDF): «Cabaña Airbnb 32m2 Full equipada» del catálogo, $23.000 precio cerrado, una planta: 17 m² cerrados + 15 m² de terraza con jacuzzi.

Guardar no cambia la etapa del lead. Al mandarla, «Marcar como enviada» la pasa a Cotizado y arranca el seguimiento de cotización.',
  19800, 'Claude (borrador para revisión de Byron)'
from public.leads l
where l.id = 'a13fab35-d07a-4d54-b287-6e0269633e75'
  and not exists (select 1 from public.cotizaciones x where x.lead_id = l.id and x.numero = 'COT-20261029-VT1');

-- Comprobación: debe devolver 1 fila en estado borrador.
select numero, estado, monto_referencia, jsonb_array_length(opciones) as opciones from public.cotizaciones where lead_id = 'a13fab35-d07a-4d54-b287-6e0269633e75';
