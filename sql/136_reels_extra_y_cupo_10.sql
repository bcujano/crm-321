-- 136 · Cupo de Leyenda a 10 reels al mes y paquete de reels extra
-- Qué hace: (1) Leyenda pasa a 10 reels al mes en la nube (decisión de Byron, 2026-12-13); (2) un paquete «+10 reels al mes» se compra y se paga dentro del sistema, como una herramienta suelta;
-- su efecto se suma al cupo del plan mientras esté activo. El paquete queda SIN publicar y con un precio de relleno: fija el precio real y publícalo cuando midas el costo por reel:
--   update public.extras_saas set precio_mensual = <precio>, publicado = true where codigo = 'REELS_EXTRA_10';
-- Es seguro correrla más de una vez.

alter table public.extras_saas add column if not exists reels_extra int not null default 0;
update public.planes_saas set cupo_reels_mes = 10 where codigo = 'LEYENDA';

insert into public.extras_saas (codigo, nombre, descripcion, modulo, rutas, precio_mensual, publicado, orden, reels_extra)
values ('REELS_EXTRA_10', 'Paquete de 10 reels más al mes', 'Suma 10 reels al mes a tu cupo en la nube, mientras lo tengas activo. Los reels los haces con tus propias APIs de IA.', 'empresas', '{}', 20, false, 170, 10)
on conflict (codigo) do update set nombre = excluded.nombre, descripcion = excluded.descripcion, reels_extra = excluded.reels_extra, orden = excluded.orden;

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
select public.cerrar_rls();
