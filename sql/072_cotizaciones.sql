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

-- Borrador de la propuesta de Vanesa Triana (videollamada del 27/10/2026). Queda en BORRADOR: no cambia la etapa del
-- lead ni manda nada. Byron la revisa en su ficha y la envía él. Solo se inserta una vez.
insert into public.cotizaciones (lead_id, numero, fecha, validez_dias, estado, titulo, opciones, secciones, hitos,
  iva_modo, costo_tarjeta_pct, notas_internas, monto_referencia, creado_por)
select l.id, 'COT-20261029-VT1', date '2026-10-29', 15, 'borrador', 'Cabaña industrial campestre · Etapa 1 (cabaña 1 de 2)',
  '[{"id": "esencial", "nombre": "Esencial", "recomendada": true, "resumen": "La cabaña del modelo 321 de 32 m² (17 m² interiores + 15 m² de terraza) con estructura, envolvente, instalaciones y baño completo, sin jacuzzi ni mobiliario exterior. Pensada para arrancar dentro de tu presupuesto y completar la terraza más adelante.", "items": [{"id": "esencial-1", "concepto": "Cabaña industrial campestre 32 m² · versión Esencial", "descripcion": "Interior de 17 m² (dormitorio y cocina en un ambiente, baño completo) y terraza exterior de 15 m². Estructura modular metálica, cerramiento térmico y acústico, revestimientos interiores y exteriores, instalaciones eléctricas e hidrosanitarias empotradas.", "cantidad": 1, "precio_unitario": 20000, "origen": "Precio objetivo de Byron (videollamada 27/10/2026). Cuenta: Catálogo 321 «Cabaña Airbnb 32m2 Full equipada» $23.000 (precio cerrado) − $3.000 de alcance retirado (jacuzzi, mobiliario y equipamiento exterior). Contraste en el mismo catálogo: «30m2 Suite Container Personalizada» nivel medio $18.000 · alto $22.000.", "por_confirmar": "Precio $20.000: confirmar que retirar jacuzzi, mobiliario y equipamiento exterior vale $3.000 frente a los $23.000 del catálogo (ni el Catálogo 321 ni CAMICON tienen precio del jacuzzi ni del mobiliario)."}]}, {"id": "full", "nombre": "Full equipada (modelo del catálogo)", "recomendada": false, "resumen": "El modelo 321 tal como está en catálogo: 17 m² interiores con dormitorio y cocina en un ambiente y baño completo, más 15 m² exteriores con sala de estar, comedor y jacuzzi, totalmente equipada.", "items": [{"id": "full-1", "concepto": "Cabaña Airbnb 32 m² Full equipada", "descripcion": "17 m² interiores (dormitorio y cocina en un ambiente, baño completo) y 15 m² exteriores con sala de estar, comedor y jacuzzi.", "cantidad": 1, "precio_unitario": 23000, "origen": "Catálogo 321 · «Cabaña Airbnb 32m2 Full equipada» · precio cerrado $23.000 · producto 1e044c98-aed0-47f8-90cb-59709b5bfbbb · Hoja DATA 321 INMO migrada 2026-09-27."}]}]'::jsonb,
  '[{"titulo": "Proyecto", "texto": "Cabaña tipo industrial campestre en terreno propio, en el noroccidente de Quito (km 7 de la vía a Nono). Esta propuesta cubre la cabaña 1; la cabaña 2 es la etapa 2.\n• Modelo base: cabaña 321 de 32 m² (17 m² interiores + 15 m² de terraza). [A CONFIRMAR POR BYRON: en la videollamada se habló de 33 m²; el modelo del catálogo es de 32 m²]"}, {"titulo": "Alcance de la cabaña (ambas opciones)", "texto": "• Estructura modular metálica.\n• Envolvente: paneles de cerramiento térmico y acústico; revestimientos interiores y exteriores de línea industrial según el catálogo 321.\n• Distribución interior: dormitorio y cocina en un mismo ambiente y baño completo.\n• Instalaciones eléctricas e hidrosanitarias empotradas, hasta la caja de breakers y la salida de desagüe.\n• Terraza exterior de 15 m².\n• Transporte e instalación en el terreno (km 7 vía Nono). [A CONFIRMAR POR BYRON: si está incluido en el precio o se cobra aparte]"}, {"titulo": "Qué gana la opción Full equipada", "texto": "Por $3.000 más que la Esencial ($23.000 frente a $20.000):\n• Jacuzzi en la terraza.\n• Sala de estar y comedor exteriores.\n• Equipamiento completo de la cabaña. [A CONFIRMAR POR BYRON: lista del equipamiento que entra en el modelo]\nEs el modelo pensado para alquilar por noche desde el primer día; la Esencial permite arrancar ahora y sumar la terraza equipada después."}, {"titulo": "No incluye", "texto": "• Nivelación y compactación del terreno.\n• Acometidas de agua, luz y desagüe hasta el pie de obra.\n• Permisos municipales y viabilidad de uso de suelo (a cargo del cliente).\n• En la opción Esencial: jacuzzi, mobiliario y equipamiento exterior."}, {"titulo": "Plazo", "texto": "[A CONFIRMAR POR BYRON: días de fabricación e instalación] desde el pago del anticipo, sujeto a condiciones climáticas y al acceso al terreno."}, {"titulo": "Forma de pago", "texto": "Pagos por hitos según el avance (los montos de cada opción están junto a su precio). Precios en dólares con IVA incluido. [A CONFIRMAR POR BYRON: que los precios del catálogo ya incluyen IVA]"}, {"titulo": "Garantía", "texto": "[A CONFIRMAR POR BYRON: plazo y cobertura (estructura, filtraciones, instalaciones)]"}, {"titulo": "Vigencia", "texto": "Esta propuesta es válida por 15 días desde su fecha. Pasado ese plazo, los precios se revisan con el Catálogo 321 vigente."}, {"titulo": "Etapa 2 · segunda cabaña", "texto": "La segunda cabaña se cotiza al avanzar la etapa 1, con el modelo que elijas y los precios del Catálogo 321 vigentes a esa fecha."}]'::jsonb,
  '[{"nombre": "Anticipo para iniciar la fabricación", "pct": 75}, {"nombre": "Etapa de acabados", "pct": 15}, {"nombre": "Entrega", "pct": 10}]'::jsonb,
  'incluido', null,
  'ORIGEN DE CADA CIFRA (no sale en el PDF)
