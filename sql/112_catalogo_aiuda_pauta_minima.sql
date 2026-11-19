-- 112 · catalogo aiuda pauta minima
-- Qué hace y por qué: orden de dirección general, aprobada por Byron el 2026-11-19 («pauta mínima aprobada»): toda venta de un sistema
-- de AiUDA lleva una cláusula de inversión mínima mensual en anuncios, que el cliente paga en su propia cuenta de anuncios. Motivo: VIP
-- Laundry tiene el sistema funcionando pero no pone anuncios; sin tráfico no hay dólares y el cliente cree que el sistema no sirve.
-- El monto vive aquí, en un solo lugar: fila PAUTA_MINIMA, categoría «condicion» (tipo «servicio», porque la tabla solo admite paquete, modulo, servicio o suelto), precio_unitario = dólares por mes. $150 es la propuesta
-- de piso; Byron la cambia en Mi página → Precios. Una fila de categoría «condicion» NO es algo que se vende: no entra a la lista de precios, ni a Cobrar,
-- ni a la página (precio_setup y precio_mensual en cero, visible_pagina = false). Creator la lee en /api/publico/precios → condiciones.
-- Ya aplicado con la llave de servicio el 2026-11-19 (on conflict do nothing: se puede pegar sin riesgo).

insert into public.catalogo_aiuda
  (codigo, tipo, categoria, nombre_es, nombre_en, descripcion_es, descripcion_en, caracteristicas_es, caracteristicas_en, resuelve, incluye,
   precio_setup, precio_mensual, costo_setup, costo_mensual, precio_unitario, unidad_es, unidad_en, usuarios_incluidos, semanas, estado, marca,
   visible_pagina, activo, orden)
values
('PAUTA_MINIMA', 'servicio', 'condicion', 'Inversión mínima mensual en anuncios (la paga el cliente)', 'Minimum monthly ad spend (paid by the client)',
 'Para que el sistema traiga clientes necesita tráfico. El cliente invierte al menos este monto cada mes en anuncios, pagado por él en su propia cuenta. Los resultados dependen de esa inversión.',
 'The system needs traffic to bring in customers. The client invests at least this amount every month in ads, paid from their own ad account. Results depend on that investment.',
 array['La paga el cliente en su propia cuenta de anuncios', 'Se escribe en el acuerdo con su monto', 'El tablero del cliente muestra cada mes lo invertido frente a lo que trajo']::text[],
 array['Paid by the client from their own ad account', 'Written into the agreement with its amount', 'The client dashboard shows each month what was invested versus what it brought in']::text[],
 '{}'::text[], '{}', 0, 0, 0, 0, 150, 'mes', 'month', 0, 0, 'listo', 'AiUDA', false, true, 990)
on conflict (codigo) do nothing;

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
select public.cerrar_rls();
