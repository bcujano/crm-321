-- 074 · El diagnóstico deja de ser gratis (doc 35 §18). Pegar en el SQL Editor de Supabase. Se puede cambiar en Mi página → Precios.
-- Byron, 2026-10-28: con él se habla solo si compra; sobre el diagnóstico gratis: «ponle precio».
-- $150 por 60 minutos: la hora de la mentoría sale ≈ $167 (SQL 073), así que el diagnóstico queda por debajo; y se descuenta
-- completo si en 30 días contrata la mentoría o un sistema (eso lo vuelve la puerta de entrada, no un gasto).
update public.catalogo_aiuda set
  nombre_es = 'Diagnóstico 1 a 1 con Byron · 60 min', nombre_en = '1-on-1 assessment with Byron · 60 min',
  descripcion_es = 'Una hora por videollamada conmigo: entiendo tu negocio o tu proyecto y te digo con franqueza qué te conviene, qué no y por dónde empezar. Si en los 30 días siguientes contratas la mentoría o un sistema, este pago se descuenta completo.',
  descripcion_en = 'One hour by video call with me: I understand your business or project and tell you honestly what fits, what does not and where to start. If you hire the mentoring or a system within 30 days, this payment is fully credited.',
  caracteristicas_es = array['60 minutos contigo, por videollamada','Revisión de tu negocio, tus números o tu proyecto','Qué te conviene y por dónde empezar','Resumen escrito de lo que vimos','Se descuenta completo si contratas en 30 días'],
  caracteristicas_en = array['60 minutes one-on-one by video call','Review of your business, numbers or project','What fits and where to start','Written summary of what we covered','Fully credited if you hire within 30 days'],
  precio_unitario = 150, precio_registrado = 150, unidad_es = 'sesión de 60 min', unidad_en = '60-min session', estado = 'listo'
where codigo = 'DIAGNOSTICO_ONLINE';
