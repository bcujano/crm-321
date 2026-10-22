-- 065 · Servicio «Acompañamiento de crédito» en el Catálogo 321 (regla E: los precios salen solo del catálogo).
-- Nace INACTIVO: los precios son una PROPUESTA (no hay tarifa pública de mercado en Ecuador para tramitadores; ver docs/27-credito-acompanado.md).
-- Byron revisa los precios y lo activa desde el Catálogo (o con: update catalogo_321 set activo = true where nombre = 'Acompañamiento de crédito').
insert into catalogo_321 (nombre, categoria, subcategoria, descripcion_corta, precio_desde, especificaciones, activo, precio_fuente, orden)
select 'Acompañamiento de crédito', 'financiamiento', 'servicio',
  'Armamos tu carpeta, validamos que califiques y te acompañamos con la entidad hasta el desembolso. Pago por adelantado; la aprobación la decide la entidad.',
  600,
  jsonb_build_object(
    'unidad_precio', 'USD',
    'incluye', 'Diagnóstico de viabilidad (IESS/buró), lista y revisión de documentos, selección de entidad, armado y seguimiento de la carpeta hasta el desembolso',
    'tarifa', '1,5 % del monto del crédito, mínimo USD 600; pago por adelantado',
    'diagnostico', 'Diagnóstico y carpeta: USD 180 (se descuenta si contrata la gestión completa)'),
  false, 'propuesta Claude 2026-10-22, por validar con Byron', 900
where not exists (select 1 from catalogo_321 where nombre = 'Acompañamiento de crédito');