• $23.000 · Catálogo 321, «Cabaña Airbnb 32m2 Full equipada», precio cerrado (Hoja DATA 321 INMO migrada 2026-09-27). Leído del catálogo del CRM el 27/10/2026.
• $20.000 · precio objetivo de Byron (videollamada 27/10). Diferencia con el catálogo: 23.000 − 20.000 = $3.000 de alcance retirado. Contraste en el mismo catálogo: «30m2 Suite Container Personalizada» básico $16.000 · medio $18.000 · alto $22.000 · premium $25.000 (30 m², sin terraza ni jacuzzi).
• Hitos 75 / 15 / 10 % · requisitos del mismo producto en el Catálogo 321. Esencial: $15.000 / $3.000 / $2.000. Full: $17.250 / $3.450 / $2.300.
• IVA 15 % incluido: Esencial $17.391,30 + $2.608,70 · Full $20.000,00 + $3.000,00.
• Vanesa tiene $18.000: el anticipo de la Esencial ($15.000) entra en lo que tiene; para el total le faltan $2.000.
• Con tarjeta: total × (1 + costo %), con centavos. El costo del cobro con tarjeta para INMO no está cargado en ningún lado: falta fijarlo.

REFERENCIAS CAMICON (costo directo OCT-DIC 2025, semilla sql/004 del repo; sin utilidad ni indirectos), por si pide cambiar acabados:
• Porcelanato nacional piso 50x50: $23,36/m² · piso flotante 8 mm: $18,66/m² · cerámica nacional piso 30x30: $17,18/m².
• Steel frame gypsum + cerámica, zonas húmedas: $32,44/m² · gypsum + pintura látex, zonas húmedas: $15,93/m².
• Calefón a gas 26 L instalado: $438,75 · ducha con mezcladora: $81,65 · inodoro línea económica: $105,84 · lavamanos empotrado económico: $72,52.
• Mesón de cocina de granito 150x50: $196,77/m · mesón posformado 60 cm: $9,77/m.
Ninguno da el precio del jacuzzi ni del mobiliario: por eso los $3.000 quedan por confirmar.

Guardar no cambia la etapa del lead. Al mandarla, «Marcar como enviada» la pasa a Cotizado y arranca el seguimiento de cotización.',
  20000, 'Claude (borrador para revisión de Byron)'
from public.leads l
where l.id = 'a13fab35-d07a-4d54-b287-6e0269633e75'
  and not exists (select 1 from public.cotizaciones x where x.lead_id = l.id and x.numero = 'COT-20261029-VT1');

-- Comprobación: debe devolver 1 fila en estado borrador.
select numero, estado, monto_referencia, jsonb_array_length(opciones) as opciones from public.cotizaciones where lead_id = 'a13fab35-d07a-4d54-b287-6e0269633e75';
