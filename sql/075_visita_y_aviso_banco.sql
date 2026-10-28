-- 075 · Visita presencial a $250 y transferencias que se confirman solas (doc 35 §20). Pegar en el SQL Editor de Supabase.
-- Byron, 2026-10-28: «visita presencial ponle 250 abonables» · «la transferencia puede confirmarse automáticamente con mi correo».
-- Todo se puede cambiar después en Mi página (Precios y Ajustes).

-- Visita: la hora y media de Byron en tu terreno, tu obra o tu empresa. A $250 queda en línea con la mentoría (≈ $167 la hora de
-- sesión, SQL 073) más el traslado, y se descuenta completa si contratas en 30 días.
update public.catalogo_aiuda set
  nombre_es = 'Visita presencial con Byron · 90 min', nombre_en = 'On-site visit with Byron · 90 min',
  descripcion_es = 'Voy a donde está tu proyecto: el lote que piensas comprar, la obra que va en curso, la propiedad que quieres invertir o remodelar, o tu empresa. Lo veo contigo en sitio y te digo con franqueza qué conviene. Si en los 30 días siguientes contratas un diseño, una obra, la mentoría o un sistema, este pago se descuenta completo.',
  descripcion_en = 'I go where your project is: the lot you plan to buy, the construction in progress, the property you want to invest in or remodel, or your company. I see it with you on site and tell you honestly what fits. If you hire a design, a construction, the mentoring or a system within 30 days, this payment is fully credited.',
  caracteristicas_es = array['90 minutos en sitio, dentro de Quito y sus valles','Antes de comprar un lote: qué se puede construir y cuánto vale de verdad','En una obra: avance, calidad y costos','En tu empresa: cómo vende y qué automatizar','Resumen escrito de lo que vimos','Se descuenta completo si contratas en 30 días'],
  caracteristicas_en = array['90 minutes on site, within Quito and its valleys','Before buying a lot: what can be built and what it is really worth','At a construction site: progress, quality and costs','At your company: how it sells and what to automate','Written summary of what we covered','Fully credited if you hire within 30 days'],
  precio_unitario = 250, precio_registrado = 250, unidad_es = 'visita de 90 min', unidad_en = '90-min visit', estado = 'listo'
where codigo = 'VISITA_PRESENCIAL';

-- La mentoría se paga y se agenda sola en la página (sus 6 sesiones, cada 2 semanas).
update public.catalogo_aiuda set visible_pagina = true, activo = true, estado = 'listo' where codigo = 'MENTORIA_1A1';

-- Avisos del banco: el correo que quien paga escribe en su banco. Los bancos aceptados quedan con la lista de partida (se editan en el panel).
update public.pagina_personal
  set ajustes = jsonb_set(coalesce(ajustes, '{}'::jsonb), '{aviso_banco}', jsonb_build_object('correo', 'brncjn@gmail.com'), true)
where slug = 'byroncujano';
