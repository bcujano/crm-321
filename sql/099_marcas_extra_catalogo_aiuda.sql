-- 099 · marcas extra catalogo aiuda
-- Qué hace y por qué: Byron, 2026-11-02: «Factibilidad y Consulta de tu lote son de 321 y de Byron Cujano». Una sola fila y un solo
-- precio que se muestran en las dos marcas (no se duplica). `marcas_extra` lista las marcas que también lo ofrecen; la Lista de precios
-- y /api/publico/precios?marca= la leen. Mientras no se pegue, el código aplica la misma regla.

alter table public.catalogo_aiuda add column if not exists marcas_extra text[] not null default '{}';

update public.catalogo_aiuda set marcas_extra = array['321'] where codigo in ('FACTIBILIDAD', 'INFORME_LOTE');

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
select public.cerrar_rls();
