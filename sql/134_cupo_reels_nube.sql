-- 134 · Cupo mensual de reels en la nube por plan
-- Qué hace: los reels de Leyenda se hacen en la nube con las APIs de la empresa, y el cómputo y el almacenamiento los paga la plataforma; para que ningún cliente dispare ese gasto,
-- cada plan tiene un cupo de reels al mes (0 = no puede hacerlos en la nube; null = sin cupo, como Empresas, que los hace en su propia PC). El valor de Leyenda es una PROPUESTA: se cambia aquí.
-- Es seguro correrla más de una vez.

alter table public.planes_saas add column if not exists cupo_reels_mes int;
update public.planes_saas set cupo_reels_mes = 0 where codigo in ('FREE', 'BASICO', 'PRO') and cupo_reels_mes is null;
update public.planes_saas set cupo_reels_mes = 8 where codigo = 'LEYENDA' and cupo_reels_mes is null;

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
select public.cerrar_rls();
