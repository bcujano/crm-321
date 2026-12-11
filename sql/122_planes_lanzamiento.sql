-- 122 · planes de lanzamiento
-- Byron, 2026-12-10: «quiero ya definir planes… hoy dejamos lanzando». Al pegar este archivo se abren a la venta dos planes:
--   BASICO  · CRM IA Básico del catálogo ($150/mes, 5 usuarios). Se mantiene el precio que ya tenga (no se pisa una edición de Dirección).
--   EQUIPO  · el mismo sistema para equipos más grandes (15 usuarios). Precio propuesto; se cambia en Dirección → Planes.
-- Solo se ofrece lo que ya funciona para una empresa nueva con su propia cuenta: leads, embudo, calificación con IA, tablero y citas.
-- Lo que necesita número de WhatsApp propio por empresa (seguimientos automáticos, agente) NO se vende todavía en autoservicio.
-- Para dejar de vender uno: Dirección → Planes → «Dejar de vender». Se puede correr más de una vez.

update public.planes_saas set
  descripcion = 'Todo lo que necesita una inmobiliaria para ordenar y cerrar sus ventas, con IA.',
  caracteristicas = '["Leads con ficha completa de cada cliente","Embudo de ventas visual (arrastrar y soltar)","Calificación automática de cada lead con IA","Tablero de ventas y seguimiento del equipo","Citas conectadas a Google Calendar","Exportas tus datos cuando quieras"]'::jsonb,
  publicado = true,
  orden = 10
where codigo = 'BASICO';

insert into public.planes_saas (codigo, nombre, descripcion, caracteristicas, precio_mensual, precio_anual, cuota_inicial, usuarios_max, publicado, orden)
values (
  'EQUIPO', 'CRM IA · Equipo',
  'El mismo sistema para inmobiliarias con equipo comercial grande.',
  '["Todo lo del plan Básico","Hasta 15 usuarios con su propio acceso","Pensado para varios asesores trabajando el mismo embudo","Tablero para ver quién cierra y quién necesita ayuda"]'::jsonb,
  290, 2900, 0, 15, true, 20
)
on conflict (codigo) do nothing;
