-- 142 · precios de la suscripción por país (aprobados por Byron, 2026-12-30)
-- precio_mensual / precio_anual / cuota_inicial = Ecuador y resto · las columnas _usa = Estados Unidos y Canadá (en dólares).
-- En extras_saas, precio_usa vacío = esa herramienta no se ofrece en EE. UU./Canadá (las de Quito). Se puede pegar más de una vez.

alter table public.planes_saas add column if not exists precio_usa_mensual numeric(10,2);
alter table public.planes_saas add column if not exists precio_usa_anual numeric(10,2);
alter table public.planes_saas add column if not exists cuota_usa numeric(10,2);
alter table public.extras_saas add column if not exists precio_usa numeric(10,2);

update public.planes_saas set precio_usa_mensual = 32.90,  precio_usa_anual = 329  where codigo = 'BASICO';
update public.planes_saas set precio_usa_mensual = 99.90,  precio_usa_anual = 999  where codigo = 'PRO';
update public.planes_saas set precio_usa_mensual = 414.90, precio_usa_anual = 4149 where codigo = 'LEYENDA';
update public.planes_saas set precio_usa_mensual = 249,    cuota_usa = 4149        where codigo = 'EMPRESAS';

update public.extras_saas e set precio_usa = v.p from (values
  ('NOTICIAS', 5), ('CATALOGO', 7), ('ACM', 8), ('INDEX', 8), ('PROPIEDADES', 10), ('CRUCE', 13), ('INVERSION', 13), ('SIMULADOR', 13),
  ('AVALUOS', 20), ('AIRBNB', 25), ('OBRAS', 25), ('AGENTE_REDES', 58)
) as v(codigo, p) where e.codigo = v.codigo;

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
select public.cerrar_rls();
